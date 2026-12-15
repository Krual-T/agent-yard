---
type: Note
title: AI4SS 文件清理与预览问题
description: AI4SS 成果页签打开后出现 Not Found，关键原因是运行中的后端缺少通用预览路由。文件交付补齐预览与转换，前端清除了演示数据，并将下载、收起和关闭整理成轻量工具栏。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md
  title: AI4SS 文件清理与预览问题（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS 文件清理与预览问题 · original-record-1"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1320"
  title: "AI4SS 文件清理与预览问题 · PR1320"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933"
  title: "AI4SS 文件清理与预览问题 · PR933"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1330"
  title: "AI4SS 文件清理与预览问题 · PR1330"
---

# AI4SS 文件清理与预览问题

### 文件从哪里来

少坤验收完预览后要求撤下临时文档。PR1320移除了空间和项目各3份示例，以及首页日历热点、趋势图、综述、待办、推荐选题、领域动态6张硬编码卡片。真实业务文件保留，空目录、尚未选择对话和读取失败各有对应提示，研究线索显示“暂未开放”。合入前99项选测、类型检查和客户构建通过。

### 页签已打开，正文却找不到

“蓝藻水华遥感语义分割选题规划.md”打开后，`WorkspaceFileReader` 请求 `/preview`，当时5006返回404，已有的 `/download` 对匿名请求返回401。遇到这类现象，先查运行实例的 OpenAPI 和正文请求。PR933合入 `develop@16070afa` 后，5006更新，少坤原会话中的 `image.png` 用同一文件ID和版本重试得到200，解码为1116×570。原Markdown会话还缺一次实际点击验证。

PR933保留通用预览和 `presentation-preview`，兼容旧聊天默认读取、写作分页及原件和格式别名。Markdown明确返回 `text/markdown`。普通Word、PDF导出继续处理CSS、外链样式和 `srcset`，本地图片单独校验路径与授权。`md-bundle` 上传图片并返回改写URL的 `.md`，原稿保持不变。测试机在真实 `bwrap` 隔离中通过中文、PNG、SVG、表格、脚注和Office预览验证，真实OSS尚未验收。服务端转换依赖用户命名空间，macOS本地后端仍有 `/proc/self/fd/N` 传输兼容问题。

### 阅读时少占一行

少坤选了轻量文字式工具栏。PR1330把完整路径放在标题和左侧页签的悬停提示里，下载旁用双折线收起，保留页签，关闭则回目录。菜单按Markdown、引用开关、Word、PDF排列，底部另列含图片的Markdown。`include_footnotes` 只影响Word和PDF。外框8px、内部4px圆角，强调色 `#e7505d`。Esc只关闭菜单并恢复下载按钮焦点。76项回归通过，已合入并部署5000。

延伸阅读　[AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)

[《AI4SS 文件清理与预览问题》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md)
