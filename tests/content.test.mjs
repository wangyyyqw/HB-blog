import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

test("图书路径和推荐分组唯一，推荐图标的裁切方式有效", () => {
  const dir = "apps/gkBlog/src/data/content";
  const books = readJson(`${dir}/books.json`);
  const sections = readJson(`${dir}/recommendations.json`);
  assert.equal(new Set(books.map((book) => book.id)).size, books.length);
  assert.equal(new Set(sections.map((s) => s.title)).size, sections.length);
  for (const item of sections.flatMap((s) => s.items)) {
    assert.ok(
      [undefined, "cover", "contain"].includes(item.imageFit),
      item.title,
    );
  }
});

test("NeoDB 识别现有图书并生成独立 JSON，不修改已发布书架", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "gkblog-books-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "scripts"));
  mkdirSync(join(cwd, "src/data/content"), { recursive: true });
  const script = "scripts/fetch-neodb-books.js";
  copyFileSync(`apps/gkBlog/${script}`, join(cwd, script));
  const catalog = join(cwd, "src/data/content/books.json");
  const existing = [{ id: "existing" }];
  writeFileSync(catalog, JSON.stringify(existing));
  const item = { uuid: "new", title: '带"引号"的书', author: ["甲", "乙"] };
  const fixture = [{ item: { uuid: "existing" } }, { item }];
  writeFileSync(join(cwd, "fixture.json"), JSON.stringify(fixture));
  const output = execFileSync(process.execPath, [script], {
    cwd,
    encoding: "utf8",
    env: { NEODB_FIXTURE: "fixture.json" },
  });
  assert.match(output, /其中 1 条尚未出现在 books.json 中/);
  assert.deepEqual(readJson(catalog), existing);
  const [, result] = readJson(join(cwd, "src/data/books.neodb.json"));
  assert.equal(result.title, item.title);
  assert.equal(result.author, "甲 / 乙");
  assert.equal(result.rating, 0);
});
