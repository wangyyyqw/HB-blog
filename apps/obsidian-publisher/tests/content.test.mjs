import assert from "node:assert/strict";
import test from "node:test";
import { catalog, prepare } from "../src/publish.ts";
import { createDraft, dataPath, parseNote, posts, note } from "../src/model.ts";
import { publish, refresh, defaults } from "../src/status.ts";
import { GithubError } from "../src/github.ts";

const store = () => ({
  files: Object.fromEntries(
    ["book", "recommend", "credit"].map((k) => [dataPath(k), "[]"]),
  ),
  async head() {
    return "base";
  },
  async read(path) {
    return this.files[path] ?? null;
  },
  async list() {
    return Object.keys(this.files)
      .filter((k) => k.startsWith(posts + "/"))
      .map((k) => k.split("/").at(-2));
  },
  apply(change) {
    for (const [key, value] of Object.entries(change.files))
      this.files[key] = Buffer.from(value, "base64").toString();
  },
});
const library = {
  async image() {
    return { bytes: Uint8Array.of(255, 216, 255), preview: "local-image" };
  },
  async article() {
    return null;
  },
};
function draft(kind, fields) {
  const d = createDraft(kind);
  Object.assign(d.fields, fields);
  return { draft: d, body: "" };
}
const blog = () =>
  draft("post", {
    title: "我的笔记",
    slug: "my-blog",
    tags: "甲，乙",
    category: "分类",
    description: "描述",
    cover: "封面.jpg",
  });

