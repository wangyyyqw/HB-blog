import dayjs from "@/utils/dayjs";
import { getBaseUrl, toAbsoluteUrl } from "@/helpers/url";

import { estimateReadingTime as coreEstimateReadingTime } from "@/data-layer/utils/text-metrics";

import type { TPostFrontMatter, TPostOgImage } from "@/types";

// ============================================================
// 日期格式化
// ============================================================

export function formatDate(date: string): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}年 ${month}月 ${day}日`;
}

export const formatDateRelative = (date: string) => {
  if (dayjs(date).isValid()) {
    const days = dayjs().diff(date, "days");

    if (days > 6) {
      return formatDate(date);
    }

    if (days > 1) {
      return `${days} 天前`;
    }

    if (days === 1) {
      return `昨天`;
    }

    if (days === 0) {
      return `今天`;
    }
  }

  return date;
};

export const formatDateISO = (date: string) => {
  if (dayjs(date).isValid()) {
    return dayjs(date, "YYYY-MM-DD").format();
  }

  return date;
};

// ============================================================
// 语言格式化
// ============================================================

export const formatLang = (lang: TPostFrontMatter["lang"]) => {
  switch (lang) {
    case "zh":
      return "简体中文";
    case "en":
      return "English";
    default:
      return "简体中文";
  }
};

// ============================================================
// 文本度量（从 data-layer 统一模块导出）
// ============================================================

export {
  /** 估计文章等效中文字数 */
  estimateWordCount,
  /** 格式化阅读时长文本 */
  formatReadingTime,
  /** 格式化统计数字（1.2k / 1.2m） */
  formatStatNumber,
  /** 格式化字数显示（1.2万字 / 1,234） */
  formatWordCount,
} from "@/data-layer/utils/text-metrics";

/**
 * 格式化数字为千分位字符串
 * @deprecated 使用 formatWordCount 或 formatStatNumber 替代
 */
export const formatNumber = (number: number): string => number.toLocaleString();

/**
 * 估算阅读分钟数
 *
 * 向后兼容：返回纯数字分钟数，用于现有 UI 组件。
 * 新代码推荐使用 estimateReadingTime 获取详细信息。
 *
 * @param raw 字数或原始 MDX 内容
 */
export function estimateReadingMinutes(
  raw: number | string | undefined | null,
): number {
  return coreEstimateReadingTime(raw).minutes;
}

// ============================================================
// OG 图片 & 结构化数据
// ============================================================

export const getPostOgImageUrl = ({ cover }: TPostOgImage) => {
  const imageUrl = toAbsoluteUrl(cover || "/assets/images/coverImage.jpg");

  return {
    default: imageUrl,
    "16/9": imageUrl,
    "4/3": imageUrl,
    "1/1": imageUrl,
  };
};

export const getPostStructuredData = ({
  title,
  dateModified,
  datePublished,
  images,
}: {
  title: string;
  images: Array<string>;
  datePublished: string;
  dateModified: string;
}) => {
  const baseUrl = getBaseUrl();

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    image: images,
    datePublished: formatDateISO(datePublished),
    dateModified: formatDateISO(dateModified),
    author: [
      {
        "@type": "Person",
        name: process.env.NEXT_PUBLIC_SITE_AUTHOR || process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog",
        jobTitle: process.env.NEXT_PUBLIC_SITE_AUTHOR_JOB || undefined,
        url: `${baseUrl}/`,
      },
    ],
  };
};
