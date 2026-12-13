/**
 * 博客文章仓储
 * 负责 MDX 文章的读取、解析、排序和筛选
 */

import parseFrontMatter from "front-matter";
import path from "path";

import { FileSystemError, NotFoundError, ValidationError } from "../errors";
import { postsCache } from "../utils/cache";
import {
  getPostsDirectory,
  safeExists,
  safeIsDir,
  safeReadDir,
  safeReadFile,
} from "../utils/fs";
import { estimateWordCount as estimateWordCountCore } from "../utils/text-metrics";
import {
  categoryQuerySchema,
  postListQuerySchema,
  postQuerySchema,
  tagQuerySchema,
} from "../validators/blog";

import type { TPostFrontMatter, TSortedPost } from "../types";

/**
 * 估算文章字数（委托给 text-metrics 统一实现）
 */
export { estimateWordCount } from "../utils/text-metrics";

/**
 * 从文件系统获取所有文章 slug
 */
export function getPostSlugs(): string[] {
  const postsDir = getPostsDirectory();

  if (!safeExists(postsDir)) {
    throw new FileSystemError(`文章目录不存在: ${postsDir}`, postsDir);
  }

  const dirNames = safeReadDir(postsDir);

  return dirNames.filter((name) => {
    const dirPath = path.join(postsDir, name);
    return safeIsDir(dirPath) && safeExists(path.join(dirPath, "index.mdx"));
  });
}

/**
 * 解析单个文章的 FrontMatter
 * @param slug 文章 slug
 */
function parsePostFrontMatter(slug: string): TPostFrontMatter {
  const fullPath = path.join(getPostsDirectory(), slug, "index.mdx");

  if (!safeExists(fullPath)) {
    throw new NotFoundError("文章", slug);
  }

  const fileContents = safeReadFile(fullPath);
  const { attributes, body } = parseFrontMatter<TPostFrontMatter>(fileContents);

  if (!attributes.title) {
    throw new ValidationError(`文章 [${slug}] 缺少 title 字段`);
  }

  return {
    ...attributes,
    wordCount: attributes.wordCount ?? estimateWordCountCore(body),
  };
}

const sortByDateDesc = (posts: TSortedPost[]): TSortedPost[] =>
  posts.sort((a, b) => (a.frontMatter.date < b.frontMatter.date ? 1 : -1));

/**
 * 计算并缓存文章列表
 */
function computeSortedPosts(): TSortedPost[] {
  const slugs = getPostSlugs();

  const allPosts = slugs.map((slug) => {
    try {
      const data = parsePostFrontMatter(slug);
      return { slug, frontMatter: data };
    } catch (err) {
      if (err instanceof NotFoundError || err instanceof ValidationError) {
        process.emitWarning(`跳过文章 ${slug}: ${err.message}`);
        return null;
      }
      throw err;
    }
  });

  const validPosts = allPosts.filter((p): p is TSortedPost => p !== null);

  if (validPosts.length === 0 && slugs.length > 0) {
    throw new ValidationError("没有有效的文章可加载");
  }

  return sortByDateDesc(validPosts);
}

/**
 * 获取排序后的文章列表
 * 生产环境使用内存缓存
 */
export function getSortedPosts(params?: {
  includeUnlisted?: boolean;
}): TSortedPost[] {
  const { includeUnlisted = false } = postListQuerySchema.parse(params ?? {});

  const isProduction = process.env.NODE_ENV === "production";
  const cacheKey = "sorted-posts";

  if (isProduction) {
    const cached = postsCache.get(cacheKey) as TSortedPost[] | null;
    if (cached) {
      return includeUnlisted
        ? cached
        : cached.filter((p) => p.frontMatter.listed !== false);
    }
  }

  const computed = computeSortedPosts();

  if (isProduction) {
    postsCache.set(cacheKey, computed);
  }

  return includeUnlisted
    ? computed
    : computed.filter((p) => p.frontMatter.listed !== false);
}

/**
 * 按分类筛选文章
 *
 * 语义说明：「查无结果」不是错误，只返回空数组。
 * 参数非法仍由 categoryQuerySchema 抛 ValidationError。
 * 这样做的原因：本函数服务于 getStaticProps，若把空结果当异常抛出，
 * 一旦某篇文章改了 category 导致旧分类空掉，整个构建会失败而非产出空列表页。
 * 是否渲染 404 由页面层通过 notFound 决定。
 */
export function getPostsByCategory(category: string): TSortedPost[] {
  const { category: validatedCategory } = categoryQuerySchema.parse({
    category,
  });

  const posts = getSortedPosts();

  return posts.filter((p) => p.frontMatter.category === validatedCategory);
}

/**
 * 按标签筛选文章
 *
 * 与 getPostsByCategory 同样的约定：查无结果返回空数组，不抛异常。
 */
export function getPostsByTag(tag: string): TSortedPost[] {
  const { tag: validatedTag } = tagQuerySchema.parse({ tag });

  const posts = getSortedPosts();

  return posts.filter((p) => p.frontMatter.tags?.includes(validatedTag));
}

/**
 * 获取所有分类
 */
export function getAllCategories(): string[] {
  const posts = getSortedPosts();
  const categories = new Set<string>();

  posts.forEach((post) => {
    if (post.frontMatter.category) {
      categories.add(post.frontMatter.category);
    }
  });

  return Array.from(categories);
}

/**
 * 获取所有标签及其出现次数
 */
export function getAllTags(): Record<string, number> {
  const posts = getSortedPosts();
  const tags: Record<string, number> = {};

  posts.forEach((post) => {
    post.frontMatter.tags?.forEach((tag) => {
      tags[tag] = (tags[tag] || 0) + 1;
    });
  });

  return tags;
}

/**
 * 获取单个文章信息
 */
export function getPostBySlug(slug: string): TSortedPost {
  const { slug: validatedSlug } = postQuerySchema.parse({ slug });

  try {
    const frontMatter = parsePostFrontMatter(validatedSlug);
    return { slug: validatedSlug, frontMatter };
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof ValidationError) {
      throw err;
    }
    throw new NotFoundError("文章", validatedSlug, { cause: err });
  }
}

export { parsePostFrontMatter as getPostFrontMatter };
