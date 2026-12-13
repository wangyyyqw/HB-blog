import Link from "next/link";

import PostCoverImage from "@/components/PostCoverImage";

import { estimateReadingMinutes, formatDate } from "@/helpers/post";

import type { TPostFrontMatter } from "@/types";

type PostPreviewProps = TPostFrontMatter & {
  slug: string;
  /** 首屏 LCP 优化：仅前几项设为 true */
  priority?: boolean;
  /** 期刊序号，如 "01"、"12" */
  serial?: string;
};

const PLACEHOLDER_COVER = "/assets/images/coverImage.jpg";

function PostPreview({
  title,
  description,
  date,
  slug,
  lang,
  category,
  tags = [],
  wordCount = 0,
  cover,
  priority = false,
  serial = "",
}: PostPreviewProps) {
  const coverSrc = cover?.trim() ? cover : PLACEHOLDER_COVER;

  return (
    <article lang={lang} className="blog-list-card group">
      <Link href={`/blog/${slug}`} className="blog-list-card__link">
        {/* 期刊序号：大号淡色衬线数字，作为列表视觉锚点 */}
        {serial && (
          <span className="serial shrink-0 self-center text-center text-[2.2rem] leading-none transition-all duration-200 group-hover:opacity-100 group-hover:text-[var(--color-accent)]">
            {serial}
          </span>
        )}

        <div className="blog-list-card__cover">
          <PostCoverImage
            src={coverSrc}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="30vw"
            priority={priority}
          />
        </div>

        <div className="blog-list-card__body">
          <div className="blog-list-card__meta">
            <span className="blog-list-card__category">{category}</span>
            <span className="blog-list-card__dot" aria-hidden />
            <span>{formatDate(date)}</span>
            <span className="blog-list-card__dot blog-list-card__reading-time-dot" aria-hidden />
            <span className="blog-list-card__reading-time">
              {estimateReadingMinutes(wordCount)}分钟阅读
            </span>
          </div>

          <h2 className="blog-list-card__title">{title}</h2>

          <p className="blog-list-card__description">{description}</p>

          {tags.length > 0 && (
            <div className="blog-list-card__tags">
              {tags.slice(0, 4).map((tag) => (
                <span key={tag} className="tag">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </article>
  );
}

export default PostPreview;
