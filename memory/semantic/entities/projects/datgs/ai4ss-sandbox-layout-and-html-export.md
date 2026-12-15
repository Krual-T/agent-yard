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
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md
  title: AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计（重写前全文）
- resource: "git://datgs-backend/87833f0697e7e0bfa4c5ea8b9d461a3fc2f93095"
  title: "2026-11-19源码核对；Workspace预览读取sandbox宿主文件，AI4SS图表Prompt允许中文绝对路径"
- resource: "git://datgs-frontend/a0a634c3f4612278fa8f1a44f9b23d724e0798c4"
  title: "2026-11-19源码核对；对话与项目文件共用WorkspaceMarkdown，图片按file_id鉴权读取为blob"
- resource: "git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23"
  title: "2026-11-19对照；DARPA同样通过WorkspaceMarkdown将任务文件路径转为鉴权预览请求"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/959"
  title: "2026-11-01经本人授权普通合并至develop@eb309254；F1来源22e66960，目标16070afa，功能a86478d7"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1325"
  title: "2026-11-01经本人授权普通合并至develop@c664d94d；来源9c6f45d1，目标34345545，141项回归、类型检查及正式构建通过"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933"
  title: "F1文件服务已于2026-11-01合入develop@16070afa；本次继续沿workspace-file-delivery来源分支交付后续增量"
- resource: "conversation://codex/01a194e5-9fcf-7b91-9555-41be045fa748"
  title: "2026-11-01要求按应用初始化sandbox、AI4SS中文目录、DARPA式HTML图表和导出兼容；补充指定项目资料下工作区、交付区、上传文件"
- resource: "git://datgs-backend/6d8479b5f77656fa49c4dd125ffb5e2b7b9dd62e"
  title: "develop源码基线；与联调分支f6326c45文件内容一致"
- resource: "git://datgs-backend/18a66fe8d7e2de04b43eb45cc9b40c0ce9cdcdb1"
  title: "设计时在途workspace-file-delivery的F1实现，含preview、md-bundle与隔离资源导出；后续已由PR933合入develop"
- resource: "git://datgs-frontend/40a54d23d26843982a2974587086acd2842594a3"
  title: "前端develop，项目与对话复用HTML阅读器，空间资料使用另一条阅读链"
- resource: "git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6"
  title: "中文挂载、HTML图表规范、题注检查与HTML块归一化的参考实现"
- resource: "https://pandoc.org/MANUAL.html#extension-raw_html"
  title: "官方说明"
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

[《AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md)
