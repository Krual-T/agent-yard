---
type: Research Record
title: "DARPA 原始材料解析清单与关联 ID"
description: "研究记录：DARPA 原始材料解析清单与关联 ID；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-parsing-materials-and-ids.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
---

# DARPA 原始材料解析清单与关联 ID

> 当前设计入口已更新为[全域关系模型与字段来源字典](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md)。用户明确要求先做整体建模，不以MVP/试跑收缩讨论，也不采用本页早期示例中的按单个FAQ问题拆分约定。下方实例保留为历史说明；原始材料类型和已核实来源仍可参考。

2026-09-28。用户明确本阶段重新解析，旧解析结果不计入完成度；要先确定原始材料范围和 embedding 入库时的关联字段。本文是任务清单与字段建议，未实施采集、解析、DDL 或索引改造。

依据：[实体与检索建模审阅](/episodic/2026/09/28/investigations/darpa/2026-09-28-entity-and-retrieval-review.md)、[非 ERI 原料审查](/episodic/2026/09/28/investigations/darpa/2026-09-28-raw-data-rebuild-audit.md)。下表的材料是应解析类型，不表示当前全部已取得。已有原文件可复用；旧摘要、关系及类型标签不自动作为真值。

## 材料范围

P0 为当前技术对标检索首先处理的材料；P1 按经费、承研方或成果问题扩展；P2 按特定问题处理。优先级表示推荐实施顺序，不要求 P1/P2 全部完成才能使用 P0。

| 优先级 | 原始材料 | 获取入口 | 解析内容／组织单元 | 特有业务关联 |
| --- | --- | --- | --- | --- |
| P0 | DARPA 项目介绍页 | 官网项目页 | 目标、技术方向、项目介绍；正文按标题分节，资源链接单独登记 | program_nids |
| P0 | 专属征集正文，BAA/PS/PA 等 | SAM、适用的 Grants.gov、官网直链 | 背景、目标、TA、阶段、指标、里程碑、评审及限制；按章节和完整表格 | program_nids、notice_ids |
| P0 | 办公室通用 BAA／探索总纲 | 同上 | 适用方向、通用规则、与专题的适用关系 | notice_ids；office_ids 按需；不自动挂到所有项目 |
| P0 | FAQ／Q&A | 公告附件、官网资源区 | 完整问题与答案、表格、问答编号 | program_nids；notice_ids 有依据时填写 |
| P0 | 修订文件及修订后的正文/FAQ | 公告附件、官方资源 | 修改内容、对象、日期、替代或补充关系 | notice_ids、受影响 document_id/资料组关联 |
| P0 | Program Overview、Proposers Day slides／说明材料 | 官网资源、活动公告附件 | 按页保留标题、正文、关键图表；解释目标、阶段和评估方法 | program_nids；notice_ids 有依据时填写 |
| P0 | 有实质技术要求的附件，包括 XLSX/DOCX | 公告附件、官网资源 | 指标表、工作簿约束、交付与验证要求；保留表头、单位、脚注、工作表 | 同所属资料；条目可加 TA/Phase 标签 |
| P1 | 官方预算书的条目说明 | 已有原 PDF、官方预算网站 | Description、Plans、Accomplishments、ChangeStatement；金额另存结构化数据 | budget_item_id；确认后挂 program_nids |
| P1 | 合同／资助的实质描述、官方授予说明 | USAspending、SAM、官方授予页面 | 研究内容、工作范围、对象；纯金额/日期字段走结构化查询 | Award 原生来源键；program_nids 有证据时填写 |
| P1 | 论文、技术报告、专利 | 已有原件及公开全文来源 | 方法、实验、结果、局限、资助致谢；全文缺失时明确只解析摘要 | output_id、外部编号；Award/Program 关系核定后关联 |
| P1 | 官方新闻、演示与进展报道 | DARPA、承研机构等原始发布页 | 事件、技术结果、日期、主体与来源 | news_id 或该来源记录键；program_nids |
| P2 | 参会名单、组队清单、资格/提交模板 | 活动或征集附件 | 名单按行结构化；含实质要求的说明按章节；纯空白占位符不 embedding | notice_ids；机构身份确认后可存 entity_id/UEI |

