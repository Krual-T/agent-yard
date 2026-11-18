---
type: Engineering Note
title: Yard 侧边对话归入父对话
description: 11月18日已部署93c5df16：侧边对话持久归入可展开父项，支持嵌套和刷新恢复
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
- id: implementation
  resource: git://lifekernel/245f3212/projects/codex-yard/src/native/sidechat-thread-renderer.ts
  author: agent:jarvis
  title: 接入原生持久附属关系、父项展开和保留任务的关闭行为
- id: standalone-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/sidechat/result.json
  author: agent:jarvis
  title: 独立CLI与固定界面的侧边对话生命周期验收
- id: running-backend
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/running-backend.json
  author: agent:jarvis
  title: 2026年11月18日12时14分重新握手确认共享App Server已为0.169.1
- id: production-deployment
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 按本人部署指令发布93c5df16，保留共享后端、通知与已有转发
- id: production-ui-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS页面验证真实创建、关闭重开、刷新恢复与800px父子列表
generated:
  by: agent:jarvis
---

# Yard 侧边对话归入父对话

2026-11-18，本人要求侧边对话自动挂到左侧列表的父对话下面，父对话可以像目录一样容纳子对话；核对接口后，本人要求“开始开发”。

**2026-11-18 13:54，正式 8765 已部署 `93c5df16`。新侧边对话持久归入可展开父项，关系与历史使用 App Server 原生存储。关闭面板保留消息与运行任务，刷新和重启后可以重新打开；共享后端为 0.169.1。**

## 版本与字段

首次核验时，ThinkPad 的 Yard 共享后端 PID 1870678 为 `0.164.0`，桌面 App 随包后端为 `0.163.0-alpha.10.2`，命令行已安装 `0.169.1`。随后其他升级任务更新了共享后端；2026-11-18 12:14，通过实际控制 socket 重新握手，确认当前为 `0.169.1`。本次功能开发未重启共享服务。

通过各版本的`app-server generate-ts --experimental --out <临时目录>`生成协议。0.164.0从已有npm离线缓存提取，未升级安装。对0.164.0和0.169.1另生成稳定输出核对实验字段。

| 能力 | 旧App随包0.163 alpha / CLI 0.164.0 | CLI 0.169.1 |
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

## 实现与验证

固定界面 `26.1013.40934` 原来创建 `ephemeral: true` 的侧边对话，关闭路径会丢弃缓存并中断任务。自有 TypeScript 适配将新建本机与 SSH 侧边对话改为持久附属，原生 fork 参数构建、关闭回收和提示文案同时调整；上游 vendor 原文件保持原样。

左侧复用原生对话行的导航、改名、归档与已读控制，在 React 中添加展开按钮和嵌套子列表。初始侧栏不遍历子项；展开后按父 ID 每页读取 50 条，同一父项在项目区和最近区共享页面内存与请求。创建后自动展开，可继续嵌套。父子关系、消息和任务由 App Server 保存，Yard 不增加持久关系表。固定旧界面会丢弃新字段，因此原始协议回复先投影 `attachedToThreadId`，避免刷新后子项重复进入顶层。

旧后端在实际 fork 前显示升级提示。已有临时侧边对话和云端侧边对话沿用原生命周期；此次没有提供已有对话迁移或换父目录。

隔离CLI 0.169.1使用独立配置和可丢弃数据，复用项目的本机脚本Responses fixture生成一轮历史，未请求外部模型。以下五项通过：持久附属子对话创建；普通列表显示父对话且隐藏附属子对话；按附属父ID查询；spawn筛选与附属关系分别生效；重启后`thread/read`及附属列表恢复关系。重启后历史分页另查回一轮。首次探针对刚启动、历史尚在写入的会话调用分页曾返回`list_turns is not supported yet`，最终探针先等待线程空闲；写入过程中的分页行为未进一步评估。

真实 CLI `0.169.1`、独立 `CODEX_HOME`、本地 Responses 服务和 Chromium 已验证真实创建入口、键盘展开、按需查询、原生改名、关闭与重开、刷新后无顶层重复、800px 布局、嵌套子对话、关闭运行面板后继续完成，以及 Yard 和 App Server 全部重启后的关系与消息恢复。页面异常为 0，模型请求均由本机测试服务处理。

代码 `23ff3a6c` 的干净 Git 归档，在 App 安装目录和个人 Codex 配置不可见的环境里通过类型检查、339 项普通测试、上述侧边对话流程、侧栏开合及真实 CLI 历史回归。侧栏回归覆盖草稿与滚动位置保留、连点反转、拖动宽度、键盘操作、800/402px 和减少动态效果设置；历史回归确认分页、工具输出按需读取、立即显示发送消息、运行中对话重入与最终回复。三组界面验收页面异常均为 0。

同步主分支的首屏图标与预热生命周期修复后，`f2c74b2b` 的干净归档再次通过类型检查、345 项测试和全部侧边对话流程。[完整证据](../../../projects/codex-yard/.local/sidechat-threads-20261118/verification.json)与[重启恢复后的界面](../../../projects/codex-yard/.local/sidechat-threads-20261118/merged-sidechat/05-restarted.png)保存在忽略目录。

实现与命令见[项目说明](../../../projects/codex-yard/docs/sidechat-threads.md)。

## 正式部署（2026-11-18）

本人要求“部署”后，正式 8765 从 `8fa87889` 更新为本功能验收通过的 `93c5df16`，运行进程为 PID 2379572。共享 App Server 的 PID 2220244 与 CLI `0.169.1` 保留，调度器正常，通知密钥和两台设备的订阅设置保持一致；小新原先开启的蓝藻标注转发恢复运行，Pad6 的停止状态保留。

本机 HTTP、Tailscale HTTPS 及新版资源均返回 200。通过正式 HTTPS 页面，在不包含原对话历史的测试父对话中点击真实“侧边聊天”入口，确认自动创建持久子项并展开父项；关闭后重开、整页刷新和 800px 布局均通过，子项没有重复进入顶层。页面异常、模型轮次和清理错误均为 0，测试对话已归档。

刷新 Yard 即可使用。部署固定来源与回退入口见[部署记录](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/deployment-result.json)，[线上验收](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-result.json)及[父子列表截图](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-parent-tree.png)保存在忽略目录。旧临时侧边对话继续沿用原生命周期。
