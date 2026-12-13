import WithTableOfContents from "@/components/layouts/WithTableOfContents";
import Head from "@/components/meta/Head";
import SkipNavigation from "@/components/navigations/SkipNavigation";
import PageHeader from "@/components/PageHeader";

import { getPageOgImageUrl } from "@/helpers/page";

import type { TPageFrontMatter } from "@/types";
import type { PropsWithChildren } from "react";

interface PageWithMDXProps {
  frontMatter: TPageFrontMatter;
}

function PageWithMDX({
  frontMatter: { title, description, caption },
  children = null,
}: PropsWithChildren<PageWithMDXProps>) {
  const image = getPageOgImageUrl({
    caption,
    title,
    description,
  });

  return (
    <>
      <SkipNavigation />
      <Head title={title} description={description} ogImage={image.default} />
      <PageHeader title={title} description={description} caption={caption} />
      <WithTableOfContents>
        {children}
      </WithTableOfContents>
    </>
  );
}

export default PageWithMDX;
