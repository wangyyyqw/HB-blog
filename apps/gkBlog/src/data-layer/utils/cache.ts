/**
 * 缓存工具
 * 提供内存缓存能力，适用于 SSG 构建和边缘运行时
 * 在 Cloudflare Workers 中此类缓存不可用，因为 Worker 是无状态的
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

/** 内存缓存实现 */
export class MemCache<T> {
  private store: Map<string, CacheEntry<T>> = new Map();

  /**
   * 获取缓存值
   * @param key 缓存键
   * @param ttl 有效期（毫秒），默认 0 表示永不过期
   */
  get(key: string, ttl = 0): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (ttl > 0 && Date.now() - entry.timestamp > ttl) {
      this.store.delete(key);
      return null;
    }

    return entry.data;
  }

  /** 设置缓存值 */
  set(key: string, data: T, ttl = 0): void {
    this.store.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  /** 删除缓存 */
  invalidate(key: string): void {
    this.store.delete(key);
  }

  /** 清空所有缓存 */
  clear(): void {
    this.store.clear();
  }

  /** 获取缓存项数量 */
  get size(): number {
    return this.store.size;
  }
}

/** 全局文章缓存实例 */
export const postsCache = new MemCache<unknown>();
