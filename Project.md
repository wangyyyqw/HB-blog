# 项目结构

| 目录 | 职责 |
| --- | --- |
| `apps/gkBlog/src/pages` | 页面路由、文章 MDX 和静态数据入口 |
| `apps/gkBlog/src/data/content` | 图书、推荐和致谢的 JSON 数据 |
| `apps/gkBlog/src/data-layer` | 读取数据、验证字段和统计字数 |
| `apps/gkBlog/src/components` | 导航、评论、搜索、统计图和通用组件 |
| `apps/gkBlog/src/contents`、`contents-layouts` | 各页内容和文章布局 |
| `apps/gkBlog/src/styles` | 页面、字体、代码高亮和公式样式 |
| `apps/gkBlog/scripts` | 生成文章清单、RSS 和导入数据 |
| `apps/gkBlog/public` | 会直接发布的图标、图片和静态文件 |
| `apps/obsidian-publisher` | Obsidian 发布插件源码、测试和打包脚本 |
| `packages` | 共享配置及 remark、rehype 插件 |
| `worker` | 主站 Worker，处理图片代理和静态资源 |
| `apps/gkBlog/workers/analytics` | 独立的可选统计服务 |
| `tests` | 数据、代理及静态导出测试 |

参阅[发布流程](FlowChart.md)和[部署说明](README.md#部署到-cloudflare-workers)。