SN 等简短公告页面本身如果包含独立信息，也要作为网页资料解析；不能仅登记其附件。材料类型由实际内容判断，文件后缀、公告类别、链接标签不等于内容类型。扫描件和关键图示须纳入解析，不能只抽文本层便判为完成。

## 通用身份：每份资料／每个 chunk 保存什么

以下为推荐语义字段，只有明确标为现有的字段已核实仓库实现。多值字段表示多对多关系；不为凑齐字段填造不存在的关联。

| 字段 | 标识什么 | 位置与填充要求 | 现有基础 |
| --- | --- | --- | --- |
| knowledge_base_id | 所属知识库及既有访问范围 | 文档、每个索引 chunk；必填，权限由后端处理 | 复用现有知识库身份 |
| document_id | 一份具体资料版本 | 文档、每个 chunk；必填，FAQ v1/v2 分别登记 | 复用 knowledges.id；chunks.knowledge_id 指向它 |
| chunk_id | 当前解析结果中的片段 | 每个 chunk；必填，用于回读命中内容 | 复用现有 chunk 身份 |
| document_family_id | 同一逻辑资料的版本组 | 建议在文档登记时必填；可在向量中冗余；正文、FAQ、slides 分组 | 建议补充或复用等价版本分组 |
| source_system + source_record_key | 来自哪个源、哪条原始记录 | 文档登记必填；chunk 经 document_id 回溯即可，不必全量复制 | Award 已有相应来源字段；其他资料按实际来源映射 |
| program_nids | 片段对应哪些研究项目 | 项目过滤所需；已确认归属的 chunk 写入可过滤 metadata；未知为空 | 使用 darpa_program.nid，不是表的 id |
| section_id／parent_chunk_id | 完整章节、问答或表格的定位 | 拆成多个 chunk 或需要完整阅读时保存；不用为同一单元重复造多个身份 | 可复用现有父子 chunk；section_id 是可选等价实现 |

source_record_key 不必为所有来源再建一套全局 ID：SAM 使用真实来源 notice 身份，Award 使用原生键；网页可由来源页记录标识，附件另有官方资源 ID 时保留，没有则使用内部资料登记身份。不可将短期签名下载 URL 当成稳定 ID。

program_nids 在文档层表示资料覆盖范围，在 chunk 层必须符合该片段实际内容。全项目匹配尚未完成也可以先解析并建立文档索引；归属确认后更新关系和过滤 metadata，文本未变通常无需重算 embedding。

## 各类材料额外挂哪些 ID

| 材料 | 附加字段 | 关联用途与边界 |
| --- | --- | --- |
| 公告、FAQ、活动与附件 | notice_ids，另存 solicitation_number_raw | notice_ids 对接当前 sam_unique_id；funding_opportunity_id 是业务编号，不替代来源记录 ID；官网独立资料无明确公告关系时不强填 |
| 预算叙述与表格 | budget_item_id；保留 source_doc、pe_number、project_number、program_acronym | 优先复用预算条目主键；四字段是已核实完整复合键。PE 不能单独定位项目条目 |
| Award 描述 | source_table/source_system + source_record_key | 复用现有合同/资助原生唯一键；仅按合同号或 0002 等订单号会有歧义；无需先造新的跨源 Award ID |
| 论文、报告、专利 | output_id，外部 DOI/报告号/专利号按类型保存 | output_id 可为内部登记身份并保留来源类型；外部编号保留原样；成果可能关联多项目/资助 |
| 新闻 | news_id 或该新闻来源记录键 | 复用已有记录身份，区分新闻本身与所报道项目；不为同一来源重复造实体 |
| 机构材料、名单 | entity_id/UEI，按查询需要 | 名称提及不等于承研；参会、主承包、分包关系分别保存。金额和名单计数优先结构化查询 |

