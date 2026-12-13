interface PieChartProps {
  data: Array<{ category: string; count: number }>;
}

/* 报纸套色盘：朱红、油墨、灰墨、淡朱 */
const SLICE_COLORS = [
  "var(--color-accent)",
  "var(--color-text-secondary)",
  "var(--color-text-muted)",
  "var(--color-accent-muted)",
];

function PieChart({ data }: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const sortedData = [...data].sort((a, b) => b.count - a.count);

  return (
    <div className="flex flex-col sm:flex-row items-center sm:items-center w-full gap-4 sm:gap-6">
      {/* 饼图 */}
      <div className="relative w-[120px] h-[120px] sm:w-48 sm:h-48 flex-shrink-0">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          {sortedData.map(({ category, count }, index) => {
            const percentage = (count / total) * 100;
            const offset = sortedData
              .slice(0, index)
              .reduce((sum, item) => sum + (item.count / total) * 100, 0);

            // 计算扇形路径
            const r = 40;
            const cx = 50;
            const cy = 50;
            const startAngle = (offset * 3.6 - 90) * (Math.PI / 180);
            const endAngle =
              ((offset + percentage) * 3.6 - 90) * (Math.PI / 180);

            const x1 = cx + r * Math.cos(startAngle);
            const y1 = cy + r * Math.sin(startAngle);
            const x2 = cx + r * Math.cos(endAngle);
            const y2 = cy + r * Math.sin(endAngle);

            const largeArcFlag = percentage > 50 ? 1 : 0;

            const d = [
              `M ${cx} ${cy}`,
              `L ${x1} ${y1}`,
              `A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
              "Z",
            ].join(" ");

            return (
              <path
                key={category}
                d={d}
                fill={SLICE_COLORS[index % SLICE_COLORS.length]}
                stroke="var(--color-bg-secondary)"
                strokeWidth="1"
                className="transition-transform hover:scale-105 origin-center"
                style={{ transformOrigin: "50px 50px" }}
              />
            );
          })}
        </svg>
      </div>

      {/* 图例：紧凑列表 */}
      <div className="flex-1 min-w-0 w-full space-y-2">
        {sortedData.map(({ category, count }, index) => (
          <div
            key={category}
            className="flex items-center gap-2 min-w-0"
          >
            <span
              className="inline-block h-2.5 w-2.5 flex-shrink-0"
              style={{
                backgroundColor: SLICE_COLORS[index % SLICE_COLORS.length],
              }}
            />
            <span
              className="flex-1 min-w-0 break-words text-sm"
              style={{
                color: "var(--color-text-secondary)",
                fontFamily: "var(--font-label)",
              }}
            >
              {category}
            </span>
            <span
              className="flex-shrink-0 font-bold tabular-nums text-sm"
              style={{ color: "var(--color-text-primary)" }}
            >
              {count}
            </span>
            <span
              className="flex-shrink-0 text-xs tabular-nums"
              style={{ color: "var(--color-text-muted)" }}
            >
              {((count / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PieChart;
