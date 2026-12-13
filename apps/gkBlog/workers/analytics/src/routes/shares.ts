/**
 * 分享记录路由
 * POST /share - 记录一次分享
 */

import type { ApiResponse } from "../types";
import { recordShare } from "../store/kv";

export async function handleShareRequest(
  kv: KVNamespace,
  request: Request,
): Promise<Response | null> {
  if (request.method !== "POST") return null;

  const body = (await request.json()) as {
    slug: string;
    sessionId: string;
    type?: string;
  };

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

  await recordShare(kv, body.slug, body.sessionId, body.type);

  const response: ApiResponse = { success: true, data: { recorded: true } };
  return new Response(JSON.stringify(response), {
    headers: { "Content-Type": "application/json" },
  });
}
