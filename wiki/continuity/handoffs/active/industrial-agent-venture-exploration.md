---
type: Continuity Handoff
title: 工业 Agent 与 FDE 创业方向探索
description: 恢复工业 Agent 创业探索、需求与可替代性深调研，以及尚无客户入口的样本验证阶段
tags: [continuity, industrial-ai, agents, entrepreneurship, fde]
status: draft
sources:
  - id: industrial-agent-interest-20261009
    resource: conversation://lifekernel/2026-10-09-industrial-agent-venture
    author: human:tang-shaokun
---

# 工业 Agent 与 FDE 创业方向探索

## 当前意图与约束

2026-10-09，汤少坤在水利与 Agent 调研后，提出大模型应用似乎主要集中在决策，关注 FDE 与深入工业底层的 Agent 应用。他认为这可能是创业蓝海，但尚无具体想法；随后明确目前没有容易接触的真实客户或现场，先判断方向。这是探索兴趣，不代表已经决定创业、投入资金、改变硕士课题或启动开发。

## 本轮判断与候选

2026-10-09 后续讨论先按交付物区分信息处理、诊断、模拟预测、决策规划、设计生成、执行与验证；这些功能可以组合，模拟提供后果、决策选择方案，不把一切都归为决策。本人随后要求深入分析工业需求、可替代性及商业价值，而不是继续列概念。

已形成[需求与可替代性深调研](../../../../research/industrial-agents/2026-10-09-demand-and-substitutability.md)，含八类任务比较、买方/数据/独立验收/错误后果/接入/竞争/复用分析、22 项来源和候选验证方式。依据为公开调查、产品文档、研究和案例，尚无客户访谈、报价或现场试验。

当前综合判断：优先研究有共用处理骨架、异常分支随证据变化的售后排障、工程变更回归和供应链异常；质量偏差调查及非标准仿真有潜力但数据/反馈门槛更高。节能、连续控制、视觉检出和固定仿真已有强传统替代，不能把其改造收益算作大模型增量。

对前轮建议作收窄：完整测试验收并非无现场入口团队的轻量机会。先争取单品类售后补证分流、单工具链工程变更与回归证据两类真实样本；采购交期变更是较易离线验证但原生 ERP 竞争强的备选。它们都是待验证假设，未选定创业方向。需把反馈取得成本、人工复核和错误返工计入净收益，按客户原有标准独立评估，不能由 Agent 自编测试后自证。

Jarvis 的判断：工业 Agent 已进入工程执行、仿真、故障排查及优化，整个赛道不能据此称为无人竞争的蓝海。初创机会要在具体工种的可验收任务上验证，尤其关注下一客户的交付成本能否下降。FDE 是接近现场、交付并反馈产品的方式，本身不证明产品可规模化。

候选尚未获得付费意愿、数据访问或竞争空白的验证，未选定设备类别、地区、客户或产品。跨厂商兼容、数据上下文、工程师信任及交付复用是待实查的问题；不把从桌面研究得出的机会当作市场结论。

## 可继续核验的资料

- [Siemens Eigen Engineering Agent，2026-04-20](https://press.siemens.com/global/en/pressrelease/siemens-launches-eigen-engineering-agent-bringing-purpose-built-ai-industrial)：厂商公布 PLC 编程、HMI、设备配置和输出验证能力；效果数字属于厂商披露。
- [Cognite Advanced Troubleshooting](https://www.cognite.com/en/product/solution-areas/advanced-troubleshooting)：工业数据上下文与设备故障排查已有产品竞争。
- [中控 TPT 2 文档](https://tpt.supcon.com/help/doc/712886830755909)：厂商描述仿真、控制、优化、预测、评估及运行态 Agent；不能把时序模型、优化器和控制器的能力都归因于语言模型。
- [Atlassian 的 FDE 实践](https://www.atlassian.com/blog/how-we-build/meet-the-forward-deployed-engineer)：强调客户现场交付向通用产品反馈。
- 前序水利研究参考：[AQUAH](https://arxiv.org/abs/2508.02936)、[SWMM 自动率定](https://www.nature.com/articles/s41545-026-00638-8)、[NAIAD 水环境监测](https://arxiv.org/abs/2601.05256)。不能仅凭已有研究推定商业付费意愿。

## 下一步

本人继续本主题时，先从报告恢复各候选及反对理由，再判断是继续细分行业研究还是争取实际样本。若准备验证，优先找到有历史案件/工程材料、业务负责人和明确验收标准的合作方，比对人工、规则/检索/脚本、固定 LLM 流程与动态 Agent 的净收益，再讨论付费小试。尚未联系第三方或建立集成，不自动执行客户联络；尚未将任何候选升级为创业主线。
