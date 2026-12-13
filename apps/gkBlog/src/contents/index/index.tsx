import Link from "next/link";
import { useDeferredValue, useState } from "react";

import {
  ChevronRightIcon,
  SearchIcon,
} from "@/components/Icons";
import BlurFade from "@/components/ui/BlurFade";

import { relativeTime } from "@/helpers/date";
import { formatDate } from "@/helpers/post";

import Header from "@/contents/index/Header";

const MAX_VISIBLE_POSTS = 9;

/** 专题描述文案 */
const topicCopy: Record<string, string> = {
  技术笔记: "把踩坑、配置和落地流程整理成可复制的长期资产。",
  epub教程: "围绕电子书制作、排版和阅读器兼容性做成体系化笔记。",
};

type PostItem = {
  slug: string;
  title: string;
  description: string;
  date: string;
  cover: string;
  category: string;
  lang: string;
  tags: string[];
  wordCount: number;
};

export type HomePostPreview = PostItem;

export type IndexContentsProps = {
  featuredPosts: Array<PostItem>;
  posts: Array<PostItem>;
  categories: string[];
  tags: Record<string, number>;
  statistics: {
    postCount: number;
    categoryCount: number;
    tagCount: number;
  };
};

const getTopicDescription = (category: string) =>
  topicCopy[category] || "围绕工具、方法和长期实践持续沉淀，方便下次直接复用。";

