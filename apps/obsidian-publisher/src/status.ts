import { GithubError } from "./github";
import type { Github } from "./github";
import type { Notebook, Local, RecordItem } from "./vault";
import { display, hashDraft, localDate, names } from "./model";
import type { Change } from "./publish";

export type Settings = {
  repo: string;
  branch: string;
  site: string;
  root: string;
  secret: string;
};
export const defaults: Settings = {
  repo: "",
  branch: "main",
  site: "",
  root: "博客管理",
  secret: "hb-blog-publisher",
};
export type Session = { settings: Settings; git: Github; book: Notebook };
export function siteUrl(settings: Settings, path: string) {
  if (!URL.canParse(settings.site))
    throw Error("请先在设置中填写有效的 HTTPS 网站地址。");
  const site = new URL(settings.site);
  if (site.protocol !== "https:" || site.username || site.password)
    throw Error("请使用 HTTPS 网站地址。");
  return new URL(path, site.origin).href;
}
export async function publish(s: Session, entry: Local, out: Change) {
  const { settings, git, book } = s;
  const { id, kind, base } = entry.draft;
  const r: RecordItem = {
    repo: settings.repo,
    branch: settings.branch,
    id,
    kind,
    marker: crypto.randomUUID(),
    title: display(entry.draft),
    time: localDate(true),
    state: "提交中",
    route: out.route,
    hash: await hashDraft(entry),
    previous: base,
    base: out.base,
  };
  await book.log(r);
  const message =
    "content：" +
    (base ? "更新" : "发布") +
    names[kind] +
    "\n\n问题：同步笔记库内容\n修复：" +
    out.route +
    "\n验证：发布前校验及用户预览确认\n结果：等待网站部署\n发布标识：" +
    r.marker;
  try {
    r.sha = await git.commit(out.sha, out.files, message);
  } catch (e) {
    r.state =
      e instanceof GithubError && e.uncertain
        ? "待确认"
        : e instanceof Error && e.message.includes("远端分支")
          ? "存在冲突"
          : "发布失败";
    await book.log(r);
    throw e;
  }
  r.state = "部署中";
  await book.log(r);
  await book.associate(r, entry.file);
  return r;
}
export async function refresh(s: Session, r: RecordItem) {
  if (s.settings.repo !== r.repo || s.settings.branch !== r.branch)
    throw Error("请切换到记录对应的仓库和分支。");
  if (!r.sha) {
    const sha = await s.git.findCommit("发布标识：" + r.marker);
    if (!sha)
      throw Error(
        "最近 100 条提交中未找到此记录。请核对远端内容再决定是否重新发布。",
      );
    r.sha = sha;
    r.state = "部署中";
    await s.book.log(r);
    await s.book.associate(r);
  }
  const check = await s.git.deployment(r.sha);
  if (check.state === "pending" && r.state === "部署中" && r.url === check.url)
    return;
  r.state =
    check.state === "success"
      ? "已上线"
      : check.state === "failure"
        ? "部署失败"
        : "部署中";
  r.url = check.url;
  await s.book.log(r);
}
