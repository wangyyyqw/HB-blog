import sections from "./content/recommendations.json";

import type { ResourceSection } from "@/data-layer/types";

export type { ResourceItem, ResourceSection } from "@/data-layer/types";

// JSON 导入会将 imageFit 字面量拓宽为 string，取值由数据测试校验。
export const RECOMMEND_SECTIONS = sections as ResourceSection[];
