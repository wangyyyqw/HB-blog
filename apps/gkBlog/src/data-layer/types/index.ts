/**
 * 数据层统一类型导出
 * 所有数据类型集中在此处，便于统一管理和引用
 */

// 博客文章类型
export type {
  BlogPostManifestEntry,
  ContentType,
  TApiResponse,
  TBaseFrontMatter,
  TPageFrontMatter,
  TPageOgImage,
  TPostFrontMatter,
  TPostOgImage,
  TProjectFrontMatter,
  TSortedPost,
  TTableOfContents,
  TTableOfContentsItem,
} from "./blog";

// 图书类型
export type { Book, BookDownloadUrl } from "./book";

// 推荐资源类型
export type { ResourceItem, ResourceSection } from "./resource";

// 随笔类型
export type { Essay } from "./essay";

// 分析统计类型
export type {
  GetContentMetaQuery,
  ReactionType,
  RecordReactionRequest,
  RecordShareRequest,
  RecordViewRequest,
  ShareType,
  TContentActivity,
  TContentActivityReaction,
  TContentActivityShares,
  TContentMeta,
  TContentMetaDetail,
  TReaction,
  WorkerResponse,
} from "./analytics";

// 评论类型
export type { WalineComment } from "./comment";

// 导航类型
export type { SiteNavigationItem } from "./navigation";

// UI 辅助类型
export type { Content, TodoItemState } from "./blog";

// 统计类型
export type { IndexStatistics, Stats } from "./stats";
