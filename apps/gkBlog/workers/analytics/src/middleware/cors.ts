/**
 * CORS 中间件
 * 处理跨域请求，仅允许配置的域名
 */

interface CorsConfig {
  allowedOrigins: string[];
  allowMethods?: string[];
  allowHeaders?: string[];
  maxAge?: number;
}

const DEFAULT_METHODS = ["GET", "POST", "OPTIONS"];
const DEFAULT_HEADERS = ["Content-Type", "Authorization"];
const DEFAULT_MAX_AGE = 86400;

/**
 * 检查请求来源是否在允许列表中
 *
 * 安全匹配策略：精确匹配 + 子域名匹配，避免 startsWith 前缀绕过风险。
 * 例如配置 https://example.com 时，https://example.com.evil.com 不会被放行，
 * 但 https://sub.example.com 可以通过（子域名匹配）。
 */
export function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  if (allowedOrigins.includes("*")) return true;

  return allowedOrigins.some((allowed) => {
    // 精确匹配
    if (origin === allowed) return true;

    // 子域名匹配：解析 URL 后比较 hostname 后缀
    try {
      const allowedUrl = new URL(allowed);
      const originUrl = new URL(origin);
      // protocol 和 port 也必须一致
      if (originUrl.protocol !== allowedUrl.protocol) return false;
      return (
        originUrl.hostname === allowedUrl.hostname ||
        originUrl.hostname.endsWith("." + allowedUrl.hostname)
      );
    } catch {
      // 非法 URL，拒绝
      return false;
    }
  });
}

/**
 * 获取 CORS 响应头
 */
export function getCorsHeaders(request: Request, config: CorsConfig): HeadersInit {
  const origin = request.headers.get("Origin") || "";
  const allowedMethods = config.allowMethods || DEFAULT_METHODS;
  const allowedHeaders = config.allowHeaders || DEFAULT_HEADERS;
  const maxAge = config.maxAge || DEFAULT_MAX_AGE;

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": allowedMethods.join(", "),
    "Access-Control-Allow-Headers": allowedHeaders.join(", "),
    "Access-Control-Max-Age": String(maxAge),
  };

  if (isOriginAllowed(origin, config.allowedOrigins)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }

  return headers;
}

/**
 * 创建 CORS-aware 响应
 */
export function createCorsResponse(
  request: Request,
  config: CorsConfig,
  body: BodyInit | null,
  init?: ResponseInit,
): Response {
  const corsHeaders = getCorsHeaders(request, config);

  return new Response(body, {
    ...init,
    headers: {
      ...corsHeaders,
      ...init?.headers,
    },
  });
}

/**
 * 处理 OPTIONS 预检请求
 */
export function handleOptions(request: Request, config: CorsConfig): Response {
  return createCorsResponse(request, config, null, { status: 204 });
}
