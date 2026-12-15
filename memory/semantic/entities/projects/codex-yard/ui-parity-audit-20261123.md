---
type: Diagnostic
title: Yard 对话、侧栏与文件的原生对齐审查
description: 11月23日对话、侧栏和文件的原生差异诊断与隔离复现；后续44项实施、消息块丢失修复及验收统一见修复Items
tags: [codex-yard, ui, rendering, conversation, sidebar, files]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - id: user-audit-request-20261123
    resource: conversation://codex/01a20442-0e33-7c43-b9bb-8e033dc84b7e
    author: human:tang-shaokun
    title: 要求审核对话、侧栏、文件与原生的差异，反馈首条消息、空侧聊、Summary、图标缩略图和放大布局问题，排除Changes
  - id: ui-audit-report-20261123
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/ui-parity-audit-20261123/report.md
    author: agent:jarvis
    title: 正式构建来源8a7e25e8与固定原生26.1013.40934的隔离浏览器及源码对照，含分区报告与证据
---

2026年11月23日，汤少坤要求系统审查 Yard 与原生的功能、状态和样式差异，重点为对话区、侧边栏、文件区和渲染。本人明确排除 Changes/change；侧边聊天期望首次发送消息才算创建，打开空草稿不应留下持久聊天。

本轮只审查并保存证据，未修改产品代码、正式服务或真实用户会话。以下为审查时状态。本人随后要求全部登记并持续推进，当前实施状态统一见[修复Items](/semantic/entities/projects/codex-yard/ui-parity-items.md)。此前侧聊、动效和状态修复的历史分别见[侧边对话](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md)、[交互动效](/semantic/entities/projects/codex-yard/interaction-motion.md)和[状态归属](/semantic/entities/projects/codex-yard/thread-state-ownership.md)。

