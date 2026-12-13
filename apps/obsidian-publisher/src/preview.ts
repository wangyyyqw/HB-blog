import { MarkdownRenderer, Notice } from "obsidian";
import { publicName } from "./catalog";
import { hashDraft, names } from "./model";
import type { Change } from "./publish";
import { publish, siteUrl } from "./status";
import type { Session } from "./status";
import { button, Panel, handle } from "./ui";
import type { Host } from "./ui";
import type { Local } from "./vault";

export class Preview extends Panel {
  constructor(
    host: Host,
    private session: Session,
    private entry: Local,
    private out: Change,
  ) {
    super(host, "确认发布 · " + names[entry.draft.kind]);
  }
  onOpen() {
    super.onOpen();
    const { settings } = this.session;
    const { kind, fields: f } = this.entry.draft;
    const target = siteUrl(settings, this.out.route);
    this.body.addClass("gp-stack");
    this.body.createDiv({
      cls: "gp-muted",
      text:
        settings.repo +
        " · " +
        settings.branch +
        " · " +
        this.out.sha.slice(0, 7),
    });
    this.body.createDiv({ cls: "gp-url", text: target });
    this.card();
    if (kind === "post") this.article();
    if (kind === "book" && (f.password || this.entry.draft.links.length))
      this.body.createDiv({
        cls: "gp-warn",
        text: "下载链接及提取码将随页面公开，请确认可以分享。",
      });
    if (kind === "credit" && f.mask === "false")
      this.body.createDiv({
        cls: "gp-warn",
        text: "你已取消打码，真实昵称会写入仓库并公开展示。",
      });
    this.files();
    button(
      this.foot,
      "返回编辑",
      () => {
        this.close();
        this.host.show(this.entry);
      },
      "arrow-left",
    );
    button(this.foot, "确认发布", () => this.send(), "send", true);
  }
  private card() {
    const { kind, fields: f } = this.entry.draft;
    const wrap = this.body.createDiv({ cls: "gp-card gp-preview" });
    const hero = this.out.hero;
    if (kind === "recommend" && f.isImage === "false")
      wrap.createSpan({ text: hero, cls: "gp-emoji" });
    else if (hero) {
      const src = this.out.images[hero] ?? this.toUrl(hero);
      const img = wrap.createEl("img", {
        attr: { src, alt: f.title, referrerpolicy: "no-referrer" },
      });
      img.className = "gp-" + kind;
      if (f.imageFit === "contain") img.style.objectFit = "contain";
    }
    const text = wrap.createDiv();
    text.createEl("strong", {
      text: kind === "credit" ? publicName(f) : f.title,
    });
    if (kind === "credit")
      text.createDiv({ text: "¥" + f.score + " · " + f.date });
    if (kind === "recommend") text.createDiv({ text: f.desc });
    if (kind === "post")
      text.createDiv({ text: f.date + " · " + f.category + " · " + f.tags });
    if (kind === "book") {
      const rating =
        f.source === "none" || !Number(f.rating)
          ? "暂无评分"
          : (f.source === "weread" ? "微信读书 " : "豆瓣 ") +
            Number(f.rating).toFixed(1);
      text.createDiv({ text: f.author + " · " + rating });
      text.createDiv({
        text: [f.publisher, f.pubdate, f.isbn].filter(Boolean).join(" · "),
      });
      if (f.intro) text.createEl("p", { text: f.intro });
    }
  }
  private toUrl(target: string) {
    if (target.startsWith("/")) return siteUrl(this.session.settings, target);
    return target;
  }
  private article() {
    this.body.createDiv({
      cls: "gp-muted",
      text: "笔记排版预览，样式以网站为准。",
    });
    const area = this.body.createDiv({ cls: "markdown-rendered gp-article" });
    const body = this.out.body.replace(
      /\/assets\/images\/[\w.\/-]+/g,
      (path) => this.out.images[path] ?? this.toUrl(path),
    );
    handle(() =>
      MarkdownRenderer.render(
        this.app,
        body,
        area,
        this.entry.file?.path || "",
        this.life,
      ),
    );
  }
  private files() {
    const files = Object.keys(this.out.files);
    const details = this.body.createEl("details");
    details.createEl("summary", {
      text:
        "查看公开内容 · " +
        files.length +
        " 个文件，" +
        Object.keys(this.out.images).length +
        " 张本地图片",
    });
    for (const path of files)
      details.createDiv({ cls: "gp-muted", text: path });
    details.createEl("pre", { text: this.out.detail });
  }
  private async send() {
    if (!this.entry.file) throw Error("未保存草稿。");
    const current = await this.session.book.open(this.entry.file);
    if (
      current.draft.id !== this.entry.draft.id ||
      (await hashDraft(current)) !== (await hashDraft(this.entry))
    )
      throw Error("草稿已更改，请重新预览。");
    this.close();
    new Notice("正在提交到 GitHub…");
    try {
      const r = await publish(this.session, this.entry, this.out);
      new Notice("已提交 " + r.sha?.slice(0, 7) + "，正在等待部署。");
      this.host.watch(r);
    } finally {
      this.host.redraw();
    }
  }
}
