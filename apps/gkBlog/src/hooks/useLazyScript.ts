import { useEffect, useState } from "react";

/**
 * 延迟加载第三方脚本的 Hook
 *
 * 核心策略：在用户首次交互（滚动、点击、触摸、按键）或 3 秒超时后才加载脚本。
 * 这样首屏渲染完全不被第三方分析脚本阻塞，大幅提升首屏加载速度。
 *
 * 特别针对中国大陆优化：
 *  - 百度统计服务器在国内，但脚本仍会增加主线程负担
 *  - Clarity 服务器在国外，加载缓慢，严重影响体验
 *  - 延迟到交互后加载，用户感知不到延迟
 *
 * @returns {boolean} 是否应该加载脚本
 */
function useLazyScript(): boolean {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return undefined;

    const markLoaded = () => setShouldLoad(true);

    // 用户交互事件列表
    const events: Array<keyof WindowEventMap> = [
      "scroll",
      "click",
      "touchstart",
      "keydown",
      "mousemove",
    ];

    // 添加交互监听（passive 避免阻塞）
    events.forEach((event) => {
      window.addEventListener(event, markLoaded, { passive: true });
    });

    // 3 秒后强制加载（即使用户无交互）
    const timeoutId = setTimeout(markLoaded, 3000);

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, markLoaded);
      });
      clearTimeout(timeoutId);
    };
  }, [shouldLoad]);

  return shouldLoad;
}

export default useLazyScript;
