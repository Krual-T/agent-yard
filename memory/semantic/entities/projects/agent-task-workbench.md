---
type: Product Idea
title: Agent Yard
description: 独立于Codex App运行的工作台；目标对齐DS Super-agent，首批接入复盘时间与飞书交办事件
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
sources:
- id: independent-ui-parity-requirement-20261128
  resource: conversation://codex/01a22022-7d4e-7610-89a8-3f926e0bf9f3
  author: human:tang-shaokun
  title: 本人明确 Yard 不依赖 vendor/codex-app/，界面样式与原版 1:1 对齐
- id: original-host-completion-20261121
  resource: git://lifekernel/7a5eee6c/projects/codex-yard/docs/standalone-plugins.md
  author: agent:jarvis
  title: 独立IAB面板、Windows原版宿主和资源、Ubuntu22系统依赖接入与原名插件选择
- id: original-capability-implementation-20261121
  resource: git://lifekernel/c23ed58c/projects/codex-yard/docs/standalone-plugins.md
  author: agent:jarvis
  title: 原版Node REPL与Sky、五项独立文件Skill、Browser及Chrome原包的会话接入
- id: original-capability-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/original-contracts-20261121/summary.json
  author: agent:jarvis
  title: 干净检出屏蔽App及原文件运行时缓存的插件、桌面、文件能力验收与权限边界
- id: standalone-capability-requirement-20261121
  resource: conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a
  author: human:tang-shaokun
  title: 本人重申Yard无需Codex App，缺实现就开发、已有能力写接入说明，确认本机开发并要求沿用原始名称
- id: standalone-capability-implementation-20261121
  resource: git://lifekernel/6eccc10b/projects/codex-yard/docs/standalone-plugins.md
  author: agent:jarvis
  title: 独立JavaScript、文件制品插件、Windows桌面驱动及接入文档
- id: standalone-capability-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/standalone-integrations-20261121/validation.json
  author: agent:jarvis
  title: 无App环境的429项测试与11项插件验收，以及Office、浏览器和Windows实测证据
- id: standalone-session-profile-probe-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tool-profile-probe-20261121/report.json
  author: agent:jarvis
  title: CLI0.169.1同名MCP、插件会话开关、技能提示及冷恢复的隔离验证
- id: original-runtime-copy-probe-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/original-runtime-copy-20261121/portable-report.json
  author: agent:jarvis
  title: 原版Node REPL复制后配合系统Node，在屏蔽App安装目录时保持原工具接口并通过六项执行验证
- id: public-attachments-sync-20261119
  resource: https://github.com/Krual-T/codex-yard/commit/6ee58a59d755849947cdf39f94b42c4fc3452b05
  author: agent:jarvis
  title: 本人要求同步全部已合入Yard改动，发布附件即时预览与网页右栏打开等15个文件
- id: public-attachments-ci-20261119
  resource: https://github.com/Krual-T/codex-yard/actions/runs/44462854451
  author: project:codex-yard
  title: 附件预览及网页链接组合发布的公开CI通过
- id: human-agent-collaboration-request-20261119
  resource: conversation://codex/01a1ef9d-cb73-7913-8451-341aa355d693
  author: human:tang-shaokun
  title: 本人反思大量Agent运行时难以逐一关注，要求调研角色与Skill、验收、人类介入、产品全流程和可读交付
- id: sidebar-thread-tree-request-20261118
  resource: conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577
  author: human:tang-shaokun
  title: 要求侧边对话自动挂到左侧父对话下，并先核对App Server对应接口和数据结构
- id: pad-silent-banner-repair-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-banner-click-20261118/final-state.json
  author: agent:jarvis
  title: 实机定位动态栏静音拦截，关闭通知事件接管后确认系统横幅恢复且静音保留
- id: pad-silent-banner-screenshot-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-banner-click-20261118/banner-final.jpg
  author: agent:jarvis
  title: Pad保持静音时实际显示Yard横幅的截图
- id: superagent-target-correction-20261118
  resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
  author: human:tang-shaokun
  title: 本人追问“ds的super agent和你这个有什么区别”，并明确“我想要那个”
- id: superagent-architecture-requirement-20261118
  resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
  author: human:tang-shaokun
  title: 本人要求先分析面向未来Super-agent的架构，不只满足当前事件触发需求
- id: browser-notifications-async-input-request-20261118
  resource: conversation://codex/01a1ea83-d871-7752-9632-a702c949f428
  author: human:tang-shaokun
  title: 本人确认Pad Chrome设置与通知恢复，随后反馈等待输入事件缺少提醒
- id: browser-notifications-async-input-20261118
  resource: git://lifekernel/4d2c3522/projects/codex-yard/src/native/notifications.ts
  author: agent:jarvis
  title: 接入异步提问提醒、关闭网页后的增量补查及已回答问题过滤
- id: browser-notifications-async-input-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/pad-settings-notifications-20261118/standalone/result.json
  author: agent:jarvis
  title: 隐藏App安装目录，真实CLI异步提问在来源连接和全部网页关闭后显示一次通知
- id: sidebar-ordering-and-read-state-20261118
  resource: conversation://codex/01a1ea9c-fb05-75c1-82ed-f54afe62821a
  author: human:tang-shaokun
  title: 本人要求完成未读及进行中前置、复用app server、考虑最近50条排序并尽力查全额外状态
- id: superagent-research-request-20261118
  resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
  author: human:tang-shaokun
  title: 本人要求准备推进Yard最初设想的功能，先调研Super-agent并阅读DS文章与开源实现
- id: event-driven-priority-20261118
  resource: conversation://codex/01a1ea87-5f33-7480-aa60-52925fafe77b
  author: human:tang-shaokun
  title: 本人明确先做事件驱动，举例复盘订阅时间点事件、飞书新增任务且@Jarvis后启动处理
- id: public-main-sync-20261119
  resource: https://github.com/Krual-T/codex-yard/commit/11b3563488f48b2ea6c6bd6af55820396b06dfde
  author: agent:jarvis
  title: 11月19日将最新Yard模块快照快进发布到独立仓库main
- id: public-main-ci-20261119
  resource: https://github.com/Krual-T/codex-yard/actions/runs/44443315437
  author: project:codex-yard
  title: 新发布提交的安装、类型检查与348项测试通过
- id: public-standalone-validation-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261119/standalone-validation.json
  author: agent:jarvis
  title: GitHub干净clone、8766独立实例、40项功能回归及真实模型界面验收
- id: public-main-sync-20261118
  resource: https://github.com/Krual-T/codex-yard/commit/3ea20408ed4e64c565bed468012e6e66bfeff66e
  author: agent:jarvis
  title: 按本人要求将LifeKernel最新Yard模块快照推送到独立仓库main，保留原公开历史
- id: public-main-ci-20261118
  resource: https://github.com/Krual-T/codex-yard/actions/runs/44132197053
  author: project:codex-yard
  title: 公开仓库最新版的安装、类型检查和普通测试CI通过
- id: public-main-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/publication-20261118/result.json
  author: agent:jarvis
  title: 发布树与最新源码一致，新可达历史仅一个快照提交，本地类型检查与251项测试通过
