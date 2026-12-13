import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { plugins as rehypePlugins } from "../packages/rehype-plugins/dist/index.mjs";
import { plugins as remarkPlugins } from "../packages/remark-plugins/dist/index.mjs";

const requirePlugin = createRequire(
  new URL("../packages/remark-plugins/package.json", import.meta.url),
);
const { unified } = await import(requirePlugin.resolve("unified"));

const out = new URL("../apps/gkBlog/out/", import.meta.url);
const read = (file) => readFileSync(new URL(file, out), "utf8");

for (const page of ["index.html", "blog.html"]) {
  test(`${page} 的标题和文章列表在脚本执行前可读`, () => {
    const html = read(page);
    assert.match(html, /<h1\b/);
    assert.match(html, /href="\/blog\/[^"]+"/);
    for (const [tag] of html.matchAll(/<[^>]*\bdata-reveal\b[^>]*>/g)) {
      assert.doesNotMatch(tag, /opacity:\s*0(?:;|")|filter:\s*blur\([1-9]/);
    }
  });
}

test("首屏不预加载完整中文字库，也不等待外部字体样式表", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /SourceHanSerifSC\.woff2/);
  assert.doesNotMatch(
    html,
    /<link[^>]+rel="stylesheet"[^>]+fonts\.googleapis\.com/,
  );
  const files = readdirSync(new URL("_next/static/css/", out));
  for (const file of files.filter((name) => name.endsWith(".css"))) {
    assert.ok(
      !read(`_next/static/css/${file}`).includes("SourceHanSerifSC.woff2"),
    );
  }
});

test("博客归档提供导航搜索的跳转锚点与输入框", () => {
  const html = read("blog.html");
  assert.match(html, /id="blog-search"/);
  assert.match(html, /<input\b[^>]*id="blog-search-input"/);
});

test("文章插件保留默认值并拒绝无效的项目链接", async () => {
  const processor = unified().use(remarkPlugins);
  const project = (githubUrl) => ({
    value: `---
title: 示例
description: 项目介绍
layout: Project
githubUrl: ${githubUrl}
---
`,
    data: {},
  });
  const file = project("https://example.com/");
  await processor.run({ type: "root", children: [] }, file);
  assert.equal(file.data["front-matter"].type, "package");
  assert.equal(file.data["front-matter"].caption, "");
  await assert.rejects(
    processor.run({ type: "root", children: [] }, project("无效链接")),
    /githubUrl/,
  );
});

test("公式插件生成可访问的数学标记，导出样式与渲染器匹配", async () => {
  const tree = await unified()
    .use(rehypePlugins)
    .run({
      type: "root",
      children: [
        {
          type: "element",
          tagName: "code",
          properties: { className: ["language-math", "math-inline"] },
          children: [{ type: "text", value: "x^2" }],
        },
      ],
    });
  const markup = JSON.stringify(tree);
  assert.match(markup, /"tagName":"msup"/);
  assert.match(markup, /"katex-base"/);
  const css = readdirSync(new URL("_next/static/css/", out))
    .filter((file) => file.endsWith(".css"))
    .map((file) => read(`_next/static/css/${file}`));
  assert.ok(css.some((sheet) => sheet.includes(".katex-base")));
});

test("评论脚本保留编辑器并排除用户列表和最近评论组件", () => {
  const dir = "_next/static/chunks/";
  const scripts = readdirSync(new URL(dir, out), { recursive: true });
  let hasEditor = false;
  for (const file of scripts.filter((name) => name.endsWith(".js"))) {
    const script = read(dir + file);
    hasEditor ||= script.includes("wl-editor");
    assert.ok(!/wl-user-item|wl-recent-list/.test(script), file);
  }
  assert.ok(hasEditor);
});

test("发布笔记的块级公式正常渲染，未注册的代码语言保留原文", async () => {
  const block = (lang, value) => ({
    type: "element",
    tagName: "pre",
    properties: {},
    children: [
      {
        type: "element",
        tagName: "code",
        properties: { className: ["language-" + lang] },
        children: [{ type: "text", value }],
      },
    ],
  });
  const tree = await unified()
    .use(rehypePlugins)
    .run({
      type: "root",
      children: [block("math", "x^2"), block("obsidian-example", "示例内容")],
    });
  assert.match(JSON.stringify(tree.children[0]), /katex-display/);
  assert.match(JSON.stringify(tree.children[1]), /示例内容/);
});
