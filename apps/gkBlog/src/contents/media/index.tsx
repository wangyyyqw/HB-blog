import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import useResponsivePageSize from "@/hooks/useResponsivePageSize";

import { resolveCoverUrl } from "@/data-layer/repositories/book-repository";

import type { Book } from "@/data/books";

type MediaContentsProps = {
  books: Book[];
};

/**
 * 每页条数：移动端 12 本（小屏 2 列 × 6 行，常规 3 列 × 4 行），
 * PC 端按列数凑满 3 行（md 4 列=12，lg 5 列=15，xl 6 列=18）
 */
const PAGE_SIZE_CONFIG = { base: 12, md: 12, lg: 15, xl: 18 };

function MediaContents({ books }: MediaContentsProps) {
  const [currentPage, setCurrentPage] = useState(1);
  // 响应式每页条数：视口变化时自动重算
  const pageSize = useResponsivePageSize(PAGE_SIZE_CONFIG);

  const totalPages = Math.ceil(books.length / pageSize);
  const safeTotalPages = Math.max(totalPages, 1);
  // 每页条数变化时，防止当前页越界
  const safeCurrentPage = Math.min(currentPage, safeTotalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedBooks = books.slice(startIndex, startIndex + pageSize);

  return (
    <div className="content-wrapper pb-16 pt-2 md:pb-20">

      <div className="grid grid-cols-2 gap-5 min-[360px]:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {paginatedBooks.map((book) => (
          <Link
            key={book.id}
            href={`/book/${book.id}`}
            className="group flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-1"
          >
            <div
              className="relative aspect-[2/3] overflow-hidden transition-shadow duration-200 group-hover:shadow-[5px_5px_0_var(--color-accent)]"
              style={{
                backgroundColor: "var(--color-bg-tertiary)",
                border: "1px solid var(--color-border)",
              }}
            >
              <Image
                src={resolveCoverUrl(book.cover)}
                alt={book.title}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                sizes="(max-width: 359px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
              />

              {/* 评分角标：钉在封面左上角。每本书只显示一种，有微信读书评分显示蓝色"微"，否则显示豆瓣橙色 */}
              {(book.rating > 0 || (book.wereadRating ?? 0) > 0) && (
                <div className="absolute top-0 left-0 z-10">
                  {book.wereadRating !== undefined && book.wereadRating > 0 ? (
                    <span
                      className="flex h-4 items-center gap-0.5 px-1"
                      style={{
                        lineHeight: 1,
                        backgroundColor: "var(--color-weread)",
                        color: "#FFFFFF",
                        fontFamily: "var(--font-label)",
                        fontSize: "0.625rem",
                        fontWeight: 700,
                        letterSpacing: "0.02em",
                        borderBottomRightRadius: "4px",
                      }}
                    >
                      <span aria-hidden="true">微</span>
                      {book.wereadRating.toFixed(1)}
                    </span>
                  ) : (
                    <span
                      className="flex h-4 items-center gap-0.5 px-1"
                      style={{
                        lineHeight: 1,
                        backgroundColor: "var(--color-accent)",
                        color: "var(--color-paper)",
                        fontFamily: "var(--font-label)",
                        fontSize: "0.625rem",
                        fontWeight: 700,
                        letterSpacing: "0.02em",
                        borderBottomRightRadius: "4px",
                      }}
                    >
                      <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M.51 3.06h22.98V.755H.51V3.06Zm20.976 2.537v9.608h-2.137l-1.669 5.76H24v2.28H0v-2.28h6.32l-1.67-5.76H2.515V5.597h18.972Zm-5.066 9.608H7.58l1.67 5.76h5.501l1.67-5.76ZM18.367 7.9H5.634v5.025h12.733V7.9Z" />
                      </svg>
                      {book.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div
              className="flex min-h-[4.25rem] flex-1 flex-col items-center justify-between px-2.5 py-2 text-center"
              style={{ borderTop: "1px solid var(--color-border)" }}
            >
              <h3
                className="font-display text-[0.875rem] font-bold leading-[1.25] line-clamp-2 transition-colors group-hover:text-[var(--color-accent)]"
                style={{ color: "var(--color-text-primary)" }}
              >
                {book.title}
              </h3>
              {book.author && (
                <p
                  className="mt-0.5 text-[0.75rem] line-clamp-1"
                  style={{
                    color: "var(--color-text-muted)",
                    fontFamily: "var(--font-label)",
                    letterSpacing: "0.02em",
                  }}
                >
                  {book.author}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>

      {/* 分页：报纸风硬边按钮 */}
      {safeTotalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safeCurrentPage === 1}
            className="btn btn--outline btn--sm"
            style={{ opacity: safeCurrentPage === 1 ? 0.4 : 1, cursor: safeCurrentPage === 1 ? "not-allowed" : "pointer" }}
          >
            上一页
          </button>
          <span
            className="text-sm font-medium"
            style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
          >
            {safeCurrentPage} / {safeTotalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(safeTotalPages, p + 1))}
            disabled={safeCurrentPage === safeTotalPages}
            className="btn btn--outline btn--sm"
            style={{ opacity: safeCurrentPage === safeTotalPages ? 0.4 : 1, cursor: safeCurrentPage === safeTotalPages ? "not-allowed" : "pointer" }}
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}

export default MediaContents;
