---
type: Integration Note
title: Codex 对话标题插件原版试用
description: 恢复标题插件在本机与 Fayu 开发机的原版安装、验证范围和先使用再个性化的决定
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
---

# Codex 对话标题插件原版试用

2026-10-10，汤少坤要求完整接入调研中的第一个项目 `znbsf/codex-task-title-organizer`，同时接入 Fayu 开发机。明确采用原版先用一段时间，从使用感受中判断需要哪些个性化，不先按 Jarvis 的设想简化或重写规则。本次没有约定试用结束日期，也没有创建定期维护任务。[本人要求](conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b)

## 已安装范围

两边 Codex CLI 均为 `0.156.0`，插件 ID 均为 `codex-task-title-organizer@codex-task-title-organizer`，版本为 `0.5.0+codex.20260902073352`，对应上游提交 `50ee5fdeced03abe7a18da5db06aaf6e525d8739`。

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

## 维护与退出

查看安装状态：`codex plugin list --marketplace codex-task-title-organizer --json`。两边都可以运行以下命令卸载本插件：

```bash
codex plugin remove codex-task-title-organizer@codex-task-title-organizer
```

卸载不自动恢复已经改过的标题。以后升级前先检查原版试用反馈；本机市场是本地 checkout，需要先更新其上游源码，不能假定本地市场刷新会自动执行 Git 拉取。设备身份与访问方式见[设备与访问](../infrastructure/devices-and-access.md)。
