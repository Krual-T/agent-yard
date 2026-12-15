---
type: Daily Analysis
title: 2026-09-23 当日分析
description: 基于 2026-09-23 当日事实记录形成的个人复盘
tags: [report, daily, analysis]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:40:40+08:00"
sources:
  - id: period-facts
    resource: /archive/records/episodic/2026/09/23/days/facts.md
    title: 2026-09-23 当日事实记录
x-lifekernel:
  period: day
  period_id: 2026-09-23
  start: "2026-09-23T08:05:00+08:00"
  end: "2026-09-24T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-09-23 当日分析

## 两条长期 WIP 在同一天出现了不同性质的收口

DARPA/RAG 的状态变化最明确。前一天你还要求前后端两个 PR 暂不合并，今天晚间已经把两份范围摘要交给刘洋并明确回复“可以合了”。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 你判断这两份改动已经可以结束 WIP 状态，平台上的合并结果仍待核实。下一步应只核对两件事——PR 是否真实合入，以及一条带真实文档、权限过滤、解析、召回和重排的链路是否跑通。不要再用更多范围说明替代这两个结果。

写作线的收口方式不同。它没有进入“完成”，而是第一次得到一份足够明确的正向样稿反馈：语言更流畅、信息更直观，快速阅读没有再暴露明显的防御性撰写问题。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 同时，你拒绝把写作 Agent 切到本人试用效果较差的 DeepSeek Flash，并继续扩展暂停恢复、阶段 Fork、稿件疑点扫描和审读待办。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 这说明当前选择不是统一追逐更便宜或更方便部署的模型，而是按任务保留差异：通用开发任务可以试 GPT-6 Sol，写作则优先守住已经改善的正文质量。

## RAG 调研最有价值的部分是纠正了问题定义

你最初担心 Elasticsearch 的 500 index 上限会约束知识库规模，但与揭熔阳核对后发现，真正的问题是过去“一知识库一 index”的组织方式；团队已做过调整，当前可以用有限 index 桶和 `kb_id` 过滤隔离知识库。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 这个过程比单纯列出 Elasticsearch、pgvector、Qdrant 的功能表更有价值，因为它把“产品规模受平台硬限制”改写成了“索引组织是否合理”的工程问题。

随后形成的技术选型也保持了这个尺度：先验证 Elasticsearch/OpenSearch；现有 PostgreSQL 足够时选择更简单方案；Qdrant 只有在同一标注集上质量相同且运维更轻时再切换。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 这是正确的取舍方向。真正需要补上的不是更多厂商介绍，而是用实际文档测解析错误、权限过滤、证据召回和引用准确率。只要这组验证能与 DARPA PR 的真实链路合并，今天的调研就会从“文档产出”变成架构决策。

## 写作系统正在从生成正文转向可恢复、可审读的工作流

PR #798 和 #801 的摘要已经不再只谈 Prompt 或单次输出，而是覆盖写作合同、运行恢复、阶段 Fork、正式 DOCX 和审读待办。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 你在凌晨看到“有待办事项”的审验结果后，判断这种形态是对的。这一判断值得保留：审验的价值不在于生成另一份宏观评价，而在于把问题绑定到正文结构，形成可以逐项处理的动作。

风险也同样清楚。机制继续扩展时，正向样稿只有一份，稳定性尚未建立；飞书任务中的 CI/CD 收口也仍未完成。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 接下来最有效的动作是固定昨天暴露“而非”问题的案例和今天表现较好的案例，在同一模型、同一写作合同下重复运行，比较语言问题是否复现、审读待办是否具体、暂停恢复和阶段 Fork 是否保持上下文。这样才能决定哪些机制真正贡献了质量，哪些只是增加运行复杂度。

## 南网让交付压力从技术清单变成了产品现实

白天的部署讨论还是 Docker、PostgreSQL、Redis、Elasticsearch ARM64 和对象存储清单；晚间你才明确意识到，南网不是单纯增加一个租户，而是把系统放进客户环境并承担战略占位作用。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 你随即担心模型和技术暴露，也第一次从对话中直接感受到外部竞争与“必须好用”的压力。

这里需要防止把竞争叙事直接转成个人负担。团队当前真正可执行的工作仍是部署边界、代码与模型暴露范围、运维责任、验收条件和故障恢复。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 这些内容一旦明确，压力会被转化成工程约束；如果只停留在“有人盯着、不能丢位置”，它只会增加焦虑，不会提高交付确定性。

总体看，这一天不是简单地继续堆功能。DARPA 从 WIP 进入可合并判断，RAG 从平台额度疑虑收敛到索引组织，写作从负面问题反馈进入正向样稿，同时又把审验和恢复能力向正式工作流推进。[事实](/archive/records/episodic/2026/09/23/days/facts.md) 下一步的共同主题应是验证：验证 PR 的真实合入与端到端链路，验证写作质量能否复现，验证南网部署边界是否能够被明确写入方案。

本次复盘只覆盖飞书；项目对话与 DATGS Git 尚未启用，因此 PR 实现、提交、合并和部署状态仍以参与者陈述为主。[事实](/archive/records/episodic/2026/09/23/days/facts.md)
