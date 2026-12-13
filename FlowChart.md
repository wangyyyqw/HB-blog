# 写作与发布流程

```mermaid
flowchart TD
    A[Obsidian 笔记或表单] --> B[保存到本地笔记库]
    B --> C[读取远端版本并预览]
    C --> D{确认发布}
    D -->|返回编辑| A
    D -->|确认| E[提交内容与关联图片]
    E -->|远端版本已变更| C
    E -->|成功| F[GitHub 生产分支]
    G[手动编辑 MDX 或 JSON 并推送] --> F
    F --> H[Cloudflare Workers Builds]
    H --> I[构建 remark 和 rehype 插件]
    I --> J[生成文章清单和 RSS]
    J --> K[静态导出页面并生成站点地图]
    K --> L[部署 Worker 和静态资源]
```

插件不会在新建笔记时推送。提交成功后，部署结果取决于仓库是否已连接 Cloudflare。若插件无法读取检查结果，请先查看对应提交和构建记录，避免重复提交。

本地验证命令见 [README](README.md#验证)。
