---
type: Research Record
title: "DARPA 本批 PR 顺序交付与 develop 一致性验证"
description: "固定前端 f2325479、后端 e4e89838；保留 6 条前端与 5 条后端 PR 的整合历史，按普通 merge 验证最终文件一致"
status: stable
generated:
  by: process:codex
sources:
  - resource: conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73
    author: human:tang-shaokun
  - resource: command://ssh/fayu-dev-tsk/2026-10-21-pr-main-sequence
    author: process:codex
  - resource: git://darpa_fullstack/f232547966616507091df65304d94601e2e0067a
    author: project:darpa
  - resource: git://darpa_backend/e4e89838a9400152e13078fe548c8aa7b40675ed
    author: project:darpa
---

# DARPA 本批 PR 顺序交付与 develop 一致性验证

2026-10-21，汤少坤确认本批已有功能应形成前端 6 条、后端 5 条 PR，其他并行工作新增的 PR 单独处理。发布目标见[PR 流程核查中的本人确认](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md#用户确认的发布目标)。本记录保存这一批的实际来源、顺序和验证结果。

## 固定验收版本

| 仓库 | 模拟起点 main | 固定的 develop 验收提交 |
| --- | --- | --- |
| fullstack | `5b1b2e676830425a3b95a0e707a541f064986db4` | `f232547966616507091df65304d94601e2e0067a` |
| backend | `0a01dadf91e3ab40d2c52a2dd7b2bbabf5aba240` | `e4e89838a9400152e13078fe548c8aa7b40675ed` |

开发机为 `fayu-dev-tsk`。本批工作树为 `/home/tsk/projects/worktrees/darpa/pr-main-sequence/darpa_fullstack` 与 `pr-main-sequence-final/darpa_fullstack`，后端分别位于其下的 `darpa_backend` 独立仓库。

全部原始来源提交保留。后续来源通过普通 merge 包含前置成果与冲突处理；最后一条 PR 纳入固定验收版的完整历史，包括此前没有独立 PR 覆盖的引用检查、Langfuse 评测、draw.io 预览和相关验证资料。后续 develop 前进不改变本批比较对象。

## 前端合并顺序

按下表顺序使用普通 merge（`no-fast-forward`），每条目标均为 `main`。

| 顺序 | PR | 本项主要内容 | 已推送来源提交 |
| --- | --- | --- | --- |
| 1 | [#22](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/22) | 原轮次停止与继续，替代已关闭 #16 | `bea50b793c1721289bb27cc8d71a32e2f078cf90` |
| 2 | [#17](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17) | 蓝队入口顺序与问答禁用 | `300e75ad69ca68394fa1a393b79a15e50e644425` |
| 3 | [#18](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18) | 原件阅读、双语摘要与文档归属 | `06477801e37c32a306f0e419b0f719abf92a13f0` |
| 4 | [#19](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19) | 对标与子助手界面 | `bf595f00316d08547ea9ad6eda9d9860e432b142` |
| 5 | [#20](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20) | 图表题注、行内链接与引用展示 | `2c758f41f7bb18a83a82ad79370a4aa638df7448` |
| 6 | [#21](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21) | 工具对象与其余验收成果 | `660fda58323394d6fec8edf441b9e114da05e13a` |

来源分支沿用 `user/tangshaokun/20261021_` 前缀，主题依次为 `fix_continue_original_turn`、`opt_blueteam_entries`、`feat_document_reader`、`opt_benchmarking_ui`、`feat_figure_table_output`、`refactor_tool_object_refs`。全部远端更新为快进推送；PR 标题和正文覆盖累计差异与前置依赖。

## 后端合并顺序

按下表顺序使用普通 merge（`no-fast-forward`），每条目标均为 `main`。

| 顺序 | PR | 本项主要内容 | 已推送来源提交 |
| --- | --- | --- | --- |
| 1 | [#44](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/44) | 工具失败反馈与继续执行，替代已关闭 #39 | `61c5ff2bf91e10461834e127762d2d0db3a2be11` |
| 2 | [#45](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/45) | 原轮次和同次停止的子任务恢复，替代已关闭 #40 | `e45ffa872cc146e2f91a991d96275f61ca59694d` |
| 3 | [#41](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41) | 原件预览、双语摘要与文档计数 | `957ec167162607c3c970de48dbe4bba3f8e3c286` |
| 4 | [#42](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42) | 图表输出与 PDF/DOCX 导出 | `03f786c4457c1a37168e511f3e0d06574f96f7e3` |
| 5 | [#43](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43) | 工具协议、引用处理与其余验收成果 | `40a221e4432193b0b7cc248912f51ed5cdff9c69` |

来源分支沿用 `user/tangshaokun/20261021_` 前缀，主题依次为 `fix_agent_tool_errors`、`fix_continue_original_turn`、`feat_document_reader`、`feat_figure_table_output`、`refactor_tool_object_refs`。原始提交保留，全部远端更新为快进推送；按本人授权跳过本次 push 门禁，提交门禁继续执行。

前后端配套为 #22 ↔ #45、#18 ↔ #41、#20 ↔ #42、#21 ↔ #43。部署时先使本批后端接口可用，再发布前端完整组合。中间步骤只验证合并关系，未逐步作为独立部署版本验收。

## 验证与状态

两仓库均使用表中远端来源提交，从所列 main 逐项模拟 `no-fast-forward` 合并。前端 6 步、后端 5 步全部无冲突；两个最终结果与各自固定验收提交的全部受跟踪文件差异均为空。

| 仓库 | 模拟最终提交 | 端点文件比较 |
| --- | --- | --- |
| fullstack | `855ea376e145e257d787dc20ea0589033a358cc1` | 与 `f2325479` 差异为空 |
| backend | `e7eb8ac628e58a26cd838d5fb3cc75be542769f1` | 与 `e4e89838` 差异为空 |

本次前端 TypeScript 和 44 项资料阅读、Markdown、工具展示及轮次布局检查通过。后端工具失败反馈与原轮次恢复的组合提交通过 48 项治理检查、903 项业务回归；3 项条件跳过、14 项 external 排除。业务回归耗时 23 分 18 秒，覆盖工具失败恢复、原轮次继续、子任务、权限、知识库与系统启停。

两边整合历史已合回开发机 develop，合入前后文件差异均为空。前端接收提交为 `d9bc0c6bd970f569b7ba66254ceea1c03c8188b6`，后端为 `40a221e4432193b0b7cc248912f51ed5cdff9c69`；前端原有 `.vscode/settings.json` 修改保持原样。运行代码没有变化，本轮无需重启开发服务。

后端工具协议 #43 的原始提交 `d5d80b6c` 已与固定验收版整合，文件差异为空，保留引用检查及原 PR 的全部功能。

本批 11 条 PR 均保留为待合并，未合入中央 main；上述结论是合并模拟得到的文件一致性。验收版本此前的业务回归、13 个真实前后端交互场景和开发服务更新见[develop 整合记录](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-develop-integration.md)。最终来源直接保留同一组已验收文件，本轮没有新增浏览器视觉验收。

过程材料位于开发机 fullstack 的 `.test-impact/pr-main-sequence/`，包含 PR 正文、原清单、最终来源、顺序模拟和端点检查结果。后端门禁日志已保存到主后端 `.test-impact/pr-main-sequence/sequence-step-02-commit.log`；前端检查日志已保存到 fullstack 的对应记录目录。

2026-10-21 18:38:11（北京时间），最终核对的两个远端 main 和 11 个来源 HEAD 均与本记录一致。11 条云效 PR 均为 `TO_BE_MERGED`，冲突检查均为 `NO_CONFLICT`，`allRequirementsPass` 均为 `true`。两个模拟最终提交与固定验收版的 `git diff --exit-code` 均退出 0。后续来源提交、main、合并方式或顺序变化时，需要重新验证；后续 develop 继续开发时仍以本批固定验收提交比较。

本任务的两组临时工作树均已回收，先移除嵌套后端、再移除前端，Git 登记与目录均确认不存在。任务提交和分支保留，测试与核查材料已保存到上述主工作区记录目录。
