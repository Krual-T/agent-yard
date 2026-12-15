---
type: Integration Note
title: Codex 对话标题插件：标题格式、侧栏主题与运行维护
description: 少坤希望 Codex 主对话标题保留项目名，持久化 Side chats 使用短标题，左侧分组则独立围绕问题组织。本机与星曜曾安装不同版本，维护时要分别核对实际承载对话的宿主。
tags:
- codex
- plugin
- titles
- workflow
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-task-title-organizer.md
  title: Codex 对话标题插件：标题格式、侧栏主题与运行维护（重写前全文）
---

# Codex 对话标题插件：标题格式、侧栏主题与运行维护

## 标题怎样写

少坤把主对话旁打开的子对话称为 Side chats。主对话用 `图标 项目｜任务短句`，经当前指令或 `attachedToThreadId` 确认的持久化 Side chats 用 `图标 任务短句`。右侧标签和父对话 Summary 共用这个短标题，保留父子归属，跳过侧栏分组。子智能体和临时聊天跳过标题维护。

短句写清动作、对象和必要的范围、条件或目标。执行者影响理解时写出主语。省去独立的领域、工作类型字段，也无需硬拆成“对象：目的”。

|用途|图标|旧标记|
|---|---|---|
|分析、诊断|🤔|🟥|
|修复、实现|🛠️|🟦|
|验证、测试|🩺|🟩|
|交付、同步|🚀|🟪|
|审查、评审|📝|🟧|
|文档、汇报|🖊️|🟨|
|环境、工具、自动化|⚙️|🟫|

图标也适用于 App 初始短标题。App `26.1013.40934` 用关闭插件和 Hook 的临时 `thread_title` 会话生成初始标题，因此 ThinkPad 的图标偏好写在 LifeKernel 根 `AGENTS.md`，插件 Skill 和 Hook 负责第 2、4、10 次输入的检查。历史迁移曾在可列出的 96 条中成功替换 38 条的首个颜色标记，更早的普通未归档对话受列表上限限制未遍历。

## 左侧分组与部署

自动分组默认关闭。启用后优先采用指定去向或配置映射，其次保留合适的原组，再按问题复用已有组名和 ID。讨论、实现和验证可留在同一主题。主线变化时移动对话，主题不明时留在原处。新主题有复用价值且权限、名单和数量允许时才建组。共享组改名由少坤单独指定。

本机 `main@81486ed` 对应 `0.5.9+local.20261122.1`，61 项测试通过，实际活动后端已热加载，三个 Hook 启用且受信任。星曜 Ubuntu WSL 当次仍为 `0.5.9+local.20261121`，只在独立 app-server 验证。Fayu 最初安装原版，未随上述调整同步。本机市场是本地 Git 副本，升级前需另行更新源码，卸载插件会保留已改标题。

[仓库记录《恢复主对话项目字段，Skill与Hook按持久化Side chats区分标题格式》](git://codex-task-title-organizer/81486ed) · [对话《澄清Side chats独立于左侧列表与主对话，短标题仅省略子对话的项目字段；批准信任本机三个Hook》](conversation://codex/01a20275-6812-7710-9968-c8e380b874b1)

延伸阅读　[Codex 标题插件 Hook 排查与修订历史](/semantic/entities/projects/codex-task-title-organizer/hook-history.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Codex 对话标题插件：标题格式、侧栏主题与运行维护》的完整记录和引用](/archive/records/semantic/entities/projects/codex-task-title-organizer.md)
