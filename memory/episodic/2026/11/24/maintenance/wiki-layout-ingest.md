---
type: Maintenance Record
title: 2026年11月24日 Wiki 目录迁移与 ingest 验收
description: 11月24日，LifeKernel旧Wiki完成目录迁移和论文原件接收验证，待聊状态、历史引用与调度配置得以保留。此次迁移还修复了回滚时可能选错复盘材料的问题，现行记忆由Mneme维护。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/maintenance/wiki-layout-ingest.md
  title: 2026年11月24日 Wiki 目录迁移与 ingest 验收（重写前全文）
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/wiki-layout-20261124.json"
  title: "2026年11月24日 Wiki 目录迁移与 ingest 验收 · file-map"
- resource: "conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924"
  title: "2026年11月24日 Wiki 目录迁移与 ingest 验收 · owner-approval"
---

# 2026年11月24日 Wiki 目录迁移与 ingest 验收

少坤批准把当时的Wiki按资料用途重排。ThinkPad上的LifeKernel将旧`logs`的382个跟踪文件移入`journal`，105个日目录在年月下只保留两位日号。旧`research`的255篇正文和4份配套文件分到`topics` 61份、`projects` 86份、`journal` 112份。实验脚本、PlantUML和交互HTML随对应内容保留，另有三份未跟踪的日报展示页按原字节迁移。

切换前暂停了Yard的4个复盘任务。切换后，11月23日的待聊稿从新目录正常打开，状态仍为`awaiting_user`，4个任务按原触发规则恢复，Codex App原先暂停的配置未动。330项回归通过，没有新增悬空引用，历史S3和Git地址保持原样。回滚演练发现旧程序可能选错材料包，修复后在日锁内只改文档指针，保留最新个人补充、阶段和通知回执，12种状态与路径组合均通过。

首份接收的是Hinton等人的蒸馏论文。106,630字节的PDF存入RustFS，按指定版本完整读回一致。同内容重试沿用原版本，同名不同内容被拒绝。正文和导航提交、原件再次核对后才清理临时副本。

当时约定周六整理新资料、主题和项目过程，每月1日依据结项事实归档项目专属内容，来源、主题与日记留在原处。这套安排属于旧Wiki时期，现行记忆由Mneme维护。

延伸阅读　[LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md) · [Hinton 等（2015）：Distilling the Knowledge in a Neural Network](/semantic/entities/sources/papers/hinton-2015-distilling.md)

[《2026年11月24日 Wiki 目录迁移与 ingest 验收》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/maintenance/wiki-layout-ingest.md)
