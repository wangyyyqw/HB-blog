const fs = require("fs");
const path = require("path");
const frontMatter = require("front-matter");

const SITE_URL =
  (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );

const postsDirectory = path.join(__dirname, "src/pages/blog");

const getUnlistedPostPaths = () => {
  if (!fs.existsSync(postsDirectory)) return [];

  return fs
    .readdirSync(postsDirectory)
    .filter((slug) => {
      const fullDir = path.join(postsDirectory, slug);
      const mdxPath = path.join(fullDir, "index.mdx");

      if (!fs.statSync(fullDir).isDirectory() || !fs.existsSync(mdxPath)) {
        return false;
      }

      const fileContents = fs.readFileSync(mdxPath, "utf8");
      const { attributes } = frontMatter(fileContents);

      return attributes.listed === false;
    })
    .map((slug) => `/blog/${slug}`);
};

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE_URL,
  outDir: "./out",
  priority: 0.6,
  generateRobotsTxt: true,
  generateIndexSitemap: false,
  exclude: getUnlistedPostPaths(),
  transform: async (config, path) => {
    const defaultValue = (priority) => ({
      loc: path,
      changefreq: config.changefreq,
      priority: priority || config.priority,
      lastmod: config.autoLastmod ? new Date().toISOString() : undefined,
      alternateRefs: config.alternateRefs ?? [],
    });

    if (path === "/") {
      return defaultValue(1.0);
    }

    if (path === "/blog") {
      return defaultValue(0.9);
    }

    if (path === "/today-i-learned") {
      return defaultValue(0.6);
    }

    if (path === "/essay") {
      return defaultValue(0.6);
    }

    if (path === "/album") {
      return defaultValue(0.6);
    }

    if (path === "/media") {
      return defaultValue(0.6);
    }

    if (path === "/shortcodes") {
      return defaultValue(0.6);
    }

    if (path === "/links") {
      return defaultValue(0.6);
    }

    if (path === "/feedback") {
      return defaultValue(0.6);
    }

    return defaultValue();
  },
};
