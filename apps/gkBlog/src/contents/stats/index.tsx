import clsx from "clsx";
import dynamic from "next/dynamic";
import { useMemo } from "react";

import { BarChart } from "@/components/stats/BarChart";
import PieChart from "@/components/stats/PieChart";
import TagCloud from "@/components/stats/TagCloud";
import CountUp from "@/components/ui/CountUp";

import { formatStatNumber } from "@/helpers/post";

const Heatmap = dynamic(() => import("@/components/stats/Heatmap"), {
  ssr: false,
});

export interface Stats {
  totalPosts: number;
  totalCategories: number;
  totalTags: number;
  totalWordCount: number;
  posts: Array<{
    date: string;
    title: string;
    wordCount: number;
  }>;
  categories: string[];
  tags: string[];
  postsByCategory: Array<{ category: string; count: number }>;
  postsByYear: Array<{ year: string; count: number }>;
}

interface StatsContentsProps {
  initialStats: Stats;
}

function StatsContents({ initialStats }: StatsContentsProps) {
  const yearProgress = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear() + 1, 0, 1);
    return (
      ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) *
      100
    ).toFixed(2);
  }, []);

  const runningTime = useMemo(() => {
    const startDate = new Date("2025-12-20");
    const now = new Date();

    let years = now.getFullYear() - startDate.getFullYear();
    let months = now.getMonth() - startDate.getMonth();
    let days = now.getDate() - startDate.getDate();

    if (days < 0) {
      months -= 1;
      const lastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += lastMonth.getDate();
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    return { years, months, days };
  }, []);

  const metrics = [
    { label: "文章数", value: initialStats.totalPosts, format: formatStatNumber },
    { label: "分类数", value: initialStats.totalCategories, format: formatStatNumber },
    { label: "标签数", value: initialStats.totalTags, format: formatStatNumber },
    { label: "总字数", value: initialStats.totalWordCount, format: formatStatNumber },
  ];

  type StatusItem = {
    label: string;
    numeric?: number;
    decimals?: number;
    suffix?: string;
    text?: string;
  };

  const statusItems: StatusItem[] = [
    { label: "年度进度", numeric: Number(yearProgress), decimals: 2, suffix: "%" },
    {
      label: "运行时间",
      text: `${runningTime.years}年${runningTime.months}月${runningTime.days}天`,
    },
    { label: "文章总数", numeric: initialStats.totalPosts, suffix: " 篇" },
    { label: "分类总数", numeric: initialStats.totalCategories, suffix: " 个" },
    { label: "标签总数", numeric: initialStats.totalTags, suffix: " 个" },
    { label: "总字数", numeric: initialStats.totalWordCount, suffix: " 字" },
  ];

  return (
    <div className={clsx("content-wrapper mdx-contents")}>
      {/* 发文统计 */}
      <div className="mb-10">
        <div className="section-head mb-6">
          <h2 className="section-head__title">发文统计</h2>
          <span className="section-head__meta">Publication Stats</span>
        </div>

        {/* 核心指标数据条：报纸报头风格 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px border border-[var(--color-ink)] mb-4" style={{ backgroundColor: "var(--color-ink)" }}>
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="px-4 py-3"
              style={{ backgroundColor: "var(--color-bg-secondary)" }}
            >
              <div
                className="text-[10px] font-semibold tracking-[0.16em] uppercase"
                style={{
                  color: "var(--color-text-muted)",
                  fontFamily: "var(--font-label)",
                }}
              >
                {metric.label}
              </div>
              <div
                className="mt-1 font-display text-2xl md:text-3xl font-bold tabular-nums leading-none"
                style={{ color: "var(--color-text-primary)" }}
              >
                <CountUp
                  value={metric.value}
                  format={metric.format}
                  label={`${metric.format(metric.value)} ${metric.label}`}
                />
              </div>
            </div>
          ))}
        </div>

        {/* 热力图：全宽展示 */}
        <div className="glass-panel w-full overflow-x-auto px-4 py-5 scrollbar-thin scrollbar-thumb-gray-400 dark:scrollbar-thumb-gray-600 scrollbar-track-gray-200 dark:scrollbar-track-gray-800">
          <Heatmap data={initialStats.posts} />
        </div>
      </div>

      {/* 博客状态 + 分类统计 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* 博客状态：紧凑定义列表 */}
        <div className="flex flex-col">
          <div className="section-head mb-5">
            <h2 className="section-head__title">博客状态</h2>
            <span className="section-head__meta">Blog Status</span>
          </div>
          <div className="glass-panel px-5 py-4 flex-1">
            <dl>
              {statusItems.map((item, index) => (
                <div
                  key={item.label}
                  className={clsx(
                    "flex items-baseline justify-between gap-4 py-2.5",
                    index < statusItems.length - 1 && "border-b border-[var(--color-border)]",
                  )}
                >
                  <dt
                    className="text-xs font-semibold tracking-[0.14em] uppercase shrink-0"
                    style={{
                      color: "var(--color-text-muted)",
                      fontFamily: "var(--font-label)",
                    }}
                  >
                    {item.label}
                  </dt>
                  <dd
                    className="text-sm font-bold tabular-nums text-right"
                    style={{
                      color: "var(--color-text-primary)",
                      fontFamily: "var(--font-label)",
                    }}
                  >
                    {item.numeric !== undefined ? (
                      <CountUp
                        value={item.numeric}
                        decimals={item.decimals ?? 0}
                        label={`${item.numeric}${item.suffix ?? ""} ${item.label}`}
                      />
                    ) : (
                      item.text
                    )}
                    {item.numeric !== undefined && item.suffix ? (
                      <span>{item.suffix}</span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* 分类统计 */}
        <div className="flex flex-col">
          <div className="section-head mb-5">
            <h2 className="section-head__title">分类统计</h2>
            <span className="section-head__meta">Categories</span>
          </div>
          <div className="glass-panel px-5 py-5 flex-1 flex items-center">
            <PieChart data={initialStats.postsByCategory} />
          </div>
        </div>
      </div>

      {/* 年份统计 */}
      <div className="mb-10">
        <div className="section-head mb-5">
          <h2 className="section-head__title">年份统计</h2>
          <span className="section-head__meta">By Year</span>
        </div>
        <div className="glass-panel px-5 py-5">
          <BarChart data={initialStats.postsByYear} />
        </div>
      </div>

      {/* 标签云 */}
      <div className="mb-10">
        <div className="section-head mb-5">
          <h2 className="section-head__title">标签云</h2>
          <span className="section-head__meta">Tag Cloud</span>
        </div>
        <div className="glass-panel px-5 py-5">
          <TagCloud tags={initialStats.tags} />
        </div>
      </div>
    </div>
  );
}

export default StatsContents;
