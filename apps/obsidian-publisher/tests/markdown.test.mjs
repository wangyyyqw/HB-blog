import assert from "node:assert/strict";
import test from "node:test";
import { convertMarkdown, stripPrivate } from "../src/markdown.ts";

const unexpected = async () => assert.fail("不应读取附件或其他笔记");

test("只移除可见正文中的私人备注，跳过备注内的附件并保留代码、公式和表格", async () => {
  const examples = [
    "## 示例",
    "",
    "| 主题 | 例子 |",
    "| --- | --- |",
    "| 数学 | $x^{2}$ |",
    "",
    "`[[笔记]] %%代码%%`",
    "",
    "```md",
    "![[代码示例.png]]",
    "%%示例%%",
    "```",
    "",
    "$$",
    "x^{2}+y^{2}",
    "$$",
  ].join("\n");
  const source = "开头%%私人\n![[私密照片.png]]%%结尾\n\n" + examples;
  const expected = "开头\n结尾\n\n" + examples;
  assert.equal(stripPrivate(source), expected);
  assert.equal(stripPrivate("    %%仅自己可见%%"), "    ");
  assert.equal(await convertMarkdown(source, unexpected), expected);
  assert.throws(() => stripPrivate("一\n%%未结束"), /第 2 行.*私人备注/);
});

test("双链、图片、链接标题和参考式图片可以再次发布，公开地址无需访问笔记库", async () => {
  const calls = [];
  const resolve = async (target, image) => {
    calls.push([target, image]);
    return image ? "/assets/photo.png" : "/blog/note";
  };
  const source = [
    "[[笔记|别名]] ![[封面.png|500]]",
    '![图片](photo%201.png "说明") [**链接**](笔记.md)',
    "![示意图][图一]",
    "",
    "[图一]: 图.png",
    "",
    "[站内](/blog) [网页](https://example.org) <https://example.org>",
  ].join("\n");
  const result = await convertMarkdown(source, resolve);
  assert.deepEqual(calls, [
    ["笔记", false],
    ["封面.png", true],
    ["photo 1.png", true],
    ["笔记.md", false],
    ["图.png", true],
  ]);
  assert.equal(
    result,
    [
      '[别名](/blog/note) <img src="/assets/photo.png" alt="封面.png" width="500" />',
      '![图片](/assets/photo.png "说明") [**链接**](/blog/note)',
      "![示意图][图一]",
      "",
      "[图一]: /assets/photo.png",
      "",
      "[站内](/blog) [网页](https://example.org) [https://example.org](https://example.org)",
    ].join("\n"),
  );
  assert.equal(await convertMarkdown(result, unexpected), result);
  const absolute =
    "[网址](<https://example.org>) ![图片](<https://example.org/a.png>)";
  assert.equal(await convertMarkdown(absolute, unexpected), absolute);
});

test("缺失笔记和附件阻止发布，私注删除后仍以正文原始行号提示", async () => {
  const missing = async () => {
    throw new Error("尚未发布");
  };
  await assert.rejects(
    convertMarkdown("%%一\n二%%\n[[草稿]]", missing),
    /第 3 行.*尚未发布/,
  );
  await assert.rejects(
    convertMarkdown("![[附件.pdf]]", unexpected),
    /仅支持嵌入图片/,
  );
  await assert.rejects(
    convertMarkdown("## 一\n\n![[封面.png]]", missing),
    /第 3 行.*尚未发布/,
  );
});

test("不接受不兼容的标题、非静态 MDX、危险协议及不安全的图片属性", async () => {
  for (const input of [
    "# 一级标题",
    "#### 四级标题",
    "import Demo from './Demo'",
    "{value}",
    "<Component />",
    '<img src="/img.jpg" onLoad="fn" />',
    '<img src="/img.jpg" width={200} />',
    "[本地](file:///doc)",
    "[私有](https://demo:example@example.org)",
    "![外链](//example.org/image.png)",
    "[内容](javascript:demo)",
  ]) {
    await assert.rejects(
      convertMarkdown("正文\n\n" + input, unexpected),
      /第 3 行，(?!不应读取)/,
      input,
    );
  }
});
