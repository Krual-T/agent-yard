---
type: Diagnostic
title: Yard 收尾空回复导致重开正文缺失
description: 11月19日复现；标题Stop钩子触发续跑后出现空final，摘要隐藏原回复，展开Work可恢复，待修复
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
generated:
  by: agent:jarvis
  at: '2026-11-19T10:45:02+08:00'
---

# Yard 收尾空回复导致重开正文缺失

2026-11-19，从GitHub干净拉取的 `main@11b35634` 在独立8766实例中复现。测试使用Node `24.16.0`、CLI `0.169.1`、固定界面 `26.1013.40934`，桌面App安装在进程隔离环境中不可见。本轮完成验证并保留现场，尚未修改源码。

真实模型先返回 `YARD_GITHUB_UI_OK_20261119`，网页即时显示，首次刷新也成功。随后标题整理插件的Stop钩子继续运行，追加一条过程消息及一条文本为空的 `final_answer`。等待收尾完成，再打开同一对话时，原正文不再显示；这次通过打开设置后返回发现，另一个全新浏览器页面也复现。

同一轮的后端数据已核对：

- `thread/turns/list` 的 `itemsView: summary` 只包含最后一条空的最终回复。
- `itemsView: full`、`thread/read` 与该测试会话的rollout仍保留最初的非空最终回复，其后才是标题钩子的过程消息和空最终回复。
- 页面没有JavaScript异常。展开该轮的 **Work（工作过程）** 后，完整内容加载，原回复重新显示。

2026-11-19继续追查空回复的触发来源：安装的标题插件 `0.5.8+local.20261020` 在 `_handle_stop` 中检查标题写入回执。达到首次检查点、标题仍未确认且本轮尚未恢复时，返回 `decision: "block"`，要求Agent继续执行标题整理。CLI `0.169.1` 对该返回值的处理是在同一轮记录钩子提示并继续运行。标题技能同时要求恢复成功后结束，不另发标题维护说明。本次实际记录中，这段续跑最终留下了空 `final_answer`；随后摘要选择了该空回复。

修复应同时处理源头和历史读取。建议让标题检查在最终答复前完成，Stop阶段保留已给出的答复，未完成的标题维护留待后续检查。摘要选择应保留最近一条有正文的最终回复；Yard对已受影响的轮次可按需补读原文。标题插件的这项流程调整和Yard补读均尚未实施。

验收应覆盖“一轮有非空最终回复、收尾钩子继续执行、再追加空最终回复”，验证重开、刷新、展开Work之前的正文，以及标题未确认时的正常结束。保留普通轮次的摘要加载路径与工具详情按需加载。

复现会话为 `01a1f1a2-dd84-77c2-a9e5-3cea45bd6895`，在本次8766测试实例中保留。原回复在这次测试的完整历史中可读；恢复办法为展开该轮Work。CLI、插件或代码更新后，需重新验证本页结论。

[发布与独立验收](../agent-task-workbench.md#维护位置2026-10-30确认)
