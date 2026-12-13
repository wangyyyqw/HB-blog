export type Send = (req: {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  throw: false;
}) => Promise<{ status: number; text: string }>;

export class GithubError extends Error {
  readonly uncertain: boolean;

  constructor(message: string, uncertain = false) {
    super(message);
    this.uncertain = uncertain;
  }
}

const mutation = `mutation Publish($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}`;

type CommitResult = {
  data?: { createCommitOnBranch?: { commit?: { oid: string } } };
  errors?: { type?: string; message?: string }[];
};

type Check = {
  name: string;
  id: number;
  conclusion: string | null;
  html_url?: string;
};

const checkName = "Workers Builds: gkblog";
const invalid = "无法识别 GitHub 的响应，请稍后刷新。";
const conflict = "远端分支已更新，请刷新内容并重新预览，不要覆盖他人的修改。";

function encodePath(path: string): string {
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) {
    throw new GithubError("仓库路径无效。");
  }
  return parts.map(encodeURIComponent).join("/");
}

function parse<T>(text: string, uncertain = false): T {
  try {
    const result = JSON.parse(text);
    if (result && typeof result === "object") return result;
  } catch {
    // 不向用户展示可能带有令牌、文件内容或私有地址的原始响应。
  }
  throw new GithubError(invalid, uncertain);
}

function httpError(status: number, path: string, writing: boolean) {
  if (status === 401)
    return new GithubError("GitHub 授权无效或已过期，请重新配置令牌。");
  if (status === 403 && path.includes("/check-runs?")) {
    return new GithubError(
      "无法读取 GitHub Checks 部署检查，请在 GitHub 提交页或 Cloudflare 查看结果。",
    );
  }
  if (status === 403)
    return new GithubError("GitHub 拒绝访问，请检查仓库权限或稍后重试。");
  if (status === 404)
    return new GithubError("找不到仓库、分支或目标资源，请检查地址和权限。");
  if (status === 409) return new GithubError(conflict);
  if (status === 429)
    return new GithubError("GitHub 请求频率超限，请稍后重试。");
  return new GithubError(
    `GitHub 请求失败（HTTP ${status}）。`,
    writing && (status >= 500 || status === 408),
  );
}

async function transmit(send: Send, req: Parameters<Send>[0]) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(reject, 60_000);
  });
  try {
    return await Promise.race([send(req), timeout]);
  } catch {
    throw new GithubError(
      "GitHub 连接中断或请求超时，请检查网络。",
      req.method === "POST",
    );
  } finally {
    clearTimeout(timer);
  }
}

export class Github {
  private readonly repo: string;
  private readonly branch: string;
  private readonly send: Send;
  readonly #token: string;

  constructor(repo: string, branch: string, token: string, send: Send) {
    if (!/^[\w-]+\/[\w.-]+$/.test(repo) || /\/\.{1,2}$/.test(repo)) {
      throw new GithubError("请使用“所有者/仓库名”格式。");
    }
    if (!token.trim()) throw new GithubError("请先配置 GitHub 令牌。");
    this.repo = repo;
    this.branch = branch;
    this.#token = token.trim();
    this.send = send;
  }

  private async request(path: string, input?: object, raw = false) {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.#token}`,
      Accept: raw
        ? "application/vnd.github.raw+json"
        : "application/vnd.github+json",
    };
    if (input) headers["Content-Type"] = "application/json";
    const response = await transmit(this.send, {
      url: `https://api.github.com${input ? "/graphql" : `/repos/${this.repo}/${path}`}`,
      method: input ? "POST" : "GET",
      headers,
      body: input
        ? JSON.stringify({ query: mutation, variables: { input } })
        : undefined,
      throw: false,
    });
    if (response.status === 404 && raw) return null;
    if (response.status !== 200)
      throw httpError(response.status, path, Boolean(input));
    return response.text;
  }

  private async get<T>(path: string): Promise<T> {
    return parse<T>((await this.request(path)) ?? "");
  }

  async head(): Promise<string> {
    const ref = await this.get<{ object?: { sha: string } }>(
      `git/ref/heads/${encodePath(this.branch)}`,
    );
    if (!ref.object?.sha) throw new GithubError(invalid);
    return ref.object.sha;
  }

  read(path: string, sha: string): Promise<string | null> {
    return this.request(
      `contents/${encodePath(path)}?ref=${encodeURIComponent(sha)}`,
      undefined,
      true,
    );
  }

  async list(dir: string, sha: string): Promise<string[]> {
    const entries = await this.get<{ type: string; name: string }[]>(
      `contents/${encodePath(dir)}?ref=${encodeURIComponent(sha)}`,
    );
    if (!Array.isArray(entries)) throw new GithubError(invalid);
    return entries
      .filter((entry) => entry.type === "dir")
      .map((entry) => entry.name);
  }

  async commit(
    expected: string,
    files: Record<string, string>,
    message: string,
  ): Promise<string> {
    const [headline, ...lines] = message.split("\n");
    const additions = Object.entries(files).map(([path, contents]) => ({
      path,
      contents,
    }));
    const text = await this.request("", {
      branch: { repositoryNameWithOwner: this.repo, branchName: this.branch },
      message: { headline, body: lines.join("\n").trim() },
      expectedHeadOid: expected,
      fileChanges: { additions },
    });
    const result = parse<CommitResult>(text ?? "", true);
    const oid = result.data?.createCommitOnBranch?.commit?.oid;
    if (oid) return oid;
    if (!result.errors?.length) throw new GithubError(invalid, true);
    const stale = result.errors.some(
      (e) =>
        e.type === "STALE_DATA" ||
        /expected.*(head|branch|point|oid)/i.test(e.message ?? ""),
    );
    if (stale) throw new GithubError(conflict);
    throw new GithubError(
      "GitHub 未接受提交，请检查内容写入权限、分支规则和文件大小。",
    );
  }

  async findCommit(marker: string): Promise<string | null> {
    const commits = await this.get<
      { sha: string; commit: { message: string } }[]
    >(`commits?sha=${encodeURIComponent(this.branch)}&per_page=100`);
    if (!Array.isArray(commits)) throw new GithubError(invalid);
    return (
      commits.find((item) => item.commit.message.includes(marker))?.sha ?? null
    );
  }

  async deployment(sha: string): Promise<{
    state: "pending" | "success" | "failure";
    url?: string;
  }> {
    const data = await this.get<{ check_runs: Check[] }>(
      `commits/${encodeURIComponent(sha)}/check-runs?check_name=${encodeURIComponent(checkName)}`,
    );
    if (!Array.isArray(data.check_runs)) throw new GithubError(invalid);
    const latest = data.check_runs
      .filter((run) => run.name === checkName)
      .sort((a, b) => b.id - a.id)[0];
    const state = !latest?.conclusion
      ? "pending"
      : latest.conclusion === "success"
        ? "success"
        : "failure";
    const url = latest?.html_url;
    return url?.startsWith("https://github.com/") ? { state, url } : { state };
  }
}
