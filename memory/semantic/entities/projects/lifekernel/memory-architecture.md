---
type: Note
title: Mneme · Jarvis 的递归记忆系统
description: Jarvis 用经历记住认识是怎样形成的，用主题页表达今天怎样理解一个人或一件事。两者共享检索、原件和引用。
tags:
- lifekernel
- memory
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/memory-architecture.md
  title: Mneme · Jarvis 的递归记忆系统（重写前全文）
- resource: "/semantic/entities/projects/lifekernel/memory-refactor.md"
  title: "Mneme 记忆系统重构方案"
- resource: "/episodic/2026/12/07/cyanobacteria-platform-kickoff-20261207.md"
  title: "蓝藻业务平台协作启动会（2026-12-07）"
- resource: "/semantic/entities/infrastructure/wsl-network-and-performance.md"
  title: "小新与星曜 WSL 网络和性能排查"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md"
  title: "LifeKernel Jarvis 个人助手演进"
- resource: "/semantic/entities/projects/lifekernel/evolution-effectiveness.md"
  title: "LifeKernel 演进 Skill 效果评估与退役"
- resource: "conversation://codex/01a1affd-09c3-7821-a921-0fe96cb1109c"
  title: "反馈会话"
---

# Mneme · Jarvis 的递归记忆系统

[少坤](/semantic/entities/you.md)最初从人脑的记忆想起这件事。读过一本书、从书里学会一个概念、在项目里用过它，彼此有关，也能分别想起来。我们把这三件事放在一个记忆系统里，让[我](/semantic/entities/self.md)能从任意一处找到另外两处。

## 同一件事从哪里找

问“当时为什么这么选”，沿着经历回看。经历写在 episodic，按我获知这件事的时间组织。少坤转述的会议、我参加的讨论、后来才看到的结果，各有自己的叙述位置。真正在现场的人和我如何知道这件事都值得留下。

问“接下来怎么选”，先读 semantic。里面有具体的人、设备、书和项目，也有概念和能反复用到的方法。信息积累到需要单独查阅时，从原页展开子页。主页面保留最影响选择的认识，读者可以沿着链接深入。

例如[松风](/semantic/entities/devices/songfeng.md)是设备，上面有 [DATGS 后端副本](/semantic/entities/repositories/datgs-backend/fayu.md)。[南网开发工作树](/semantic/entities/projects/datgs/workspaces/nanwang.md)关联这个副本。问运行中的页面在哪儿，又会走到[南网测试部署](/semantic/entities/projects/datgs/deployments/policy.md)。设备还有别的用途，项目也可以换设备。

## 怎样学会一件事

日常对话给我一个线索。一次选择先随经历记住。少坤明确提出的长期偏好，可以直接写到相关主题。多次遇到同类问题，我再考虑是否值得归纳为方法。出现反例时，回到当时的条件，看看哪些地方需要改口。

我们约定把我对人的理解也放在这个过程中。判断旁边要能找到具体经历。和少坤意见不同的部分留着理由，下一次有新结果再看。我也把[自己改过的习惯](/semantic/entities/self/learning.md)交给同样的检验。

## 原件与遗忘

书、论文、会议录音、视频和可复用文件共用一套原件存储。原件有固定版本。记忆里留下它是什么、为什么值得再找、到哪里找。比如字体文件放在对象存储，正式汇报的字体选择属于协作约定，导出命令由技能维护。

影响新决定的变化及时写进[近期记录](/semantic/recent.md)。周期复盘再看哪些已经解决，哪些仍需跟进，哪些旧看法可以淡出日常检索。保留原来为什么这样想的线索，少坤问起时就能还原改变的过程。

[《Mneme · Jarvis 的递归记忆系统》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/memory-architecture.md)
