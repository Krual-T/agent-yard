---
type: Note
title: Codex Yard 独立定时任务
description: 11月21日日程已迁入React并部署8765，切换不再刷新；四项任务继续启用，原时间表和19条历史保留
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
- id: scheduled-tasks-live-verification-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/deployment/live-verification.json
  author: agent:jarvis
  title: 正式版本、四项项目引用迁移、原时间表和19条历史保留的线上验收
- id: scheduled-tasks-repair-20261121
  resource: git://lifekernel/b2ecf4e1/projects/codex-yard/src/native/automations.ts
  author: agent:jarvis
  title: 恢复Scheduled入口、旧项目引用与供应商模型路由
- id: scheduled-tasks-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/validation.json
  author: agent:jarvis
  title: 合并后436项测试、新版页面及无App的实际CLI调度验收
- id: scheduled-tasks-diagnosis-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/diagnosis.json
  author: agent:jarvis
  title: 正式任务数据库与后端项目旧ID映射的只读核查
- id: original-record-1
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md
  author: project:lifekernel
---

# Codex Yard 独立定时任务

相关入口：[Codex Yard（原 AgentWorkbench）](/archive/records/semantic/entities/projects/agent-task-workbench.md)。

## Scheduled页面迁移（2026-11-21）

本人随后反馈点击Scheduled入口会刷新页面，并要求设置等页面统一新版。日程已随设置、插件和技能迁入React工作区，切换入口、前进和后退均保留同一页面与聊天草稿；任务读写继续复用Yard独立调度服务。代码、页面和真实CLI验收结果见[日程、设置和插件迁移记录](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#日程设置和插件迁入react工作区2026-11-21)。11月21日12:38（北京时间）正式8765已更新至`369c3a46`，线上确认切换页面不重新加载；部署前后逐项回读，四项任务定义和19条历史均保持原样，未手动补跑。

## 新前端后的入口与执行故障（2026-11-21）

本人反馈换新前端后定时任务似乎消失。只读核查确认正式8765的调度器仍运行，日、周、月、年四项复盘任务均为`ACTIVE`，数据仍在`projects/agents-workbench/.local/automations.sqlite`。新版React侧栏漏了`Scheduled`入口，命令搜索和`/?initialRoute=%2Fautomations`仍可进入原任务页面。

初次核查时，四项任务仍以LifeKernel目录路径作为项目ID；项目迁到app-server后使用UUID，后端`yard.legacyProjectIds`保留了旧路径映射，调度器却未读取这份映射。11月18、19、20日23:30的每日准备，以及21日10:00的周报，均在创建会话前失败，错误为“项目已移除，未启动会话”。最近一次成功的每日准备在11月17日23:30。

修复提交`b2ecf4e1`恢复侧栏入口，并复用后端旧ID映射更新任务引用，保留原任务ID、周期起点、下次时间、提示词、模型和运行历史。缺少映射的已删除项目继续显示失败。实际CLI页面验收还发现供应商选择器保存的`yard-model:`标识未接入定时执行，已让这类任务复用现有模型路由；原任务的普通模型名继续继承后端配置。

修复同步手机输入及侧栏状态改动后，通过类型检查、436项普通测试，以及新版界面的任务创建、执行、暂停、结果核查解除和聊天草稿保留。屏蔽App安装目录、使用实际CLI`0.169.1`和本机脚本模型服务，已通过无网页到期触发、重启去重、收件回执共享、审批恢复，以及从页面创建、执行并暂停使用供应商模型的任务的七项验收。干净导出的合并源码已在无App环境安装依赖、构建并再次通过新版页面验收。验证记录保存在`projects/codex-yard/.local/scheduled-tasks-repair-20261121/`；未调用个人模型账户。

本人随后明确要求“部署”。核对发现修复已随手机通知合并版本于11月21日10:56上线，正式8765运行`main@e56750b0`、网页进程157340、共享CLI`0.169.1`。11:01完成线上验收：实际运行源码包含本次修复，HTTP及Tailscale HTTPS均提供新版入口资源，调度器运行且无诊断错误。通过正式任务列表将四项旧项目引用迁到后端已有映射的UUID；SQLite备份及迁移后回读确认，原任务ID、启用状态、时间表、提示词、模型和全部19条运行历史保留。本轮没有另行重启服务或手动补跑。

验收时的下次时间均为北京时间：每日准备11月21日23:30，周报11月28日10:00，月报12月1日11:00，年报2027年1月2日12:00。过去失败的记录继续保留；任务管理入口为正式Yard侧栏的`Scheduled`。

## 独立定时任务（2026-11-06）

本人明确要求 Codex App 没运行也能使用 Yard 的定时任务，强调“就是独立的”。实现边界为：Yard 的常驻 Node 服务独立保存、检查和执行任务，使用 Codex CLI 后端创建会话；浏览器和 App 都关闭时仍运行。定时服务不读取 App 的 automation TOML 或 SQLite，也不自动导入旧任务。机器和 Yard 服务仍需运行。

源码提交 `ae3cb7b1` 保留原 Scheduled 页面，补齐创建、编辑、暂停、恢复、立即执行和运行记录；支持现有本机、SSH 项目及无项目会话。服务恢复后将同一任务的漏跑合并为一次，使用持久记录和用户消息 ID 恢复已发出的轮次，不自动重发结果不明的写请求。原记录下提供核查解除操作；异步进度回读不会覆盖用户的已读、归档或解除结果。权限继承后端配置，需要审批时等待用户进入会话处理。具体实现与限制见[独立调度设计](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/scheduled-tasks.md)。

类型检查、182 项测试和独立审阅通过。固定 UI `26.1013.40934` 已验证创建、执行、暂停、进入会话，以及紧凑行和完整结果卡片中的异常核查解除。实际 CLI `0.164.0` 使用隔离配置和本机脚本模型提供方，验证无浏览器到期触发、重启不重发、后台审批等待与后来连接回放。干净导出该提交、重新安装依赖与构建，并屏蔽服务端 App 安装目录后，以上 CLI 与原页面验收再次通过。隔离验收未使用个人模型账户或发送复盘通知。私人验收与切换记录保存在主工作区的 `projects/codex-yard/.local/independent-scheduling-20261106/`。

本人明确回复“现在切换并启用”后，11月6日16:30（北京时间）正式8765更新为 LifeKernel `main@4d1eacd2`，网页进程3645353；共享 CLI daemon1870678的启动标识保持不变。沿用固定数据目录 `projects/agents-workbench/.local`，由 Yard 自己的 `automations.sqlite` 保存任务和运行记录。启动配置改为调用已安装的 Codex CLI 启动或复用 daemon。HTTP、Tailscale HTTPS、新资源和 `scheduler.running=true` 均验证通过。

旧 App 四项复盘任务已在原 TOML 与数据库中暂停；Yard 已按本人周期约定启用四项，并立即启动一次每日准备。任务定义、旧配置备份、ID映射、运行回执和服务回退源码记录保存在上述私人验收目录的 `deployment/`。正式浏览器连接可枚举页面，但本轮 DOM 和截图读取因浏览器工具报错未完成；原页面交互以此前干净环境验收为依据，本次线上验证覆盖服务与真实任务执行。复盘周期和本次准备结果以[周期复盘记录](/archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md#2026-11-06-核实调度停顿与-yard-缺口)为准。
