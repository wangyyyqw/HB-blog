/**
 * 推荐资源相关类型定义
 */

/** 单个资源条目 */
export type ResourceItem = {
  publisherId?: string;
  title: string;
  desc: string;
  link: string;
  icon: string;
  isImage: boolean;
  imageFit?: "cover" | "contain";
};

/** 资源分类区块 */
export type ResourceSection = {
  title: string;
  description: string;
  eyebrow: string;
  items: ResourceItem[];
};
