---
type: Integration Note
title: Codex 对话标题插件：原版试用与漏改排查
description: 本机与 Fayu 的原版安装、第 2/4/10 轮触发机制，以及多轮对话后仍漏改的复现结果
tags: [codex, plugin, titles, workflow]
status: stable
sources:
  - id: owner-request
    resource: conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b
    author: human:tang-shaokun
  - id: upstream
    resource: https://github.com/znbsf/codex-task-title-organizer/tree/50ee5fdeced03abe7a18da5db06aaf6e525d8739
    author: znbsf
  - id: installation
    resource: command://codex-task-title-organizer/install-verification/2026-10-10
    author: agent:jarvis
  - id: missed-title-diagnosis
    resource: conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc
    author: agent:jarvis
  - id: hooks-documentation
    resource: https://learn.chatgpt.com/docs/hooks
    author: OpenAI
---

# Codex 对话标题插件：原版试用与漏改排查

2026-10-10，汤少坤要求完整接入调研中的第一个项目 `znbsf/codex-task-title-organizer`，同时接入 Fayu 开发机。明确采用原版先用一段时间，从使用感受中判断需要哪些个性化，不先按 Jarvis 的设想简化或重写规则。本次没有约定试用结束日期，也没有创建定期维护任务。[本人要求](conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b)

## 已安装范围

2026-10-10 安装验证时，两边 Codex CLI 均为 `0.156.0`，插件 ID 均为 `codex-task-title-organizer@codex-task-title-organizer`，版本为 `0.5.0+codex.20260902073352`，对应上游提交 `50ee5fdeced03abe7a18da5db06aaf6e525d8739`。

| 宿主 | 用户 | 市场来源 |
| --- | --- | --- |
| LifeKernel 本机 / DT-Home | `Shaokun.Tang` | `/home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer`，保留上游 Git checkout |
| Fayu 开发机 `fayu-dev-tsk` | `tsk` | GitHub `znbsf/codex-task-title-organizer`，`main` 分支，由 Codex 管理市场副本 |

本机 GitHub Git TLS 连接在直接访问和代理访问下均失败，因而从开发机复制其已拉取的完整原版 checkout，再按上游支持的本地市场方式安装。两边安装缓存与各自原版插件目录逐文件比较一致，源码没有改动。安装位置均位于各用户的 `.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/` 下。

已通过 Codex 原生插件安装命令启用插件。Jarvis 审查实际 Hook 命令及脚本后，通过 `hooks/list` 和 `config/batchWrite` 为这两个具体 Hook 写入当前定义的信任记录，再核验为 `enabled: true`、`trustStatus: trusted`。未放开其他 Hook；这属于本人本次完整接入请求的实施范围，不代表以后自动安装其他插件。

## 原版行为

- 默认第 2、4、10 次被插件观察到的用户输入产生标题检查提醒，后续检查按上下文是否发生实质变化决定是否改名。
- 标题格式保留 `标记 领域｜项目或仓库｜工作类型｜具体对象：目的或症状`，默认使用上游颜色块。
- 保留 `UserPromptSubmit` Hook 与精确匹配标题工具的 `PostToolUse` 观测器。
- 侧栏分组路由默认关闭；没有创建自定义配置、个人优先级映射或批量重命名历史对话。
- 插件规则由其安装包内的 `organize-codex-task-titles` Skill 维护，不复制进 LifeKernel 提示词。

## 验证与使用边界

2026-10-10 两边各运行上游自带的 23 项测试，全部通过；独立 app-server 的 `skills/list` 均识别到启用的 `codex-task-title-organizer:organize-codex-task-titles`，无技能加载错误。`hooks/list` 确认两个 Hook 均启用且受信任。

当前对话已按插件原版规则调用原生标题工具，成功改为 `🟫 Codex｜LifeKernel｜接入｜标题插件：本机与开发机试用`。这是一次实际标题写入验证，不等于自动检查节点已经在真实聊天中触发。

