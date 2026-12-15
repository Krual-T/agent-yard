---
type: Note
title: Codex 标题插件 Hook 排查与修订历史
description: Codex 标题插件曾漏改标题，也曾在改名成功后反复催促。定位时要分开检查输入计数、工具写入、Hook 收到的实际事件和活动宿主加载的配置。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-task-title-organizer/hook-history.md
  title: Codex 标题插件 Hook 排查与修订历史（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/codex-task-title-organizer.md"
  title: "Codex 标题插件 Hook 排查与修订历史 · original-record-1"
- resource: "conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc"
  title: "排查记录"
- resource: "https://learn.chatgpt.com/docs/hooks#posttooluse"
  title: "官方 Hook 语义"
- resource: "https://learn.chatgpt.com/docs/hooks#stop"
  title: "官方 Stop 说明"
- resource: "https://learn.chatgpt.com/docs/hooks#common-output-fields"
  title: "通用输出字段"
- resource: "conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf"
  title: "实际报错"
- resource: "conversation://codex/01a15227-d4ca-7fd2-9e5d-a9fe0aafc819"
  title: "本次排查"
- resource: "conversation://codex/01a15226-27ca-72d0-a020-467352bc9bea"
  title: "更新 WPS"
- resource: "conversation://codex/01a1521a-55db-7e73-940d-67da16e5bad6"
  title: "🟨 写作｜LifeKernel｜撰写与核对｜党课心得：主题及500字篇幅"
- resource: "conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26"
  title: "🟦 KDE｜LifeKernel｜迁移｜KWallet 接管密码与应用凭据"
- resource: "conversation://codex/01a151cc-721c-76b1-9d07-f9a18eec6694"
  title: "🟫 Linux｜LifeKernel｜配置｜KDE 电源策略：插电合盖不休眠"
- resource: "conversation://codex/01a14fec-38ae-7a52-b97c-f9382b450ae6"
  title: "🟥 存储｜LifeKernel｜设计评估｜Wiki 与 MinIO：划分记忆和采集证据"
- resource: "conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe"
  title: "方案讨论"
- resource: "https://github.com/znbsf/codex-task-title-organizer/pull/1"
  title: "Codex 标题插件 Hook 排查与修订历史 · PR #1：Verify title writes and recover missed checks in persistent main tasks"
- resource: "https://github.com/znbsf/codex-task-title-organizer/actions/runs/39358744066"
  title: "test 工作流"
- resource: "https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292399719"
  title: "维护者回复"
- resource: "https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292715906"
  title: "回复维护者"
- resource: "https://github.com/znbsf/codex-task-title-organizer/actions/runs/39435820106"
  title: "test 工作流"
---

# Codex 标题插件 Hook 排查与修订历史

## 为什么聊了很多轮仍没改名

原版按插件见过的唯一 `turn_id` 计数，安装前的轮次不补计。同一轮追加输入只算一次。模拟 30 轮始终不调用标题工具，提醒只出现在第 2、4、10 轮。提醒一发出，检查点就算用过，工具返回错误也可能计作调用完成。前两次漏改、末次主题又没变，对话就可能一直保留普通标题。

少坤选择用 Stop 补做，并用 SQLite 保留完成标记。`PostToolUse` 核对无错误、返回的 `threadId` 与当前会话一致、`title` 与提交值相同，同名重写也算成功。按匿名回合保留最近一次结果，最多 64 条。Stop 先看实际结束回合的结果，成功就放行。这样中断后的续跑无需新用户输入，旧回合迟到的回执也无法替代末次确认。

最后一个检查点必须取得新回执。Stop 确认后在插件自有的 `PLUGIN_DATA/title-state.sqlite3` 写入 `done = 1, state_json = NULL`，清掉过程数据并避免重新计数。旧版 v2～v6 JSON 随对话再次使用时导入，保留原快照，不存标题正文。

## 已经改名却反复补做

DARPA 对话有 7 次成功写入、4 次补做，数据库却没有工具观测。CLI `0.162.1` 实测调用名 `codex_app__set_thread_title` 到 Hook 时变成 `codex_appset_thread_title`。匹配器和脚本都要兼容 App、TUI、MCP 及扁平名称。若报 `Ambiguous Codex thread id`，则另查 `local` 与回环 SSH `DT-Home` 是否同时命中。App `26.1007.21434` 的标题工具未传宿主，侧栏手动改名可指定宿主。

升级后用 `thread/loaded/list` 找到实际进程，再用 `config/batchWrite` 空编辑并启用 `reloadUserConfig`。刷新 0.5.6 后，RustFS 最终完成，公共 T0 第 8 轮确认成功，两者均正常结束。0.5.8 还按身份字段和缺失或为空的 `transcript_path` 排除子智能体与临时聊天。

缺工具时每轮补一次仍会反复打扰。上游 PR #1 的 `93e6903` 改为每个实际发出的检查点最多补一次，末次失败后等手动确认。当地 57 项测试通过，远端 CI 当时待批准，该调整未装入当时本机的 0.5.8。

延伸阅读　[Codex 对话标题插件：标题格式、侧栏主题与运行维护](/semantic/entities/projects/codex-task-title-organizer.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md) · [LifeKernel 演进 Skill 效果评估与退役](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)

[《Codex 标题插件 Hook 排查与修订历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-task-title-organizer/hook-history.md)
