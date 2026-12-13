import clsx from "clsx";

import Head from "@/components/meta/Head";
import SkipNavigation from "@/components/navigations/SkipNavigation";
import PageHeader from "@/components/PageHeader";

import { getPageOgImageUrl } from "@/helpers/page";

import type { TPageFrontMatter } from "@/types";
import type { PropsWithChildren, ReactNode } from "react";

interface PageProps {
  frontMatter: TPageFrontMatter;
  headerDescription?: string;
  /** 页头右侧元信息（如统计计数） */
  headerMeta?: ReactNode;
  /** 眉题行右侧元信息（如文章/图书计数） */
  kickerMeta?: ReactNode;
}

function Page({
  frontMatter: { title, description, caption },
  children = null,
  headerDescription = undefined,
  headerMeta = null,
  kickerMeta = null,
}: PropsWithChildren<PageProps>) {
  const image = getPageOgImageUrl({
    caption,
    title,
    description,
  });

  return (
    <>
      <Head title={title} description={description} ogImage={image.default} />
      <SkipNavigation skipTableOfContents={false} />
      <PageHeader
        title={title}
        description={headerDescription ?? description}
        caption={caption}
        headerMeta={headerMeta}
        kickerMeta={kickerMeta}
      />
      <div
        className={clsx(
          "scroll-mt-[86px] overflow-x-clip overflow-y-visible pt-6 md:pt-8",
        )}
        id="main-contents"
      >
        {children}
      </div>
    </>
  );
}

export default Page;
