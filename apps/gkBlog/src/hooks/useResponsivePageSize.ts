import { useEffect, useState } from "react";

/**
 * 响应式每页条数配置
 * 对应 Tailwind 断点：base < 768, md 768-1024, lg 1024-1280, xl >= 1280
 */
type BreakpointPageSize = {
  base: number;
  md?: number;
  lg?: number;
  xl?: number;
};

/**
 * 根据视口宽度返回对应的每页条数
 * 用于「移动端 N 条 / PC 端 M 行」这类响应式分页场景
 */
function useResponsivePageSize(sizes: BreakpointPageSize): number {
  const [pageSize, setPageSize] = useState<number>(sizes.base);

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      if (w >= 1280 && sizes.xl !== undefined) {
        setPageSize(sizes.xl);
      } else if (w >= 1024 && sizes.lg !== undefined) {
        setPageSize(sizes.lg);
      } else if (w >= 768 && sizes.md !== undefined) {
        setPageSize(sizes.md);
      } else {
        setPageSize(sizes.base);
      }
    };

    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [sizes.base, sizes.md, sizes.lg, sizes.xl]);

  return pageSize;
}

export default useResponsivePageSize;
