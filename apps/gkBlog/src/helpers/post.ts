import dayjs from "@/utils/dayjs";

import { getBaseUrl } from "@/helpers/url";

import type { TPostFrontMatter, TPostOgImage } from "@/types";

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

export const formatNumber = (number: number): string => number.toLocaleString();

export const getPostOgImageUrl = (data: TPostOgImage) => ({
  default: "/default-og-image.png",
  "16/9": "/default-og-image.png",
  "4/3": "/default-og-image.png",
  "1/1": "/default-og-image.png",
});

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
}) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: title,
  image: images,
  datePublished: formatDateISO(datePublished),
  dateModified: formatDateISO(dateModified),
  author: [
    {
      "@type": "Person",
      name: process.env.NEXT_PUBLIC_SITE_AUTHOR || "Author",
      jobTitle: process.env.NEXT_PUBLIC_SITE_AUTHOR_JOB || "Blogger",
      url: getBaseUrl(),
    },
  ],
});
