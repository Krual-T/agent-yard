---
type: Design Draft
title: AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计
description: AI4SS 按研究项目共享中文 Sandbox，历史英文路径和文件 ID 继续有效。对话与项目预览可直接鉴权读取本地图片，Word、PDF 和 Markdown 导出则按交付格式分别处理图表与资源。
tags:
- work
- datgs
- ai4ss
- sandbox
- export
- technical-design
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md
  title: AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计（重写前全文）
---

# AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计

### 中文目录怎样兼容旧文件

少坤指定 AI4SS 使用 `/项目资料/工作区`、`/项目资料/交付区` 和 `/项目资料/上传文件`。同一项目的任务共用 Sandbox。应用负责布局和初始化，工作区按需补齐报告、草稿、数据、图片、脚本五个目录，正式成果放入交付区。打开项目查询任务列表时即使列表为空也会初始化，文件访问和运行恢复时同样会补齐目录。

中文路径、旧 `/assistant/*` 路径和 Bash 使用的 `../outputs` 等别名挂载同一份宿主文件。文件 ID 仍由区域身份和相对路径计算，历史文件与链接无需迁移。AI4SS 的容器布局标识为 `v2-ai4ss-cn`，旧容器空闲后重建。Chat、Write、Review 沿用原布局。

### 预览图片何时需要发布

在后端 `87833f06`、前端 `a0a634c3` 的实现中，对话和项目文件共用 `WorkspaceMarkdown`。`WorkspaceImage` 将文件工具确认的中文路径解析成唯一 `file_id`，通过带鉴权的 `/preview` 读取图片 Blob。后端核对会话归属后直接打开 Sandbox 文件。页面内展示无需上传 OSS，需要资源 URL 时可选 `publish_artifact`。

### 为什么导出要单独转换图表

AI4SS 沿用 DARPA 的 HTML 图表结构，图题放在 `figcaption`，表题用 `table` 的首个子元素 `caption`，图表分别编号。`write/edit` 保存 Markdown 后返回 `caption_check`，格式问题可继续修订。

实测 Pandoc 3.8.2 的 Markdown reader 会把 HTML 图表读成原始块，转 LaTeX 时丢失结构。Word 和 PDF 导出先用 HTML reader 归一化图表，只在转换副本中清空显式图题对应的图片 alt，避免重复题注。缺图或资源不可访问时导出失败。Markdown 原件保留 HTML，`md-bundle` 上传配图并改写 URL，返回 `.md`，整包 ZIP 则使用包内相对地址。

后端 PR #959、前端 PR #1325 已合入并部署到 5000/5006。隔离验收覆盖真实 Word/PDF、跨任务图片和跨项目拒绝，前端 141 项相关测试通过。两类研究助手各用一条真实模型任务验证生成格式，生产 OSS 和目标实例原会话的浏览器验收尚未执行。

[仓库记录《2026-11-19源码核对；对话与项目文件共用WorkspaceMarkdown，图片按file_id鉴权读取为blob》](git://datgs-frontend/a0a634c3f4612278fa8f1a44f9b23d724e0798c4) · [仓库记录《2026-11-19源码核对；Workspace预览读取sandbox宿主文件，AI4SS图表Prompt允许中文绝对路径》](git://datgs-backend/87833f0697e7e0bfa4c5ea8b9d461a3fc2f93095)

延伸阅读　[AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md)

[《AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md)
