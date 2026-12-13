import type { SiteNavigationItem } from "@/data-layer/types";

export type { SiteNavigationItem } from "@/data-layer/types";

export const siteNavigation: Array<SiteNavigationItem> = [
  {
    title: "图书",
    href: "/media",
    description: "阅读记录、书影音清单与结构化整理。",
  },
  {
    title: "博客",
    href: "/blog",
    description: "围绕开发、学习和日常实践持续写作。",
  },
  {
    title: "推荐",
    href: "/recommend",
    description: "把工具、应用与值得花时间的内容整理到一起。",
  },
  {
    title: "致谢",
    href: "/credits",
    description: "记录灵感来源、开源项目与帮助过我的人。",
  },
  {
    title: "统计",
    href: "/stats",
    description: "网站文章数据、分类分布与运行状态统计。",
  },
];
