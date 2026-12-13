/**
 * 文本字数估算
 *
 * 与 apps/gkBlog/src/data-layer/utils/text-metrics.ts 中 estimateWordCount 保持一致的核心算法。
 * remark 插件独立模块，避免跨工作区依赖。
 */

const CJK_UNIFIED = /[\u4e00-\u9fff]/g;
const LATIN_WORD = /[A-Za-z\u00c0-\u024f]+(?:[''-](?:[A-Za-z\u00c0-\u024f]+|\d+))*/g;
const CJK_EXT_A = /[\u3400-\u4dbf]/;
const CJK_COMPAT = /[\uf900-\ufaff]/;

/** 英文词汇折算为中文字数的系数 */
const ENGLISH_WORD_TO_CHINESE_CHAR_RATIO = 2.0;

/** 从 MDX 原始内容提取纯文本 */
function extractPlainText(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[([^\]]*)]\([^)]*\)/g, "$1 ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^>\s?/gm, "")
    .replace(/^#{1,6}\s+/gm, " ")
    .replace(/[*_~`>-]+/g, " ")
    .replace(/\|/g, " ")
    .replace(/^---$/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 估计文章等效中文字数
 *
 * 将混合文本（中文+英文+代码）统一折算为中文语境下的「字数」。
 * 一个英文词 ≈ 2 个中文字。
 */
export const estimateWordCount = (content: string): number => {
  if (!content) return 0;

  const text = extractPlainText(content);
  if (!text) return 0;

  const chineseCount = (text.match(CJK_UNIFIED) || []).length +
    (text.match(CJK_EXT_A) || []).length +
    (text.match(CJK_COMPAT) || []).length;

  const englishWords = (text.match(LATIN_WORD) || []).length;

  const totalChars = text.replace(/\s/g, "").length;
  const cjkRatio = totalChars > 0 ? chineseCount / totalChars : 0;

  // 纯英文文章：直接数词
  if (cjkRatio < 0.1) {
    return Math.max(1, Math.round(englishWords * ENGLISH_WORD_TO_CHINESE_CHAR_RATIO));
  }

  return chineseCount + Math.round(englishWords * ENGLISH_WORD_TO_CHINESE_CHAR_RATIO);
};
