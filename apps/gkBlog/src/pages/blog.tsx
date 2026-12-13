import BlogContents from "@/contents/blog";
import Page from "@/contents-layouts/Page";
import {
  getAllCategories,
  getAllTags,
  getSortedPosts,
} from "@/data-layer/repositories/post-repository";

import type { BlogContentsProps } from "@/contents/blog";
import type { GetStaticProps } from "next";

type BlogProps = {
  posts: BlogContentsProps["posts"];
  categories: string[];
  tags: Record<string, number>;
};

function Blog({ posts, categories, tags }: BlogProps) {
  return (
    <Page
      frontMatter={{
        title: "博客归档",
        description: "把走过的弯路与踩过的坑，一枚枚收进时间的夹层，等一个同路人。",
        caption: "归档",
      }}
      kickerMeta={`共 ${posts.length} 篇`}
    >
      <BlogContents posts={posts} categories={categories} tags={tags} />
    </Page>
  );
}

export const getStaticProps: GetStaticProps<BlogProps> = async () => {
  const allPostsData = getSortedPosts();
  const categories = getAllCategories();
  const tags = getAllTags();

  return {
    props: {
      posts: allPostsData,
      categories,
      tags,
    },
  };
};

export default Blog;
