---
type: Maintenance Record
title: LifeKernel 四项整理回执（2026-11-06）
description: 记录旧说明与断链修复、交付工作树回收、主题目录归并和旧缓存清理，以及保留对象与恢复入口
tags: [lifekernel, maintenance, wiki, recovery]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:14+08:00"
sources:
  - id: owner-authorization
    resource: conversation://codex/01a1aa87-d0f2-7aa0-bb29-380cc3027a84
    author: human:tang-shaokun
  - id: execution
    resource: command://codex/lifekernel-maintenance/2026-11-06
    author: agent:jarvis
  - id: cleanup-authorization
    resource: conversation://codex/01a1b00d-4b4d-7332-8b2b-f472952d57c1
    author: human:tang-shaokun
  - id: initial-audit
    resource: /episodic/2026/11/05/maintenance/2026-11-05-state-audit.md
    author: agent:jarvis
---

# LifeKernel 四项整理回执

2026-11-06，本人明确要求完成[现状盘点](/episodic/2026/11/05/maintenance/2026-11-05-state-audit.md)提出的四项整理。执行主机为 `Shaokun.Tang-ThinkPad`，主题分支为 `user/tangshaokun/lifekernel-maintenance-20261106`，本地交付目标为 `main`。本页保存实际处理、保留理由与恢复入口；原盘点继续保留当时的采样边界。

## 旧说明与引用

- [数据放置策略](/semantic/methods/decisions/lifekernel-data-placement.md)改为实际的固定 `Jarvis.md` 直载方式，历史通过 CHANGELOG、Git 与 baseline 保存。
- [技能地图](/semantic/entities/projects/lifekernel/skills-map.md)突出当前用途入口，历史安装与待批准方案独立成页。执行中纠正了初步诊断的范围：Kimi 条目原本已注明历史日期与退役；本次保留历史，改善现行入口的可见性。
- 修复原盘点的 26 处断链：1 个蓝藻 Wiki 页面、18 张既有评测图片、5 个 DARPA Wiki 页面，以及 2 个旧 DARPA 站内路由。前 24 处已回到实际目标；评测原图仍由主工作区的既有实验目录持有。
- 扩展引用核验时另修复 10 处随章节更名失效的锚点，接回对应历史章节或现行入口；未恢复已退役的调度回退规则。
- 两个 DARPA 原站点地址在执行时不可达，改接已有[答复与引用快照](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c)，原文保留两份文档 ID 与访问边界。快照保存当时答复及引用，原始文档本轮未重新读取。
- [待办](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/TODOS.md)区分已实现的基础工作与真实余项：Hook 尚待真实 App 工具事件验收，人物和研究原件继续筛选，RustFS 独立设备备份仍待落实。

## 主题与参考归并

[LifeKernel 定位页](/semantic/entities/projects/lifekernel.md)增加按用途查阅的入口；专题落在 `wiki/projects/lifekernel/`，法育相关主题落在 `wiki/projects/fayu/`。共移动 13 页，并修正入链、自身相对路径和来源资源。周期复盘与提问判断保留当前规范路径，便于既有活动任务和指令继续使用。

| 原路径（`wiki/projects/` 下） | 现路径 |
| --- | --- |
| `lifekernel-evidence-storage.md` | [`lifekernel/evidence-storage.md`](/semantic/entities/projects/lifekernel/evidence-storage.md) |
| `lifekernel-evolution-effectiveness.md` | [`lifekernel/evolution-effectiveness.md`](/semantic/entities/projects/lifekernel/evolution-effectiveness.md) |
| `lifekernel-jarvis-assistant.md` | [`lifekernel/jarvis-assistant.md`](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md) |
| `lifekernel-skills-map.md` | [`lifekernel/skills-map.md`](/semantic/entities/projects/lifekernel/skills-map.md) |
| `lifekernel-template-upstream.md` | [`lifekernel/template-upstream.md`](/semantic/entities/projects/lifekernel/template-upstream.md) |
| `lifekernel-wiki-retrieval-runtime.md` | [`lifekernel/wiki-retrieval-runtime.md`](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) |
| `fayu-business-architecture.md` | [`fayu/business-architecture.md`](/semantic/entities/projects/fayu/business-architecture.md) |
| `fayu-codex-cli-startup.md` | [`fayu/codex-cli-startup.md`](/semantic/entities/projects/fayu/codex-cli-startup.md) |
| `fayu-okr-assessment.md` | [`fayu/okr-assessment.md`](/semantic/entities/projects/fayu/okr-assessment.md) |
| `fayu-paddle-ocr-api-key.md` | [`fayu/paddle-ocr-api-key.md`](/semantic/entities/projects/fayu/paddle-ocr-api-key.md) |
| `fayu-weekly-2026-10-19.md` | [`fayu/weekly-2026-10-19.md`](/archive/records/semantic/entities/projects/fayu/weekly-2026-10-19.md) |
| `fayu-weekly-2026-10-26.md` | [`fayu/weekly-2026-10-26.md`](/archive/records/semantic/entities/projects/fayu/weekly-2026-10-26.md) |
| `fayu-work-plans.md` | [`fayu/work-plans.md`](/archive/records/semantic/entities/projects/fayu/work-plans.md) |

技能地图的现行入口、历史盘点、方法归并候选分为三页；原候选继续保持待批准，活动技能 ID 和安装未改动。[Jarvis 记录](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)区分当前状态、历史验证和历史交付，保留原有事实与日期。

[跨会话工具调研](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)由 9055 行概览与完整参考混排，整理为 212 行概览和 8 页参考：环境历史、返回样本、App 工具、子智能体工具、App Server 方法、状态事件、协议类型与 CLI 增量。原章节全文与来源保留，旧锚点引用改接所属参考页；没有重新宣称旧实验适用于当前版本。

