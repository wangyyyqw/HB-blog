import {
  App,
  Component,
  FuzzySuggestModal,
  Modal,
  Notice,
  setIcon,
  TFile,
} from "obsidian";
import type { Local, Notebook, RecordItem } from "./vault";
import { errorText } from "./vault";
import type { Kind } from "./model";
import type { Session, Settings } from "./status";

export interface Host {
  app: App;
  settings: Settings;
  notebook(): Notebook;
  session(): Session;
  edit(kind: Kind, file?: TFile): void;
  show(entry: Local): void;
  redraw(): void;
  watch(r: RecordItem): void;
  settingsDialog(): void;
}
export function handle(task: () => Promise<unknown>) {
  void task().catch((e) => new Notice(errorText(e), 7500));
}
export function button(
  parent: HTMLElement,
  label: string,
  action: () => unknown,
  icon?: string,
  accent = false,
) {
  const el = parent.createEl("button", { cls: accent ? "mod-cta" : "" });
  el.type = "button";
  if (icon) setIcon(el.createSpan({ cls: "gp-icon" }), icon);
  el.createSpan({ text: label });
  el.onclick = async () => {
    el.disabled = true;
    try {
      await action();
    } catch (e) {
      new Notice(errorText(e), 8000);
    } finally {
      el.disabled = false;
    }
  };
  return el;
}
export function openLink(root: HTMLElement, text: string, href: string) {
  if (!href.startsWith("https://")) return;
  return root.createEl("a", {
    text,
    href,
    cls: "external-link",
    attr: { target: "_blank", rel: "noopener noreferrer" },
  });
}
export class Panel extends Modal {
  host: Host;
  body: HTMLElement;
  foot: HTMLElement;
  life = new Component();
  constructor(host: Host, title: string) {
    super(host.app);
    this.host = host;
    this.modalEl.addClass("gp-modal");
    this.setTitle(title);
    this.contentEl.addClass("gp");
    this.body = this.contentEl.createDiv({ cls: "gp-body" });
    this.foot = this.contentEl.createDiv({ cls: "gp-actions" });
  }
  onOpen() {
    this.life.load();
  }
  onClose() {
    this.life.unload();
    this.contentEl.empty();
  }
}
export class FilePicker extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    private image: boolean,
    private select: (file: TFile) => void,
  ) {
    super(app);
    this.setPlaceholder(image ? "搜索库内图片" : "选择要发布的 Markdown 笔记");
  }
  getItems() {
    return this.image
      ? this.app.vault
          .getFiles()
          .filter((f) => /^(png|jpe?g|gif|webp|avif)$/i.test(f.extension))
      : this.app.vault.getMarkdownFiles();
  }
  getItemText(f: TFile) {
    return f.path;
  }
  onChooseItem(f: TFile) {
    this.select(f);
  }
}
