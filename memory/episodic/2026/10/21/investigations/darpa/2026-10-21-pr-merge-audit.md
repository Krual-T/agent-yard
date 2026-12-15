---
type: Research Record
title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
description: "2026-10-21：以固定 develop 验收提交作为 main 发布目标；开发入口与 generate-pr 已加入依赖顺序、累计合并和文件一致性检查"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - resource: conversation://codex/01a15d58-4d5d-77c0-b8f8-5a9d04c92539
    author: human:tang-shaokun
  - resource: command://ssh/fayu-dev-tsk/2026-10-21-pr-merge-audit
    author: process:codex
  - resource: command://ssh/fayu-dev-tsk/2026-10-21-pr-readiness-review
    author: process:codex
  - resource: command://ssh/fayu-dev-tsk/2026-10-21-pr-release-workflow
    author: process:codex
  - resource: conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73
    author: process:codex
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19
    author: system:codeup
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40
    author: system:codeup
---

# DARPA 前后端 PR 冲突、依赖与提交流程核查

2026-10-21，汤少坤说明自己采用多个任务分支开发、合入 develop、再由 Jarvis 提 PR 的流程，担心 PR 存在冲突和依赖，要求检查能否全部合并，并用动态分支图解释。随后要求独立检查另一智能体的冲突处理，确认是否已经可以只按顺序合并 PR。以下时间均为北京时间，结论绑定所列提交。

## 用户确认的发布目标

2026-10-21，汤少坤进一步明确：任务先合入 develop，develop 起测试作用；希望经过一定顺序的 PR 合并后，main 与 develop 的代码一致。

后续交付以某个固定、已验收的 develop 提交为比较对象：同一批 PR 按约定顺序合入 main 后，两个版本的受 Git 跟踪文件差异应为空。提交号及合并历史可以不同。若 develop 继续下一批开发，应继续与本批已固定的验收提交比较。前后端是独立仓库，需要分别满足这一条件，并核对跨仓库接口配套。只证明单个 PR 无冲突或只列出已有 PR，不足以证明该发布目标完成。

针对这一目标，项目流程保留任务分支在合入 develop 前完成的整合历史：后续任务分支吸收前置成果并处理冲突，同一分支先进入 develop 验证，再按依赖顺序通过 PR 进入 main；发布前比较累计合并结果与 develop 验收版本，检查遗漏改动。

## 流程规则已实施

2026-10-21，汤少坤确认将流程写入已有 Skill，并要求“开始改”。规则已在开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 修改、验证并合入 `develop`：

- 项目 `AGENTS.md` 保存开发阶段的原则：在任务分支整合目标更新，保留冲突解决和已共享的提交历史；固定每批 develop 验收版本，回收工作树时保留任务分支。
- `.agents/skills/fayu-team/generate-pr/SKILL.md` 接入 `references/develop-to-main.md`。详细流程包含完整范围核对、来源与目标提交记录、实际合并方式、依赖顺序、累计合并、最终端点文件比较及结果失效条件。前后端分别验证，记录跨仓库接口和部署顺序。
- Skill 保留显式调用策略。合并前报告预测文件一致，实际合并后读取远端 main 再比较，才报告实际文件一致。个人 `pr.env` 保持忽略。

原有 Skill 公共文件此前未纳入 Git，本次先以 `055cdd75` 原样保存，再以 `d4974953` 提交流程修改。Skill 结构校验、UI 配置与引用检查、加载脚本语法和 Git 空白检查通过；目标 develop 包含本次提交，任务工作树已回收。此次更新未推送中央远端，未修改或重新审计既有 PR，也未重启服务。下文 15:30 与 17:21 的结果是对应时刻的历史快照。

## 17:21 复核：尚不能只按顺序合并

**开发机的关键冲突组合已经保留，但远端 PR 仍未形成可以全部自动合并的集合。** 前端当前开放 #17、#18、#19、#20、#21，全部 120 种顺序均在途中遇到文本冲突。后端当前开放 #41、#42，两种顺序均无文本冲突。平台仍只检查单项 PR 相对当前 main 的冲突，没有证明组合成立。

两仓库的远端 main 与 15:30 相同。前端 develop 已到 `f232547966616507091df65304d94601e2e0067a`，包含全部 5 个开放 PR 的来源提交；后端 develop 为 `d22ffd6d8b857870c0cd99d714d56bb48ffc47af`，另一智能体正在 `dev/pr-develop-integration` 继续整合，已提交位置为 `1c421041`，最新 develop 的更新仍处于待提交状态。

