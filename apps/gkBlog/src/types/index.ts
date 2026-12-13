/**
 * 全局类型定义（向后兼容）
 *
 * 所有类型已迁移至 @/data-layer/types，此处保留重导出以兼容现有 import 路径。
 * 新代码请直接从 @/data-layer 导入：
 *   import type { TPostFrontMatter, Book } from "@/data-layer";
 */

export type {
  Content,
  ContentType,
  ReactionType,
  ShareType,
  TApiResponse,
  TBaseFrontMatter,
  TContentActivity,
  TContentActivityReaction,
  TContentActivityShares,
  TContentMeta,
  TContentMetaDetail,
  TodoItemState,
  TPageFrontMatter,
  TPageOgImage,
  TPostFrontMatter,
  TPostOgImage,
  TProjectFrontMatter,
  TReaction,
  TTableOfContents,
  TTableOfContentsItem,
} from "@/data-layer/types";
