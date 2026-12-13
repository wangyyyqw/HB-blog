import { z } from "zod";
import {
  checkSlug,
  createDraft,
  digest,
  field,
  link,
  parseNote,
} from "./model";
import type { Draft, Fields, Kind } from "./model";
import type {
  Book,
  ResourceSection,
  ResourceItem,
} from "../../gkBlog/src/data-layer/types";

type Supporter = {
  username: string;
  score: number;
  date: string;
  publisherId?: string;
};
type Row = Book | ResourceItem | Supporter;
type Stored = { row: Row; section?: string };
const item = z.looseObject({ publisherId: z.uuid().optional() });
const arrays = {
  book: z.array(
    item.extend({ id: z.string(), title: z.string(), rating: z.number() }),
  ),
  recommend: z.array(
    z.looseObject({
      title: z.string(),
      items: z.array(item.extend({ title: z.string(), link: z.string() })),
    }),
  ),
  credit: z.array(
    item.extend({ username: z.string(), score: z.number(), date: z.string() }),
  ),
};
type Lists = Book[] | ResourceSection[] | Supporter[];
export function loadList(
  kind: Exclude<Kind, "post">,
  raw: string | null,
): Lists {
  if (!raw) throw Error("未找到网站数据文件，请确认仓库已完成 JSON 迁移。");
  try {
    const list = JSON.parse(raw);
    arrays[kind].parse(list);
    return list;
  } catch {
    throw Error("远端数据格式不符合预期，已停止写入。");
  }
}
function rows(kind: Kind, list: Lists): Stored[] {
  if (kind === "recommend")
    return (list as ResourceSection[]).flatMap((s) =>
      s.items.map((row) => ({ row, section: s.title })),
    );
  return (list as Row[]).map((row) => ({ row }));
}
function toFields(row: object) {
  return Object.fromEntries(
    Object.entries(row)
      .filter(([k, v]) => k !== "publisherId" && typeof v !== "object")
      .map(([k, v]) => [k, String(v)]),
  );
}
export async function remoteDrafts(kind: Exclude<Kind, "post">, list: Lists) {
  return Promise.all(
    rows(kind, list)
      .filter((x) => x.row.publisherId)
      .map(async (x) => {
        const d = createDraft(kind);
        d.id = String(x.row.publisherId);
        d.base = await digest(JSON.stringify(x));
        Object.assign(d.fields, toFields(x.row));
        if ("rating" in x.row) {
          d.fields.slug = x.row.id;
          d.publishedSlug = x.row.id;
          d.fields.source = x.row.wereadRating
            ? "weread"
            : x.row.rating
              ? "douban"
              : "none";
          d.fields.rating = String(x.row.wereadRating ?? x.row.rating);
          d.links = x.row.downloadUrls ?? [];
        }
        if (x.section) d.fields.section = x.section;
        return { draft: d, body: "" };
      }),
  );
}
export async function remotePost(slug: string, raw: string) {
  const { meta, body } = parseNote(raw);
  if (!z.uuid().safeParse(meta.publisherId).success) return null;
  const draft = createDraft("post");
  draft.id = meta.publisherId;
  draft.fields = {
    ...draft.fields,
    ...toFields(meta),
    slug,
    tags: meta.tags.join(", "),
  };
  draft.publishedSlug = slug;
  draft.base = await digest(raw);
  return { draft, body };
}
export async function checkVersion(draft: Draft, version?: string) {
  if (draft.base !== version)
    throw Error(
      "存在冲突，远端内容与本地版本不一致。请在已发布内容中重新读取并比对。",
    );
}
function bookRow(d: Draft, cover: string): Book {
  const f = d.fields;
  const score = f.source === "none" ? 0 : Number(field(f, "rating", "评分"));
  if (!Number.isFinite(score) || score > 10 || score < 0)
    throw Error("请填写 0 到 10 的评分。");
  const row: Book = {
    publisherId: d.id,
    id: checkSlug(d),
    title: field(f, "title", "书名"),
    author: field(f, "author", "作者"),
    cover,
    rating: f.source === "douban" ? score : 0,
  };
  if (f.source === "weread") row.wereadRating = score;
  for (const k of [
    "publisher",
    "pubdate",
    "translator",
    "isbn",
    "intro",
    "password",
  ] as const)
    if (f[k]?.trim()) row[k] = f[k].trim();
  if (f.pages) {
    row.pages = Number(f.pages);
    if (!Number.isSafeInteger(row.pages) || row.pages <= 0)
      throw Error("页数应为正整数。");
  }
  if (d.links.length)
    row.downloadUrls = d.links.map(({ label, url, description }) => ({
      label: field({ label }, "label", "下载链接名称"),
      url: link(url.trim()),
      description: description?.trim() || undefined,
    }));
  return row;
}
function recommendation(d: Draft, icon: string): ResourceItem {
  const f = d.fields;
  return {
    publisherId: d.id,
    title: field(f, "title", "推荐名称"),
    desc: field(f, "desc", "推荐简介"),
    link: link(field(f, "link", "推荐链接"), true),
    icon,
    isImage: f.isImage === "true",
    imageFit: f.imageFit === "cover" ? "cover" : "contain",
  };
}
export function publicName(f: Fields) {
  const name = f.username?.trim() || "匿名支持者";
  if (f.mask === "false") return name;
  if (!f.username?.trim() || [...name].length === 1) return "匿名支持者";
  return [...name][0] + "*".repeat(Math.min(3, [...name].length - 1));
}
function credit(d: Draft): Supporter {
  const score = Number(d.fields.score);
  const date = field(d.fields, "date", "赞助日期").replace("T", " ");
  if (!Number.isFinite(score) || score <= 0)
    throw Error("赞助金额必须大于零。");
  if (
    !z.iso.date().safeParse(date.slice(0, 10)).success ||
    !/^.{10}(?: (?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?$/.test(date)
  )
    throw Error("请填写日期，可附带时分或时分秒。");
  return { publisherId: d.id, username: publicName(d.fields), score, date };
}
function sectionFor(f: Fields, list: ResourceSection[]) {
  const title = field(f, "section", "推荐分类");
  const existing = list.find((section) => section.title === title);
  if (existing) return existing;
  const section = {
    title,
    eyebrow: field(f, "eyebrow", "新分类英文眉题"),
    description: field(f, "sectionDesc", "新分类简介"),
    items: [],
  };
  list.push(section);
  return section;
}
function update(list: Row[], row: Row) {
  const index = list.findIndex((r) => r.publisherId === row.publisherId);
  if (index < 0) list.unshift(row);
  else list[index] = row;
}
function checkDuplicate(row: Row, others: Stored[]) {
  for (const { row: r } of others) {
    if (r.publisherId === row.publisherId) continue;
    if ("id" in row && "id" in r && row.id === r.id)
      throw Error("该图书网址已存在。");
    if ("link" in row && "link" in r && row.link === r.link)
      throw Error("该推荐链接已存在。");
    if (
      "score" in row &&
      "score" in r &&
      row.username === r.username &&
      row.date === r.date &&
      row.score === r.score
    )
      throw Error("昵称、金额和时间均相同，请检查是否重复致谢。");
  }
}
export async function changeList(d: Draft, list: Lists, asset: string) {
  const all = rows(d.kind, list);
  const matches = all.filter((r) => r.row.publisherId === d.id);
  if (matches.length > 1) throw Error("远端发布标识重复，请检查数据。");
  const before = matches[0];
  await checkVersion(
    d,
    before ? await digest(JSON.stringify(before)) : undefined,
  );
  const row =
    d.kind === "book"
      ? bookRow(d, asset)
      : d.kind === "credit"
        ? credit(d)
        : recommendation(d, asset);
  checkDuplicate(row, all);
  if ("id" in row && before && (before.row as Book).id !== row.id)
    throw Error("已发布的图书不能修改网址。");
  let section;
  if (d.kind === "recommend") {
    const groups = list as ResourceSection[];
    const target = sectionFor(d.fields, groups);
    section = target.title;
    const prev = groups.find((g) => g.title === before?.section);
    if (prev && prev !== target)
      prev.items = prev.items.filter((r) => r.publisherId !== d.id);
    update(target.items, row);
  } else update(list as Row[], row);
  const next = { row, section };
  return {
    text: JSON.stringify(list, null, 2) + "\n",
    detail: JSON.stringify(next, null, 2),
    base: await digest(JSON.stringify(next)),
  };
}