function IndexContents({
  featuredPosts,
  posts,
  categories,
  tags,
  statistics,
}: IndexContentsProps) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const normalizedQuery = deferredSearchValue.trim().toLowerCase();
  const filteredPosts = normalizedQuery
    ? posts.filter((post) =>
        [post.title, post.description, post.category, ...(post.tags || [])]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : posts;
  const visiblePosts = normalizedQuery
    ? filteredPosts
    : filteredPosts.slice(0, MAX_VISIBLE_POSTS);

  const topicCards = categories
    .map((category) => {
      const categoryPosts = posts.filter((post) => post.category === category);
      return { category, count: categoryPosts.length, description: getTopicDescription(category) };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const topTags = Object.entries(tags)
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, 16);

  return (
    <>
      <Header featuredPosts={featuredPosts} statistics={statistics} />

      {/* ========== 搜索栏 ========== */}
      <section className="pb-10 md:pb-14">
        <div className="content-wrapper">
          <BlurFade inView>
            <div className="mx-auto max-w-xl" id="home-search">
              <div
                className="flex items-center gap-3 border-b-2 px-1 py-3"
                style={{ borderColor: "var(--color-ink)" }}
              >
                <SearchIcon
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--color-text-muted)" }}
                />
                <input
                  id="home-search-input"
                  aria-label="搜索标题、标签、专题"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="搜索标题、标签、专题..."
                  className="w-full bg-transparent font-label text-sm uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:opacity-50"
                  style={{
                    color: "var(--color-text-primary)",
                  }}
                />
              </div>
              {normalizedQuery && (
                <p
                  className="mt-2 text-center text-xs"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  找到 {filteredPosts.length} 篇相关文章
                </p>
              )}
            </div>
          </BlurFade>
        </div>
      </section>

      {/* ========== 文章索引（带期刊序号） ========== */}
      <section className="pb-16 md:pb-24">
        <div className="content-wrapper">
          {/* 栏目标题行 */}
          <BlurFade inView>
            <div className="section-head">
              <h2 className="section-head__title">最新文章</h2>
              {!normalizedQuery ? (
                <span className="section-head__meta">
                  Latest {MAX_VISIBLE_POSTS}
                </span>
              ) : null}
            </div>
            {!normalizedQuery ? (
              <div className="mt-2 flex items-center gap-1.5">
                <span
                  className="text-sm"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  前往
                </span>
                <Link
                  href="/blog"
                  className="kicker kicker--accent"
                  style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}
                >
                  文章归档
                </Link>
                <span
                  className="text-sm"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  查看全部
                </span>
              </div>
            ) : null}
          </BlurFade>

          {visiblePosts.length === 0 ? (
            <div
              className="border-l-4 p-8 text-center"
              style={{
                borderColor: "var(--color-text-muted)",
              }}
            >
              <p
                className="font-serif text-sm"
                style={{ color: "var(--color-text-muted)" }}
              >
                没搜到相关文章，换个关键词试试。
              </p>
            </div>
          ) : (
            <div className="mt-6">
              {visiblePosts.map((post, index) => {
                const seqNo = String(index + 1).padStart(2, "0");
                return (
                  <BlurFade
                    key={post.slug}
                    inView
                    delay={index * 0.035}
                    yOffset={8}
                  >
                    <Link
                      href={`/blog/${post.slug}`}
                      className="group grid grid-cols-[2rem_1fr] items-start gap-x-3 gap-y-2 border-t py-5 transition-colors duration-200 hover:bg-[var(--color-bg-secondary)] md:-mx-4 md:gap-x-7 md:px-4 md:py-6 lg:grid-cols-[2.5rem_1fr] lg:gap-x-6"
                      style={{
                        borderColor: "var(--color-border)",
                      }}
                    >
                      {/* 期刊序号：大号淡色衬线数字 */}
                      <span
                        className="serial text-center text-[1.7rem] leading-none transition-all duration-200 group-hover:opacity-100 group-hover:text-[var(--color-accent)] sm:text-[2.2rem] lg:mt-0.5"
                      >
                        {seqNo}
                      </span>

                      {/* 文字区 */}
                      <div className="min-w-0">
                        <div
                          className="mb-1.5 flex flex-wrap items-center gap-2"
                          style={{
                            fontFamily: "var(--font-label)",
                            fontSize: "0.6875rem",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            color: "var(--color-text-muted)",
                          }}
                        >
                          <span
                            style={{
                              color: "var(--color-accent)",
                              fontWeight: 600,
                            }}
                          >
                            {post.category}
                          </span>
                          <time dateTime={post.date}>
                            {formatDate(post.date)}
                          </time>
                          <span style={{ opacity: 0.3 }}>·</span>
                          <span>{relativeTime(post.date)}</span>
                        </div>

                        <h3
                          className="font-display text-[1.15rem] font-bold leading-[1.18] tracking-[-0.025em] transition-colors duration-150 group-hover:text-[var(--color-accent)] sm:text-[1.3rem]"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {post.title}
                        </h3>

                        <p
                          className="mt-1.5 font-serif text-sm leading-[1.75] line-clamp-2"
                          style={{ color: "var(--color-text-tertiary)" }}
                        >
                          {post.description}
                        </p>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {post.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="tag">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Link>
                  </BlurFade>
                );
              })}
              {/* 尾线 */}
              <div className="rule-hairline" />
            </div>
          )}
        </div>
      </section>

      {/* ========== 专题栏目 + 标签索引 ========== */}
      <section className="pb-16 md:pb-24">
        <div className="content-wrapper">
          <div className="grid gap-10 lg:grid-cols-2">
            {topicCards.length > 0 && (
              <div>
                <BlurFade inView>
                  <h3
                    className="page-section-heading"
                    style={{ marginBottom: "1.25rem" }}
                  >
                    专题栏目
                  </h3>
                </BlurFade>

                <div className="grid grid-cols-2 gap-px">
                  {topicCards.map((topic, index) => (
                    <BlurFade
                      key={topic.category}
                      inView
                      delay={index * 0.05}
                      yOffset={8}
                    >
                      <Link
                        href={`/blog/category/${topic.category}`}
                        className="group block border p-5 transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--color-ink)] hover:shadow-[4px_4px_0_var(--color-accent)]"
                        style={{
                          borderColor: "var(--color-border)",
                          backgroundColor: "var(--color-bg-secondary)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-sm font-bold"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {topic.category}
                          </span>
                          <span
                            className="px-2 py-0.5"
                            style={{
                              backgroundColor: "var(--color-ink)",
                              color: "var(--color-paper)",
                              fontFamily: "var(--font-label)",
                              fontSize: "0.625rem",
                              fontWeight: 600,
                              letterSpacing: "0.1em",
                            }}
                          >
                            {topic.count}
                          </span>
                        </div>
                        <p
                          className="mt-3 font-serif text-xs leading-relaxed"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          {topic.description}
                        </p>
                      </Link>
                    </BlurFade>
                  ))}
                </div>
              </div>
            )}

            {topTags.length > 0 && (
              <div>
                <BlurFade inView>
                  <h3 className="page-section-heading" style={{ marginBottom: "1.25rem" }}>
                    标签索引
                  </h3>
                </BlurFade>

                <BlurFade inView delay={0.05}>
                  <div className="flex flex-wrap gap-1.5">
                    {topTags.map(([tag, count]) => (
                      <Link
                        key={tag}
                        href={`/blog/tag/${tag}`}
                        className="tag"
                      >
                        <span>#{tag}</span>
                        {count > 1 && (
                          <span
                            className="ml-1 opacity-40"
                          >
                            {count}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </BlurFade>

                <BlurFade inView delay={0.1}>
                  <div className="mt-5">
                    <Link
                      href="/blog"
                      className="kicker"
                      style={{
                        textDecoration: "underline",
                        textUnderlineOffset: "3px",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      查看全部文章
                      <ChevronRightIcon className="ml-1 inline h-3 w-3" />
                    </Link>
                  </div>
                </BlurFade>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========== 支持独立创作 ========== */}
      <section className="py-16 md:py-24">
        <div className="content-wrapper">
          <div className="rule-thick mb-10" />
          <div className="mx-auto max-w-lg text-center">
            <BlurFade inView>
              <h2
                className="font-display text-2xl font-bold tracking-[-0.028em] md:text-3xl"
                style={{ color: "var(--color-text-primary)" }}
              >
                支持独立创作
              </h2>
              <p
                className="mx-auto mt-4 max-w-md font-serif text-sm leading-relaxed"
                style={{ color: "var(--color-text-tertiary)" }}
              >
                如果这些文章替你在开发、阅读或工具上省下了时间，欢迎去看看推荐资源或直接赞赏支持。
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href="/recommend" className="btn btn--primary btn--lg">
                  浏览推荐资源
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </Link>
                <Link href="/credits" className="btn btn--outline btn--lg">
                  赞赏与致谢
                </Link>
              </div>
            </BlurFade>
          </div>
        </div>
      </section>
    </>
  );
}

export default IndexContents;
