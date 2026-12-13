/**
 * 随笔相关类型定义
 */

/** 随笔实体 */
export interface Essay {
  id: string;
  username: string;
  time: string;
  content: string;
  avatar_url: string;
  images?: string[];
}
