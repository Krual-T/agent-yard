---
type: Design Draft
title: DATGS 知识库 v2
description: 准备复用 DARPA 知识库代码，讨论知识库分类、语义 Wiki 与领域本体；产品模型尚待确认
tags: [work, datgs, knowledge-base, wiki, ontology]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: owner-intent-20261102
    resource: conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec
    author: human:tang-shaokun
    title: 准备开发区别于现有知识库的 v2，计划引入 DARPA 代码并讨论库类型及 Wiki 本体论设计
  - id: source-inspection-20261102
    resource: command://ssh/fayu-dev-tsk/2026-11-02-knowledge-base-v2-source-inspection
    author: agent:jarvis
    title: 只读核对 DATGS develop@eb309254 和 DARPA backend main@2c2317f8 的知识库接口及 Wiki 模型
  - resource: https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html
    title: Ontology Development 101
  - resource: https://www.w3.org/TR/skos-primer/
    title: SKOS Simple Knowledge Organization System Primer
  - resource: https://www.wikidata.org/wiki/Help:Statements
    title: Wikidata Statements：属性、限定条件与来源
  - id: discussion-continuation-20261102
    resource: conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58
    author: agent:jarvis
    title: 库用途模板、Wiki 对象和带条件的研究结论建议，待本人讨论
---

# DATGS 知识库 v2

## 本人已明确的意向

