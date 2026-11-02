---
type: Design Draft
title: DATGS 知识库 v2
description: v2 已明确服务研究空间，空间内多个项目共享资料；计划复用 DARPA，内容类型与 Wiki 本体按实际材料逐步设计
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
  - resource: https://github.com/Tencent/WeKnora/blob/main/frontend/src/views/knowledge/KnowledgeBaseEditorModal.vue
    title: WeKnora 创建入口源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledgebase.go
    title: WeKnora 知识库类型与能力判定源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/internal/types/indexing_strategy.go
    title: WeKnora 索引能力配置源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md
    title: WeKnora Wiki 官方文档，2026-11-02 读取 main
---

# DATGS 知识库 v2

## 本人已明确的意向

2026-11-02，汤少坤准备开发 DATGS 的知识库模块，与现有知识库区分，暂称 v2。计划引入 DARPA 那边的代码，并加入独特设计；本轮提出的讨论点包括“知识库有哪些类型的库”和“怎么应用本体论在 Wiki 中”。具体产品范围、库类型和本体模型尚未确认。[本人说明](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

同日 21:02 本轮收到补充：知识库服务整个空间，也就是一个研究方向的“空间资料”；方向下有多个项目，每个项目都可以共享这些资料。本人目前不知道用户会上传什么内容。空间归属与跨项目共享已确认，上传内容和具体本体仍待实际材料与产品设计确定。[本人补充](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

## 源码复用依据

以下为 2026-11-02 的只读源码快照。本轮未移植代码或验证迁移兼容性。

- DATGS 后端：`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，当前检出 `develop@eb309254`。`app/modules/knowledge/kb_api.py` 的创建接口通过 `sync_kb_to_algorag` 调用 ALGORAG；`rag/rag_sdk.py` 通过现有 RAG client 执行知识库业务操作。
- DARPA 后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，当前检出 `main@2c2317f8`。`app/modules/knowledge/management/schemas.py` 的 `KnowledgeBaseCreate` 与 `KnowledgeBaseView` 接受 `document / darpa / faq`，配置包含 `wiki_enabled`。
- DARPA `wiki/wiki_models.py` 已有归属于知识库的 Wiki 目录和页面；页面包含类型、别名、原始文档与分段引用、入链与出链、metadata。`wiki/wiki_schemas.py` 已有页面创建与更新、版本检查和修订查看的数据结构。
- 这些代码可作为材料管理和 Wiki 编辑的复用候选；DATGS 迁入时的接口、鉴权、队列、存储与领域模型适配仍需专项检查。现有通用 metadata 与链接字段本身没有确定 v2 的领域语义。

## WeKnora 设计参考（2026-11-02）

本轮查询官方仓库，主干提交为 `d9c1cf65f0d8ad56e11a1c6340b635e4fede107c`。以下是源码与文档核对结果，未运行该版本。

- **实际建库入口：** [前端编辑器](https://github.com/Tencent/WeKnora/blob/d9c1cf65f0d8ad56e11a1c6340b635e4fede107c/frontend/src/views/knowledge/KnowledgeBaseEditorModal.vue#L28)提供 `document` 与 `faq` 两个类型选项。[后端类型](https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledgebase.go)和 API 文档仍列有 `document / faq / wiki`；Wiki 的实际启用条件是 `indexing_strategy.wiki_enabled`。
- **文档库：** 管理文件、网页与手写 Markdown，解析为知识条目和分块；库统一保存模型、分块、存储与索引配置。
- **FAQ 库：** 维护标准问、相似问、反例问与答案，可批量导入，并配置问题匹配和回答策略。每个 FAQ 条目复用一条 `chunk_type=faq` 的 Chunk，归属库内聚合的 FAQ Knowledge。[官方 FAQ 说明](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/17-faq.md)
- **能力组合：** [IndexingStrategy](https://github.com/Tencent/WeKnora/blob/main/internal/types/indexing_strategy.go)分别控制向量、关键词、Wiki 生成和知识图谱抽取。普通默认值开启向量与关键词，关闭 Wiki 与图谱；文档库可同时开启多种能力。
- **Wiki 内容：** 页面类型包括源文档摘要 `summary`、实体 `entity`、概念 `concept`、索引 `index`、综合分析 `synthesis` 和对比 `comparison`。后两类由 Agent 按任务创建。页面保留别名、原文和分块引用、入出链与版本，支持人工编辑和回滚。[Wiki 说明](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md)
- **两种关系图：** Wiki 图展示页面链接；独立知识图谱管线从原文抽取实体和关系，使用 Neo4j。两者分别配置。[图谱说明](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/09-knowledge-graph.md)

对 DATGS 的启示：区分内容类型、Wiki 页面类型、领域对象类型和可组合能力；本页的研究、案例等用途模板仍是 DATGS 的候选产品设计，不能当作 WeKnora 已有的库类型。

## 本轮建议，待讨论

### 当前建议：空间共享资料与按需建立的本体

根据本人补充，建议以空间资料为统一入口，在同一空间内提供原始资料、整理后的 Wiki 和关系查询。各项目按自身任务选择引用范围，引用保留到空间原始资料的身份与出处。知识库的产品归属已明确；一个空间内部是否需要多个可独立管理的库，尚未确定。

- **内容分类用于处理和浏览。** 文档、表格、网页、图片等作为资料类别，具体首期支持范围随 DARPA 迁入适配确定；Wiki 和问答作为整理内容的形式。当前建议创建空间资料时即可收集内容，用途模板按后续需要提供。
- **本体服务整个空间。** 先约定对象名称、别名、来源和必要的有名关系；具体类型由材料中的重复对象及需要回答的问题决定。例如“机构”“政策”“方法”“指标”可成为某个空间的候选类型，均未确认为 DATGS 的固定清单。
- **Wiki 呈现本体中的知识。** 对象条目提供说明、属性、相关对象和原文依据；综述页可以引用多个对象。已有类型与关系复用，新增类型、关系和实体合并先作为候选；具体确认方式与权限仍待设计。
- **项目成果进入共享知识需要明确动作。** 建议项目可引用空间知识，并通过“加入空间资料”或候选 Wiki 修改沉淀成果；项目中的推测、临时笔记与结论保留各自状态。本人本轮确认的是共享使用，尚未决定自动回写机制。

可先用“哪些资料与项目议题相关”“某个 Wiki 陈述来自哪里”“同一对象在不同材料中有哪些说法”检验这套组织方式。下面保留空间归属明确前的用途模板候选，后续按真实需要取用。

### 空间资料与知识素材的组成草案（2026-11-02）

本人继续提出：尚未想清 AI4SS 空间资料由什么构成，以及后续加工得到的知识素材由什么构成。以下是 Jarvis 为澄清产品模型提出的讨论稿，尚未获本人确认。

建议将“空间资料”作为共享内容的总入口，包含**来源资料**和**知识素材**。项目可直接引用二者开展研究；项目报告、分析结果、整理后的数据等成果，经明确选择后进入空间，供后续项目使用。来源资料与知识素材描述内容在研究过程中的作用；它们都可以包含人工整理或机器生成的内容，确认状态另行表达。

| 部分 | 组成示例 | 需要保留的信息 |
| --- | --- | --- |
| 来源资料：外部文献与背景材料 | 论文、书籍章节、政策、报告、网页 | 原件或保存的正文、作者或发布机构、日期、来源、版本 |
| 来源资料：研究数据与记录 | 统计表、调查数据、访谈记录、观察笔记、图片或录音 | 数据及记录本身、获取方式、时间与对象范围、指标口径 |
| 来源资料：团队积累 | 历史研究成果、方法手册、研究方案、代码和分析文件 | 作者、所属项目、适用条件、版本及引用依据 |

以上是内容示例，允许同一资料具有多个标签；具体文件格式支持范围另随开发确认。外部材料中已有的推测和结论继续归于其作者，进入资料区不改变其证据地位。

加工后先按三种用途组织知识素材，可在同一 Wiki 中表达：

| 知识素材 | 回答的问题 | 示例 |
| --- | --- | --- |
| 资料导读 | 这份资料讲了什么，哪些部分值得阅读？ | 单篇论文的摘要、方法、主要发现和限制；数据表的字段、单位与范围说明 |
| 知识条目 | 关于这个概念、对象或方法，我们已有何种认识？ | 概念定义、机构或政策介绍、方法说明、案例；汇集多份资料中的说法和证据 |
| 专题综合 | 围绕一个问题，现有材料能支持什么比较与判断？ | 文献综述、政策对比表、事件时间线、观点分歧、带生成依据的汇总图表 |

证据及来源贯穿上述素材：陈述能定位原文段落、页码、表格或数据记录，说明适用对象、时间、指标口径和确认状态。不同资料中的冲突说法并列保留。摘要适合选读，引用和研究判断仍可回到来源。该取舍借鉴 [Zotero 对资料条目、附件和笔记的组织](https://www.zotero.org/support/notes)，以及 [W3C PROV 对引用、派生和修订来源的表达](https://www.w3.org/TR/prov-primer/)，不代表当前采用其完整技术模型。

以“养老服务”研究空间为假设示例：若干论文、各地政策和统计表进入来源资料；资料导读解释每份材料；“社区居家养老”“服务可及性”等知识条目关联有关资料；专题综合整理政策比较与指标差异。项目甲研究政策效果，项目乙研究服务可及性，分别选择相关来源和素材开展研究。项目分析产生的结论先保留为该项目成果；选择沉淀到空间后，仍保留研究条件与确认状态。

本体用于约定知识条目的类型、属性和关系，例如“政策由机构发布”“指标衡量某个概念”；Wiki 提供这些内容的阅读和维护入口。首期产品可展示“资料”和“Wiki”两个入口，导读可先放在资料详情，条目与专题综合放入 Wiki。解析文本、分块、向量和检索索引作为系统处理结果维护。具体来源类型、本体清单、自动加工策略和成果沉淀动作继续讨论。

### 历史候选：按管理用途提供模板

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

## WeKnora 设计参考（2026-11-02）

本轮按本人提问核对 Tencent/WeKnora 官方 `main` 的源码与文档；以下是读取时的状态，未核对某个部署实例。

- **创建入口提供两类：** `KnowledgeBaseEditorModal.vue` 的类型单选项为 `document` 与 `faq`。文档库管理文件、网页和手写内容；FAQ 库管理标准问、相似问、反例问及答案，支持专门的命中与回答策略。
- **后端定义三类：** `knowledgebase.go` 同时定义 `document / faq / wiki`。Wiki 实际启用由 `IndexingStrategy.WikiEnabled` 判定，因此界面可以给文档库开启 Wiki。[创建入口源码](https://github.com/Tencent/WeKnora/blob/main/frontend/src/views/knowledge/KnowledgeBaseEditorModal.vue)、[后端类型与能力判定](https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledgebase.go)
- **索引能力独立组合：** 向量、关键词、Wiki 和知识图谱分别配置；默认向量与关键词开启，Wiki 与图谱关闭。知识库同时管理资料、分块和模型等处理配置；同一资料可进入多条已启用的处理路径。[索引策略源码](https://github.com/Tencent/WeKnora/blob/main/internal/types/indexing_strategy.go)
- **Wiki 页面有六类：** `summary / entity / concept / index / synthesis / comparison`，分别表达源文档摘要、实体、概念、索引、综合分析和对比。页面保存来源、分块引用、别名和入出链，支持编辑、修订与回滚；页面链接图用于浏览关联。[Wiki 文档](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md)
- **实体关系图谱单独配置：** 图谱抽取使用关系类型、示例及领域指令，并通过 Neo4j 支持关联检索。它与 Wiki 页面链接图分别维护。[知识图谱文档](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/09-knowledge-graph.md)

对 DATGS 的参考判断：可以复用其“内容管理类型与处理能力分别配置”的设计；空间归属与跨项目共享继续以本人已确认模型为准。WeKnora 的上述能力是参考事实，尚未决定迁入它的代码或照搬类型。

## 待明确的关键范围

空间归属和多个项目共享资料已于 21:02 明确。下面的首批实例问题保留为此前讨论背景；当前先按上传内容开放的空间资料模型推进，后续通过真实材料确定类型及查询需求。

优先需要明确首批真实建库实例：库的名称、准备放入的资料，以及用户希望完成的任务。当前建议以专题研究为示例主线，依据是 DATGS 已有 AI4SS 研究产品背景；这是 Jarvis 的暂定推荐，仍需本人确认。根据这些实例再确定默认模板、对象类型和必须支持的查询。

初次讨论与本轮提问前判断及后续回应统一记录在[提问前判断记录](../lifekernel-pre-question-judgments.md)。
