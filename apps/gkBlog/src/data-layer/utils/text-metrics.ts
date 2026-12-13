/**
 * 文本度量工具
 *
 * 提供统一的中英文混合字数统计和阅读时长估算。
 * 本模块是整个项目中字数/阅读时长计算的唯一权威来源。
 *
 * 设计原则：
 * - CJK 字符按「字数」计算（一字一数）
 * - 拉丁/西里尔单词按 WPM 标准计算
 * - 去除 Markdown 标记和代码块
 * - 阅读速度基于学术研究数据
 */

// ============================================================
// 阅读速度常量（基于认知科学和 UX 研究）
// ============================================================

/** 中文阅读速度：300-500 字/分钟，取保守值 400 */
const CHINESE_CHARS_PER_MINUTE = 400;

/** 英文阅读速度：200-250 词/分钟，取保守值 225 */
const ENGLISH_WORDS_PER_MINUTE = 225;

/** 混合文本时，英文词汇折算为中文字数的系数 */
const ENGLISH_WORD_TO_CHINESE_CHAR_RATIO = 2.0;

// ============================================================
// Unicode 范围常量
// ============================================================

/** CJK 统一表意文字（基本平面）：\u4e00-\u9fff，涵盖中日韩常用汉字 */
const CJK_UNIFIED = /[\u4e00-\u9fff]/g;

/** CJK 扩展 A 区：\u3400-\u4dbf，罕用汉字 */
const CJK_EXT_A = /[\u3400-\u4dbf]/;

/** CJK 兼容汉字（含中文标点符号区域） */
const CJK_COMPAT = /[\uf900-\ufaff]/;

/** 日文假名（平假名 + 片假名） */
const JAPANESE_KANA = /[\u3040-\u309f\u30a0-\u30ff]/;

/** 韩文音节 */
const KOREAN_SYLLABLES = /[\uac00-\ud7af]/;

/** 拉丁字母单词（含数字、连字符、撇号） */
const LATIN_WORD = /[A-Za-z\u00c0-\u024f]+(?:[''-](?:[A-Za-z\u00c0-\u024f]+|\d+))*/g;

/** 西里尔字母单词（俄语等） */
const CYRILLIC_WORD = /[\u0400-\u04ff]+/g;

/** 阿拉伯文单词 */
const ARABIC_WORD = /[\u0600-\u06ff]+/g;

// ============================================================
// 文本清洗
// ============================================================

/**
 * 从 Markdown/MDX 原始内容中提取纯文本
 * 去除所有非正文内容的标记
 */
export function extractPlainText(rawContent: string): string {
  return rawContent
    // 去除代码块（含语言标记）
    .replace(/```[\s\S]*?```/g, " ")
    // 去除行内代码
    .replace(/`[^`]*`/g, " ")
    // 去除图片（保留 alt 文本）
    .replace(/!\[([^\]]*)]\([^)]*\)/g, "$1 ")
    // 去除链接（保留链接文本）
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    // 去除 HTML 标签
    .replace(/<[^>]+>/g, " ")
    // 去除引用前缀 >
    .replace(/^>\s?/gm, "")
    // 去除 Markdown 标题标记 #
    .replace(/^#{1,6}\s+/gm, " ")
    // 去除其他 Markdown 标记符号
    .replace(/[*_~`>-]+/g, " ")
    // 去除表格竖线
    .replace(/\|/g, " ")
    // 去除 front-matter 分隔符
    .replace(/^---$/gm, " ")
    // 合并连续空白
    .replace(/\s+/g, " ")
    .trim();
}

// ============================================================
// 字数统计
// ============================================================

/** 字数统计结果，按语言分别计数 */
export interface WordCountDetail {
  /** 中文字符数 */
  chinese: number;
  /** 拉丁字母单词数 */
  english: number;
  /** 日文假名数 */
  japanese: number;
  /** 韩文字符数 */
  korean: number;
  /** 其他文字数（西里尔、阿拉伯等） */
  other: number;
  /** 总等效中文字数 */
  total: number;
}

/**
 * 详细字数统计，按语言类型分别计数
 * @param content 纯文本或原始 MDX 内容
 */
export function countWordsDetail(content: string): WordCountDetail {
  const text = extractPlainText(content);

  const chinese = (text.match(CJK_UNIFIED) || []).length +
    (text.match(CJK_EXT_A) || []).length +
    (text.match(CJK_COMPAT) || []).length;

  const latinWords = (text.match(LATIN_WORD) || []).length;
  const cyrillicWords = (text.match(CYRILLIC_WORD) || []).length;
  const arabicWords = (text.match(ARABIC_WORD) || []).length;

  const japanese = (text.match(JAPANESE_KANA) || []).length;
  const korean = (text.match(KOREAN_SYLLABLES) || []).length;

  const nonCJKLatin = latinWords + cyrillicWords + arabicWords;
  const other = japanese + korean;

  // 拉丁单词按系数折算为中文字数
  const total = chinese + Math.round(nonCJKLatin * ENGLISH_WORD_TO_CHINESE_CHAR_RATIO) + other;

  return { chinese, english: latinWords, japanese, korean, other, total };
}

