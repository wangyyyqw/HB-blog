import type { Definition, Image, Link, Nodes } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { mathFromMarkdown } from "mdast-util-math";
import { mdxFromMarkdown } from "mdast-util-mdx";
import { gfm } from "micromark-extension-gfm";
import { math } from "micromark-extension-math";
import { mdxjs } from "micromark-extension-mdxjs";

type Resolve = (target: string, image: boolean) => Promise<string>;
type Edit = [start: number, end: number, value: string];

function* walk(node: Nodes): Generator<Nodes> {
  yield node;
  if ("children" in node) {
    for (const child of node.children) yield* walk(child);
  }
}

const parse = (source: string, mdx = false) =>
  fromMarkdown(source, {
    extensions: mdx ? [mdxjs(), gfm(), math()] : [gfm(), math()],
    mdastExtensions: mdx
      ? [mdxFromMarkdown(), gfmFromMarkdown(), mathFromMarkdown()]
      : [gfmFromMarkdown(), mathFromMarkdown()],
  });

function fail(line: number, reason: string): never {
  throw new Error(`正文第 ${line} 行，${reason}`);
}

// 只替换有变化的片段，保留原文的空行、缩进、表格和代码格式。
function apply(source: string, edits: Edit[]) {
  let result = "";
  let cursor = 0;
  for (const [start, end, value] of edits.sort((a, b) => a[0] - b[0])) {
    result += source.slice(cursor, start) + value;
    cursor = end;
  }
  return result + source.slice(cursor);
}

