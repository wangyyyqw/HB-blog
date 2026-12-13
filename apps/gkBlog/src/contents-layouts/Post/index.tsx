import { PropsWithChildren } from "react";

import WithReactions from "@/components/layouts/WithReactions";
import WithTableOfContents from "@/components/layouts/WithTableOfContents";
import Head from "@/components/meta/Head";
import SkipNavigation from "@/components/navigations/SkipNavigation";

import {
  getPostOgImageUrl,
  getPostStructuredData,
} from "@/helpers/post";

import PostFooter from "@/contents-layouts/Post/PostFooter";
import PostHeader from "@/contents-layouts/Post/PostHeader";

import type { TPostFrontMatter } from "@/types";

interface PostProps {
  frontMatter: TPostFrontMatter;
}

function Post({
  frontMatter: {
    title,
    description,
    caption,
    category,
    date,
    lang,
    tags,
    cover,
    wordCount = 0,
    listed = true,
  },
  children = null,
}: PropsWithChildren<PostProps>) {
  const postEyebrow = caption || category;
  const postOgImages = getPostOgImageUrl({
    category: caption || category,
    title,
    date,
    lang,
    tags,
    cover,
  });

  const structuredData = getPostStructuredData({
    title,
    dateModified: date,
    datePublished: date,
    images: [postOgImages["1/1"], postOgImages["4/3"], postOgImages["16/9"]],
  });

  return (
    <>
      <Head
        title={title}
        description={description}
        ogImage={postOgImages.default}
        noindex={!listed}
      />
      {/* JSON-LD 结构化数据 */}
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SkipNavigation />
      <PostHeader
        title={title}
        description={description}
        eyebrow={postEyebrow}
        date={date}
        lang={lang}
        tags={tags}
        wordCount={wordCount}
      />
      <WithTableOfContents
        deferComments
        showReadingProgress
        commentsEyebrow="讨论"
        commentsTitle="参与讨论"
        commentsDescription="如果你踩过类似的坑、补过更好的方案，欢迎在这里接着往下写。"
      >
        {children}
        <PostFooter category={category} title={title} description={description} />
      </WithTableOfContents>
      <WithReactions />
    </>
  );
}

export default Post;
