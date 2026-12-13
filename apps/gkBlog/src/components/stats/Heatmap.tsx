import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

// 按本地时区格式化，避免 toISOString() 在东八区把日期减一天
function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createWeek() {
  const week = document.createElement("div");
  week.className = "heatmap_week";
  return week;
}

function createDay({
  date,
  title,
  count,
  posts,
}: {
  date: string;
  title?: string;
  count: number;
  posts: number;
}) {
  const day = document.createElement("div");
  day.className = cn(
    "heatmap_day",
    count === 0 && "heatmap_day_level_0",
    count > 0 && count < 1000 && "heatmap_day_level_1",
    count >= 1000 && count < 2000 && "heatmap_day_level_2",
    count >= 2000 && count < 3000 && "heatmap_day_level_3",
    count >= 3000 && "heatmap_day_level_4",
  );

  day.setAttribute("data-date", date);
  if (title) day.setAttribute("data-title", title);
  day.setAttribute("data-count", count.toString());
  day.setAttribute("data-posts", posts.toString());

  // 添加 tooltip：使用 fixed 定位并挂载到 body，避免被 overflow 容器裁剪
  day.addEventListener("mouseenter", () => {
    const tooltip = document.createElement("div");
    tooltip.className = "heatmap_tooltip";

    if (posts > 0) {
      const postSpan = document.createElement("span");
      postSpan.className = "heatmap_tooltip_post";
      postSpan.textContent = `共 ${posts} 篇`;
      tooltip.appendChild(postSpan);
    }
    if (count > 0) {
      const countSpan = document.createElement("span");
      countSpan.className = "heatmap_tooltip_count";
      countSpan.textContent = ` ${count} 字；`;
      tooltip.appendChild(countSpan);
    }
    if (title) {
      const titleSpan = document.createElement("span");
      titleSpan.className = "heatmap_tooltip_title";
      titleSpan.textContent = `《${title}》`;
      tooltip.appendChild(titleSpan);
    }
    const dateSpan = document.createElement("span");
    dateSpan.className = "heatmap_tooltip_date";
    dateSpan.textContent = date;
    tooltip.appendChild(dateSpan);

    // 挂载到 body 以逃逸 overflow 裁剪
    document.body.appendChild(tooltip);

    // 根据元素位置计算 tooltip 坐标
    const rect = day.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const viewportPadding = 8;

    // 水平居中于格子，超出视口右边界时向左偏移
    let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
    if (left + tooltipRect.width > window.innerWidth - viewportPadding) {
      left = window.innerWidth - tooltipRect.width - viewportPadding;
    }
    if (left < viewportPadding) {
      left = viewportPadding;
    }

    // 默认显示在格子上方，空间不足时显示在下方
    let top = rect.top - tooltipRect.height - 5;
    if (top < viewportPadding) {
      top = rect.bottom + 5;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  });

  day.addEventListener("mouseleave", () => {
    const tooltip = document.body.querySelector(".heatmap_tooltip");
    if (tooltip) document.body.removeChild(tooltip);
  });

  return day;
}

interface HeatmapProps {
  data: {
    date: string;
    title?: string;
    wordCount: number;
  }[];
}

function Heatmap({ data }: HeatmapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const render = () => {
      const today = new Date();
      const monthsToShow = window.innerWidth < 768 ? 6 : 12;

      // 以当前月为终点回看 N 个自然月，起点对齐到当月第一个周一
      const startDate = new Date(
        today.getFullYear(),
        today.getMonth() - (monthsToShow - 1),
        1,
      );
      while (startDate.getDay() !== 1) {
        startDate.setDate(startDate.getDate() + 1);
      }

      const byDate = new Map(data.map((item) => [item.date, item]));

      container.innerHTML = ""; // Clear existing content

      // Create month labels
      const monthDiv = document.createElement("div");
      monthDiv.className = "month mb-1 flex justify-around";
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      const startMonthIndex = startDate.getMonth();

      for (let i = 0; i < monthsToShow; i += 1) {
        const monthSpan = document.createElement("span");
        monthSpan.textContent = monthNames[(startMonthIndex + i) % 12];
        monthDiv.appendChild(monthSpan);
      }
      container.appendChild(monthDiv);

      // Create heatmap grid
      const heatmapDiv = document.createElement("div");
      heatmapDiv.className = "h-[84px]";

      const gridDiv = document.createElement("div");
      gridDiv.className = "flex flex-row";

      const currentDate = new Date(startDate);
      let currentWeek = createWeek();

      while (currentDate <= today) {
        if (currentDate.getDay() === 1 && currentDate > startDate) {
          gridDiv.appendChild(currentWeek);
          currentWeek = createWeek();
        }

        const dateString = formatDate(currentDate);
        const dayData = byDate.get(dateString);

        const day = createDay({
          date: dateString,
          title: dayData?.title,
          count: dayData?.wordCount ?? 0,
          posts: dayData ? 1 : 0,
        });

        currentWeek.appendChild(day);
        currentDate.setDate(currentDate.getDate() + 1);
      }

      gridDiv.appendChild(currentWeek);
      heatmapDiv.appendChild(gridDiv);
      container.appendChild(heatmapDiv);
    };

    render();

    let frame = 0;
    const handleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frame);
    };
  }, [data]);

  return (
    <div
      role="img"
      aria-label="按日发文热力图"
      className="tailwindcss-heatmap flex w-full flex-col items-center text-[10px] leading-[12px] text-[var(--color-text-muted)]"
    >
      <div className="flex w-full items-end justify-start overflow-x-auto pb-1 md:justify-center">
        <div className="mr-1 mt-1 flex shrink-0 flex-col items-end justify-end text-right">
          <span>Mon</span>
          <span>&nbsp;</span>
          <span>Wed</span>
          <span>&nbsp;</span>
          <span>Fri</span>
          <span>&nbsp;</span>
          <span>Sun</span>
        </div>
        <div ref={containerRef} className="heatmap shrink-0" />
      </div>

      <div className="flex mt-2 items-center">
        <span>Less</span>
        <div className="flex flex-row items-center gap-[2px] w-max h-[10px] mx-1">
          <span className="heatmap_day heatmap_day_level_0" />
          <span className="heatmap_day heatmap_day_level_1" />
          <span className="heatmap_day heatmap_day_level_2" />
          <span className="heatmap_day heatmap_day_level_3" />
          <span className="heatmap_day heatmap_day_level_4" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
}

export default Heatmap;
