---
type: Project
title: Agent Yard
aliases: [AgentWorkbench, Codex Yard, agent-yard, codex-yard, 多会话工作台]
description: 少坤想做一个管理多个 Agent 的工作台，切换任务时能马上看见各自的进度。Agent Yard 位于 ThinkPad 的 LifeKernel 共享仓库中，项目目录为 `projects/agent-yard/`，交付目标为 `main`。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/agent-yard.md
  title: Agent Yard（重写前全文）
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/AGENTS.md"
  title: "Agent Yard · Agent Yard"
- resource: "conversation://codex/01a22022-7d4e-7610-89a8-3f926e0bf9f3"
  title: "本人明确 Yard 不依赖 vendor/codex-app/，界面样式与原版 1:1 对齐"
- resource: "conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6"
  title: "本人明确Yard后续参照DeepSeek Superagent发展，可效仿已开源DSH插件"
- resource: "git://lifekernel/7a5eee6c/projects/codex-yard/docs/standalone-plugins.md"
  title: "独立IAB面板、Windows原版宿主和资源、Ubuntu22系统依赖接入与原名插件选择"
- resource: "git://lifekernel/c23ed58c/projects/codex-yard/docs/standalone-plugins.md"
  title: "原版Node REPL与Sky、五项独立文件Skill、Browser及Chrome原包的会话接入"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/original-contracts-20261121/summary.json"
  title: "干净检出屏蔽App及原文件运行时缓存的插件、桌面、文件能力验收与权限边界"
- resource: "conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a"
  title: "本人重申Yard无需Codex App，缺实现就开发、已有能力写接入说明，确认本机开发并要求沿用原始名称"
- resource: "git://lifekernel/6eccc10b/projects/codex-yard/docs/standalone-plugins.md"
  title: "独立JavaScript、文件制品插件、Windows桌面驱动及接入文档"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/standalone-integrations-20261121/validation.json"
  title: "无App环境的429项测试与11项插件验收，以及Office、浏览器和Windows实测证据"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-profile-probe-20261121/report.json"
  title: "CLI0.169.1同名MCP、插件会话开关、技能提示及冷恢复的隔离验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/original-runtime-copy-20261121/portable-report.json"
  title: "原版Node REPL复制后配合系统Node，在屏蔽App安装目录时保持原工具接口并通过六项执行验证"
- resource: "https://github.com/Krual-T/codex-yard/commit/6ee58a59d755849947cdf39f94b42c4fc3452b05"
  title: "本人要求同步全部已合入Yard改动，发布附件即时预览与网页右栏打开等15个文件"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44462854451"
  title: "附件预览及网页链接组合发布的公开CI通过"
- resource: "conversation://codex/01a1ef9d-cb73-7913-8451-341aa355d693"
  title: "本人反思大量Agent运行时难以逐一关注，要求调研角色与Skill、验收、人类介入、产品全流程和可读交付"
- resource: "conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577"
  title: "要求侧边对话自动挂到左侧父对话下，并先核对App Server对应接口和数据结构"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-banner-click-20261118/final-state.json"
  title: "实机定位动态栏静音拦截，关闭通知事件接管后确认系统横幅恢复且静音保留"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-banner-click-20261118/banner-final.jpg"
  title: "Pad保持静音时实际显示Yard横幅的截图"
- resource: "conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b"
  title: "本人明确先做事件驱动，举例复盘订阅时间点事件、飞书新增任务且@Jarvis后启动处理"
- resource: "conversation://codex/01a1ea83-d871-7752-9632-a702c949f428"
  title: "本人确认Pad Chrome设置与通知恢复，随后反馈等待输入事件缺少提醒"
- resource: "git://lifekernel/4d2c3522/projects/codex-yard/src/native/notifications.ts"
  title: "接入异步提问提醒、关闭网页后的增量补查及已回答问题过滤"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-settings-notifications-20261118/standalone/result.json"
  title: "隐藏App安装目录，真实CLI异步提问在来源连接和全部网页关闭后显示一次通知"
- resource: "conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a"
  title: "本人要求完成未读及进行中前置、复用app server、考虑最近50条排序并尽力查全额外状态"
- resource: "https://github.com/Krual-T/codex-yard/commit/11b3563488f48b2ea6c6bd6af55820396b06dfde"
  title: "11月19日将最新Yard模块快照快进发布到独立仓库main"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44443315437"
  title: "新发布提交的安装、类型检查与348项测试通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-validation.json"
  title: "GitHub干净clone、8766独立实例、40项功能回归及真实模型界面验收"
