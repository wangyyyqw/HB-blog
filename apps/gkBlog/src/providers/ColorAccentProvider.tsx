import { useRouter } from "next/router";
import { JSX, useEffect } from "react";

interface ColorAccentProviderProps {
  children: JSX.Element;
}

/**
 * 主题色调 Provider
 *
 * 根据路由路径动态切换 data-accent 属性：
 * - /work/ 路径下的页面使用 blue 色调
 * - 其他页面使用 violet 色调
 */
function ColorAccentProvider({ children }: ColorAccentProviderProps) {
  const { pathname } = useRouter();

  useEffect(() => {
    const accent = pathname.includes("/work/") ? "blue" : "violet";
    document.documentElement.setAttribute("data-accent", accent);
  }, [pathname]);

  return children;
}

export default ColorAccentProvider;
