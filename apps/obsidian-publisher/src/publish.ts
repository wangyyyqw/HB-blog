import type { Github } from "./github";
import {
  changeList,
  checkVersion,
  loadList,
  remoteDrafts,
  remotePost,
} from "./catalog";
import { convertMarkdown } from "./markdown";
import {
  checkSlug,
  dataPath,
  digest,
  encode,
  field,
  frontMatter,
  imageReference,
  link,
  note,
  parseNote,
  pathRoot,
  posts,
} from "./model";
import type { Draft, Entry, Kind } from "./model";

type Source = Pick<Github, "head" | "read" | "list">;
export type Library = {
  image: (name: string) => Promise<{ bytes: Uint8Array; preview: string }>;
  article: (name: string) => Promise<{ id: string; slug: string } | null>;
};
export type Change = {
  sha: string;
  files: Record<string, string>;
  detail: string;
  body: string;
  route: string;
  base: string;
  images: Record<string, string>;
  hero: string;
};
const postPath = (name: string) => posts + "/" + name + "/index.mdx";
export function imageType(b: Uint8Array) {
  const tag = (a: number, end: number) =>
    String.fromCharCode(...b.slice(a, end));
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "jpg";
  if (b[0] === 137 && tag(1, 4) === "PNG") return "png";
  if (tag(0, 4) === "GIF8") return "gif";
  if (tag(0, 4) === "RIFF" && tag(8, 12) === "WEBP") return "webp";
  if (tag(4, 12) === "ftypavif") return "avif";
  throw Error("图片格式不支持，请选择 JPEG、PNG、GIF、WebP 或 AVIF。");
}
function assets(out: Change, lib: Library, id: string) {
  const uploads = new Map<string, Promise<string>>();
  async function local(name: string) {
    const { bytes, preview } = await lib.image(name);
    const url =
      "/assets/images/publisher/" +
      id +
      "/" +
      (await digest(bytes)) +
      "." +
      imageType(bytes);
    const path = pathRoot + "public" + url;
    if (!out.files[path]) out.files[path] = encode(bytes);
    out.images[url] = preview;
    return url;
  }
  return async (value: string) => {
    const name = imageReference(value);
    if (/^https?:\/\//i.test(name) || name.startsWith("/assets/"))
      return link(name, true);
    if (!uploads.has(name)) uploads.set(name, local(name));
    return uploads.get(name) as Promise<string>;
  };
}
async function resolveArticle(
  name: string,
  lib: Library,
  git: Source,
  sha: string,
) {
  const [key, anchor] = name.split("#");
  if (anchor) throw Error("请改用文章链接，暂不支持笔记内的章节或块引用。");
  const ref = await lib.article(key);
  if (ref && /^[a-z0-9-]+$/.test(ref.slug)) {
    const raw = await git.read(postPath(ref.slug), sha);
    if (raw && parseNote(raw).meta.publisherId === ref.id)
      return "/blog/" + ref.slug;
  }
  throw Error("笔记「" + name + "」尚未发布，请先发布或改为普通文字。");
}
async function writePost(entry: Entry, out: Change, git: Source, lib: Library) {
  const d = entry.draft;
  const slug = checkSlug(d);
  const path = postPath(slug);
  const raw = await git.read(path, out.sha);
  if (raw !== null && parseNote(raw).meta.publisherId !== d.id)
    throw Error("该文章网址已存在，请更换网址标识。");
  await checkVersion(d, raw === null ? undefined : await digest(raw));
  const image = assets(out, lib, d.id);
  out.hero = await image(field(d.fields, "cover", "封面"));
  const meta = frontMatter(d, out.hero);
  out.body = await convertMarkdown(entry.body, (target, isImage) =>
    isImage ? image(target) : resolveArticle(target, lib, git, out.sha),
  );
  if (!out.body.trim()) throw Error("去除私人备注后正文为空。");
  out.detail = note(meta, out.body);
  out.base = await digest(out.detail);
  out.files[path] = encode(out.detail);
  out.route = "/blog/" + slug;
}
async function writeList(d: Draft, out: Change, git: Source, lib: Library) {
  if (d.kind === "post") throw Error("内容类型无效。");
  const path = dataPath(d.kind);
  const list = loadList(d.kind, await git.read(path, out.sha));
  const image = assets(out, lib, d.id);
  if (d.kind === "book") {
    out.hero = await image(field(d.fields, "cover", "封面"));
    out.route = "/book/" + checkSlug(d);
  } else if (d.kind === "recommend") {
    const icon = field(d.fields, "icon", "图标");
    out.hero = d.fields.isImage === "true" ? await image(icon) : icon;
    out.route = "/recommend";
  } else out.route = "/credits";
  const updated = await changeList(d, list, out.hero);
  out.files[path] = encode(updated.text);
  out.base = updated.base;
  out.detail = updated.detail;
}
export async function prepare(entry: Entry, git: Source, lib: Library) {
  const out: Change = {
    sha: await git.head(),
    files: {},
    images: {},
    body: "",
    detail: "",
    route: "",
    base: "",
    hero: "",
  };
  if (entry.draft.kind === "post") await writePost(entry, out, git, lib);
  else await writeList(entry.draft, out, git, lib);
  if (entry.draft.base === out.base) throw Error("发布内容没有变化。");
  return out;
}
export async function catalog(git: Source, kind: Kind) {
  const sha = await git.head();
  if (kind !== "post") {
    const list = loadList(kind, await git.read(dataPath(kind), sha));
    const options =
      kind === "recommend"
        ? list.map((r) => ("title" in r ? r.title : ""))
        : [];
    return { entries: await remoteDrafts(kind, list), options };
  }
  const dirs = await git.list(posts, sha);
  const entries: Entry[] = [];
  const categories = new Set<string>();
  for (let i = 0; i < dirs.length; i += 4) {
    const batch = dirs.slice(i, i + 4);
    const texts = await Promise.all(
      batch.map((s) => git.read(postPath(s), sha)),
    );
    for (const [j, raw] of texts.entries()) {
      if (!raw) continue;
      const { meta } = parseNote(raw);
      if (meta.category) categories.add(meta.category);
      const post = await remotePost(batch[j], raw);
      if (post) entries.push(post);
    }
  }
  return { entries, options: [...categories] };
}
