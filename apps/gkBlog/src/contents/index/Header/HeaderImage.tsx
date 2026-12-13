import { m, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import { resolveImageUrl } from "@/helpers/image";
import { formatDate } from "@/helpers/post";

type HeaderImageProps = {
  latestPost?: {
    slug: string;
    title: string;
    description: string;
    date: string;
    cover: string;
    category: string;
  };
  statistics: {
    postCount: number;
    categoryCount: number;
    tagCount: number;
  };
};

/**
 * 首页头条（Lead Story）
 *
 * 报纸头版版式：左侧为大幅插图，右侧为栏目标记、大字标题与导语。
 * 插图带油墨细框，hover 时整块标题转朱红，模拟套色印刷。
 *
 * @param latestPost 最新一篇文章，作为本期头条
 */
function HeaderImage({ latestPost = undefined }: HeaderImageProps) {
  const prefersReducedMotion = useReducedMotion();

  const motionProps = prefersReducedMotion
    ? { initial: {}, animate: {} }
    : {
        initial: { y: 18 },
        animate: { y: 0 },
        transition: { duration: 0.55, delay: 0.26, ease: [0.22, 1, 0.36, 1] },
      };

  // 没有文章时不渲染头条区，避免出现空版面
  if (!latestPost) {
    return null;
  }

  return (
    <m.article {...motionProps} data-reveal className="group">
      {/* 头条标记行 */}
      <div className="flex items-center gap-2.5 pb-4 pt-5 md:pt-7">
        <span
          className="px-2 py-0.5"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-paper)",
            fontFamily: "var(--font-label)",
            fontSize: "0.625rem",
            fontWeight: 600,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}
        >
          本期头条
        </span>
        <span
          className="h-px flex-1"
          style={{ backgroundColor: "var(--color-border)" }}
        />
        <span className="kicker">{latestPost.category}</span>
      </div>

      <Link href={`/blog/${latestPost.slug}`} className="block">
        <div className="print-scan grid gap-6 md:grid-cols-[1.15fr_1fr] md:gap-9 lg:gap-12">
          {/* 头条插图：油墨细框 + hover 推近
              去掉固定宽高比，让图片高度跟随右侧文本栏（grid 默认 stretch 等高） */}
          <div
            className="relative h-full min-h-[240px] overflow-hidden md:min-h-[280px]"
            style={{
              border: "1.5px solid var(--color-ink)",
              backgroundColor: "var(--color-bg-tertiary)",
            }}
          >
            <Image
              src={resolveImageUrl(latestPost.cover) || "/assets/images/coverImage.jpg"}
              alt={latestPost.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 46rem"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
            />
          </div>

          {/* 头条文本：大字标题 + 首字下沉导语 */}
          <div className="flex flex-col justify-center">
            <h2
              className="font-display text-[1.85rem] font-bold leading-[1.08] tracking-[-0.03em] transition-colors duration-200 group-hover:text-[var(--color-accent)] sm:text-[2.3rem] lg:text-[2.7rem]"
              style={{ color: "var(--color-text-primary)" }}
            >
              {latestPost.title}
            </h2>

            <p
              className="mt-4 font-serif text-[0.9375rem] leading-[1.85] md:text-base"
              style={{ color: "var(--color-text-tertiary)" }}
            >
              {latestPost.description}
            </p>

            {/* 署名行：日期 + 阅读指引 */}
            <div
              className="mt-6 flex items-center gap-3 border-t pt-3.5"
              style={{ borderColor: "var(--color-border)" }}
            >
              <time dateTime={latestPost.date} className="kicker">
                {formatDate(latestPost.date)}
              </time>
              <span
                className="h-px flex-1"
                style={{ backgroundColor: "var(--color-border)" }}
              />
              <span
                className="kicker transition-colors group-hover:text-[var(--color-accent)]"
                style={{ color: "var(--color-text-primary)" }}
              >
                阅读全文 →
              </span>
            </div>
          </div>
        </div>
      </Link>
    </m.article>
  );
}

export default HeaderImage;
