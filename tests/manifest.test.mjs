import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

test("文章清单和 RSS 按日期倒序并排除未列出的文章", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "gkblog-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const [slug, day, listed] of [
    ["early", 1, true],
    ["late", 2, true],
    ["hidden", 3, false],
  ]) {
    const dir = join(cwd, "src/pages/blog", slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "index.mdx"),
      `---\ntitle: ${slug}\ndate: "2026-01-0${day}"\nlisted: ${listed}\n---\n`,
    );
  }
  execFileSync(
    process.execPath,
    [resolve("apps/gkBlog/scripts/generate-blog-post-manifest.js")],
    { cwd },
  );
  for (const path of [
    "src/generated/blog-post-manifest.ts",
    "public/rss.xml",
  ]) {
    const content = readFileSync(join(cwd, path), "utf8");
    assert.match(content, /late[\s\S]*early/);
    assert.doesNotMatch(content, /hidden/);
  }
});
