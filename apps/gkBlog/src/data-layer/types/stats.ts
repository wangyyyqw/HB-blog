/**
 * 统计相关类型定义
 */

/** 站点统计数据 */
export interface Stats {
  totalPosts: number;
  totalCategories: number;
  totalTags: number;
  totalWordCount: number;
  posts: Array<{
    date: string;
    title: string;
    wordCount: number;
  }>;
  categories: string[];
  tags: string[];
  postsByCategory: Array<{ category: string; count: number }>;
  postsByYear: Array<{ year: string; count: number }>;
}

/** 首页统计摘要 */
export type IndexStatistics = {
  postCount: number;
  categoryCount: number;
  tagCount: number;
};