// 排除代码、公式和转义的标记，防止发布教程中的示例附件。
function* markers(source: string, pattern: RegExp) {
  const tree = [...walk(parse(source))];
  const links = new Set(
    tree
      .filter((node) => node.type === "link")
      .map((node) => node.position?.start.offset),
  );
  const protectedNodes = tree.filter((node) => {
    // MDX 不认缩进式代码，不能把缩进的私人备注当作代码发出去。
    if (node.type === "code") {
      return /^\s*(?:```|~~~)/.test(source.slice(node.position?.start.offset));
    }
    return ["inlineCode", "math", "inlineMath"].includes(node.type);
  });
  let cursor = 0;
  let line = 1;
  let previous = 0;
  for (const match of source.matchAll(pattern)) {
    const offset = match.index;
    while ((protectedNodes[cursor]?.position?.end.offset ?? Infinity) <= offset)
      cursor++;
    if ((protectedNodes[cursor]?.position?.start.offset ?? Infinity) <= offset)
      continue;
    if (source[offset - 1] === "\\") continue;
    // [文字](<地址>) 已有链接语法，仅转换独立的 <地址>。
    if (match[0].startsWith("<") && !links.has(offset)) continue;
    line += source.slice(previous, offset).split("\n").length - 1;
    previous = offset;
    yield { offset, raw: match[0], line };
  }
}

export function stripPrivate(body: string): string {
  if (!body.includes("%%")) return body;
  const edits: Edit[] = [];
  let open: { offset: number; line: number } | undefined;
  for (const marker of markers(body, /%%/g)) {
    if (!open) {
      open = marker;
      continue;
    }
    edits.push([
      open.offset,
      marker.offset + 2,
      "\n".repeat(marker.line - open.line),
    ]);
    open = undefined;
  }
  if (open) fail(open.line, "私人备注缺少结束标记 %%");
  return apply(body, edits);
}

function publicUrl(url: string, image: boolean) {
  if (/[\u0000-\u001f\\]/.test(url)) return false;
  if (/^https?:\/\/[^/\s]/i.test(url) && URL.canParse(url)) {
    const { username, password } = new URL(url);
    return !username && !password;
  }
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  return !image && /^(#|mailto:)/i.test(url);
}

async function destination(
  target: string,
  image: boolean,
  line: number,
  resolve: Resolve,
) {
  if (publicUrl(target, image)) return target;
  if (
    !target ||
    /^(?:[a-z][a-z\d+.-]*:|\/\/)|[\\\u0000-\u001f]/i.test(target)
  ) {
    fail(line, "链接为空或协议不受支持");
  }
  try {
    const url = await resolve(target, image);
    if (!publicUrl(url, image)) throw new Error("需要有效的公开链接");
    return url;
  } catch (error) {
    fail(line, error instanceof Error ? error.message : "无法解析链接");
  }
}

const escapeText = (text: string) =>
  text.replace(/[&<>"{}[\]\\*_~$`|]/g, (c) => `&#${c.charCodeAt(0)};`);

const escapeUrl = (url: string) =>
  url.replace(/[\s()<>"{}]/g, (c) => "%" + c.charCodeAt(0).toString(16));

async function wikiLink(raw: string, line: number, resolve: Resolve) {
  if (!raw.endsWith("]]")) fail(line, "双链缺少结束标记 ]]");
  const image = raw.startsWith("!");
  const [name, alias, extra] = raw
    .slice(image ? 3 : 2, -2)
    .replace(/\\\|/g, "|")
    .split("|");
  const target = name.trim();
  if (!target || extra !== undefined) fail(line, "请检查双链的路径和别名");
  if (image && !/\.(?:png|jpe?g|webp|gif|avif)$/i.test(target)) {
    fail(line, "仅支持嵌入图片，不能嵌入其他笔记或附件");
  }
  const width = image && /^[1-9]\d{0,4}$/.test(alias) ? alias : "";
  const label = escapeText(
    (!width && alias) || target.split("/").pop() || target,
  );
  const url = await destination(target, image, line, resolve);
  return width
    ? `<img src="${escapeText(url)}" alt="${label}" width="${width}" />`
    : `${image ? "!" : ""}[${label}](${escapeUrl(url)})`;
}

async function wiki(source: string, resolve: Resolve) {
  if (!source.includes("[[") && !source.includes("<")) return source;
  const edits: Edit[] = [];
  const pattern = /!?\[\[(?:[^\n[\]]*\]\])?|<https?:\/\/[^\s<>]+>/gi;
  for (const { offset, raw, line } of markers(source, pattern)) {
    const url = raw.slice(1, -1);
    const value = raw.startsWith("<")
      ? `[${escapeText(url)}](${escapeUrl(url)})`
      : await wikiLink(raw, line, resolve);
    edits.push([offset, offset + raw.length, value]);
  }
  return apply(source, edits);
}

function validateImage(
  node: Extract<Nodes, { type: "mdxJsxFlowElement" | "mdxJsxTextElement" }>,
  line: number,
) {
  const attrs = new Map<string, string>();
  for (const attr of node.attributes) {
    if (
      attr.type !== "mdxJsxAttribute" ||
      typeof attr.value !== "string" ||
      !["src", "width", "alt"].includes(attr.name) ||
      attrs.has(attr.name)
    ) {
      fail(line, "图片仅支持静态地址、宽度和说明");
    }
    attrs.set(attr.name, attr.value);
  }
  if (
    node.name !== "img" ||
    node.children.length ||
    !publicUrl(attrs.get("src") ?? "", true) ||
    !/^[1-9]\d{0,4}$/.test(attrs.get("width") ?? "1")
  ) {
    fail(line, "不支持此 HTML 或组件，请改用 Markdown");
  }
}

function validate(node: Nodes, line: number) {
  if (node.type === "heading" && ![2, 3].includes(node.depth)) {
    fail(line, "文章正文只支持二级和三级标题");
  }
  if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
    validateImage(node, line);
  } else if (node.type.startsWith("mdx") || node.type === "html") {
    fail(line, "不支持脚本、导入或 MDX 表达式，请用代码块包裹示例");
  }
}

function nodes(source: string) {
  try {
    return [...walk(parse(source, true))];
  } catch (error) {
    fail(
      (error as { line?: number }).line ?? 1,
      "MDX 无法解析，请检查尖括号、花括号与链接格式",
    );
  }
}

async function rewrite(
  node: Link | Image | Definition,
  image: boolean,
  line: number,
  resolve: Resolve,
): Promise<Edit> {
  let target: string;
  try {
    target = decodeURIComponent(node.url);
  } catch {
    fail(line, "链接中含有无效的百分号编码");
  }
  const url = escapeUrl(await destination(target, image, line, resolve));
  const title = node.title ? ` "${escapeText(node.title)}"` : "";
  const start = node.position?.start.offset ?? 0;
  const end = node.position?.end.offset ?? start;
  if (node.type === "link") {
    const labelEnd = node.children.at(-1)?.position?.end.offset ?? start + 1;
    return [labelEnd, end, `](${url}${title})`];
  }
  if (node.type === "image") {
    return [start, end, `![${escapeText(node.alt ?? "")}](${url}${title})`];
  }
  return [start, end, `[${node.label}]: ${url}${title}`];
}

export async function convertMarkdown(
  body: string,
  resolve: Resolve,
): Promise<string> {
  const source = await wiki(stripPrivate(body), resolve);
  const tree = nodes(source);
  const images = new Set(
    tree.filter((n) => n.type === "imageReference").map((n) => n.identifier),
  );
  const edits: Edit[] = [];
  for (const node of tree) {
    const line = node.position?.start.line ?? 1;
    validate(node, line);
    if (
      node.type !== "link" &&
      node.type !== "image" &&
      node.type !== "definition"
    )
      continue;
    const image =
      node.type === "image" ||
      (node.type === "definition" && images.has(node.identifier));
    if (!publicUrl(node.url, image))
      edits.push(await rewrite(node, image, line, resolve));
  }
  return apply(source, edits);
}