- id: client-port-forwarding-current-client-production-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 按本人开始调整并部署的指令发布279ac963，保留后端与通知并恢复小新转发
- id: client-port-forwarding-current-client-online-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS分别关联小新和Pad，服务聚合、独立状态、刷新保留及电脑平板手机布局通过
- id: client-port-forwarding-current-client-implementation-20261117
  resource: git://lifekernel/279ac963/projects/codex-yard/src/native/port-forwarding.ts
  author: agent:jarvis
  title: 来源服务只列一行，按当前设备创建或复用转发实例，启停与删除只作用于本机
- id: client-port-forwarding-current-client-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/evidence/result.json
  author: agent:jarvis
  title: 干净源码与隐藏App环境下真实CLI和SSH验收，两浏览器独立转发及重启保存通过
- id: client-port-forwarding-current-client-clarification-20261117
  resource: conversation://codex/01a1e860-3c0c-7a23-b009-870f2012e202
  author: human:tang-shaokun
  title: 澄清小新访问时只显示转发到xiaoxin-wsl的服务，并提出按被转发服务展示、接收端随当前客户端确定
- id: client-port-forwarding-device-filter-production-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人要求更新后发布简化面板与接收设备筛选，保留共享后端和通知订阅并恢复小新转发
- id: client-port-forwarding-device-filter-online-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/online-result.json
  author: agent:jarvis
  title: 正式HTTPS按接收端筛选、设备关联、更多菜单及电脑平板手机布局验收，小新接收端返回200
- id: client-port-forwarding-device-filter-20261117
  resource: git://lifekernel/88526475/projects/codex-yard/src/native/port-forwarding-view.tsx
  author: agent:jarvis
  title: 按本人要求简化转发面板，以单层列表和更多菜单呈现，并按接收设备筛选
- id: client-port-forwarding-device-filter-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-flat-list-20261117/result.json
  author: agent:jarvis
  title: 无App环境下真实CLI与SSH的设备筛选、电脑和平板布局及启停编辑删除验收
- id: browser-notifications-navigation-online-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notification-navigation-20261117/online/result.json
  author: agent:jarvis
  title: 正式HTTPS系统通知点击保留对话草稿与页面，关闭网页后重开目标；运行版本已包含修复
- id: browser-notifications-navigation-20261117
  resource: git://lifekernel/8e01a70b/projects/codex-yard/docs/browser-notifications.md
  author: agent:jarvis
  title: 按本人反馈修复通知点击整页刷新，复用已有页面和原应用路由
- id: browser-notifications-navigation-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notification-navigation-20261117/standalone/result.json
  author: agent:jarvis
  title: 干净源码及隐藏App安装环境下，系统通知点击保留页面、草稿与连接并支持关闭网页后重开目标
- id: history-native-ui-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/deployment-result.json
  author: agent:jarvis
  title: 本人要求保留原UI后，会话历史加载修正版正式上线
- id: browser-notifications-settings-production-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notifications-settings-20261116/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人要求更新后，通知设置整合正式上线、保留原订阅与后端并恢复小新转发
- id: browser-notifications-settings-20261116
  resource: git://lifekernel/616a3aae/projects/codex-yard/docs/browser-notifications.md
  author: agent:jarvis
  title: 将浏览器通知接入Settings现有General通知栏，保留设备订阅并移除独立菜单与弹窗
- id: browser-notifications-settings-validation-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/notifications-settings-20261116/standalone/result.json
  author: agent:jarvis
  title: 干净源码与无App安装环境中的设置入口、刷新保留、平板布局及关闭网页后的通知验收
- id: client-port-forwarding-recovery-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/forwarding-diagnosis-20261116/result.json
  author: agent:jarvis
  title: 小新7860接收端监听失败的现场状态、原规则重启及WSL和Windows回环HTTP验证
- id: browser-notifications-request-20261116
  resource: conversation://codex/01a1e2e4-e303-73c1-8e1f-3e9ee510c48e
  author: human:tang-shaokun
  title: 要求电脑与Pad的任务通知统一通过浏览器实现，并接入关闭网页后可用的Web Push
- id: browser-notifications-implementation-20261116
  resource: git://lifekernel/20054dee/projects/codex-yard/docs/browser-notifications.md
  author: agent:jarvis
  title: 浏览器任务通知的实现、使用入口、私有状态与验证范围
- id: browser-notifications-validation-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-notifications-20261116/result.json
  author: agent:jarvis
  title: 干净源码且屏蔽App安装目录时，真实CLI与浏览器的任务通知验收
- id: browser-notifications-production-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-notifications-20261116/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人授权上线及恢复蓝藻转发后，正式服务、通知接口、推送出口和线上界面验证
- id: client-port-forwarding-request-20261113
  resource: conversation://codex/01a1d527-5181-7573-bc57-0d5187e08b27
  author: human:tang-shaokun
  title: 要求客户端端口转发，客户端为电脑与安卓Pad6，并用端口转发管理替换左上角ChatGPT Work
- id: client-port-forwarding-validation-20261113
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/port-forwarding-20261113/result.json
  author: agent:jarvis
  title: 无App安装环境中的真实OpenSSH与CLI界面验收，另附Pad6本地端口端到端验证
- id: client-port-forwarding-production-20261113
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/port-forwarding-20261113/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人要求更新正式服务后，8765部署与HTTP、HTTPS及原版菜单在线验证
- id: pad6-forwarding-readonly-20261113
  resource: command://ssh/pad6/2026-11-13-sshd-forwarding-readonly
  author: agent:jarvis
  title: 只读核对Pad6的SSH连通性、OpenSSH程序及sshd端口转发配置
- id: standalone-production-20261108
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/standalone-plugins-20261108/deployment/result.json
  author: agent:jarvis
  title: 本人授权更新并配置后，正式服务、插件安装及本机X11桌面操作的执行记录
- id: independent-product-position-20261108
  resource: conversation://codex/01a1b907-d4d5-7de1-bda1-b8a9a60d9855
  author: human:tang-shaokun
  title: 本人明确即使没有Codex App也能正常使用是Yard产品基本定位，并要求写入README和AGENTS
- id: superagent-direction-20261107
  resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
  author: human:tang-shaokun
  title: 本人明确Yard后续参照DeepSeek Superagent发展，可效仿已开源DSH插件
- id: deepseek-superagent-readme
  resource: https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/README.md
  author: project:deepseek-harness
- id: deepseek-superagent-philosophy
  resource: https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/docs/000-philosophy.md
  author: project:deepseek-harness
- id: deepseek-superagent-entry
  resource: https://github.com/deepseek-ai/dsh-superagent-prototype/blob/main/src/index.ts
  author: project:deepseek-harness
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
generated:
  by: agent:jarvis
  at: '2026-11-21T14:06:55+08:00'
---

# Agent Yard

2026-12-04，本人将产品名改为 **Agent Yard**，源码目录同步改为 `projects/agent-yard/`，此前曾用 Codex Yard 和 AgentWorkbench。2026-12-08 已完成运行数据收敛，正式实例的 `AGENTS_DATA_DIR` 迁至 `projects/agent-yard/.local/data/`，并移除历史目录 `projects/agents-workbench/`、`projects/agents-workbench-prototype/` 及 `codex-yard` 软链。

