---
type: Maintenance Record
title: LifeKernel 四项整理回执（2026-11-06）
description: 少坤要求完成 LifeKernel 盘点提出的四项整理。我修复了旧 Wiki 的引用和说明，归并专题，回收已交付的工作树与可重建缓存，保留了独有材料和恢复办法。
tags:
- lifekernel
- maintenance
- wiki
- recovery
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/06/maintenance/2026-11-06-maintenance-closeout.md
  title: LifeKernel 四项整理回执（2026-11-06）（重写前全文）
- resource: "/semantic/entities/projects/lifekernel/skills-map.md"
  title: "LifeKernel 方法论与技能使用地图"
- resource: "/semantic/entities/projects/lifekernel.md"
  title: "LifeKernel"
- resource: "/semantic/entities/projects/lifekernel/evidence-storage.md"
  title: "LifeKernel 对象存储与知识归档"
- resource: "/semantic/entities/projects/lifekernel/evolution-effectiveness.md"
  title: "LifeKernel 演进 Skill 效果评估与退役"
- resource: "/semantic/entities/projects/lifekernel/template-upstream.md"
  title: "LifeKernel 能力源与 LifeKit 公共发布"
- resource: "/semantic/entities/projects/fayu/business-architecture.md"
  title: "Fayu 业务与系统架构整理"
- resource: "/semantic/entities/projects/fayu/codex-cli-startup.md"
  title: "Fayu 开发机 Codex CLI 慢启动诊断"
- resource: "/semantic/entities/projects/fayu/okr-assessment.md"
  title: "法雨团队采用 OKR 的成本收益判断"
- resource: "/semantic/entities/projects/fayu/paddle-ocr-api-key.md"
  title: "Fayu PaddleOCR 公网鉴权与 API Key 管理"
- resource: "/episodic/2026/10/19/fayu-weekly.md"
  title: "Fayu 周报正文：2026-10-19 当周"
- resource: "/episodic/2026/10/26/fayu-weekly.md"
  title: "Fayu 周报：2026-10-26 当周"
- resource: "/episodic/2026/10/19/fayu-plans.md"
  title: "Fayu 工作计划"
- resource: "/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "Codex 跨对话与子智能体工具全景及调用契约"
- resource: "conversation://codex/01a1aa87-d0f2-7aa0-bb29-380cc3027a84"
  title: "LifeKernel 四项整理回执（2026-11-06） · owner-authorization"
- resource: "conversation://codex/01a1b00d-4b4d-7332-8b2b-f472952d57c1"
  title: "LifeKernel 四项整理回执（2026-11-06） · cleanup-authorization"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c"
  title: "答复与引用快照"
- resource: "https://git-scm.com/docs/git-worktree"
  title: "LifeKernel 四项整理回执（2026-11-06） · git-worktree"
- resource: "https://sre.google/workbook/eliminating-toil/"
  title: "LifeKernel 四项整理回执（2026-11-06） · eliminating-toil"
- resource: "https://diataxis.fr/compass/"
  title: "LifeKernel 四项整理回执（2026-11-06） · documentation-compass"
- resource: "https://learn.chatgpt.com/docs/automations?surface=app"
  title: "LifeKernel 四项整理回执（2026-11-06） · scheduled-tasks"
---

# LifeKernel 四项整理回执（2026-11-06）

这次整理在 `Shaokun.Tang-ThinkPad` 上完成，成果交付到本地 `main`。当时 LifeKernel 还使用旧 Wiki，现行记忆已由 Mneme 维护。

### 让入口与实际用法一致

我把数据放置说明改成固定直载 `Jarvis.md`，历史由 CHANGELOG、Git 和 baseline 保存。技能地图拆出现用入口、历史安装和待批准方案，保留 Kimi 已退役的说明，未改动技能安装。LifeKernel 和法育共 13 页归入各自项目子目录，周期复盘与提问判断沿用原路径，避免影响活动任务。跨会话工具调研从 9,055 行混排材料整理成 212 行概览和 8 页完整参考。

原有 26 处断链中，24 处接回实际页面或图片。两个 DARPA 原站地址当时不可达，改接已有答复与引用快照，保留文档 ID。另修复 10 处章节锚点。交付修订 `3b487731` 检查了 6,305 个相对目标及锚点，全部有效。检索验证覆盖 547 篇文档，零错误、零警告。

### 哪些东西可以清理

我逐树核对提交已进入 `main`、本地修改、独有文件和进程占用，回收 10 个旧工作树，保留分支和提交。原目录合计占用约 6.15 GB，其中约 7 MB 补丁、截图和验收材料先移入恢复目录。另有 6 个现场因进程占用、独有提交、草稿或未交付修改保留。维护工作树最初被 App 识别为原会话主工作区，少坤另行要求清理后，我在新会话释放空闲进程并从主区完成回收。

旧工作台另清理 15 个依赖目录、20 个构建目录和 929 个空临时目录，分配占用从 19.19 GB 降至 12.82 GB，实减约 6.37 GB。RustFS 当时仍为单机单盘，独立设备备份尚未落实，实验原件、源码、日志和浏览器资料继续保留。

本机恢复入口为 `~/.local/share/lifekernel/backups/maintenance-20261106/README.md`，目录权限 700。`worktrees.json` 对应分支、提交和保留材料，`cache-rebuild.md` 说明如何按锁文件重装和构建。清理后 RustFS 与工作台均返回 HTTP 200。

延伸阅读　[LifeKernel Jarvis 个人助手演进](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md) · [LifeKernel 现状盘点与整理顺序（2026-11-05）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/episodic/2026/11/05/maintenance/2026-11-05-state-audit.md) · [LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)

[《LifeKernel 四项整理回执（2026-11-06）》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/06/maintenance/2026-11-06-maintenance-closeout.md)

据11月5日盘点，少坤此前已暂停补旧日报，旧流程依赖完整下级报告导致 W40 起阻塞，本机四项自动任务虽标为 ACTIVE，实际运行却已停滞，后续应分别核对材料准备、本人收尾、报告发布和宿主调度。 [LifeKernel 现状盘点与整理顺序（2026-11-05）（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/episodic/2026/11/05/maintenance/2026-11-05-state-audit.md)
