/**
 * 浏览记录路由
 * GET  /meta/:slug      - 获取内容统计
 * GET  /meta/:slug/detail - 获取详细统计
 * POST /view             - 记录一次浏览
 */

import type { ApiResponse } from "../types";
import {
  getContentMeta,
  getOrCreateContentMeta,
  getUserReactions,
  recordView,
} from "../store/kv";

/** 处理获取内容统计 */
async function handleGetMeta(
  kv: KVNamespace,
  slug: string,
  _sessionId?: string,
): Promise<Response> {
  const record = await getContentMeta(kv, slug);

  const body: ApiResponse = {
    success: true,
    data: record
      ? {
          meta: {
            views: record.views,
            shares: record.shares,
          },
        }
      : { meta: { views: 0, shares: 0 } },
  };

  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
}

/** 处理获取详细统计 */
async function handleGetMetaDetail(
  kv: KVNamespace,
  slug: string,
  sessionId?: string,
): Promise<Response> {
  const record = await getOrCreateContentMeta(kv, slug);

  const totalReactions = Object.values(record.reactions).reduce(
    (sum, v) => sum + v,
    0,
  );

  // 用户级反应存放在独立 KV key 中，需单独读取
  const userReactions = sessionId
    ? await getUserReactions(kv, slug, sessionId)
    : { CLAPPING: 0, THINKING: 0, AMAZED: 0 };

  const body: ApiResponse = {
    success: true,
    data: {
      meta: {
        views: record.views,
        shares: record.shares,
        reactions: totalReactions,
        reactionsDetail: record.reactions,
      },
      metaUser: {
        reactionsDetail: userReactions,
      },
      metaSection: record.sectionReactions || {},
    },
  };

  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
}

/** 处理记录浏览 */
async function handleRecordView(
  kv: KVNamespace,
  body: { slug: string; sessionId: string },
): Promise<Response> {
  if (!body.slug || !body.sessionId) {
    const error: ApiResponse = {
      success: false,
      error: "slug 和 sessionId 为必填项",
    };
    return new Response(JSON.stringify(error), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  await recordView(kv, body.slug, body.sessionId);

  const response: ApiResponse = { success: true, data: { recorded: true } };
  return new Response(JSON.stringify(response), {
    headers: { "Content-Type": "application/json" },
  });
}

/** 路由分发 */
export async function handleMetaRequest(
  kv: KVNamespace,
  request: Request,
  pathParts: string[],
): Promise<Response | null> {
  const method = request.method;
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId") || undefined;

  // GET /meta/:slug
  if (method === "GET" && pathParts.length === 2) {
    return handleGetMeta(kv, pathParts[1], sessionId);
  }

  // GET /meta/:slug/detail
  if (method === "GET" && pathParts.length === 3 && pathParts[2] === "detail") {
    return handleGetMetaDetail(kv, pathParts[1], sessionId);
  }

  // POST /view
  if (method === "POST" && pathParts[0] === "view") {
    const body = (await request.json()) as { slug: string; sessionId: string };
    return handleRecordView(kv, body);
  }

  return null;
}
