import clsx from "clsx";
import { GetStaticPaths, GetStaticProps } from "next";

import Pagination from "@/components/Pagination";

import useRoutedPagination from "@/hooks/useRoutedPagination";

import PostPreview from "@/contents/blog/PostPreview";
import Page from "@/contents-layouts/Page";
import {
  getAllCategories,
  getPostsByCategory,
} from "@/data-layer/repositories/post-repository";

import type { TPostFrontMatter } from "@/types";

const POSTS_PER_PAGE = 5;

type CategoryPageProps = {
  category: string;
  posts: Array<{
    slug: string;
    frontMatter: TPostFrontMatter;
  }>;
};

export default function CategoryPage({ category, posts }: CategoryPageProps) {
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE);
  const { currentPage, handlePageChange } = useRoutedPagination({
    totalPages,
    basePath: `/blog/category/${encodeURIComponent(category)}`,
  });
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const currentPosts = posts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE
  );

  return (
    <Page
      frontMatter={{
        title: `分类：${category}`,
        description: `所有与 "${category}" 有关的文章如下`,
        caption: "分类",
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
  const paths = getAllCategories().map((category) => ({
    params: { category },
  }));

  return { paths, fallback: false };
};

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const category = params?.category as string;
  const posts = getPostsByCategory(category);

  // 分类下没有文章时返回 404，而不是渲染一个空列表页
  if (posts.length === 0) {
    return { notFound: true };
  }

  return { props: { category, posts } };
};