## 交付现场回收

回收前逐树确认：成果已被 `main` 包含，暂存与工作目录干净，未跟踪和忽略材料已分类，进程未占用。使用普通 `git worktree remove`，保留分支和提交。已回收 10 个旧工作树：

- `agents-interactive-visuals`：`0fedfdec`。
- `ai4ss-api-contract`：`1443adfa`。
- `ai4ss-canvas-animation-memory`：`af334ab3`。
- `ai4ss-client-architecture`：`52d8cac6`。
- `ai4ss-navigator-scroll-notes`：`e4da3ffb`。
- `ai4ss-pr1327-pr1328-notes`：`88608e91`。
- `datgs-react-review`：`67bf948d`。
- `lifekernel-codex-yard`：`aa52814b`。
- `nanwang-deployment-note`：`8d4a459d`。
- `pr935-version-compatibility`：`10d25aef`。

这些工作树原目录的分配占用合计 6,154,981,376 字节（约 6.15 GB）。其中 AI4SS 补丁、截图和 Codex Yard 验收材料约 7 MB 先移入本机恢复目录，其余依赖和 Wiki 派生索引可重建；这里统计的是被回收目录原先占用的总空间。

保留的 6 个旧现场：

| 现场 | 保留依据 |
| --- | --- |
| `cyanobacteria-luna-prep` | Python 进程占用 |
| `review-wiki-learning` | Node 进程占用，复盘现场仍可续用 |
| `agentworkbench-extract` | 相对于盘点时的 main，有 10 个独有提交 |
| `ai4ss-naming-source` | 有未跟踪草稿目录 |
| `agents-workbench/codex-parity` | 有未交付源码与文档修改 |
| `lifekernel/yard-ci-memory` | 有未提交项目记录 |

盘点期间其他任务新建和自行回收的工作树不计入上述 10 个。本轮维护工作树首次回收时，App 将其识别为原会话主工作区并拒绝归档，因此暂留。2026-11-06 本人明确要求清理 `lifekernel-maintenance-20261106`；新会话在主工作区核对全部提交已进入 `main`、暂存与工作目录干净、忽略文件仅为可重建的 Wiki 索引，并释放原会话遗留的空闲 `node_repl` 进程。App 归档接口返回该工作树未挂在当前会话下，随后从主工作区使用普通 `git worktree remove` 回收目录及 Git 登记，保留主题分支和提交。主工作区及其他任务的未提交修改继续保留。

## 大体积材料的筛选结果

对 `projects/agents-workbench/.local/workspaces/chat-mD5SDx/` 按现用消费者、独有价值、重建入口和进程占用筛选：

- 清理 15 个真实 `node_modules/` 目录。各自的 `package.json`、`package-lock.json` 与源码保留，可按原锁文件重装。
- 清理 20 个 `.local/renderer/` 构建目录。各自原构建脚本明确输出该位置，metafile 所列的非依赖输入均存在；源码、锁文件、metafile 与 vendor 资源保留，可重建。
- 用 `rmdir` 移除 929 个空 Chrome URL fetcher 临时目录；非空目录保留。
- 删除前检查源码目录的进程 cwd、exe、绝对 argv、文件描述符和内存映射，无占用后执行；未终止进程或重启共享服务。

目标目录的 `du -sB1` 分配占用由 19,192,696,832 字节降到 12,818,022,400 字节，减少 6,374,674,432 字节（约 6.37 GB）。这与上述工作树回收分别统计。缓存按源码重建，本轮不保留缓存的逐字节副本。

保留旧现场源码、日志、截图、浏览器 profile、实验原件，以及主区 `tmp/` 中近期 AI4SS、蓝藻、太湖文稿和未完成复盘材料。RustFS 仍为单机单盘；独立设备备份未落实前，继续保留尚未获得可靠恢复保障的原件。没有整包搬迁或删除旧工作台运行数据，也没有追加数据源或外部集成。

## 恢复入口与验证

恢复材料位于本机 [`maintenance-20261106`](</home/Shaokun.Tang/.local/share/lifekernel/backups/maintenance-20261106/README.md>)，目录权限为 700：

- `worktrees.json` 保存旧路径、分支、HEAD、占用与保留材料映射；用原分支或提交重建工作树，再把 `preserved` 材料移回原位置。
- `build-cache.json` 和 `cache-rebuild.md` 保存逐项清理回执与重装、构建命令。
- 补丁和验收原件保留在 `worktrees/`，未进入 Git。

已合并同期 main 的复盘、DATGS 退役与研究更新，并按移动后的实际路径修正新增引用。验收结果：

- `wiki-index ensure` 返回 `ok=true`、`fresh=true`；`wiki-index check` 通过。
- `wiki-retrieval validate`：547 篇文档，0 错误、0 警告；索引状态 fresh。
- 四组检索分别命中技能地图、Fayu 周报、协议类型参考与本回执，移动后的路径均可被查询。
- 在交付修订 `3b487731` 中，对非 vendor、非初始化模板的 Markdown 正文链接和 OKF 来源，检查 6305 个相对目标及 Markdown 锚点，0 个失效；代码示例、外部 URL、S3、远程绝对路径不计入。本机忽略的实验附件按其主工作区实际路径核对。
- `git diff --check` 通过；10 个旧工作树的登记和原目录已移除，35 个缓存目录已移除，保留材料均在恢复目录中。
- 清理后 RustFS `/health` 和当前工作台首页均返回 HTTP 200。没有重启服务，也没有改变应用源码；本轮验证针对文档、检索、引用和清理结果。