| 当前开放 PR | 来源 HEAD | 组合检查 |
| --- | --- | --- |
| 前端 #17 | `aee80fd7954dfd0f681ab1f7b5a5b643ec1fc435` | 与 #19 冲突 |
| 前端 #18 | `d08750a830c9c8520d89a4462d267fe2e98218a7` | 与 #19、#20、#21 冲突 |
| 前端 #19 | `2c079d4ffd2862559b81934aee04e4b0ed3df53b` | 与 #17、#18、#21 冲突 |
| [前端 #20](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20) | `8bdb4baa19a5f6543defca89413d7584b53f1e4c` | 与 #18 冲突 |
| [前端 #21](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21) | `3045faf40e51c5d29117e14ac30ace1491c35ca8` | 与 #18、#19 冲突 |
| 后端 #41 | `af0bd777c159e5b0f257603c64da23f200c85a2f` | 与 #42 无文本冲突 |
| [后端 #42](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42) | `9fce43a1ea524881e9d7cee0415b6bb9be009599` | 与 #41 无文本冲突 |

此前的前端 #16、后端 #39、#40 均为 `CLOSED`，并未合入 main。另一会话中，汤少坤明确要求关闭命名不合规范的 PR，重命名来源分支并推送；对应的新远端分支已经存在，HEAD 与旧分支一致，当前开放清单尚无替代 PR：

- 前端原 #16、后端原 #40：`user/tangshaokun/20261021_fix_continue_original_turn`。
- 后端原 #39：`user/tangshaokun/20261021_fix_agent_tool_errors`。

本轮独立读取整合代码，确认以下组合保留：

- 后端 `spawn_agent` 同时使用 `AgentControlError` 与按原轮次、修订及工具调用生成的 `uuid5`；`orchestrator.py` 同时保留 `ToolErrorMiddleware`、`ToolCallRequest`、`AIMessage` 和 `ToolMessage`。#39、#40 的历史整合提交相对第一父提交没有代码差异，正确组合此前已在开发版中。
- 前端蓝队页同时保留入口顺序、问答禁用状态和 `BenchmarkingIcon`；工具详情同时保留文档标签、知识归属和 `AgentReferenceList`；工作区同时保留知识材料阅读与 Agent 页签。
- 读取整合工作树已有联测日志，13 个交互场景通过、0 失败。该结果属于开发整合版本，本轮没有重新运行业务测试，也不能把它当作远端多个独立 PR 的组合验证。

示例顺序 `#17 → #18 → #19` 会在 #19 出现三个文件冲突；`#21 → #20 → #17 → #18` 会在 #18 出现九个文件冲突。新增冲突包括 #18 与 #20 的 `workspace-markdown.tsx`、`citations.ts`，以及 #18/#19 与 #21 的工具展示、资料打开和测试文件。完整集合的 120 种排列均已通过 `merge-tree` 与无引用临时 merge commit 逐步验证。

发布依赖除首次检查已列出的关系外，还包括前端 #20 配套后端 #42，以及前端 #21 配套后端结构化工具对象协议。检查时 #21 的后端 PR 仍在准备。#20 正文还保留一项问答恢复集成 503：测试 fixture 缺少 main 绘图角色使用的智谱凭据；开发整合版本的联测通过并不消除这一 PR 基线差异。

达到“只按顺序合并”的剩余条件：为关闭的三个 PR 恢复规范的提交入口，补齐工具对象协议的后端 PR；将已确认的冲突处理提交到对应远端来源分支，让后续分支包含所需前置 PR；按最终来源 HEAD 在 main 上逐步合并，并验证组合。只继续完善 develop 不会改变当前 PR 之间的冲突。

本轮只执行审查和无引用合并模拟，没有修改 DARPA 产品代码、远端分支或 PR，没有合入 main/develop，也没有重启服务。另提供当前状态的交互图，支持切换开发机整合与远端 main、任选 PR 顺序模拟；在 736px 和 320px 验证 18 个状态及冲突详情，未使用截图。

## 15:30 首次核查

当时有前端 4 个、后端 3 个待合并 PR，每个单独与当时 main 比较均无冲突；组合后存在 3 组冲突，共涉及 5 个文件。前端全部 24 种顺序、后端全部 6 种顺序都无法自动完成。更换顺序无法消除冲突。下文保留该次检查的提交和来源，用于理解后续变化。

## 范围与版本

检查位于开发机 `fayu-dev-tsk`。两个独立仓库为 `/home/tsk/projects/darpa_fullstack` 和其下的 `darpa_backend`。通过 `yx pr list --state opened` 读取清单，逐项 `yx pr view` 读取目标、来源、冲突状态和要求，再 `git fetch origin` 获取远程提交。

| 仓库 | main | develop |
| --- | --- | --- |
| fullstack | `5b1b2e676830425a3b95a0e707a541f064986db4` | `dc086b4218d7c17fd6973886efb4ee9eef01c589` |
| backend | `0a01dadf91e3ab40d2c52a2dd7b2bbabf5aba240` | `a3b2e3bff5d3cc6766129d3f25123274edd87c28` |

前端四个 PR 的共同祖先均为表中的前端 main，后端三个均为表中的后端 main。同一仓库内没有一个待合并 PR 已包含另一个待合并 PR 的提交历史。

| PR | 主题 | 来源 HEAD | 相对 main 的提交 / 文件数 |
| --- | --- | --- | --- |
| [前端 #16](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16) | 原轮次继续入口 | `bea50b793c1721289bb27cc8d71a32e2f078cf90` | 1 / 11 |
| [前端 #17](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17) | 蓝队入口顺序与禁用问答 | `aee80fd7954dfd0f681ab1f7b5a5b643ec1fc435` | 1 / 2 |
| [前端 #18](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18) | 原件阅读与双语摘要 | `d08750a830c9c8520d89a4462d267fe2e98218a7` | 1 / 29 |
| [前端 #19](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19) | 对标与子助手界面 | `7e2f57c09be030bd4c74089e66973138998238b2` | 10 / 23 |
| [后端 #39](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39) | 工具错误反馈 | `61c5ff2bf91e10461834e127762d2d0db3a2be11` | 2 / 35 |
| [后端 #40](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40) | 原轮次与子任务恢复 | `54697797747d05313f09b93e00353e53189076a3` | 1 / 21 |
| [后端 #41](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41) | 原件、摘要与文档计数接口 | `af0bd777c159e5b0f257603c64da23f200c85a2f` | 1 / 16 |

平台对全部 7 个 PR 返回 `NO_CONFLICT`、`allRequirementsPass=true`。本次读到的 `requirementRuleItems` 仅有 `MERGE_CONFLICT_CHECK`，不能据此认定平台执行过组合回归。正文中所列单 PR 验证是既有记录，本次没有重新运行这些业务测试。

较早的前端 #13–#15、后端 #35–#38 已在当前 main 的合并历史中。后端 #37 的合并提交为 `0e957890`，#38 为 `0a01dadf`。

## 已复现的组合冲突

| PR 组合 | 冲突文件 | 同时需要保留的变化 |
| --- | --- | --- |
| 前端 #17 + #19 | `frontend/app/(demo)/simulator/blueteam/page.tsx` | #17 的入口顺序和禁用状态；#19 的对标图标 |
| 前端 #18 + #19 | `frontend/components/agent-chat/tool-default-view.tsx`；`frontend/components/agent-chat/workspace-panel.tsx` | #18 的文档标签、摘要、归属和阅读入口；#19 的 Agent 引用列表与图标 |
| 后端 #39 + #40 | `app/modules/agent/harness/orchestrator.py`；`app/modules/agent/sessions/agent_control.py` | #39 的工具失败反馈；#40 的恢复消息及子任务幂等身份 |

后端存在具体的行为冲突：#39 的 `spawn_agent` 使用 `AgentControlError` 返回取消期间无法创建子任务的错误，后续仍是 `uuid4()`；#40 使用 `uuid5(UUID(turn_id), "spawn:revision:tool_call_id")` 保持恢复时的同一子任务身份，但该处仍抛出 `ValueError`。正确整合需要同时保留 `AgentControlError` 与 `uuid5`。develop 已具备这一组合，可作为该处处理的参考。

`orchestrator.py` 需要同时保留 `ToolErrorMiddleware`、`ToolCallRequest` 和 `AIMessage`、`ToolMessage` 等导入。前端蓝队页面的 develop 也已具备新的顺序、问答禁用状态和对标图标。

前端 #16 与 #17、#18、#19 均无冲突；#17 与 #18 无冲突。#16、#17、#18 三项可以累计自动合并，随后加入 #19 会在上述三个文件中发生冲突。后端 #41 与 #39、#40 均无冲突；#39 与 #40 相遇时仍发生上述两个文件的冲突。“无文本冲突”只表示 Git 可以合成文件，不等于功能验证通过。

## 跨仓库接口依赖

| 调用方 | 提供方 | 源码证据 |
| --- | --- | --- |
| 前端 #16 | 后端 #40 | `continueAgentTurn` 调用 `POST /threads/{threadId}/turns/{turnId}/continue`；#40 新增对应路由与 `ContinueTurnRequest` |
| 前端 #18 | 后端 #41 | 新增会话文件 `/preview`、知识原件 `/resources/{handle}/preview`、文档 `/chunks/summary` 和 `/chunks/summary/english` 请求；#41 提供路由 |

这些关系已经由两边最终 diff 核实，也已写入各 PR 正文。发布时应先让后端接口可用，再启用对应前端功能。两个仓库可以分别审阅和合并，服务更新需要另外执行。

## 这批 PR 实际如何形成

开发约定是任务工作树从 develop 创建，任务完成后整合回 develop。提 PR 又形成了从 main 分出的功能分支：

- 前端 #19 的 10 个提交全部保留 `cherry picked from commit` 来源，例如 develop 中的 `c5a475c3` 对应 PR 中的 `7e2f57c0`。新提交的父历史来自 main 分支，且部分补丁经过适配。
- 前端 #16、#17、#18 和后端 #40、#41 各自以一个功能提交相对 main 提交。Git 可以确认这一最终结构；这些单提交本身没有完整记录生成它们所用的每条命令。
- 后端 #39 包含产品修复 `d0b7939a` 和测试环境修正 `61c5ff2b`；[既有交付记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)确认产品修复与 develop 上 `5ccefae2` 的补丁一致。

工作树提供独立源码目录、暂存区和检出分支；同一仓库的工作树共享 Git 提交对象。工作树不会自动为 PR 建立依赖，也不会把 develop 的整合结果复制到新分支。

PR 内容由目标分支和来源分支共同决定。把某个功能从 develop 选到基于 main 的新分支，可以控制单个 PR 范围，但 develop 已接纳的其他功能及其整合提交通常不在这个 PR 的历史中。因此，“在 develop 一起运行过”和“这些独立 PR 可以直接一起合并”需要分别验证。

本批 PR 的交付检查缺口是组合整合：单 PR 相对 main 的无冲突状态、各自的测试，以及 develop 的运行结果，都不足以支持整批可以直接合并的结论。

## 处理建议与验证边界

当前批次可以按前端 #16、#17、#18 的组合更新 #19，处理三个冲突文件并验证最终前端；按后端 #39 的结果更新 #40，保留错误反馈和恢复行为，再结合独立的 #41 执行受影响范围回归。实际操作应重新读取当前分支。

develop 中还有 Langfuse 评测、引用检查及图表导出等其他改动。解决冲突时应参考相关代码的组合方式，不能仅凭“develop 已验证”就用其整个文件集合替换当前 PR 范围。

发布范围需要明确：发布 develop 的全部已验收成果时，可以每个仓库维护一个覆盖完整集成结果的发布 PR，并保留来源历史；仅发布部分功能时，使用功能 PR，明确前置 PR，并在包含这些前置内容的版本上做组合合并和相关回归。当前执行规则见上文“流程规则已实施”。

本次执行平台读取、Git fetch、`git merge-tree --write-tree --name-only` 以及不更新分支引用的临时 `git commit-tree`，模拟常规三方合并。7 项单独合并、9 组两两合并、30 种累计顺序均已检查。没有执行 squash 或 rebase 合并模拟，没有解决产品代码冲突，没有推送、更新 PR、合入 main/develop 或重启服务；两个开发分支在检查前后保持表中的提交。临时合并对象没有分支引用，可由 Git 常规垃圾回收处理。

动态分支图提供当前关系、提 PR 流程和前后端逐步合并模拟。已在 736px 和 320px 宽度验证 30 个界面状态、前进后退、切换顺序及 PR 详情链接，无浏览器脚本异常；未使用截图。
