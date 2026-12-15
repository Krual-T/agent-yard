---
type: Research Record
title: DARPA 本批 PR 顺序交付与 develop 一致性验证
description: 少坤确认的 DARPA 前端6条、后端5条 PR 已按依赖整理并推送。按指定顺序模拟普通合并后，两仓库的全部受跟踪文件与固定的 develop 验收版一致，当晚11条 PR 仍待合入中央 main。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-main-sequence.md
  title: DARPA 本批 PR 顺序交付与 develop 一致性验证（重写前全文）
- resource: "conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证"
- resource: "git://darpa_fullstack/f232547966616507091df65304d94601e2e0067a"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证"
- resource: "git://darpa_backend/e4e89838a9400152e13078fe548c8aa7b40675ed"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/22"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #22"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #17"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #18"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #19"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #20"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #21"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/44"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #44"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/45"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #45"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #41"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #42"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43"
  title: "DARPA 本批 PR 顺序交付与 develop 一致性验证 · #43"
---

# DARPA 本批 PR 顺序交付与 develop 一致性验证

开发机整合完成后，少坤确认把这批已有功能整理成前端6条、后端5条 PR，其他并行工作另算。我把验收版本固定在前端 `f2325479`、后端 `e4e89838`，避免后续 `develop` 上的新工作改变这批交付的比较对象。

### 合并次序与配套关系

两边都以 `main` 为目标，按下列顺序做普通合并，保留合并提交（`no-fast-forward`）。

| 顺序 | 前端 | 后端 |
|---|---|---|
| 1 | #22 原轮次停止与继续 | #44 工具失败反馈与继续执行 |
| 2 | #17 蓝队入口顺序与问答禁用 | #45 原轮次与同次停止的子任务恢复 |
| 3 | #18 原件阅读、双语摘要与文档归属 | #41 原件预览、双语摘要与文档计数 |
| 4 | #19 对标与子助手界面 | #42 图表输出与 PDF/DOCX 导出 |
| 5 | #20 图表题注、行内链接与引用 | #43 工具协议、引用处理及其余成果 |
| 6 | #21 工具对象及其余成果 | — |

前端 #22 接替已关闭的 #16，后端 #44、#45 分别接替 #39、#40。跨仓库配套关系是 #22 与 #45、#18 与 #41、#20 与 #42、#21 与 #43。部署时应先让后端接口可用，再发布完整前端组合。中间各步只验证了合并关系。

### 怎样确认没有漏掉开发机上的成果

各来源分支保留原提交，后续分支通过普通合并纳入前置成果和冲突处理。最后一条还带入固定验收版的完整历史，补齐引用检查、Langfuse 评测、draw.io 预览等原先缺少独立 PR 的工作。

从前端 `main@5b1b2e67`、后端 `main@0a01dadf` 逐项模拟，11 步均无冲突，最终 `855ea376`、`e7eb8ac6` 与各自验收版的全部受跟踪文件差异为空。前端通过类型检查和 44 项相关检查，后端组合提交通过 48 项治理检查、903 项业务回归。整合历史已合回开发机，文件未变，无需重启。

18:38 核对时，11 条 PR 均通过平台合并条件检查，仍待合并。若来源提交、中央主线、顺序或合并方式变化，需要重新模拟。

延伸阅读　[DARPA PR 补齐 develop 与分支规范化](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-develop-integration.md) · [DARPA 前后端 PR 冲突、依赖与提交流程核查](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md)

[《DARPA 本批 PR 顺序交付与 develop 一致性验证》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-main-sequence.md)
