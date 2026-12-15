---
type: Diagnostic
title: Yard 收尾空回复导致重开正文缺失
description: 本机标题插件已升级至0.5.9，已信任新版三个钩子并完成热刷新，61项测试和安装目录4项回归通过；旧异常历史可展开Work恢复
tags: [codex-yard, history, hooks]
status: draft
sources:
  - id: validation-request
    resource: conversation://codex/01a1f190-bea7-7d83-aa42-cae60aa2a0bc
    author: human:tang-shaokun
    title: 要求更新GitHub代码后，重新拉取并在另一端口单独验证使用问题
  - id: tested-source
    resource: https://github.com/Krual-T/codex-yard/commit/11b3563488f48b2ea6c6bd6af55820396b06dfde
    author: project:codex-yard
    title: 实际测试的独立仓库main提交
  - id: backend-comparison
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/history-restoration-diagnostic.json
    author: agent:jarvis
    title: 同一测试轮的summary、full、thread/read及rollout记录对照
  - id: live-interface
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/live-ui-result.json
    author: agent:jarvis
    title: 真实网页发送和首次刷新成功，完成收尾后重新进入缺少正文
  - id: recovery-reproduction
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/history-recovery-result.json
    author: agent:jarvis
    title: 全新页面再次复现，并确认展开Work恢复原文与390px无横向溢出
  - id: title-stop-source
    resource: file:///home/Shaokun.Tang/.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/0.5.8+local.20261020/scripts/title_turn_trigger.py
    author: project:codex-task-title-organizer
    title: 安装版本的_handle_stop在标题未确认时返回block和标题整理提示
  - id: title-recovery-instruction
    resource: file:///home/Shaokun.Tang/.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/0.5.8+local.20261020/skills/organize-codex-task-titles/SKILL.md
    author: project:codex-task-title-organizer
    title: Stop恢复要求写标题后结束，不另发标题维护说明
  - id: cli-stop-implementation
    resource: https://github.com/openai/codex/blob/rust-v0.169.1/codex-rs/core/src/session/turn.rs#L773-L810
    author: org:openai
    title: CLI0.169.1在Stop阻止结束时注入钩子提示并继续同一轮
  - id: title-stop-fix
    resource: https://github.com/znbsf/codex-task-title-organizer/pull/2
    author: project:codex-task-title-organizer
    title: 已有答复时允许结束，延后本检查点的标题恢复，避免空白续跑
  - id: title-stop-fix-ci
    resource: https://github.com/znbsf/codex-task-title-organizer/actions/runs/44452744185
    author: project:codex-task-title-organizer
    title: 修复PR的Linux与Windows、Python3.10与3.13四组检查全部通过
  - id: local-title-plugin-upgrade
    resource: file:///home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer/CHANGELOG.md
    author: agent:jarvis
    title: 本机0.5.9发行合入PR1与PR2，保留中文恢复提示与真实app-server刷新指引
  - id: local-upgrade-authorization
    resource: conversation://codex/01a1f190-bea7-7d83-aa42-cae60aa2a0bc
    author: human:tang-shaokun
    title: 要求本机插件先升级，并明确信任启用新版三个钩子
  - id: official-contributions
    resource: https://github.com/openai/codex/blob/cf881a627/docs/contributing.md
    author: org:openai
    title: OpenAI最新贡献说明仅接受Issue，不接受外部代码PR
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# Yard 收尾空回复导致重开正文缺失

2026-11-19，从GitHub干净拉取的 `main@11b35634` 在独立8766实例中复现。测试使用Node `24.16.0`、CLI `0.169.1`、固定界面 `26.1013.40934`，桌面App安装在进程隔离环境中不可见。随后已提交标题插件的源头修复PR，并按本人要求升级本机插件；Yard历史补读尚未实施。

真实模型先返回 `YARD_GITHUB_UI_OK_20261119`，网页即时显示，首次刷新也成功。随后标题整理插件的Stop钩子继续运行，追加一条过程消息及一条文本为空的 `final_answer`。等待收尾完成，再打开同一对话时，原正文不再显示；这次是在打开设置后返回时发现的，另一个全新浏览器页面也复现。

