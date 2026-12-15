---
type: Research Record
title: "DARPA 导入配置、解析风险与前端场景梳理"
description: "研究记录：DARPA 导入配置、解析风险与前端场景梳理；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-ingestion-config-scenarios.md"
    author: project:lifekernel
---

# DARPA 导入配置、解析风险与前端场景梳理

2026-10-09，用户要求沿导入流程解释生效配置、核查解析问题，并用具体场景推导前端管理方式；随后明确创建时复制默认配置，暂不提供处理配置修改API或单文档覆盖。

后续用户已授权实现材料详情、范围检索、处理记录和只读配置整理，结果见[材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)。下文保留实施前的核查依据；其中诊断持久化、历史attempt、耗时、资源对照、文档及chunk metadata展示和旧上传processing_config清理现已完成。尚未实现网页业务归属编辑、统一导入入口、摘要独立stage、可靠原页码，以及本文指出的并发和图片失败隔离改造。

## 核查范围与判断

后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion`。前端：`fayu-dev-tsk:/home/tsk/projects/darpa-kb-config-frontend/frontend`。两个工作树本次检查无未提交变更。

已确认的配置和创建结果仍以[配置决定记录](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)为准。代码及合成样本验证证明链路可工作；正式交付材料仍未验收，不能保证复杂表格、扫描件、Office 图片或真实召回质量。前轮代码未推送、未部署，本次检查的是开发分支。

当前最需要补的是解析结果可检查、异常可见、变更影响明确。继续增加配置字段不能解决“任务成功但内容错误”的问题。

## 配置来源与生效时机

1. 后端默认实例：创建知识库时深复制，构造并验证独立配置，保存到数据库。修改代码默认值不会自动改变已建知识库。
2. 已保存的知识库配置：处理时读取，控制解析规则、分段、图片增强、摘要与索引；同库材料统一使用。
3. 应用运行配置：控制模型实际服务、凭据、向量维度、批量、超时、存储、ES 和并发。知识库模型角色如 `application:embedding` 还需解析到应用当前模型；仅展示角色名无法说明实际运行模型。
4. 查询请求：关键词／语义／混合检索模式和项目／公告过滤在检索时生效，不属于文件解析配置。

解析器按知识库保存的 `parser_engine_rules` 选择，未匹配类型由系统默认路由处理。解析失败报告错误，由操作者定位并重试。

## 沿材料流向解释

| 阶段 | 输入 → 输出 | 当前生效项 | 管理时应看到的内容 |
| --- | --- | --- | --- |
| 校验与预演 | ZIP 中 CSV、原件、关系 → 错误、提醒、拟接收材料 | 目标库、导入名称、管理员身份、交付规则；尚未调用 OCR 或模型 | 文件及关系是否合法、哪些材料缺失、拟接收／复用数量 |
| 接收 | 原件和 UUID／归属 → 资源、绑定、知识库文档 | 应用存储、目标库 | 文件名、材料类型、项目／公告归属、来源、接收状态 |
| 解析 | 原件 → parsed.md 与图片等资源 | 知识库规则：MD/TXT/HTML→builtin，PDF/图片→Paddle，Office→AnyDoc | 实际解析器、正文、图片、耗时、警告和失败原因 |
| 分段 | Markdown → 父段、检索子段 | auto；父4096/子1024字符，父重叠200/子派生204 | 父子关系、实际长度、标题、表格是否完整 |
| 图片增强 | 可关联图片 → OCR 和图片描述分段 | enabled=true、英文描述、图片模型、提示词、8192输出token、temperature=0 | 原图与OCR/描述对照、成功／失败／未关联数量 |
| 索引 | 子段＋图片文字＋标题/上下文 → embedding、ES及数据库分段 | 向量开启；应用模型、1024维、每请求10段；父段用于上下文 | 正文是否可检索、索引状态、分段类型；不展示原始向量数组 |
| 后处理 | 已存正文和图片文字 → 摘要及摘要索引 | 知识库indexing_strategy.summary_enabled=true、摘要模型；问题生成关闭 | 摘要状态、内容、独立失败原因，标识为生成内容 |
| 查询 | 查询文本＋范围 → 命中片段与上下文 | 向量和关键词允许开启；请求决定检索模式和范围 | 实际命中子段、返回父段、材料与来源、范围过滤、生成内容类型 |

主流程先分段，再对可关联图片生成独立 `image_ocr`/`image_caption` 分段，再向量化和建索引，最后生成摘要。摘要也会被索引；摘要内容不能替代原文证据。项目／公告 ID 从交付关系进入文档及分段 metadata，不是 LLM 提取结果。

当前不参与执行的字段：关闭的 ASR/Wiki/graph/extract/问题生成/整库简介；document 库的 FAQ 参数。父子模式下普通 `chunk_size=512` 被父子长度替代；`token_limit=0` 时 `languages=[en]` 不改变长度预算，也不控制回答语言；Excel 走 AnyDoc 时 builtin 的表头选项不生效。前端不应给这些字段同等视觉权重。

## 已确认的解析与管理缺口

### 质量信号没有进入持久化结果

`ParsedDocument` 带有 `sections`、`quality_signals`、`warnings`。`processing_service.process_document` 的后续逻辑主要消费 Markdown 和 assets，分段从 Markdown 重新构造；未保存上述解析质量诊断，也未把解析器结构定位直接传给分段。因此不能承诺所有分段都带可靠原页码、坐标或解析警告。

Paddle 适配器已有输入页数、任务身份和返回页数的一致性校验；主流程拒绝空正文。这些校验有价值，但不证明每页表格单元格、数字、脚注和阅读顺序正确。

建议保存实际解析器、现有质量信号和警告，提供正文及原件对照；解析器未提供页码的地方明确展示“无定位”，不要补造。优先复用已有文档 metadata 和资源，不需要恢复接收快照表。

### 图片增强失败影响整份材料

`multimodal.enrich_image_assets` 使用 `asyncio.gather`，单图片读取、OCR或描述异常会抛出；主流程在建索引前执行它，所以一张图失败可能让整份文档处理失败。图片也有1000张、单图16MiB、总量64MiB等预算约束。

找不到正文关联的图片返回 None，累计为 `unbound`；主流程只取 `rows`，没有保存 processed/unbound 统计。材料可能完成处理而用户看不到部分图片未增强。图片增强目前还被归在前端“文档分段”阶段，错误归因容易混淆。

建议将正文处理状态和图片增强状态分开显示，未关联或失败图片明确列出。是否允许正文先可检索、图片单独重试，是后续需明确的行为选择；当前实现没有这种独立恢复能力。扫描件若正文依赖图像识别，应明确表达正文不完整，不能只算普通插图警告。用户已批准暂时保留重复 OCR，本次不重新提出去重工作。

### 摘要完整性与正文成功是两回事

摘要输入来自检索文本分段、图片OCR和图片描述，按分段顺序拼接后截取前120000字符，输出预算2048token。子段有重叠，拼接会重复部分正文；图片文字排在正文分段之后，长文档中可能被截掉。没有逐章汇总并覆盖全文的保障。

摘要失败时正文索引可能已经完成，CLI记录 `postprocess_failed` 并可继续后处理。因此前端应同时表达“正文可检索”和“摘要失败”，不要只给整份材料一个失败标签。建议摘要显示生成标记和输入截断情况；正式长材料到达后再决定是否需要分层摘要。

### CLI 与上传调度不同

CLI直接调用相同 processing/postprocessing 服务，文档串行，单份失败后继续下一份；`process` 可继续未完成材料，已完成材料跳过。它没有 Celery 任务层的自动重试、任务超时或整库简介投递；底层服务自身的请求超时／重试仍可能存在。图片内部默认并发4（可由模型参数调整，代码上限8），embedding按批处理，不能把文档并发1说成全系统只有一个请求。

CLI 的库级 advisory lock 约束该CLI接收／处理入口，不能证明它与网页重处理、worker之间完全互斥。前轮发现的领取／取消／索引竞争尚未修复，不应在导入时同时从网页重处理同一批材料。

### 配置页面按只读信息组织

处理配置在创建知识库时确定。页面展示该库已保存的规则，名称和说明保留编辑入口；材料详情展示处理结果与诊断。当前不需要配置修改表单、覆盖优先级或配置变更确认流程。

## 从场景推导页面

| 使用场景 | 用户实际要判断什么 | 应展示／提供什么 | 当前基础与缺口 |
| --- | --- | --- | --- |
| 收到材料压缩包 | 接收对象与归属是否正确 | 预演错误、提醒、材料清单、库配置摘要 | CLI已有check/plan；网页交付包入口未实现 |
| Markdown公告 | 内容保留、编号可搜、归属正确 | Markdown结果、父子段、按公告范围试搜 | 已有分段API和搜索；当前页面缺少结果对照及业务范围控件 |
| 扫描PDF、图表附件 | 页是否缺、数字和图是否看对 | 原件与正文对照、图片OCR/描述、警告、按事实回查 | 原件和parsed.md资源已存；诊断持久化及对照界面待补 |
| 长PDF摘要失败 | 原文还能否检索、要重做哪步 | 正文与摘要独立状态、错误和恢复动作 | CLI能续后处理；前端的配置任务重试不等于CLI各阶段重试 |
| 问题没搜到 | 是没资料、解析错、范围错还是召回错 | 已知原句检索、项目/公告过滤、命中片段类型、源文档与上下文 | 已有关键词/语义/混合试搜；定位和业务范围展示需补 |
| 查看配置 | 这份材料按什么规则处理 | 所属知识库保存的解析、分段、增强与索引规则 | 创建时深复制保存，前端只读展示 |

建议保留现有页面框架，按以下任务组织：

- 材料：名称、材料类别、项目/公告、处理结果、可检索状态、需检查的异常、更新时间；UUID等身份细节放详情。
- 文档详情：原件／解析正文、图片及OCR/描述、父子分段、摘要、处理记录。宽屏可做原件和结果左右对照，小屏切换；缺失能力明确展示，不能用“成功”替代质量检查。
- 检索试验：查询、关键词/语义/混合、项目/公告范围、来源、命中子段及返回上下文；图像描述与摘要标明生成类型。相关度不能当作可信度。
- 配置：三组格式规则、父子长度及重叠、图片增强与语言、摘要、两类检索能力；高级只读展开模型、预算与提示词。关闭功能只汇总，FAQ等不适用功能隐藏。运行并发和服务连接放运维诊断。

不新增“解析质量已合格”自动标签。当前状态能证明程序执行到哪一步；人工检查记录若要产品化，应单独确定需求。

已有分段 `is_enabled` 控制该段是否参与检索；索引里的 `document_enabled` 反映整份文档启用状态。它们是检索可见性，不是解析质量。建议界面叫“参与检索”，按文档和片段分别放在相应详情中。

建议优先补质量诊断与结果对照，再整理只读配置摘要、检索范围和故障恢复入口。入口网页化不要求重写解析核心或新增接收表。

## 处理记录与 metadata 管理补充核查

2026-10-09，用户进一步询问解析日志、metadata展示，以及普通网页上传与脚本导入的管理方式。本次仅分析，不修改业务代码或数据库；下列界面与入口调整仍是建议。

- 已有 `knowledge_processing_spans` 表，保存document/attempt/span关系、状态、起止时间、耗时和错误，并预留input/output/metadata等JSON字段。当前主处理写入docreader、chunking、indexing三个阶段；图片增强包含在chunking，embedding包含在indexing。root输出保存chunk_count；解析警告、质量信号和图片增强统计尚未保存。摘要使用文档summary_status及失败记录，未形成独立stage。
- `/knowledge-bases/{id}/documents/{document_id}/stages`只返回最新attempt的name/kind/status/error_message/started_at/finished_at。前端文档列表已有阶段展开和5秒轮询，但只展示名称、状态和错误，没有显示时间、耗时或历史尝试。原始表有字段不等于当前已经记录并开放了完整日志。`audit_logs`用于操作审计，处理轨迹使用上述现有span表。
- 文档API返回 `metadata` 和 `custom_metadata`，但前端KnowledgeDocument类型及页面均未展示。网页上传接口可以接收custom_metadata，网页控件却只有文件选择，上传函数未传custom_metadata。当前后端也没有文档业务归属的通用更新API。
- 导入器把 `document_type/program_nids/notice_ids`写入文档metadata，处理服务把这三个白名单字段传播到chunks及Elasticsearch。custom_metadata仅作为附加属性保存，不会自动进入这条传播链；把项目ID放进custom_metadata不能让现有范围过滤生效。
- 普通上传仍生成文档ID、分段序号、类型、父子关系等系统字段；普通文本段的metadata JSON可为空。现有ChunkView返回内容、类型、父段ID、版本、启用及索引状态，但没有返回metadata JSON；前端检索结果只显示内容、来源和相关度。当前没有分段metadata可视化或业务归属控件。
- 前端 `lib/api.ts:1787` 的uploadDocument仍保留summaryEnabled参数并发送旧processing_config表单字段；当前后端上传路由已不读取它。属于待清理残留，不能据此认为单文档覆盖仍然生效。本次未修改。

建议文档详情按“材料归属／解析结果／处理记录”组织。材料归属展示来源、类别、关联项目和公告；上传时可选业务对象，未知归属明确标为待补充，上传后在文档层补齐或更正。解析结果展示正文、分段、图片OCR与描述、摘要和索引状态；系统字段只读，原始JSON放诊断详情。处理记录复用现有span表，保存并展示实际解析器、各阶段耗时、产出数、现有警告及失败原因，提供历史尝试选择；不新增接收快照表。

网页与脚本应调用同一业务归属校验和写入逻辑。业务归属变更需要同步文档、分段及ES过滤字段；只改元数据且正文不变时不必重新OCR或生成embedding，但仍需可靠的索引同步与可见状态。这与用户拒绝的单文档处理配置覆盖是不同操作：解析规则继续整库统一。脚本重复提交当前会核对归属，人工修改后原交付包再次提交会报告不一致；若实现管理入口，需保持该行为明确。

源码定位：后端 `persistence/models.py:332`（span模型）、`management/repository.py:971`（阶段写入及读取）、`management/schemas.py:371`（阶段响应）、`documents/processing_service.py:335`（实际阶段）、`indexing/elasticsearch_vector_store.py:12`（业务白名单）、`documents/chunks/chunk_schemas.py:45`（分段响应）；前端 `app/(dashboard)/knowledge-bases/page.tsx:480`（上传）、`:491`（阶段展示）、`:533`（检索结果），`lib/api.ts:1576`（文档类型）、`:1787`（上传请求）。

## 源码依据

- 后端 `management/knowledgebase_config.py`、`management/schemas.py`：默认实例和基本信息请求。
- 后端 `ingestion/service.py`：串行处理、失败续跑和状态聚合；`docs/darpa-delivery-ingestion.md`：命令契约与调度边界。
- 后端 `documents/processing_service.py`：解析、资源持久化、分段、增强、索引的消费顺序。
- 后端 `documents/multimodal.py`：图片关联、并发、预算、异常及统计。
- 后端 `documents/parsing/providers/paddleocr_vl_parser.py`：任务与页数校验；`documents/parsing/parsers.py`：解析输出合同和质量信号。
- 后端 `documents/postprocessing_service.py`、`management/repository.py` 的 `load_document_chunks`：摘要输入、上限和索引。
- 后端 `management/service.py`：知识库创建、基本信息更新与文档接收；`documents/chunks/chunk_router.py`：已有分段读写和重索引接口。
- 前端 `app/(dashboard)/knowledge-bases/page.tsx`、`lib/api.ts`：只读配置、文档状态、阶段、任务及检索试验。
