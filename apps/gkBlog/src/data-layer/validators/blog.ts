/**
 * 博客文章数据校验
 * 基于 Zod 的前端校验层，部分规则与 remark-plugins 中的校验保持一致
 */

import { z } from "zod";

import { nonEmptyString, slugSchema } from "./common";

const dateRegex = /^\d{4}-(0[1-9]|1[012])-(0[1-9]|[12]\d|3[01])$/;

/** 文章 FrontMatter 校验 */
export const postFrontMatterSchema = z.object({
  publisherId: z.string().min(1).optional(),
  title: z.string().min(1, "标题不能为空").max(110, "标题最长 110 个字符"),
  description: z.string().min(1, "描述不能为空").max(120, "描述最长 120 个字符"),
  date: z.string().regex(dateRegex, "日期格式必须为 YYYY-MM-DD"),
  lang: z.enum(["zh", "en"], { error: "语言仅支持 zh 或 en" }),
  tags: z
    .array(z.string().min(1, "标签不能为空"))
    .min(2, "至少需要 2 个标签")
    .max(5, "最多 5 个标签"),
  category: nonEmptyString("分类"),
  cover: nonEmptyString("封面图"),
  wordCount: z.number().int("字数必须是整数").nonnegative("字数不能为负").optional(),
  listed: z.boolean().default(true),
  caption: z.string().optional(),
});

/** 文章查询参数校验 */
export const postQuerySchema = z.object({
  slug: slugSchema,
});

/** 分类查询参数校验 */
export const categoryQuerySchema = z.object({
  category: z.string().min(1, "分类不能为空"),
});

/** 标签查询参数校验 */
export const tagQuerySchema = z.object({
  tag: z.string().min(1, "标签不能为空"),
});

/** 带 listed 选项的文章列表查询 */
export const postListQuerySchema = z.object({
  includeUnlisted: z.boolean().default(false),
});

/** 关联文章查询参数校验 */
export const relatedPostQuerySchema = z.object({
  slug: slugSchema,
  category: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  relatedLimit: z.number().int().min(1).max(10).default(3),
});