2026-11-02，汤少坤准备开发 DATGS 的知识库模块，与现有知识库区分，暂称 v2。计划引入 DARPA 那边的代码，并加入独特设计；本轮提出的讨论点包括“知识库有哪些类型的库”和“怎么应用本体论在 Wiki 中”。具体产品范围、库类型和本体模型尚未确认。[本人说明](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

## 源码复用依据

以下为 2026-11-02 的只读源码快照。本轮未移植代码或验证迁移兼容性。

- DATGS 后端：`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，当前检出 `develop@eb309254`。`app/modules/knowledge/kb_api.py` 的创建接口通过 `sync_kb_to_algorag` 调用 ALGORAG；`rag/rag_sdk.py` 通过现有 RAG client 执行知识库业务操作。
- DARPA 后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，当前检出 `main@2c2317f8`。`app/modules/knowledge/management/schemas.py` 的 `KnowledgeBaseCreate` 与 `KnowledgeBaseView` 接受 `document / darpa / faq`，配置包含 `wiki_enabled`。
- DARPA `wiki/wiki_models.py` 已有归属于知识库的 Wiki 目录和页面；页面包含类型、别名、原始文档与分段引用、入链与出链、metadata。`wiki/wiki_schemas.py` 已有页面创建与更新、版本检查和修订查看的数据结构。
- 这些代码可作为材料管理和 Wiki 编辑的复用候选；DATGS 迁入时的接口、鉴权、队列、存储与领域模型适配仍需专项检查。现有通用 metadata 与链接字段本身没有确定 v2 的领域语义。

## 本轮建议，待讨论

### 知识库的管理范围与内容

一个知识库管理一组有共同用途的资料、整理知识和使用权限。按用途提供领域研究、项目专题、案例、方法与规范等创建模板；模板决定默认页面和属性，底层复用同一套知识管理能力。

| 维度 | 建议表达 |
| --- | --- |
| 用途模板 | 领域研究、项目专题、案例、方法与规范；可按真实场景调整 |
| 内容与视图 | 原始资料、问答条目、整理后的 Wiki；同库按需要组合 |
| 归属与权限 | 个人、团队、组织；分别定义拥有者与可访问成员 |

论文、报告、网页等属于资料类型；向量检索、关系查询属于使用能力。它们分别服务于资料处理与检索，不与管理用途合并为一个互斥分类。

创建界面可先讨论以下用途模板。它们是候选起点，同一库可以组合资料、Wiki 与问答内容；个人、团队和组织的归属与权限单独设置。

| 候选模板 | 主要内容 | 用户要完成的任务 |
| --- | --- | --- |
| 通用资料库 | 文档、网页、报告、常见问答 | 查找资料、追溯出处、维护常用答案 |
| 专题研究库 | 文献、概念、研究问题、数据集、研究结论 | 围绕一个课题比较证据、寻找研究线索、撰写综述 |
| 案例库 | 背景、对象、措施、过程、结果及来源 | 按条件筛选和比较案例 |
| 方法与规范库 | 方法定义、适用条件、操作步骤、规范及示例 | 选择方法并按要求执行 |

当前倾向先用通用资料与专题研究两个模板验证共同模型；案例和方法页面可以先在专题库中使用。具体默认模板由首批真实建库实例决定。

### 本体在 Wiki 中的职责

本体明确领域对象的含义、属性、允许的关系和必要约束。Wiki 页面承载可阅读的说明，并引用对应对象；目录提供浏览入口。一个对象使用稳定身份，名称与别名用于查找，关系允许它出现在不同主题查询中。

建议围绕研究问题、概念、方法、论文、数据集和研究结论等真实内容定义页面与对象类型。具体类型由目标任务确定。文章类综述可以同时描述多个对象，页面与对象的对应方式需要在设计中说明。

以下为社会科学研究的建模示例，不代表本人已确认的 DATGS 业务事实：

- 某篇论文研究某个问题，使用某种方法，分析某个数据集。
- 某项结论由某篇论文的具体段落支持；另一篇论文可能提出相反结果。
- 方法页面声明方法的用途和适用条件，关联使用它的论文与案例。
- 效果大小、指标、样本和实验条件属于具体研究或实验；存在条件的结论保留这些上下文。

用户由此可以查询“哪些论文用这个方法研究这个问题”“该结论的证据来自哪里”“相互冲突的结果分别适用于什么条件”。本体的必要性由这些可回答的问题检验。

例如在一个假设的政策效果研究库中，某篇论文记录的研究使用“双重差分法”、分析“数据集 A”，并报告“结论 C”。方法页可以汇集使用该方法的研究；结论 C 保存原文表述、研究对象、样本与时间范围、原文证据位置和确认状态。若另一项研究结果不同，分别保留结论及研究条件，再判断是否构成实质冲突。[Wikidata 的 Statement 模型](https://www.wikidata.org/wiki/Help:Statements)提供了给陈述附加限定条件和来源的参考。

Wiki 编辑器据对象类型展示属性和可用关系；普通综述页可引用多个对象。方法与论文之间的“使用”关系支持反向汇总，名称与别名用于定位对象，同名对象仍按其含义区分。目录继续服务浏览，本体关系支持跨目录查询。

### 维护和查询

新增资料后，系统可提出实体匹配、关系和 Wiki 内容的候选更新，展示证据位置及修改差异，再按库的编辑权限发布。自动提取内容保留其来源和确认状态；冲突证据分别展示。

原始资料、Wiki 陈述和关系查询使用一致的权限范围。资料发生实质更新时，定位依赖它的页面和关系，提示重新核查。回答同时利用语义关联与原文引用；推导出的结论标明推导依据。

术语和概念组织可参考 W3C SKOS 的首选名称、别名、上下位和相关概念；具体业务中的“使用”“支持”“反驳”等关系按领域定义。本轮尚未确定存储方案、推理语言或新增数据库。

## 待明确的关键范围

优先需要明确首批真实建库实例：库的名称、准备放入的资料，以及用户希望完成的任务。当前建议以专题研究为示例主线，依据是 DATGS 已有 AI4SS 研究产品背景；这是 Jarvis 的暂定推荐，仍需本人确认。根据这些实例再确定默认模板、对象类型和必须支持的查询。

初次讨论与本轮提问前判断及后续回应统一记录在[提问前判断记录](../lifekernel-pre-question-judgments.md)。
