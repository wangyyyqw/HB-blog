"use client";

import Image, { type ImageProps } from "next/image";
import {
  type SyntheticEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import { resolveImageUrl } from "@/helpers/image";

const PLACEHOLDER = "/assets/images/coverImage.jpg";

export type PostCoverImageProps = Pick<ImageProps, "alt" | "onError" | "className" | "fill" | "sizes" | "priority"> & {
  src: string;
};

/**
 * 封面加载失败时回退到站点默认图，避免列表/详情出现裂图。
 * 外部图床 URL 自动通过 wsrv.nl CDN 代理优化（WebP + 缩放）。
 */
function PostCoverImage({
  src,
  alt,
  onError,
  className = undefined,
  fill = false,
  sizes = undefined,
  priority = false,
}: PostCoverImageProps) {
  // 统一走 CDN 代理：外部 URL 转 WebP，本地路径原样返回
  const optimizedSrc = resolveImageUrl(src);
  const [resolvedSrc, setResolvedSrc] = useState(optimizedSrc);

  useEffect(() => {
    setResolvedSrc(resolveImageUrl(src));
  }, [src]);

  const handleError = useCallback(
    (e: SyntheticEvent<HTMLImageElement, Event>) => {
      if (resolvedSrc !== PLACEHOLDER) {
        setResolvedSrc(PLACEHOLDER);
        return;
      }
      onError?.(e);
    },
    [onError, resolvedSrc],
  );

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      onError={handleError}
      className={className}
      fill={fill}
      sizes={sizes}
      priority={priority}
    />
  );
}

export default PostCoverImage;
