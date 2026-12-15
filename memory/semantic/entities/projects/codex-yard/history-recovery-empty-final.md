---
type: Diagnostic
title: Yard 收尾空回复导致重开正文缺失
description: Yard 重开对话时若正文消失，展开该轮 Work 可以加载完整历史。复现中，旧标题插件在已有答复后触发续跑，留下空的最终回复，历史摘要恰好选中了它。
tags:
- codex-yard
- history
- hooks
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/history-recovery-empty-final.md
  title: Yard 收尾空回复导致重开正文缺失（重写前全文）
---

# Yard 收尾空回复导致重开正文缺失

## 为什么刚收到的回答重开后会消失

我用 GitHub 干净检出的 `main@11b35634` 在独立 8766 实例复现了问题，环境为 Node `24.16.0`、CLI `0.169.1`、固定界面 `26.1013.40934`。真实回答即时可见，首次刷新也正常。等标题钩子收尾完毕，再打开同一会话，正文消失，新浏览器页面也一样。

`thread/turns/list` 的 `itemsView: summary` 只返回末尾那条空 `final_answer`。切到 `full`，或读取 `thread/read` 和 rollout，都能看到原答复、标题维护过程消息及空回复。展开 **Work（工作过程）** 会加载完整内容，原文随即恢复。

旧插件 `0.5.8+local.20261020` 在首次检查点没有收到标题写入确认时，会让 Stop 返回 `block`。CLI 因此在同一轮继续执行，标题恢复指令又要求完成后直接结束。这次续跑留下了空回复。

## 修复到哪一层

我向 `znbsf/codex-task-title-organizer` 提交了 PR #2。Stop 发现 `last_assistant_message` 已有非空白正文就允许结束，延后该检查点的标题恢复，标题维护尽量在最终答复前完成。61 项单元测试及 Linux、Windows 上 Python 3.10 和 3.13 的四组检查通过。

按少坤授权，本机升级到 `0.5.9+local.20261119`，信任并热刷新 `UserPromptSubmit`、`PostToolUse`、`Stop` 三个钩子。安装目录四项回归和实际改名通过，当轮最终 Stop 尚未观察。Yard 未实现异常摘要自动补读，旧历史仍需展开 Work。复验时要等收尾结束，再检查重开和刷新后、展开 Work 前的正文。

[修复PR的Linux与Windows、Python3.10与3.13四组检查全部通过](https://github.com/znbsf/codex-task-title-organizer/actions/runs/44452744185) · [已有答复时允许结束，延后本检查点的标题恢复，避免空白续跑](https://github.com/znbsf/codex-task-title-organizer/pull/2)

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-task-workbench.md)

[《Yard 收尾空回复导致重开正文缺失》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/history-recovery-empty-final.md)
