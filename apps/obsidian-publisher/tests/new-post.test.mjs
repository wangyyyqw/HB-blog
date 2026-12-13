import assert from "node:assert/strict";
import test from "node:test";
import { importImage } from "../src/attachment.ts";
import {
  newPost,
  postProperties,
  readPostProperties,
} from "../src/new-post.ts";
import { createDraft, draftSchema, parseNote } from "../src/model.ts";

function blog() {
  const draft = createDraft("post");
  Object.assign(draft.fields, {
    title: "读书笔记",
    category: "阅读",
    tags: "#书评，随笔 书评",
    cover: "https://example.com/book.jpg",
  });
  return draft;
}

test("标题、分类、不同标签和封面必须先填好，校验失败不创建目录或笔记", async () => {
  assert.equal(createDraft("post").fields.cover, "");
  for (const [key, value, error] of [
    ["title", "  ", /标题/],
    ["category", "", /分类/],
    ["tags", "阅读 #阅读", /标签/],
    ["tags", "一 二 三 四 五 六", /标签/],
    ["cover", " ", /封面/],
    ["cover", "https://", /链接/],
  ]) {
    const draft = blog();
    draft.fields[key] = value;
    await assert.rejects(newPost({}, draft), error);
  }
});

test("首次写博客自动建目录并写入属性，再次写作保留同名原文", async () => {
  const files = new Map();
  const opened = [];
  const vault = {
    getFolderByPath: (path) => files.get(path),
    getAbstractFileByPath: (path) => files.get(path),
    async createFolder(path) {
      assert.equal(files.has(path), false);
      files.set(path, { path });
    },
    async create(path, body) {
      assert.ok(files.has("博客"));
      assert.equal(files.has(path), false);
      const file = { path, body };
      files.set(path, file);
      return file;
    },
  };
  const workspace = {
    getLeaf(type) {
      assert.equal(type, "tab");
      return { openFile: (file, options) => opened.push({ file, options }) };
    },
    async revealLeaf() {},
  };
  await newPost({ vault, workspace }, blog());
  assert.equal(opened[0].file.path, "博客/读书笔记.md");
  const { meta, body } = parseNote(opened[0].file.body);
  assert.equal(body, "");
  assert.deepEqual(meta.tags, ["书评", "随笔"]);
  assert.equal(meta.cover, "https://example.com/book.jpg");
  opened[0].file.body += "第一篇";
  await newPost({ vault, workspace }, blog());
  assert.ok(files.get("博客/读书笔记.md").body.endsWith("第一篇"));
  assert.equal(opened[1].file.path, "博客/读书笔记 1.md");
  assert.equal(opened[1].options.active, true);
  assert.equal(opened[1].options.state.mode, "source");
});

test("属性栏编辑的标签和封面用于发布，表单改动写回属性，旧草稿保持兼容", () => {
  const meta = postProperties(blog());
  meta.tags = ["甲", "乙"];
  meta.cover = "图片/封面.jpg";
  const draft = draftSchema.parse(meta.gkblog);
  readPostProperties(draft, meta);
  assert.equal(draft.fields.tags, "甲, 乙");
  assert.equal(draft.fields.cover, "图片/封面.jpg");
  draft.fields.tags = "#新标签, #文章";
  const saved = postProperties(draft);
  assert.deepEqual(saved.tags, ["新标签", "文章"]);
  assert.equal(saved.gkblog.id, meta.gkblog.id);
  const old = blog();
  readPostProperties(old, meta);
  assert.equal(old.fields.cover, "https://example.com/book.jpg");
});

test("根目录已有同名文件时提示用户，不覆盖已有文件", async () => {
  const vault = {
    getFolderByPath: () => null,
    getAbstractFileByPath: () => ({ path: "博客" }),
  };
  await assert.rejects(newPost({ vault }, blog()), /已有名为「博客」的文件/);
});

test("不存在的库内封面无法用于创建博客", async () => {
  const draft = blog();
  draft.fields.cover = "[[不存在的封面.jpg]]";
  const metadataCache = { getFirstLinkpathDest: () => null };
  await assert.rejects(newPost({ metadataCache }, draft), /封面图片/);
});

test("设备图片按附件设置复制，重名不覆盖，封面记录库内路径", async () => {
  const draft = blog();
  const file = new File([Uint8Array.of(255, 216, 255, 225)], "封面.jpeg");
  const app = {
    fileManager: {
      async getAvailablePathForAttachment(name, source) {
        assert.equal(name, "封面.jpg");
        assert.equal(source, "博客/读书笔记.md");
        return "附件/封面 1.jpg";
      },
    },
    vault: {
      getFolderByPath: () => ({}),
      getAbstractFileByPath: () => null,
      async createBinary(path, data) {
        assert.deepEqual(data, await file.arrayBuffer());
        return { path };
      },
      async create(path, data) {
        assert.equal(parseNote(data).meta.cover, "附件/封面 1.jpg");
        return { path };
      },
    },
    workspace: {
      getLeaf: () => ({ async openFile() {} }),
      async revealLeaf() {},
    },
  };
  draft.fields.cover = file.name;
  await newPost(app, draft, async (path) => {
    draft.fields.cover = await importImage(app, file, path);
  });
  assert.equal(draft.fields.cover, "附件/封面 1.jpg");
});

test("拒绝将改名为图片的文本文件复制到库里", async () => {
  const invalid = new File(["文字"], "封面.jpg");
  await assert.rejects(importImage({}, invalid, "博客/笔记.md"), /图片格式/);
});
