import { useEffect, useState } from "react";

/**
 * Cloudflare Web Analytics 组件
 *
 * 使用 Cloudflare 的轻量级 Beacon 脚本收集匿名访问数据。
 * 相比 Google Analytics，Cloudflare Beacon：
 *  - 体积极小（< 5KB），不阻塞页面渲染
 *  - 通过 Cloudflare CDN 分发，在中国大陆可正常访问
 *  - 无需 Cookie，隐私友好
 *  - 不依赖第三方域名，减少 DNS 查询
 *
 * @returns {JSX.Element | null} 分析脚本或 null
 */
function CloudflareAnalytics() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    // Cloudflare Beacon 本身极轻量，延迟 1.5s 加载以确保首屏优先
    const timer = setTimeout(() => setShouldLoad(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN || !shouldLoad) {
    return null;
  }

  return (
    <script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN })}
    />
  );
}

export default CloudflareAnalytics;
