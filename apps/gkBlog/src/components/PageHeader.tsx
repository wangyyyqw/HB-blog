import clsx from "clsx";
import { m, useReducedMotion } from "framer-motion";
import Link from "next/link";

import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** 眉题：栏目标记（朱红方点 + 小字） */
  caption?: string;
  /** 名plate 左侧站名 */
  brand?: ReactNode;
  /** 名plate 站名链接地址 */
  brandHref?: string;
  /** 名plate 右侧元信息（统计计数、日期、返回按钮等） */
  headerMeta?: ReactNode;
  /** 眉题行右侧元信息（阅读时长、出版社等） */
  kickerMeta?: ReactNode;
  /** 标题下方附加区块（如标签行） */
  footer?: ReactNode;
}

/**
 * 全站统一杂志报头（Article Masthead）
 *
 * 版面自上而下：报头名plate（站名 + 弹性细线 + 右侧元信息）→
 * 眉题行（栏目标记 + 阅读信息）→ 大字标题 → 朱红引线导语 →
 * 可选附加区块，最后以页头粗规则线收尾。
 */
function PageHeader({
  title,
  description = "",
  caption = "",
  brand = process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog",
  brandHref = "/",
  headerMeta = null,
  kickerMeta = null,
  footer = null,
}: PageHeaderProps) {
  const prefersReducedMotion = useReducedMotion();

  // 无动画偏好时直接静态呈现，避免闪动
  const reveal = (delay: number) =>
    prefersReducedMotion
      ? { initial: {}, animate: {} }
      : {
          initial: { y: 12 },
          animate: { y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <header id="page-header" className="page-header">
      <div className="content-wrapper">
        {/* 报头名plate：仅在提供右侧元信息时显示（如日期署名、返回按钮、计数） */}
        {headerMeta ? (
          <m.div {...reveal(0.02)} data-reveal className="article-masthead">
            <Link href={brandHref} className="article-masthead__brand">
              {brand}
            </Link>
            <span className="article-masthead__rule" aria-hidden />
            <span className="article-masthead__meta">{headerMeta}</span>
          </m.div>
        ) : null}

        {/* 眉题行 */}
        {caption || kickerMeta ? (
          <m.div
            {...reveal(0.07)}
            data-reveal
            className={clsx("article-kicker", !headerMeta && "article-kicker--top")}
          >
            {caption ? <span className="page-header__eyebrow">{caption}</span> : null}
            {kickerMeta ? <span className="article-kicker__meta">{kickerMeta}</span> : null}
          </m.div>
        ) : null}

        {/* 标题 */}
        <m.h1 {...reveal(0.13)} data-reveal className="page-header__title">
          {title}
        </m.h1>

        {/* 导语：朱红引线 */}
        {description ? (
          <m.p
            {...reveal(0.19)}
            data-reveal
            className="page-header__description page-header__description--post"
          >
            {description}
          </m.p>
        ) : null}

        {/* 附加区块 */}
        {footer ? (
          <m.div {...reveal(0.24)} data-reveal>
            {footer}
          </m.div>
        ) : null}
      </div>
    </header>
  );
}

export default PageHeader;