通过常驻 daemon proxy 进行额外只读核验时，两边的 `initialize` 均超时，未据此判断活动会话已热加载。没有重启或中断正在使用的 Codex 服务。按上游安装说明，刷新或重启客户端后用新对话开始试用；后续真实聊天中观察第 2 轮提醒和标题变化，确认自动链路实际表现。

## 2026-10-18 多轮对话后仍漏改的排查

汤少坤反馈部分对话经过多轮交互仍保留普通标题，并提供 `DT-Home / LifeKernel` 侧栏截图。`DT-Home` 是本机的回环 SSH 入口，不能因显示名不同就推断另一台主机漏装插件。[设备与访问](../infrastructure/devices-and-access.md)

当日只读检查确认本机 CLI 为 `0.162.1`，插件仍为上述原版版本且启用；独立 app-server 的 `hooks/list` 返回两个 Hook 均为 `enabled: true`、`trustStatus: trusted`，无加载错误。本次真实对话收到默认第 2 轮的开发者提醒，随后原生标题工具成功返回当前对话 ID 与标题 `🟥 Codex｜LifeKernel｜排查｜自动标题：多轮对话仍漏改`。这些结果确认当前对话的提醒与写入链路可用，不能替代其他对话的逐条核验。[排查记录](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

已安装脚本 `title_turn_trigger.py` 的逻辑及纯内存复现实验确认：

- 计数单位是插件观察到的唯一 `turn_id`；相同 ID 的额外输入不增加计数。安装前的历史轮次不回溯计入。
- `_handle_user_prompt` 发出提醒时立即记录 `fired_thresholds`，下一新轮次清空上轮待观察记录；它不根据标题是否写入成功补发提醒。
- 模拟 30 个不同轮次且始终不调用标题工具，提醒只出现在第 2、4、10 轮；第 11～30 轮无提醒，最终完成观测数为 0，也没有待处理记录。
- 第 10 轮的提示只要求项目、工作类型、对象或目的发生实质变化时改名，没有要求补齐此前一直未规范化的标题。因此前两个节点漏执行后，主题不变的对话还可能在最后节点跳过。
- `PostToolUse` 仅记录匹配的工具调用已完成，不读取响应确认改名成功。用带错误结果的合成事件调用观测函数，仍会记录完成；这符合原版对“完成观测”的定义，不能将该字段解释为成功次数。[官方 Hook 语义](https://learn.chatgpt.com/docs/hooks#posttooluse)

上述实验已证明原版存在漏执行后的恢复缺口，能够解释“继续聊很多轮仍不改名”。截图各条对话具体属于未触发、模型跳过、回合中断还是工具失败，本次未逐条取得证据；不把机制复现写成每条对话的确定根因。另有待核实的工具名适配点：插件只匹配 `mcp__codex_app__set_thread_title`，当前代码模式暴露的是 `codex_app__set_thread_title`；展示名差异不足以证明真实 Hook 事件漏记。

建议保留正常的第 2/4/10 轮节奏，增加首次改名未完成时的有限重试和明确失败反馈，并让最终节点兜底处理不合格式的标题；成功判断必须依据真实工具回执。已有漏改对话需要通过原生工具单次补齐。本次仅完成诊断和当前对话的标题写入，没有改动、重装插件或重启服务。

## 维护与退出

查看安装状态：`codex plugin list --marketplace codex-task-title-organizer --json`。两边都可以运行以下命令卸载本插件：

```bash
codex plugin remove codex-task-title-organizer@codex-task-title-organizer
```

卸载不自动恢复已经改过的标题。以后升级前先检查原版试用反馈；本机市场是本地 checkout，需要先更新其上游源码，不能假定本地市场刷新会自动执行 Git 拉取。设备身份与访问方式见[设备与访问](../infrastructure/devices-and-access.md)。