11月25日补查发现此前文件区审查遗漏了“保留右侧树、左侧打开正文”和原版文件工具栏的对齐要求，已新增[Item 45](/semantic/entities/projects/codex-yard/ui-parity-items.md#item-45文件树正文布局与视觉细节)。初步修复接入原版树核心并于19:58部署，但宽桌面与手机验收遗漏了桌面文件区收窄的条件。本人随后指出图标、蓝色与路径仍不一致；取得固定原版运行截图后，补齐原版12px箭头重映射、蓝色树开关、路径栏及文件名标签，并修复399px桌面文件区因面板宽度小于520px而被误判为手机布局的问题。21:31部署49f0f2fb，正式HTTP宽桌面、399px面板和HTTPS深色窄屏通过；实现与验收范围统一见该条目，保留初次验收遗漏的说明。

## 已复现的主要缺陷

| 问题 | 机制与原生对照 |
| --- | --- |
| 首页首次发送，用户消息暂时消失，只剩 Thinking | 首页 pending 在 turn/start 成功后撤下，新 thread scope 没有接到它。空 items 回执后显示数量由 1 变 0，规范 userMessage 到达后恢复 1。原生更新同一 placeholder，持续保留原输入。应交接 pending 与 clientUserMessageId，收到规范消息再去重撤下。 |
| Summary 的成稿文件随历史窗口变化 | Outputs 仅重扫 page.turns，初始加载最近两轮；正文导航的旧历史另存窗口。12轮夹具中，首轮文件已在正文显示，Summary 仍为空。原生按 conversationId/hostId 归集产物。应维护会话级集合，分页只影响正文。 |
| 打开空侧聊即持久化 | 点击即 fork，参数 ephemeral:false、attachToSource:true。子聊无用户消息、无 turn/start，关闭刷新仍在 Summary。固定原生本地默认也点击时创建，但用 ephemeral:true 并处理空临时对话清理。用户要求的持久化边界为首次发送，可先保留本地草稿。 |
| 全宽文件/侧聊仅覆盖主区 | Yard 工具 tabs 没有主对话 surface，放大时主对话被隐藏。原生有 chat/content 的 full/split 模型；主对话标签是否可见依工作区模式。本轮原生本地文件模式也仅显示文件标签，但仍保留主对话输入框，Yard 文件全宽会隐藏输入框。 |
| 右栏开关与主区宽度硬切 | 正常动效偏好下各采样32帧，右栏宽度仅0/759.25px，主区仅951/499.75px，transition为0s、无运行中动画。原生协调可见进度、面板尺寸和卸载时机。 |
| 非图片附件点击直接下载 | 已发送 docx/xlsx/pptx 共用整卡 download 链接，点击 docx 实际下载且无预览tab；同文件从 Summary Sources 已能打开预览。主点击应复用该预览入口。 |

此审查阶段发现的原生文件引用等8类特殊回复组件，后续已由[Markdown 渲染记录](/semantic/entities/projects/codex-yard/markdown-rendering.md)记载接入与本机发布。本批实施继续回归这些组件；其余状态统一见修复Items。

## 功能、状态和样式差异

| 区域 | 当日结论与证据范围 |
| --- | --- |
| 计划 | 双 renderer 已复现结构化步骤进度、Plan独立卡、右侧索引及实施入口缺失；Yard已有Plan模式和文本路径，文本被归入折叠Work。 |
| 压缩上下文 | 双 renderer 已复现 Compacting context / Context automatically compacted 缺失；item进入stream后被活动白名单过滤。 |
| 审批 | 命令策略修订 Allow similar commands 已复现缺失；网络策略修订为静态确认。Yard字符串决策枚举过滤了对象型选项。普通审批已有。 |
| Hook/模型改路 | 静态确认丢弃相关通知，缺Hook结果反馈和原生特定reason的改路提示；未做真实Hook运行。automaticApprovalReview受gate影响，保留为观察项。 |
| 左栏状态 | 已复现systemError红色错误状态丢失、阻塞等待输入仍显示Working转圈；未读点跟标题而运行圈在行尾，状态槽未对齐。当前桌面正文、用户气泡和主列基本对齐。 |
| 左栏分组与操作 | 已复现原生聊天分组成员被剔除，菜单缺手动已读/未读、移到项目/分组、永久删除等。Fork/Copy已有正文顶栏入口；归档恢复已有Settings入口，缺即时Undo。 |
| 左栏偏好 | 折叠状态在刷新后丢失；缺排序/组织视图、手动重排和分组管理入口。原生排序菜单已运行核对，拖拽/多选未逐分支运行。聊天hovercard和长标题滚动为静态差异。 |
| 图标与缩略图 | 普通附件均FileText，文件区主要Folder/File，缺原生类型映射。原生编辑器tile有Office/PDF缩略图链路，Yard缺此链路；原生已发送本地卡片通常显示类型图标，不将所有卡片都算作缺缩略图。图片附件已有预览。 |
| Outputs完整性 | 纯模型验证最多16文件静默截断、纯生成图片事件漏收；静态确认HEAD/网络失败撤掉文件、折叠清空并重扫。应保留成功条目，区分缺失与暂时错误，并显示补全/重试。 |
| 文件查看 | CSV仅源码，缺TSV/XLSM/IPYNB/TEX分派；代码预览缺高亮、查找和行定位。原生分派链已核对，未逐格式运行。Office编辑/批注属README明确只读范围，另行决定。 |

Sources 已有“已读取来源”的 stream 缓存，收上传附件、Web/MCP，并非每切一轮都重置；首次打开仍缺全会话历史补全。成稿文件由 Outputs 收集，用户描述的开题报告消失优先对应 Outputs 问题。两者应按 hostId/threadId 归集，保留各自来源语义。

## 修复顺序与验证范围

建议先处理首条 pending 交接、原生引用和会话级 Summary；随后修正空侧聊持久化边界；再统一主对话/内容的布局与动效，补状态、左栏操作、附件预览及类型图标/缩略图。验收需覆盖延迟/重复消息、翻历史与刷新、草稿取消与首发失败、full/split返回和输入目标、快速反向开合及减少动效。

源码基线为 `main@c7eed818`，浏览器使用正式构建来源 `8a7e25e8`；原生固定为 `26.1013.40934`，通过 Yard native host 启动原始 renderer。夹具使用临时目录和一次性 fake daemon、声明CLI身份 `0.169.1`，没有真实模型调用。成功实验页面脚本异常均为0。桌面协议夹具与静态审查覆盖在[完整报告](../../../projects/codex-yard/.local/ui-parity-audit-20261123/report.md)逐项标明；手机真机、真实CLI Hook/网络策略、全量远端格式矩阵、全部快捷键和最新版App不在本轮完成声明内。

同一夹具的原生也有 `0 previous messages` 和 Work 中的重连历史，未将它们认定为 Yard 新缺陷。基础工具、终态、异步问题、follow-up/steer、普通审批、Markdown/图片和Office/PDF只读预览已有相应路径。