**产品基本定位（2026-11-08本人明确）：Yard 独立运行，即使未安装或已关闭 Codex App，也能正常使用已支持的能力。** 本人在请求接入插件系统与 Computer Use 时，要求将此定位写入 Yard 的 README 和 AGENTS。该要求适用于功能所需的运行时与宿主服务，后续接入按无 App 环境验收；Codex CLI、模型提供方和具体功能明确列出的系统依赖仍需准备。产品与开发约定分别见[README](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.zh-CN.md)和[模块AGENTS](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/AGENTS.md)。

**界面独立实现与原版对齐（2026-11-28本人明确）：Yard 须同时做到无需安装或运行桌面 App、不依赖 `vendor/codex-app/`，且界面样式与原版 Codex App 1:1 对齐。** 原版用于对照；Yard 的界面构建、启动和日常使用不能依赖该快照或换路径保存的同一套旧界面。[项目开发约定](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/AGENTS.md)定义验收条件。本地 `fd1e6cbb` 将代码高亮、Mermaid 和 KaTeX（含样式及字体）换成独立依赖；`0955fef4` 用独立的 ELK 布局和 Yard 的 TypeScript 样式对齐两节点流程图，对照 Codex App 26.1013.40934，在统一画布位置和底色后，1440px 浅色与 390px 深色均为 0 像素差异。`72fc4fb1` 对齐对话内 240px 透明画布与居中图形，自建浮动菜单并复用 Yard 图片预览，支持复制源码、导出 PNG、展开缩放。390px 深色默认图块截图还有 526 / 81,458 像素不同；1440px 浅色消息列宽为 Yard 736px、原版 691px。整套界面尚未通过 1:1 验收，未部署，其余旧包依赖见[依赖说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/THIRD_PARTY.md)。

2026-11-21，本人再次明确：缺少独立实现的能力应开发，已有能力的接入问题应写好 README；开发在 DT-Home 进行，并要求沿用原工具和多个原始 Skill 的名称、优先复制现成程序。当前本机实现复制原版 `node_repl`、Sky 及其 Linux 助手，保留原 MCP 名称、描述和参数；文件插件拆回 `documents:documents`、`pdf:pdf`、`spreadsheets:Spreadsheets`、`presentations:Presentations`、`template-creator:template-creator`，保留原脚本并增加独立运行时接入段落。原版 Computer Use 通过 `node_repl` 中的 `@oai/sky` 提供。原 Browser/Chrome 包也已复制；标题继续用已有整理插件，通知沿用 Yard Web Push。[接入、迁移和回退说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/standalone-plugins.md)。

Yard 复用共享后端，在本地新建、派生、计划任务和冷恢复时读取目标目录的有效配置，按会话选择独立运行时及已安装原名插件，保留禁用、必需、审批和超时设置。启动过程不改全局 `config.toml`。原生安装会启用包；若只供 Yard 使用，先人工审核所需Hooks，再将新包设为全局默认关闭。会话开关使用原生嵌套 `plugins` 表；Yard 从原生插件详情取得Skill元数据，校对源码与缓存后使用实际安装路径，按原生User/SessionFlags层保留个人禁用设置。已经加载的会话沿用现有工具；双客户端竞争冷恢复时以先加载的配置为准，采用新工具应新建或派生。旧 `yard-*` 包退出新市场目录，源码保留给既有安装。

最终 Git 干净导出在屏蔽 App 安装目录、整个插件缓存与原运行时缓存、源码只读的环境下，通过类型检查和472项普通测试，22,393项文件内容与执行位均匹配提交。两套界面分别通过12项真实CLI插件接入检查，八包全局关闭时九项原Skill元数据与缓存路径准确，单项禁用与原生加载器结果一致；此前同一能力实现通过14项原运行时/桌面检查及3项文件运行时检查，未调用外部模型。原 REPL 在网页断开后继续执行并保留变量；Sky 完成截图、窗口/可访问性树、点击与中文输入。原 Linux 助手退出会遗留拖拽，Yard 通过薄转发层调用同一助手的原生结束命令，重置、超时和中断均释放鼠标；只截图的助手退出时保留其他助手持有的输入。复制的文件运行时通过 Word/PDF生成与渲染、表格公式重算/导入导出、PPT导出与渲染、模板创建及更新。原钩子仍需人工审核，Yard 不自动批准。

实测权限边界：CLI `0.169.1` 下，默认只读且禁止审批的会话拒绝 Node 工具调用；显式设置该工具 `approval_mode=approve` 后可以写入仓库文件。Yard 保留原生设置，不据此声称批准后仍有独立的OS只读隔离。当前随附 Linux x64 与 Windows x64 原始 Node/Sky 资源，Yard 宿主支持 Linux/WSL，Windows 桌面由独立交互式宿主承载。原 `iab` 宿主和 React 浏览器面板已补齐，共享服务持有浏览器工作，关闭页面后仍保留；原 Browser 接口在隐藏 App 的干净检出中通过19项检查、真实 Yard 界面6项检查，Windows原助手在隔离窗口完成输入、点击、截图和关闭。独立 Windows Node REPL 在交互式会话返回42，Session 0 的系统DLL初始化限制已记录。Chrome个人扩展仍是独立前提，未做登录用户端到端验收。代码已同步公开 GitHub 并更新星曜；八项插件、系统兼容依赖、Kimi清理和残留、实际部署版本及共享后端状态统一见[星曜部署页](/semantic/entities/infrastructure/dcf-xingyao-yard.md)。

现有实现保留 Codex App 的页面、功能和操作体验，并已具备Yard独立调度能力。2026-11-07，本人明确后续参照DeepSeek Superagent开源原型发展，具体目标与参考范围见下节。

