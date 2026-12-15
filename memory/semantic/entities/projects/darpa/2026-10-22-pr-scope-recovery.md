---
type: Diagnostic Report
title: DARPA 并发 PR 范围整理与回退后重提
description: 后端49与前端28的整批合并已撤销，47与27保留，下载已独立补回；性能、摘要、测试清理与人物按主题处理
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-22T22:25:48+08:00
sources:
  - id: owner-request
    resource: conversation://codex/01a163f6-0b5b-7cc1-a845-b59cac5c7dbb
    author: human:tang-shaokun
  - id: repository-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-22-pr-scope-audit
    author: agent:jarvis
  - id: performance-thread
    resource: conversation://codex/01a16207-8f99-7d11-a0e6-bc9189023a43
    title: 🛠️ DARPA｜darpa_fullstack｜修复与验证｜资料与文件：批量加载、内容复用与断网重试
  - id: download-thread
    resource: conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e
    title: 🛠️ Agent｜DARPA｜交互设计｜工作区下载：格式与引用选项
  - id: context-thread
    resource: conversation://codex/01a162b3-6ca8-7990-93e7-782eec5044b8
    title: 🛠️ Agent｜DARPA｜实现｜上下文整理：保留用户原文与连续摘要
  - id: persona-thread
    resource: conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b
    title: 🛠️ 平行对话｜DARPA｜产品与交付｜局长数字人格：需求、开发与验收
  - id: workflow-thread
    resource: conversation://codex/01a16375-6c58-7563-ac44-f7b5e501c994
    title: 🤔 开发协作｜LifeKernel｜方案分析｜Worktree 与 Docker：减少重复配置并保留独立 PR
  - id: git-revert-merge
    resource: https://git-scm.com/docs/howto/revert-a-faulty-merge
    author: organization:git
---

# DARPA 并发 PR 范围整理与回退后重提

首轮核查时段为北京时间 2026-10-22 22:15—22:25，另补充 22:40 的发布状态。读取了相关对话、云效 PR、Fayu 开发机 Git 引用与工作树，并对摘要来源做了合并模拟。任务仍在并行推进，下面的提交号是固定证据，后续操作需要重新读取实际 main 与来源版本。本记录中的建议尚未代替各任务执行。

开发机为 `fayu-dev-tsk`，fullstack 主仓库是 `/home/tsk/projects/darpa_fullstack`，独立后端仓库是其下的 `darpa_backend`，主工作区均使用 `develop`。最终 PR 目标为远端 `main`。本次核查没有修改业务源码、合并或关闭 PR、部署或重启服务。

## 回退边界与已完成状态

保留后端 #47、前端 #27 的检查点、预算与失败后继续执行修复。撤销范围从它们之后的两次 develop 整批合并开始。

