---
type: Method
title: 少坤怎样看实验、开发交付和周报
description: 少坤怎样复核实验、理解工程改动、阅读周报和接收文件。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: "conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93"
  title: "少坤怎样看实验、开发交付和周报"
- resource: "conversation://lifekernel/2026-10-18-pr-retrospective-expression"
  title: "少坤怎样看实验、开发交付和周报"
- resource: "conversation://lifekernel/2026-09-20-company-weekly-itemization-and-plan-style"
  title: "少坤怎样看实验、开发交付和周报"
- resource: "conversation://codex/01a17d2e-a9c8-7742-ab72-1d1daab53a54"
  title: "少坤怎样看实验、开发交付和周报"
- resource: "conversation://lifekernel/2026-09-06-delivery-channel-confirmation"
  title: "少坤怎样看实验、开发交付和周报"
---

# 少坤怎样看实验、开发交付和周报

## 实验

先给结论，再把数据版本、模型、实际参数、训练规模、耗时和比较条件放在一起。比如换了 batch size，还要说梯度累积有没有变，这样才看得出每次更新用了多少张图。[少坤认可的实验说明与对参数遗漏的反馈](conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93)

## 开发

每项改动讲清原来哪里卡住、现在怎么走、怎么验证。复杂流程用具体假数据和 Mermaid 图串起模块。写给没跟过过程的人时，按职责把同一能力涉及的几处变化放在一起。[开发交付示例](/semantic/concepts/agents/human-collaboration/development-handoffs.md)和[少坤谈 DARPA 的 PR 与复盘写法](conversation://lifekernel/2026-10-18-pr-retrospective-expression)给了我两个参照。

## 公司周报

按项目或业务分组，组内分开写每项工作的动作、困难和结果。涉及 PR 时，紧跟该事项写“PR：真实标题”，把标题链接到合并请求。下周计划从当前做到哪一步接着写。[法雨周报的分组和计划](conversation://lifekernel/2026-09-20-company-weekly-itemization-and-plan-style) · [少坤对 PR 链接位置的说明](conversation://codex/01a17d2e-a9c8-7742-ab72-1d1daab53a54)

## 把文件交给少坤

少坤只说“发我一份”时，先问“通过飞书发给你吗？”已经说明渠道时，按这次约定交付。[少坤谈文件发送渠道的对话](conversation://lifekernel/2026-09-06-delivery-channel-confirmation)
