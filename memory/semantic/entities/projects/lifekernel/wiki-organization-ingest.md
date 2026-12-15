---
type: Technical Design
title: LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程
description: 旧 LifeKernel Wiki 按材料摘要、复用知识、项目状态和经历分流，原件由 RustFS 按版本保存。迁移同时改造了复盘路径、历史指针与校验逻辑，保留了原始证据和未完成复盘的接续能力。
tags:
- lifekernel
- wiki
- ingest
- rustfs
- knowledge-management
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md
  title: LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程（重写前全文）
---

# LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程

少坤希望精读材料有出处、知识能跨项目复用，实验与日常经历也能按发生时的条件找回来。旧 Wiki 因此按阅读目的分流，现行记忆已由 Mneme 维护。

### 同一份材料可以支持几种记忆

`sources/` 保存论文、书籍和长文的主张、适用条件、局限与阅读判断，区分作者、少坤和我的看法。`topics/` 综合多份材料中的可复用知识，`projects/` 维护项目目标、交付和决定，`journal/` 保存经历、实验及复盘。以知识蒸馏为例，论文摘要只写一份，方法归入主题，蓝藻项目引用方法，试跑条件和失败分析留在实验条目。

接收材料时先按 DOI、ISBN、原始 URL 或标题查重。值得留存的原件暂放 `tmp/ingest/`，通过 `put --immutable` 写入 RustFS 的 `data/wiki/`，按返回的版本 URI 回读并逐字节比对。同内容重试复用原件，不同内容另取 key。未读完的摘要保留已读范围与接续位置。上传成功但正文整理失败时，保留暂存与回执，待正文、引用和导航校验完成再清理。

每周六复盘整理未完成材料、实验结论与项目流水，每月 1 日只归档有明确结项依据的项目。来源、主题和经历留在原处，原件及历史版本没有自动过期规则。

### 目录迁移为何要连同复盘程序一起改

`logs/` 改为 `journal/`，日报缩短为 `days/YYYY/MM/DD/`。旧程序按目录名识别正式 Wiki，直接改名会把日证据误写进正文目录。迁移同时调整路径生成、正式目录识别和旧 S3 指针解析。普通实验记录可引用 `data/wiki/` 的固定版本，封存报告仍须匹配原 run、日期和归档清单。

迁移涉及 105 个日目录，原 `research/` 的 255 篇正文和 4 份配套文件逐项分流。成果经 `2f396cdd` 集成到本地 main，330 项相关回归完成，旧待聊恢复、原件回读及首份论文重复接收均通过，4 个 Yard 复盘任务恢复启用。

回滚需先暂停相关写入，按最终清单反向移动含新增内容的文档，再在日锁内重读最新状态，只修改 `document` 路径。保留少坤的补充、通知回执、通用来源校验修复和原 S3 版本。

[对话《优化现有 Wiki 流程，并补充轻量外部输入 sources》](conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924)

延伸阅读　[2026年11月24日 Wiki 目录迁移与 ingest 验收](/episodic/2026/11/24/maintenance/wiki-layout-ingest.md) · [LLM Wiki 的链接路径与工具兼容](/semantic/concepts/knowledge-systems/wiki-link-paths.md) · [Hinton 等（2015）：Distilling the Knowledge in a Neural Network](/semantic/entities/sources/papers/hinton-2015-distilling.md) · [LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md)

[《LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程》的完整记录和引用](/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)
