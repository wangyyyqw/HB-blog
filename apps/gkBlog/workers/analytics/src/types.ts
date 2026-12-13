/**
 * 分析 Worker 类型定义
 */

/** 反应类型 */
export type ReactionType = "CLAPPING" | "THINKING" | "AMAZED";

/** 分享类型 */
export type ShareType = "TWITTER" | "CLIPBOARD" | "OTHERS";

/** 反应统计 */
export type TReaction = Record<ReactionType, number>;

/**
 * 内容元数据（KV 中存储）
 *
 * 只存放与访客数量无关的聚合数据。
 * 用户级反应与会话去重标记均使用独立 KV key 存放（见 store/kv.ts），
 * 以避免单条记录体积随访客增长而无限膨胀。
 */
export interface ContentMetaRecord {
  slug: string;
  views: number;
  shares: number;
  reactions: TReaction;
  /** 按段落统计的反应 */
  sectionReactions: Record<string, TReaction>;
  createdAt: string;
  updatedAt: string;
}

/** API 响应格式 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/** 记录浏览请求体 */
export interface RecordViewRequest {
  slug: string;
  sessionId: string;
}

/** 记录分享请求体 */
export interface RecordShareRequest {
  slug: string;
  sessionId: string;
  type?: ShareType;
}

/** 记录反应请求体 */
export interface RecordReactionRequest {
  slug: string;
  sessionId: string;
  type?: ReactionType;
  count?: number;
  section?: string;
}
