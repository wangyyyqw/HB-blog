/**
 * Cloudflare Worker 入口
 *
 * 站点主体是 Workers 静态资源（apps/gkBlog/out），由 ASSETS 绑定提供。
 * 仅 /img 走本文件：把白名单图床的图片通过站点自身域名代理，规避源站直连慢的问题。
 */

/** 允许代理的图床域名 */
const ALLOWED_HOSTS = new Set([
  "images.unsplash.com",
]);

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/apng",
]);

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsBinding;
}

function errorResponse(message: string, status: number): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function parseImageUrl(request: Request): URL | Response {
  const source = new URL(request.url).searchParams.get("url");
  if (!source) {
    return errorResponse("Missing url parameter", 400);
  }

  let sourceUrl: URL;
  try {
    sourceUrl = new URL(source);
  } catch {
    return errorResponse("Invalid url parameter", 400);
  }

  if (
    sourceUrl.protocol !== "https:" ||
    sourceUrl.username ||
    sourceUrl.password
  ) {
    return errorResponse("Invalid url parameter", 400);
  }

  if (!ALLOWED_HOSTS.has(sourceUrl.host)) {
    return errorResponse("Forbidden host", 403);
  }

  return sourceUrl;
}

async function proxyImage(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const sourceUrl = parseImageUrl(request);
  if (sourceUrl instanceof Response) return sourceUrl;

  let upstream: Response;
  try {
    upstream = await fetch(sourceUrl, {
      method: request.method,
      redirect: "manual",
      cf: {
        cacheEverything: true,
        cacheTtl: 604800,
      },
    } as RequestInit);
  } catch {
    return errorResponse("Image fetch error", 502);
  }

  // 禁止跟随上游重定向，避免请求绕过域名限制。
  if (upstream.status >= 300 && upstream.status < 400) {
    return errorResponse("Image redirect rejected", 502);
  }
  if (!upstream.ok) {
    return errorResponse("Image fetch failed", upstream.status);
  }

  return imageResponse(upstream);
}

function imageResponse(upstream: Response): Response {
  const type = upstream.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (!type || !IMAGE_TYPES.has(type) || upstream.status !== 200) {
    return errorResponse("Invalid image response", 502);
  }

  const headers = new Headers({
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "public, max-age=86400, s-maxage=604800",
    "Access-Control-Allow-Origin": "*",
  });

  const etag = upstream.headers.get("ETag");
  if (etag) {
    headers.set("ETag", etag);
  }

  return new Response(upstream.body, { status: 200, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/img" || pathname === "/img/") {
      return proxyImage(request);
    }

    return env.ASSETS.fetch(request);
  },
};
