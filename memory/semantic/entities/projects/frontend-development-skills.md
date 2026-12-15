---
type: Integration Note
title: 前端开发 Skills 的选型与安装
description: 少坤为前端开发选用了 Vercel 的三个技能和 Anthropic 的 frontend-design，分别处理组件设计、React 性能、界面审查和视觉设计。四项都在他的 ThinkPad 上通过了 Codex 加载验证，实际开发收益尚未评估。
tags:
- skills
- frontend
- react
- codex
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/frontend-development-skills.md
  title: 前端开发 Skills 的选型与安装（重写前全文）
- resource: "conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe"
  title: "前端开发 Skills 的选型与安装 · owner-request"
- resource: "https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278"
  title: "前端开发 Skills 的选型与安装 · vercel-upstream"
- resource: "https://github.com/anthropics/skills/tree/dbd4588f9e1033efb41dad4bef2f7947c8993d44"
  title: "前端开发 Skills 的选型与安装 · anthropic-upstream"
---

# 前端开发 Skills 的选型与安装

讨论 DARPA 共用 Agent UI、工具抽象和开闭原则时，少坤选定了四个前端技能。按工作中的问题来选用最方便。

- `vercel-composition-patterns` 用于设计复合组件、拆分状态与 UI、整理可复用接口，目录为 `composition-patterns`。
- `vercel-react-best-practices` 用于检查 React 和 Next.js 的请求、加载及渲染性能，目录为 `react-best-practices`。React 19 和 Next.js 专属建议要先核对项目版本。
- `web-design-guidelines` 用于审查无障碍、焦点、交互、动画及内容显示。上游要求每次审查重新获取 `vercel-labs/web-interface-guidelines/command.md`，远程规则会随上游变化。
- `frontend-design` 用于确定视觉方向、字体、配色和布局，设计时遵循少坤的要求及项目已有设计系统。后两项的目录名与技能标识相同。

我用 Codex `skill-installer` 将上游原版安装到 `Shaokun.Tang-ThinkPad` 的 `/home/Shaokun.Tang/.codex/skills/`。前三项取自 `vercel-labs/agent-skills` 提交 `063bee94c3f4df8453406c830b0a7df0f2860278`，第四项取自 `anthropics/skills` 提交 `dbd4588f9e1033efb41dad4bef2f7947c8993d44`。此次未安装 `solidifier` 或完整 Impeccable 工具集，也未改动法雨开发机和 DARPA 代码。

四项均通过 `quick_validate.py`，独立启动的 Codex CLI `0.162.1` app-server 强制刷新后均显示 `enabled: true`、`scope: user`。当时还没有在 DARPA 任务中比较使用效果。安装脚本拒绝覆盖已有目录，升级前先看上游差异，需要回退时可把原目录移出搜索路径并保留副本。

[《前端开发 Skills 的选型与安装》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/frontend-development-skills.md)
