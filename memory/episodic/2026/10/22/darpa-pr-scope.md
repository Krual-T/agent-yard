---
type: Diagnostic Report
title: DARPA 并发 PR 范围整理与回退后重提
description: DARPA 多个任务从 develop 继承了彼此尚未发布的改动，随后整批进入 main。回退保留了检查点修复，下载功能已独立补回，其余主题需要从最新 main 核对并恢复完整功能。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-22-pr-scope-recovery.md
  title: DARPA 并发 PR 范围整理与回退后重提（重写前全文）
- resource: "conversation://codex/01a16207-8f99-7d11-a0e6-bc9189023a43"
  title: "🛠️ DARPA｜darpa_fullstack｜修复与验证｜资料与文件：批量加载、内容复用与断网重试"
- resource: "conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e"
  title: "🛠️ Agent｜DARPA｜交互设计｜工作区下载：格式与引用选项"
- resource: "conversation://codex/01a163f6-0b5b-7cc1-a845-b59cac5c7dbb"
  title: "DARPA 并发 PR 范围整理与回退后重提 · owner-request"
- resource: "conversation://codex/01a162b3-6ca8-7990-93e7-782eec5044b8"
  title: "🛠️ Agent｜DARPA｜实现｜上下文整理：保留用户原文与连续摘要"
- resource: "conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b"
  title: "🛠️ 平行对话｜DARPA｜产品与交付｜局长数字人格：需求、开发与验收"
- resource: "conversation://codex/01a16375-6c58-7563-ac44-f7b5e501c994"
  title: "🤔 开发协作｜LifeKernel｜方案分析｜Worktree 与 Docker：减少重复配置并保留独立 PR"
- resource: "https://git-scm.com/docs/howto/revert-a-faulty-merge"
  title: "DARPA 并发 PR 范围整理与回退后重提 · git-revert-merge"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49"
  title: "DARPA 并发 PR 范围整理与回退后重提 · #49"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/51"
  title: "DARPA 并发 PR 范围整理与回退后重提 · #51"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/28"
  title: "DARPA 并发 PR 范围整理与回退后重提 · #28"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/29"
  title: "DARPA 并发 PR 范围整理与回退后重提 · #29"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48"
  title: "DARPA 并发 PR 范围整理与回退后重提 · #48"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50"
  title: "后端 #50"
---

# DARPA 并发 PR 范围整理与回退后重提

## 为什么同一次合并只需撤销一次

DARPA 开发机的 fullstack 与嵌套的 `darpa_backend` 是两个独立仓库。并行任务从 develop 分支出来，或把 develop 合回任务分支，逐渐带入其他主题。性能优化任务又把“任务开发分支”理解为主工作区的 develop，将累计改动整体发布。改成 `user/tangshaokun/*` 分支名并不会改变提交祖先。

我核对了性能优化任务完成的两次撤销。后端 #51 撤销 #49 的 `9a47873b`，前端 #29 撤销 #28 的 `3bd03864`。撤销后的 `fe54f7e7`、`0b32ecdb` 与后端 #47、前端 #27 合入后的文件分别完全一致，检查点、预算和失败续接修复都保留了。平台上后端 #48 与 #49 登记的是同一个合并提交，撤销一次已覆盖两者。

下载任务随后直接推入 main，后端到 `63ffe396`，前端到 `092546cb`，没有另建 PR。后端 21 个文件的差异未带回性能、摘要或原下载提交夹带的四个测试基础设施文件。下载任务报告 10 项真实 DOCX/PDF 导出检查通过。

## 回退后怎样判断重提是否完整

Git 撤销合并会反向修改文件，原合并关系仍在。摘要 #50 的来源 `5803136f` 已继承下载、性能和测试清理。相对撤销提交 `37760cd5` 的三点差异只剩 15 个文件，模拟合并出现 7 个冲突。基础摘要提交 `3c6d62db` 已在祖先历史中，解决冲突后仍要逐项核对 `token_usage.py`、模型工厂、运行限制和事件可见性。核查时 #50 仍待审且有冲突。

各主题适合从最新远端 main 建独立工作树，develop 用于组合验收。性能改动可从后端 `bdb3868e`、前端 `72db7cf3` 提取，`d4fb0e85` 的三个 Skill 测试文件单独处理。人物整合 `6dfa9518` 混有共享摘要实现，连续对话验收仍失败，需等共享摘要进入主线后复验。每次重提都要看三点差异、实际合并后的文件和业务行为。此次核查没有确认开发服务、test 或数据库的运行版本。

[对话《🛠️ DARPA｜darpa_fullstack｜修复与验证｜资料与文件：批量加载、内容复用与断网重试》](conversation://codex/01a16207-8f99-7d11-a0e6-bc9189023a43) · [对话《🛠️ Agent｜DARPA｜交互设计｜工作区下载：格式与引用选项》](conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e)

延伸阅读　[DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA 开发流程改造方案：依赖复用与独立 PR](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)

[《DARPA 并发 PR 范围整理与回退后重提》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-22-pr-scope-recovery.md)
