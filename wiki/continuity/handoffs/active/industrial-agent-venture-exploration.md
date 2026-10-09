---
type: Continuity Handoff
title: 工业 Agent 与 FDE 创业方向探索
description: 恢复工业 Agent 创业兴趣、暂无客户入口的约束及待验证的售后排障与工程验收候选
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

Jarvis 的判断：工业 Agent 已进入工程执行、仿真、故障排查及优化，整个赛道不能据此称为无人竞争的蓝海。初创机会要在具体工种的可验收任务上验证，尤其关注下一客户的交付成本能否下降。FDE 是接近现场、交付并反馈产品的方式，本身不证明产品可规模化。

对暂无客户入口的小团队，建议优先访谈设备厂商和自动化集成商，探索两类任务：

- 单一设备品类的售后排障：结合报警、趋势、版本、手册和已解决案例，给出证据及下一项检查，评价排障工时、升级专家比例和出差次数。
- 工程检查与测试验收：从控制说明、I/O 表和工程文件生成检查及测试，发现点位、报警、联锁或版本不一致，交付可复现问题和测试记录。优先离线环境。

两者均为 Jarvis 建议，尚未获得需求、付费意愿、数据访问或竞争空白的验证。未选定设备类别、地区、客户或产品。跨厂商兼容、数据上下文、工程师信任及交付复用是待实查的问题；不把从桌面研究得出的机会当作市场结论。

## 可继续核验的资料

- [Siemens Eigen Engineering Agent，2026-04-20](https://press.siemens.com/global/en/pressrelease/siemens-launches-eigen-engineering-agent-bringing-purpose-built-ai-industrial)：厂商公布 PLC 编程、HMI、设备配置和输出验证能力；效果数字属于厂商披露。
- [Cognite Advanced Troubleshooting](https://www.cognite.com/en/product/solution-areas/advanced-troubleshooting)：工业数据上下文与设备故障排查已有产品竞争。
- [中控 TPT 2 文档](https://tpt.supcon.com/help/doc/712886830755909)：厂商描述仿真、控制、优化、预测、评估及运行态 Agent；不能把时序模型、优化器和控制器的能力都归因于语言模型。
- [Atlassian 的 FDE 实践](https://www.atlassian.com/blog/how-we-build/meet-the-forward-deployed-engineer)：强调客户现场交付向通用产品反馈。
- 前序水利研究参考：[AQUAH](https://arxiv.org/abs/2508.02936)、[SWMM 自动率定](https://www.nature.com/articles/s41545-026-00638-8)、[NAIAD 水环境监测](https://arxiv.org/abs/2601.05256)。不能仅凭已有研究推定商业付费意愿。

## 下一步

本人继续本主题时，先判断其更关注工业工程软件、设备售后还是工艺优化。若准备验证，建议选一个设备品类，访谈厂商售后负责人、集成商工程师和现场用户，拿近期实际案例做离线回放，再讨论付费小试。尚未联系第三方或建立集成，不自动执行客户联络。
