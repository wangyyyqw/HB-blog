/**
 * 图片 URL 统一处理工具
 *
 * 所有外部图床图片通过 wsrv.nl CDN 代理加载，实现：
 * - 自动 WebP 格式转换（体积减少 60%~90%）
 * - 按需缩放裁剪，避免加载体积过大的原图
 * - 本地 /assets/ 路径原样返回，不走代理
 *
 * 新增图片时只需传入原始 URL，本函数会自动判断是否需要代理。
 */

/** CDN 代理服务地址 */
const CDN_PROXY_BASE = "https://wsrv.nl/";

/**
 * 自建图床域名：直连/经第三方 CDN 均慢，改走本站 /img 同域代理，
 * 由站点所在 Cloudflare 区在边缘缓存（s-maxage 7 天），二次访问秒开。
 */
const LOCAL_PROXY_HOSTS = new Set([
  "images.unsplash.com",
]);

/** 默认占位图 */
const DEFAULT_PLACEHOLDER = "/assets/images/coverImage.jpg";

/** 图片优化选项 */
interface ImageOptimizeOptions {
  /** 目标宽度（像素），省略则不缩放 */
  width?: number;
  /** 目标高度（像素），省略则不缩放 */
  height?: number;
  /** 裁剪方式，需同时指定 width 和 height 才生效 */
  fit?: "cover" | "contain" | "fill";
  /** 输出质量（1-100），默认 80 */
  quality?: number;
}

/**
 * 判断 URL 是否为外部链接（http/https 开头）
 * @param url 待检测的 URL 字符串
 */
function isExternalUrl(url: string): boolean {
  return url.startsWith("http://") || url.startsWith("https://");
}

/**
 * 将外部图片 URL 通过 wsrv.nl CDN 代理进行优化
 *
 * - 外部 http(s) URL → 返回 wsrv.nl 代理 URL（WebP + 缩放）
 * - 本地路径（/assets/ 开头）→ 原样返回
 * - 空值 → 返回默认占位图
 *
 * @param url 原始图片 URL 或本地路径
 * @param options 优化选项：width、height、fit、quality
 * @returns 优化后的图片 URL
 *
 * @example
 * // 外部图床 → CDN 代理
 * resolveImageUrl("https://example.com/big.jpg", { width: 320 })
 * // → "https://wsrv.nl/?url=https%3A%2F%2Fexample.com%2Fbig.jpg&w=320&output=webp&q=80"
 *
 * // 本地路径 → 原样返回
 * resolveImageUrl("/assets/images/cover.jpg")
 * // → "/assets/images/cover.jpg"
 */
export function resolveImageUrl(
  url: string | undefined | null,
  options?: ImageOptimizeOptions,
): string {
  // 空值回退到占位图
  if (!url || !url.trim()) return DEFAULT_PLACEHOLDER;

  // 本地路径直接返回，不走 CDN 代理
  if (!isExternalUrl(url)) return url;

  // 自建图床 → 本站 /img 同域代理（边缘缓存）。
  // 仅在启用 Worker 代理时重写 HTTPS 地址。
  try {
    const source = new URL(url);
    if (LOCAL_PROXY_HOSTS.has(source.host)) {
      if (
        source.protocol === "https:" &&
        process.env.NEXT_PUBLIC_IMAGE_PROXY === "1"
      ) {
        return `/img?url=${encodeURIComponent(url)}`;
      }
      return url;
    }
  } catch {
    // 忽略非法 URL，走下方通用代理
  }

  // 构建 wsrv.nl 代理查询参数
  const params = new URLSearchParams();
  params.set("url", url);
  params.set("output", "webp");
  params.set("q", String(options?.quality ?? 80));

  if (options?.width) params.set("w", String(options.width));
  if (options?.height) params.set("h", String(options.height));
  if (options?.fit && options.width && options.height) {
    params.set("fit", options.fit);
  }

  return `${CDN_PROXY_BASE}?${params.toString()}`;
}

/**
 * 检查 URL 是否经过 CDN 代理
 * @param url 待检测的 URL
 */
export function isProxiedUrl(url: string): boolean {
  return url.startsWith(CDN_PROXY_BASE);
}
