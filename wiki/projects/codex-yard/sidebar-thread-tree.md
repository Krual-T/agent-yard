---
type: Engineering Note
title: Yard 侧边对话归入父对话
description: 侧边对话自动挂入左侧父对话；0.169.1附属会话接口已隔离验证，现用0.164仍需适配
tags: [codex-yard, app-server, sidebar, side-chat]
status: draft
sources:
- id: requirement-20261118
  resource: conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577
  author: human:tang-shaokun
  title: 要求侧边对话自动出现在左侧列表的父对话内，父对话像目录，并核对App Server接口和数据结构
- id: official-app-server
  resource: https://developers.openai.com/codex/app-server/
  author: organization:openai
  title: App Server的fork、列表、父子筛选和实验协议说明
- id: protocol-comparison
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-api-20261118/schema-comparison.json
  author: agent:jarvis
  title: 三个实际CLI版本生成协议的字段对照，另对比稳定与实验输出
- id: isolated-probe
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-api-20261118/probe-result.json
  author: agent:jarvis
  title: 独立0.169.1后端验证附属关系、隐藏、查询和重启恢复
- id: pinned-ui
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/vendor/codex-app/26.1013.40934/webview/assets/app-initial-a68277f60b93.js
  author: organization:openai
  title: 固定界面的侧边对话创建与关闭逻辑，通过普通shell静态检索核对
generated:
  by: agent:jarvis
---

# Yard 侧边对话归入父对话

2026-11-18，本人要求侧边对话自动挂到左侧列表的父对话下面，父对话可以像目录一样容纳子对话；本轮先核对Codex App Server是否提供对应接口与数据结构。

**核验结论：0.169.1的实验协议提供持久附属会话，适合承载这项关系；Yard当前运行的0.164.0有分支来源字段，可用于客户端组织分支树。展开、收起和子项导航由Yard呈现。产品实现尚未调整。**

## 版本与字段

核对ThinkPad本机实际进程：Yard共享后端PID 1870678为`0.164.0`，桌面App进程PID 2112686随包后端为`0.163.0-alpha.10.2`；命令行已安装`0.169.1`。进程与版本是本轮查询时的状态。

通过各版本的`app-server generate-ts --experimental --out <临时目录>`生成协议。0.164.0从已有npm离线缓存提取，未升级安装。对0.164.0和0.169.1另生成稳定输出核对实验字段。

| 能力 | App随包0.163 alpha / Yard现用0.164.0 | 本机CLI 0.169.1 |
| --- | --- | --- |
| `thread/fork`与`Thread.forkedFromId` | 有 | 有 |
| `thread/fork.params.attachToSource` | 无 | 有，实验字段 |
| `Thread.attachedToThreadId` | 无 | 有，实验字段 |
| `thread/list.params.attachedToThreadId` | 无 | 有，实验字段 |
| `thread/list.params.includeAttachedThreads` | 无 | 有，供标题搜索包含附属会话 |
| `Thread.parentThreadId` | 有，仅表示subagent父线程 | 同左 |
| `thread/list.params.parentThreadId / ancestorThreadId` | 有，实验筛选，查询spawn关系 | 同左 |

`forkedFromId`记录复制历史的来源；`attachedToThreadId`记录持久附属归属，二者语义独立。`parentThreadId`查询subagent的spawn关系。本轮附属子对话的`parentThreadId`为`null`，用该筛选查询不到附属子对话。树形归属应读取对应关系字段。

## 可复用的调用

连接时设置`initialize.params.capabilities.experimentalApi = true`。对已经保存历史、采用`paginated`存储的父对话：

```json
{"id": 1, "method": "thread/fork", "params": {"threadId": "父对话ID", "attachToSource": true, "ephemeral": false, "excludeTurns": true}}
```

响应的`thread`包含`id`、`forkedFromId`、`attachedToThreadId`和`ephemeral: false`。展开父节点时分页查询：

```json
{"id": 2, "method": "thread/list", "params": {"attachedToThreadId": "父对话ID"}}
```

普通`thread/list`隐藏附属会话；按`attachedToThreadId`可以查到尚无新消息的附属子对话。`thread/started`提供新会话元数据，可供界面增量更新。

0.169.1生成协议的注释约定：`attachToSource`要求本地存储、paginated来源，与`ephemeral: true`及`deferGoalContinuation`不兼容；存在附属会话时阻止删除来源。刚`thread/start`、尚无保存历史的空父会话直接fork，本轮返回`no rollout found`。现有请求结构未提供直接修改已有会话附属父节点的字段。

## 现有界面与验证范围

固定界面`26.1013.40934`的创建函数`Uyl`向fork路径传入`ephemeral: true`、`sideConversation: true`；侧边关系另由界面状态维护。关闭路径调用`vbl`丢弃缓存，并有无法恢复的确认文案。持久附属会话接入需要同时处理创建参数、左侧父子展示与关闭交互，确保关闭面板后可以从列表回查。

隔离CLI 0.169.1使用独立配置和可丢弃数据，复用项目的本机脚本Responses fixture生成一轮历史，未请求外部模型。以下五项通过：持久附属子对话创建；普通列表显示父对话且隐藏附属子对话；按附属父ID查询；spawn筛选与附属关系分别生效；重启后`thread/read`及附属列表恢复关系。重启后历史分页另查回一轮。首次探针对刚启动、历史尚在写入的会话调用分页曾返回`list_turns is not supported yet`，最终探针先等待线程空闲；写入过程中的分页行为未进一步评估。

本轮完成协议、固定界面静态核对和隔离接口验证。Yard界面接入、旧侧边对话处理、后端版本升级和正式部署均待后续任务；升级时还需验证Yard已有功能。
