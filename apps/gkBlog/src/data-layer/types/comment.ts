/**
 * 评论相关类型定义
 */

/** Waline 评论实体 */
export interface WalineComment {
  objectId?: string;
  _id?: string;
  nick: string;
  comment?: string;
  orig?: string;
  avatar?: string;
  url?: string;
  insertedAt: string;
}
