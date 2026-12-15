---
type: Engineering Note
title: Yard 侧边对话与 Summary
description: 11月26日23:48正式8765已部署54774d0e：Outputs默认预览5项，超过显示Show more剩余数；GitHub main与CI同步完成
tags: [codex-yard, app-server, sidebar, side-chat]
status: draft
sources:
- id: summary-outputs-requirement-20261126
  resource: conversation://codex/01a2187c-2f50-72e0-93f5-4e9d6bd98cbb
  author: human:tang-shaokun
  title: 要求Summary的Outputs超过5项显示Show more及具体数量，并部署和同步GitHub
- id: summary-outputs-verification-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/verification/report.json
  author: agent:jarvis
  title: 隐藏App安装与个人Codex配置后，真实CLI0.172.0通过六组Outputs浏览器检查，类型检查和561项测试通过
- id: summary-outputs-deployment-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署54774d0e，保留共享daemon、定时任务、通知与原转发，HTTP及HTTPS资源核对通过
- id: summary-outputs-online-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS前端配合隔离CLI0.172.0与临时文件接口完成六组验收，页面异常为0
- id: summary-outputs-github-20261126
  resource: https://github.com/Krual-T/codex-yard/commit/48b24d6e04939f12b73ac7fe364607abedc448ad
  author: agent:jarvis
  title: 独立Yard仓库main发布五项Outputs预览，公开目录树与本地模块一致
- id: native-sidechat-deployment-authorization-20261126
  resource: conversation://codex/01a213b4-5312-7153-9aed-c084759aaab7
  author: human:tang-shaokun
  title: 本人明确要求部署原生侧聊身份与首条消息命名修复
- id: native-sidechat-deployment-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765发布c318fc79，保留共享0.169.1后端、调度配置、通知订阅与转发状态
- id: native-sidechat-online-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS验证首消息标题、身份入历史、原生工具改名与关闭刷新恢复；拦截模型发送并归档验收对话
- id: native-title-flow-requirement-20261126
  resource: conversation://codex/01a213b4-5312-7153-9aed-c084759aaab7
  author: human:tang-shaokun
  title: 确认按原生侧聊方式修复，首条发送消息直接作为初始抬头，后续由模型自行重命名
- id: native-sidechat-verification-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/verification.json
  author: agent:jarvis
  title: 屏蔽桌面App与个人Codex配置后通过561项测试、三轮界面生命周期及18次侧聊模型请求身份检查
- id: identity-feedback-20261126
  resource: conversation://codex/01a213b4-5312-7153-9aed-c084759aaab7
  author: human:tang-shaokun
  title: 反馈侧边聊天似乎不知道自己的身份，要求核对与官方接入的差异
- id: identity-request-probe-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-identity-20261126/result.json
  author: agent:jarvis
  title: 两个真实CLI的fork、热恢复和冷恢复模型请求对照
- id: identity-injection-probe-20261126
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-identity-20261126/injected-result.json
  author: agent:jarvis
  title: 原生thread/inject_items注入侧聊身份和边界后，两版本六次模型请求均保留说明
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
- id: summary-ui-requirement
  resource: conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577
  author: human:tang-shaokun
  title: 本人要求移除左侧对话展开按钮、保持原样，并将侧边对话放入右上角Summary
- id: summary-ui-implementation
  resource: git://lifekernel/f20332d2/projects/codex-yard/src/native/sidechat-thread-view.tsx
  author: agent:jarvis
  title: 复用原生Summary区块与列表，移除左侧包装及展开状态
- id: summary-ui-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/verification.json
  author: agent:jarvis
  title: 干净归档在App与个人配置不可见环境通过345项测试、侧边对话、侧栏和真实CLI历史验收
- id: summary-ui-deployment
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 17时12分正式8765更新为f20332d2，保留共享后端、通知和原转发
- id: summary-ui-online-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS验证Summary创建、关闭重开、刷新、父对话导航及800px显示
- id: native-summary-correction
  resource: conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577
  author: human:tang-shaokun
  title: 删除重复的侧边对话区块，沿用原生英文Side chats和Sources样式，点击在右侧打开，并考虑侧边对话的名称
