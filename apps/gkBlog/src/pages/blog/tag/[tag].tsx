import clsx from "clsx";
import { GetStaticPaths, GetStaticProps } from "next";

import Pagination from "@/components/Pagination";

import useRoutedPagination from "@/hooks/useRoutedPagination";

import PostPreview from "@/contents/blog/PostPreview";
import Page from "@/contents-layouts/Page";
import {
  getAllTags,
  getPostsByTag,
} from "@/data-layer/repositories/post-repository";

import type { TPostFrontMatter } from "@/types";

const POSTS_PER_PAGE = 3;

type TagPageProps = {
  tag: string;
  posts: Array<{
    slug: string;
    frontMatter: TPostFrontMatter;
  }>;
};

export default function TagPage({ tag, posts }: TagPageProps) {
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE);
  const { currentPage, handlePageChange } = useRoutedPagination({
    totalPages,
    basePath: `/blog/tag/${encodeURIComponent(tag)}`,
  });
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const currentPosts = posts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE
  );

  return (
    <Page
      frontMatter={{
        title: `标签：${tag}`,
        description: `所有与 "${tag}" 有关的文章如下`,
        caption: "标签",
      }}
    >
      <div className={clsx("content-wrapper pb-16")}>
        <div className="blog-list flex flex-col gap-8 md:grid md:grid-cols-2 md:gap-5 md:items-stretch xl:flex xl:flex-col xl:gap-8">
          {currentPosts.map(({ slug, frontMatter }, index) => (
            <PostPreview
              key={slug}
              slug={slug}
              cover={frontMatter.cover}
              category={frontMatter.category}
              title={frontMatter.title}
              description={frontMatter.description}
              date={frontMatter.date}
              lang={frontMatter.lang}
              tags={frontMatter.tags}
              wordCount={frontMatter.wordCount}
              priority={currentPage === 1 && index === 0}
            />
          ))}
        </div>

        <div className="mt-10">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      </div>
    </Page>
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = Object.keys(getAllTags()).map((tag) => ({ params: { tag } }));

  return { paths, fallback: false };
};

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const tag = params?.tag as string;
  const posts = getPostsByTag(tag);

  // 标签下没有文章时返回 404，而不是渲染一个空列表页
  if (posts.length === 0) {
    return { notFound: true };
  }

  return { props: { tag, posts } };
};
