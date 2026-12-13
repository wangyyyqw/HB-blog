import Link from "next/link";

import PageHeader from "@/components/PageHeader";

import {
  estimateReadingMinutes,
  formatDate,
  formatDateISO,
  formatLang,
  formatWordCount,
} from "@/helpers/post";

import type { TPostFrontMatter } from "@/types";

interface PostHeaderProps {
  title: string;
  description: string;
  eyebrow: string;
  date: TPostFrontMatter["date"];
  lang: TPostFrontMatter["lang"];
  tags: TPostFrontMatter["tags"];
  wordCount?: TPostFrontMatter["wordCount"];
}

/**
 * 文章页报头：基于全站杂志报头，补上日期署名与标签行
 */
function PostHeader({
  title,
  description,
  eyebrow,
  date,
  lang,
  tags,
  wordCount = 0,
}: PostHeaderProps) {
  const minutes = estimateReadingMinutes(wordCount);

  return (
    <PageHeader
      title={title}
      description={description}
      caption={eyebrow}
      kickerMeta={
        <>
          <span className="kicker">
            <time dateTime={formatDateISO(date)}>{formatDate(date)}</time>
          </span>
          <span className="kicker" aria-hidden>
            ·
          </span>
          <span>
            {formatLang(lang)} · {formatWordCount(wordCount)} 字 · 约 {minutes} 分钟
          </span>
        </>
      }
      footer={
        tags.length > 0 ? (
          <nav className="article-tags" aria-label="文章标签">
            <span className="kicker kicker--ink">标签</span>
            {tags.map((tag) => (
              <Link key={tag} href={`/blog/tag/${tag}`} className="tag">
                #{tag}
              </Link>
            ))}
          </nav>
        ) : null
      }
    />
  );
}

export default PostHeader;
