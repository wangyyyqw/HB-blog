import slug from "slug";
import { parse, stringify } from "yaml";
import { z } from "zod";
import { postFrontMatterSchema } from "../../gkBlog/src/data-layer/validators/blog";
import { slugSchema } from "../../gkBlog/src/data-layer/validators/common";

export const names = {
  post: "博客",
  book: "图书",
  recommend: "推荐",
  credit: "致谢",
};
export type Kind = keyof typeof names;
export type Fields = Record<string, string>;
const download = z.object({
  label: z.string(),
  url: z.string(),
  description: z.string().optional(),
});
export type Download = z.infer<typeof download>;
export const draftSchema = z.object({
  kind: z.enum(["post", "book", "recommend", "credit"]),
  id: z.uuid(),
  fields: z.record(z.string(), z.string()),
  links: z.array(download),
  base: z.string().optional(),
  publishedSlug: z.string().optional(),
  savedHash: z.string().optional(),
  noteProperties: z.boolean().optional(),
});
export type Draft = z.infer<typeof draftSchema>;
export type Entry = { draft: Draft; body: string };
export const pathRoot = "apps/gkBlog/";
export const posts = pathRoot + "src/pages/blog";
export const dataFiles = {
  book: "books",
  recommend: "recommendations",
  credit: "supporters",
};
export const defaultCover = "/assets/images/coverImage.jpg";
export function dataPath(kind: Exclude<Kind, "post">) {
  return pathRoot + "src/data/content/" + dataFiles[kind] + ".json";
}
export function localDate(time = false) {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, time ? 19 : 10)
    .replace("T", " ");
}
export function createDraft(kind: Kind): Draft {
  const defaults = {
    post: {
      lang: "zh",
      listed: "true",
      date: localDate(),
      cover: "",
    },
    book: { source: "none", rating: "0", cover: defaultCover },
    credit: { date: localDate(true), mask: "true" },
    recommend: {
      section: "推荐内容",
      icon: "📚",
      imageFit: "contain",
      isImage: "false",
    },
  };
  return { kind, id: crypto.randomUUID(), fields: defaults[kind], links: [] };
}
export function makeSlug(title: string, id: string) {
  const stem = slug(title, { fallback: false })
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return stem || "entry-" + id.slice(0, 10).replace("-", "");
}
export function checkSlug(d: Draft) {
  const value = d.fields.slug?.trim();
  if (!slugSchema.safeParse(value).success || value.length > 120)
    throw Error("网址标识须由小写字母、数字和连字符组成，最多 120 个字符。");
  if (d.publishedSlug && d.publishedSlug !== value)
    throw Error("已发布的网址标识不能更改。");
  return value;
}
export function display(d: Draft) {
  if (d.kind === "credit") return "致谢 · " + (d.fields.date || "未填写时间");
  return d.fields.title || "未命名" + names[d.kind];
}
export function field(f: Fields, k: string, name: string) {
  const value = f[k]?.trim();
  if (!value) throw Error("请填写" + name + "。");
  return value;
}
export function link(value: string, internal = false) {
  if (internal && /^\/(?![/\\])/.test(value)) return value;
  if (!/^https?:\/\//i.test(value) || !URL.canParse(value))
    throw Error("请使用有效的 HTTP 或 HTTPS 链接。");
  const u = new URL(value);
  if (u.username || u.password) throw Error("网址中不能包含登录凭证。");
  return value;
}
export function splitTags(text: string) {
  return [
    ...new Set(
      text
        .split(/[\s,，、]+/)
        .map((s) => s.replace(/^#/, ""))
        .filter(Boolean),
    ),
  ];
}
export function fileStem(value: string) {
  return value.replace(/[\\/:*?"<>|#^[\]]/g, "-").replace(/^\.+|[. ]+$/g, "");
}
export function imageReference(value: string) {
  return value.trim().replace(/^!?\[\[([^|\]]+)(?:\|[^\]]*)?\]\]$/, "$1");
}
export function frontMatter(d: Draft, cover: string) {
  const f = d.fields;
  if (!z.iso.date().safeParse(f.date).success)
    throw Error("请选择正确的发布日期。");
  const parsed = postFrontMatterSchema.safeParse({
    publisherId: d.id,
    title: field(f, "title", "标题"),
    date: f.date,
    lang: f.lang,
    description: field(f, "description", "摘要"),
    category: field(f, "category", "分类"),
    tags: splitTags(f.tags || ""),
    cover,
    caption: f.caption?.trim() || undefined,
    listed: f.listed !== "false",
    wordCount: f.wordCount ? Number(f.wordCount) : undefined,
  });
  if (!parsed.success) throw Error(parsed.error.issues[0].message);
  return { ...parsed.data, layout: "Post" };
}
export function parseNote(text: string) {
  const match =
    /^\uFEFF?---[ \t]*\r?\n((?:[^\n]*\n)*?)---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!match && /^\uFEFF?---[ \t]*\r?\n/.test(text))
    throw Error("笔记属性区缺少结束分隔线。");
  let meta;
  try {
    meta = match ? (parse(match[1], { maxAliasCount: 20 }) ?? {}) : {};
  } catch {
    throw Error("无法读取 YAML 属性，请检查格式。");
  }
  if (typeof meta !== "object" || Array.isArray(meta))
    throw Error("笔记属性必须是键值对。");
  return { meta, body: text.slice(match?.[0].length ?? 0) };
}
export function note(meta: object, body = "") {
  return (
    "---\n" +
    stringify(meta, {
      lineWidth: 0,
      defaultStringType: "QUOTE_DOUBLE",
      defaultKeyType: "PLAIN",
    }) +
    "---\n" +
    body
  );
}
export async function digest(input: string | Uint8Array) {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  const data = await crypto.subtle.digest(
    "SHA-256",
    bytes as Uint8Array<ArrayBuffer>,
  );
  return Array.from(new Uint8Array(data), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
export function encode(input: string | Uint8Array) {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function hashDraft({ draft, body }: Entry) {
  return digest(
    JSON.stringify([Object.entries(draft.fields).sort(), draft.links, body]),
  );
}
