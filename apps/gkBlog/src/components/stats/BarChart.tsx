import { useEffect, useRef } from "react";

interface BarChartProps {
  data: Array<{ year: string; count: number }>;
}

export function BarChart({ data }: BarChartProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft =
        scrollContainerRef.current.scrollWidth;
    }
  }, []);

  // 只覆盖实际有文章的年份区间，避免博客刚上线就出现 20 年空轴
  const numericYears = data
    .map((item) => Number(item.year))
    .filter((year) => Number.isFinite(year));

  if (numericYears.length === 0) {
    return null;
  }

  const firstYear = Math.min(...numericYears);
  const lastYear = Math.max(...numericYears);
  const years = Array.from(
    { length: lastYear - firstYear + 1 },
    (_, index) => String(firstYear + index),
  );

  const countMap = new Map(data.map((item) => [item.year, item.count]));

  const completeData = years.map((year) => ({
    year,
    count: countMap.get(year) || 0,
  }));

  const maxCount = Math.max(1, ...data.map((item) => item.count));

  const gridValues = Array.from({ length: 3 }, (_, i) =>
    Math.ceil((maxCount / 3) * (i + 1)),
  ).reverse();

  const chartHeight = 300;
  const labelPadding = 24;
  const barMaxHeight = chartHeight - 40 - labelPadding;

  return (
    <div className="w-full overflow-x-auto" ref={scrollContainerRef}>
      <div className="h-[300px] w-max min-w-full flex items-end justify-center gap-4 px-2 relative pt-6">
        <div className="absolute inset-0 grid grid-rows-3 -z-10 mt-6">
          {gridValues.map((value) => (
            <div
              key={`grid-${value}`}
              className="border-t border-[var(--color-border-subtle)]"
            >
              <span className="absolute -left-6 -top-3 text-xs text-[var(--color-text-muted)]">
                {value}
              </span>
            </div>
          ))}
        </div>
        {completeData.map(({ year, count }) => (
          <div key={year} className="flex flex-col items-center group w-10">
            <div className="relative">
              <div className="absolute bottom-full mb-1 text-sm whitespace-nowrap text-[var(--color-text-secondary)]">
                {count > 0 ? count : ""}
              </div>
            </div>

            <div
              className="w-6 bg-[var(--color-accent)] transition-all group-hover:bg-[var(--color-accent-hover)]"
              style={{
                height: count
                  ? `${(count / maxCount) * barMaxHeight}px`
                  : "2px",
              }}
            />

            <div className="mt-2 whitespace-nowrap text-xs tabular-nums text-[var(--color-text-muted)]">
              {year}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
