import clsx from "clsx";
import NextImage from "next/image";
import { useState } from "react";
import Zoom from "react-medium-image-zoom";

import { EyeIcon } from "@/components/Icons";

import type { ImageProps as NextImageProps } from "next/image";
import type { ImgHTMLAttributes, ReactElement } from "react";

export type ImageProps = NextImageProps & {
  immersive?: boolean;
  isArticleImage?: boolean;
  caption?: string;
  zoomable?: boolean;
};

interface ImageZoomContentProps {
  buttonUnzoom: ReactElement<HTMLButtonElement>;
  img: ReactElement | null;
  modalState: "UNLOADED" | "LOADING" | "LOADED" | "UNLOADING";
}

function ImageZoomContent({
  buttonUnzoom,
  img,
  modalState,
}: ImageZoomContentProps) {
  const title =
    typeof img?.props?.["data-zoom-title"] === "string"
      ? img.props["data-zoom-title"]
      : "";
  const description =
    typeof img?.props?.["data-zoom-description"] === "string"
      ? img.props["data-zoom-description"]
      : "";

  return (
    <>
      {buttonUnzoom}
      {img}
      {(title || description) && (
        <div
          className={clsx(
            "mdx-image-zoom-meta",
            (modalState === "LOADING" || modalState === "LOADED") &&
              "mdx-image-zoom-meta--visible",
          )}
        >
          {title ? (
            <div className={clsx("mdx-image-zoom-meta__title")}>{title}</div>
          ) : null}
          {description ? (
            <p className={clsx("mdx-image-zoom-meta__description")}>
              {description}
            </p>
          ) : null}
        </div>
      )}
    </>
  );
}

export default function Image({
  immersive = true,
  className,
  caption = "",
  zoomable = true,
  src,
  alt,
  width,
  height,
  isArticleImage = false,
  style,
  title,
}: ImageProps) {
  const [image, setImage] = useState<string>("");
  const titleText = typeof title === "string" ? title.trim() : "";
  const captionText = caption.trim();
  const altText = alt.trim();
  const figureCaption = captionText || titleText;
  const zoomTitle = titleText || captionText || altText;
  const zoomDescription =
    [captionText, altText].find((text) => text && text !== zoomTitle) || "";
  const zoomImageProps = image
    ? ({
        alt,
        src: image,
        "data-zoom-description": zoomDescription,
        "data-zoom-title": zoomTitle,
      } as ImgHTMLAttributes<HTMLImageElement>)
    : undefined;
  const imageElement = (
    <div className={clsx("mdx-image__zoom-target")}>
      <NextImage
        src={src}
        alt={alt}
        className={clsx(
          "border-divider-light cursor-pointer border",
          "dark:border-divider-dark",
          className
        )}
        width={width}
        height={height}
        title={typeof title === "string" ? title : undefined}
        onLoad={(img) => {
          const currentSrc = (img.currentTarget as HTMLImageElement)?.src || "";
          setImage(currentSrc);
        }}
        data-article-image={isArticleImage ? "true" : "false"}
        style={style}
      />
      {zoomable ? (
        <span
          aria-hidden="true"
          className={clsx("mdx-image__zoom-hint")}
        >
          <EyeIcon className="h-4 w-4" />
          点击查看
        </span>
      ) : null}
    </div>
  );

  return (
    <figure className={clsx("mdx-image relative mx-auto")}>
      {immersive && image ? (
        <div
          style={{ backgroundImage: `url(${image})` }}
          className={clsx(
            "absolute -inset-8 z-[-1] bg-[length:180%_180%] bg-center opacity-25 blur-2xl",
            "hidden",
            "dark:block"
          )}
        />
      ) : null}
      {zoomable ? (
        <Zoom
          a11yNameButtonUnzoom="关闭大图"
          a11yNameButtonZoom="查看大图"
          classDialog="mdx-image-zoom-dialog"
          ZoomContent={ImageZoomContent}
          zoomImg={zoomImageProps}
          zoomMargin={28}
        >
          {imageElement}
        </Zoom>
      ) : (
        imageElement
      )}
      {figureCaption ? (
        <figcaption className={clsx("mdx-image__caption")}>
          {figureCaption}
        </figcaption>
      ) : null}
    </figure>
  );
}
