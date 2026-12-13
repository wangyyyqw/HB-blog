import assert from "node:assert/strict";
import test from "node:test";
import { Github, GithubError } from "../src/github.ts";

function client(...responses) {
  const requests = [];
  const send = async (req) => {
    requests.push(req);
    const value = responses.shift();
    if (value instanceof Error) throw value;
    if (value.status) return value;
    return { status: 200, text: JSON.stringify(value) };
  };
  const api = new Github("test/blog", "dev/posts", "test-credential", send);
  return { api, requests };
}

test("固定分支快照读取中文内容及直接子目录，缺失文章返回空值", async () => {
  const { api, requests } = client(
    { object: { sha: "abc" } },
    { status: 200, text: "正文" },
    [
      { type: "dir", name: "foo" },
      { type: "file", name: "post.tsx" },
    ],
    { status: 404, text: "" },
  );
  const sha = await api.head();
  assert.equal(sha, "abc");
  assert.equal(await api.read("blog/笔记 #.mdx", sha), "正文");
  assert.deepEqual(await api.list("blog", sha), ["foo"]);
  assert.equal(await api.read("blog/missing.mdx", sha), null);
  assert.ok(requests[0].url.endsWith("/git/ref/heads/dev/posts"));
  assert.ok(
    requests[1].url.endsWith(
      "/contents/blog/%E7%AC%94%E8%AE%B0%20%23.mdx?ref=abc",
    ),
  );
  assert.equal(requests[1].headers.Accept, "application/vnd.github.raw+json");
  assert.ok(requests[2].url.endsWith("/contents/blog?ref=abc"));
});

test("正文和二进制图片按预览版本一次提交，保留提交说明和标准 Base64", async () => {
  const { api, requests } = client({
    data: { createCommitOnBranch: { commit: { oid: "next" } } },
  });
  const files = { "blog/文章.mdx": "5q2j5paH", "images/cover.jpg": "/9g=" };
  assert.equal(await api.commit("base", files, "发布文章\n\n记录 abc"), "next");
  assert.equal(requests.length, 1);
  const req = requests[0];
  assert.equal(req.url, "https://api.github.com/graphql");
  assert.equal(req.method, "POST");
  const { query, variables } = JSON.parse(req.body);
  assert.match(query, /createCommitOnBranch/);
  assert.deepEqual(variables.input, {
    branch: { repositoryNameWithOwner: "test/blog", branchName: "dev/posts" },
    expectedHeadOid: "base",
    message: { headline: "发布文章", body: "记录 abc" },
    fileChanges: {
      additions: [
        { path: "blog/文章.mdx", contents: "5q2j5paH" },
        { path: "images/cover.jpg", contents: "/9g=" },
      ],
    },
  });
});

test("冲突不重试，网络异常和响应丢失待确认，不显示令牌或服务端正文", async () => {
  for (const [response, uncertain] of [
    [{ errors: [{ type: "STALE_DATA", message: "正文" }] }, false],
    [{ status: 403, text: "正文" }, false],
    [new Error("test-credential"), true],
    [{ status: 502, text: "正文" }, true],
    [{ status: 200, text: "正文" }, true],
  ]) {
    const { api, requests } = client(response);
    await assert.rejects(
      api.commit("base", { post: "YQ==" }, "发布"),
      (err) => {
        assert.ok(err instanceof GithubError);
        assert.equal(err.uncertain, uncertain);
        assert.doesNotMatch(err.message, /test-credential|正文/);
        return true;
      },
    );
    assert.equal(requests.length, 1);
  }
});

test("根据标记恢复提交，按提交查询最新 Cloudflare 构建，允许重新查询", async () => {
  const name = "Workers Builds: gkblog";
  const url = "https://github.com/test/blog/runs/3";
  const { api, requests } = client(
    [
      { sha: "wrong", commit: { message: "其他" } },
      { sha: "correct", commit: { message: "发布\n\n标记 test-uuid" } },
    ],
    { check_runs: [{ name: "其他", conclusion: "success" }] },
    { check_runs: [{ name, id: 1, conclusion: "failure" }] },
    {
      check_runs: [
        { name, id: 1, conclusion: "failure" },
        { name, id: 3, conclusion: "success", html_url: url },
      ],
    },
    { status: 403, text: "正文" },
  );
  const sha = await api.findCommit("test-uuid");
  assert.equal(sha, "correct");
  assert.deepEqual(await api.deployment(sha), { state: "pending" });
  assert.deepEqual(await api.deployment(sha), { state: "failure" });
  assert.deepEqual(await api.deployment(sha), { state: "success", url });
  await assert.rejects(api.deployment(sha), /Checks/);
  assert.match(requests[0].url, /sha=dev%2Fposts/);
  assert.ok(requests[1].url.includes("/commits/correct/check-runs?"));
});
