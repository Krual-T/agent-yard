---
type: Note
title: DARPA 实践中的个人收获
description: 少坤回顾 DARPA 实践时，把架构选择、并行开发、Agent 评测与观测、复杂交互表达、知识再加工和团队沟通列为主要收获。他还主动建设团队 Skill，希望提高协作效率。
tags:
- fayu
- darpa
- learning
- personal-reflection
- skills
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/learning-and-reflection.md
  title: DARPA 实践中的个人收获（重写前全文）
- resource: "/semantic/entities/projects/darpa-dev-environment.md"
  title: "DARPA 开发机前后端联调环境"
- resource: "/semantic/entities/infrastructure/fayu-langfuse-performance.md"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留"
- resource: "/semantic/entities/projects/darpa/knowledge/summary-quality.md"
  title: "DARPA 摘要内容质量核查"
- resource: "/semantic/entities/projects/darpa/development-history.md"
  title: "DARPA 开发环境历史与提交映射"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/days/facts.md"
  title: "2026-10-12 日事实记录"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/days/facts.md"
  title: "2026-10-13 日事实记录"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/days/facts.md"
  title: "2026-10-14 日事实记录"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/days/facts.md"
  title: "2026-10-15 日事实记录"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/days/facts.md"
  title: "2026-10-16 日事实记录"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/days/facts.md"
  title: "2026-10-17 日事实记录"
- resource: "conversation://codex/01a15df2-0f9c-7423-854d-04130f4733c9"
  title: "DARPA 实践中的个人收获 · change-summary-audience-20261021"
- resource: "conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab"
  title: "DARPA 实践中的个人收获 · owner-weekly-learning-20261018"
---

# DARPA 实践中的个人收获

## 少坤在 DARPA 实践中学到了什么

少坤觉得，对当时公司这类应用，共用一个底层 Harness，再从中衍生不同业务应用最合适。他也把这个思路用到了前端。随着并行任务增多，过去一直没太理解的 Git worktree 逐渐用得熟了，隔开几项工作带来的便利也变得具体。

他对智能体评测有了初步理解，开始熟悉评测需要哪些步骤和内容，也发现查看 Agent traces 能帮助定位很多问题。遇到多种状态交织的界面，他会让 Codex 借助可视化，把每种状态下希望看到的效果讲清楚。知识加工则需要在实际使用中不断发现问题、重新处理，摘要完成后仍可能出现拒答就是一个例子。

## 怎样把工作讲给团队听

少坤把几轮 PR 改写形容为“在一起把这批工作的思路理清”。他希望我考虑不了解代码背景的同事和很少细读 PR 的领导，按职责和能力组织变化，先交代目的和直接效果，再说明关键机制。重点可以加粗，能简写就简写，减少生硬的 AI 腔。

少坤还提到自己在这段实践中新增和完善了许多 Skill。团队 Skill 是他主动发起的，希望提高团队效率，有时间还想继续设计类似工具。当时的工作涉及表达、研究、观测、评测主持、前端和产品经理入口，既有新建，也有接入和改进已有内容。旧 Wiki 时期还调整过 `using-wiki` 的递归整理方式，现行记忆由 Mneme 维护。

他另外记住了一种提问方法，遇到问题时先想想这个领域经验丰富的人会怎样处理，借这个视角打开思路。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [产品经理 Skills 的单入口安装](/semantic/entities/projects/product-management-skills.md) · [DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md)

[《DARPA 实践中的个人收获》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/learning-and-reflection.md)