预算等混合文件的 budget_item_id 必须进入相应 chunk 的可过滤字段。Award/Output/News 键只在需要直接按这些对象过滤时冗余进向量，其余可通过关系库取得 document_id/章节范围；不要求所有片段携带所有实体 ID。

## 除 ID 外必须保留的查询信息

| 字段／信息 | 放置位置 | 为什么需要 |
| --- | --- | --- |
| document_type | 文档登记、可过滤索引字段 | 区分正文、FAQ、slides、修订、预算、成果等；不沿用未核定旧分类 |
| version_label、published_at；effective_at 能确认时记录 | 文档登记；展示或过滤时返回 | 版本、发布与生效不同；抓取日期另存 fetched_at |
| 替代／补充关系与当前有效资料集合 | 关系库，由工具解析成文档范围 | 新 FAQ 不替代正文；差分修订可能需与正文一起读取；不靠每个 chunk 的静态 is_latest 判断 |
| 原始文件位置、来源 URL、页码/章节/工作表/单元格/问题号 | 文档与 chunk 定位信息 | 回到证据；网页用标题和段落位置；没有页码不编造 |
| relation_type 与关联依据 | 项目—资料等关系上 | 区分专属、适用总纲、活动、提及及资助关系；同一文件不同项目的证据可能不同 |
| TA、Phase、section_role | 相关 chunk；能确认才填 | 支持技术领域、阶段和章节过滤；TA1 仅在所属项目/征集内有意义，无须全局 TA ID |
| 财年、预算版本、叙述类型、金额单位及口径 | 预算 chunk/结构化金额记录 | Plans 与 Accomplishments 不混淆；金额求和、比较由结构化查询处理 |
| 材料登记、文件可用、解析与索引状态 | 文档登记与处理记录 | 明确哪些原料已发现、哪些已完成，旧解析不计入本轮完成度 |

办公室和人员资料已有结构化记录时，优先通过关系库筛选项目，再得到检索范围；无需将整张表逐行向量化。Transaction、纯金额表、分包记录、完整名单同理。派生时间轴、旧 LLM 摘要和旧分析报告不作为本轮原始证据入库。

## 本阶段完成边界

当前主线可先用项目 nid、公告来源 ID、资料版本 document_id、chunk_id 贯通项目介绍、征集、FAQ、说明材料与技术附件。预算/成果是附加来源，不必等待全量补齐。

每份原料先登记来源和资料身份，再解析结构，按证据补项目/公告/条目关联，最后生成 embedding 与索引。正式提供查询前，确认这些字段实际进入向量库的 filter，而非只存在 PostgreSQL JSON 中；现有后端不会自动将任意 metadata 写入 ES。命中回读、父级补全也必须保持同一项目/条目范围。只完成解析并附上 ID，还不等于现有检索接口已经支持这些条件。

## 从零走一遍：Smart-RBC

用户进一步要求用真实网站解释每步提取、材料流向、难度及非一对一关系。2026-09-28 重新读取 DARPA 官网和公开 PDF；未依赖旧解析。SAM 通用网页读取只返回动态页面壳，WebBridge 扩展未连接，所以本轮没有核定 SAM 完整实时附件清单，也未使用凭据请求其 API。

### 第一步：发现并登记项目

