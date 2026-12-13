import Link from "next/link";
import { useDeferredValue, useState } from "react";

import { SearchIcon } from "@/components/Icons";
import Pagination from "@/components/Pagination";
import BlurFade from "@/components/ui/BlurFade";

import useRoutedPagination from "@/hooks/useRoutedPagination";

import { relativeTime } from "@/helpers/date";
import { formatDate } from "@/helpers/post";

import type { TPostFrontMatter } from "@/types";

const POSTS_PER_PAGE = 12;

export type BlogContentsProps = {
  posts: Array<{
    slug: string;
    frontMatter: TPostFrontMatter;
  }>;
  categories?: string[];
  tags?: Record<string, number>;
};

function BlogContents({
  posts,
  categories = [],
  tags = {},
}: BlogContentsProps) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const postsPreview = posts.map(({ slug, frontMatter }) => ({
    slug,
    ...frontMatter,
  }));
  const normalizedQuery = deferredSearchValue.trim().toLowerCase();
  const filteredPosts = normalizedQuery
    ? postsPreview.filter((post) =>
        [
          post.title,
          post.description,
          post.category,
          ...(post.tags || []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : postsPreview;
  const totalPages = Math.ceil(postsPreview.length / POSTS_PER_PAGE);
  const { currentPage, handlePageChange } = useRoutedPagination({
    totalPages,
    basePath: "/blog",
  });
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const paginatedPosts = postsPreview.slice(startIndex, startIndex + POSTS_PER_PAGE);
  const visiblePosts = normalizedQuery ? filteredPosts : paginatedPosts;
  const topTags = Object.entries(tags)
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, 12);

  return (
    <div className="content-wrapper pb-24">
      <div className="grid gap-12 xl:grid-cols-[1fr_280px]">
        {/* 主内容区 */}
        <div>
          {/* 文章列表 */}
          <section>
            <div className="mb-8">
              {/* 搜索框 */}
              <div id="blog-search" className="relative scroll-mt-24">
                <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--color-text-muted)" }} />
                <input
                  id="blog-search-input"
                  type="search"
                  aria-label="搜索文章"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="搜索文章..."
                  className="input-control"
                />
              </div>
              {normalizedQuery ? (
                <p className="mt-3 text-xs" style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)", letterSpacing: "0.08em" }}>
                  找到 {filteredPosts.length} 篇匹配
                </p>
              ) : null}
            </div>

            {visiblePosts.length > 0 ? (
              <div className="mt-6">
                {visiblePosts.map((post, index) => {
                  // 搜索时序号从 1 开始；分页时反映文章在归档中的真实位置
                  const serialNo = normalizedQuery
                    ? index + 1
                    : startIndex + index + 1;
                  const seqNo = String(serialNo).padStart(2, "0");
                  return (
                    <BlurFade key={post.slug} inView delay={index * 0.035} yOffset={8}>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="group grid grid-cols-[2rem_1fr] items-start gap-x-3 gap-y-2 border-t py-5 transition-colors md:gap-x-7 md:py-6 lg:grid-cols-[2.5rem_1fr] lg:gap-x-6"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        {/* 期刊序号：大号淡色衬线数字 */}
                        <span className="serial text-center text-[1.7rem] leading-none transition-all duration-200 group-hover:opacity-100 group-hover:text-[var(--color-accent)] sm:text-[2.2rem] lg:mt-0.5">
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
                            <span style={{ color: "var(--color-accent)", fontWeight: 600 }}>
                              {post.category}
                            </span>
                            <time dateTime={post.date}>{formatDate(post.date)}</time>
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
            ) : (
              <div className="empty-state">
                <div className="empty-state__icon">📭</div>
                <h3 className="empty-state__title">没有找到相关文章</h3>
                <p className="empty-state__description">
                  尝试使用其他关键词搜索
                </p>
              </div>
            )}
          </section>

          {/* 分页 */}
          {!normalizedQuery && totalPages > 1 && (
            <div className="mt-12">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>

        {/* 侧边栏 */}
        <aside className="space-y-8 xl:sticky xl:top-24 xl:self-start">
          {/* 分类 */}
          {categories.length > 0 && (
            <div className="sidebar__section">
              <h3 className="sidebar__title">分类</h3>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <Link
                    key={category}
                    href={`/blog/category/${category}`}
                    className="tag"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 标签 */}
          {topTags.length > 0 && (
            <div className="sidebar__section">
              <h3 className="sidebar__title">标签</h3>
              <div className="tags-list">
                {topTags.map(([tag, count]) => (
                  <Link
                    key={tag}
                    href={`/blog/tag/${tag}`}
                    className="tag"
                  >
                    #{tag}
                    <span className="ml-1 text-xs opacity-60">({count})</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 统计信息 */}
          <div className="sidebar__section">
            <h3 className="sidebar__title">关于</h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              共 {posts.length} 篇文章
            </p>
            <p className="mt-1 text-sm" style={{ color: "var(--color-text-muted)" }}>
              最后更新于 {relativeTime(postsPreview[0]?.date)}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default BlogContents;
