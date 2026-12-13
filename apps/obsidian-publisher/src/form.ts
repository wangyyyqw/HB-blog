import { Notice } from "obsidian";
import { makeSlug, names } from "./model";
import type { Fields } from "./model";
import { publicName } from "./catalog";
import { catalog, prepare } from "./publish";
import type { Local } from "./vault";
import { button, FilePicker, Panel } from "./ui";
import type { Host } from "./ui";
import { Preview } from "./preview";
import { newPost } from "./new-post";
import { importImage } from "./attachment";

type Option = [string, string];
type InputOptions = {
  type?: string;
  hint?: string;
  options?: Option[];
  multi?: boolean;
  max?: number;
  disabled?: boolean;
};
export function input(
  root: HTMLElement,
  label: string,
  field: [Fields, string],
  opts: InputOptions = {},
) {
  const [fields, k] = field;
  const group = root.createEl("label", { cls: "gp-input" });
  group.createSpan({ text: label });
  const el = opts.options
    ? group.createEl("select")
    : opts.multi
      ? group.createEl("textarea")
      : group.createEl("input");
  if (el instanceof HTMLSelectElement) {
    for (const [value, text] of opts.options ?? [])
      el.createEl("option", { value, text });
  } else {
    if (el instanceof HTMLInputElement) el.type = opts.type || "text";
    el.placeholder = opts.hint || "";
    if (opts.max) el.maxLength = opts.max;
  }
  el.disabled = !!opts.disabled;
  el.value = fields[k] ?? "";
  el.oninput = el.onchange = () => {
    fields[k] = el.value;
  };
  return el;
}
function toggle(
  root: HTMLElement,
  label: string,
  fields: Fields,
  k: string,
  change?: () => void,
) {
  const row = root.createEl("label", { cls: "gp-check" });
  const el = row.createEl("input", { type: "checkbox" });
  el.checked = fields[k] !== "false";
  el.onchange = () => {
    fields[k] = String(el.checked);
    change?.();
  };
  row.createSpan({ text: label });
}
function fold(root: HTMLElement, label: string) {
  const group = root.createEl("details");
  group.createEl("summary", { text: label });
  return group.createDiv({ cls: "gp-stack" });
}
export class Form extends Panel {
  entry: Local;
  f: Fields;
  private pendingImage?: (source: string) => Promise<void>;
  constructor(host: Host, entry: Local) {
    const { draft } = entry;
    super(host, (draft.base ? "更新" : "发布") + names[draft.kind]);
    this.entry = entry;
    this.f = draft.fields;
  }
  onOpen() {
    super.onOpen();
    const { kind } = this.entry.draft;
    this.body.addClass("gp-stack");
    if (kind === "post" && !this.entry.file) return this.startPost();
    if (this.entry.file)
      this.body.createDiv({ cls: "gp-muted", text: this.entry.file.path });
    this[kind]();
    button(
      this.foot,
      "保存草稿",
      async () => {
        await this.host.notebook().save(this.entry, this.pendingImage);
        this.close();
        this.host.redraw();
        new Notice("草稿已保存到笔记库。");
      },
      "save",
    );
    button(this.foot, "预览发布", () => this.review(), "eye", true);
  }
  private startPost() {
    this.setTitle("新建博客");
    this.body.createDiv({
      cls: "gp-muted",
      text: "以下四项均为必填。笔记将保存在「博客」文件夹，写完后点击「发布当前笔记」。",
    });
    input(this.body, "文章标题", [this.f, "title"], { max: 110 });
    this.postBasics();
    button(this.foot, "取消", () => this.close());
    button(
      this.foot,
      "创建并写作",
      async () => {
        await newPost(this.app, this.entry.draft, this.pendingImage);
        this.close();
      },
      "pen-line",
      true,
    );
  }
  private async review() {
    const session = this.host.session();
    const local = this.entry;
    this.body.inert = this.foot.inert = true;
    try {
      await session.book.save(local, this.pendingImage);
      this.host.redraw();
      const change = await prepare(
        local,
        session.git,
        session.book.media(local.file?.path || ""),
      );
      if (!this.modalEl.isConnected) return;
      new Preview(this.host, session, local, change).open();
      this.close();
    } finally {
      this.body.inert = this.foot.inert = false;
    }
  }
  private titles(book = false) {
    const title = input(
      this.body,
      book ? "书名" : "文章标题",
      [this.f, "title"],
      { max: book ? undefined : 110 },
    );
    const slug = input(this.body, "网址标识", [this.f, "slug"], {
      disabled: !!this.entry.draft.base,
      hint: "小写字母、数字和连字符",
    });
    let auto =
      !this.entry.draft.base &&
      (!slug.value ||
        slug.value === makeSlug(title.value, this.entry.draft.id));
    slug.addEventListener("input", () => {
      auto = !slug.value;
    });
    title.addEventListener("input", () => {
      if (auto)
        slug.value = this.f.slug = makeSlug(title.value, this.entry.draft.id);
    });
  }
  private asset(root: HTMLElement, key = "cover") {
    const row = root.createDiv({ cls: "gp-row" });
    const el = input(
      row,
      key === "cover" ? "封面图片" : "图标图片",
      [this.f, key],
      { hint: "选择图片或填写网址" },
    );
    const picker = row.createEl("input", {
      type: "file",
      attr: { accept: "image/jpeg,image/png,image/gif,image/webp,image/avif" },
    });
    picker.hidden = true;
    picker.onchange = () => {
      const file = picker.files?.[0];
      if (!file) return;
      picker.value = "";
      el.value = this.f[key] = file.name;
      this.pendingImage = async (source) => {
        el.value = this.f[key] = await importImage(this.app, file, source);
        this.pendingImage = undefined;
      };
    };
    el.addEventListener("input", () => (this.pendingImage = undefined));
    button(row, "选图", () => picker.click(), "image");
    button(
      row,
      "库内选图",
      () =>
        new FilePicker(this.app, true, (file) => {
          this.pendingImage = undefined;
          el.value = this.f[key] = file.path;
        }).open(),
      "folder",
    );
  }
  private category(post: boolean) {
    const key = post ? "category" : "section";
    const row = this.body.createDiv({ cls: "gp-row" });
    const el = input(row, post ? "文章分类" : "推荐分类", [this.f, key], {
      hint: "手动填写或从网站选择",
    });
    const select = row.createEl("select", {
      attr: { "aria-label": "从网站选择分类" },
    });
    select.createEl("option", { text: "选择分类", value: "" });
    select.onchange = () => {
      if (select.value) el.value = this.f[key] = select.value;
    };
    const load = async () => {
      const { options } = await catalog(
        this.host.session().git,
        this.entry.draft.kind,
      );
      select.empty();
      select.createEl("option", { text: "选择分类", value: "" });
      for (const value of options)
        select.createEl("option", { text: value, value });
      select.focus();
      new Notice("已读取 " + options.length + " 个分类。");
    };
    button(row, "读取", load, "refresh-cw");
  }
  private postBasics() {
    this.category(true);
    input(this.body, "标签 · 2 至 5 个", [this.f, "tags"], {
      hint: "用逗号或空格分隔",
    });
    this.asset(this.body);
  }
  private post() {
    this.titles();
    this.postBasics();
    const row = this.body.createDiv({ cls: "gp-cols" });
    input(row, "发布日期", [this.f, "date"], { type: "date" });
    input(row, "语言", [this.f, "lang"], {
      options: [
        ["zh", "中文"],
        ["en", "英文"],
      ],
    });
    input(this.body, "摘要 · 最多 120 字", [this.f, "description"], {
      multi: true,
      max: 120,
    });
    const extra = fold(this.body, "更多设置");
    input(extra, "眉题", [this.f, "caption"]);
    input(extra, "字数", [this.f, "wordCount"], {
      type: "number",
      hint: "留空自动统计",
    });
    toggle(extra, "在列表和 RSS 中显示", this.f, "listed");
    this.body.createDiv({
      cls: "gp-muted",
      text: "只发布当前正文与选定属性，自动上传引用图片。不列出仍可通过网址访问。",
    });
  }
  private book() {
    this.titles(true);
    input(this.body, "作者", [this.f, "author"]);
    this.asset(this.body);
    const row = this.body.createDiv({ cls: "gp-cols" });
    const source = input(row, "评分来源", [this.f, "source"], {
      options: [
        ["none", "暂无评分"],
        ["douban", "豆瓣"],
        ["weread", "微信读书"],
      ],
    });
    const rating = input(row, "评分 · 0 到 10", [this.f, "rating"], {
      type: "number",
      disabled: this.f.source === "none",
    });
    source.addEventListener(
      "change",
      () => (rating.disabled = source.value === "none"),
    );
    const extra = fold(this.body, "出版信息与简介");
    for (const [key, label] of Object.entries({
      publisher: "出版社",
      pubdate: "出版日期",
      translator: "译者",
      pages: "页数",
      isbn: "ISBN",
      intro: "内容简介",
    }))
      input(extra, label, [this.f, key], { multi: key === "intro" });
    this.downloads(fold(this.body, "下载资源"));
  }
  private downloads(root: HTMLElement) {
    root.empty();
    const links = this.entry.draft.links;
    links.forEach((row, index) => {
      const wrap = root.createDiv({ cls: "gp-card gp-stack" });
      input(wrap, "资源名称", [row, "label"]);
      input(wrap, "链接", [row, "url"]);
      input(wrap, "说明", [row, "description"]);
      button(
        wrap,
        "移除此链接",
        () => {
          links.splice(index, 1);
          this.downloads(root);
        },
        "minus",
      );
    });
    button(
      root,
      "添加下载链接",
      () => {
        links.push({ label: "", url: "" });
        this.downloads(root);
      },
      "plus",
    );
    input(root, "提取码 · 随图书公开", [this.f, "password"]);
  }
  private recommend() {
    this.category(false);
    const section = fold(this.body, "新分类信息 · 仅首次新增需要");
    input(section, "英文眉题", [this.f, "eyebrow"]);
    input(section, "分类简介", [this.f, "sectionDesc"]);
    input(this.body, "名称", [this.f, "title"]);
    input(this.body, "链接", [this.f, "link"], { hint: "https://" });
    input(this.body, "简介", [this.f, "desc"], { multi: true });
    const type = input(this.body, "图标类型", [this.f, "isImage"], {
      options: [
        ["false", "Emoji"],
        ["true", "图片"],
      ],
    });
    const wrap = this.body.createDiv({ cls: "gp-stack" });
    const draw = () => {
      wrap.empty();
      if (type.value === "false") input(wrap, "图标", [this.f, "icon"]);
      else {
        this.asset(wrap, "icon");
        input(wrap, "图片显示", [this.f, "imageFit"], {
          options: [
            ["contain", "完整显示"],
            ["cover", "裁切填充"],
          ],
        });
      }
    };
    type.addEventListener("change", () => {
      this.pendingImage = undefined;
      this.f.icon = type.value === "true" ? "" : "📚";
      draw();
    });
    draw();
  }
  private credit() {
    const el = input(this.body, "支持者昵称", [this.f, "username"], {
      hint: "可留空，显示为匿名支持者",
    });
    const score = input(this.body, "赞助金额（元）", [this.f, "score"], {
      type: "number",
    });
    const row = this.body.createDiv({ cls: "gp-row" });
    for (const amount of ["1", "5", "10"])
      button(row, "¥" + amount, () => (score.value = this.f.score = amount));
    input(this.body, "赞助时间", [this.f, "date"], {
      hint: "YYYY-MM-DD HH:mm:ss",
    });
    const text = this.body.createDiv({ cls: "gp-card" });
    const draw = () => text.setText("公开显示为 " + publicName(this.f));
    toggle(this.body, "在设备上隐藏真实昵称", this.f, "mask", draw);
    el.addEventListener("input", draw);
    draw();
    this.body.createDiv({
      cls: "gp-muted",
      text: "原昵称留在库内草稿。启用笔记同步时，草稿也会按你的同步设置传输。",
    });
  }
}
