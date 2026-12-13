import Script from "next/script";

import useLazyScript from "@/hooks/useLazyScript";

/**
 * Clarity 分析组件
 *
 * 使用延迟加载策略：仅在用户首次交互或 3 秒后加载 Clarity 脚本。
 * Clarity 服务器在国外，直接加载会严重拖慢中国大陆用户的页面速度，
 * 延迟到交互后加载可彻底消除其对首屏性能的影响。
 *
 * @returns {JSX.Element | null} Clarity 脚本或 null
 */
function ClarityAnalytics() {
  const shouldLoad = useLazyScript();

  if (!process.env.NEXT_PUBLIC_CLARITY_TAG_ID || !shouldLoad) {
    return null;
  }

  return (
    <Script
      id="clarity-analytics"
      strategy="lazyOnload"
      dangerouslySetInnerHTML={{
        __html: `
          (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "${process.env.NEXT_PUBLIC_CLARITY_TAG_ID}");
        `,
      }}
    />
  );
}

export default ClarityAnalytics;
