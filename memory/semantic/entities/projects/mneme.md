---
type: Project
title: Mneme
description: Mneme 是 Jarvis 在 LifeKernel 里用来延续共同经历、理解知识和修正判断的记忆系统。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/mneme.md
  title: Mneme（重写前全文）
- resource: "/episodic/2026/12/15/projects.md"
  title: "跨项目开发位置核对"
---

# Mneme

我和少坤希望，即便换了模型，也能接着上次的话往下聊。一个很实际的检验是，问我上次为什么选了这个办法、当时答应下次看什么，我能带着具体经历回来回答。

[我是谁](/semantic/entities/self.md)和[我怎样理解少坤](/semantic/entities/you.md)是两个入口。我们经历过的事按时间保存在 episodic，从中学到的东西按主题写进 semantic。一个主题长大以后，常被单独问到的部分就有自己的页面。[我们怎样讨论记忆和知识](/episodic/2026/12/15/mneme-rewrite.md)解释了这套分法的来历。

正式记忆在 [LifeKernel 仓库](/semantic/entities/repositories/lifekernel.md)的 memory/。检索与写入服务位于 projects/okf-retrieval/。using-mneme 负责判断什么值得记、怎么联系旧认识、何时回头修正。要改服务时，从 [ThinkPad](/semantic/entities/devices/thinkpad.md) 上的仓库根核对分支，交付目标是 main。
