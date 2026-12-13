import type { App } from "obsidian";
import { postFrontMatterSchema } from "../../gkBlog/src/data-layer/validators/blog";
import {
  fileStem,
  imageReference,
  link,
  makeSlug,
  note,
  splitTags,
} from "./model";
import type { Draft } from "./model";

const required = postFrontMatterSchema.pick({
  title: true,
  category: true,
  tags: true,
  cover: true,
});

export function postProperties(draft: Draft) {
  const { title, category, tags, cover, date, description, ...fields } =
    draft.fields;
  return {
    title,
    category,
    tags: splitTags(tags || ""),
    cover,
    date,
    description: description || "",
    gkblog: { ...draft, noteProperties: true, fields },
  };
}

export function readPostProperties(
  draft: Draft,
  meta: Record<string, unknown>,
  filename?: string,
) {
  if (!draft.noteProperties && !filename) return;
  const f = draft.fields;
  const keys = ["title", "category", "cover", "date", "description"];
  if (filename) keys.push("lang", "slug", "caption", "wordCount", "listed");
  for (const key of keys)
    if (["number", "string", "boolean"].includes(typeof meta[key]))
      f[key] = String(meta[key]);
  f.tags = Array.isArray(meta.tags)
    ? meta.tags.join(", ")
    : String(meta.tags ?? "");
  if (filename) {
    f.title ||= filename;
    f.slug ||= makeSlug(f.title, draft.id);
  }
}

function validatePost(draft: Draft) {
  const f = draft.fields;
  const result = required.safeParse({
    title: f.title?.trim() || "",
    category: f.category?.trim() || "",
    tags: splitTags(f.tags || ""),
    cover: f.cover?.trim() || "",
  });
  if (!result.success) throw Error(result.error.issues[0].message);
  const { title, category, tags, cover } = result.data;
  Object.assign(f, { title, category, tags: tags.join(", "), cover });
  f.slug = makeSlug(title, draft.id);
}

function validateCover(cover: string, cache: App["metadataCache"]) {
  const name = imageReference(cover);
  if (/^[a-z]+:/i.test(name)) link(name);
  else if (!name.startsWith("/assets/")) {
    const file = cache.getFirstLinkpathDest(name, "博客/");
    if (!file || !/^(png|jpe?g|gif|webp|avif)$/i.test(file.extension))
      throw Error("未找到封面图片，请点击「选图」或填写图片网址。");
  }
}

export async function newPost(
  { vault, workspace, metadataCache }: App,
  draft: Draft,
  importImage?: (source: string) => Promise<void>,
) {
  validatePost(draft);
  if (!importImage) validateCover(draft.fields.cover, metadataCache);
  const folder = "博客";
  if (!vault.getFolderByPath(folder)) {
    if (vault.getAbstractFileByPath(folder))
      throw Error("库根目录已有名为「博客」的文件，请先将它重命名。");
    await vault.createFolder(folder);
  }

  const name = fileStem(draft.fields.title);
  const stem = folder + "/" + (name || "未命名");
  let path = stem + ".md";
  for (let i = 1; vault.getAbstractFileByPath(path); i++)
    path = stem + " " + i + ".md";

  await importImage?.(path);
  const file = await vault.create(path, note(postProperties(draft)));
  const leaf = workspace.getLeaf("tab");
  await leaf.openFile(file, { active: true, state: { mode: "source" } });
  await workspace.revealLeaf(leaf);
}
