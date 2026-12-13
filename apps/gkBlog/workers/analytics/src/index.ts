/**
 * gkBlog 分析 Worker 入口
 *
 * 路由表：
 *   GET  /meta/:slug          - 获取内容简要统计
 *   GET  /meta/:slug/detail   - 获取内容详细统计
 *   POST /view                - 记录浏览
 *   POST /share               - 记录分享
 *   POST /reaction            - 记录反应
 *   GET  /health              - 健康检查
 */

import type { ApiResponse } from "./types";
import { handleMetaRequest } from "./routes/views";
import { handleShareRequest } from "./routes/shares";
import { handleReactionRequest } from "./routes/reactions";
import { createCorsResponse, handleOptions, getCorsHeaders } from "./middleware/cors";
import { RateLimiter, getClientIP } from "./middleware/rate-limit";

/** 跨域配置 */
const corsConfig = {
  allowedOrigins: (env: Env): string[] => {
    if (!env.ALLOWED_ORIGINS) return ["*"];
    return env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
  },
};

/** 速率限制器（单例） */
let rateLimiter: RateLimiter | null = null;

function getRateLimiter(env: Env): RateLimiter {
  if (!rateLimiter) {
    rateLimiter = new RateLimiter({
      windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS || "60000", 10),
      maxRequests: parseInt(env.RATE_LIMIT_MAX_REQUESTS || "30", 10),
    });
  }
  return rateLimiter;
}

/** Worker 环境变量 */
export interface Env {
  ANALYTICS_KV: KVNamespace;
  ALLOWED_ORIGINS: string;
  RATE_LIMIT_WINDOW_MS: string;
  RATE_LIMIT_MAX_REQUESTS: string;
}

/** Worker 请求上下文 */
export interface WorkerContext {
  waitUntil: (promise: Promise<unknown>) => void;
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

/** Worker 入口函数 */
export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: WorkerContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const pathParts = path.split("/").filter(Boolean);
    const allowedOrigins = corsConfig.allowedOrigins(env);

    // CORS 预检请求
    if (request.method === "OPTIONS") {
      return handleOptions(request, { allowedOrigins });
    }

    // 速率限制检查（仅对 POST 请求）
    if (request.method === "POST") {
      const clientIP = getClientIP(request);
      const limiter = getRateLimiter(env);

      if (limiter.check(clientIP)) {
        return createCorsResponse(
          request,
          { allowedOrigins },
          JSON.stringify({
            success: false,
            error: "请求过于频繁，请稍后再试",
          } as ApiResponse),
          { status: 429 },
        );
      }
    }

    let response: Response | null = null;

    try {
      // 路由分发
      if (path === "/health") {
        response = jsonResponse({ status: "ok", timestamp: Date.now() });
      }
      // 内容统计路由
      else if (pathParts[0] === "meta" || pathParts[0] === "view") {
        response = await handleMetaRequest(env.ANALYTICS_KV, request, pathParts);
      }
      // 分享路由
      else if (pathParts[0] === "share") {
        response = await handleShareRequest(env.ANALYTICS_KV, request);
      }
      // 反应路由
      else if (pathParts[0] === "reaction") {
        response = await handleReactionRequest(env.ANALYTICS_KV, request);
      }

      // 未匹配路由
      if (!response) {
        response = jsonResponse(
          { success: false, error: "路由未找到" } as ApiResponse,
          404,
        );
      }
    } catch (err) {
      console.error("Worker error:", err);
      response = jsonResponse(
        {
          success: false,
          error: "服务器内部错误",
        } as ApiResponse,
        500,
      );
    }

    // 附加 CORS 头
    const corsHeaders = getCorsHeaders(request, { allowedOrigins });
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(corsHeaders)) {
      headers.set(key, value);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