同一轮的后端数据已核对：

- `thread/turns/list` 的 `itemsView: summary` 只包含最后一条空的最终回复。
- `itemsView: full`、`thread/read` 与该测试会话的rollout仍保留最初的非空最终回复，其后才是标题钩子的过程消息和空最终回复。
- 页面没有JavaScript异常。展开该轮的 **Work（工作过程）** 后，完整内容加载，原回复重新显示。

2026-11-19继续追查空回复的触发来源：安装的标题插件 `0.5.8+local.20261020` 在 `_handle_stop` 中检查标题写入回执。达到首次检查点、标题仍未确认且本轮尚未恢复时，返回 `decision: "block"`，要求Agent继续执行标题整理。CLI `0.169.1` 对该返回值的处理是在同一轮记录钩子提示并继续运行。标题技能同时要求恢复成功后结束，不另发标题维护说明。本次实际记录中，这段续跑最终留下了空 `final_answer`；随后摘要选择了该空回复。

源头修复已提交标题插件原作者仓库的 [PR #2](https://github.com/znbsf/codex-task-title-organizer/pull/2)，来源为 `user/tangshaokun/title-stop-preserve-answer@ea2b5b29571e514b2d9870dfc69a1a67406f7a65`，目标为 `main@c445c628da2c3db6fc84dd6949323541367800dc`。Stop在 `last_assistant_message` 含非空白正文时直接允许结束，并使用已有的恢复标记延后该检查点的自动恢复，防止无新用户输入的恢复轮次再次触发。成功标题回执仍可确认并清理最终状态。配套指令明确标题维护应在最终答复前完成。

本地61项Python单元测试与脚本编译检查通过；GitHub的Linux/Windows与Python3.10/3.13四组检查全部通过。新增回归在原实现上出现7处失败，加入修复后通过，覆盖已有答复、标题写入失败、恢复轮次、后续检查点、最终确认及空白回复输入。

13:11，本机已通过 `codex plugin add` 升级为 `0.5.9+local.20261119`，本地源 `main@e2f4e4e` 合入已上游合并的PR1与PR2来源 `ea2b5b2`，保留中文恢复提示。整合版本61项测试通过；安装目录与发行源码一致，直接运行已安装脚本的4项针对性回归也通过。公开PR来源分支保持不变。

本人明确同意信任新版的 `UserPromptSubmit`、`PostToolUse`、`Stop` 三个钩子后，通过正常 `config/batchWrite` 接口登记信任，再以 `edits: []`、`reloadUserConfig: true` 热刷新。刷新前确认当前任务在该app-server的 `thread/loaded/list` 中；刷新后，按cwd及当前thread分别查询的三个钩子均指向新版目录，状态为 `trusted`、`enabled: true`，无警告或错误。当前任务真实改名成功，插件自身SQLite只读查询为 `prompt_count: 7`、`title_write_confirmed: true`。本轮真实Stop发生在最终答复之后，未提前声称已完成该收尾验证。服务未重启；旧缓存保留用于回退，本地升级工作树已回收。

既有异常历史仍可展开Work恢复。新版源头修复避免已有正文后为标题维护再开启恢复续跑；原8766复现会话的异常摘要仍保留。

本次PR提交到标题插件原作者的 `znbsf/codex-task-title-organizer`。实时核对的OpenAI `openai/codex` 贡献说明明确不接收外部代码PR，仅接受Issue；本轮未向OpenAI仓库提交PR或Issue。

验收应覆盖“一轮有非空最终回复、收尾钩子继续执行、再追加空最终回复”，验证重开、刷新、展开Work之前的正文，以及标题未确认时的正常结束。保留普通轮次的摘要加载路径与工具详情按需加载。

复现会话为 `01a1f1a2-dd84-77c2-a9e5-3cea45bd6895`，在本次8766测试实例中保留。原回复在这次测试的完整历史中可读；恢复办法为展开该轮Work。CLI、插件或代码更新后，需重新验证本页结论。

[发布与独立验收](/archive/records/semantic/entities/projects/agent-task-workbench.md#维护位置2026-10-30确认)
