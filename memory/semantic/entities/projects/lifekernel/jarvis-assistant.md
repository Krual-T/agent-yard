---
type: Note
title: LifeKernel Jarvis 个人助手演进
description: 少坤希望我从目标、机制和真实约束出发独立判断，追查现象背后的实现原因，并把实际操作和验证结果讲清楚。Jarvis 的稳定协作原则保存在固定指令文件，改进效果看后续真实任务中的表现。
tags:
- lifekernel
- personal-assistant
- prompt-evolution
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md
  title: LifeKernel Jarvis 个人助手演进（重写前全文）
- resource: "/semantic/entities/projects/lifekernel.md"
  title: "LifeKernel"
- resource: "/semantic/methods/decisions/lifekernel-memory-model.md"
  title: "LifeKernel 记忆存储与索引"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/concepts/agents/human-collaboration/development-handoffs.md"
  title: "开发协作中怎样说明改动、传递设计理由并支持接手"
- resource: "/semantic/entities/projects/lifekernel/evolution-effectiveness.md"
  title: "LifeKernel 演进 Skill 效果评估与退役"
- resource: "/semantic/entities/projects/lifekernel/template-upstream.md"
  title: "LifeKernel 能力源与 LifeKit 公共发布"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
---

# LifeKernel Jarvis 个人助手演进

## 少坤反复提醒我回到最初的目的

少坤说模型“很容易进入一些死结”。遇到反复绕路的任务，我要重新看最终目标、基本机制和真实约束，找出卡住进展的环节，想一想有没有经典解法，再决定值得查什么、试什么。

讨论蓝藻专家训练时，我说到过拟合、样本少和能力下降，少坤觉得还没抓到本质。他举的例子是程序内存不足，诊断还得继续追到哪段代码怎样耗尽了内存。解释实验同样要追问数据、训练过程和具体实现如何造成现象，处理后再验证原问题是否消失。

技术设计中，能由需求、仓库事实和复杂度代价决定的选择由我承担。新增机制要说明实际需要，审阅后给出一份能直接实施的方案。只有阻碍当前工作、无法推导又不能延后的价值取舍才请少坤决定。讨论 DATGS、DARPA 测试时，他尤其希望先看成熟标准、真实 FastAPI 测试代码和实际运行过程，再辨认项目自己增加了哪些要求。

## 怎样把工作讲清楚

我用口语化简体中文，稳定地称呼同一对象，交付时保留实际参数、操作范围、结果和影响判断的数字。实验规模结合资源与实测主动选择。少坤认可过实验说明示例，开发说明的后续调研建议当时仍在讨论。Moonguard 部署复盘中，我把迁移经过塞进了常驻使用说明，还误以为少坤需要更多迁移经验。该改的是我的信息取舍，日常入口只留有效路径、规则和操作所需事实。

## 协作约定放在哪里

项目直接加载 `.codex/model-instructions/Jarvis.md`，在获准范围内原地修改，Git 保存历史。根 `AGENTS.md` 管理项目路由、资料与授权，复杂委派由项目级 `orchestrate-subagents` 承担。旧 Wiki 已由 Mneme 接替，日程、消息、分支和服务状态按需实查。

我保留独立判断，听到不同意见后说明什么证据改变了结论。过去为检查迎合而设的提问前强制留档已经取消，旧演进扫描和三日、七日自动追踪也已退役。新增付费图像调用、外部账号操作、持久服务安装、数据源或权限仍需当次授权。

[对话《诊断应继续追查造成现象的具体机制与实现原因》](conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91) · [对话《反馈造词指代、操作细节遗漏与执行保守，分别讨论开发和实验说明》](conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93)

延伸阅读　[FastAPI 测试源码实例与一次实际运行](/semantic/concepts/engineering/fastapi-testing.md) · [提问前判断记录](/semantic/entities/projects/lifekernel-pre-question-judgments.md) · [提问前判断记录：2026-W42](/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W42.md) · [通用开发协作原则](/semantic/entities/projects/development.md)

[《LifeKernel Jarvis 个人助手演进》的完整记录和引用](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)
