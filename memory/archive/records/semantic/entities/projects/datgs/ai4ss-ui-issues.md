---
type: Issue Log
title: AI4SS UI 问题入口
description: 按专题和原编号查找UI反馈、修复、验收及截图依据
tags:
- work
- datgs
- ai4ss
- frontend
- ui
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-10T23:53:58+08:00'
sources:
- id: answer-checkpointer-diagnosis-20261110
  resource: command://ssh/fayu-dev-tsk/2026-11-10-ai4ss-answer-and-checkpointer-diagnosis
  author: agent:jarvis
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
---

# AI4SS UI 问题入口

本组记录覆盖2026-10-30至11月10日的反馈、排查和验收。问题原编号、本人要求、修订结果与验证边界保留在各专题页；前端部署按[前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)及各专题的确认日期核对。

## 专题入口

| 想查什么 | 入口 |
| --- | --- |
| 首轮空间、项目、输入与文件入口设计 | [工作区布局](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md) |
| 长对话滚动、搜索、运行冲突与消息编辑 | [对话与搜索](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md) |
| Dashboard、目录、面板和页签细化 | [导航与面板](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md) |
| 示例清理、成果打开失败与预览工具栏 | [文件与预览](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md) |
| 10月31日真实UI和前后端续验 | [集成验收](/archive/records/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md#10月31日集成验收) |
| 截图原件与编号 | [截图依据](/semantic/entities/projects/datgs/ai4ss/ui/visual-evidence.md) |

## 按原问题编号查找

| 编号 | 问题及记录 |
| --- | --- |
| 1 | [页面疑似出现多余的纵向滚动](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#1-页面疑似出现多余的纵向滚动) |
| 2 | [去掉容器边界细线](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#2-去掉容器边界细线) |
| 3 | [空间栏与项目画布的布局关系（已确认）](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#3-空间栏与项目画布的布局关系已确认) |
| 4 | [Dashboard不显示“研究 / 撰写”切换](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#4-dashboard不显示研究--撰写切换) |
| 5 | [返回Dashboard出现空帧，需统一设计双向切换](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#5-返回dashboard出现空帧需统一设计双向切换) |
| 6 | [每个任务的新建对话入口、展开节点与项目初始页六选项](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#6-每个任务的新建对话入口展开节点与项目初始页六选项) |
| 7 | [交付与验证](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#7-交付与验证) |
| 8 | [项目文件入口与操作逻辑重新讨论](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#8-项目文件入口与操作逻辑重新讨论) |
| 9 | [空间与项目选择、管理入口](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#9-空间与项目选择管理入口) |
| 10 | [会话输入区质感、暂停按钮与聚焦红线](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#10-会话输入区质感暂停按钮与聚焦红线) |
| 11 | [项目图标、左侧导航与上传区（2026-10-31新增）](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#11-项目图标左侧导航与上传区2026-10-31新增) |
| 12 | [空间项目管理与视觉统一验收（2026-10-31）](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#12-空间项目管理与视觉统一验收2026-10-31) |
| 13 | [长对话带动右栏一起滚动（已修复）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#13-长对话带动右栏一起滚动已修复) |
| 14 | [联网搜索入口与持久开关](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#14-联网搜索入口与持久开关) |
| 15 | [Dashboard恢复、切换闪回与内容区拖宽（2026-10-31）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#15-dashboard恢复切换闪回与内容区拖宽2026-10-31) |
| 16 | [工作区配色、等待回答与来源图标（PR1318已部署）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#16-工作区配色等待回答与来源图标pr1318已部署) |
| 17 | [研究发起显示Conflict，随后运行失败（2026-10-31）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#17-研究发起显示conflict随后运行失败2026-10-31) |
| 18 | [清理临时示例文档与首页演示数据（2026-10-31）](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#18-清理临时示例文档与首页演示数据2026-10-31) |
| 19 | [打开成果文件显示Not Found（2026-10-31）](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#19-打开成果文件显示not-found2026-10-31) |
| 20 | [Dashboard切换错位与问题生成状态空档（2026-10-31反馈，11月1日交付）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#20-dashboard切换错位与问题生成状态空档2026-10-31反馈11月1日交付) |
| 21 | [项目目录搜索与首页／项目推移感（2026-11-01）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#21-项目目录搜索与首页项目推移感2026-11-01) |
| 22 | [研究空间与项目的视觉层级混淆（2026-11-01）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#22-研究空间与项目的视觉层级混淆2026-11-01) |
| 23 | [编辑气泡、重新执行配色与回车提交（2026-11-01）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#23-编辑气泡重新执行配色与回车提交2026-11-01) |
| 24 | [文件预览工具栏图标与样式（2026-11-02）](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#24-文件预览工具栏图标与样式2026-11-02) |
| 25 | [项目右侧任务列表独立滚动与知识素材固定（2026-11-02）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#25-项目右侧任务列表独立滚动与知识素材固定2026-11-02) |
| 26 | [圆角与页签过渡、对话管理及创建描述（2026-11-02）](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#26-圆角与页签过渡对话管理及创建描述2026-11-02) |
| 27 | [过程说明下显示收藏回答（main已撤回，develop PR1403待合并）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#27-过程说明下显示收藏回答2026-11-10) |
| 28 | [存档数据库失效连接导致运行失败（main已撤回，develop PR1032待合并）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#28-发送你好后因存档数据库连接断开而失败2026-11-10) |
| 29 | [对话并发修复（develop PR1038已合并并部署5006）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#29-新建研究被空间占用拦截2026-11-10) |
| 30 | [普通发送进入下一轮任务与乐观显示（develop PR1409已合并，尚未部署）](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#消息队列与乐观显示pr1409已合入develop) |
