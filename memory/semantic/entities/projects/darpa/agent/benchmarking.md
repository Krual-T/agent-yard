---
type: Note
title: DARPA 对标镜鉴应用与查询契约
description: DARPA 对标镜鉴围绕决策目标比较有明确条件和证据的陈述。专用知识查询与网页、知识库统一引用已在开发机实现，真实样本仍暴露出表格漏引、指标条件扩大和比较符号失真的问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/agent/benchmarking.md
  title: DARPA 对标镜鉴应用与查询契约（重写前全文）
- resource: "/semantic/entities/projects/datgs/pishu-academic-search-design.md"
  title: "DATGS 皮书学术检索与统一搜索账本设计"
- resource: "/semantic/entities/projects/darpa/agent/citation-sources.md"
  title: "DARPA 引用自动补全与审阅"
- resource: "/semantic/concepts/agents/citation-delivery.md"
  title: "Agent 引用来源如何交付给前端"
---

# DARPA 对标镜鉴应用与查询契约

## 从决策目标确定比较对象

少坤希望用本体工程梳理对标业务。那次需求沟通中，他没有机会直接接触报告使用者，询问的是可能了解更多项目背景的人。双方讨论形成的概念模型用于指导查询和判断，尚未决定另建本体数据库或知识图谱。

标杆是某个对象在特定任务和维度中承担的角色。比较前要分清项目、技术路线、系统和子系统，分别列出目标、交付要求与实测结果。每项指标都要带上适用的单位、基线、负载、环境、阶段和时间，让证据对应到具体陈述。未知、检索未找到和确认不存在是三种结论。缺少己方材料时，仍可筛选候选、分析路线、提出比较维度，按需要交付问答、局部分析或报告。

## 查询与引用

`benchmarking/default` 的入口为 `/simulator/blueteam/benchmarking`。新会话注入固定的“DARPA 项目与公告知识库”，续聊沿用已保存的授权范围。异步 `ContextBuilder` 提供应用上下文，关闭 Skill 后仍有查询说明。该版联网默认关闭。

主助手和研究者使用 `search_darpa_knowledge`、`read_darpa_knowledge_document`、`list_darpa_related`。搜索先按 `limit` 取命中项，再按文档聚合片段，项目和公告通过关系连接。约定全文从 `parsed.md` 按完整行读取，`line_offset=0`、`line_limit=2000`，上限 5000，按 `next_line_offset` 续读。chunk 启停控制召回，原文保持完整。

开发机 `develop` 的统一引用版本让三个专用工具和两个通用知识工具在授权取到文档后登记来源。主子助手共享 sandbox SQLite，文档按 `document_id` 复用编号，项目和公告卡片用于导航。文档链接、chunk 和行号承担不同精度的定位。

## 怎样判断对标结果可信

三组真实模型对照中，新版 OPTIMA 答复、协作报告和混合答复分别生成 2、3、6 处引用，编号均能解析。报告表格仍漏引。研究者把 HyDDENN 的 `better than` 改成 `≥`，又给联合指标加上“合计”含义。主助手把 OPTIMA 仅适用于 `TOPS/W in the MAM` 的 8-bit 条件扩大到三项指标。验收要逐项核对相邻出处、原文限定和交接中的改写。样本只有四份英文摘录、关键词索引和空关联，全库召回与非空关系使用仍待验证。

延伸阅读　[Benchmarking 代码结构与接口设计](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md) · [Benchmarking 能力核查与真实材料走查](/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md) · [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [DARPA 调研与写作协作](/semantic/entities/projects/darpa/agent/research-and-writing.md)

[《DARPA 对标镜鉴应用与查询契约》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/agent/benchmarking.md)
