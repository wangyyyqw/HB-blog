import { App, normalizePath, TFile } from "obsidian";
import { z } from "zod";
import { stripPrivate } from "./markdown";
import {
  createDraft,
  draftSchema,
  hashDraft,
  names,
  note,
  parseNote,
  splitTags,
} from "./model";
import { postProperties, readPostProperties } from "./new-post";
import type { Draft, Entry } from "./model";
import type { Library } from "./publish";

export type Local = Entry & { file?: TFile };
export const recordSchema = z.object({
  marker: z.uuid(),
  id: z.uuid(),
  kind: draftSchema.shape.kind,
  title: z.string(),
  time: z.string(),
  repo: z.string(),
  branch: z.string(),
  route: z.string(),
  base: z.string(),
  previous: z.string().optional(),
  hash: z.string(),
  sha: z.string().optional(),
  url: z.string().optional(),
  state: z.enum([
    "提交中",
    "待确认",
    "部署中",
    "已上线",
    "发布失败",
    "存在冲突",
    "部署失败",
  ]),
});
export type RecordItem = z.infer<typeof recordSchema>;
export function errorText(err: unknown) {
  return err instanceof Error ? err.message : "操作失败，请重试。";
}
export function location(root: string) {
  if (
    !root.trim() ||
    root
      .split(/[\\/]/)
      .some((s) => !s.trim() || s.startsWith(".") || /[:*?"<>|]/.test(s))
  )
    throw Error("请选择笔记库内可见的目录。");
  return normalizePath(root);
}
export function metadata(meta: unknown): Draft | undefined {
  if (!meta) return;
  const parsed = draftSchema.safeParse(meta);
  if (!parsed.success) throw Error("笔记中的 gkblog 发布属性不完整。");
  return parsed.data;
}
export function fromNote(text: string, title: string): Entry {
  const { meta, body } = parseNote(text);
  const saved = metadata(meta.gkblog);
  if (saved && saved.kind !== "post") return { draft: saved, body: "" };
  const draft = saved ?? createDraft("post");
  readPostProperties(draft, meta, saved ? undefined : title);
  if (!draft.fields.description && (!saved || draft.noteProperties))
    draft.fields.description = stripPrivate(body)
      .replace(/```[\s\S]*?```|!?(\[\[.*?\]\]|\[.*?\]\(.*?\))|^#+ .*$/gm, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
  return { draft, body };
}
export class Notebook {
  constructor(
    readonly app: App,
    readonly root: string,
  ) {}
  get vault() {
    return this.app.vault;
  }
  async ensure(dir: string) {
    if (!this.vault.getAbstractFileByPath(dir))
      await this.vault.createFolder(dir);
  }
  async open(file: TFile): Promise<Local> {
    if (file.extension !== "md") throw Error("请选择 Markdown 笔记。");
    return { ...fromNote(await this.vault.read(file), file.basename), file };
  }
  drafts() {
    const entries: Local[] = [];
    for (const file of this.vault.getMarkdownFiles()) {
      const meta = this.app.metadataCache.getFileCache(file)?.frontmatter;
      if (!meta?.gkblog) continue;
      const parsed = draftSchema.safeParse(meta.gkblog);
      if (!parsed.success) continue;
      readPostProperties(parsed.data, meta);
      entries.push({ draft: parsed.data, body: "", file });
    }
    return entries.sort(
      (a, b) => (b.file?.stat.mtime || 0) - (a.file?.stat.mtime || 0),
    );
  }
  async save(entry: Local, importImage?: (source: string) => Promise<void>) {
    const { draft: d } = entry;
    if (entry.file) {
      const { body } = parseNote(await this.vault.read(entry.file));
      if (d.kind === "post" && body !== entry.body)
        throw Error("笔记正文已改变，请重新打开预览。");
      await importImage?.(entry.file.path);
      await this.app.fileManager.processFrontMatter(entry.file, (meta) => {
        const old = metadata(meta.gkblog);
        if (old && (old.id !== d.id || old.base !== d.base))
          throw Error("笔记已在其他设备上修改，请重新打开。");
        if (d.kind === "post" && d.noteProperties) {
          d.fields.tags = splitTags(d.fields.tags || "").join(", ");
          Object.assign(meta, postProperties(d));
        } else meta.gkblog = JSON.parse(JSON.stringify(d));
      });
      if (d.kind === "post")
        entry.body = parseNote(await this.vault.read(entry.file)).body;
      return;
    }
    const dir = location(this.root) + "/草稿/" + names[d.kind];
    await this.ensure(dir);
    const stem = d.kind === "post" ? d.fields.slug : d.id;
    if (!/^[a-z0-9-]+$/.test(stem)) throw Error("笔记文件名无效。");
    const path = dir + "/" + stem + ".md";
    if (this.vault.getAbstractFileByPath(path))
      throw Error("当前笔记库已有同名草稿，请从草稿箱打开。");
    await importImage?.(path);
    entry.file = await this.vault.create(path, note({ gkblog: d }, entry.body));
  }
  media(source: string): Library {
    const resolve = (name: string) =>
      this.app.metadataCache.getFirstLinkpathDest(name, source);
    return {
      image: async (name) => {
        const file = resolve(name);
        if (!file || !file.extension.match(/^(?:png|jpe?g|webp|gif|avif)$/i))
          throw Error("未找到库内图片「" + name + "」。");
        return {
          bytes: new Uint8Array(await this.vault.readBinary(file)),
          preview: this.vault.getResourcePath(file),
        };
      },
      article: async (name) => {
        const file = resolve(name);
        if (!file || file.extension !== "md") return null;
        const d = metadata(parseNote(await this.vault.read(file)).meta.gkblog);
        if (d?.kind !== "post" || !d.publishedSlug) return null;
        return { id: d.id, slug: d.publishedSlug };
      },
    };
  }
  async records() {
    const dir = location(this.root) + "/发布记录/";
    const records: RecordItem[] = [];
    for (const file of this.vault
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(dir))) {
      const value = parseNote(await this.vault.read(file)).meta.gkblogRecord;
      const parsed = recordSchema.safeParse(value);
      if (parsed.success) records.push(parsed.data);
    }
    return records.sort((a, b) => b.time.localeCompare(a.time));
  }
  async log(r: RecordItem) {
    const dir = location(this.root) + "/发布记录";
    await this.ensure(dir);
    const path = dir + "/" + r.marker + ".md";
    const file = this.vault.getFileByPath(path);
    const text = note({ gkblogRecord: r }, r.title + " · " + r.state + "\n");
    if (!file) await this.vault.create(path, text);
    else
      await this.vault.process(file, (old) => {
        if (parseNote(old).meta.gkblogRecord?.marker !== r.marker)
          throw Error("记录文件发生冲突。");
        return text;
      });
  }
  async associate(r: RecordItem, file?: TFile) {
    const target = file ?? this.drafts().find((e) => e.draft.id === r.id)?.file;
    if (!target) return;
    await this.app.fileManager.processFrontMatter(target, (meta) => {
      const d = metadata(meta.gkblog);
      if (d?.id !== r.id || d.base !== r.previous) return;
      d.base = r.base;
      d.savedHash = r.hash;
      if (d.kind === "post" || d.kind === "book")
        d.publishedSlug = r.route.split("/").pop();
      meta.gkblog = d;
    });
  }
  async restore(entry: Entry) {
    const matches = this.drafts().filter((x) => x.draft.id === entry.draft.id);
    if (matches.length)
      throw Error(
        "本地已有这条内容。请从草稿箱打开，若有冲突请先备份并移走本地副本。",
      );
    entry.draft.savedHash = await hashDraft(entry);
    const local: Local = { ...entry };
    await this.save(local);
    return local;
  }
}
