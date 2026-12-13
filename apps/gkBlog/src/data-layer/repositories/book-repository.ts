/**
 * 图书数据仓储
 * 从静态数据文件读取图书信息，提供查询接口
 */

import { resolveImageUrl } from "@/helpers/image";

import booksData from "@/data/books";

import { NotFoundError } from "../errors";

import type { Book } from "../types";

/**
 * 图书封面占位图
 *
 * 复用站点通用占位图（与 helpers/image 的 DEFAULT_PLACEHOLDER 保持一致）。
 * 注意：此前指向 /assets/images/neodb/cover/placeholder.png，该文件并不存在，
 * 任何漏填 cover 的图书都会渲染出 404 图片，故改为指向真实存在的资源。
 */
const BOOK_PLACEHOLDER = "/assets/images/coverImage.jpg";

/**
 * 解析封面图片 URL
 *
 * - 外部图床 URL → 通过 wsrv.nl CDN 代理（WebP + 320×480 裁剪）
 * - 本地 /assets/ 路径 → 原样返回
 * - 纯文件名 → 拼接到 neodb/cover 目录
 * - 空值 → 返回占位图
 *
 * @param cover 封面图片路径或 URL
 */
export function resolveCoverUrl(cover: string): string {
  if (!cover) return BOOK_PLACEHOLDER;
  // 外部 URL 走统一 CDN 代理，图书封面固定 320×480（2:3 比例）
  if (cover.startsWith("http")) {
    return resolveImageUrl(cover, { width: 320, height: 480, fit: "cover" });
  }
  if (cover.startsWith("/assets/")) return cover;
  return `/assets/images/neodb/cover/${cover}`;
}

/**
 * 获取所有图书，按添加顺序排列
 */
export function getAllBooks(): Book[] {
  if (!Array.isArray(booksData)) {
    throw new Error("图书数据源异常：不是有效的数组");
  }
  return booksData;
}

/**
 * 根据 ID 查找单本图书
 * @param id 图书 ID
 */
export function getBookById(id: string): Book {
  const book = booksData.find((b) => b.id === id);

  if (!book) {
    throw new NotFoundError("图书", id);
  }

  return book;
}

/**
 * 获取所有图书 ID
 */
export function getAllBookIds(): string[] {
  return booksData.map((b) => b.id);
}

/**
 * 按评分筛选图书
 * @param minRating 最低评分（0-10）
 */
export function getBooksByRating(minRating: number): Book[] {
  if (minRating < 0 || minRating > 10) {
    throw new Error("评分范围必须在 0-10 之间");
  }
  return booksData.filter((b) => b.rating >= minRating);
}

/**
 * 获取图书总数
 */
export function getBookCount(): number {
  return booksData.length;
}
