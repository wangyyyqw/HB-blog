import Script from "next/script";

import useLazyScript from "@/hooks/useLazyScript";

/**
 * 百度统计组件
 *
 * 使用延迟加载策略：仅在用户首次交互或 3 秒后加载百度统计脚本。
 * 避免百度统计脚本阻塞首屏渲染，同时确保统计数据仍能收集。
 *
 * @returns {JSX.Element | null} 百度统计脚本或 null
 */
function BaiDuAnalytics() {
  const shouldLoad = useLazyScript();

  if (!process.env.NEXT_PUBLIC_BAIDU_TONGJI || !shouldLoad) {
    return null;
  }

  return (
    <Script
      id="baidu-tongji"
      strategy="lazyOnload"
      dangerouslySetInnerHTML={{
        __html: `
          var _hmt = _hmt || [];
          (function() {
            var hm = document.createElement("script");
            hm.src = "https://hm.baidu.com/hm.js?${process.env.NEXT_PUBLIC_BAIDU_TONGJI}";
            hm.async = 1;
            var s = document.getElementsByTagName("script")[0];
            s.parentNode.insertBefore(hm, s);
          })();
        `,
      }}
    />
  );
}

export default BaiDuAnalytics;
