const fs = require("fs");
const path = require("path");

const frontMatter = require("front-matter");
const RSS = require("rss");

const postsDirectory = path.join(process.cwd(), "src/pages/blog");
const outputPath = path.join(process.cwd(), "src/generated/blog-post-manifest.ts");
const rssOutputPath = path.join(process.cwd(), "public/rss.xml");

const FALLBACK_BASE_URL = "http://localhost:3000";
const getBaseUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_BASE_URL).replace(/\/$/, "");

const getPostSlugs = () =>
  fs.readdirSync(postsDirectory).filter((name) => {
    const dirPath = path.join(postsDirectory, name);

    return (
      fs.statSync(dirPath).isDirectory() &&
      fs.existsSync(path.join(dirPath, "index.mdx"))
    );
  });

const sortPosts = (posts) =>
  posts.sort(({ date: a }, { date: b }) => {
    if (a < b) {
      return 1;
    }

    if (a > b) {
      return -1;
    }

    return 0;
  });

const getPosts = () =>
  sortPosts(
    getPostSlugs()
      .map((slug) => {
        const fullPath = path.join(postsDirectory, slug, "index.mdx");
        const fileContents = fs.readFileSync(fullPath, "utf8");
        const { attributes } = frontMatter(fileContents);

        return {
          slug,
          title: attributes.title,
          description: attributes.description,
          date: attributes.date,
          lang: attributes.lang,
          tags: attributes.tags || [],
          category: attributes.category,
          cover: attributes.cover,
          listed: attributes.listed,
        };
      })
      .filter((post) => post.listed !== false)
      .map(({ listed, ...post }) => post),
  );

const fileContents = `import type { TPostFrontMatter } from "@/data-layer/types";

export type BlogPostManifestEntry = Pick<
  TPostFrontMatter,
  "title" | "description" | "date" | "lang" | "tags" | "category" | "cover"
> & {
  slug: string;
};

export const blogPostManifest: BlogPostManifestEntry[] = ${JSON.stringify(
  getPosts(),
  null,
  2,
)};
`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, fileContents);

// eslint-disable-next-line no-console
console.log(`Generated ${path.relative(process.cwd(), outputPath)}`);

/**
 * 生成 RSS Feed 到 public/rss.xml
 *
 * 放在构建前的脚本里生成，而不是用 pages/rss.xml.tsx 页面写文件：
 * 后者的路由 /rss.xml 会与它自己产出的 public/rss.xml 同名，
 * Next.js 会直接报 "Conflicting public and page file" 并中断构建。
 */
const generateRssFeed = () => {
  const baseUrl = getBaseUrl();

  const feed = new RSS({
    title: process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog",
    description: "开发实践与阅读笔记",
    feed_url: `${baseUrl}/rss.xml`,
    site_url: baseUrl,
    image_url: `${baseUrl}/favicon.ico`,
    pubDate: new Date(),
    language: "zh",
  });

  getPosts().forEach((post) => {
    feed.item({
      title: post.title,
      description: post.description,
      url: `${baseUrl}/blog/${post.slug}`,
      guid: `${baseUrl}/blog/${post.slug}`,
      date: new Date(post.date),
      categories: post.tags,
    });
  });

  fs.mkdirSync(path.dirname(rssOutputPath), { recursive: true });
  fs.writeFileSync(rssOutputPath, feed.xml(), "utf-8");

  // eslint-disable-next-line no-console
  console.log(`Generated ${path.relative(process.cwd(), rssOutputPath)}`);
};

generateRssFeed();
