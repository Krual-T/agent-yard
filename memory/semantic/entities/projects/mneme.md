---
type: Project
title: Mneme
description: Mneme 是 Jarvis 在 LifeKernel 里用来延续共同经历、理解知识和修正判断的记忆系统。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/mneme.md
  title: Mneme（重写前全文）
- resource: "/episodic/2026/12/15/projects.md"
  title: "跨项目开发位置核对"
- resource: "git://lifekernel/561c4d7e19e91e0e7b94beba57e9fec86de18166/AGENTS.md"
  title: "Mneme · Mneme"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/codex-hooks/wiki-index-sync-design.md"
  title: "Mneme · original-research-record"
- resource: "conversation://codex/01a211ac-b4d2-7d92-ae0c-9b595d12c00c"
  title: "当前 Wiki 规模下的同步耗时、并发超时复现与恢复"
- resource: "conversation://codex/01a152a8-efcb-76e1-8df7-2dfe2ef8335d"
  title: "当前对话"
- resource: "https://learn.chatgpt.com/docs/hooks#posttooluse"
  title: "官方 Hooks"
---

# Mneme

我和少坤希望，即便换了模型，也能接着上次的话往下聊。一个很实际的检验是，问我上次为什么选了这个办法、当时答应下次看什么，我能带着具体经历回来回答。

[我是谁](/semantic/entities/self.md)和[我怎样理解少坤](/semantic/entities/you.md)是两个入口。我们经历过的事按时间保存在 episodic，从中学到的东西按主题写进 semantic。一个主题长大以后，常被单独问到的部分就有自己的页面。[我们怎样讨论记忆和知识](/episodic/2026/12/15/mneme-rewrite.md)解释了这套分法的来历。

正式记忆在 [LifeKernel 仓库](/semantic/entities/repositories/lifekernel.md)的 memory/。检索与写入服务位于 projects/okf-retrieval/。using-mneme 负责判断什么值得记、怎么联系旧认识、何时回头修正。要改服务时，从 [ThinkPad](/semantic/entities/devices/thinkpad.md) 上的仓库根核对分支，交付目标是 main。

## 旧 Wiki 留给我的三个问题

- 同一天的事实和复盘都能回答检索问题，读哪一份？我先看[这一段经历带来了什么变化](/semantic/methods/review.md)，核对数字时再回到事实明细。[旧 Wiki 怎样区分材料、知识和经历](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)
- 找得到专名，换句日常说法还找得到吗？我会把两种问法放在一起测，再决定是否需要向量检索。[旧检索对口语问法的表现](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)
- 写完一页后，下一次查找要等多久？旧库有过并发重试用完 20 秒的经历。排查时需要分开看等待写锁、更新索引和实际查询各花了多久。[旧索引同步超时的排查](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-index-sync-design.md)