- id: native-summary-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/verification.json
  author: agent:jarvis
  title: 原生区块与右侧重开修订的干净归档验收记录
- id: native-summary-deployment
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 19时10分正式8765更新为4dcd2295，保留共享后端、通知与已有转发
- id: native-summary-online-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS确认单一原生区块、右侧打开、父对话保留、刷新和800px显示
- id: self-title-requirement
  resource: conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577
  author: human:tang-shaokun
  title: 本人认可样式，并要求给侧边对话重命名工具，让其自主改名
- id: self-title-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/verification.json
  author: agent:jarvis
  title: 干净源码屏蔽桌面App与个人配置后通过347项测试、模型发出改名调用及历史回归
- id: self-title-deployment
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 20时45分正式8765更新为3096b160，保留后端、通知与原转发
- id: self-title-online-validation
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS通过真实MCP工具给调用的侧边对话改名，父标题保留，Summary和右侧标签更新
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:44+08:00"
---

# Yard 侧边对话与 Summary

2026-11-18，本人最初要求侧边对话挂到左侧父对话下面，像目录一样容纳子对话，并要求开发、部署。首版上线后，本人根据截图明确调整：移除每条对话前的展开按钮，左侧保持原样，把侧边对话放进右上角 Summary。

本人随后指出 Summary 出现两个侧边对话区块，要求只保留原生 `Side chats`，整体样式跟随 `Sources`，文案跟随界面语言；有侧边对话时才显示，点击后在右侧打开，主区域保留父对话，并要求考虑侧边对话的命名。

本人认可调整后的样式，随后要求给侧边对话提供重命名工具，让它能自主改名。

**2026-11-18 20:45，正式 8765 已部署 `3096b160`，347 项测试、独立界面与正式 HTTPS 验收通过。侧边智能体复用现有改名工具，新建时明确引导它在主题清楚后自主命名，并优先采用用户指定的名称。Summary 继续只保留一处原生 `Side chats`，点击在右侧打开，主区保留父对话；关闭、刷新和重启后的关系、历史与任务仍由 0.169.1 App Server 保存。**

## Outputs 五项预览（2026-11-26）

本人要求右上角 Summary 的 Outputs 默认最多显示5项，超过后显示 `Show more (剩余数量)`，完成后部署并同步最新代码到GitHub。现有组件已经按剩余项数生成按钮，原来的默认显示上限为50；本次只将 `src/workspace/outputs.tsx` 的初始上限从50改为5，沿用已有展开行为。

实现提交 `54774d0e` 已合入本地 `main`。屏蔽桌面App与个人Codex配置后，类型检查及561项测试通过；独立真实CLI `0.172.0` 配合本机脚本响应通过六组浏览器检查：5项无按钮、6项显示 `Show more (1)`、展开并预览隐藏文件、展开后继续接收产出、刷新恢复5项、390px窄屏与键盘操作。页面异常为0。

