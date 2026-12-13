/**
 * 数据校验工具
 * 使用 Zod 提供统一的输入校验入口
 */

import { z } from "zod";

/** slug 格式：仅允许小写字母、数字和连字符 */
export const slugSchema = z
  .string()
  .min(1, "slug 不能为空")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug 格式无效");

/** 分类名称：允许中文、字母、数字 */
export const categorySchema = z
  .string()
  .min(1, "分类不能为空")
  .max(50, "分类名称最长 50 个字符");

/** 标签名称 */
export const tagSchema = z
  .string()
  .min(1, "标签不能为空")
  .max(30, "标签名称最长 30 个字符");

/** 会话 ID：UUID 或纯数字字符串 */
export const sessionIdSchema = z
  .string()
  .min(1, "sessionId 不能为空")
  .max(128, "sessionId 过长");

/** 页码参数 */
export const pageSchema = z
  .number()
  .int("页码必须是整数")
  .min(1, "页码最小为 1")
  .default(1);

/** 每页条数 */
export const pageSizeSchema = z
  .number()
  .int("每页条数必须是整数")
  .min(1, "每页条数最小为 1")
  .max(100, "每页条数最大为 100")
  .default(10);

/** 字符串非空校验 */
export const nonEmptyString = (fieldName: string) =>
  z.string().min(1, `${fieldName} 不能为空`);

/** 可选字符串，但如有值则不能为空 */
export const optionalNonEmptyString = z
  .string()
  .min(1, "值不能为空字符串")
  .optional();
