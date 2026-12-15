---
type: Technical Note
title: DATGS Wiki 的生成链路、并发与冲突
description: 连接11月25日已合入develop的Wiki字段反馈与有限续跑修复；区分尚未部署的修复、开发机运行版及11月24日构建快照
tags: [datgs, ai4ss, wiki, concurrency, knowledge-base]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-25T21:12:09+08:00
sources:
  - id: parsing-implementation-20261124
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md
    author: agent:jarvis
    title: 晚间开发机已启动DARPA解析实现，配套develop PR待评审合入
  - id: original-index-recovery-20261124
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md
    author: agent:jarvis
    title: 补齐检索投影后，真实PDF和DOCX的索引、导读及Wiki恢复
  - id: darpa-paddle-introduction
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/commit/4832b9716ed926b960f28f995bd378069c3a4992
    author: project:darpa-backend
    title: 9月21日Shaokun.Tang引入自部署与云端PaddleOCR-VL解析器
  - id: ai4ss-initial-parser
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/d781efc620d68522cd66232fba3c1cc39bdb01f6/app/modules/agent/applications/ai4ss/knowledge/processing_service.py
    author: project:datgs-backend
    title: 11月6日知识库v2首次实现已复用本地附件解析并拒绝图像与VLM配置
  - id: originals-initial-parser
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/c61d4b1417ac19b7e80df054bc9e6145f56ab8b8/app/modules/agent/applications/ai4ss/knowledge/originals_parser.py
    author: project:datgs-backend
    title: 11月20日陈泽引入originals链时直接调用PdfLocalProvider
  - id: parser-lineage-audit-20261124
    resource: command://ssh/fayu-dev-tsk/2026-11-24-ai4ss-paddle-lineage
    author: agent:jarvis
    title: 抓取DATGS全部远端分支及DARPA main，追溯解析历史并实测三种合成PDF
  - id: parser-lineage-request-20261124
    resource: conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72
    author: human:tang-shaokun
    title: 本人记得开发过OCR，追问是否被修改以及此前要求复用DARPA的执行情况
  - id: originals-construction-source-20261124
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/5f89f260ba8cb98ebd407d7e66a07991c08177af/app/modules/agent/applications/ai4ss/knowledge/originals_service.py
    author: project:datgs-backend
    title: 11月24日固定develop只读核查；新原文入库、共享摘要与profile/Wiki独立构建
  - id: originals-ui-source-20261124
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/blob/5c6b87b451a25818415bafd39ac136101e8cd073/src/components/ai4ss/OriginalLibrary.tsx
    author: project:datgs-frontend
    title: 原文列表使用originals入口；分块数、已发布卡片和文件状态与会议截图对应
  - id: storage-ingest-agent-review-20261119
    resource: /semantic/entities/projects/datgs/2026-11-19-wiki-storage-ingest-agent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
    title: 最新develop的存储、权限版本、并发、双层ingest、向量与Agent接口核查
  - id: develop-v090-review-20261117
    resource: /episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md
    author: agent:jarvis
    title: 当前develop对照官方v0.9.0的目录、拆页、CRUD与来源生命周期审阅
  - id: weknora-backend-review-20261116
    resource: /episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md
    author: agent:jarvis
    title: 后端PR1098按原始开发意图复审、缺陷复现及六项修复交付
  - id: weknora-alignment-request-20261116
    resource: conversation://codex/01a1e2e1-ce4a-7e20-9c22-f8df4be6d34b
    author: human:tang-shaokun
    title: 要求对齐WeKnora的实际内核机制并确认开始实现，排除同义入口及逐字段照搬
  - id: weknora-core-backend-pr-20261116
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098
    author: project:datgs-backend
    title: Wiki批次身份归一、证据驱动融合、目录、撤回和持久收尾
  - id: weknora-core-frontend-pr-20261116
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429
    author: project:datgs-frontend
    title: 完整空间图谱、Wiki配置、显式重建与处理轮询
  - id: wiki-graph-readonly-20261116
    resource: command://ssh/fayu-dev-tsk/tmp/weknora-core-live-graph-readonly.json
    author: agent:jarvis
    title: 新图算法读取有效空间的现有页面，仅计算关系未写业务数据
  - id: wiki-network-backend-20261116
    resource: command://ssh/fayu-dev-tsk/datgs-backend/7bfbeacdd9423a59b5d0b84a91177b1c5cacb71e
    author: project:datgs-backend
    title: Wiki生成器、链接解析、目录与页面更新仓储的只读核查
  - id: wiki-network-frontend-20261116
    resource: command://ssh/fayu-dev-tsk/datgs-frontend/86436ab7e4a5e4a18f0ce0fcf12bb11ec79fbf71
    author: project:datgs-frontend
    title: KnowledgeWiki的网络分页、管理目录和页面移动入口
  - id: wiki-network-data-20261116
    resource: command://ssh/fayu-dev-tsk/2026-11-16-ai4ss-wiki-readonly-statistics
    author: agent:jarvis
    title: 开发库只读事务统计Wiki页面、目录及正文双链
  - id: weknora-lifecycle-comparison-20261116
    resource: /semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
    title: AI4SS与WeKnora在相同输入和事件下的Wiki内核机制对照
  - id: parity-fixes-delivery-20261109
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
    author: agent:jarvis
    title: 三项P2修复、真实数据库容量回归与合入记录
  - id: parity-review-20261109
    resource: /episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md
    author: agent:jarvis
    title: 最新远端源码比较与开发机5006运行核查
  - id: backend-source
    resource: command://ssh/fayu-dev-tsk/datgs-backend/108260f7c9a35c08ae88c5df8ec02b43e97cb24b
    author: project:datgs-backend
    title: 2026年11月7日只读源码与现有测试核查
  - id: frontend-source
    resource: command://ssh/fayu-dev-tsk/datgs-frontend/d37e817401e6b3e46c82a35bf5caec3bac8766d9
    author: project:datgs-frontend
    title: 2026年11月7日只读编辑器、请求身份与轮询核查
  - id: darpa-source
    resource: command://ssh/fayu-dev-tsk/darpa-backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    author: project:darpa-backend
    title: 2026年11月7日只读Wiki生成器、配置与页面合成核查
  - id: earlier-darpa-explanation
    resource: /semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md
    author: agent:jarvis
    title: 第16.2节Wiki生成、编辑、版本和双链
  - id: generation-implementation-history
    resource: command://ssh/fayu-dev-tsk/datgs-backend/git-history/d781efc6-6914552c-6d9cb084
    author: project:datgs-backend
    title: 11月7日核查生成器首次实现、两次修复、配置与仓库指南历史
  - id: generation-explanation-request
    resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
    author: human:tang-shaokun
    title: 11月6日跨日复盘中要求深入了解Wiki怎样生成
  - id: migration-request
    resource: conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed
    author: human:tang-shaokun
    title: 11月7日要求修正并直接以DARPA现成生成器为基线迁入
  - id: migration-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001
    author: project:datgs-backend
    title: DARPA分层Wiki生成器直接迁入与验证