/**
 * 估计文章等效中文字数
 *
 * 将混合文本（中文+英文+代码）统一折算为中文语境下的「字数」。
 * 一个英文词 ≈ 2 个中文字（基于平均字符长度和信息密度）。
 *
 * @param content MDX 原始内容
 */
export function estimateWordCount(content: string): number {
  if (!content) return 0;

  // 快速路径：CJK 字符 ≤ 总字符的 10%，按纯英文计
  const text = extractPlainText(content);
  if (text.length === 0) return 0;

  const chineseCount = (text.match(CJK_UNIFIED) || []).length;
  const totalChars = text.replace(/\s/g, "").length;
  const cjkRatio = totalChars > 0 ? chineseCount / totalChars : 0;

  // 纯英文/代码文章：直接数词
  if (cjkRatio < 0.1) {
    const words = (text.match(LATIN_WORD) || []).length;
    return Math.max(1, Math.round(words * ENGLISH_WORD_TO_CHINESE_CHAR_RATIO));
  }

  // 混合/纯中文文章：详细统计
  return countWordsDetail(content).total;
}

// ============================================================
// 阅读时长
// ============================================================

/** 阅读时长估算结果 */
export interface ReadingTime {
  /** 分钟数 */
  minutes: number;
  /** 等效中文字数 */
  wordCount: number;
  /** 按语言分解 */
  detail: {
    chinese: number;
    english: number;
  };
  /** 人类可读的描述 */
  text: string;
}

/**
 * 格式化阅读时长
 *
 *   < 1 min → "不到 1 分钟"
 *   1 min → "1 分钟"
 *   1-59 min → "N 分钟"
 *   ≥ 60 min → "1 小时" / "N 小时"
 */
export function formatReadingTime(minutes: number): string {
  if (minutes < 1) return "不到 1 分钟";
  if (minutes === 1) return "1 分钟";
  if (minutes < 60) return `${minutes} 分钟`;
  if (minutes === 60) return "1 小时";
  return `${Math.round(minutes / 60)} 小时`;
}

/**
 * 估算阅读时长
 *
 * 根据内容语言比例动态选择阅读速度：
 * - 纯中文：400 字/分钟
 * - 纯英文：225 词/分钟（折算为等效中文字数后按中文速度）
 * - 混合文本：按语言比例加权
 *
 * @param raw 字数或原始 MDX 内容
 *           如果是数字，视为已计算好的等效中文字数
 *           如果是字符串，调用 estimateWordCount 自动计算
 */
export function estimateReadingTime(
  raw: number | string | undefined | null,
): ReadingTime {
  let wordCount: number;

  if (typeof raw === "string") {
    wordCount = estimateWordCount(raw);
  } else {
    const parsed = typeof raw === "number" ? raw : Number(raw);
    wordCount = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;
  }

  if (wordCount <= 0) {
    return { minutes: 1, wordCount: 0, detail: { chinese: 0, english: 0 }, text: "不到 1 分钟" };
  }

  const minutes = Math.max(1, Math.round(wordCount / CHINESE_CHARS_PER_MINUTE));

  return {
    minutes,
    wordCount,
    detail: { chinese: wordCount, english: 0 },
    text: formatReadingTime(minutes),
  };
}

/**
 * 根据已计算的语言比例估算阅读时长（更精确）
 */
export function estimateReadingTimeFromDetail(detail: WordCountDetail): ReadingTime {
  const { chinese, english, total } = detail;

  if (total <= 0) {
    return { minutes: 1, wordCount: 0, detail: { chinese: 0, english: 0 }, text: "不到 1 分钟" };
  }

  // 中文部分按中速，英文词汇部分按英文速度换算时间
  const chineseMinutes = chinese / CHINESE_CHARS_PER_MINUTE;
  const englishMinutes = english / ENGLISH_WORDS_PER_MINUTE;
  const totalMinutes = Math.max(1, Math.round(chineseMinutes + englishMinutes));

  return {
    minutes: totalMinutes,
    wordCount: total,
    detail: { chinese, english },
    text: formatReadingTime(totalMinutes),
  };
}

// ============================================================
// 数字格式化
// ============================================================

/**
 * 格式化字数，支持千分位和简写
 *
 * 显示规则：
 *   < 1000: 原始数字（如 856）
 *   1000-9999: 千分位（如 1,234）
 *   ≥ 10000: 简写（如 1.2万字）
 *
 * @param count 字数
 * @param mode 格式化模式："auto" 自动选择，"full" 始终千分位，"short" 始终简写
 */
export function formatWordCount(
  count: number,
  mode: "auto" | "full" | "short" = "auto",
): string {
  if (count <= 0) return "0";

  if (mode === "full") {
    return count.toLocaleString("zh-CN");
  }

  if (mode === "short" || (mode === "auto" && count >= 10000)) {
    return `${(count / 10000).toFixed(1).replace(/\.0$/, "")}万`;
  }

  return count.toLocaleString("zh-CN");
}

/**
 * 格式化统计数字（大数简写）
 *
 *   ≥ 1000000 → 1.2m
 *   ≥ 1000 → 1.2k
 *   < 1000 → 原始数字
 */
export function formatStatNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return num.toString();
}
