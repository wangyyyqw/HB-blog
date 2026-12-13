import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import { createDraft, display, hashDraft, names } from "./model";
import type { Entry, Kind } from "./model";
import { catalog } from "./publish";
import { refresh, siteUrl } from "./status";
import { button, handle, openLink, Panel } from "./ui";
import type { Host } from "./ui";
import type { RecordItem } from "./vault";

export const viewId = "hb-blog-home";
const actions: Record<Kind, [string, string]> = {
  post: ["发布博客", "pen-line"],
  book: ["发布图书", "book-open"],
  recommend: ["增加推荐", "star"],
  credit: ["增加致谢", "heart"],
};
function searchable(panel: Panel) {
  const search = panel.body.createEl("input", {
    type: "search",
    placeholder: "搜索标题、类型或日期",
    cls: "gp-search",
  });
  const list = panel.body.createDiv({ cls: "gp-list" });
  search.oninput = () => {
    for (const el of list.children)
      (el as HTMLElement).hidden = !el.textContent
        ?.toLowerCase()
        .includes(search.value.toLowerCase());
  };
  return list;
}
function row(root: HTMLElement, title: string, desc: string) {
  const item = root.createDiv({ cls: "gp-item" });
  const text = item.createDiv();
  text.createEl("strong", { text: title });
  const sub = text.createDiv({ cls: "gp-muted", text: desc });
  return { item, sub };
}
function recordRow(host: Host, root: HTMLElement, r: RecordItem) {
  const { item, sub } = row(root, r.title, r.state + " · " + r.time);
  if (
    host.settings.site &&
    r.state === "已上线" &&
    r.repo === host.settings.repo
  )
    openLink(item, "查看", siteUrl(host.settings, r.route));
  else
    button(
      item,
      "刷新",
      async () => {
        await refresh(host.session(), r);
        item.empty();
        const temp = document.createElement("div");
        recordRow(host, temp, r);
        item.replaceWith(...temp.children);
        host.redraw();
      },
      "refresh-cw",
    );
  if (r.sha)
    openLink(
      sub,
      "提交 " + r.sha.slice(0, 7),
      "https://github.com/" + r.repo + "/commit/" + r.sha,
    );
  if (r.url?.startsWith("https://github.com/")) openLink(sub, "部署", r.url);
}
class Collection extends Panel {
  constructor(
    host: Host,
    private tab: "草稿箱" | "已发布内容" | "发布记录",
  ) {
    super(host, tab);
  }
  onOpen() {
    super.onOpen();
    const list = searchable(this);
    if (this.tab === "已发布内容") this.online(list);
    else
      handle(async () => {
        if (this.tab === "草稿箱") await this.drafts(list);
        else
          for (const r of await this.host.notebook().records())
            recordRow(this.host, list, r);
        if (!list.children.length)
          list.createDiv({ cls: "gp-muted", text: "还没有记录。" });
      });
  }
  private async drafts(list: HTMLElement) {
    const book = this.host.notebook();
    for (const e of book.drafts()) {
      if (!e.file) continue;
      const entry = await book.open(e.file);
      const d = entry.draft;
      const state = !d.base
        ? "草稿"
        : d.savedHash === (await hashDraft(entry))
          ? "已同步"
          : "待更新";
      const { item } = row(list, display(d), names[d.kind] + " · " + state);
      button(item, "编辑", () => {
        this.close();
        this.host.show(entry);
      });
    }
  }
  private online(list: HTMLElement) {
    const tabs = this.body.createDiv({ cls: "gp-tabs" });
    list.before(tabs);
    for (const kind of Object.keys(names) as Kind[]) {
      button(tabs, names[kind], async () => {
        tabs
          .querySelectorAll("button")
          .forEach((b) =>
            b.toggleClass("is-active", b.textContent === names[kind]),
          );
        list.setText("正在从 GitHub 读取…");
        const { entries } = await catalog(this.host.session().git, kind).catch(
          (e) => {
            list.setText("读取失败，请检查连接后点击分类重试。");
            throw e;
          },
        );
        if (
          !tabs.querySelector(".is-active")?.textContent?.includes(names[kind])
        )
          return;
        list.empty();
        for (const entry of entries) this.remote(list, entry);
        if (!entries.length) list.setText("该类型还没有使用插件发布的内容。");
      });
    }
    tabs.querySelector("button")?.click();
  }
  private remote(list: HTMLElement, entry: Entry) {
    const book = this.host.notebook();
    const d = entry.draft;
    const local = book.drafts().find((v) => v.draft.id === d.id);
    const conflict = local && local.draft.base !== d.base;
    const { item } = row(
      list,
      display(d),
      conflict ? "存在冲突 · 本地副本已保留" : names[d.kind],
    );
    if (conflict)
      button(item, "对比", async () => {
        const panel = new Panel(this.host, "远端内容 · 不覆盖本地草稿");
        panel.body.createEl("pre", {
          text: JSON.stringify(d.fields, null, 2) + "\n" + entry.body,
        });
        panel.body.createEl("p", {
          text: "先备份本地改动，移除旧笔记的 gkblog 属性，再找回远端版本并合并。",
        });
        panel.open();
      });
    else
      button(item, local ? "编辑" : "找回", async () => {
        const value = local?.file
          ? await book.open(local.file)
          : await book.restore(entry);
        this.close();
        if (d.kind === "post" && value.file)
          await this.app.workspace.getLeaf().openFile(value.file);
        this.host.show(value);
      });
  }
}
export class Center extends ItemView {
  constructor(
    leaf: WorkspaceLeaf,
    private host: Host,
  ) {
    super(leaf);
  }
  getViewType() {
    return viewId;
  }
  getDisplayText() {
    return "HB 博客发布助手";
  }
  getIcon() {
    return "feather";
  }
  async onOpen() {
    this.draw();
  }
  draw() {
    const root = this.contentEl;
    root.empty();
    root.addClass("gp", "gp-center");
    const header = root.createDiv({ cls: "gp-head" });
    header.createEl("strong", { text: "HB 博客发布助手" });
    button(header, "设置", () => this.host.settingsDialog(), "settings");
    root.createDiv({
      cls: "gp-muted",
      text: this.host.settings.repo
        ? this.host.settings.repo + " · " + this.host.settings.branch
        : "请在设置中填写自己的仓库和网站地址。",
    });
    const grid = root.createDiv({ cls: "gp-grid" });
    for (const kind of Object.keys(actions) as Kind[]) {
      const [label, icon] = actions[kind];
      button(
        grid,
        label,
        () =>
          kind === "post"
            ? this.host.show({ draft: createDraft(kind), body: "" })
            : this.host.edit(kind),
        icon,
      );
    }
    const nav = root.createDiv({ cls: "gp-stack" });
    button(nav, "发布当前笔记", () => this.host.edit("post"), "send");
    for (const tab of ["草稿箱", "已发布内容", "发布记录"] as const)
      button(
        nav,
        tab,
        () => new Collection(this.host, tab).open(),
        tab === "草稿箱" ? "folder" : "list",
      );
    root.createEl("h4", { text: "最近发布" });
    const list = root.createDiv({ cls: "gp-list" });
    handle(async () => {
      const records = await this.host.notebook().records();
      for (const r of records.slice(0, 5)) recordRow(this.host, list, r);
      if (!records.length)
        list.setText("可离线保存草稿，首次发布前请配置 GitHub。");
    });
    const foot = root.createDiv({ cls: "gp-actions" });
    if (this.host.settings.site)
      openLink(foot, "打开博客", siteUrl(this.host.settings, "/"));
    button(
      foot,
      "刷新状态",
      async () => {
        for (const r of await this.host.notebook().records())
          if (["待确认", "提交中", "部署中"].includes(r.state))
            await refresh(this.host.session(), r);
        this.draw();
        new Notice("状态已刷新。");
      },
      "refresh-cw",
    );
  }
}
