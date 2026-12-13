# HB-blog

一套报刊风格的中文个人博客主题。首页把最新文章排成头条，归档页可以搜索旧文，书架用封面和评分展示阅读记录。你可以直接编辑仓库里的文件，也可以在电脑或手机上用 Obsidian 发布。

[访问蠢卷栖萤](https://xn--3lru39bvpuzud.com/) · [快速开始](#快速开始) · [部署到 Cloudflare](#部署到-cloudflare-workers) · [使用 Obsidian 发布](#使用-obsidian-发布) · [下载插件](https://github.com/wangyyyqw/HB-blog/releases/download/hb-blog-publisher-v1.0.0/hb-blog-publisher.zip)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.jpg">
  <img src="docs/screenshots/home-light.jpg" alt="蠢卷栖萤首页，报头下方展示文章、专题和标签数量，以及本期头条的封面和摘要" width="100%">
</picture>

| [博客归档](https://xn--3lru39bvpuzud.com/blog/) | [个人书架](https://xn--3lru39bvpuzud.com/media/) |
| :---: | :---: |
| ![暗色模式下的文章搜索、摘要和标签](docs/screenshots/archive.jpg) | ![亮色模式下的图书封面、评分、书名和作者](docs/screenshots/books.jpg) |

截图来自我的博客「蠢卷栖萤」。开源版附带三篇示例文章、两本书和一组推荐，方便你换成自己的内容。

## 快速开始

HB-blog 使用 Next.js 15、MDX 和 Tailwind CSS，构建时生成静态页面、RSS 和站点地图。预览示例无需数据库、GitHub 令牌或 Cloudflare 账号。

准备 **Node.js 22** 和 **pnpm 10.10.0**。[Fork 仓库](https://github.com/wangyyyqw/HB-blog/fork)，将自己的副本克隆到本地，在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm --filter remark-plugins build
pnpm --filter rehype-plugins build
pnpm --filter gkblog dev
```

打开 [localhost:3000](http://localhost:3000)。试着改一下[第一篇示例文章](apps/gkBlog/src/pages/blog/first-post/index.mdx)的标题，再打开[文章页](http://localhost:3000/blog/first-post/)查看效果。

### 换成自己的站点

把 [`.env.example`](apps/gkBlog/.env.example) 复制为 `apps/gkBlog/.env.local`，先改站名和作者。正式部署时，在 Cloudflare 的构建环境中填写同样的变量，并将网址换成自己的 HTTPS 地址。

```dotenv
NEXT_PUBLIC_SITE_NAME=山川笔记
NEXT_PUBLIC_SITE_AUTHOR=山川
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

| 要修改的内容 | 对应文件 |
| --- | --- |
| 站点图标、头像和默认封面 | [favicon.ico](apps/gkBlog/public/favicon.ico)、[cover.jpg](apps/gkBlog/public/assets/images/cover.jpg)、[coverImage.jpg](apps/gkBlog/public/assets/images/coverImage.jpg) |
| 个人介绍与隐私说明 | [关于](apps/gkBlog/src/pages/about.mdx)、[隐私政策](apps/gkBlog/src/pages/privacy-policy.mdx)、[Cookie 说明](apps/gkBlog/src/pages/cookies.mdx) |
| 文章 | 复制[文章模板](apps/gkBlog/content-templates/POST_TEMPLATE.mdx)到 `apps/gkBlog/src/pages/blog/my-first-post/index.mdx`。目录名决定网址，使用小写字母、数字和连字符 |
| 书架 | 在 [books.json](apps/gkBlog/src/data/content/books.json) 中为每本书分配唯一的 `id`。豆瓣评分填 `rating`，微信读书评分填 `wereadRating` 并将 `rating` 设为 0 |
| 推荐 | 在 [recommendations.json](apps/gkBlog/src/data/content/recommendations.json) 中按分类添加链接，图标可用 Emoji 或图片 |
| 致谢 | 在 [supporters.json](apps/gkBlog/src/data/content/supporters.json) 中填写可公开的昵称、金额和日期，也可以留空 |

新增文章后重启开发服务，更新文章清单和 RSS。文章需要标题、日期、语言、分类、摘要、封面和 2 至 5 个标签。手写内容可省略 `publisherId`，插件生成的标识请保留。

> **发布前检查隐私。** `listed: false` 只会隐藏列表、RSS 和站点地图中的入口，知道网址的人仍能打开文章。`public/` 下的文件和 `NEXT_PUBLIC_` 开头的变量均应视为公开信息。

## 部署到 Cloudflare Workers

在 Cloudflare Workers 中连接自己的 GitHub 仓库。选择仓库根目录，并按下表设置自动构建。

| 设置项 | 值 |
| --- | --- |
| 生产分支 | `main` |
| Worker 名称 | `gkblog`，与 [wrangler.jsonc](wrangler.jsonc) 中的 `name` 一致 |
| 构建环境 | Node.js 22、pnpm 10.10.0，设置 `NEXT_PUBLIC_SITE_URL`、站名和作者 |
| 构建命令 | `pnpm build` |
| 部署命令 | `npx wrangler deploy` |

[Worker](worker/index.ts) 通过 `ASSETS` 读取 `apps/gkBlog/out` 中的静态文件。首次部署后，打开首页和一篇文章，检查 `/rss.xml` 与 `/sitemap.xml` 中的链接是否指向自己的域名。换域名时更新 `NEXT_PUBLIC_SITE_URL` 并重新构建。

<details>
<summary>从旧版迁移</summary>

先备份文章、图片和部署配置。新版已移除 Docker、旧服务端 API、数据库和朋友圈页面。将图书、推荐与致谢分别迁入上表的 JSON 文件，再把站点变量转到 Cloudflare 构建环境。切换域名前，逐项检查旧文章的网址、封面和域名验证文件。

</details>

## 使用 Obsidian 发布

网站部署完成后，电脑和手机都可以直接向 GitHub 提交内容，无需在写作设备上安装 Git。

1. **安装插件。** 使用 Obsidian 1.11.4 或更高版本。[下载 HB 博客发布助手 v1.0.0](https://github.com/wangyyyqw/HB-blog/releases/download/hb-blog-publisher-v1.0.0/hb-blog-publisher.zip)，将压缩包内的三个文件解压到笔记库的 `.obsidian/plugins/hb-blog-publisher/`，重新加载 Obsidian 并启用插件。
2. **连接仓库。** 在插件设置里填写自己的仓库、分支和网站地址。按[插件指南](apps/obsidian-publisher/README.md)创建仅限目标仓库的 GitHub 令牌，在每台设备的 Obsidian 密钥管理器中保存，再点击「测试连接」。
3. **写文章。** 点击羽毛图标，选择「发布博客」。填写标题、分类和标签，从系统文件、笔记库或网址选择封面。点击「创建并写作」，插件会在库根目录的「博客」文件夹中新建笔记，文件夹不存在时自动创建。
4. **预览并发布。** 写完点击「发布当前笔记」，检查排版、图片和文件变更。确认后，插件将文章与图片一起提交。在「发布记录」中查看构建结果。

图书、推荐和致谢可以直接用表单录入。草稿留在笔记库，致谢昵称默认在设备上打码。换设备后，可从「已发布内容」找回插件发布过的条目并继续编辑。

## 可选功能

<details>
<summary>评论、联系方式和赞赏</summary>

- 将 `NEXT_PUBLIC_WALINE_SERVER_URL` 设为自己的 Waline 服务地址即可启用评论。
- 通过 `NEXT_PUBLIC_SITE_AUTHOR_JOB`、`NEXT_PUBLIC_TWITTER_HANDLE` 和 `NEXT_PUBLIC_CONTACT_EMAIL` 补充公开信息。
- 赞赏默认关闭。如需开启，先将可公开的收款码放进 `apps/gkBlog/public/assets/images/qrcode/`，分别命名为 `wechat.jpg` 和 `alipay.jpg`，再将 `NEXT_PUBLIC_ENABLE_DONATIONS` 设为 `1`。

</details>

<details>
<summary>图片代理和统计服务</summary>

将 `NEXT_PUBLIC_IMAGE_PROXY` 设为 `1` 可启用 `/img` 代理。默认只允许 `images.unsplash.com`，添加域名时同步更新 [Worker](worker/index.ts) 和[图片处理函数](apps/gkBlog/src/helpers/image.ts)。

网站统计页直接根据文章生成。若要单独部署[统计 Worker](apps/gkBlog/workers/analytics)，请先配置 KV 命名空间和允许访问的域名。

</details>

<details>
<summary>从 NeoDB 导入书架</summary>

在本地设置 `NEODB_ACCESS_TOKEN`，运行 `pnpm --filter gkblog fetch:books`，从生成的 `apps/gkBlog/src/data/books.neodb.json` 挑选条目，合并到 `books.json`。Git 会忽略本地导入文件。

[同步 NeoDB 数据](.github/workflows/sync-neodb-data.yml) 是另一个可选流程。它会将完成记录、封面和条目详情提交到仓库。确认这些内容可以全部公开后，再配置同名 GitHub Actions 密钥并手动触发。书架仍读取 `books.json`。

</details>

## 验证

在仓库根目录运行站点测试，构建后再检查导出结果。

```sh
pnpm test
pnpm build
pnpm test:export
```

修改插件时再执行下面两条命令。打包需要系统提供 `zip`，安装包生成在 `apps/obsidian-publisher/dist/`。

```sh
pnpm --filter hb-blog-publisher test
pnpm --filter hb-blog-publisher build
```

## 项目与贡献

HB-blog 基于 [enji.dev](https://github.com/enjidev/enji.dev) 二次开发，采用 [MIT 许可证](LICENSE)。

[项目结构](Project.md) · [发布流程](FlowChart.md) · [贡献指南](CONTRIBUTING.md) · [版本下载](https://github.com/wangyyyqw/HB-blog/releases)