独立GitHub `main` 已发布 `48b24d6e`，目录树与上述Yard模块一致，[CI通过](https://github.com/Krual-T/codex-yard/actions/runs/45852040568)。23:48，待定时任务完成后，正式8765从 `ffde6cb2` 更新至 `54774d0e`，网页进程为2280137。共享CLI `0.169.1` 后端PID 2220244保持不变，4个定时任务及25条运行记录、通知订阅和3条转发规则的运行状态均保留。本机HTTP与正式HTTPS共12项静态资源逐字节匹配验收产物；部署回执、前后业务快照和回退来源保存在 `.local/summary-outputs-20261126/deployment/`。正式HTTPS加载发布的前端资源，浏览器内将API与WebSocket接到独立CLI `0.172.0` 和临时文件接口，重复上述六组界面检查全部通过，页面异常为0；此项检查的后端为隔离夹具，正式共享后端仍为 `0.169.1`。刷新已有Yard页面后运行新代码。

## 侧聊身份排查（2026-11-26）

本人反馈侧聊似乎不知道自己是侧聊。本轮确认 ThinkPad 正式 8765 使用 React 工作区（`AGENTS_SOURCE_WORKSPACE=1`），实际共享后端为 CLI `0.169.1`；运行源码中的指令与当前 `main` 一致。

定位到两层问题：

- **React 创建入口漏掉官方角色说明。** 固定参考 App `26.1013.40934` 的 `Uyl` 在 fork 时拼接通用开发者指令和 `Gyl` 侧聊指令。后者明确侧聊身份、父历史只作参考、不要继续父任务、修改工作区须由用户在侧聊明确提出，并限制子智能体操作。Yard 的 `src/workspace/host.ts:forkSidechat` 仅传 `savedSidechatInstructions`，内容为保存历史和命名约定。旧参考界面的 TypeScript 适配仍保留 `Gyl`，这项遗漏发生在 React 入口。
- **已测试后端的 fork 覆盖没有进入模型历史。** 使用独立临时 `CODEX_HOME`、合成父对话和本机 Responses 服务，对真实 CLI `0.169.1`、`0.172.0` 抓取请求。每版测试 Yard 指令的持久 fork、补齐官方说明的持久 fork，以及官方形式的临时 fork。七次侧聊模型请求均保留父指令和父历史，缺少传入的侧聊指令，覆盖首轮、热恢复及持久会话冷恢复。检查范围包括完整请求，未发现指令出现在其他字段；没有请求外部模型。`attachedToThreadId` 保存的界面归属不会自动成为模型能读懂的身份说明。

已验证的修法方向：保留原生持久附属关系、保存与命名约定，在创建后、首条用户消息前，通过 `thread/inject_items` 追加官方侧聊开发者说明和明确的父历史边界。两版 CLI 各验证首轮、热恢复、重启后的冷恢复，六次实际模型请求都保留了注入内容。Yard 的现有写方法允许该原生接口，无需另建协议或关系存储。

排查阶段先交付诊断与协议实验，随后按本人确认进入下述实现阶段。可复现实验脚本与请求产物位于上述两个来源所在目录。历史347项与自主命名验证使用脚本化模型响应，未检查侧聊身份指令是否到达模型，因此保留其原验证范围。

## 原生身份修复与首条消息命名（2026-11-26）

本人确认按原生侧聊方式修复，并明确命名流程：发送的首条消息先成为侧聊抬头，后续由模型根据话题重命名，与普通聊天保持一致。

实现已恢复完整官方侧聊说明，并通过原生 `thread/inject_items` 在首发前写入开发者说明和父历史边界，覆盖 React 与固定参考界面的创建入口。边界进入模型历史，界面中不显示为用户消息。React 首次创建子聊后直接调用 `thread/name/set`，用首条消息的首行、最多240个字符初始化标题；只发附件时使用第一个附件名。实测 fork 会继承父标题，因此初始化按首次创建触发。失败后重试复用原来的子聊并保留后续用户或模型改名，右侧标签与 Summary 同步使用保存的标题。

在屏蔽 `/usr/lib/chatgpt` 和个人 `.codex` 的独立环境中，类型检查、构建与561项测试全部通过。真实 CLI `0.169.1` 和 `0.172.0` 的 React 工作区，以及 `0.169.1` 的固定参考界面均通过生命周期验收：18次侧聊模型请求保留身份与边界；首条消息标题、模型发出改名调用、关闭重开、嵌套侧聊后台改名及后端重启后再次改名均通过。首发失败重试保留用户改名的界面检查也通过。模型响应来自本机脚本化 Responses 服务，验证范围为协议、指令到达与界面生命周期；真实模型的遵循体验在实际使用中检查。

实现提交 `2869e92c` 已通过 `1cf6b455` 集成到本地 `main`，验收产物见来源 `native-sidechat-verification-20261126`。使用与复现入口见[项目说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/sidechat-threads.md)。

**2026-11-26 10:41，本人要求部署后，正式8765从 `49f0f2fb` 更新为 `c318fc79`，网页服务PID为1852429。刷新页面后，新建侧聊按上述身份与命名流程运行；已有侧聊没有批量补写或改名。** 共享App Server PID 2220244、CLI `0.169.1` 保持运行，4个定时任务配置及24条运行记录保持一致，2台设备的通知密钥和订阅保留，3条原有转发规则均保持停止。本机HTTP与正式HTTPS的12项静态资源检查通过，发布源目录和回退入口记录在来源 `native-sidechat-deployment-20261126`。

正式HTTPS通过独立浏览器验证：首发创建一个持久子聊、首条消息成为保存的标题、完整开发者身份与父历史边界写入原生历史，MCP改名工具省略 `threadId` 时只修改调用它的子聊，标签与Summary同步且父标题保留；关闭重开和刷新后标题与附属关系保留。这轮线上验收拦截了实际模型发送，检查范围为生产界面、持久化与真实工具调用；此前18次脚本模型请求的检查结果保留原范围。两个验收用父子对话已归档，页面异常与清理错误均为0，详见来源 `native-sidechat-online-20261126`。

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

响应的`thread`包含`id`、`forkedFromId`、`attachedToThreadId`和`ephemeral: false`。打开当前对话的 Summary 时分页查询：

```json
{"id": 2, "method": "thread/list", "params": {"attachedToThreadId": "父对话ID"}}
```

普通`thread/list`隐藏附属会话；按`attachedToThreadId`可以查到尚无新消息的附属子对话。`thread/started`提供新会话元数据，可供界面增量更新。

0.169.1生成协议的注释约定：`attachToSource`要求本地存储、paginated来源，与`ephemeral: true`及`deferGoalContinuation`不兼容；存在附属会话时阻止删除来源。刚`thread/start`、尚无保存历史的空父会话直接fork，本轮返回`no rollout found`。现有请求结构未提供直接修改已有会话附属父节点的字段。

## 实现与验证

固定界面 `26.1013.40934` 原来创建 `ephemeral: true` 的侧边对话，关闭路径会丢弃缓存并中断任务。自有 TypeScript 适配将新建本机与 SSH 侧边对话改为持久附属，原生 fork 参数构建、关闭回收和提示文案同时调整；上游 vendor 原文件保持原样。

当前实现直接向原生 `Side chats` 提供保存的子对话数据，复用原有区块、行、图标、状态和折叠样式；没有另加区块或左侧对话行。只有可见 Summary 读取当前父对话的直接子项，每页 50 条，按页补齐后使用原生列表展开。当前标签与保存的子对话按 ID 合并，每项只显示一次。点击现有项聚焦右侧标签；关闭的子对话通过原生侧边标签生命周期恢复，不再创建 fork，主对话路由保持父对话。

空白侧边对话显示本地化的 `Side chat` 或编号默认名；首条消息后沿用原生内容标题生成和持久化流程。上一版创建时把默认标签写成固定名称，覆盖了原生命名的触发条件，本轮移除该写入。已有默认名使用当前标签的内容标题或消息预览，自定义标题优先；不批量改写旧历史或名称。

本机侧边对话已经挂载 Yard 常驻宿主的 `codex_app.set_thread_title`，无需新增工具或服务。新建指令允许按当前侧边话题自主起名、沿用用户命名约定，并优先采用用户明确指定的名称；省略 `threadId` 时，由真实调用者上下文定位到当前子对话。已有侧边对话可以直接要求其改名，保存后 Summary 与右侧标签同步更新。SSH 侧边对话仍使用执行主机已有的工具配置，本轮没有在远端安装工具。

父子关系、消息和任务由 App Server 保存，Yard 不增加持久关系表。固定旧界面会丢弃新字段，因此原始协议回复先投影 `attachedToThreadId`，避免刷新后子项重复进入顶层。

旧后端在实际 fork 前显示升级提示。已有临时侧边对话和云端侧边对话沿用原生命周期；此次没有提供已有对话迁移或换父目录。

隔离CLI 0.169.1使用独立配置和可丢弃数据，复用项目的本机脚本Responses fixture生成一轮历史，未请求外部模型。以下五项通过：持久附属子对话创建；普通列表显示父对话且隐藏附属子对话；按附属父ID查询；spawn筛选与附属关系分别生效；重启后`thread/read`及附属列表恢复关系。重启后历史分页另查回一轮。首次探针对刚启动、历史尚在写入的会话调用分页曾返回`list_turns is not supported yet`，最终探针先等待线程空闲；写入过程中的分页行为未进一步评估。

首版真实 CLI `0.169.1`、独立 `CODEX_HOME`、本地 Responses 服务和 Chromium 已验证真实创建入口、键盘展开、按需查询、原生改名、关闭与重开、刷新后无顶层重复、800px 布局、嵌套子对话、关闭运行面板后继续完成，以及 Yard 和 App Server 全部重启后的关系与消息恢复。页面异常为 0，模型请求均由本机测试服务处理。

代码 `23ff3a6c` 的干净 Git 归档，在 App 安装目录和个人 Codex 配置不可见的环境里通过类型检查、339 项普通测试、上述侧边对话流程、侧栏开合及真实 CLI 历史回归。侧栏回归覆盖草稿与滚动位置保留、连点反转、拖动宽度、键盘操作、800/402px 和减少动态效果设置；历史回归确认分页、工具输出按需读取、立即显示发送消息、运行中对话重入与最终回复。三组界面验收页面异常均为 0。

同步主分支的首屏图标与预热生命周期修复后，`f2c74b2b` 的干净归档再次通过类型检查、345 项测试和全部侧边对话流程。[完整证据](../../../projects/codex-yard/.local/sidechat-threads-20261118/verification.json)与[重启恢复后的界面](../../../projects/codex-yard/.local/sidechat-threads-20261118/merged-sidechat/05-restarted.png)保存在忽略目录。

实现与命令见[项目说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/sidechat-threads.md)。

## 首版部署（2026-11-18 13:54）

本人要求“部署”后，正式 8765 从 `8fa87889` 更新为本功能验收通过的 `93c5df16`，运行进程为 PID 2379572。共享 App Server 的 PID 2220244 与 CLI `0.169.1` 保留，调度器正常，通知密钥和两台设备的订阅设置保持一致；小新原先开启的蓝藻标注转发恢复运行，Pad6 的停止状态保留。

本机 HTTP、Tailscale HTTPS 及新版资源均返回 200。通过正式 HTTPS 页面，在专属测试父对话中点击真实“侧边聊天”入口，确认自动创建持久子项并展开父项；关闭后重开、整页刷新和 800px 布局均通过，子项没有重复进入顶层。页面异常、模型轮次和清理错误均为 0，测试对话已归档。

刷新 Yard 即可使用。部署固定来源与回退入口见[部署记录](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/deployment-result.json)，[线上验收](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-result.json)及[父子列表截图](../../../projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-parent-tree.png)保存在忽略目录。旧临时侧边对话继续沿用原生命周期。


## Summary 调整与部署（2026-11-18 17:12）

`f20332d2` 的干净 Git 归档在 `/usr/lib/chatgpt` 与个人 `.codex` 配置不可见的环境中，通过类型检查、345 项普通测试、真实 0.169.1 侧边对话生命周期、侧栏开合及 CLI 历史回归。验证覆盖隐藏 Summary 时按需读取、原生改名与归档、关闭重开、刷新、父对话导航、800px 弹出面板、嵌套、后台任务完成，以及 Yard 和 App Server 重启恢复。三组界面异常均为 0。[完整证据](../../../projects/codex-yard/.local/sidechat-summary-20261118/verification.json)。

正式 8765 从 `a06e4d0f` 更新为 `f20332d2`，资源命名空间为 `web-renderer-v30`。共享 App Server PID 2220244、CLI 0.169.1、通知密钥与设备订阅保留，小新原先运行的蓝藻转发恢复，Pad6 保持停止。网页服务 PID 为 2481595，本机 HTTP 与正式 HTTPS 资源均返回 200。

正式 HTTPS 的实际侧边聊天入口已验证保存到 Summary、关闭重开、刷新、返回父对话和 800px 显示，侧边子项没有重复进入左侧顶层；页面异常、外部模型轮次及清理错误均为 0，测试会话已归档。刷新 Yard 即可加载。证据见[部署记录](../../../projects/codex-yard/.local/sidechat-summary-20261118/deployment/deployment-result.json)与[线上验收](../../../projects/codex-yard/.local/sidechat-summary-20261118/deployment/online-result.json)。

## 原生区块与右侧打开修订（2026-11-18 19:10）

17:12 版本额外添加的持久列表与原生当前标签列表并存，导致 Summary 显示两处侧边对话。本轮删除额外区块，将保存的子对话合入原生列表，统一去重和打开行为，保留与 `Sources` 一致的布局及原生国际化。恢复关闭的子对话时，使用原生项目目录回退，修复服务重启后因缺少子对话工作区状态而持续等待的问题。

`4dcd2295` 合并当日主分支的启动与侧栏改进后，干净 Git 归档在桌面 App 安装目录和个人 Codex 配置不可见的环境里，通过类型检查、347 项普通测试、真实 CLI 0.169.1 侧边对话生命周期、侧栏开合和历史回归。验证覆盖单一区块、内容与自定义标题、关闭重开、刷新、嵌套、后台任务和服务重启恢复；三组界面异常均为 0。[完整证据](../../../projects/codex-yard/.local/sidechat-summary-ui-20261118/verification.json)。

正式 8765 从 `92b3f9df` 更新为 `4dcd2295`，资源命名空间为 `web-renderer-v34`，网页服务 PID 为 2599208。共享 App Server PID 2220244、CLI 0.169.1、通知密钥和设备订阅保留；小新原先运行的蓝藻转发恢复，Pad6 保持停止。本机 HTTP、正式 HTTPS 和所需资源均返回 200。[部署记录](../../../projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/deployment-result.json)。

正式 HTTPS 使用真实侧边聊天入口，确认单一原生 `Side chats`、原生左侧行、自定义标题、关闭后从 Summary 在右侧重开、主区父对话不变、刷新恢复与 800px 布局。页面异常、模型轮次和清理错误均为 0，测试对话已归档。刷新 Yard 即可使用。[线上验收](../../../projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/online-result.json)。

## 自主命名与部署（2026-11-18 20:45）

`3096b160` 的干净 Git 归档，在桌面 App 安装目录和个人 Codex 配置不可见的环境里，通过类型检查、347 项普通测试、真实 CLI 0.169.1 侧边对话生命周期及历史回归。本地 Responses 测试服务发出三次真实 MCP 改名调用，覆盖新建、关闭运行面板后继续改名、Yard 与 App Server 重启后再次改名；均省略目标 ID，确认改名作用于发起调用的子对话、父标题保留、工具成功结果返回并更新 Summary。页面异常为 0，没有外部模型请求。[完整证据](../../../projects/codex-yard/.local/sidechat-self-title-20261118/verification.json)。

正式 8765 从 `4dcd2295` 更新为 `3096b160`，资源命名空间为 `web-renderer-v36`，网页服务 PID 为 2658121，同时包含 main 已交付的首轮菜单、HTML 模式与卡片动效。共享 App Server PID 2220244、CLI 0.169.1、通知密钥和设备订阅保留；小新原先运行的蓝藻转发恢复，Pad6 保持停止。本机 HTTP、正式 HTTPS 和所需资源均返回 200。[部署记录](../../../projects/codex-yard/.local/sidechat-self-title-20261118/deployment/deployment-result.json)。

正式 HTTPS 页面通过真实 `mcpServer/tool/call`，使用测试子对话的调用者元数据、仅传 `title`，确认只给该侧边对话改名，Summary 和右侧标签随即更新，关闭重开、刷新与 800px 显示正常。此项直接调用已部署工具，未启动模型轮次；页面异常和清理错误均为 0，测试对话已归档。新建侧边对话读取自主命名引导；已有对话继续使用原挂载工具，可直接要求它改名。[线上验收](../../../projects/codex-yard/.local/sidechat-self-title-20261118/deployment/online-result.json)。
