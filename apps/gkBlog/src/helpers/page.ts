import { toAbsoluteUrl } from "./url";

import type { TPageOgImage } from "@/types";

// 保留参数签名，后续补页面级 OG 图时不用改调用方。
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const getPageOgImageUrl = (_data: TPageOgImage) => ({
  // 在静态导出模式下，返回默认图片或空字符串
  default: toAbsoluteUrl("/assets/images/coverImage.jpg"),
});
