# HB-blog

用 Markdown 写博客，用 JSON 管理书架、推荐和致谢。站点基于 Next.js 15、MDX 和 Tailwind CSS，静态导出后部署到 Cloudflare Workers。文章归档支持搜索、分类与标签，构建时生成 RSS 和站点地图。

[下载 Obsidian 插件 v1.0.0](https://github.com/wangyyyqw/HB-blog/releases/download/hb-blog-publisher-v1.0.0/hb-blog-publisher.zip) · [插件安装与使用](apps/obsidian-publisher/README.md) · [项目结构](Project.md) · [发布流程](FlowChart.md)

![示例封面，山间的河谷与落日](apps/gkBlog/public/assets/images/coverImage.jpg)

## 快速开始

准备 Node.js 22 和 pnpm 10.10.0。需要发布自己的内容时，先 Fork 仓库，克隆自己的副本。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm --filter remark-plugins build
pnpm --filter rehype-plugins build
pnpm --filter gkblog dev
```

打开 [本地预览](http://localhost:3000)。示例包含三篇文章、两本书和一组推荐，首次运行无需数据库、令牌或评论服务。

### 从旧版迁移

先备份自己的内容和部署配置。本版使用 Cloudflare Workers 静态资源，移除了 Docker、旧的服务端 API 和朋友圈页面。旧版图书、推荐和致谢需按下表迁移。将原有的站点变量转到构建环境中，检查自定义域名、封面和验证文件。请逐项合并自己的配置，避免覆盖本地内容。

## 设置站点

参考 [环境变量示例](apps/gkBlog/.env.example)。本地开发可复制为 `apps/gkBlog/.env.local`。正式部署时，在 Cloudflare 构建环境设置变量，让页面、RSS 和站点地图使用同一个站点地址。用命令行构建时，给运行 `pnpm build` 的进程设置相同变量。

| 变量 | 用途 |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | 网站完整地址，含 HTTPS 协议。默认使用本地预览地址，上线前请修改 |
| `NEXT_PUBLIC_SITE_NAME` | 首页、导航、页脚和 RSS 显示的站名 |
| `NEXT_PUBLIC_SITE_AUTHOR`、`NEXT_PUBLIC_SITE_AUTHOR_JOB` | 文章结构化数据中的作者及职业 |
| `NEXT_PUBLIC_TWITTER_HANDLE`、`NEXT_PUBLIC_CONTACT_EMAIL` | 可选的公开账号和联系邮箱 |
| `NEXT_PUBLIC_WALINE_SERVER_URL` | 填写自己的 Waline 服务地址后启用评论 |
| `NEXT_PUBLIC_ENABLE_DONATIONS` | 默认关闭。若要开启，请先自行准备允许公开的微信和支付宝图片，放在 `apps/gkBlog/public/assets/images/qrcode/` 下，分别命名为 `wechat.jpg` 和 `alipay.jpg`，再设为 `1` |
| `NEXT_PUBLIC_IMAGE_PROXY` | 设为 `1` 时使用本站的 `/img` 代理。示例只允许 `images.unsplash.com`。修改时同步更新 [Worker](worker/index.ts) 与 [图片处理函数](apps/gkBlog/src/helpers/image.ts) 的域名列表 |

所有 `NEXT_PUBLIC_` 变量都可能出现在网页中。GitHub 令牌只保存在 Obsidian 密钥管理器，NeoDB 令牌使用环境变量或 GitHub Actions Secret。不要把密钥、个人备份、收款信息或未公开的笔记放入仓库。即使页面未引用，`public/` 内的文件也能被访问。

## 维护内容

以下路径相对于 `apps/gkBlog/`。可以直接编辑示例，也可以使用插件创建和更新自己的内容。

| 内容 | 文件 | 编辑方式 |
| --- | --- | --- |
| 文章 | `src/pages/blog/<slug>/index.mdx` | 复制[文章模板](apps/gkBlog/content-templates/POST_TEMPLATE.mdx)，用小写字母、数字和连字符命名目录，填写标题、日期、分类、2 至 5 个标签、封面和摘要 |
| 图书 | [books.json](apps/gkBlog/src/data/content/books.json) | 每本书使用唯一的 `id`。豆瓣评分填 `rating`，微信读书评分填 `wereadRating` 并把 `rating` 设为 0 |
| 推荐 | [recommendations.json](apps/gkBlog/src/data/content/recommendations.json) | 按分组维护 `items`，图标可用 Emoji 或图片 |
| 致谢 | [supporters.json](apps/gkBlog/src/data/content/supporters.json) | 初始为空数组。每条包含 `username`、`score` 和 `date`，只填写可公开的信息 |
| 关于与隐私 | `src/pages/about.mdx`、`privacy-policy.mdx`、`cookies.mdx` | 根据真实服务和联系方式修改 |
| 站点图标与封面 | `public/favicon.ico`、`public/assets/images/` | 替换 `cover.jpg` 和 `coverImage.jpg`，分别用于站点标识和默认封面 |

插件通过 `publisherId` 识别自己创建的内容。手写内容请省略这个字段，已有标识请保留。文章的 `listed: false` 只隐藏列表、RSS 和站点地图中的入口，访问网址仍能看到文章。

### 从 Obsidian 写作

解压[插件安装包](https://github.com/wangyyyqw/HB-blog/releases/download/hb-blog-publisher-v1.0.0/hb-blog-publisher.zip)，把三个文件放到笔记库的 `.obsidian/plugins/hb-blog-publisher/`。启用「HB 博客发布助手」，填写自己 Fork 后的仓库、分支和网站地址，再关联专用密钥。

点击「发布博客」填写文章信息，支持系统选图、库内选图和图片网址。点击「创建并写作」后笔记保存在「博客」目录。写完点击「发布当前笔记」预览，核对目标仓库、公开内容和文件清单，确认后提交。详见[插件说明](apps/obsidian-publisher/README.md)。

### 从 NeoDB 导入

给本地命令提供 `NEODB_ACCESS_TOKEN` 后运行 `pnpm --filter gkblog fetch:books`，从生成的 `src/data/books.neodb.json` 中挑选条目，合并到书架。该文件已加入忽略列表。

可选的 Actions 工作流「同步 NeoDB 数据」会把完成记录、封面和条目详情提交到仓库，公开仓库中的这些记录对外可见。仅在确认整份记录可以公开后配置同名密钥并手动触发。书架页面仍以 `books.json` 为准。

## 部署到 Cloudflare Workers

1. 在 Cloudflare Workers 中连接自己 Fork 的 GitHub 仓库，选择生产分支和仓库根目录。
2. Worker 名称与 [wrangler.jsonc](wrangler.jsonc) 的 `name` 保持一致，默认是 `gkblog`。设置 Node.js 22、pnpm 10.10.0 和站点变量。
3. 构建命令填 `pnpm build`，部署命令填 `npx wrangler deploy`。构建结果位于 `apps/gkBlog/out`，静态资源绑定名为 `ASSETS`。
4. 首次部署后检查首页、文章页、`/rss.xml` 和 `/sitemap.xml`。如果使用自定义域名，更新 `NEXT_PUBLIC_SITE_URL` 后重新构建。

可选的 [统计 Worker](apps/gkBlog/workers/analytics) 是独立工作区。部署它之前，按自己的环境配置 KV 命名空间和允许的域名。主站的文章统计页面从本地文章数据生成。

## 验证

```sh
pnpm test
pnpm build
pnpm test:export
pnpm --filter hb-blog-publisher test
pnpm --filter hb-blog-publisher build
```

插件打包还需系统提供 `zip`。构建输出和个人设置不进入 Git，安装包通过 [GitHub Releases](https://github.com/wangyyyqw/HB-blog/releases) 分发。

本项目基于 [enji.dev](https://github.com/enjidev/enji.dev) 二次开发。参见 [MIT 许可证](LICENSE) 和 [贡献指南](CONTRIBUTING.md)。