2026-10-30，本人因新版体验退步决定关闭本轮全量重建 PR、清理工作树并恢复原版编译 JS 快照，随后要求将 Codex Yard 迁回 LifeKernel 直接维护。开发入口为 DT-Home 的 `/home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard`，遵循 LifeKernel 开发协作规则及该模块 `AGENTS.md`，最终分支为 LifeKernel 本地 `main`。项目曾于2026-10-27独立发布为 [Codex Yard](https://github.com/Krual-T/codex-yard)，独立仓库保留发布历史。`projects/agents-workbench/` 保留拆分前源码、内部验收记录与当前实例的固定数据目录，[PARITY.md](git://lifekernel/0e8ed4599044f4035d4ade2a9d0f90ae366d988c/projects/agents-workbench/PARITY.md) 仍可追溯历史目标及差距。

## 后续方向：参照Superagent发展（2026-11-07确认）

本人在[11月6日复盘的跨日续聊](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)中说明：“暂时没想到 不过 yard 后续会被打造为 DeepSeek 最近发布的 super agent，并且已经开源了一个 dsh 插件 我们可以直接效仿”。据此记录Yard后续参照DeepSeek Superagent发展的目标，优先研究已有开源实现。

**初查（2026-11-07）：** 核对DeepSeek官方组织下的[dsh-superagent-prototype](https://github.com/deepseek-ai/dsh-superagent-prototype)，当时阅读README、设计理念与插件入口，确认其为面向单个GitHub仓库、可选飞书来源的DSH研究参考原型。公开代码、内部实现与设计文章存在范围差异。

**启动前调研（2026-11-18）：** 本人明确可以准备推进Yard最初想做的功能，要求先调研Super-agent并阅读DS文章及开源实现。已读官方设计长文和固定提交源码，并以原始领域核心完成六项隔离回放；文章与原型的差异、实验范围、Yard现有基础及适配缺口统一见[调研报告](/semantic/concepts/agents/superagent.md)。

**首轮优先级（2026-11-18本人进一步明确）：** 先做事件驱动。本人举例：复盘时间点是一个事件，复盘订阅该事件；接入飞书任务API，新增任务且“@Jarvis”后，Yard能启动处理。“@”具体采用任务负责人、正文中的正式提及还是评论提及，尚未明确；需保留原意，不能直接写成已选择负责人方式。相关能力核验与建议见[报告的事件驱动部分](/semantic/concepts/agents/superagent.md#首轮方向先做事件驱动)。

**架构要求（2026-11-18本人补充）：** 先分析以后如何朝着Super-agent演进，架构要兼顾长期目标，不能只满足当前事件触发需求。

**目标纠正（2026-11-18本人明确）：** 本人追问“ds的super agent和你这个有什么区别”，并说“我想要那个”。此前Jarvis把模型Router、并行Worker放到第二阶段，是Jarvis的范围缩减，已据本人纠正撤回。先做事件驱动仍作为首批来源安排，不再据此推断首版只做规则调度。

**Jarvis修订的建议：** 以DS公开原型的协作闭环为首版基线，包含模型Router、并行Worker、订阅直通、引用上下文、主动观察、持久恢复与人工接手，时间和飞书作为首批来源。角色协作、宿主适配及验收统一见[适配架构](/semantic/entities/projects/codex-yard/superagent-architecture.md)。当前为研究与设计，事件监听与编排尚未上线。

**协作方式探索（2026-11-19本人提出）：** 本人原先考虑看板，进一步想到大量Agent运行时自己难以逐一关注，要求调研他人的人机协作经验，重点包括是否围绕特定角色与Skill组织、角色规则、成果验收、人类介入时机、产品全流程分工及让人读得下去的AI交付形式。实践、论文和Jarvis建议见[多Agent协作调研](/semantic/concepts/agents/human-collaboration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。本轮处于需求探索，具体角色和界面安排尚待确定。

## 会话列表排序与未读（2026-11-18）

本人要求复用app server的未读状态，并尽力查全Yard额外维护的数据；随后提出最近50条内排序。实现、协议核验、完整审计与部署状态统一见[未读复用与状态归属审计](/semantic/entities/projects/codex-yard/thread-state-ownership.md)。

## 侧边对话与 Summary（2026-11-18）

本人要求左侧对话保持原样，侧边对话在 Summary 只保留原生 `Side chats`，样式跟随 `Sources`，点击在右侧打开；认可样式后进一步要求让它自主改名。20:45 已部署 `3096b160`：复用现有 `set_thread_title`，新建时引导智能体按当前话题命名、优先采用用户指定名称；省略目标 ID，由调用者上下文定位到子对话。347 项测试、模型实际调用工具、关闭面板与重启恢复、历史回归及正式 HTTPS 验收通过，共享后端、通知和已有转发保留。持久关系、命名与部署记录见[侧边对话与 Summary](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md)。

## 客户端端口转发（2026-11-13）

本人要求在Yard增加SSH端口转发板块，服务应转发到访问Yard的客户端设备，使用范围为电脑和安卓Pad6；随后指定用“端口转发管理”替换左上角Codex Yard菜单的ChatGPT Work，并询问复用SSH设备与客户端没有密钥时的连接方式。尚未指定长期使用的来源服务。

2026-11-17进一步澄清：接收端应随访问Yard的当前客户端确定；在小新上使用时，转发目标固定为 `xiaoxin-wsl`，页面只列“被转发服务”。本人随后要求“开始调整 调整完部署”，当日18:08已发布源码 `279ac963`。首次使用先关联本设备，之后无需筛选接收端；同一来源主机、服务地址与端口聚合为一行，显示当前设备的转发状态。“转发到本机”创建或复用该设备实例，停止和删除只作用于本机；其他设备可独立转发同一服务。原有规则继续使用，无需迁移。

类型检查、245项普通测试，以及干净源码屏蔽App安装后的真实CLI `0.164.0`、固定UI `26.1013.40934` 和OpenSSH验收通过，页面异常与模型请求均为0。正式HTTPS分别关联小新和Pad，验证一行服务、各自运行／停止状态、刷新保留关联及1440/800/390px布局。共享Codex后端、通知订阅和数据目录保留；小新“蓝藻标注”已恢复，接收端 `127.0.0.1:7860` 返回HTTP 200，Pad6保持停止。刷新Yard加载新版。下文保留先前筛选版的交付历史。[部署记录](../../projects/codex-yard/.local/current-client-services-20261117/deployment/deployment-result.json)、[线上界面验收](../../projects/codex-yard/.local/current-client-services-20261117/deployment/online-result.json)、[接收端检查](../../projects/codex-yard/.local/current-client-services-20261117/deployment/receiver-health.json)、[隔离验收](../../projects/codex-yard/.local/current-client-services-20261117/evidence/result.json)。

首版于11月13日完成实现与隔离验收，随后按本人“更新正式服务”的指令上线。来源与接收端复用“设置 → 连接”里的SSH配置；浏览器首次手动关联“本设备”，首版新增规则默认使用该接收端。规则包含服务地址、服务端口和接收设备本地端口，提供保存、启停、编辑、删除、复制地址及打开网页。Yard运行主机也可显式选择。

Yard后台连接来源机器并中转流量，通过SSH反向转发在接收设备的回环地址监听。私钥保留在Yard；接收设备需运行SSH服务并授权Yard登录，两端都需能从Yard访问，无需安装Codex或Node。支持TCP；关闭网页继续运行，SSH断开后手动重连；Yard重启保留规则并停止转发，需要手动启动。修改SSH配置会停止相关转发。[使用与依赖](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.zh-CN.md#端口转发)

2026-11-16 17:27复查：小新“蓝藻标注”规则曾报 `remote port forwarding failed for listen port 7860`，失败发生在 `xiaoxin-wsl` 接收端申请监听时。通过Yard启动原规则后恢复，来源、WSL及Windows自身的 `127.0.0.1:7860` 均返回HTTP 200，规则配置保持原值。排查期间另有任务更新Yard网页服务，更新后已再次核对规则为运行中；Pad6规则仍为停止。故障时阻止监听的进程或条件未被捕获，旧SSH隧道残留仅作为待核实推测。[排查结果](../../projects/codex-yard/.local/forwarding-diagnosis-20261116/result.json)

验证包含216项普通测试、实际CLI 0.164.0与临时OpenSSH服务下的电脑和平板尺寸界面；Yard进程看不到Codex App安装目录，页面异常与外部模型请求均为0。真实Pad6也已通过：来源为本机临时HTTP服务，Pad6通过自己的 `127.0.0.1` 端口读到标记，停止后端口释放；未更改平板配置或保留测试转发。[验收结果](../../projects/codex-yard/.local/port-forwarding-20261113/result.json)及[Pad6结果](../../projects/codex-yard/.local/port-forwarding-20261113/pad6.json)。设备与访问身份沿用[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。

2026-11-17，本人要求优化转发面板并按客户端机器筛选，补充“删掉不必要的小字，用布局解释内容”，随后指出层级和按钮过多。源码 `88526475` 已改成单层列表，以“来源 → 接收设备”呈现路径；每条规则只露出启停、打开与“⋯”，编辑、复制地址和删除收进更多菜单，本设备关联和SSH管理折叠在“设备设置”。默认显示本设备规则，可查看全部或指定接收设备；未关联时显示全部，新增规则默认使用当前筛选的接收端。每条规则仍仅在指定接收设备开放端口。类型检查、240项普通测试，以及隐藏App安装目录后真实CLI `0.164.0`、临时OpenSSH和1440/800/390px界面验收通过，页面异常与模型请求均为0。[使用说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.zh-CN.md#端口转发)、[验收与预览](../../projects/codex-yard/.local/forwarding-flat-list-20261117/result.json)。

本人随后要求“更新”，16:56正式8765已发布本次验收来源 `3ce87760`，网页进程为 `1576475`。共享CLI后端进程 `1870678`、固定数据目录和通知订阅保留；小新“蓝藻标注”转发已恢复，接收端 `127.0.0.1:7860` 返回HTTP 200，Pad6规则保持停止。部署脚本首次因中文构建转义误判而自动回退，修正检查后发布成功；旧源码保留供回滚。HTTP、HTTPS及14项脚本资源请求正常，线上验证了全部设备、指定接收端、本设备关联、更多菜单及1440/800/390px布局，页面异常为0。刷新Yard即可使用。[部署记录](../../projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/deployment-result.json)、[线上验收](../../projects/codex-yard/.local/forwarding-flat-list-20261117/deployment/online-result.json)。

## 浏览器任务通知（2026-11-16）

本人要求电脑与Pad的Yard任务通知统一通过浏览器实现，并同意接入关闭网页后仍可接收的Web Push；Pad设备沿用已确认的安卓Pad6。

已完成并上线浏览器通知：每台设备、每个浏览器分别手动允许权限，支持任务完成、执行失败、等待审批或回答三类提醒，点击通知回到对应对话。Yard常驻服务负责观察本机、SSH和定时任务，网页关闭后继续；浏览器通过Service Worker显示通知。设置可关闭本设备通知、选择类别及发送测试通知。跨设备访问需HTTPS，公网推送服务连通性和系统后台设置会影响接收。[使用与实现说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/browser-notifications.md)

类型检查与224项普通测试通过；从干净Git源码导出、屏蔽 `/usr/lib/chatgpt` 和 `/opt` 后，真实CLI `0.164.0` 和固定UI `26.1013.40934` 的隔离浏览器验证了开启、测试、类别保存、关闭与重新开启、平板布局，以及关闭全部Yard页面后的任务完成通知。测试使用本地加密接收端和Chromium推送注入，实体设备的公网通知接收需分别开启权限后测试。[私人验收结果](../../projects/codex-yard/.local/browser-notifications-20261116/result.json)。11月16日已按本人要求上线，部署与网络配置见下一节。

本人随后反馈通知“可以了”，并建议复用Settings里已有的Notifications。源码已将设备启停、三类提醒与测试按钮统一接入 **Settings → General → Notifications（设置 → 常规 → 通知）**，复用原版设置行、开关和按钮，移除额外的“浏览器通知”菜单与独立弹窗；已开启的设备订阅继续保留。此次整合通过类型检查、226项普通测试，以及干净源码、无App安装环境下真实CLI `0.164.0`与固定UI `26.1013.40934`的完整界面验收：包含刷新后订阅和类别保留、800px平板布局、开启/测试/关闭/重新开启，以及全部Yard网页关闭后的实际通知显示，页面异常为0。[整合验收结果](../../projects/codex-yard/.local/notifications-settings-20261116/standalone/result.json)。**已按本人“更新”指令上线，刷新Yard后从上述Settings通知栏进入。**

2026-11-17，本人反馈电脑点击通知会刷新 Yard，希望直接切到目标对话。源码 `8e01a70b` 已将点击处理改为优先聚焦已有顶层 Yard 页面，通过 Service Worker 消息复用原 `navigate-to-route`；页面尚在启动时排队，未打开 Yard 时新开目标地址。升级前的旧页面未响应消息时保留一次整页加载兼容。类型检查与237项普通测试通过；从干净Git源码导出、隐藏 `/usr/lib/chatgpt` 和 `/opt` 后，以真实CLI `0.164.0`、固定UI `26.1013.40934`及隔离Linux通知服务驱动系统点击，验证目标对话切换、重复点击、往返后中文草稿保留、主页面加载与宿主重连均为0，以及关闭全部Yard页面后重开目标对话；页面异常为0。[实现说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/browser-notifications.md)、[独立验收](../../projects/codex-yard/.local/notification-navigation-20261117/standalone/result.json)。

本人随后要求“更新”。核对发现正式服务12:19部署的 `1e9798fe` 已包含此次通知修复，运行文件与已合入 `main` 的修复一致。13:01使用独立浏览器、隔离Linux通知服务和隐藏App安装目录的环境复验正式HTTPS：系统通知点击能在已有页面往返切换两条对话，重复点击和两边未发送的中文草稿均保留；整页请求、宿主重连和页面异常均为0。关闭全部Yard页面后，通知能新开目标对话。HTTP与HTTPS均提供新版脚本；原设备订阅保留，小新“蓝藻标注”转发仍在运行。此次复验无需再次重启正式服务，用户刷新Yard一次即可加载新版。[线上验收](../../projects/codex-yard/.local/notification-navigation-20261117/online/result.json)。

2026-11-18，本人确认 Pad Chrome 的设置与通知恢复后，补充反馈等待输入事件缺少提醒。排查确认 `request_user_input_async` 产生带 `questions`、`delivery: async` 的消息，线程保持运行且没有阻塞输入标记，原观察器漏掉了这类事件。源码已补接每条提问消息的提醒，并在关闭网页后增量补查；重复事件与重启保持去重，补查跳过问题均已回答的卡片，提醒类别仍由设备设置控制。类型检查与259项测试（并发2）通过；干净Git源码且隐藏App安装目录后，真实CLI `0.164.0`、固定UI `26.1013.40934` 验证了来源连接及全部网页关闭后的异步提问通知，页面异常为0。[实现与使用](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/browser-notifications.md)、[独立验收](../../projects/codex-yard/.local/pad-settings-notifications-20261118/standalone/result.json)。正式8765尚未部署这次修复。

### Pad 静音横幅（2026-11-18）

本人反馈 Pad 静音时能收到 Yard 消息但没有横幅；点击通知整页刷新的反馈在实机复验后由本人确认已恢复，随后明确只修横幅。Pad6 使用 Chrome 安装的 Yard 网页应用；一次真实通知点击复用了原页面，消息约270毫秒获确认，页面创建时间保持不变。

横幅的持续拦截来自系统动态栏 `AxDynamicBar`：通知渠道复核时已是高等级4、“在屏幕上弹出”已开，但系统日志仍明确记录 `PEEK suppressed: suppressed by AxDynamicBar`。动态栏接管普通通知后，其自身提醒又会受静音模式抑制。按本人授权，仅将 `notification` 加入动态栏禁用事件列表，原 `vpn` 项保留；动态栏总开关开启、Pad保持静音、勿扰关闭。实测日志转为 `PEEK allowed` 并出现横幅动画，截图确认顶部横幅可见。没有修改 Yard 通知代码或重启正式服务。[拦截与修复证据](../../projects/codex-yard/.local/pad-banner-click-20261118/)、[横幅截图](../../projects/codex-yard/.local/pad-banner-click-20261118/banner-final.jpg)。

这版系统的入口是 **系统设置 → crDroid 设置 → 状态栏 → 动态栏 → 事件 → 通知栏**，该通知栏开关现为关闭，其他动态栏功能保留。`heads_up_timeout=5` 在当前系统中表示5秒，已核对源码，保持原值。后续排查同类问题时，除应用渠道和勿扰外，还需查看 SystemUI 的 `NotifInterruptLog`，避免遗漏动态栏的接管规则。[系统拦截规则](https://github.com/crdroidandroid/android_frameworks_base/blob/16.0/packages/SystemUI/src/com/android/systemui/statusbar/notification/interruption/CommonVisualInterruptionSuppressors.kt)、[动态栏静音判断](https://github.com/crdroidandroid/android_frameworks_base/blob/16.0/packages/SystemUI/src/com/android/systemui/axdynamicbar/domain/AxDynamicBarInteractor.kt)。

## 正式服务与已配置能力

2026-11-25，按本人要求将最新版发布至公开仓库 [867d120f](https://github.com/Krual-T/codex-yard/commit/867d120f4c2ba7d2e5fd47f7d61045841752c12f)，公开 CI 和星曜本机全部 560 项测试通过。22:11 更新星曜至同一源码树的 `9f56ddc1`，保留共享后端与运行任务；包含文件区对齐与空闲订阅回收，侧边聊天关闭后的自动取消订阅、历史恢复及正式 HTTPS 桌面和窄屏验证通过。版本、验证范围和回退入口统一见[星曜部署记录](/semantic/entities/infrastructure/dcf-xingyao-yard.md#11-月-25-日-2211发布最新版并更新星曜)。

2026-11-19 13:03，本人要求部署后，正式8765更新至 `44559f9c` / v39，包含乐观消息的图片缩略图、PDF文件卡片及同期已合入的网页链接默认右栏打开。后台、通知和原有转发保留；部署与验证统一见[附件即时预览](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#附件即时预览2026-11-19)。

2026-11-18 17:24，沿用本人“重新部署去吧”的授权，正式8765更新至发送输入修复来源 `edf068f1`、资源v31。此次消除了编辑器清空后再次盖回输入区的只读待发送原文；普通发送立即显示原文气泡并清空输入，原文排在Thinking之前，气泡下方没有“正在发送…”附带状态。失败恢复、重试及下一条草稿保留沿用原生路径，队列消息等待实际发送时再进入正文。该来源保留同期的[侧栏开合动画](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md)与[侧边对话Summary调整](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md)。类型检查、345项测试、七项发送界面和七项独立CLI检查通过；运行版本与后台保留情况见[发送气泡修复与部署](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#发送后用户气泡延迟2026-11-18已上线)。

2026-11-18 01:42，按本人部署及发布指令，正式8765更新至 `9242ec6c`，上线 config 供应商启停、按供应商分层的模型菜单与 DeepSeek 档位选择。CLI 保持 `0.164.0`，共享后端、固定数据、通知和既有转发保留。独立仓库随后发布 `aca30b56`，本地255项测试与公开 CI 通过。接入配置、真实工具调用、线上验收及发布历史隔离统一见[多供应商与 DeepSeek 记录](/semantic/entities/projects/codex-yard/providers/deepseek-provider.md#正式部署与独立仓库发布2026-11-18)。

2026-11-17 01:04，按本人本轮“部署”指令及“UI应该是完全没变才对”的要求，正式8765更新至 `ff00383f`。新增的“查看完整过程”按钮已删除，原过程组件和展开方式恢复；历史优先读取最近三轮完整数据，旧消息在向上滚动时读取。共享后端、通知订阅和原转发保留，运行版本以模块 `.local/deployment.json` 为准。[修复、验证与部署详情](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)。

2026-11-16 22:44，按本人“更新”指令，正式8765更新至源码 `2bad450d`，网页进程1304942，从固定源码包启动，包含本机HTML链接经Yard打开、64 MiB文件预览及HTTPS沙箱父地址修复；成果已合入本地 `main`。HTTP与HTTPS完整页面字节、通知订阅保留和小新端7860转发恢复通过检查；最后一轮界面复验因Chrome关闭待继续。[HTML修复、部署与待复验范围](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#html-完整可视化与大文件预览2026-11-16)。当前运行版本与进程以模块 `.local/deployment.json` 为准。

2026-11-16 19:50，按本人本轮“更新”指令，正式8765从源码 `509f5415` 更新至 `28d1d835`，网页进程1258994；共享Codex daemon1870678及固定数据目录保留。1份已有浏览器订阅、提醒类别和推送密钥保持原值。HTTP与Tailscale HTTPS均正常，`/web-renderer-v8`资源、通知API和Service Worker通过检查；线上Settings通知栏在电脑和800px平板尺寸下正常，刷新后可用，页面异常及本站资源失败均为0。原小新“蓝藻标注”转发自动恢复，`xiaoxin-wsl:7860`回环访问返回HTTP 200，Pad6规则保持停止。[部署记录](../../projects/codex-yard/.local/notifications-settings-20261116/deployment/deployment-result.json)、[线上设置验收](../../projects/codex-yard/.local/notifications-settings-20261116/deployment/online-result.json)和[转发复核](../../projects/codex-yard/.local/notifications-settings-20261116/deployment/forwarding-after.json)。当前运行版本与进程以 `.local/deployment.json` 为准。

2026-11-16，本人要求“更新”，并明确同意短暂断开小新的蓝藻标注连接、更新后恢复转发。正式8765由 `7fc1e9de` 更新至源码 `6c528a80`，网页进程1213542；共享Codex daemon1870678保持原启动标识，固定数据目录保留。HTTP与Tailscale HTTPS的通知API、Service Worker及原版菜单通过验证，正式HTTPS通知设置在电脑和800px平板尺寸下均正常，页面异常及本站脚本/样式加载失败均为0。[部署记录](../../projects/codex-yard/.local/browser-notifications-20261116/deployment/deployment-result.json)与[在线验收](../../projects/codex-yard/.local/browser-notifications-20261116/deployment/online-result.json)。当前运行版本与进程以 `.local/deployment.json` 为准。

本机直连Chrome/安卓使用的FCM服务超时，Yard已配置现有 `127.0.0.1:7897` 代理用于外部HTTPS，本机与 `.ts.net` 保持直连；沿正式服务的启动参数验证FCM、Mozilla推送入口和Tailscale HTTPS均可达。各设备实际公网接收仍需开启权限后发送测试通知。原“蓝藻标注”转发已恢复到 `xiaoxin-wsl:7860`，通过该设备本地端口访问标注服务返回HTTP 200。代理前的 `.env` 和回退源码保留于本次私有部署目录。

2026-11-13，本人要求“更新正式服务”后，8765从 `df5691ea` 更新至 LifeKernel `main@9e7bdc51`，网页进程857019。仅替换Yard网页服务，共享Codex daemon1870678保持原启动标识，固定数据目录与原配置保留。正式HTTP、Tailscale HTTPS和 `/web-renderer-v4` 资源通过检查；HTTPS页面实开菜单与转发管理，电脑和平板尺寸均通过，能看到现有 `fayu-dev-tsk`、`hhu-lab-3090-tsk` 和 `Pad6`，页面异常与本站资源失败均为0。调度器正常且无在途任务；没有创建长期转发规则。运行元数据在 `.local/deployment.json`，回退版本、部署与[在线验证记录](../../projects/codex-yard/.local/port-forwarding-20261113/deployment/online-result.json)保留在本次部署目录。刷新Yard后即可从左上角进入端口转发管理。

11月8日本人明确要求“更新一下，并帮我配置好”后，正式8765更新至 `main@5dd1e3c9`，保留共享Codex后端与固定数据目录。已注册本地Yard插件市场，安装并启用 `yard-computer@codex-yard`，将Computer Use配置为这台Linux机器的X11 `:0` 桌面。缺少的ImageMagick、xclip及依赖装在用户目录，无需Codex App或sudo；`.env`保存显示器、授权文件及工具路径。KDE桌面截图需要在本机ImageMagick包装脚本中启用 `-descend`。正式HTTP/HTTPS、插件详情页、新本机对话的工具发现、桌面截图、点击和中文输入替换均已通过；测试窗口已关闭并恢复原窗口。使用时刷新Yard，新开本机对话，要求使用Computer截图即可。插件目录另返回旧 `durable` 主机、缺失文件及 `record-and-replay` 条目的错误，详情见[私人验证记录](../../projects/codex-yard/.local/standalone-plugins-20261108/deployment/result.json)。

正式8765已启用Yard常驻服务提供的独立调度，接管日、周、月、年复盘；浏览器和Codex App关闭时仍可执行，机器与Yard服务需要保持运行。切换、运行记录及验证范围见[独立定时任务](/semantic/entities/projects/codex-yard/independent-scheduling.md)。

触屏键盘与气泡、手动compact、归档及远程项目可见性的处理统一见[11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)。原版界面的宿主接口覆盖以[项目覆盖记录](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/host-interface-coverage.md)为准。

## 专题与历史

| 内容 | 入口 |
| --- | --- |
| 独立调度、正式启用与复盘任务迁移 | [独立定时任务](/semantic/entities/projects/codex-yard/independent-scheduling.md) |
| 11月用户反馈、修复与上线验证 | [交互及宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) |
| 已停止的React重建及恢复原版的依据 | [React迁移历史](/semantic/entities/projects/codex-yard/react-migration-2026-10.md) |
| 10月发布、迁址、宿主实现与旧验收安排 | [部署与迁移历史](/semantic/entities/projects/codex-yard/deployment-history-2026-10.md) |

## 维护位置（2026-10-30确认）

本人反馈 Codex Yard 无法添加 SSH、无法固定，随后明确要求把仓库挪到 LifeKernel 维护。源码、测试、说明、许可证与运行必需的固定资源从独立仓库 `main@bf1ac09183c29f3521dd5d7c23d20f36f38f3f1c` 通过 Git subtree 导入 `projects/codex-yard/`，完整 `main` 历史随导入保留。日常开发改用 LifeKernel 分支、工作树与本地提交；独立仓库的其他主题分支继续保留。

2026-11-18 首轮按本人要求推送最新版，独立仓库 `main` 从 `bf1ac091` 快进至 [3ea20408](https://github.com/Krual-T/codex-yard/commit/3ea20408ed4e64c565bed468012e6e66bfeff66e)，内容对应 LifeKernel `main@fb87a995` 的 Yard 模块，包含截至 `cfa545a2` 的启动优化、对话滚动与运行中历史恢复等已合入成果。隔离发布工作树通过类型检查与全部251项测试，[GitHub CI](https://github.com/Krual-T/codex-yard/actions/runs/44132197053) 也已成功；这一轮未更新运行服务。同日后续 DeepSeek 接入的部署及第二轮发布见上方正式服务记录。

2026-11-19 再次按本人要求同步，独立仓库 `main` 从 `aca30b56` 快进至 [11b35634](https://github.com/Krual-T/codex-yard/commit/11b3563488f48b2ea6c6bd6af55820396b06dfde)。内容树等于 LifeKernel `e779ffc7` 的 Yard 模块，最近实现为 `e6c4212b`，共更新90个文件，包含启动、侧栏、侧边对话、已读状态和发送修复。发布以前一公开版本为唯一父节点，新增可达历史只有这一条快照提交；类型检查、348项测试与[公开CI](https://github.com/Krual-T/codex-yard/actions/runs/44443315437)通过。[发布回执](../../projects/codex-yard/.local/publication-20261119/result.json)。

同日，本人在附件即时预览修复后要求部署，并明确同步其他任务的已合入改动。正式8765已部署 `44559f9c` / v39，运行版本与后台保留情况见[附件即时预览](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#附件即时预览2026-11-19)。独立仓库 `main` 随后从 `11b35634` 快进至 [6ee58a59](https://github.com/Krual-T/codex-yard/commit/6ee58a59d755849947cdf39f94b42c4fc3452b05)，内容树等于本轮发布来源 LifeKernel `f40114f2` 的整个Yard模块，共15个文件，包含附件缩略图/PDF卡片、附件独立发送、网页链接默认右栏打开与可信预览嵌入配置。与正式验收源码和发布时最新main的模块内容核对一致，新增公开历史仅一条快照提交；350项普通测试、独立CLI和九项线上资源界面回归通过，[公开CI](https://github.com/Krual-T/codex-yard/actions/runs/44462854451)成功。[发布回执](../../projects/codex-yard/.local/optimistic-attachments-20261119/publication/result.json)。

本人随后要求从 GitHub 重新拉取并在另一端口单独验证。干净 `main@11b35634` 副本位于本机 `worktrees/codex-yard/github-standalone-20261119/`，测试服务为 `http://127.0.0.1:8766`，独立数据目录为 `~/.local/share/codex-yard-verify-20261119/`。隐藏桌面App安装后完成离线安装与构建；服务复用已授权的独立CLI `0.169.1` 后端。首次完整界面约9.7秒，真实模型的API调用与网页发送、设置、侧栏草稿和390px窄屏通过；历史、侧边对话、发送、启动草稿及预览合计40项回归通过。离线复杂页面按文档使用匿名配置快照，预览脚本另补齐中英文模型提示框处理；测试服务本身使用全新Yard数据，未配置该快照。

此次确认了[收尾空回复导致重开正文缺失](/semantic/entities/projects/codex-yard/history-recovery-empty-final.md)，原文仍在完整历史中，展开该轮Work可恢复显示。启动时还遇到数据目录过长超过Unix socket路径限制，已改用上述短路径。测试实例和复现会话保留，当前在线状态需实时查询。[独立验收记录](../../projects/codex-yard/.local/publication-20261119/standalone-validation.json)。

本次直接执行 `git subtree split` 的结果含 LifeKernel 私有祖先，发布改用以前一个公开 `main` 为唯一父节点的模块快照提交。发布树与最新模块内容完全一致，新可达历史仅一个提交。后续向独立仓库同步时，仍需核对完整可达历史和目录范围；本次版本对应及验证结果见[发布记录](../../projects/codex-yard/.local/publication-20261118/result.json)。

迁入基线在隐藏 `/usr/lib/chatgpt` 和 `/opt` 的隔离环境中完成离线依赖安装、宿主构建、类型检查与全部154项普通测试，0失败、0跳过。迁移保留原版界面资源，运行状态、依赖、凭据和私人验收材料仍由模块忽略规则管理，真实会话与固定数据目录保留。

迁入已合入 LifeKernel 本地 `main`。原独立检出及完整 `.git` 归档到 `/home/Shaokun.Tang/.local/share/lifekernel/backups/codex-yard-standalone-20261030`，包含其他分支与 reflog；旧 `/home/Shaokun.Tang/Projects/codex-yard` 路径通过符号链接继续指向新模块，支持既有工具配置与已加载会话。迁址当时保留服务进程2096312，cwd变为 LifeKernel 下的新目录，未重启8765或共享daemon1870678；数据目录继续使用 `projects/agents-workbench/.local`。

本轮修复 `7c686415` 补齐 SSH 发现和连接目录保存、向原版界面声明连接能力，并接入侧栏 `pinnedThreads` 服务。SSH 配置保存到 Yard 数据目录，新增后直接用于现有传输；发现支持服务器 SSH config 的 Include。聊天固定与原对话工具共用 `pinned-thread-ids`，支持取消固定、排序及跨页面更新。

最终源码在无桌面安装环境中通过类型检查和全部157项测试，0失败、0跳过。固定 App UI `26.1013.40934` 的隔离 Chromium 页面，分别使用合成后端与实际 CLI `0.164.0`，均完成固定、刷新保留、取消固定、SSH发现、手动新增、刷新保留及选择别名连接，页面异常为0。实际CLI使用本机脚本提供方生成一轮合成历史；SSH传输为本机测试流，未访问实体远程机。私人证据入口为新模块的 `.local/ssh-pins-20261030/`。

本人随后明确回复“更新”。16:24（UTC+8），正式8765从 `bf1ac091` 更新到 LifeKernel `main@cf69495a468cabcf6d60e798bed36688dfafd07d`，网页进程变为2130715，运行目录为上述新模块；共享daemon1870678及固定数据目录保留。更新沿用双锁流程，已备份部署元数据和状态，并准备原归档源码作为回退来源。运行版本记录为新模块的 `.local/deployment.json`。

16:30的在线验收中，HTTP与Tailscale HTTPS正常；正式页面加载新版固定适配器，固定列表、SSH发现及连接能力接口正常。隔离Chromium实开正式HTTPS页面并打开SSH手动添加表单，页面异常和本站资源加载失败均为0；两台已登记SSH主机均通过只读 `thread/list` 验证。在线检查保留原连接目录、固定列表和会话内容。部署与验收回执分别位于 `.local/ssh-pins-20261030/deployment/deployment-result.json` 和同目录的 `online-result.json`。

## 本人明确的目标与变化

| 时间 | 本人要求与来源 |
| --- | --- |
| 2026-10-22 | 直观看到哪些 Agent 工作；有生产者消费者任务分发界面；主界面帮助分配任务、理清需求。首版由新工作台启动和管理自己的 Codex 任务。[最初需求](codex://threads/01a16172-42b5-7640-b643-e34ac114ad54) |
| 2026-10-23 | 自己做一个 Codex App，先看 UI；重视性能，采用 Web，避免额外捆绑浏览器内核。随后决定优先复刻基本对话，再考虑任务 dashboard。[持续开发](codex://threads/01a16762-54eb-7061-a809-c109a3523f83) |
| 2026-10-23起 | 首要支持项目，默认可从用户主目录开始，再添加项目；接入运行中的 Codex、已有历史和官方宿主工具；由 Jarvis 持续推进，UI 不确定时参考 Codex App。[对齐主线](codex://threads/01a16952-044b-7ca2-b29e-f5858a9dfde0) |
| 2026-10-24 | 希望在 iPhone Safari 添加到主屏幕；历史向上滚动自动加载，侧栏只展示主动添加项目，项目可置顶。 |
| 2026-10-26 | 以 parity 文件的主要任务推进，技术栈明确为 React + TypeScript；cwd 已确认修复，后续不再调查。[续作](codex://threads/01a175a5-e4af-7961-8466-cb0c0705c7ce) |
| 2026-10-26 原版接入 | 指出图片未展示或模糊、目标计时、静止运行圈、输入 `/` 和 `$` 缺少候选说明、动画不流畅；侧边聊天明确为右侧另一段可输入对话，主对话留在原位。要求关闭8766、用8765启动、删除旧实现；先复用原版 JS，再考虑按模块用 TS 实现。[接入需求](codex://threads/01a175e2-3bb0-7552-a6ef-4f1ae0e8dd2f) |
| 2026-10-26 模块迁移 | 确认原版界面已基本跑通，开始逐模块迁移到 React + TypeScript；先修复截图中的 `Thread project membership is not supported by this host`。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 启动入口 | 要求接管启动入口，查清具体配置及失败根因，优先接通完整依赖。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 启动优化 | 要求继续解决启动慢，尝试压到2秒以内。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 本地配置 | 要求先复制原版配置，下载 `ab.chatgpt.com/v1/initialize` 的返回并继续处理启动依赖。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 会话锁 | 先放下启动提速，要求分析原生会话锁和此前网页在App运行时继续对话的机制。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 方案重评 | 询问旧版是否绕路、是否有更好办法，以及接管 `clientCoordination` 的含义；明确是否需要排他不构成方案约束。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26 共享会话 | 批准 `App、网页 → 同一个 Codex daemon → 同一个会话运行实例`，并补充需要考虑 SSH 项目。[本次需求](codex://threads/01a176b6-5d61-7612-8a4b-ebc06b0504ca) |
| 2026-10-26至27日 官方整改 | 要求拆为聊天记录可见的独立 Codex 主对话与独立 worktree，明确不用子智能体；审查是否复用官方逻辑，再要求全部修复，继续采用 React + TypeScript。随后反馈图片无法粘贴，并要求实际排查附件链路和截图中的改名工具缺失。[本次需求](codex://threads/01a177f5-0b1c-7240-ab06-794d8a7a0427) |
| 2026-10-27 顶部标签栏 | 要求接入截图中的官方顶部工作区标签栏，并询问新版持久侧聊的保存机制及默认行为。[本次需求](codex://threads/01a17b38-cbe8-70b1-9b0e-64bc79a84e91) |

2026-10-26回看21日时，本人把开发AgentWorkbench与自己的使用困难直接联系起来：多个Agent之间切换麻烦，难以迅速辨认各任务的用途与进度、想起上下文。本人原话与回述日期统一保存在[21日复盘补充](/episodic/2026/10/21/days/reflection.md)，最初形成开发想法的具体日期尚未单独确认。“集中处理澄清与验收”仍是Jarvis根据[使用回顾](/episodic/2026/10/21/investigations/codex-usage.md)提出的产品判断。多worker、生产者消费者队列和集中dashboard保留为后续构想，部署人数与机器范围尚未确定。

## 访问与数据

正式入口为[本机8765](http://127.0.0.1:8765/)与[Tailscale HTTPS8765](https://shaokun.taildeb999.ts.net:8765/)。最新部署来源和进程从模块`projects/codex-yard/.local/deployment.json`核对；固定实例数据继续位于`projects/agents-workbench/.local`。更新服务按模块AGENTS执行，保留用户数据和现有daemon。10月旧部署路径与回退材料从部署历史回查。
