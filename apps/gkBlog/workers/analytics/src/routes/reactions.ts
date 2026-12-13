/**
 * 反应记录路由
 * POST /reaction - 记录一次反应
 */

import type { ApiResponse, ReactionType } from "../types";
import { recordReaction } from "../store/kv";

const VALID_REACTION_TYPES: ReactionType[] = ["CLAPPING", "THINKING", "AMAZED"];

export async function handleReactionRequest(
  kv: KVNamespace,
  request: Request,
): Promise<Response | null> {
  if (request.method !== "POST") return null;

  const body = (await request.json()) as {
    slug: string;
    sessionId: string;
    type?: string;
    count?: number;
    section?: string;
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

  const type = (body.type || "CLAPPING") as ReactionType;
  if (!VALID_REACTION_TYPES.includes(type)) {
    const error: ApiResponse = {
      success: false,
      error: `无效的反应类型: ${body.type}，仅支持 CLAPPING/THINKING/AMAZED`,
    };
    return new Response(JSON.stringify(error), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const count = Math.min(Math.max(body.count || 1, 1), 100); // 限制 1-100

  await recordReaction(kv, body.slug, body.sessionId, type, count, body.section);

  const response: ApiResponse = { success: true, data: { recorded: true } };
  return new Response(JSON.stringify(response), {
    headers: { "Content-Type": "application/json" },
  });
}