- resource: "https://github.com/Krual-T/codex-yard/commit/3ea20408ed4e64c565bed468012e6e66bfeff66e"
  title: "按本人要求将LifeKernel最新Yard模块快照推送到独立仓库main，保留原公开历史"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/44132197053"
  title: "公开仓库最新版的安装、类型检查和普通测试CI通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261118/result.json"
  title: "发布树与最新源码一致，新可达历史仅一个快照提交，本地类型检查与251项测试通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/deployment/deployment-result.json"
  title: "按本人开始调整并部署的指令发布279ac963，保留后端与通知并恢复小新转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/deployment/online-result.json"
  title: "正式HTTPS分别关联小新和Pad，服务聚合、独立状态、刷新保留及电脑平板手机布局通过"
- resource: "git://lifekernel/279ac963/projects/codex-yard/src/native/port-forwarding.ts"
  title: "来源服务只列一行，按当前设备创建或复用转发实例，启停与删除只作用于本机"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/evidence/result.json"
  title: "干净源码与隐藏App环境下真实CLI和SSH验收，两浏览器独立转发及重启保存通过"
- resource: "conversation://codex/01a1e860-3c0c-7a23-b009-870f2012e202"
  title: "澄清小新访问时只显示转发到xiaoxin-wsl的服务，并提出按被转发服务展示、接收端随当前客户端确定"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/deployment-result.json"
  title: "本人要求更新后发布简化面板与接收设备筛选，保留共享后端和通知订阅并恢复小新转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/online-result.json"
  title: "正式HTTPS按接收端筛选、设备关联、更多菜单及电脑平板手机布局验收，小新接收端返回200"
- resource: "git://lifekernel/88526475/projects/codex-yard/src/native/port-forwarding-view.tsx"
  title: "按本人要求简化转发面板，以单层列表和更多菜单呈现，并按接收设备筛选"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/result.json"
  title: "无App环境下真实CLI与SSH的设备筛选、电脑和平板布局及启停编辑删除验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notification-navigation-20261117/online/result.json"
  title: "正式HTTPS系统通知点击保留对话草稿与页面，关闭网页后重开目标；运行版本已包含修复"
- resource: "git://lifekernel/8e01a70b/projects/codex-yard/docs/browser-notifications.md"
  title: "按本人反馈修复通知点击整页刷新，复用已有页面和原应用路由"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notification-navigation-20261117/standalone/result.json"
  title: "干净源码及隐藏App安装环境下，系统通知点击保留页面、草稿与连接并支持关闭网页后重开目标"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/deployment-result.json"
  title: "本人要求保留原UI后，会话历史加载修正版正式上线"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notifications-settings-20261116/deployment/deployment-result.json"
  title: "本人要求更新后，通知设置整合正式上线、保留原订阅与后端并恢复小新转发"
- resource: "git://lifekernel/616a3aae/projects/codex-yard/docs/browser-notifications.md"
  title: "将浏览器通知接入Settings现有General通知栏，保留设备订阅并移除独立菜单与弹窗"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notifications-settings-20261116/standalone/result.json"
  title: "干净源码与无App安装环境中的设置入口、刷新保留、平板布局及关闭网页后的通知验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-diagnosis-20261116/result.json"
  title: "小新7860接收端监听失败的现场状态、原规则重启及WSL和Windows回环HTTP验证"
- resource: "conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e"
  title: "要求电脑与Pad的任务通知统一通过浏览器实现，并接入关闭网页后可用的Web Push"
- resource: "git://lifekernel/20054dee/projects/codex-yard/docs/browser-notifications.md"
  title: "浏览器任务通知的实现、使用入口、私有状态与验证范围"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-notifications-20261116/result.json"
  title: "干净源码且屏蔽App安装目录时，真实CLI与浏览器的任务通知验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-notifications-20261116/deployment/deployment-result.json"
  title: "本人授权上线及恢复蓝藻转发后，正式服务、通知接口、推送出口和线上界面验证"
- resource: "conversation://codex/01a1d527-5181-7573-bc57-0d5187e08b27"
  title: "要求客户端端口转发，客户端为电脑与安卓Pad6，并用端口转发管理替换左上角ChatGPT Work"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/port-forwarding-20261113/result.json"
  title: "无App安装环境中的真实OpenSSH与CLI界面验收，另附Pad6本地端口端到端验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/port-forwarding-20261113/deployment/deployment-result.json"
  title: "本人要求更新正式服务后，8765部署与HTTP、HTTPS及原版菜单在线验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/standalone-plugins-20261108/deployment/result.json"
  title: "本人授权更新并配置后，正式服务、插件安装及本机X11桌面操作的执行记录"
