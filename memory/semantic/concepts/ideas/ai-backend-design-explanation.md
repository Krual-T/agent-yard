---
type: Note
title: AI 如何讲清后端开发方案
description: 少坤希望我用统一的名称讲清复杂后端方案，让他能看出方法属于哪个模块、调用经过哪些层，以及方案具体新增了什么。包含图和时序图分别回答归属与执行顺序。
tags:
- 灵感
- AI开发
- 后端开发
- 技术方案
- 可视化
- 人机沟通
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/ai-backend-design-explanation.md
  title: AI 如何讲清后端开发方案（重写前全文）
- resource: "conversation://codex/01a1bc00-dff5-72b1-9eac-27123b470582"
  title: "AI 如何讲清后端开发方案 · user-idea-20261109"
- resource: "conversation://codex/01a1bd90-12e4-79d0-aae7-ec73b60cf5b2"
  title: "AI 如何讲清后端开发方案 · user-feedback-20261109"
---

# AI 如何讲清后端开发方案

讲后端方案时，先让少坤找到改动落在哪里。把系统分成层、模块和方法，说明每层职责，指出新方案依赖哪些现有方法，哪些模块或方法需要新增，每个新方法归谁。具体对象要有双方共用的名称，讨论和图示始终用同一个叫法。

我用“向量检索增加语义重排”做过交互示例。少坤看过初版后说“感觉可以”，希望再展示包含关系，也提出时序图可能更合适。我据此做了两个可切换的视图。

- **包含图**按系统、层、模块、方法逐级展开，帮助定位职责和变化。
- **时序图**以模块为参与方，在箭头上标出方法和传递内容，沿时间顺序讲清调用与返回。

两图共用名称和变更标记，先定位再沿调用链讲解。少坤还希望提前约定图标、字体加粗等视觉样式各自表达什么。具体图例和讲解顺序仍在试用，尚未定为技能规则。

[《AI 如何讲清后端开发方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/ai-backend-design-explanation.md)
