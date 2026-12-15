---
type: Issue Log
title: AI4SS UI 问题入口
description: AI4SS 首轮 UI 反馈集中在空间与项目的层级、对话和面板的独立操作、成果访问及任务运行状态。几项运行修复走了不同的分支和部署路径，复验时要先确认使用的版本。
tags:
- work
- datgs
- ai4ss
- frontend
- ui
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-ui-issues.md
  title: AI4SS UI 问题入口（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md"
  title: "AI4SS 导航与面板细化"
- resource: "/episodic/2026/10/31/ai4ss-acceptance-2026-10-31.md"
  title: "AI4SS 10月31日集成与续验记录"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md"
  title: "AI4SS UI 截图依据"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "拆分前原文及完整来源"
---

# AI4SS UI 问题入口

### 从用户操作定位问题

首轮 30 项反馈中，许多看似局部的视觉问题都牵涉工作区的使用方式。空间栏与项目画布怎样排列、Dashboard 和项目怎样双向切换、在哪一级新建项目或对话，共同决定用户能否看懂自己正在操作什么。

- **工作区与导航（1—12、15、20—22、26）** 涉及页面多余滚动和细线、空间与项目管理、首页六个启动选项、项目目录搜索、输入与上传、页签及面板过渡。切换时尤其要检查空帧、闪回、错位和问题生成期间的状态空档。
- **对话与任务（13、14、16、17、23、25）** 长对话带动右栏滚动的问题已修复。右侧任务列表还需独立滚动并固定知识素材。其他反馈包括联网搜索开关持久化、等待回答、来源图标、编辑后回车提交，以及发起研究出现 `Conflict` 后运行失败。配色、等待回答和来源图标随 PR #1318 部署。
- **文件与预览（18、19、24）** 涉及清理临时示例和首页演示数据、打开成果出现 `Not Found`，以及预览工具栏的图标和样式。

### 这一轮结束时的运行修复

过程说明下显示收藏回答（27）和存档数据库失效连接导致运行失败（28）的改动已从 `main` 撤回，转到 `develop` 的 PR #1403、#1032，当时均待合并。对话并发修复（29）随 `develop` PR #1038 合并并部署到 5006。普通发送进入下一轮任务与乐观显示（30）随 `develop` PR #1409 合并，当时尚未部署。复验普通发送时，需先确认环境已包含 #1409。

延伸阅读　[AI4SS 工作区布局与首轮修订](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md) · [AI4SS 文件清理与预览问题](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [AI4SS 对话、搜索与运行问题](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)

[《AI4SS UI 问题入口》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-ui-issues.md)