- resource: "conversation://codex/01a1b907-d4d5-7de1-bda1-b8a9a60d9855"
  title: "本人明确即使没有Codex App也能正常使用是Yard产品基本定位，并要求写入README和AGENTS"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/README.md"
  title: "Agent Yard · deepseek-superagent-readme"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/000-philosophy.md"
  title: "Agent Yard · deepseek-superagent-philosophy"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/src/index.ts"
  title: "Agent Yard · deepseek-superagent-entry"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md"
  title: "拆分前原文及完整来源"
- resource: "https://github.com/Krual-T/codex-yard"
  title: "Agent Yard · Codex Yard"
- resource: "https://github.com/deepseek-ai/dsh-superagent-prototype"
  title: "Agent Yard · dsh-superagent-prototype"
- resource: "https://github.com/crdroidandroid/android_frameworks_base/blob/16.0/packages/SystemUI/src/com/android/systemui/statusbar/notification/interruption/CommonVisualInterruptionSuppressors.kt"
  title: "系统拦截规则"
- resource: "https://github.com/crdroidandroid/android_frameworks_base/blob/16.0/packages/SystemUI/src/com/android/systemui/axdynamicbar/domain/AxDynamicBarInteractor.kt"
  title: "动态栏静音判断"
- resource: "https://github.com/Krual-T/codex-yard/commit/867d120f4c2ba7d2e5fd47f7d61045841752c12f"
  title: "Agent Yard · 867d120f"
- resource: "http://127.0.0.1:8765/"
  title: "本机8765"
- resource: "https://shaokun.taildeb999.ts.net:8765/"
  title: "Agent Yard · Tailscale HTTPS8765"
---

# Agent Yard

## 少坤为什么想做这个工作台

少坤并行开了好几个会话后，切换时常要重新想一遍每个任务做到哪里了。他想在一个网页里看到各个项目、历史和正在运行的会话。这是 Agent Yard 最早要解决的问题，旧资料里也叫 AgentWorkbench 或 Codex Yard。

## 在哪里开发

在 ThinkPad 上接手 Agent Yard 时，先读 LifeKernel 副本中 `projects/agent-yard/AGENTS.md` 的项目指引。从 `projects/agent-yard/` 向上查找 Git 根目录，核对所在工作树和已有改动。这个仓库还承载其他项目，提交到 `main` 时只纳入本次任务涉及的改动。

延伸阅读　[LifeKernel 共享仓库](/semantic/entities/repositories/lifekernel.md) · [ThinkPad](/semantic/entities/devices/thinkpad.md) · [跨项目开发位置核对](/episodic/2026/12/15/projects.md)

[《Agent Yard》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/agent-yard.md)

## 怎样判断工作台好不好用

少坤希望关掉 Codex App 后仍能独立使用 Yard，同时保留熟悉的交互。[少坤对独立运行和界面一致性的要求](conversation://codex/01a22022-7d4e-7610-89a8-3f926e0bf9f3)需要分开验收。重建界面那次，1,822 项测试通过了，他实际用起来却觉得差距很大。对照原版和候选版时，我们看到侧栏宽度和输入框都变了。部署版恢复了侧栏宽度，其他差异仍影响使用。[那次迁移和回退的经过](/semantic/entities/projects/codex-yard/react-migration-2026-10.md)

下次我会让两个版本打开同一段历史，切走，再回来接着写。既看[侧栏什么时候出现](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)，也看[点进对话后什么时候能读到正文](/semantic/entities/projects/codex-yard/conversation-load-timeout.md)。想查各项修复当时的验收结果，可以看[原生界面对照清单](/semantic/entities/projects/codex-yard/ui-parity-items.md)。

## 他还想怎样分工

少坤提过[参考 DeepSeek Super-agent 的协作方式](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)。我考虑过让工作台从复盘计划和飞书交办里发现任务，再决定怎样分给多个助手。飞书里怎样才算交办，当时仍在讨论。[多助手协作设计](/semantic/entities/projects/codex-yard/superagent-architecture.md)记下了方案，[项目早期构想与独立运行试验](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/agent-task-workbench.md)保留了当时的环境和验证结果。
