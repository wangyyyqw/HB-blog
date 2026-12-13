import assert from "node:assert/strict";
import test from "node:test";
import { resolveImageUrl } from "../apps/gkBlog/src/helpers/image.ts";
import worker from "../worker/index.ts";

const source = "https://images.unsplash.com/photo.jpg";
function proxy(url, method = "GET") {
  return worker.fetch(
    new Request("https://example.org/img?url=" + encodeURIComponent(url), {
      method,
    }),
  );
}

test("在请求上游之前拒绝不受支持的地址和方法", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", () => assert.fail());
  assert.equal((await proxy("http://images.unsplash.com/a")).status, 400);
  assert.equal((await proxy("https://example.org/a")).status, 403);
  assert.equal((await proxy(source, "POST")).status, 405);
  assert.equal(upstream.mock.callCount(), 0);
});

test("不跟随重定向，不转发非图片响应", async (t) => {
  const responses = [
    Response.redirect("https://example.org"),
    new Response(null),
    new Response(null, { headers: { "Content-Type": "text/html" } }),
    new Response(null, { headers: { "Content-Type": "image/svg+xml" } }),
  ];
  t.mock.method(globalThis, "fetch", (_, options) => {
    assert.equal(options.redirect, "manual");
    return responses.shift();
  });
  for (let i = 0; i < 4; i++) {
    const response = await proxy(source);
    assert.equal(response.status, 502);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
});

test("图片保留内容、类型和缓存标识，HEAD 不返回正文", async (t) => {
  const upstream = t.mock.method(
    globalThis,
    "fetch",
    (_, { method }) =>
      new Response(method === "HEAD" ? null : "图片", {
        headers: {
          "Content-Type": "IMAGE/JPEG; charset=binary",
          ETag: '"abc"',
        },
      }),
  );
  const response = await proxy(source);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "图片");
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("ETag"), '"abc"');
  assert.equal((await proxy(source, "HEAD")).body, null);
  assert.equal(upstream.mock.calls[1].arguments[1].method, "HEAD");
});

test("图床仅在开启代理时改写，本地资源始终直连", (t) => {
  const previous = process.env.NEXT_PUBLIC_IMAGE_PROXY;
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_IMAGE_PROXY;
    else process.env.NEXT_PUBLIC_IMAGE_PROXY = previous;
  });
  process.env.NEXT_PUBLIC_IMAGE_PROXY = "0";
  assert.equal(resolveImageUrl(source), source);
  process.env.NEXT_PUBLIC_IMAGE_PROXY = "1";
  assert.equal(
    resolveImageUrl(source),
    "/img?url=" + encodeURIComponent(source),
  );
  assert.equal(resolveImageUrl("/assets/cover.jpg"), "/assets/cover.jpg");
});
