import {
  Notice,
  Plugin,
  PluginSettingTab,
  requestUrl,
  SecretComponent,
  Setting,
  TFile,
} from "obsidian";
import { Center, viewId } from "./center";
import { Form } from "./form";
import { Github } from "./github";
import { createDraft, names } from "./model";
import type { Kind } from "./model";
import { defaults, refresh, siteUrl } from "./status";
import type { Settings } from "./status";
import { button, FilePicker, handle, Panel } from "./ui";
import { location, Notebook, errorText } from "./vault";
import type { Local, RecordItem } from "./vault";

export default class Publisher extends Plugin {
  settings: Settings = { ...defaults };
  async onload() {
    this.settings = { ...defaults, ...(await this.loadData()) };
    this.registerView(viewId, (leaf) => new Center(leaf, this));
    this.addSettingTab(new Preferences(this));
    this.addRibbonIcon("feather", "HB 博客发布助手", () =>
      handle(() => this.center()),
    );
    this.addCommand({
      id: "open",
      name: "打开发布中心",
      callback: () => handle(() => this.center()),
    });
    for (const kind of Object.keys(names) as Kind[])
      this.addCommand({
        id: "publish-" + kind,
        name: "发布" + names[kind],
        callback: () => this.edit(kind),
      });
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (file instanceof TFile && file.extension === "md")
          menu.addItem((item) =>
            item
              .setTitle("发布到博客")
              .setIcon("feather")
              .onClick(() => this.edit("post", file)),
          );
      }),
    );
  }
  async center() {
    const ws = this.app.workspace;
    const leaf =
      ws.getLeavesOfType(viewId)[0] ??
      ws.getRightLeaf(false) ??
      ws.getLeaf(true);
    if (leaf.view.getViewType() !== viewId)
      await leaf.setViewState({ type: viewId, active: true });
    await ws.revealLeaf(leaf);
    this.redraw();
  }
  redraw() {
    for (const { view } of this.app.workspace.getLeavesOfType(viewId))
      if (view instanceof Center) view.draw();
  }
  notebook() {
    return new Notebook(this.app, this.settings.root);
  }
  session() {
    const settings = { ...this.settings };
    const token = this.app.secretStorage.getSecret(settings.secret);
    const git = new Github(
      settings.repo,
      settings.branch,
      token || "",
      requestUrl,
    );
    return { settings, book: this.notebook(), git };
  }
  show(entry: Local) {
    new Form(this, entry).open();
  }
  edit(kind: Kind, file?: TFile) {
    if (kind !== "post")
      return this.show({ draft: createDraft(kind), body: "" });
    const source = file ?? this.app.workspace.getActiveFile();
    if (!source || source.extension !== "md") {
      new FilePicker(this.app, false, (f) => this.edit("post", f)).open();
      return;
    }
    handle(async () => {
      const entry = await this.notebook().open(source);
      if (entry.draft.kind !== "post")
        throw Error("请在草稿箱中编辑表单草稿。");
      this.show(entry);
    });
  }
  watch(r: RecordItem) {
    let count = 0;
    const poll = async () => {
      try {
        await refresh(this.session(), r);
        this.redraw();
        if (r.state !== "部署中") new Notice(r.title + " · " + r.state);
        else if (++count >= 24)
          new Notice("仍在等待部署，请稍后从发布记录刷新。");
        else schedule();
      } catch (e) {
        new Notice(errorText(e) + " 请在发布记录中重查。", 8000);
      }
    };
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(poll, 15000);
    };
    this.register(() => window.clearTimeout(timer));
    schedule();
  }
  settingsDialog() {
    const panel = new Panel(this, "发布设置");
    configure(this, panel.body);
    panel.open();
  }
}
function configure(host: Publisher, root: HTMLElement) {
  root.empty();
  root.addClass("gp");
  const data = { ...host.settings };
  for (const [name, key] of [
    ["GitHub 仓库", "repo"],
    ["发布分支", "branch"],
    ["网站地址", "site"],
    ["库内管理目录", "root"],
  ] as const)
    new Setting(root).setName(name).addText((el) =>
      el.setValue(data[key]).onChange((value) => {
        data[key] = value.trim();
      }),
    );
  const secret = new Setting(root)
    .setName("GitHub 令牌")
    .setDesc("使用密钥管理器选择或新建密钥。仅授权自己的博客仓库读写内容。");
  new SecretComponent(host.app, secret.controlEl)
    .setValue(data.secret)
    .onChange((id) => {
      data.secret = id || "";
    });
  const actions = root.createDiv({ cls: "gp-actions" });
  button(
    actions,
    "保存设置",
    async () => {
      if (!data.branch || !data.secret || !data.repo || !data.site)
        throw Error("请填写仓库、分支、网站地址并选择密钥。");
      data.root = location(data.root);
      data.site = new URL(siteUrl(data, "/")).origin;
      await host.saveData(data);
      host.settings = { ...data };
      host.redraw();
      new Notice("设置已保存。");
    },
    "save",
    true,
  );
  button(
    actions,
    "测试连接",
    async () => {
      const secret = host.app.secretStorage.getSecret(data.secret);
      const git = new Github(data.repo, data.branch, secret || "", requestUrl);
      const sha = await git.head();
      new Notice("仓库可读，当前提交 " + sha.slice(0, 7) + "。未执行写入。");
    },
    "plug",
  );
}
class Preferences extends PluginSettingTab {
  constructor(private host: Publisher) {
    super(host.app, host);
  }
  display() {
    configure(this.host, this.containerEl);
  }
}
