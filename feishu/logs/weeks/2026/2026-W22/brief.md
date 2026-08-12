---
type: Weekly Brief
title: 2026-W22 周报简版（历史迁移）
description: 从旧周报目录迁入的 2026-W22 最终简报
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: weekly-facts
    resource: facts.md
x-lifekernel:
  period: week
  period_id: 2026-W22
  start: 2026-05-25
  end: 2026-05-30
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W22/周报简版.md
---

# 工程技术中心周报 0525-0529

> 归档说明: 本文从旧周报目录迁入，正文内容保持不变。[weekly-facts](facts.md)

- [weekly-facts](facts.md): 同周事实记录见 `facts.md`。

## 本周工作内容

### DATGS / DeepAgent

- 推进后端异步化重构及迁移，完成主要改造 PR 提交；提交前已对除合规模块外的页面做 Web 测试，并同步请协作同学补测合规模块。
- 排查异步化相关时区问题，确认当前链路传入上海时间，但 SQLAlchemy 默认 `DateTime(timezone=False)` 会吞掉时区信息，导致数据库中时间字段不带时区，需要后续统一处理。
- 参与计划确认与意图澄清交互优化，针对多题澄清提出采用横向 tab、确认后进入下一项的交互方向，并建议按钮文案使用“下一项”。
- 参与学术版和深度智研问题排查，协助确认 autowrite 中“2025年机器人产业竞争力研究”的年份显示属于题目内容，不是异常。
- 推进会话分组、outputs、用户列表搜索等相关问题的合入协作，对前端/后端 PR 合入和测试进行协调。

### Agent 工程研究

- 创建并整理 `Note: Codex`，沉淀 Codex 在提示词结构、XML 风格输出、提示缓存、上下文控制、Plan Mode、多智能体编排和团队 harness 方面的工程经验。
- 结合 Codex 经验，记录后续可迁移到 DeepAgent 的方向：稳定工具枚举以保障缓存命中、通过追加消息处理动态配置变化、维护共同 AGENTS/harness、研究工具生命周期和 HITL 挂起机制。

### AlgoRAG / 知识库 / 附件

- 跟进 AlgoRAG 搜索超时治理，团队完成 hybrid search 超时、fetch web content deadline、engine_config 透传和错误语义返回等 PR。
- 跟进知识库解析配置调整，老知识库默认 deepdoc 解析和 Canada 文件解析问题已得到反馈处理。
- 参与 DATGS 附件上传 V1 方案讨论，关注上传数量限制、解析未完成时是否允许问答、上传即解析还是提问触发解析等关键体验问题。

## 下周工作计划

- 完成异步化重构 PR 的合规模块测试、冲突处理和合入确认，重点验证时间字段、时区、数据库类型和接口返回一致性。
- 将 `Note: Codex` 中的工程经验转化为 1-2 个可落地改造点，例如工具 schema/枚举稳定性、追加式上下文消息、DeepAgent 工具生命周期调研。
- 对计划确认和多题澄清做端到端验收，覆盖计划版本替换、确认执行、用户修改、前端状态恢复和 SSE 事件完整性。
- 跟进 AlgoRAG 搜索超时修复上线效果，补充固定回归用例，验证全超时、部分超时、KB-only、网页抓取 deadline 和 `retryable=true` 语义。
- 明确附件 V1 的用户路径和产品策略，包括上传数量、解析触发时机、解析中问答行为、失败重试和复杂解析接入后的等待体验。

## 风险与需协同事项

- 异步化迁移后的时间处理仍需统一，否则可能造成新旧数据时区语义不一致。
- 学术版和撰写链路问题较分散，建议按信源选择、文件读取、产物输出、审验质量、前端展示建立统一回归清单。
- 附件解析 V1 当前依赖简单解析速度较快的前提，后续接入 MinerU 等复杂解析后，需要提前设计排队、重试和用户等待反馈。
