---
type: Technical Design
title: DARPA 解析流程迁入 DATGS 的技术设计
description: AI4SS 的资料和知识素材已共用从 DARPA 迁入的解析服务，保留 DATGS 的权限、任务、版本与发布机制。前后端 PR 已快进合入 `develop`，当时开发服务尚未切到合入版，真实达梦升级和完整浏览器流程仍待验证。
tags:
- datgs
- ai4ss
- darpa
- parsing
- ocr
- technical-design
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md
  title: DARPA 解析流程迁入 DATGS 的技术设计（重写前全文）
---

# DARPA 解析流程迁入 DATGS 的技术设计

## 怎样判断解析已对齐

少坤要求把 DARPA 解析逻辑 1:1 迁入 DATGS。对齐时固定同一输入、有效配置和上游实际响应，逐项比较引擎、请求参数、Markdown、图片字节、分块位置与关系、警告和错误类别。这样可以排除两次模型生成的自然波动。空间权限、原件存储、任务和 Wiki 发布仍由 DATGS 管理。

“资料”和“知识素材”共用 `KnowledgeParsingService`。默认 PDF 和图片走 PaddleOCR-VL，Office 走 AnyDoc，普通文本走 Builtin，另可选 MarkItDown 和 OpenDataLoader。URL 抓取和手动文本固化后按实际类型解析，音频需启用 ASR。指定引擎失败时保留诊断供重试。

图片先改写为含 22 字符 handle 的 `resource://` 引用，再按整篇 Markdown 切父子块，默认父块 4096 字符、子块 1024 字符、重叠 200 字符。引用长度会影响字符位置，所以不在分块前换成长地址。正文引用的图片再做 OCR 和描述。检索及 Wiki 使用祖先有效、正文非空的叶子证据，引文按原文、版本、块和摘录核验。未知页码留空，前端定位到 Markdown 对应块。

## 长任务怎样恢复

Paddle 总期限为 102600 秒，原文任务原有硬上限仅 840 秒。专用 `ai4ss_parsing` 队列解除通用时限，由解析器控制期限，每 60 秒续租。素材原件、说明和各附件分别保存 `processing_id`、首次开始时间及配置。同一输入恢复沿用原身份和期限，替换输入或改变有效配置后重新领取。提交时核验领取令牌和来源快照，正文、分块、图片绑定一起写入，历史引用仍用到的图片继续保留。

对照 DARPA `2dee7cfd` 的 480 组分块配置、12 个真实格式输入和 21 类失败场景均一致。真实 OCR、VLM、ASR 验证通过，另用模拟 Paddle 服务验证真实 worker 运行 850.754 秒后成功落库。后端 PR #1127、前端 PR #1463 连同 Wiki 诊断和有限续跑修复合入，最终分别通过 227、331 个用例。PostgreSQL 实跑迁移，达梦只检查了离线 SQL，浏览器实测覆盖侧栏交互。

[对话《2026年11月24日本人要求更新最新代码、追查PaddleOCR遗漏，并规划DARPA解析逻辑1:1迁入DATGS》](conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72) · [DARPA解析配置与通用原文预览前端develop PR](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1463)

延伸阅读　[AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md)

[《DARPA 解析流程迁入 DATGS 的技术设计》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md)