| 仓库 | 需要撤销的整批合并 | 保留的文件基线 | 已完成的撤销 PR | 撤销完成时的远端 main |
| --- | --- | --- | --- | --- |
| 后端 | [#49](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49)，`9a47873b` | #47 后的 `882c9763` | [#51](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/51)，22:20:11 已合并 | `fe54f7e72f8afe55ce60ec44bb88e5ee8b6f9489` |
| fullstack | [#28](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/28)，`3bd03864` | #27 后的 `a6af13d0` | [#29](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/29)，22:19:18 已合并 | `0b32ecdb76d7d20864eb6c5d14a54fb6c306de0e` |

分别做完整受跟踪文件比较，后端 `fe54f7e7` 与 `882c9763`、fullstack `0b32ecdb` 与 `a6af13d0` 均无差异。两次撤销由性能优化对话执行，本对话只进行了核实。

后端 [#48](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48) 和 #49 的平台状态均为 MERGED，登记的 `mergedRevision` 同为 `9a47873b`。这个提交实际父提交为 `882c9763` 与 `d4fb0e85`，#49 的实际来源为 `develop`。因此撤销一次该合并已经覆盖对应变更，无需再按 #48 撤销一次。

## 22:40 补充：下载功能已独立进入 main

后续读取远端引用，fullstack main 为 `092546cbab464f10866ed8eed4573c47ee8883fd`，后端 main 为 `63ffe396393b0585579815b0fa1a7ff85ca097f7`。下载对话确认已将任务来源直接推入 main，当前没有为这次独立发布新建 PR。

后端 `fe54f7e7..63ffe396` 的差异为 21 个文件，涉及下载、图片导出、图表题注与三线表、字体说明以及分支命名规则，未包含摘要或性能主题的恢复。原下载提交中的四个测试基础设施文件也未带入这次差异。该主题已经单独补回，应保留这个后续发布；不能把“从 #49 开始撤销”理解为继续撤销其后的所有提交。

下载对话报告 10 项真实 DOCX/PDF 导出检查通过，本次核查未重复执行。摘要 #50 在 22:40 查询时仍为 UNDER_REVIEW、HAS_CONFLICT，远端来源仍为 `5803136f`；原对话正在处理冲突、恢复完整摘要功能并检查最终范围，尚未推送其处理结果。

## 改动为什么混在一起

存在两条已经核实的原因：任务从 develop 创建或将 develop 合回自身，继承了其他尚未发布的主题；性能优化对话随后把“任务开发分支”理解为主工作区的 develop，将累计成果整体合入 main。

具体例子包括：后端下载原提交 `07b71c5c` 的父提交是摘要验收提交 `8cfa3f2f`；性能任务分支 `c3ad4809`、`21ce9dba` 都包含合入 develop 的历史；摘要来源 `5803136f` 又先后整合下载、性能与测试清理。分支改成 `user/tangshaokun/*` 之后，这些历史关系仍然存在。

## 各主题重新准备 PR 的来源

下列提交用来定位本主题的改动。它们不是允许整条原分支重新合并的清单；包含多个主题的单个提交仍需按职责整理。

| 主题 | 本主题来源 | 接续方式与范围 |
| --- | --- | --- |
| 检查点、预算与失败恢复 | 后端 `23e3a133`、前端 `2931d3eb`；已由 #47、#27 发布 | 保留现有 main 中的成果，不重新提交 |
| 工作区下载与文档格式 | 后端 `07b71c5c`、`79db7453`；前端原提交 `b8dab174`，重新整理的提交为 `80ca7834` | 已由 `user/tangshaokun/20261022_feat_workspace_download_release` 独立补回 main，保留当前成果；发布提交见上节 |
| 资料、文件读取性能 | 后端 `bdb3868e`、前端 `72db7cf3` | 从当时最新 main 建立新任务工作树，重新应用这两个主题提交的改动；原 `opt_file_loading` 分支保留作来源 |
| 上下文整理、Flash、双语资源与隐藏事件 | 后端 `3c6d62db`、`8cfa3f2f`、`eb4076ca`、`c985244b` | 摘要对话正在原 #50 的任务分支处理最新 main。应恢复完整摘要功能，核对最终差异只含本主题后更新同一 PR。原始外部许可与名称已经由后续提交删除，应交付最终版本 |
| 只读 Skill 测试副本清理 | 后端 `d4fb0e85` | 将三个测试文件的本主题修改单独准备 PR，可独立推进 |
| 局长人物与平行对话 | 各批人物来源及最终整合 `6dfa9518`，前端研究资料属于人物主题 | 保留现有 `persona-sample-packages` 工作树；从最新 main 整理人物功能与资料。`6dfa9518` 自身混入共享摘要实现，不能整个照搬。连续对话验收仍有失败，尚未满足发布条件 |

下载原提交 `07b71c5c` 内还含四个可以单独理解的测试基础设施文件：`scripts/performance/sse_runtime_benchmark.py`、`scripts/performance/sse_scale_benchmark.py`、`tests/system/test_sse_runtime_benchmark.py` 和 `tests/integration/knowledge/faq/test_knowledge_faq_import_postgres.py`。它们分别调整 SSE 迭代器、容器归属检查和 FAQ worker 就绪等待。重新整理下载 PR 时，单独说明这些修复或另交测试修复 PR，不能仅靠原提交标题认定全部属于下载。

## 当前摘要 PR #50 的具体问题

[后端 #50](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50) 核查时为 UNDER_REVIEW、HAS_CONFLICT。来源为 `user/tangshaokun/20261022_feat_context_compact@5803136f`，创建时以尚未撤销的 main `9a47873b` 为目标。该来源整合了下载、性能和测试清理，PR 描述仍以“与固定 develop 全部文件一致”说明合并范围。

相对撤销提交 `37760cd5` 的三点差异只有 15 个文件，主要是 Flash、双语 Prompt 与事件可见性等后续更新。原始 `3c6d62db` 已处于 main 的历史中，随整批撤销移除的基础摘要功能不会自动重新进入这份差异。

使用 `git merge-tree --write-tree --name-only 37760cd5 5803136f` 模拟，发现七个冲突文件：

- `app/modules/agent/harness/middleware/context_compact.py`
- `app/modules/agent/harness/orchestrator.py`
- `app/modules/agent/harness/prompts/CHANGELOG.md`
- `docs/experience/context-compaction.md`
- `scripts/evaluate_context_compact.py`
- `tests/behaviors/agent_context_visibility.toml`
- `tests/unit/agent/test_context_compact.py`

这既涉及内容冲突，也涉及 main 删除、来源修改的情况。仅处理这七个冲突不能证明基础摘要功能已经完整恢复，还要核对原 `3c6d62db` 中的 `token_usage.py`、模型工厂、运行限制及可见性等配套改动。后续对话快照已明确准备恢复完整摘要所需内容，接续原工作树即可；最终差异与合并结果满足本主题范围时，可以继续使用 #50。核查后的推送需要重新审阅，不能直接沿用本快照结论。

Git 的 [revert 合并说明](https://git-scm.com/docs/howto/revert-a-faulty-merge) 解释了这个行为：反向修改恢复文件，合并关系仍然保留。本次还确认原性能分支 `c3ad4809`、下载实现 `07b71c5c` 均是撤销提交 `37760cd5` 的祖先，直接重提旧来源不能完整重发这些功能。

## 接续顺序与完成条件

1. 两次整批回退已经完成，以当时最新远端 main 作为各主题的起点。后续不再继续撤销 #47、#27 或同一合并的另一个 PR 编号。
2. 下载已经独立进入 main，性能优化、摘要和测试清理各自准备独立来源；它们的整理工作无需互相等待。
3. 每个来源使用 `user/tangshaokun/*`，直接向 main 提 PR；main 前进时只整合最新 main 并在该任务内解决兼容问题。develop 继续用于组合验收。
4. 人物主题继续处理已有验收失败，共享摘要修复进入 main 后，基于最新主线验证连续对话，再准备人物专属 PR。下载与性能不因此成为人物主题的默认前置条件。
5. 每个最终来源需要审阅相对最新 main 的三点文件差异、实际合并结果和本主题行为。对 revert 后的来源尤其核对完整功能是否恢复；“无冲突”或“与整个 develop 相同”均不能单独证明 PR 范围正确。

当前开发服务、test 与数据库的实际运行版本不由 Git main 的变化自动决定，本次没有进行运行版本或部署核查。各主题原工作树、提交和验证证据继续保留，不批量清理。

开发规则与发布 Skill 的修改由现有 worktree 流程对话继续，本记录不并行修改它负责的文件。已确认的长期流程见[开发环境记忆](/semantic/entities/projects/darpa-dev-environment.md)和[流程方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)。