从 [DARPA Programs](https://www.darpa.mil/research/programs) 搜索 Current/Completed 项目，进入 [Smart-RBC](https://www.darpa.mil/research/programs/smart-rbc)。保存名称、缩写、官方 URL、办公室、当前页面列出的项目经理、项目介绍及每个资源链接；名单/身份字段进入关系库，介绍文本可进入向量。页面当前列出 BTO、Robert Murray；不要用当前人员信息覆盖旧文件署名。

本项目既有库身份是 program_nid=4425，来自前次数据库审查，不是本次网页上直接显示的编号。复用已有 nid；全新来源先登记内部项目身份，不从名字生成假官方编号。项目页正文和链接提取通常较容易，列表分页/动态筛选另行处理，页面链接可能变更。

### 第二步：沿官网的两类链接分别访问

| 页面入口 | 真实目标 | 提取并保存 | 难度 |
| --- | --- | --- | --- |
| Opportunities → Solicitation | [PS-26-02](https://sam.gov/opp/a0160217c997497c897c3320db9dcb7f/view) | 业务编号 DARPA-PS-26-02、来源 ID a0160217c997497c897c3320db9dcb7f；页面/API 的标题、类型、日期、描述、附件及历史入口 | 中：动态页面，推荐正式接口 |
| Opportunities → Special Notice | [SN-25-108](https://sam.gov/opp/81a3df4c381b43c58b2e9b83f56b747d/view) | 业务编号、独立来源 ID；活动通知与附件，不能当成另一份正式征集 | 中 |
| Resources → FAQs | [官方 FAQ PDF](https://www.darpa.mil/sites/default/files/attachment/2025-11/darpa-program-smart-rbc-faq.pdf) | 6 页；首页明确 PS-26-02，Last Updated 11/07/2025；问答编号、类型与原文件 | 获取低，解析低至中；问答可能跨页 |
| Resources → Program overview | [官方介绍 PDF](https://www.darpa.mil/sites/default/files/attachment/2025-10/smart-rbc-program-overview.pdf) | 20 页；Proposers Day 日期 2025-10-20；标题、页码、图表与原文件 | 获取低，关键图表解析中至高 |

项目页上的明确链接给出项目—资料归属依据；FAQ 首页给出 FAQ—征集编号依据。项目页直链文件不必经过 SAM 才能入库。若一个公告编号对应多个来源记录，应保存候选和归组依据，不强行选一条或把编号当版本身份。

### 第三步：登记公告资源，再取文件

按 [GSA Opportunities API](https://open.gsa.gov/api/get-opportunities-public-api/) 的 noticeid/solnum 等参数查来源记录，按接口规定提供日期窗口并分页，保存 noticeId、solicitationNumber、type、postedDate、description 链接、resourceLinks 等。description 字段是需要另取内容的链接；附件下载与访问要求逐项核定。API 需要 key，有请求限制，只提供 latest active version；历史版本需查 Data Services，本轮没有验证其权限和完整可得性。

每个附件登记来源公告、资源身份（若有）、原始 URL、文件名、格式、来源日期、获取时间、文件保存位置与访问状态。尚未下载、需额外权限、已失效要分开标记。先收全清单，再按用途决定解析优先级。

Smart-RBC 官方撰写的征集 PDF 的[第三方镜像](https://everglade.com/wp-content/uploads/DARPA-PS-26-02.pdf)本轮可读取：21 页，首页日期 2025-10-17；第 2 页列出 A 摘要模板及说明、B OT 协议模板、C 口头提案说明，并直接链接上述 Proposers Day notice。此证据支持预期材料类别；镜像不能替代官方来源或证明当前 SAM 附件齐全、版本最新。正式采集仍以 SAM 官方资源为准。模板说明按问题需要解析，空白占位符不向量化。

### 第四步：分三处保存

| 存储位置 | 保存什么 | 作用 |
| --- | --- | --- |
| 对象存储/文件存储 | 原 HTML、PDF、DOCX、XLSX、关键页面图像 | 可重新解析和核对原件 |
| 关系数据库 | 项目、notice、资料版本、来源链接、关联依据、材料清单、状态；完整解析结构与定位也需可回读 | 精确关联、版本选择、完整枚举、金额/名单查询 |
| 向量索引 | 适合语义检索的片段 embedding；片段正文或可回读键；可过滤业务 ID、类型、版本定位 | 在明确范围内找相关内容 |

同一材料可同时出现在三处，各自承担不同职责。无需把每项指标先抽成完美结构化实体才开始检索；先可靠保存完整段落、表格和位置，确定的身份与范围先结构化。

### 第五步：用一个真实问答演示入库

FAQ 第 39 问位于 PDF 物理第 5 页，说明 1% LOD 指相对正常基线浓度 1% 的变化，并以 100 nM 对应 99/101 nM 举例。将完整英文问题与答案放在同一证据单元，以下只是字段示意，尚未实际创建索引：

| 字段 | 值 |
| --- | --- |
| program_nids | [4425]，既有项目身份 |
| notice_ids | [a0160217c997497c897c3320db9dcb7f]，通过官网及 FAQ 编号核定关联 |
| solicitation_number | DARPA-PS-26-02，保留展示和精确查找 |
| document_id | 本次为该 FAQ 版本登记的 UUID，不是 notice ID |
| document_family_id | Smart-RBC FAQ 的版本组 ID，由系统登记 |
| chunk_id | 本次解析产生的问答片段身份 |
| document_type | faq |
| source_version_label | Last Updated: 11/07/2025；不是凭空生成 Version 1 |
| locator | PDF 物理页 5，question_number=39 |
| text / embedding | 完整原文问答及其向量；翻译和摘要可另存，不替代原文 |

用户问“Smart-RBC 的 1% 检测限是什么意思”：定位 4425 → 枚举适用 FAQ 文档版本 → 用 program/document/type 范围检索 → 回读 Q39 → 引用 FAQ 日期、第 5 页、第 39 问。用户问“全部技术 FAQ 有哪些”则按章节和问题号枚举，不以 top-k 代替全量。

### 项目与公告不是一对一

至少要区分：一个项目可有正式征集、活动和预告等多份通知；研究项目可在不同阶段再次征集；一份总纲可覆盖多个专题；某个公告可能尚未关联官网项目。不要将同一征集的修订版本误认为新的研究项目，也不要认为每个 Phase 必有独立征集。

Smart-RBC 页面本身证明项目—正式征集/特别通知的一对多，但其中 SN 是活动通知。更严格的阶段再次征集实例见 [XS-1 二期官方公告说明](https://www.darpa.mil/news/2016/xs1-program-access-space-phase-2)：二、三期另行公开竞争。总纲路径见 [Disruptioneering](https://www.darpa.mil/research/opportunities/disruptioneering) 的 PA-25-07 与多个专题入口，以及 [SHINE](https://www.darpa.mil/research/programs/shine) 的 PA-25-07-06。整体关系应允许多对多，并记录专属、适用总纲、活动等关系类型。

FAQ 第 1 问提到办公室通用征集 HR001126S0003，语义是“不符合本项目目标可考虑的替代征集”；第 16 问明确 Smart-RBC 与 RBC-Factory 是独立项目。这两个编号/名称不能只因被提及就变成该 FAQ 的项目归属或专属公告关系。

### 其他可走的链路及难度

| 链路 | 起点网站 | 关联依据 | 向量内容与主要困难 |
| --- | --- | --- | --- |
| 项目 → 官网直接文件 | DARPA 项目页 | 官方直链、文件标题/编号 | FAQ/介绍正文；容易，留意版本和图表 |
| 总纲 → 专题 → 技术资料 | Disruptioneering、SAM | 明确专题编号、总纲引用 | 总纲与专题分别解析；中等，适用关系不能冒充专属关系 |
| 公告/文件 → 反查项目 | SAM、DARPA | 文件项目名、编号、官网反链 | 技术正文；没有官方反链时关系可能只能作为候选 |
| 项目 → 预算条目 | [DARPA Budgets and Testimony](https://www.darpa.mil/about/budgets-testimony) 的 J-Books | 条目名称、层级、版本及原文 | 计划/成果叙述进向量，金额结构化；中高，跨年迁移、多条列支 |
| 项目 → Award → 承研机构 | [USAspending](https://www.usaspending.gov/)、SAM | 原生授予身份及项目直接证据 | 研究描述进向量，金额/机构精确查询；高，可能无 Program ID |
| Award/项目 → 论文或报告 | 出版商、机构库、[DTIC](https://discover.dtic.mil/) | 致谢合同号、项目说明及身份核定 | 全文/摘要进向量；高，全文或关联依据可能不可得 |

截至本轮 2026-09-28，DTIC 官网明确显示公开 S&T Reports 搜索暂时离线，受控资料需登录资格。这里只给出成果链路入口，不承诺当前可从 DTIC 批量获取全文，也没有宣称 Smart-RBC 的预算、Award 和成果分支已核定。