test("发布仅包含白名单属性和正文，图片按内容去重，文章可从仓库恢复并更新", async () => {
  const git = store(),
    entry = blog();
  entry.draft.fields.secret = "内部属性";
  entry.body = "## 笔记\n\n%%私人内容%%\n![[配图.jpg]]\n\n$$\nx^2\n$$";
  const out = await prepare(entry, git, library);
  assert.equal(Object.keys(out.files).length, 2);
  assert.doesNotMatch(out.detail, /私人内容|内部属性/);
  assert.match(out.detail, /\/assets\/images\/publisher/);
  assert.equal(parseNote(out.detail).meta.date, entry.draft.fields.date);
  git.apply(out);
  const { entries, options } = await catalog(git, "post");
  assert.deepEqual(options, ["分类"]);
  assert.equal(entries[0].draft.id, entry.draft.id);
  entries[0].body += "\n\n新段落";
  const update = await prepare(entries[0], git, library);
  assert.equal(update.route, "/blog/my-blog");
  assert.match(update.detail, /新段落/);
  git.apply(update);
  await assert.rejects(prepare(entries[0], git, library), /冲突/);
});
test("文章地址、真实日期、标签及未发布双链在提交前校验", async () => {
  const git = store(),
    entry = blog();
  entry.body = "[[草稿]]";
  for (const [k, v, pattern] of [
    ["date", "2026-02-30", /日期/],
    ["slug", "../bad", /网址/],
    ["tags", "单个", /标签/],
  ]) {
    const old = entry.draft.fields[k];
    entry.draft.fields[k] = v;
    await assert.rejects(prepare(entry, git, library), pattern);
    entry.draft.fields[k] = old;
  }
  await assert.rejects(prepare(entry, git, library), /尚未发布/);
  git.files[posts + "/my-blog/index.mdx"] = note({ title: "旧文" }, "原文");
  await assert.rejects(prepare(entry, git, library), /已存在/);
});
test("图书、推荐和致谢支持找回、去重和按单条版本修改，保留其他设备新增的项目", async () => {
  for (const [kind, fields, key] of [
    [
      "book",
      {
        title: "图书",
        author: "作者",
        slug: "bk",
        source: "weread",
        rating: "8.5",
      },
      "author",
    ],
    [
      "recommend",
      {
        title: "推荐",
        desc: "简介",
        link: "https://example.org",
        section: "工具",
        eyebrow: "Tools",
        sectionDesc: "工具箱",
      },
      "title",
    ],
    [
      "credit",
      { username: "本地姓名", score: "5", date: "2026-12-12 10:30" },
      "score",
    ],
  ]) {
    const git = store(),
      entry = draft(kind, fields);
    const out = await prepare(entry, git, library);
    if (kind === "credit") {
      assert.doesNotMatch(out.detail, /本地姓名/);
      assert.match(out.detail, /本\*\*\*/);
    }
    if (kind === "book") {
      assert.equal(JSON.parse(out.detail).row.rating, 0);
      assert.equal(JSON.parse(out.detail).row.wereadRating, 8.5);
    }
    git.apply(out);
    await assert.rejects(
      prepare(draft(kind, fields), git, library),
      /已存在|重复/,
    );
    const { entries } = await catalog(git, kind);
    assert.equal(entries.length, 1);
    entries[0].draft.fields[key] = "6";
    const second = draft(kind, {
      ...fields,
      title: "第二条",
      slug: "next",
      link: "https://example.com",
      score: "12",
    });
    git.apply(await prepare(second, git, library));
    const update = await prepare(entries[0], git, library);
    git.apply(update);
    assert.equal((await catalog(git, kind)).entries.length, 2);
    await assert.rejects(prepare(entries[0], git, library), /冲突/);
  }
});
test("网络中断后按发布标识找回同一次提交，部署成功才标记上线", async () => {
  const entry = draft("credit", {
    username: "真实姓名",
    date: "2026-12-12",
    score: "5",
  });
  const logs = [];
  const git = store();
  const out = await prepare(entry, git, library);
  let calls = 0;
  git.commit = async (sha, files, message) => {
    calls++;
    assert.equal(sha, "base");
    assert.doesNotMatch(message, /真实姓名/);
    throw new GithubError("中断", true);
  };
  const session = {
    settings: defaults,
    git,
    book: {
      async log(r) {
        logs.push({ ...r });
      },
      async associate() {},
    },
  };
  await assert.rejects(publish(session, entry, out), /中断/);
  const r = logs.at(-1);
  assert.equal(r.state, "待确认");
  assert.doesNotMatch(JSON.stringify(r), /真实姓名/);
  git.findCommit = async (marker) =>
    marker.includes(r.marker) ? "committed" : null;
  git.deployment = async () => ({ state: "pending" });
  await refresh(session, r);
  assert.equal(r.state, "部署中");
  git.deployment = async () => ({ state: "success" });
  await refresh(session, r);
  assert.equal(r.state, "已上线");
  assert.equal(calls, 1);
});

test("空属性与回车换行笔记仍保留原始正文", () => {
  assert.deepEqual(parseNote("---\r\n---\r\n笔记\r\n"), {
    meta: {},
    body: "笔记\r\n",
  });
  assert.equal(
    parseNote("---\ntitle: 文章\n---\n正文\n---\n分隔符").body,
    "正文\n---\n分隔符",
  );
});
test("双链只解析到标识匹配的远端文章", async () => {
  const git = store();
  const a = blog();
  a.body = "## 测试";
  git.apply(await prepare(a, git, library));
  const b = blog();
  b.draft.fields.slug = "second";
  b.body = "[[已发布笔记|阅读原文]]";
  const linked = {
    ...library,
    article: async () => ({ id: a.draft.id, slug: "my-blog" }),
  };
  assert.match(
    (await prepare(b, git, linked)).body,
    /\[阅读原文\]\(\/blog\/my-blog\)/,
  );
  await assert.rejects(
    prepare(b, git, {
      ...library,
      article: async () => ({ id: b.draft.id, slug: "my-blog" }),
    }),
    /尚未发布/,
  );
});

test("首次配置留空仓库和网站，使用独立的密钥名称", () => {
  assert.equal(defaults.repo, "");
  assert.equal(defaults.site, "");
  assert.equal(defaults.secret, "hb-blog-publisher");
});
