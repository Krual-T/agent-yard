---
type: Monthly Analysis
title: 2026-09 月分析
description: 基于 2026-09 月事实记录形成的月度复盘
tags: [report, monthly, analysis]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:41:35+08:00"
sources:
  - id: period-facts
    resource: /archive/records/episodic/months/2026/2026-09/facts.md
    title: 2026-09 月事实记录
x-lifekernel:
  period: month
  period_id: 2026-09
  start: "2026-09-01T08:05:00+08:00"
  end: "2026-10-01T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-09 月分析

> 时间范围: 2026-09-01 08:05 ~ 2026-10-01 08:05（不含结束时刻，Asia/Shanghai）

## 本月判断

九月真正前进的不是某一个 PR，而是两条复杂链路开始具备可检查的整体形态：写作助手从统一运行时走到完整皮书案例、诊断和正向样稿反馈；DARPA/RAG 从接手评估走到合并交接、数据关系和系统拓扑。两者都还没有达到稳定完成，因为最终判断仍反复依赖发布说明、参与者陈述和局部样例，端到端运行证据不足。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

本月最明显的代价是注意力持续被模型切换、部署故障、文档格式、南网现场问题和临时基础设施任务切分。活动很多，但月末仍反复出现“已写完或已合入，却未在同一环境完成复验”的状态；这说明当前瓶颈已经从产出代码转向验收纪律和运行一致性。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

## 写作链：质量反馈开始有效，但评测基线仍不稳

月初的统一 Runtime、正文版本域和皮书 Skill 解决了结构问题；月中形成流程、意图、声线和体裁职责文档，并用完整案例暴露跨阶段传播问题；月末出现正向样稿和恢复能力扩展。这条线有实质进展，因为问题已经从“效果不好”转成可定位的阶段责任、来源层级、绝对判断、批注和恢复合同。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

但测试时没有固定模型和评测条件。九月先暂缓模型升级，后续又多次比较或切换模型，月底百炼路由因中断与容量问题回退；与此同时，单次评分还出现失真。继续并行试模型只会让 Prompt、Skill、Runtime 和模型差异互相污染，无法回答哪项改动真正有效。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

十月应把写作工作压缩为一条固定验收线：固定部署版本、固定模型配置、固定真实样本和业务 rubric，完整走过意图确认、检索引用、正文、审读、返修、恢复和导出；只有在这条基线稳定后，再比较新模型或扩展新体裁。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

## DARPA/RAG：架构已经清楚，下一步只能是跑通

AI4SS 阶段首先纠正了 Research Field、Project、Thread、Task 与 Sandbox 的语义偏差；DARPA/RAG 随后形成异步改造、前后端联调、Elasticsearch 选型、解析服务关系、数据图和 Fayu 架构底图。到月末，未知点已经从“系统是什么”缩小到“哪些部署和链路真实可用”。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

这条线现在不缺更多架构图，缺的是一条可复现的真实文档链。若继续同时扩展 OCR、Program 材料、Wiki 版本控制和入口设计，系统边界会再次漂移。下一阶段应选定少量 BAA/Program 文档，逐步留下解析、分块、索引、权限过滤、召回、重排、引用和最终产物的证据，并把服务、Worker、存储、索引和部署实例一一对上。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

## 交付纪律：安全债和环境差异已经成为主风险

文档、多模态和 OCR 能力本月都有合同或实现推进，但依赖锁文件不一致、executor 手工配置、磁盘状态不清和格式入口分裂反复制造运行差异。南网又把这些问题带进客户交付环境：高风险政治表述、模型和意图问题、引用与格式、临时代码撤回都需要明确的环境和验收记录。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

更直接的风险是动态凭据多次通过聊天传递。这不是一次偶发疏忽，而是重复模式；继续只在报告中提醒没有意义。应由各系统负责人完成有效性核对、轮换或撤销，并把后续交接改成受控渠道。个人侧的颈部疼痛、延迟进食和工作到凌晨也说明任务切换已经产生实际成本，不能继续把加班当作多线并进的缓冲区。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

## 十月取舍

1. **完成一条写作稳定验收线**：固定样本、模型、版本和 rubric，完整记录各阶段和复验的结果；在此之前不新增体裁，不做整体模型迁移。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)
2. **完成一条 DARPA/RAG 真实文档链**：从解析到最终引用产物全程可追溯，并核对正式部署拓扑；在此之前暂缓扩展新的检索后端和 Wiki 存储路线。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)
3. **收口南网与运行风险**：先处理政治表述、意图/模型、引用格式和临时补丁，再统一依赖与部署来源，同时完成暴露凭据的轮换或撤销。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

应停止把“PR 已发布”“本人称已部署”或“单个样稿不错”当作完成；应暂缓没有固定基线的新模型比较、相邻格式扩张和并行架构重画。九月已经证明，当前最稀缺的不是新方案，而是把已有方案跑通并留下可复验结果的连续注意力。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)

## 覆盖边界

本月 30 份日报输入完整，但没有上一月月事实基线，无法系统核对所有跨月遗留；部分日报又受图片、附件、未转写会议、文档快照和参与者陈述限制。因此，上述优先级针对九月有明确状态变化的事项，不代表完整生活或全部工作投入。[事实](/archive/records/episodic/months/2026/2026-09/facts.md)
