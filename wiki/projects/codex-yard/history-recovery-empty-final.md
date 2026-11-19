---
type: Diagnostic
title: Yard 收尾空回复导致重开正文缺失
description: 11月19日独立GitHub副本复现；标题Stop钩子追加空final后摘要隐藏原回复，展开Work可恢复，待修复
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

当前证据将问题定位到摘要历史的展示与补全路径。后续修复应覆盖“一轮有非空最终回复、收尾钩子继续执行、再追加空最终回复”的情况，并验证重开、刷新及展开Work之前的正文。

复现会话为 `01a1f1a2-dd84-77c2-a9e5-3cea45bd6895`，在本次8766测试实例中保留。原回复在这次测试的完整历史中可读；恢复办法为展开该轮Work。CLI、插件或代码更新后，需重新验证本页结论。

[发布与独立验收](../agent-task-workbench.md#维护位置2026-10-30确认)
