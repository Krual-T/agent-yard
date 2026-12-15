---
type: Product Idea
title: Agent Yard
description: Agent Yard 是少坤为同时管理多个 Agent 而做的独立 Web 工作台，要求脱离 Codex App 运行并逐步实现界面 1:1 对齐。长期目标参照 DeepSeek Super-agent，首批事件来源是复盘时间和飞书交办，编排方案仍在设计中。
aliases:
- Codex Yard
- agent-yard
- AgentWorkbench
- AGENTS Web 工作台
- agentworkbench
- codex-yard
tags:
- agent
- codex
- task-dispatch
- product-discovery
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
  title: Agent Yard（重写前全文）
- resource: "/semantic/entities/infrastructure/dcf-xingyao-yard.md"
  title: "星曜 Yard 部署与兼容性排查"
- resource: "/semantic/entities/projects/codex-yard/thread-state-ownership.md"
  title: "Yard 状态归属与后端复用"
- resource: "/semantic/entities/projects/codex-yard/sidebar-thread-tree.md"
  title: "Yard 侧边对话与 Summary"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md"
  title: "Codex Yard 11月交互与宿主修复"
- resource: "/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md"
  title: "Yard 左侧边栏开合与过渡动画"
- resource: "/semantic/entities/projects/codex-yard/independent-scheduling.md"
  title: "Codex Yard 独立定时任务"
- resource: "/semantic/entities/projects/codex-yard/react-migration-2026-10.md"
  title: "Codex Yard 已停止的 React 迁移"
- resource: "/semantic/entities/projects/codex-yard/deployment-history-2026-10.md"
  title: "Codex Yard 10月部署与迁移历史"
- resource: "/semantic/entities/projects/codex-yard/history-recovery-empty-final.md"
  title: "Yard 收尾空回复导致重开正文缺失"
- resource: "/episodic/2026/10/21/days/reflection.md"
  title: "2026-10-21 本人复盘补充"
- resource: "/episodic/2026/10/21/investigations/codex-usage.md"
  title: "2026-10-21 Codex 使用变化：并发增加的表现与原因"
---

# Agent Yard

少坤同时跑多个 Agent 时，切来切去很难马上想起每个任务在做什么、进展到哪一步。Agent Yard（曾用名 AgentWorkbench、Codex Yard）从这个困难出发，用 Web 接入项目、历史和运行中的会话。少坤还关心任务多到看不过来时，怎样按角色和 Skill 分工，哪些事情需要人介入，成果怎样写才读得下去、验得清楚。

## 独立运行与界面对齐

Yard 在 LifeKernel 的 `projects/agent-yard/` 维护，正式实例的 `AGENTS_DATA_DIR` 已迁到模块内 `.local/data/`。旧工作台目录和 `codex-yard` 软链已移除。同步公开仓库时，直接 `git subtree split` 曾带入私有祖先，后来改用上一公开提交作唯一父节点，发布模块快照并核对可达历史。

少坤要求未安装或关闭 Codex App 时也能使用 Yard。CLI、模型提供方和功能所需的系统依赖仍要准备。网页与 App 可共用同一个 Codex daemon 和会话实例。独立运行时在屏蔽 App 和原缓存的干净环境中通过 472 项普通测试，接入原名 Node REPL、Sky、浏览器和五项文件 Skill。已加载会话沿用原工具，换工具可新建或派生。CLI `0.169.1` 实测批准 Node 工具后能写仓库，审批时要考虑实际写权限。

早期全量重建因体验退步曾退回原版 JS。少坤后来要求独立实现界面，构建和运行均脱离 `vendor/codex-app/`，样式仍与原版 1:1 对齐。对照 `26.1013.40934`，两节点流程图统一画布后像素一致，但 390px 深色默认图块仍差 526／81,458 像素，1440px 浅色消息列宽 736px 对 691px。整套独立界面尚未验收部署。

## 已有能力与 Super-agent 目标

星曜 8765 实例已由常驻服务接管日、周、月、年复盘，关掉网页仍能执行，主机和服务须保持运行。Web Push 按设备订阅，点击提醒可保留草稿切换对话。SSH 转发按来源服务聚合，接收端跟随当前设备，启停和删除只影响本机。

少坤要的是 DeepSeek Super-agent 的协作能力。我研究过 DSH 公开原型并做了六项隔离回放，建议首版就包含模型 Router、并行 Worker、订阅直通、上下文引用、主动观察、持久恢复和人工接手。首批接入复盘时间点和飞书新增任务后 `@Jarvis` 的事件。负责人、正文提及还是评论提及算交办仍待确定，事件监听与编排尚未上线。

[对话《少坤明确 Yard 不依赖 vendor/codex-app/，界面样式与原版 1:1 对齐》](conversation://codex/01a22022-7d4e-7610-89a8-3f926e0bf9f3) · [对话《少坤明确Yard后续参照DeepSeek Superagent发展，可效仿已开源DSH插件》](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)

延伸阅读　[DeepSeek Super-agent 设计与开源实现：Yard 的下一步](/semantic/concepts/agents/superagent.md) · [Codex Yard 多供应商二级选模与 DeepSeek 接入调研](/semantic/entities/projects/codex-yard/providers/deepseek-provider.md) · [Yard 的 DS Super-agent 适配架构](/semantic/entities/projects/codex-yard/superagent-architecture.md) · [多 Agent 协作：角色、Skill、验收与人的注意力](/semantic/concepts/agents/human-collaboration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《Agent Yard》的完整记录和引用](/archive/records/semantic/entities/projects/agent-task-workbench.md)
