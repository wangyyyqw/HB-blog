import assert from "node:assert/strict";
import test from "node:test";
import { syncShelf } from "../apps/gkBlog/scripts/sync-neodb.js";

const latest = { item: { uuid: "a" }, created_time: "2026-01-02" };
const older = { item: { uuid: "b" }, created_time: "2026-01-01" };

test("首条不变时仍同步后续分页的修改和删除，跨分类去重后统计", async (t) => {
  let history = [older];
  t.mock.method(globalThis, "fetch", async (url) => {
    const params = new URL(url).searchParams;
    const category = params.get("category");
    if (category === "movie") {
      const count = 1 + history.length;
      const data = params.get("page") === "1" ? [latest] : history;
      return Response.json({ data, pages: count, count });
    }
    if (category === "tv")
      return Response.json({ data: [latest], pages: 1, count: 1 });
    return Response.json({ data: [], pages: 0, count: 0 });
  });
  assert.deepEqual(await syncShelf("test"), {
    data: [latest, older],
    pages: 1,
    count: 2,
  });
  history = [{ ...older, rating_grade: 9 }];
  assert.equal((await syncShelf("test")).data[1].rating_grade, 9);
  history = [];
  assert.deepEqual(await syncShelf("test"), {
    data: [latest],
    pages: 1,
    count: 1,
  });
});

test("拒绝不完整的分页和失败的请求", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ data: [latest], pages: 1, count: 2 }),
  );
  await assert.rejects(syncShelf("test"), /不完整/);
  upstream.mock.mockImplementation(
    async () => new Response(null, { status: 503 }),
  );
  await assert.rejects(syncShelf("test"), /503/);
});
