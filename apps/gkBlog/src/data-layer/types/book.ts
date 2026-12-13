/**
 * 图书相关类型定义
 */

/** 图书下载链接 */
export interface BookDownloadUrl {
  label: string;
  url: string;
  description?: string;
}

/** 图书实体 */
export interface Book {
  publisherId?: string;
  id: string;
  title: string;
  author: string;
  cover: string;
  rating: number;
  /** 微信读书评分（10 分制数字，如 8.5；微信读书推荐值 84.7% 对应 8.5）。选填。每本书豆瓣评分（rating）与微信读书评分（wereadRating）二选一，不共存 */
  wereadRating?: number;
  publisher?: string;
  pubdate?: string;
  pages?: number;
  intro?: string;
  downloadUrls?: BookDownloadUrl[];
  password?: string;
  translator?: string;
  isbn?: string;
}
