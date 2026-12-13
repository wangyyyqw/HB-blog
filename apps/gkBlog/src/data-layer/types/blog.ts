/**
 * 博客文章相关类型定义
 */
export type ContentType = "PAGE" | "POST" | "PROJECT";

/** 基础 FrontMatter，所有内容类型共享 */
export type TBaseFrontMatter = {
  title: string;
  description: string;
  caption?: string;
};

/** 文章 FrontMatter */
export type TPostFrontMatter = TBaseFrontMatter & {
  publisherId?: string;
  title: string;
  date: string;
  lang: "zh" | "en";
  tags: string[];
  category: string;
  listed?: boolean;
  wordCount?: number;
  cover: string;
  views?: number;
  shares?: number;
};

/** 页面 FrontMatter */
export type TPageFrontMatter = TBaseFrontMatter;

/** 项目 FrontMatter */
export type TProjectFrontMatter = TBaseFrontMatter & {
  githubUrl?: string;
  npmUrl?: string;
  type: "package";
};

/** 排序后的文章条目 */
export type TSortedPost = {
  slug: string;
  frontMatter: TPostFrontMatter;
};

/** 博客文章清单条目（构建时生成） */
export type BlogPostManifestEntry = Pick<
  TPostFrontMatter,
  "title" | "description" | "date" | "lang" | "tags" | "category" | "cover"
> & {
  slug: string;
};

/** 文章 OG 图片参数 */
export type TPostOgImage = Partial<
  Pick<
    TPostFrontMatter,
    "category" | "title" | "date" | "lang" | "tags" | "cover"
  >
> & {
  aspectRatio?: "16/9" | "4/3" | "1/1";
};

/** 页面 OG 图片参数 */
export type TPageOgImage = Partial<
  Pick<TPageFrontMatter, "caption" | "title" | "description">
>;

/** 目录项 */
export type TTableOfContentsItem = {
  title: string;
  depth: number;
  slug: string;
};

/** 目录 */
export type TTableOfContents = TTableOfContentsItem[];

/** API 通用响应 */
export type TApiResponse = {
  message: string;
};

/** Todo 项状态 */
export type TodoItemState = "spacing" | "typography" | "colors" | "effects";

/** Content 状态实体 */
export type Content = {
  state: TodoItemState;
  shows: Array<TodoItemState>;
  title: string;
  description: string;
};
