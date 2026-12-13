# 博客文章模板（不生成页面）

本目录下的文件 **不在** `src/pages/blog/` 内，因此 **不会** 被 Next.js 编译成可访问路由，也不会出现在博客列表、分类、标签或 RSS 中。

新增文章时：

1. 在 `src/pages/blog/` 下新建目录，例如 `my-new-post/`
2. 将 `POST_TEMPLATE.mdx` **复制** 为 `my-new-post/index.mdx`
3. 修改 Front Matter 与正文，按需删掉说明性注释（YAML 中不要用 `#` 注释，用本文件说明即可）
4. `listed: false` 表示仍可通过 URL 访问但不出现在列表；正式发文请删除该行或改为 `listed: true`

封面图放在 `public/assets/images/`，并在 `cover` 字段填写以 `/` 开头的路径。
