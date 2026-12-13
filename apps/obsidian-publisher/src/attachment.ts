import { fileStem } from "./model";
import type { App } from "obsidian";
import { imageType } from "./publish";

export async function importImage(app: App, file: File, source: string) {
  const data = await file.arrayBuffer();
  const extension = imageType(new Uint8Array(data));
  const stem = fileStem(file.name.replace(/\.[^.]+$/, ""));
  const path = await app.fileManager.getAvailablePathForAttachment(
    (stem || "图片") + "." + extension,
    source,
  );
  return (await app.vault.createBinary(path, data)).path;
}
