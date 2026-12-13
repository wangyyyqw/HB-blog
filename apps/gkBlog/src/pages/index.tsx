import Head from "@/components/meta/Head";

import { getBaseUrl } from "@/helpers/url";

import IndexContents from "@/contents/index";
import {
  getAllCategories,
  getAllTags,
  getSortedPosts,
} from "@/data-layer/repositories/post-repository";

import type { IndexContentsProps } from "@/contents/index";
import type { GetStaticProps } from "next";

function Index({
  featuredPosts,
  posts,
  categories,
  tags,
  statistics,
}: IndexContentsProps) {
  const baseUrl = getBaseUrl();

  const name = process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog";
  const author = process.env.NEXT_PUBLIC_SITE_AUTHOR || name;
  const description = "整理开发实践、阅读笔记与可复用的工具经验。";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    description,
    url: baseUrl,
    publisher: {
      "@type": "Person",
      name: author,
      url: baseUrl,
    },
    author: {
      "@type": "Person",
      name: author,
      url: baseUrl,
    },
    sameAs: [],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Head
        title={name}
        description={description}
        ogImage={`${baseUrl}/assets/images/coverImage.jpg`}
        overrideTitle
      />
      <IndexContents
        featuredPosts={featuredPosts}
        posts={posts}
        categories={categories}
        tags={tags}
        statistics={statistics}
      />
    </>
  );
}

export const getStaticProps: GetStaticProps<IndexContentsProps> = async () => {
  const posts = getSortedPosts();
  const categories = getAllCategories();
  const tags = getAllTags();
  const serializedPosts = posts.map(({ slug, frontMatter }) => ({
    slug,
    title: frontMatter.title,
    description: frontMatter.description,
    date: frontMatter.date,
    cover: frontMatter.cover,
    category: frontMatter.category,
    lang: frontMatter.lang,
    tags: frontMatter.tags,
    wordCount: frontMatter.wordCount ?? 0,
  }));

  return {
    props: {
      featuredPosts: serializedPosts.slice(0, 3),
      posts: serializedPosts,
      categories,
      tags,
      statistics: {
        postCount: posts.length,
        categoryCount: categories.length,
        tagCount: Object.keys(tags).length,
      },
    },
  };
};

export default Index;
