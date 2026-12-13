/**
 * 分析统计相关类型定义
 */

export type ShareType = "TWITTER" | "CLIPBOARD" | "OTHERS";

export type ReactionType = "CLAPPING" | "THINKING" | "AMAZED";

/** 反应统计：各类型计数 */
export type TReaction = Record<ReactionType, number>;

/** 内容简要统计 */
export type TContentMeta = {
  meta: {
    views: number;
    shares: number;
  };
};

/** 内容详细统计 */
export type TContentMetaDetail = {
  meta: {
    views: number;
    shares: number;
    reactions: number;
    reactionsDetail: TReaction;
  };
  metaUser: {
    reactionsDetail: TReaction;
  };
  metaSection: {
    [section: string]: {
      reactionsDetail: TReaction;
    };
  };
};

/** 分享活动记录 */
export type TContentActivityShares = {
  activityType: "SHARE";
  type: ShareType;
  createdAt: string;
  slug: string;
  contentTitle: string;
  contentType: "PAGE" | "POST" | "PROJECT";
};

/** 反应活动记录 */
export type TContentActivityReaction = {
  activityType: "REACTION";
  type: ReactionType;
  count: number;
  createdAt: string;
  slug: string;
  contentTitle: string;
  contentType: "PAGE" | "POST" | "PROJECT";
};

/** 活动联合类型 */
export type TContentActivity =
  | TContentActivityShares
  | TContentActivityReaction;

/** 记录浏览请求 */
export type RecordViewRequest = {
  slug: string;
  sessionId: string;
};

/** 记录分享请求 */
export type RecordShareRequest = {
  slug: string;
  sessionId: string;
  type?: ShareType;
};

/** 记录反应请求 */
export type RecordReactionRequest = {
  slug: string;
  sessionId: string;
  type?: ReactionType;
  count?: number;
  section?: string;
};

/** 获取内容统计的查询参数 */
export type GetContentMetaQuery = {
  slug: string;
  sessionId?: string;
};

/** Worker API 响应 */
export type WorkerResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};
