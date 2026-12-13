/**
 * 简易速率限制中间件
 * 基于 IP 的请求频率限制，适用于 Cloudflare Workers
 */

interface RateLimitConfig {
  /** 时间窗口（毫秒） */
  windowMs: number;
  /** 窗口内最大请求数 */
  maxRequests: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * 速率限制管理器
 * 使用内存 Map 存储，Worker 重启后重置
 */
export class RateLimiter {
  private store: Map<string, RateLimitEntry> = new Map();
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  /** 触发主动清理的条目阈值 */
  private static readonly CLEANUP_THRESHOLD = 500;

  /**
   * 检查请求是否被限流
   * @returns true 表示请求被限流，false 表示允许通过
   *
   * 内联清理：当 store 条目数超过阈值时，主动清理过期条目，
   * 避免内存 Map 在长生命周期 isolate 中无限增长。
   */
  check(key: string): boolean {
    const now = Date.now();
    const entry = this.store.get(key);

    // 条目数超过阈值时触发主动清理
    if (this.store.size > RateLimiter.CLEANUP_THRESHOLD) {
      this.cleanup();
    }

    if (!entry || now > entry.resetAt) {
      this.store.set(key, {
        count: 1,
        resetAt: now + this.config.windowMs,
      });
      return false;
    }

    if (entry.count >= this.config.maxRequests) {
      return true;
    }

    entry.count += 1;
    return false;
  }

  /** 清理过期条目，释放内存 */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (now > entry.resetAt) {
        this.store.delete(key);
      }
    }
  }

  /** 获取剩余请求数 */
  remaining(key: string): number {
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.resetAt) {
      return this.config.maxRequests;
    }
    return Math.max(0, this.config.maxRequests - entry.count);
  }

  /** 重设时间（毫秒） */
  resetTime(key: string): number {
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.resetAt) {
      return this.config.windowMs;
    }
    return Math.max(0, entry.resetAt - Date.now());
  }
}

/**
 * 从请求中提取客户端 IP
 */
export function getClientIP(request: Request): string {
  const cfIP = request.headers.get("CF-Connecting-IP");
  if (cfIP) return cfIP;

  const forwarded = request.headers.get("X-Forwarded-For");
  if (forwarded) return forwarded.split(",")[0].trim();

  return "unknown";
}
