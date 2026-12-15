---
type: Diagnostic
title: Yard 收尾空回复导致重开正文缺失
description: Yard 重开对话时若正文消失，展开该轮 Work 可以加载完整历史。复现中，旧标题插件在已有答复后触发续跑，留下空的最终回复，历史摘要恰好选中了它。
tags:
- codex-yard
- history
- hooks
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/history-recovery-empty-final.md
  title: Yard 收尾空回复导致重开正文缺失（重写前全文）
- resource: "conversation://codex/01a1f190-bea7-7d83-aa42-cae60aa2a0bc"
  title: "要求本机插件先升级，并明确信任启用新版三个钩子"
- resource: "https://github.com/Krual-T/codex-yard/commit/11b3563488f48b2ea6c6bd6af55820396b06dfde"
  title: "实际测试的独立仓库main提交"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/history-restoration-diagnostic.json"
  title: "同一测试轮的summary、full、thread/read及rollout记录对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/live-ui-result.json"
  title: "真实网页发送和首次刷新成功，完成收尾后重新进入缺少正文"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-live/history-recovery-result.json"
  title: "全新页面再次复现，并确认展开Work恢复原文与390px无横向溢出"
- resource: "file:///home/Shaokun.Tang/.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/0.5.8+local.20261020/scripts/title_turn_trigger.py"
  title: "安装版本的_handle_stop在标题未确认时返回block和标题整理提示"
- resource: "file:///home/Shaokun.Tang/.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/0.5.8+local.20261020/skills/organize-codex-task-titles/SKILL.md"
  title: "Stop恢复要求写标题后结束，不另发标题维护说明"
- resource: "https://github.com/openai/codex/blob/rust-v0.169.1/codex-rs/core/src/session/turn.rs#L773-L810"
  title: "CLI0.169.1在Stop阻止结束时注入钩子提示并继续同一轮"
- resource: "https://github.com/znbsf/codex-task-title-organizer/pull/2"
  title: "已有答复时允许结束，延后本检查点的标题恢复，避免空白续跑"
- resource: "https://github.com/znbsf/codex-task-title-organizer/actions/runs/44452744185"
  title: "修复PR的Linux与Windows、Python3.10与3.13四组检查全部通过"
- resource: "file:///home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer/CHANGELOG.md"
  title: "本机0.5.9发行合入PR1与PR2，保留中文恢复提示与真实app-server刷新指引"
- resource: "https://github.com/openai/codex/blob/cf881a627/docs/contributing.md"
  title: "OpenAI最新贡献说明仅接受Issue，不接受外部代码PR"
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

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-yard.md)

[《Yard 收尾空回复导致重开正文缺失》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/history-recovery-empty-final.md)
