---
type: Note
title: DARPA 引用自动补全与审阅
description: DARPA 在 write/edit 保存 Markdown 时自动检查并补全引用，引用出错仍保留正文，原作者能收到行列和原文片段。正式审阅还要对照原始证据检查数字、条件及漏引。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/citation-sources.md
  title: DARPA 引用自动补全与审阅（重写前全文）
- resource: "git://darpa_fullstack/ffa36c22/frontend/components/agent-chat/tool-presenter.ts"
  title: "DARPA 引用自动补全与审阅"
- resource: "conversation://codex/01a15d2c-2c43-7803-801c-baefa0cd19ec"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://darpa_fullstack/e344c84c/frontend/components/agent-chat/workspace-markdown.tsx"
  title: "DARPA 引用自动补全与审阅"
- resource: "conversation://codex/01a15ca3-0ea6-7c61-bce2-da91d0b09013"
  title: "DARPA 引用自动补全与审阅"
- resource: "conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://darpa_backend/132701f8/app/modules/agent/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://darpa_backend/2435dafa/app/modules/agent/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://darpa_fullstack/ef6647fe/frontend/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://darpa_fullstack/5419b281/frontend/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://datgs-backend/38ebda93/server/agent_runtime/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://datgs-backend/38ebda93/server/write/"
  title: "DARPA 引用自动补全与审阅"
- resource: "git://datgs-backend/49702cc8/server/agent_runtime/prompts/write/zh/sub_agent/research_specialist.md"
  title: "DARPA 引用自动补全与审阅"
---

# DARPA 引用自动补全与审阅

## 让作者在写入时就能修正引用

少坤希望用户知道事实出自哪里，也希望审阅者打开文件就能看见来源。DARPA 因此沿用 sandbox 的 `artifacts/search_records.sqlite3` 和来源补全。网页按规范化 URL、知识文档按 `document_id` 去重，主子助手共享编号。模型在事实旁或表格相关单元格写 `<citation index="17" desc="引用内容的简要说明" />`，系统补齐标题、链接和来源身份。`index` 必须是已登记的正整数，`desc` 随引用位置说明所用内容。`<cite>` 会触发格式错误。

聊天、子助手结果和 Markdown 预览把编号显示为可点击的上角标。DOCX/PDF 按引用出现次序生成脚注，同一来源再次出现会获得新脚注号。标题或说明中的竖线统一编码为 `&#124;`，避免 `About DARPA | DARPA` 这样的标题把五列表格拆成六列。

## 保存和检查分开判断

`write/edit` 对 `.md/.markdown` 的完整待写正文检查一次。通过就保存补全结果，格式或编号错误则保存本次修改的原文。顶层 `success` 表示文件保存结果，最终 UTF-8 文本超过 1 MiB 时不写入。没有额外草稿。文件工具行只显示操作与保存结果。

原作者收到错误总数、前 3 项定位、从 1 起算的行列及附近原文，通常包括前后各两行。账本缺失或读取失败时标为检查未完成，保留重试信息。补全会改变标签，精确替换前应重读文件。bash 写入、历史材料和较大文件仍用 `verify_citations`，上限 10 MiB。每份文件由一名助手负责，送审时暂停修改。

## 审阅要看到原文

对标主助手已能委派 reviewer，送审时一并提供正文、摘录、原始数据和定位。审阅者没有原文检索工具，材料不足由主助手或研究者补齐。`desc` 出自模型，复算要回到原始数据。

开发机合入版的真实模型测试中，混合表格 11 处引用一次补全，受控错误定位到第 5 行第 32 列，作者按要求一次 edit 修复。审阅者识别出目标写成成果和条件扩大，也误报了未提及面积效率。最终聊天表格在模型原始回复中就已漏引，文件检查通过后仍需单独检查答复。

延伸阅读　[DARPA 对标镜鉴应用与查询契约](/semantic/entities/projects/darpa/agent/benchmarking.md)

[《DARPA 引用自动补全与审阅》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/citation-sources.md)