---

# DATGS Wiki 的生成链路、并发与冲突

11月25日蓝藻开题报告在Wiki第3批抽取连续三次校验失败后进入`partial`，手动重试复用成功批次并完成发布。当晚已在PR1127修复严格Schema、字段反馈和有限延迟续跑，原批次回放及Langfuse回读通过；前后端PR均已合入develop，修复尚未部署。参数、复用边界和证据统一见[故障与恢复记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md#修复与验证)，下文保留其标明日期的构建快照。

## 当前原文构建链（2026-11-24）

本人在与陈泽交接后表示还不清楚知识构建过程，要求用HTML动态讲解。本节主体记录11月24日午间的只读核查：后端`develop@5f89f260`、前端`develop@5c6b87b45`，会议中的原文列表走`/originals`，由`originals_service.py`和`IngestAgent`编排。下表和代码定位按这份固定快照理解；该次核查未操作业务数据、调用模型或复验线上运行版本。11月19日的material／ingest-batches报告保留其历史适用范围。

**11月24日晚间开发机状态：** 资料与知识素材已接入DARPA共享解析，默认PDF／图片走PaddleOCR-VL，Office走AnyDoc；实现已从任务工作树启动，当时前后端develop PR仍待评审合入，见[解析迁入实施记录](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#实施状态与验证2026-11-24)。当晚两份原文的解析结果曾被后续索引失败阻断；补齐独立检索投影后，PDF和DOCX的索引、导读及Wiki均完成，见[真实入库恢复](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md)。下表用于回查午间的构建机制与解析边界，开发机运行状态沿上述晚间记录恢复。

| 环节 | 输入、处理与交接 |
| --- | --- |
| 上传与解析 | 入口检查PDF扩展名及文件头，保存原件；PyMuPDF逐页提取正文，约1600字符切块并保留页码、资产和解析缺口。生成不可变解析版本，可读后自动安排后续任务，新链无必经的人工入库确认。当前本地解析器没有OCR，CSV／Excel在上传入口返回415。 |
| 原文索引 | 解析后独立投影原文chunks，写入PostgreSQL词法与向量索引；知识构建另起任务，profile或Wiki的进度不要求与原文索引同时完成。 |
| 第一轮Map与共享摘要 | 正文每批最多6000字符、8个片段；当前逐批调用并保存检查点。模型从编号证据窗口提取带`section`的`claims`，代码按原文顺序汇集`source_summary_topic`。每条主张的`evidence`含`id/chunk_id/page/quote`；同次构建通过锁与缓存共享摘要结果。 |
| profile分支 | 摘要完成后，与Wiki分支可并发。将共享摘要生成profile v2：L0含整篇定位、文档类型、关键词与适用问题；L1含范围边界及阅读提纲。保存在`ai4ss_original_profiles`，提供整篇导读；当前无独立同名abstract／overview字段。 |
| Wiki第二轮Map与Shuffle | Wiki还会逐批读正文，提出实体、概念、方法及其主张，模型核验引文支持程度。先在同一原文版本内按主题身份、对象与范围归组，合并主张、别名和证据；不确定的候选可以分开或保留不完整状态。 |
| Reduce与发布 | 取当前全库快照，召回旧卡候选并对照完整旧卡和本篇证据。计划中的`change.action`可为`create/add_evidence/no_change`，也可暂缓；人工维护卡、证据或身份不足等会影响自动发布。发布检查任务租约、解析版本、旧页版本与证据归属；主题正文按主张模板渲染，补证追加“证据：资料名”区块并保留旧正文。冲突时重新读取规划。 |
| 链接与使用 | 保存来源摘要卡、主题卡和有证据的关系，来源摘要与主题双向关联，更新反链并异步安排Wiki向量。实体和概念可自动进入entity／concept目录；method、summary、synthesis当前在根层。用户知识搜索将原文、profile和Wiki按三组返回，未跨组统一排名。 |

正文Map会跳过标成图片、表格、图注等类型的块及识别出的图注行；若表格转写被标成正文，仍可能进入。因此抽取质量需连同解析结果一起检查。profile用于整篇定位，Wiki来源摘要保存分节要点，二者共用前置摘要；Wiki主题Map仍然另读正文。Wiki向量用于构建时的候选匹配，用户侧Wiki搜索当前仍是词法匹配。

共享摘要的具体交接：将文档X的阅读批次记为A₁…Aₙ，各批的结构化摘要记为S₁…Sₙ。`source_summary_topic()`使用`claims = [claim for batch in mapped for claim in batch]`，按批次顺序将所有要点及证据放进一个文档级对象S_X。profile读取S_X的要点，再由模型生成简短概括与导航；Wiki将同一个S_X加入发布候选，按小节渲染成来源摘要页。`prepare_source_wiki()`另行输入原文批次的证据窗口提取主题。HTML已补充[Sᵢ汇集与后续去向](../../../../tmp/ai4ss-knowledge-build-20261124/index.html#shared-summary)，区分代码汇集、模型概括、来源页渲染和原文主题提取。

长文入模边界：S_X的要点及证据随批次数累积。`build_profile_index()`将相邻同标题的要点归节后，使用`source_sections[:40]`及每节`claims[:6]`组装模型输入；这是摘要小节数量，与原文页数或阅读批次数不同。用固定提交中的真实组装方法处理41节、每节7条要点的合成输入，得到40节、240条入模要点；第41节及各节第7条未进入profile请求。实验只捕获入模数据，未调用模型或修改业务状态。该截取会使后部独有内容缺少进入导读的依据；S_X的完整要点仍被保留为来源摘要候选。

改造建议尚未实施：保留带证据的完整分节要点；生成profile时按token预算逐层分组归纳，并保留摘要到来源的映射，验证后段结论、适用条件和限制的覆盖。通用递归汇总机制可参照[LlamaIndex TreeSummarize](https://developers.llamaindex.ai/python/framework-api-reference/response_synthesizers/tree_summarize/#treesummarize)，具体分组与输出预算仍需按本项目模型和质量目标评估。

代码定位均相对于`app/modules/agent/applications/ai4ss/`：`knowledge/originals_service.py:103,350,482,509,556,684`；`knowledge/originals_parser.py:22,55`；`knowledge/originals_profile.py:83,137`；`knowledge/ingest_agent.py:533,609,713,731,1036,1114,1180`；`knowledge/ingest_wiki_plan.py:89`；`knowledge/repositories/originals_repository.py:976,1448`；`knowledge/repositories/wiki_repository.py:1514,1771,1956`；`tools/space_search_tools.py:150`。

交互演示为本机单文件[知识构建流程HTML](../../../../tmp/ai4ss-knowledge-build-20261124/index.html)，含总览、逐步播放、证据原句、新建／补证／CSV拒绝场景和交接标记。使用虚构社科资料说明数据交接，已验证浏览器交互、窄屏、减少动画偏好与无JavaScript降级。六类社科目录属于[本人提案](/semantic/entities/projects/datgs/knowledge-base-v2.md#当前分工与优先级2026-11-24)，待设计具体规则。

## PDF OCR的迁入历史（2026-11-24核查）

本人询问AI4SS是否调用PaddleOCR，随后追问自己开发过的能力是否被修改，以及此前要求复用DARPA的执行情况。只读核查已抓取的DATGS远端分支历史、最新`develop@5f89f260`、DARPA迁入基线`2c2317f8`及最新`main@2dee7cfd`，确认**DARPA已有PaddleOCR-VL，AI4SS原生知识库v2在首次实现时使用本地解析，OCR未随之迁入。**

| 日期、提交 | Git作者 | 解析能力及变化 |
| --- | --- | --- |
| 9月21日，DARPA `4832b971` | Shaokun.Tang | 引入自部署和云端PaddleOCR-VL provider，自部署实现实际请求`/layout-parsing`。 |
| 10月8日，DARPA `1998a7bc` | Shaokun.Tang | 集中默认配置，PDF及常见图片的`engine`为`paddleocr_vl`。AI4SS迁入采用的`2c2317f8`已包含该规则和provider；最新DARPA仍保留。 |
| 11月6日，DATGS `d781efc62`，后经PR992合入 | Shaokun.Tang | AI4SS知识库v2首次实现的`processing_service._parse()`调用`parse_attachment()`，PDF进入`PdfLocalProvider`；非空`image_processing_config`和`vlm_config`返回422。 |
| 11月7日，DATGS `68ce448c3`，后经PR1001合入 | Shaokun.Tang | 按本人要求迁入DARPA分层Wiki生成器，PDF解析继续使用本地附件provider。 |
| 11月20日，DATGS `c61d4b141` | 陈泽 | 新增原文PDF入库与逐页检索；`originals_parser.parse_pdf()`从引入时就直接调用`PdfLocalProvider`。11月21日`2ab78e88b`调整分块，保留该provider。 |

上述两条AI4SS原生链在引入时就使用本地PDF解析器，相关路径的全分支历史中未见接入Paddle后再移除的提交。11月6日的[交付记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)和11月7日的[生成器迁入修正](#darpa生成器迁入修正2026-11-07)保存了当时执行与验收范围；[11月9日能力审阅](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md#其他通用能力与产品范围)已经记录PDF／图片OCR差异。午间核查的develop快照仍有此项遗漏；晚间任务分支已补齐并在开发机启动，合入状态见[解析迁入实施记录](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#提交与开发机运行)。

针对午间固定版本的原文解析器，把同一段文字生成文字层PDF、纯图片PDF和混合PDF进行最小实验：文字层PDF正常产出分块，纯图片PDF为0个分块并记录`text_missing`，混合PDF只产出文字页分块；三次解析的网络连接调用次数均为0。源码将无分块的原文标为`unreadable`，存在非空白页缺口的原文标为`partial`。该次核查未发起业务OCR任务或修改服务。

## 11月19日及更早的核查范围

2026年11月19日，本人询问Wiki的存储、编辑与版本条件、并发、生成方案、向量及Agent访问方式。[当日存储、Ingest与Agent接口报告](/semantic/entities/projects/datgs/2026-11-19-wiki-storage-ingest-agent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)固定后端`develop@4bca9277`、前端`develop@a15db1b2`。以下保留11月7日至17日各次核查及交付历史；旧租约、重试、生成方式和人工页保护等描述按各自日期与入口理解。

## WeKnora式Wiki内核交付（2026-11-17）

11月17日本人进一步指定对照官方 **v0.9**，按相同输入和变更事件审阅完整处理逻辑，并要求交互HTML。固定后端`develop@db2e9d52`、前端`develop@32284fbb9`（已包含PR1429），官方`v0.9.0@f17ee8a8`。本轮查明目录为独立树、旧页无自动拆分；重解析遗漏主题、模型失败收口、自动目录层级、粒度传播、页数限制、历史恢复来源及维护入口仍有行为差异，并确认目录分页隐藏、移动产生额外修订、UI缺少搜索三项缺口。完整证据与HTML入口见[生命周期审阅](/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md)。本轮未实施修复或更新业务服务；以下保留内核交付与早间冲突核查的原时间范围。

主体机制符合本人要求的增量维护方向。复审发现的表格补链、索引失败收口、显式重建收尾、循环正文拒写、提取粒度及完成资料分块启停传播六项缺口，已按本人本轮授权修复并更新原PR。逐项行为、原始复现和验证边界见[PR1098审阅与修复记录](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md)。

本人确认目标为对齐WeKnora的实际生成和维护机制，根据相同资料、旧页面及变更事件检查算法和行为；字段名、数据库和入口可适配AI4SS既有合同。对照固定官方`ad9149dd1bd27eafcdd100a6ab48dfbce26080c3`，早期差异见[调研报告](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

当前[后端PR1098](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098)来源为`ce647143fd6f87e56606c384664e5d0f020f87b9`，已合入`develop@db2e9d52fb52e992cff89bcab69625e3007d934e`；[前端PR1429](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429)修复时来源为`8f422710054990730dc3ccb18599fcd334094636`，同步`develop@aa7790f18`。分支均为`user/tangshaokun/weknora-wiki-core`。11月17日早间的冲突检查确认，陈泽后端PR1101仍待审阅，与已包含PR1098的develop有10个文件冲突；两版来源存储及人工维护策略的差异见[兼容性审阅](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md#与陈泽pr1101的兼容性2026-11-17)。前端PR及部署状态未在本次冲突检查结束时复验，未操作业务页面。

主要行为：

- 同空间默认5份合批、最多4批在途；抽候选并归一身份，再全文选择引文及补漏，同一canonical主题每批融合一次完整旧正文和各来源证据。人工正文继续参与，CAS冲突重读重合成。保留页数上限、真实来源/分块校验及原件/历史绑定。
- 未分类实体、概念规划最多三级目录，优先复用既有目录；已有非空目录保留，后端纯位置PATCH只改目录及排序。11月17日复核发现UI全量编辑请求会额外生成正文修订，详见上述生命周期审阅。根目录仍可能后续自动分类。
- Markdown AST及HTML文本补链跳过代码、属性、转义、已有链接、自链与歧义。资料导读与主题页通过Prompt统一HTML表格，旧Markdown继续可用，正文及历史复用通用安全渲染器。全库图接口提供概览及最多三跳邻域，区分正文链接和同来源关系，默认500、上限2000节点并提示截断。
- 删除资料持久撤回独占贡献，共享页以剩余证据重写，最后来源页退出可见集合；历史仍保存在库中，但普通历史API要求页面存活，软删页无法直接访问。完成资料的分块启停也传播到受影响Wiki，保留有效同资料分块、其他资料及独立人工引用；关闭自动/Wiki时只留过时问题，需要显式维护。全部块停用无法Wiki-only重建，重建遗漏旧主题时旧贡献仍保留；只重新开启auto不会补排先前跳过的source_refresh。
- 原文索引在Wiki finalizing期间即可检索；主处理后默认延迟20秒补链及更新知识导读，空目录等待导入队列清零再清理。显式重建意图跨合批、收尾及重投保留，auto_generate关闭仍完整执行，wiki_enabled总开关始终生效。
- 配置支持Wiki开关、自动生成及专用模型，保存影响后续处理；可重新解析或复用分块重建。索引耗尽重试正确收口资料并可重投，新WIKI接管时撤销旧INDEX完成意图。输入/分块快照、领取/租约、超时及死信恢复保护在途变更。三档提取范围共用于首轮、补漏和回退；循环或异常膨胀正文由代码在保存前拒绝。

当前合同见[后端Wiki架构](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/ce647143fd6f87e56606c384664e5d0f020f87b9/docs/architecture/AI4SS_KNOWLEDGE_WIKI.md)。继续使用现有解析器、资料身份、权限、PostgreSQL pending及Celery，保留软删除与完整历史，没有新增表或迁移。

本轮最终后端18个相关文件共296项通过，前端相关35项、AI4SS类型检查、Ruff、格式及正常提交静态门禁通过。确定性用例保留真实PostgreSQL与生产来源鉴权，模型和ES为HTTP协议桩；扩展前端回归有一项现有ResearchLauncher的消息投递期望失败，详见审阅记录。真实DeepSeek Pro同一合成资料累计6轮、52次调用，最终focused得到3个核心主题，保留HTML表格原始竖线、数值及历史行。各档提示版本和新事实分配的波动见[维护经验](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/ce647143fd6f87e56606c384664e5d0f020f87b9/docs/experience/20261116_wiki_incremental_maintenance.md)。

此前以只读事务对有效的5个空间、181页运行新图算法：原保存出链0，新算法投影172条同来源边、175个有边节点，未修改页面。首次191页统计仅筛库未删除，口径见下节。图接口上线即可投影已有来源关系，历史正文重组、分类及补链可经显式Wiki-only重建更新。

## 首次网络、页面与目录核查（2026-11-16，实施前快照）

本人询问AI4SS的Wiki提取为何没有互相连接，以及页面、目录何时新增和页面怎样移入目录。首次分析阶段只读核查开发机代码和业务库，未修改应用、业务数据或服务。后端检出为 `develop@7bfbeacdd9`，本地远端引用为 `origin/develop@5bc7ecc16a`；两者在AI4SS knowledge与对应测试范围无差异。前端检出为 `user/tangshaokun/write-genre-cleanup-20261112@86436ab7e`，本轮涉及的编辑器与请求服务相对其 `origin/develop` 无差异；未抓取远端。以下是这次快照，测试机和生产库不在核查范围内。

本人随后要求事无巨细比较WeKnora，并明确排除等价入口和命名差异，只比较实际内核。详见[同一输入下的Wiki内核机制对照](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，固定WeKnora官方 `ad9149dd1b`，按相同原文、已有页面和变更事件比较身份解析、证据选择、正文合成、关系生成、分类、维护权、撤回与一致性。当前AI4SS `wiki_enabled` 强制为true，API拒绝关闭，解析提交无条件排Wiki；只改Wiki处理规则也会令全库未删除资料从document重新处理。此前设计讨论中的开关描述保留其历史时间范围。

**实际数据：** 使用后端现有配置连接开发库，在只读事务内查询 `wiki_pages`、`wiki_folders`、`knowledge_bases`。6个未删除知识库共有191个未删除页面，全部为published并位于根目录；186页最后由pipeline维护，另有3页agent、2页user。191页正文均无 `[[`，保存的出链与入链总数均为0，未删除目录记录为0。这批页面在持久化内容中缺少页面间链接。

**连边缺失的机制：** `wiki_generation.py:141–152` 逐段抽取时只输入本段原文；`:171–178` 的摘要提示要求事实和Markdown；`:210–219` 逐条目撰写只输入当前候选的details。生成阶段没有提供已有页面或本批最终候选的slug清单，也没有要求输出双链。`wiki_rules.py:24–31` 从正文提取 `[[slug]]` 或 `[[slug|显示名]]`，`repositories/wiki_repository.py:332–348` 保存出链并反算入链。正文中的普通提及、普通Markdown链接、共同来源与同目录关系均不自动形成页面间边；标题和aliases不参与目标解析。

前端 `src/components/ai4ss/KnowledgeWiki.tsx:201–205,232–235,275–282` 只在已加载页面集合内按slug查找出链目标，默认首批页面请求为50页。目标在后续分页时，该条边暂不展示；点击“加载更多页面”才扩展节点集合。图中的“继续加载目录可扩展此图”文案与实际数据依赖不符，加载文件夹不会增加图中的页面节点。当前开发库的零连边同时有正文和数据库统计依据。

| 用户关心的操作 | 当前实际规则与入口 |
| --- | --- |
| 自动新增页面 | 上传、收藏或笔记解析完成后进入Wiki后处理；先建检索索引，再分段抽取、同slug归组、分层摘要和逐条目撰写。每资料固定生成 `knowledge/<资料ID>` 导读；候选slug在同库不存在时新增，存在时向可自动维护页汇集该资料贡献。默认 `max_pages_per_ingest=0` 不限页数。 |
| 人工或Agent新增页面 | 界面“新建页面”，或Agent调用 `create_wiki_page`。普通对话没有自动全部转Wiki的触发器；Agent创建取决于它实际调用工具。 |
| 新增目录 | 在Wiki左侧展开“管理目录”，保持“编辑目录”为“新建目录”，填写目录名称、上级目录并“保存目录”。后端支持最多3层、同级名称唯一，只允许删除空目录。自动生成没有建目录步骤，slug中的 `/` 不会创建文件夹；当前Agent工具也没有专门的目录创建/查询工具。 |
| 将页面放入目录 | 先创建目标目录，再打开页面→“编辑页面”→“所在目录”选择目标→保存；选择“根目录”可移出。底层PATCH提交 `folder_id` 和 `expected_version`，更新目录路径并保存历史，slug保持原值；当前界面使用表单操作。 |

创建与落库依据：`processing_service.py:349–381,418–433`、`repositories/knowledge_repository.py:906–918`、`repositories/wiki_repository.py:1267–1295`、`schemas.py:133–146`。目录与移动依据：`repositories/wiki_repository.py:129–136,496–535,826–997`、前端 `KnowledgeWiki.tsx:18–31,122–153,176–198`、Agent `tools/knowledge_tools.py:54–115`。

**移动目录的现行副作用：** 页面PATCH即使只改 `folder_id`，也递增版本并把 `last_edit_source` 设为user或agent；后台 `_pipeline_protected` 看到非pipeline身份后保护整页正文，后续来源变化登记问题。人工移动页面与人工维护正文共用同一个保护标记，这是需要调整的行为。目录本身重命名或移动走独立目录接口，更新旗下页面路径时没有上述页面PATCH行为。

**提取方面的判断：** 当前按精确slug归组，并按资料ID组织同页贡献；缺少同义归并、同名消歧和跨资料综合。页面新增主要由模型抽取及slug是否已存在决定，可独立检索、信息增量和主题复用尚未形成明确门槛。现有API测试 `tests/apps/ai4ss/integration/api/test_knowledge_wiki.py:111–134` 用手工双链验证入出链；自动生成专项测试没有连通性断言，本轮未重跑模型或测试。

**当时建议，后续实现见上节：** 给导读补充本次实际生成条目的链接，明确关系为资料包含/来源；将本批候选和相关已有页的slug、标题及别名提供给撰写阶段，在有依据的关系处生成并校验双链。网络视图获取完整图所需的节点和边，或准确显示分页范围。目录按稳定主题复用和创建，页面归类与正文保护分别处理。同主题信息优先更新已有页，具备独立检索价值的新主题再成页。资料内关系、跨资料关系、有效目标和悬空链接需要分别验证。关于页面内链与未链接提及的通用分工，可对照[Obsidian图谱](https://obsidian.md/help/plugins/graph)和[未链接提及](https://obsidian.md/help/plugins/outgoing-links)。

## 既有交付与历史快照

11月9日的[完整能力审阅](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md)确认分层生成主体已保留，同时发现超过10,000个有效分块时的生成提交限制。该限制随后通过PR1017修复并合入`develop`，自动生成完整保留引用，10,000与10,001分块的生成、保存、编辑和恢复回归通过，实际范围见[三项修复交付](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日三项p2修复与合入)。开发机共享5006此前已按本人要求更新到包含PR1001的版本并重启，API与10个worker检查通过，见[开发机更新](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日开发机5006更新)；三项修复合入后本轮未再更新5000/5006，测试机运行未复验。

2026年11月7日，先按本人要求核查已部署版本并制作交互HTML；本人随后明确要求“修正，直接以DARPA现成生成器为基线迁入”，已实施、验证并交付PR1001。同日按本人后续授权，PR1001已合入 `develop`，当晚自动部署受缺失审验迁移阻断。11月8日复核团队后续部署流水线241、242均成功，最新业务运行版本与流程尚未在本轮复验。实际合入与部署记录见[交付与故障记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月8日部署流水线恢复)。

## DARPA生成器迁入修正（2026-11-07）

初始实施使用开发机独立工作树 `datgs-backend/darpa-wiki-generator`，分支 `user/tangshaokun/darpa-wiki-generator`，基于真实PR目标 `origin/develop@66a612ab`。直接复制DARPA `2c2317f8` 的 `app/modules/knowledge/wiki/generation/wiki_generation.py`，迁入DATGS同领域模块；保留原提取、摘要和撰写提示词，以及12,000字符分段、精确slug归组、分层摘要收敛检查、固定 `knowledge/{资料ID}` 摘要页、候选上限与逐页写作。交付后证据已移至[部署记录中的私有归档目录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#env-部署失败排查2026-11-07)，来源分支和提交保留。

已交付[后端PR1001](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001)，初始来源 `68ce448c329cccd3eebf09d5190e1d3585e586b2`。11月7日先合入ES鉴权PR998，再以普通merge同步 `develop@9fdb4d71`；文档保留两项能力，审验测试采用目标分支已有的等价异常身份断言。最终来源 `c8077f7abc087dfcf84806fcca54f42d8d3af39b`，已通过正常评审流程以普通merge合入 `develop@1b52a9c1d1b1214d6d76fb7040b4981bc8e42b60`。同步后的实际来源新增103项组合回归全部通过，含真实worker接续、ES认证及冲突相关审验用例，实际pre-commit通过。自动流水线240的部署结果与恢复条件统一见[部署记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#env-部署失败排查2026-11-07)。

必要适配包括DATGS的 `summary_model_id` 与JSON object输出、生成配置字段、现有slug规范化、只使用启用分块、服务端补全真实出处，以及各来源贡献的别名保存与重算。原人工页保护、编辑版本检查、来源校验和页面历史继续复用。各模型阶段改为 `TaskGroup`，失败时取消并等待同组请求；每项操作720秒，Celery每条消息最多处理一项，完成后通知接续，Beat每60秒补扫，外层840／900秒及900秒租约保持原配置。

主定向回归81项通过；slug修正后，单元与生成协议23项通过；两个真实prefork／Redis／PostgreSQL worker用例通过，验证解析完成后自动发消息继续生成Wiki。确定性模型与ES用例使用外部HTTP协议响应，数据库、worker、解析器及SDK为真实组件。Ruff、diff和实际pre-commit通过。另用独立提交 `09261135` 将目标分支既有Review测试的异常文案断言改为原异常对象身份断言，三个参数分支通过，解除提交门禁的既有错误。

真实模型回放读取开发库太湖方案的只读快照：33个启用分块、23,826字符，`dashscope/deepseek-v4-pro-0813` 分成3段，108.6秒完成48次调用，生成1篇摘要、15篇实体页、26篇概念页。摘要引用全部33个分块，各页引用均来自输入且slug无重复；抽查摘要覆盖多源观测、机理预报和末尾履约记录。回放输出在隔离目录，未提交业务页面。先前回放暴露的固定4096输出预算截断与 `concept/mIoU` 大小写问题均修正后通过，输出预算改为沿用模型目录，slug保存为规范形式。

这次保留单份资料内的DARPA生成能力。跨资料仍按slug汇集贡献，候选details过长仍受模型上下文约束；事实矛盾、同义路径和实体消歧继续需要审阅。下文“上传至页面”“模型怎样决定页面”和并发情景以已部署 `108260f7` 为历史快照，迁入后的差异以上述实现为准。

下文后端路径前缀为 `app/modules/agent/applications/ai4ss/knowledge/`，前端路径前缀为 `src/`；行号对应上述提交。

## 上传至页面

1. **接收与保存原件。** 上传、成果收藏和笔记共用接收流程。先登记临时资源，再写对象存储或本地文件；最终在知识库锁内，一次事务接受资料、持久原件及计算证据绑定、审计和 `knowledge.document` pending。资料初态为 `unprocessed`。同一知识库、用户及 `ingest_request_id` 是接收幂等身份；相同接收内容返回原资料，内容变化返回409。新请求ID、另一用户或同名文件均允许新资料。依据：`material_service.py:87,131`、`resource_service.py:35`、`repositories/knowledge_repository.py:228`、`models/materials.py:136`。
2. **通知与领取。** 事务结束后通知Celery，通知最多等待2秒；失败保留数据库pending，Beat每60秒补扫。每个drain逐项串行、最多10项，多drain／worker可以并行。领取按知识库→pending→资料加锁，使用 `SKIP LOCKED`；长解析、ES和模型调用均在事务外。依据：`processing_service.py:60,486`、`repositories/task_repository.py:193`、仓库根 `app/core/celery/topology.py:112`。
3. **解析与提交分块。** 读取原件、说明和数据字典，复用附件解析器，保存完整解析Markdown和带定位的分块。领取解析任务时资料为 `processing`。提交前复查领取权和输入快照，再同事务替换分块、排入 `knowledge.wiki`、删除document pending，将资料置 `finalizing`。依据：`processing_service.py:246`、`repositories/task_repository.py:278`、`repositories/knowledge_repository.py:837–925`。
4. **索引后再生成。** Wiki后处理先加载分块、可选embedding、ES bulk、清旧revision、数据库索引ready，再调用模型。每次输入单份资料的全部分块、标题、说明与字典；必须生成summary，可选entity／concept，至多30页，采用JSON mode并校验结构及引用。索引失败时模型尚未调用。当前无长文分层或独立上下文预算。依据：`processing_service.py:355–419,423`。
5. **页面事务与完成事务。** 校验领取权、资料仍为 `finalizing` 和输入快照后提交页面、历史、来源绑定及双链；随后另一次事务将资料置 `completed` 并删除Wiki pending。两次事务之间存在恢复窗口；相同候选页面的重放已有幂等测试，重新调用模型可能产生不同结果。依据：`repositories/wiki_repository.py:1183`、`repositories/knowledge_repository.py:945`；现有 `tests/apps/ai4ss/integration/test_knowledge_pipeline.py:395`。
6. **阅读与研究回流。** 前端从Wiki API读取正文、版本、来源和链接；原件按页面／历史绑定及空间权限下载。研究对话通过显式收藏结果、文件、选段或委托Agent维护回流，普通对话不自动全部写入Wiki。

## 模型怎样决定页面

已部署 `108260f7` 的算法依次完成：**准备本份资料输入 → 一次模型调用提出多页 → 结构和分块身份校验 → 服务器补全出处 → 按slug匹配并保存来源贡献 → 拼接最终正文 → 保存版本与双链。** 页面拆分、概念判断和正文写作集中在一次模型调用中。`pipeline_runtime.py:9–32` 保存运行配置和数据目录，实际生成逻辑在 `processing_service.py:355–419`。

### 模型拿到什么

human消息有四个字段：`title`、`description`、`chunks[{id,text}]`、`codebooks[{resource_id,content}]`。title为资料当前标题，description取本次任务的输入快照。本份资料当前分块按顺序完整输入；数据字典原件会重新解析为Markdown再输入。说明和字典文本也已参与前面的资料分块。模型通过知识库的 `summary_model_id` 选择。

此前太湖方案得到33个分块、10页的处理结果见[故障恢复记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#蓝藻文档故障与es切换2026-11-06)。33是证据分块数，10是当次最终页面数，具体页数由生成响应与配置上限共同决定。

下面为虚构示意；C1、C2、A、B代表真实系统的UUID，未调用模型：

```json
{
  "title": "太湖监测方案（示意）",
  "description": "提炼监测安排和预警规则",
  "chunks": [
    {"id": "C1", "text": "本方案在甲、乙两个站点每周采样一次。"},
    {"id": "C2", "text": "本方案把连续两次观测超过约定阈值定义为预警触发条件。"}
  ],
  "codebooks": []
}
```

原件二进制、分块定位与revision由服务器管理。现有Wiki正文、已有页名和slug清单、目录及其他资料在这次模型输入之外；现有页面到落库阶段才读取。当前没有全文检索选段、独立实体抽取或长文分层汇总步骤。依据：`processing_service.py:52–57,355–389`。

### 提示词怎样指导写作

`prompts/wiki.md:1–5` 的业务规则要求：整理为可引用页面；生成一篇summary，明确涉及可复用概念或实体时增添concept／entity；每页返回简洁标题、稳定slug、Markdown正文、短摘要与支持它的chunk_ids；保留研究对象、口径、时间和适用条件；数据统计使用已提供的分析输出，只有文件描述时说明文件及用途；依据输入文本写作，chunk_ids须来自输入。

system消息还追加Pydantic的输出格式说明，请求使用JSON mode。一次响应提出页面数量、类型、标题、slug、正文、摘要和依据分块。以下是其中一页的示意；完整响应可同时包含文档导读和这篇概念页：

```json
{
  "slug": "early-warning",
  "title": "预警触发条件",
  "page_type": "concept",
  "content": "本方案以连续两次观测超过约定阈值作为预警触发条件。",
  "summary": "适用于本方案的预警条件。",
  "chunk_ids": ["C2"]
}
```

summary覆盖资料整体，concept围绕可复用概念，entity围绕具体对象。例如“蓝藻水华”可作为概念、“太湖”可作为实体，此处仅为类型示意，未查询实际10页的标题和类型。slug的稳定性是提示词要求，当前模型没有已有页面清单作为命名参照。自动生成允许summary／entity／concept；通用页面API支持的index／synthesis／comparison并未进入本生成结构。依据：`processing_service.py:37–49,359,380–399`、`schemas.py:188–190`。

### 候选与引用怎样检查

- 响应必须为1–30页，每页至少一个chunk_id，字段类型、正文长度和额外字段受Pydantic约束。提示词要求一篇summary，代码检查至少一篇；随后将summary排序到前面，再按 `wiki_config.max_pages` 截取，默认30。
- slug去首尾空白、转小写、空格换连字符，并按允许字符校验。同批结果规范化后重名，落库前整批拒绝；不同资料同slug则进入贡献合成流程。
- chunk_ids去重并核对本次输入身份。服务器将其扩成 `knowledge_id/chunk_id/content_revision/quote/source_locators`；自动生成的quote直接复制所选分块全文。source_refs也由服务器补，指向原件、字典或收藏涉及的会话／计算出处。
- 落库还复核同库归属、资料状态与未删除、资源绑定、分块归属与启用、revision一致、quote在正文中，并使用数据库实际定位。引用身份、版本和文本可据此核对；页面结论的语义准确性仍需阅读出处审阅。

依据：`processing_service.py:315–352,392–417`、`wiki_rules.py:10–21`、`repositories/wiki_repository.py:196–306,1200–1205`。

### 最终正文、目录与双链怎样形成

提交时读取同库页面并按slug匹配。可更新的自动页把本资料在此页的贡献保存到 `page_metadata.sources[knowledge_id]`。最终正文与摘要按资料ID字典序排序后以空行连接，标题与页类型取首份贡献，引用汇集去重。这一步由普通代码完成。

例如资料A写“本方案以连续两次超阈值预警”，B写“乙方案以连续三次超阈值预警”，生成同slug时，两段会共同进入正文。维护者需要核对对象与条件，再组织综合结论。同义但不同slug可能分别成页，同slug也可能容纳需要消歧的对象。当前没有额外模型调用统一术语、去重事实或裁决矛盾。

已有页受人工／Agent维护或有待处理out_of_date时，后台保留正文和版本、登记来源变化问题。资料重生成后不再输出旧slug，会撤回本资料在旧自动页的贡献，无贡献则归档；受保护页继续登记问题。

新自动页 `folder_id=null`，位于根目录。生成输出没有目录字段，slug含斜杠也不会创建WikiFolder。程序从实际正文的 `[[slug]]` 提取出链，再维护入链；当前提示词未强制双链，页面数量和网络连通程度需要分别观察。保存页面、历史和来源绑定后，另一次事务完成资料状态。正文、页面属性和来源关系经API供前端阅读。

依据：`repositories/wiki_repository.py:327–343,1087–1141,1183–1291`、`wiki_rules.py:24`、`repositories/knowledge_repository.py:945`。

## 找回的 DARPA 生成流程与差异

本人11月7日记得DARPA开发时曾解释过流程。已找回[11月4日DARPA字段手册第16.2节](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md#162-wiki-生成编辑版本和双链)，并读取同一 `2c2317f8` 快照的实际生成器。下述路径相对DARPA后端；本轮核对源码能力，未操作DARPA生成任务或验收运行开关。

DARPA单份资料的内部过程为：

1. `source_segments` 按原分块顺序重组有效文字，每段最多12,000字符；空文本跳过，过长单块可切开，每段保留覆盖到的chunk_ids。
2. 各段分别调用模型提取entities／concepts，字段为name、slug、aliases、description、details。提示词要求details来自原文事实，slug使用entity/或concept/前缀。使用本次生成实例的map信号量限流，默认并发10。
3. 用完全相同slug将各段候选归组，累积details和分段引用，name／aliases取首次候选。此步骤为字符串精确匹配。
4. 每段另调用模型生成summary与Markdown content；随后将这些摘要正文再次按12,000字符重组、再摘要，直到剩一篇。重组后段数未减少则报错。文档页固定为 `knowledge/<资料UUID>`，标题取原资料标题，引用包含全部原始分块。
5. 各候选组把details拼接后独立调用模型写summary／content，再附候选slug、name、aliases和引用，形成实体或概念页。撰写使用reduce信号量，默认并发10；当前在这一阶段直接输入拼接details，同候选过长仍可能超过模型上下文。
6. 事务内复核生成前的title、wiki_config与chunks快照、摘要页身份、slug及引用；同slug自动页保存并合成各来源贡献。跨资料合成仍按资料ID组织各贡献，多来源正文会带贡献标题，摘要、别名和引用汇集；已有人工页同slug使本次生成报错并按任务规则处理。出链从正文读取。

提取全部完成后才开始段摘要；文档导读合成后才开始逐条目撰写。每次JSON生成调用的输出预算为4096 tokens。设3个输入段、保留2个条目，且3份段摘要可重组为1段，本例为3次提取＋3次段摘要＋1次合并＋2次条目撰写，共9次模型调用；真实次数由长度和候选决定。`max_pages_per_ingest=0`默认不限，非零时扣除导读页后按候选顺序截取。

源码：`app/modules/knowledge/wiki/generation/wiki_generation.py:11–223`、`wiki_pending_repository.py:213–352`、`app/modules/knowledge/management/schemas.py:238–247`。同库Redis inflight默认限制4个批次，每批资料组顺序执行；前述10个名额属于单份资料生成实例内部，见 `wiki_pending_service.py:82–155`。

| 生成环节 | DARPA既有代码 | DATGS已部署108260f7 |
| --- | --- | --- |
| 内容规划与撰写 | 分段提取候选、按slug归组，再逐条目撰写 | 一次调用返回所有页面与正文 |
| 文档导读 | 分段摘要并逐层合成，固定资料路径 | 与候选页一并返回，slug由模型提出 |
| 输入长度 | 导读分层；同候选details仍有长度边界 | 全部chunks一次输入模型 |
| 已有Wiki上下文 | 生成阶段只读本资料，落库匹配slug | 生成阶段只读本资料，落库匹配slug |
| 跨资料页面 | 程序按资料ID合成来源贡献 | 程序按资料ID拼接来源贡献 |
| 人工页同slug | 本次生成报错并按任务规则处理 | 保留人工页并登记问题，处理其他候选页 |

这种“分段提取，再按相同键汇总”的过程对应经典[Map/Reduce方法](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/)。实际生成质量与成本仍需真实语料评测。随后根据本人追问，继续核查了下面的引入历史。

### 生成器的引入历史与复用偏差（2026-11-07）

本人追问为何没有直接复制DARPA的现成代码、为何简化并另行实现。[11月5日实现设计](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md#1-在目标仓库怎样组织)将 `K/processing_service.py` 定为“迁入并适配”；此前本人已要求复用DARPA。当前生成器与源实现存在行为差异，应作为迁入遗漏处理。

| 提交 | 已核实的生成器变化 |
| --- | --- |
| `d781efc620d68522cd66232fba3c1cc39bdb01f6`，11月6日11:41 | 首次引入 `_generate_wiki`，当时313–341行已经是全资料证据输入、一次 `model.ainvoke`、function_calling返回GeneratedWiki；初版wiki_config只允许max_pages。 |
| `6914552c8d3d8f57fba11f092fc05bc1216abff6`，17:19 | 提取 `_material_source_refs`，补会话／计算出处；生成步骤与调用次数沿用初版。 |
| `6d9cb084328f1b317973445a10e53a795913b98f`，18:15 | function_calling改为json_mode，追加Pydantic输出格式说明；生成步骤仍沿用初版。 |

因此，单调用生成器在第一次实施时已经另行编写。五行 `prompts/wiki.md` 自首次加入至今未变；`pipeline_runtime.py` 初版也是32行配置存取代码。三个提交均只有一行标题。`docs/guides/AI4SS_KNOWLEDGE_V2.md` 在最后一次修复中将长文分层列为待完善，但该说明未记载删去原生成步骤的取舍理由。

核查范围包括上述生成文件的全部可达Git历史、首次实现与两次修复差异、KnowledgeSettings配置、指南历史及PR992合入消息。本范围未发现支持这项简化的设计决策、明确授权或两种算法的质量对照；未读取远端PR讨论，不推定当时作者的心理原因，也不把Git提交者显示名视为本人批准取舍。

Jarvis的工程判断：DATGS的权限、模型接口、Celery与出处需要适配；这些适配与保留DARPA生成器的分段、提取、归组、分层摘要和逐页撰写可以同时进行。此前核查阶段只读业务源码；本人随后明确授权修正，实施及验证见本页“DARPA生成器迁入修正”。

## 各层并发保护

| 对象 | 当前机制与范围 |
| --- | --- |
| Wiki写入口 | 截至11月16日HEAD，create/update使用同空间Redis短写锁，默认TTL300秒；当前write_guard不检查活跃研究run，也无allowed_run_id参数。Agent工具独立校验自身run仍活跃，页面写入核对expected_version；自动提交由数据库claim/token/租约与短事务锁保护。依据：`wiki_service.py:35–63`、上级 `write_guard.py:13–59`、`tools/knowledge_tools.py:87–115`。 |
| 上传请求 | 知识库＋用户＋请求ID唯一；相同接收内容重放，同身份变内容409；文件名或文件字节不提供全局去重。 |
| 后台任务 | owner、dispatch_token、claimed_at、attempt；租约900秒，无心跳续约。提交复查领取权；领取token已更换后，旧结果和旧失败回报被拒绝。 |
| 输入变化 | 快照只有原件ID、说明、排序后的字典资源ID，不含标题、目录、配置版本或Chunk代次。说明／字典／处理配置变化令资料unprocessed并重排document，但旧Wiki pending可能仍在；失败状态允许Wiki重新领取，存在旧Chunk/新配置交错的静态风险。本轮未执行时序复现，不能将状态门禁视为完整代次隔离。 |
| 同库提交 | 短事务取得知识库锁；生成提交还按ID锁全库现有页并重算链接。模型与解析可以并行，同库提交排队；本轮未测吞吐。 |
| 同slug自动页 | 以资料ID保存各自贡献，按资料ID排序直接拼接正文、摘要，标题和页类型取第一个贡献，汇集引用。一个活跃slug只有一篇页。 |
| 人工／Agent编辑 | 锁内检查 `expected_version`，不匹配返回 `wiki.version_conflict/409`；成功保留历史并增版本。恢复历史产生新版本。 |
| 受保护页 | `last_edit_source != pipeline`，或有 pending `out_of_date` 的页保留正文及版本，后台登记来源变化问题，提供变化资料身份；该分支不保存候选新正文或diff。 |
| 检索有效性 | ES文档ID包含chunk UUID和revision；返回候选前回数据库复核资料completed、未删、启用及chunk存在、启用、ready、revision一致。外部ES副作用独立于数据库事务。 |

关键依据：`repositories/task_repository.py:41,139–171`、`repositories/wiki_repository.py:496,1087–1141,1183–1264`、`repositories/chunk_repository.py:227–277`、`search_index.py:145`、`models/wiki.py:96`。输入变化后，旧Wiki仍持有效claim时的失败回报可能暂将资料标为 `failed`；新document pending仍保留，后续解析可继续（`repositories/task_repository.py:315–337`）。

**待修的输入更新与旧Wiki重试交错窗口：** 更新说明／字典／处理配置只重置解析任务，旧Wiki失败后仍可能先重新领取。领取时会用当前资料刷新快照，但新解析尚未替换的旧分块仍可能成为生成输入；若新解析失败，页面可能保留混合代次的结果。已核对 `task_repository.py:238,272,331`、资料更新和 `wiki_repository.py:1191` 的源码路径，尚未运行复现该交错时序。本次生成器迁入未修改这部分重试协议，输入状态门禁的覆盖范围需结合领取和重试时序判断。

业务重试由数据库pending实现：失败1至4次分别延后2、4、8、16秒，第5次进入死信。退避是最早可领取时间，实际执行还受补扫与worker空闲影响。Celery本身 `max_retries=0`、`acks_late=True`，整个drain的软／硬时限为840／900秒。依据：`repositories/task_repository.py:315–377`、`celery_tasks.py:24–34`。

## 使用中需要留意的边界

- **草稿冲突由用户合并。** 前端409后保留草稿、禁用保存；载入最新版本只展示新正文并更新基准版本，草稿原样。用户需先手工合并，直接重交旧草稿仍可能覆盖前一个人的修改。没有三方自动合并。依据：`components/ai4ss/KnowledgeWiki.tsx:125–153`。
- **跨资料语义需要审阅。** 同slug会拼接贡献，不同slug分别成页；当前无跨资料矛盾裁决、同名实体消歧或同义归并。`contradictory_facts`、`mixed_entities` 是可报告问题类型；管道自动创建的是来源变化类 `out_of_date`。依据：`repositories/wiki_repository.py:1106–1141`、`schemas.py:285–293`。
- **只改页面属性也会进入保护。** 修改标题、目录等页面属性也会把维护身份置user／agent；解决问题不会恢复pipeline身份。后续正文由人或受托Agent维护。依据：`repositories/wiki_repository.py:513–528,1087`。
- **停用分块后，检索移除，Wiki留待维护。** 停用增revision并排INDEX_TASK，检索马上过滤旧候选；已有Wiki正文和引用保留，当前没有自动Wiki问题。删除资料则使旧任务失效并令相关页登记 `out_of_date`，页面及历史绑定继续保留。依据：`repositories/chunk_repository.py:94–204,239–264`、`repositories/knowledge_repository.py:608–685`。
- **资料元数据使用后提交值。** 资料PATCH没有 `expected_version`，同字段后提交覆盖先提交；说明和字典改变还会重排处理。仅改资料标题不触发重生成，模型页可能沿用旧标题。更正原件会创建新资料并记录 `source_knowledge_id`，旧资料贡献仍需显式核对。依据：`repositories/knowledge_repository.py:508–604`、`material_service.py:131`。
- **长任务及外部副作用有恢复成本。** 失去租约后提交会拒绝，但模型或ES操作可能已经发生；ES残留旧候选由读取复核排除。长文一次输入全部分块可能超上下文。失败应查具体span及错误，修复依赖后重试，通常无需重新上传原件。
- **解析状态的前后端合同有缺口，待修。** 后端领取document后写 `processing`；前端活跃列表只有 `unprocessed/parsing/indexing/finalizing`，未包含该状态，文案也未映射。前端恰好读到它时，详情3秒轮询会停；列表和侧栏在没有其他认可活跃资料时也停。后台继续执行。手动刷新可重新查询。本轮仅静态核验，未业务复现。依据：`repositories/task_repository.py:278–279`、`components/ai4ss/KnowledgeMaterials.tsx:45,102–105,161`、`components/ai4ss/SpaceKnowledge.tsx:23–24`、`services/ai4ssKnowledgeService.ts:194–198`。

## 连续流程 HTML（2026-11-07）

当前交付为[独立HTML](/home/Shaokun.Tang/.codex/visualizations/2026/11/06/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed/datgs-wiki-process.html)。按本人希望丰富页面、一次给出整个流程的反馈，完整主线从上传、解析、分块与索引，一直展开至生成、来源校验、事务保存及阅读维护；生成器内部的分段、提取、归组、分层摘要和逐页撰写均配输入输出示例。11个并发情景的完整时序与14类冲突全部默认显示，向下阅读即可。版本对照、真实回放与待修的输入重试窗口均保留说明。[本人要求](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

随后按本人要求，把同一个示例展开为19个交接节点及39个结构框。演示原件《太湖监测方案.md》为370字节，预设chunk_tokens=64、overlap_percent=0；解析Markdown为140字符，三块区间为[13,52)、[54,93)、[95,139)，生成器拼成126字符的一段。虚构模型响应示范提取1个实体和1个概念，形成1篇导读和2篇候选页，共4次模型调用；候选页继承整个输入段的三块引用。这个示例未调用模型或写业务库，真实回放的33块／42页另列。每步注明字段所属层、输入来源、转换输出、下一步触发和失败停点；上传、生成及保存三段均按固定68ce448c独立核对，纠正了页面状态值published、索引清理的调用归属，以及完成事务复用claim的交接说明。原有连续版保留在同目录的datgs-wiki-process-before-dataflow.html。

页面内嵌样式与SVG，无外部资源依赖；断网与关闭JavaScript时，关键流程、情景及冲突仍可阅读。已用真实浏览器检查1440／1024／736／390／320像素宽度，未发现横向溢出、脚本错误或外部资源请求，并核对电脑与手机端目录跳转。此前逐步交互版保留在同目录的 `datgs-wiki-mechanism.html`，当前分享使用连续流程版。
