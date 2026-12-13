import { m, useReducedMotion } from "framer-motion";
import Link from "next/link";

import CountUp from "@/components/ui/CountUp";

type HeaderTitleProps = {
  statistics: {
    postCount: number;
    categoryCount: number;
    tagCount: number;
  };
  /** 本期日期，取自最新一篇文章，避免使用 new Date() 造成的水合不一致 */
  issueDate?: string;
};

/**
 * 首页报头（Masthead）
 *
 * 仿报纸报头版式：粗规则线夹住刊号行，中央为巨大衬线字号的站名，
 * 下方为题词与发行数据条。所有横线都是实体规则线，构成版面骨架。
 *
 * @param statistics 站点统计数据（文章、专题、标签数量）
 * @param issueDate 本期日期字符串
 */
function HeaderTitle({ statistics, issueDate = undefined }: HeaderTitleProps) {
  const prefersReducedMotion = useReducedMotion();

  // 无动画偏好时直接静态呈现，避免闪动
  const reveal = (delay: number) =>
    prefersReducedMotion
      ? { initial: {}, animate: {} }
      : {
          initial: { y: 14 },
          animate: { y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
        };

  // 刊号：以文章总数作为期号，补零到两位，营造连续出版感
  const issueNo = String(statistics.postCount).padStart(2, "0");
  // 本期日期：仅取年月，报头不需要精确到日
  const issueLabel = issueDate ? issueDate.slice(0, 7).replace("-", ".") : null;

  return (
    <div>
      {/* 顶部粗规则线：入场时自左向右铺开，像印刷机推过纸面 */}
      <div
        className={prefersReducedMotion ? "rule-thick" : "rule-thick animate-rule-sweep"}
      />

      {/* 刊号行：左为定位语，右为期号与日期 */}
      <m.div
        {...reveal(0.08)}
        data-reveal
        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
      >
        <span className="kicker kicker--accent">独立博客 · 个人知识空间</span>
        <span className="kicker">
          NO.{issueNo}
          {issueLabel ? ` · ${issueLabel}` : ""}
        </span>
      </m.div>

      <div className="rule-hairline" />

      {/* 站名：报头主体，巨大衬线字，中文适度加字距 */}
      <m.div
        {...reveal(0.14)}
        data-reveal
        className="pb-5 pt-7 text-center md:pb-7 md:pt-10"
      >
        <h1
          className="font-display text-[3.4rem] font-bold leading-[0.92] tracking-[0.02em] sm:text-[4.6rem] md:text-[6rem] lg:text-[7.2rem]"
          style={{ color: "var(--color-text-primary)" }}
        >
          {process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}
        </h1>

        {/* 题词：衬线体，两侧以短线夹持 */}
        <div className="mt-4 flex items-center justify-center gap-3">
          <span
            className="h-px w-8 shrink-0 sm:w-12"
            style={{ backgroundColor: "var(--color-border-strong)" }}
          />
          <p
            className="font-serif text-sm italic sm:text-base"
            style={{ color: "var(--color-text-tertiary)" }}
          >
            记录读过的书和写过的代码。
          </p>
          <span
            className="h-px w-8 shrink-0 sm:w-12"
            style={{ backgroundColor: "var(--color-border-strong)" }}
          />
        </div>
      </m.div>

      {/* 发行数据条：等宽体数字，模拟报纸版权行；点击前往统计页 */}
      <div className="rule-medium" />
      <Link
        href="/stats"
        className="group block"
        title="查看网站统计数据"
        aria-label="查看网站统计数据"
      >
        <m.dl
          {...reveal(0.2)}
          data-reveal
          className="flex items-center justify-center divide-x py-2.5"
          style={{ borderColor: "var(--color-border)" }}
        >
          {[
            { value: statistics.postCount, label: "Articles", zh: "篇文章" },
            { value: statistics.categoryCount, label: "Series", zh: "个专题" },
            { value: statistics.tagCount, label: "Tags", zh: "个标签" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-baseline gap-1.5 px-4 sm:px-7"
              style={{ borderColor: "var(--color-border)" }}
            >
              <dt className="sr-only">{item.zh}</dt>
              <dd className="font-display text-lg font-bold tabular-nums text-[var(--color-text-primary)] transition-colors duration-150 group-hover:text-[var(--color-accent)] sm:text-xl">
                <CountUp
                  value={item.value}
                  label={`${item.value} ${item.zh}`}
                  className="tabular-nums"
                />
              </dd>
              <span className="kicker">{item.label}</span>
            </div>
          ))}
        </m.dl>
      </Link>
      <div className="rule-thick" />
    </div>
  );
}

export default HeaderTitle;
