import bundleAnalyzer from "@next/bundle-analyzer";
import nextMDX from "@next/mdx";
import rehypePlugins from "rehype-plugins";
import remarkPlugins from "remark-plugins";

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { hostname: "images.unsplash.com" },
      { hostname: "a1.qpic.cn" },
      { hostname: "neodb.social" },
      { hostname: "img1.doubanio.com" },
      { hostname: "wsrv.nl" },
    ],
    unoptimized: true,
  },
  output: process.env.NODE_ENV === "development" ? undefined : "export",
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
};

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

// MDX 配置 - 简化配置以兼容 Next.js 15
const withMDX = nextMDX({
  extension: /\.mdx?$/,
  options: {
    providerImportSource: "@mdx-js/react",
    remarkPlugins: remarkPlugins.plugins,
    rehypePlugins: rehypePlugins.plugins,
  },
});

export default withBundleAnalyzer(withMDX(nextConfig));
