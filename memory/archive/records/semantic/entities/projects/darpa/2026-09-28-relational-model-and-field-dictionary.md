---
type: Research Record
title: "DARPA 全域关系模型、表结构与字段来源"
description: "研究记录：DARPA 全域关系模型、表结构与字段来源；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-relational-model-and-field-dictionary.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:39:12+08:00"
---

# DARPA 全域关系模型、表结构与字段来源

日期：2026-09-28。状态：设计建议；未执行 DDL、解析、重爬或索引改造。

本文回答整体建模问题：有什么对象、怎样关联、连接哪些字段、字段是什么意思、从哪里取得、材料包含什么。范围覆盖项目与组织、征集及附件、预算、授予与机构、成果与新闻。旧解析不作为真值。FAQ 是一种资料类型，不建立 Question/Answer 业务表，也不规定按问题切分。embedding 粒度不在本文范围内。

目标后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，本轮核对基线 `71f1416`、工作树干净。事实来源区分为“源码声明”“只读数据库核实”“官方来源”；下文标“建议”的字段/表尚不存在或尚未核实已实现。本文件是字段与关系字典，不是复制运行库全部审计列的 DDL 导出。

## 1. 总体对象与关系

### 1.1 业务全景

```mermaid
flowchart LR
  O[Office 技术办公室] -->|当前归属| P[Program 研究项目]
  R[Person 人员] -->|项目经理等角色| P
  P <-->|多对多：专属征集/活动/总纲| N[Notice 来源公告记录]
  P <-->|多对多：直接发布/适用/提及| D[Document 某一版本的资料]
  N <-->|多对多：附件/页面/引用| D
  D -->|替代/补充/引用| D
  P <-->|多对多：确认到条目| B[Budget item 预算条目]
  B --> F[财年金额及说明]
  P <-->|多对多：实际研究/支持等| A[Award 授予]
  A --> T[Transaction 授予动作]
  A -->|收款实体| E[Entity 机构]
  A --> S[Subaward 分包/子授予]
  S -->|分包接收方| E
  A <-->|多对多：资助证据| U[Output 论文/报告/专利]
  P <-->|多对多：归属证据| U
  P <-->|多对多：报道| W[News 新闻]
  B -.->|原始预算书| D
  A -.->|公开工作说明| D
  U -.->|摘要/全文/附件| D
  W -.->|报道正文| D
```

图表示业务关系，不表示每条边已有数据库 FK。尤其项目→Award、Award→成果、项目→预算条目通常需要提取和核定关系；不是所有来源都会给 Program ID。

### 1.2 核心物理连接

```mermaid
erDiagram
  darpa_program ||--o{ darpa_program_sam_mapping : nid
  sam_opportunity ||--o{ darpa_program_sam_mapping : sam_unique_id
  darpa_program ||--o{ program_document_mapping : nid
  knowledges ||--o{ program_document_mapping : id
  sam_opportunity ||--o{ notice_document_mapping : sam_unique_id
  knowledges ||--o{ notice_document_mapping : id
  knowledges ||--o{ document_relation : from_document_id
  knowledges ||--o{ document_relation : to_document_id
  knowledges ||--o{ document_source_mapping : id
  knowledges ||--o{ chunks : knowledge_id
  knowledges ||--o{ resource_bindings : owner_id
  resources ||--o{ resource_bindings : resource_id
```

`program_document_mapping`、`notice_document_mapping`、`document_relation`、`document_source_mapping` 是建议新增的关系表，其余复用现有对象。ER 连线表达预期连接；现有 `resource_bindings.owner_id` 是多态所有者引用，不是指向 knowledges 的专属 FK。既有项目—公告映射是否有物理 FK 未经本轮核实。

独立的项目—文档关系确有必要：官网 FAQ、新闻正文等可以不通过公告到达。独立的公告—文档关系保留附件目录和文件适用关系。文档来源映射服务预算/Award/成果/新闻的原文回溯，不另复制一套业务主表。

## 2. 来源索引与字段获取方式

| 来源代码 | 网站/入口 | 能直接取得 | 需提取或核定 | 难度 |
| --- | --- | --- | --- | --- |
| D | [DARPA 项目目录](https://www.darpa.mil/research/programs)、各项目/办公室/人员页 | 名称、页面 URL、正文、当前办公室/人员链接、机会及资源链接 | 历史归属、改名；网站节点号不一定在可见文本中 | 页面低；历史中高 |
| S | [SAM.gov](https://sam.gov/)、[Opportunities API](https://open.gsa.gov/api/get-opportunities-public-api/) | noticeId、solicitationNumber、type、postedDate、description/resourceLinks 等 | 文件实际版本、完整历史、来源记录归组 | 中；历史中高 |
| G | [Grants.gov](https://www.grants.gov/) | 机会记录、公告编号、正文、附件 | 与 SAM 记录是否同一机会、附件是否同版本 | 中；跨源归组需核定 |
| B | [DARPA Budgets and Testimony](https://www.darpa.mil/about/budgets-testimony) 中 J-Books | 官方预算文件、出版年度/版本线索 | PE/预算 Project/条目/金额列/计划说明、项目归属、页码 | 表格中高；归属高 |
| U | [USAspending](https://www.usaspending.gov/)、[API 文档](https://api.usaspending.gov/docs/endpoints) | 授予及交易身份、收款方、金额、日期、描述等 | 对应哪个 DARPA Program；支持服务还是研究任务 | 获取中；归属高 |
| E | [SAM 实体查询](https://sam.gov/)、授予记录里的 recipient 字段 | UEI、法律名称等；可访问字段依接口权限 | 名称别名、母子公司、研究团队与法律实体区别 | 中；消歧高 |
| S2 | [SAM Subaward API](https://open.gsa.gov/api/acquisition-subaward-reporting-api/) | 主合同键、报告 ID、分包编号、日期/金额、双方实体 | 历史报告修订、分包属于哪个研究任务 | 中高 |
| O | [DTIC](https://discover.dtic.mil/)、出版商/机构库、专利来源原页 | 外部编号、标题、摘要、公开正文/专利文本 | 致谢资助号、归属、全文可用性 | 中高；不可保证全文 |
| N | DARPA 与承研机构新闻页 | 标题、URL、日期、报道正文 | 涉及项目、是否是实际结果及证据强度 | 正文低；关系中 |
| L | 本地系统生成 | 自增 ID、UUID、下载路径、采集时间、解析/索引状态 | 不是外部事实，不应伪装成官方编号 | 低 |

官方 API 名称和值域按各来源分别保存。SAM 的 `type` 与 DARPA 文件编号前缀 PS/PA/SN 是两套概念；接口字段 `description` 是链接，不能直接当作已取回的正文。API key、签名 URL 的凭据部分不进入文档或长期 metadata。

## 3. 项目、办公室与人员

下表“引用”表示语义连接；是否已有物理 FK单独说明。类型使用 SQL 语义类型；本节现有字段名均来自源码。

### 3.1 `darpa_program`：研究项目

| 字段 | 类型/键 | 含义 | 从哪里取得 |
| --- | --- | --- | --- |
| id | int PK，现有 | 本地行身份 | L；不要与 nid 互换 |
| nid | int UNIQUE NOT NULL，现有 | 当前库采用的官网节点身份、主要业务关联键 | D 的采集数据/已有库；可见页不保证展示。无法取得时不得编造官方 nid |
| title | 文本，现有 | 页面项目标题 | D 页面标题 |
| acronym | 文本，现有，非唯一 | 项目缩写/简名 | D 或原文；不是全库唯一键 |
| office_id | 文本，现有，逻辑引用 | 当前办公室代码，对应 darpa_office_profile.id | D 项目页办公室链接及代码映射 |
| program_manager_nid | int，可空，现有，逻辑引用 | 当前项目经理，对应 darpa_personnel_profile.nid | D 项目经理链接匹配人员页 |
| program_status | 文本，现有 | Current/Completed 等来源状态 | D 列表/页面；不是根据最后抓取时间推断 |
| summary / body | 文本，现有 | 摘要和页面介绍 | D 页面正文；机器生成中文解释另存，不覆盖原文 |
| view_node | 文本，现有 | 官网页面路径 | D；与官方域名解析为 URL，保留改址来源 |
| aliases | text[]，建议 | 曾用名、其他官方写法 | D/公告原文；未经证实的近似词不直接列为别名 |
| source_observed_at | 时间，建议 | 当前来源信息的观察时间 | L 抓取时记录；区别于项目开始/结束日期 |

`darpa_program_research_topic.program_id → darpa_program.id` 是现有 FK；它引用内部 id，不是 nid。`topic_name` 来自原始研究主题/分类或有依据的归类，需区分来源标注与内部分类。该表源码没有 `(program_id, topic_name)` 唯一约束。

### 3.2 办公室与人员

| 表.字段 | 类型/键 | 含义与连接 | 获取来源 |
| --- | --- | --- | --- |
| darpa_office_profile.id | varchar PK | 办公室代码，如 BTO；被 program.office_id 逻辑引用 | D 官方缩写/现有规范化映射 |
| .name / .description / .website_url | 文本 | 办公室名称、职责、页面 | D 办公室页 |
| .office_wide_baa | 文本，现有 | 通用 BAA 线索；不是单值外键关系的保证 | D 办公室机会区；完整记录落公告表 |
| darpa_personnel_profile.nid | int PK | 人员节点身份 | D 采集数据/既有库 |
| .slug / .full_name | 唯一可空slug / 必填文本 | 页面标识与姓名；姓名非唯一 | D 人员页 |
| .field_taxonomy_office_1 | 文本，逻辑引用 | 办公室代号，与 office.id 对照；未声明 FK | D 采集数据 |
| .field_taxonomy_office | 文本 | 原始办公室名称 | D |
| darpa_personnel_program_relation.id | int PK | 一条人员参与关系 | L |
| .person_nid | int FK | → darpa_personnel_profile.nid | 人员身份核定 |
| .program_nid | int 可空，逻辑引用 | → darpa_program.nid；现状未声明 FK | 项目页/履历中明确项目归属 |
| .funding_opportunity_id | 文本，可空 | 公告业务编号线索，不是 notice FK | 原始履历/项目材料 |
| .role_in_project / .is_current | 文本/布尔 | 项目经理等角色及当前性 | D/原文；PM 与承研 PI 不等同 |
| .valid_from / .valid_to | 日期，可空，建议 | 经证实的任职时间区间 | 有日期的官方履历/历史页面；未知留空 |

现有 program.office_id/program_manager_nid 未声明物理 FK；清理旧数据后才能加约束。当前归属与历史文件署名均应保留，不能用当前负责人覆盖旧版本的联系信息。

## 4. 公告及项目—公告关系

### 4.1 `sam_opportunity`：来源 notice 记录

| 字段 | 类型/键 | 含义 | 来源/获取方式 |
| --- | --- | --- | --- |
| sam_unique_id | varchar(32) PK，现有 | SAM 单条 notice 来源身份 | S `noticeId`；采集映射核定后原样保存 |
| funding_opportunity_id | 文本，普通索引 | DARPA-PS-26-02 等业务公告编号 | S `solicitationNumber`、文件首页；非唯一 |
| notice_type | 文本 | SAM 公告类型在库内的表示 | S `type/baseType`，保留转换规则 |
| announce_type | 文本 | 现有公告类型字段 | 以实际采集/文件定义为准；不能和 notice_type 无条件合并 |
| posting_date | 时间/日期 | 此记录的公告发布时间/更新时间口径 | S `postedDate`；未必首次征集日期 |
| proposal_due_date / all_date | 日期/原始日期集合 | 提案截止及其他日期 | S/正文；摘要、问题、提案截止不得挤成一个日期 |
| solicitation_url | 文本 | 官方公告入口 | S uiLink 或 D 官方链接；公开链接与需登录链接区别保存 |
| parent_sam_id / root_opp_sam_id / parent_opportunity_id | 文本，可空，现有 | 已采集的上下游来源线索 | S 原始响应/历史；现状无 FK，语义须逐字段核定 |
| raw_record | JSONB，数据库已见 | 原始返回快照 | S；现有大量记录为空，不能视为全量原始证据 |
| attachments_json / file_urls | JSON，数据库已见 | 既有附件目录/对象地址集合 | 旧采集登记；字段存在不证明文件已取得 |
| budget_program_id | int 可空 FK，现有 | → budget_program_info.id | 内部关联；单值字段不能独自表达多条目关系 |
| award_number / awardee_uei | 文本，可空 | 若为授予公告，包含授予编号/接收机构线索 | S award.number / award.awardee.ueiSAM 等 |

现有四个解析子表 `sam_opportunity_narrative/technical_area/structure/milestone` 的 `sam_funding_opp_id` 实际 FK 指向 **sam_opportunity.sam_unique_id**，不是名字相似的 funding_opportunity_id。旧解析内容本轮不当作权威数据，也不要求继续填充这些细粒度解析表。

Grants.gov 页面及附件登记为 knowledges；公告来源身份保存在 metadata.source_notice_refs 数组，每项包含 source_system、source_notice_id、notice_url、observed_at，以来源系统与公告ID共同识别。项目归属使用 program_document_mapping。notice_document_mapping 当前只连接 sam_opportunity，存在经过核定的SAM来源记录时才写入该关系。document_source_mapping 不指向不存在的Grants来源表。本轮有限源码及表名搜索未发现Grants.gov公告主表，dtic_similar_grants不能凭名称认定为该主表；不凭业务编号自动跨源合并。

### 4.2 `darpa_program_sam_mapping`：项目—公告，多对多

| 字段 | 类型/键 | 含义/连接 | 从哪里取得 |
| --- | --- | --- | --- |
| id | 现有行标识；约束需部署核实 | 一条关系记录 | L |
| program_nid | int，现有 | → darpa_program.nid | 已登记项目 |
| sam_id | varchar(32)，现有 | → sam_opportunity.sam_unique_id | 已登记公告；不是业务编号 |
| relation_type | 文本，建议 | dedicated_solicitation / activity / umbrella / mention 等 | D 明确链接、文件说明；编号提及不足以认定专属 |
| match_type / match_score / notes | 现有 | 候选生成方法、原分数及说明 | 既有加工；分数不是正确概率，也不代替证据 |
| evidence_status | 文本，建议 | candidate / confirmed / rejected | 根据下面证据核定；旧 reviewed 标签不自动升为 confirmed |
| evidence | JSONB，建议 | 来源 URL、原文位置、支持关系的原文摘录、观察时间 | D/S/原件，保存可回查依据 |

源码 SQL 导出 `sql_scripts/项目库/darpa_program_sam_mapping.sql` 已定义 `(program_nid,sam_id)` 唯一约束，部署约束仍需核实。建议实施时将旧两字段唯一规则替换为 `(program_nid,sam_id,relation_type)`，以允许不同明确关系语义；同一关系的多个依据存在evidence列表中。新增FK前检查并处理已有悬空记录，不能因设计图连了线就认定运行库已有约束。

总纲→专题和修订→旧记录不是仅凭编号前缀就能认定。现有父级字段没有足够证据时保留未知；文件间的明确替代/适用关系用后面的 document_relation 记录，不再猜造“逻辑征集 ID”。

## 5. 资料与附件：复用 `knowledges`

附件不是独立业务实体种类：征集正文、FAQ、slides、工作簿都登记为资料，附件身份由它与公告之间的关系表达。官网直接发布的资料不强制有 notice。

一条 knowledges 代表一个知识库内某份具体来源版本。新的官方版本使用新的 document_id；相同来源版本重新解析可保持 document_id。没有版本号的文件仍可登记来源快照，version_label 留空，抓取时间不伪装成发布日期。

### 5.1 已有文档、原件字段

| 字段/位置 | 类型/键 | 含义 | 从哪里取得 |
| --- | --- | --- | --- |
| knowledges.id | UUID PK | 对外 document_id，资料版本的本地身份 | L |
| .knowledge_base_id | UUID FK | → knowledge_bases.id，所属知识库 | 入库上下文，不是外部业务字段 |
| .type | 必填，现有 | 知识库记录类别；不是 FAQ/正文业务分类的保证 | 现有创建入口 |
| .title | 文本必填 | 资料标题 | 文件标题/页面标题；退化到文件名并注明 |
| .source | 文本必填 | 现有入口来源值：可能是 URL，也可能是 upload/manual | 现有入口；不要统一当作 canonical URL |
| .file_name / .file_type / .file_size | 可空，现有 | 文件名称、类型、字节数 | 附件目录及实际文件检查 |
| .file_path | 可空，现有 | 现有文件位置引用 | L 下载/上传结果；优先复用资源绑定 |
| .parse_status | 现有状态 | 解析状态；未解析为 unprocessed | 现有处理流程 |
| .metadata | JSONB 可空，ORM属性 metadata_ | 系统资料来源/版本等元数据容器 | L + 外部来源；建议字段见下表 |
| .custom_metadata | JSONB，现有 | 用户自定义字段 | 用户输入；不能覆盖系统身份 |
| resource_bindings.resource_id | UUID 引用 | → resources.id | 原件保存后绑定 |
| resource_bindings.owner_type / owner_id / relation | 现有 | knowledge / knowledges.id / source 表示该文档原件 | 现有仓库绑定流程；owner_id 为多态引用 |
| resources.physical_path / mime_type / original_name / size | 现有 | 物理位置、文件格式、原名、大小 | 实际保存的原件 |

现有 URL 创建入口先登记 knowledges 再入队，原件字段可以为空，因此不用另外创建与文档重复的“待下载附件表”。若要只登记不立即解析，需调用/扩展现有创建流程，因为当前公开入口会自动入队。

### 5.2 建议放入系统 metadata 的字段字典

这些是建议新增语义，不宣称现有 metadata 已有这些值。表中点路径均位于 knowledges.metadata。无需为分组另建 document_family 实体表。

| 字段 | 类型/可空性 | 含义 | 来源与提取难度 |
| --- | --- | --- | --- |
| document_type | 文本必填 | project_page / notice_page / solicitation / umbrella / faq / slides / amendment / technical_attachment / budget_book / award_description / publication / technical_report / patent / news / submission_instruction / roster 等 | 文件内容与来源位置，低至中；链接标签只作线索 |
| document_family_id | UUID必填 | 同一逻辑资料的版本组；正文、FAQ、slides分别成组 | L 登记；版本归组由来源依据核定，中 |
| source_url | 文本可空 | 最初获取该文件/页面的稳定来源地址 | D/S/B/O/N，低；本地原件无公开URL时可空 |
| source_system | 文本必填 | darpa / sam / grants / usaspending / publisher 等 | 采集入口，低 |
| source_resource_id | 文本可空 | 外部附件/资源自身身份 | 官方资源清单；没有就留空，不用 notice_id 代替 |
| source_version_id | 文本可空 | 来源明确提供的版本身份 | 原始返回/历史入口，中；不等于 document_id |
| version_label | 文本可空 | Amendment 01、Last Updated 等原始版本标签 | 文件首页/修订说明，中 |
| published_at | 时间可空 | 文件/页面自己的发布时间 | 官方元数据/原件；不能从URL年月推断准确日期 |
| effective_at | 时间可空 | 有明确证据的生效时间 | 修订说明/文件；未说明留空 |
| fetched_at | 时间可空 | 实际取得文件或页面内容的时间；仅登记目录时为空 | L 时钟；非发布时间。登记时间复用knowledges.created_at，链接观察时间用observed_at |
| source_notice_refs | JSON数组，可空 | 每项source_system=来源命名空间，source_notice_id=来源公告ID，notice_url=来源入口，observed_at=关系观察时间 | G等尚无独立原表来源的公告身份；由原始响应/页面读取，不作为SAM FK |
| availability | 文本必填 | registered / available / unavailable / restricted | 目录登记和实际获取结果；与 parse_status 分开 |
| source_locator | JSON可空 | 作为资料整体来源时的位置线索，例如来自项目资源区 | 采集记录，低 |

字段暂存在 JSON 并不代表已可索引过滤；document_type、document_family_id 等实际有消费者的字段应明确索引映射。权威关系不塞进逗号分隔的 ID 字符串。

### 5.3 建议关系表与约束

以下四表的 document_id 均为 UUID、FK → knowledges.id。`scope_key` 是本地可读的范围标识（整份用空串，局部用解析位置标识），不使用内容哈希；它不是独立业务实体。

| 表 | 字段与键 | 含义/取得方式 |
| --- | --- | --- |
| program_document_mapping | id PK；program_nid FK→darpa_program.nid；document_id FK；relation_type text；scope_key text NOT NULL默认空串；scope_locator JSON；evidence_status text；evidence JSON | 官网直接挂载/原文归属形成项目—资料关系；整份或文件局部适用范围。UNIQUE(program_nid,document_id,relation_type,scope_key) |
| notice_document_mapping | id PK；sam_id FK→sam_opportunity.sam_unique_id；document_id FK；relation_type text；source_resource_id text可空；observed_url text可空；observed_at 时间；evidence_status text；evidence JSON | 记录 attachment / notice_body / referenced 等关系；保留发现附件的入口信息。UNIQUE(sam_id,document_id,relation_type) |
| document_relation | from_document_id FK；to_document_id FK；relation_type text；evidence JSON；PK(两端ID,relation_type) | 新版 replaces 旧版、修订 supplements 正文、专题 uses_umbrella 总纲、references 引用。方向明确，禁止自连；replaces不得成环 |
| document_source_mapping | id PK；document_id FK；source_table text；source_record_key text；relation_type text；scope_key text默认空串；scope_locator JSON；evidence_status text；evidence JSON；UNIQUE(document_id,source_table,source_record_key,relation_type,scope_key) | 将文档/局部连接到预算条目、Award、成果或新闻原记录；原表与记录键见后文。是受限来源引用，不是万能实体图 |

`document_source_mapping.source_table/source_record_key` 为有白名单的多态来源引用，数据库无法用一个普通 FK 指向多个表。由写入服务按本文来源键查询存在性、限定允许表名并验证；查询也按固定分支处理，不能拼接任意来源表名执行 SQL。已有 Award 映射采用同样的源表+原生键模式。预算/新闻/论文等使用其原表 PK 的原样字符串，Award 使用各自 native unique key；这份规则不能只写为含糊的“id”。

仅存在 source_record 不足以把关系认定为已核定；映射证据需标注该文件是正文、摘要、补充材料或仅提及。整个预算书与条目关联必须附 scope_locator，避免把整书每段都赋予某个项目。

## 6. 附件目录与内容语义

| 材料类型 | 通常包含 | 来源 | 关系字段 | 进向量的内容 / 结构化保留 | 提取难点 |
| --- | --- | --- | --- | --- | --- |
| 正式征集正文 | 背景、目标、阶段、技术领域、指标、评审、限制 | S/G/D | SAM走notice_document_mapping；Grants身份走source_notice_refs；经证据连接program | 正文进向量；编号、日期、版本、关系结构化 | 跨页表格、单位、条件、排除范围 |
| 通用BAA/总纲 | 研究方向、适用条件、通用规则 | 办公室页、S | relation_type=umbrella；专题文档 uses_umbrella | 通用要求文本进向量；不可伪装专属指标 | 总纲与专题边界 |
| FAQ | 技术解释、资格、提交、预算/协议问题 | D资源、S附件 | document_type=faq；项目/公告关系 | 整份作为资料解析；不建问答实体 | 更新时间、跨页、答案条件 |
| 修订 | 正文替换或差分变更、截止调整 | S/G/D | document_relation 的 replaces/supplements | 变更文本进向量，适用关系结构化 | 差分文件本身可能不能独立解释 |
| Overview/slides | 技术思路、阶段图、指标、说明 | D资源、活动公告 | 项目/活动notice关系 | 文字与图表描述进向量 | 图片、箭头、坐标轴、页号与印刷号不同 |
| 技术附录/工作簿 | 指标表、任务说明、交付、试验要求 | PDF/DOCX/XLSX | 项目/notice关系 | 说明和表格内容进向量；金额/计数另结构化 | 合并单元格、单位、公式与隐藏工作表 |
| 提交/协议模板 | 申报结构、填写说明、法律条款、占位符 | S/G | 附件关系，类型submission_instruction等 | 实质说明可向量化；纯空白占位符不需要 | 模板不是已提交方案，也不是签署合同 |
| 名单/组队材料 | 参会者、能力介绍、联系方式 | 活动附件/官网/部分仅发给注册者 | 活动notice，机构匹配独立 | 技术能力描述可向量化；完整名单结构化 | 模板≠真实名单；参会≠获资助；未必公开 |
| 预算书 | 年度金额、条目说明、计划、成果与增减原因 | B | source mapping→budget_program_info.id | 叙述进向量；金额/财年/口径结构化 | 层级、跨年、多条列支 |
| Award描述/工作说明 | 资助研究内容、工作范围、参与方 | U/S/公开文件 | source mapping→native award key | 描述进向量；金额与主体结构化 | 公开摘要不等于完整合同原件 |
| 论文/报告/专利 | 方法、实验、结果、局限、致谢/权利要求 | O | source mapping→publication/patent记录 | 正文/摘要进向量；编号与资助关系结构化 | 全文权限、OCR、公式、资助归属 |
| 新闻 | 进展、演示、团队、转化报道 | N | source mapping→darpa_news记录 | 原始报道进向量；时间/项目关系结构化 | 报道结果不自动等于独立验证 |

附件目录必须来自每条实际公告/项目页，不能因为某类公告通常有三份附件就预生成三份已取得记录。解包 ZIP 时保留压缩包来源及内部成员路径；成员是独立可解析资料，容器本身通常不需要 embedding。

## 7. 预算、授予、机构和成果字段

本节接续现有原表，不把全部类型合并成一个无区别的实体。精确数据库连接与约束见下面各表；字段没有公开来源时保持未知，不补造 ID。

### 7.1 预算是层级结构，预算 Project 不等于研究 Program

定义三个完整来源键：`PE_KEY=(pe_number,source_doc)`；`PROJECT_KEY=(pe_number,project_number,source_doc)`；`ITEM_KEY=(pe_number,project_number,program_acronym,source_doc)`。下面 UNIQUE/FK 已在运行库只读核实，标“逻辑”的除外。

| 表 | 主键、连接及约束 | 其余关键字段的含义 | 来源 |
| --- | --- | --- | --- |
| budget_pe_info | id PK；PE_KEY UNIQUE | pe_title=PE标题；budget_activity及budget_activity_title=预算活动代码/名称；mission_description=任务描述；pe_status=内部加工状态 | B，状态由L加工 |
| budget_pe_financials | id PK；PE_KEY FK→budget_pe_info | fiscal_year=该金额所属财年；amount_millions=百万美元；data_type=原文金额口径 | B表格 |
| budget_pe_change_summaries | id PK；PE_KEY FK | fiscal_year、change_type=调整类型、amount_millions、level=层级、data_type | B调整说明；level含解析归类 |
| budget_project_info | id PK；PROJECT_KEY UNIQUE；PE_KEY逻辑连接PE，无现成FK | project_title=预算子项目标题；mission_description；budget_activity | B预算Project章节 |
| budget_project_financials | id PK；PROJECT_KEY FK→budget_project_info | fiscal_year、amount_millions、data_type | B表格 |
| budget_project_narratives | id PK；PROJECT_KEY FK | fiscal_year=起始/所属财年；to_fiscal_year=跨年终点；narrative_type=说明类型；content=原文 | B正文 |
| budget_program_info | id PK；ITEM_KEY UNIQUE；PROJECT_KEY FK→budget_project_info | program_full_name=条目全名；description=描述；transfer_note=转移说明；display_order=原排列；former_name/former_acronym=曾用名/缩写；original_acronym=原文缩写；split_from_acronym/split_from_name=拆分来源 | B；历史关系需原文证实 |
| budget_program_financials | id PK；ITEM_KEY FK→budget_program_info | fiscal_year、amount_millions、data_type、original_acronym | B表格 |
| budget_program_narratives | id PK；ITEM_KEY FK | fiscal_year、to_fiscal_year、narrative_type、content、original_acronym | B正文 |
| budget_summary | id PK；(source_doc,summary_type,budget_activity) UNIQUE | summary_type=汇总类型；budget_activity=活动层级 | B汇总表 |
| budget_summary_financials | id PK；上述三字段FK→budget_summary | fiscal_year、amount_thousands=千美元、data_type | B；单位与其余层不同 |
| budget_pe_crosswalk | id PK；(old_pe_number,new_pe_number,effective_fy) UNIQUE | old/new_pe_number=新旧PE；effective_fy=生效财年；notes=重组依据 | B重组说明加工 |

三个来源键中：pe_number 是官方 PE 号；project_number 是预算子项目编号；program_acronym 是当前预算解析条目的命名键；source_doc 是本地采用的出版版本标签（如 PB2026），并非外部文档UUID。前三项从原文件提取，source_doc由已核实的原文件版本登记。四字段唯一是现有模型事实，不代表任何未来条目都必然有天然唯一缩写；新解析如产生同键不同内容，应保留原文位置并处理冲突，不能静默覆盖。

`data_type` 保留原表列口径，不能只凭财年相对当前年份推断 Actual/Enacted/Request。金额行目前有id与父级FK，不宣称已对“父键+财年+口径”加唯一约束；同一父级不同表格位置可能有多行。

`darpa_program_budget_mapping` 现有字段：id（PK，本地）、program_nid（已有FK→darpa_program.nid）、pe_number/source_doc（PE_KEY，逻辑连接预算PE）、program_acronym（冗余匹配线索）、match_score/match_type/match_reason（内部加工）。运行库已有UNIQUE(program_nid,pe_number,source_doc)。它目前是 **Program→PE** 关系。

建议扩展同一映射表：增加 `budget_item_id int NULL FK→budget_program_info.id`、`evidence_status` 与 `evidence`；将旧唯一约束替换为两条部分唯一索引：`(program_nid,pe_number,source_doc) WHERE budget_item_id IS NULL`，以及 `(program_nid,budget_item_id) WHERE budget_item_id IS NOT NULL`。这样同项目、同PE、同出版版本可关联多个具体条目。

尚未确定条目时保留原PE候选且budget_item_id为空；条目确认后填写，并验证其PE/source_doc与行中一致。项目可对应多个条目，一个条目也可对应多个研究项目，不能自动平分或重复累计条目金额。旧PE级关系不得因为program_acronym相同就自动升为条目级。条目查询按非空budget_item_id与confirmed读取；PE查询按PE/source_doc去重后处理金额。

已实读的旧消费者 `program_repository.py:435/:510`、`budget/repository.py:426`、`screen/repository.py:490` 使用DISTINCT/UNION/GROUP BY，不会因同PE多条映射直接产生金额倍增；但它们不会自动获得条目级语义，条目查询必须显式改用新关系。这支持扩展原表，无需另建一份项目—预算映射。

预算原件登记到 knowledges，document_source_mapping 的 `source_table='budget_program_info'`、`source_record_key=预算条目id的十进制文本`，scope_locator 指向文件的该条目。source_doc 字符串不足以提供原文版本及页码；若同名PB有修订，文档版本必须区别，并在预算导入规则中给出不冲突的source_doc/版本身份。

### 7.2 Award、Transaction 与 Subaward

这几类在业务上有父子关系，但运行库并没有完整落实为外键。

| 表 | 本地PK及原生唯一键 | 识别字段及含义 | 来源与精确连接 |
| --- | --- | --- | --- |
| usa_spending_contract_award | id PK；contract_award_unique_key UNIQUE | award_id_piid=合同/订单号；parent_award_agency_id、parent_award_id_piid=父级机构/合同号 | U原生记录；跨来源关系使用完整unique key |
| usa_spending_assistance_award | id PK；assistance_award_unique_key UNIQUE | award_id_fain=联邦资助号；award_id_uri=来源的资助标识；funding_opportunity_number=机会编号；assistance_type_code=资助种类 | U；FAIN/URI是业务线索，原生键用于精确来源身份 |
| usa_spending_contract_transaction | id PK；contract_transaction_unique_key UNIQUE | award_id_piid、parent_award_id_piid、modification_number=修改号、transaction_number=动作编号；action_date/action_type_code=动作日期/类型 | U；运行库无contract_award_unique_key列及Award FK |
| usa_spending_assistance_transaction | id PK；assistance_transaction_unique_key UNIQUE | award_id_fain、award_id_uri、modification_number、funding_opportunity_number、action_date | U；运行库无assistance_award_unique_key列及Award FK |
| usa_spending_subaward | id PK；其他字段无已核实UNIQUE | subaward_type=contract/assistance；prime_award_unique_key=主授予身份；subaward_sam_report_id=来源报告ID；subaward_number=分包编号；报告年/月=报告期间 | U/S2；subaward_type决定父键连接合同或资助Award native key，现状逻辑关联 |

**已发现源码/部署差异：** ORM `spending/models.py:923` 声明 assistance_award_unique_key，但运行库不存在该列；两类 Transaction 均不能直接按一个现成Award FK连接。建议分别补 `contract_award_unique_key NULL FK→合同Award同名UNIQUE列`、`assistance_award_unique_key NULL FK→资助Award同名UNIQUE列`。值从上游明确父Award身份取得，或用机构+PIID/父合同等完整字段核定；未核定留空，不能仅凭短PIID、FAIN猜出外键。

| 字段/位置 | 含义 | 来源/注意点 |
| --- | --- | --- |
| Award.recipient_uei / recipient_name | 收款实体UEI和来源法律名称 | U；uei逻辑连接sam_entity.uei，名称不能替代身份 |
| Contract Award.prime_award_base_transaction_description | 授予初始工作说明 | U原始描述，适合文档化后embedding |
| Assistance Award.funding_opportunity_goals_text | 机会目标说明 | U原始字段；不能自动当作项目级归属证据 |
| Award.usaspending_permalink | 官方记录链接 | U，保存原样用于追溯 |
| 两类Award.total_obligated_amount | 累计联邦资金承诺 | U，通常美元；不是某次付款 |
| 两类Award.total_outlayed_amount | 累计实际支出 | U；缺失与0不同 |
| Contract Award.current_total_value_of_award | 当前合同总价值 | U，区别于累计义务 |
| Contract Award.potential_total_value_of_award | 潜在合同总价值/上限 | U，不作为实际已花费金额 |
| Assistance Award.total_non_federal_funding_amount / total_funding_amount | 非联邦资金/总资金 | U，不能混作联邦承诺 |
| Transaction.federal_action_obligation | 本次动作资金承诺变化 | U，可负；不能和Award累计值相加 |
| Contract Transaction.total_outlayed_amount_for_overall_award | 整份Award累计支出 | U，不能按交易行重复求和 |
| Transaction.award_description | 该动作的说明 | U，保留动作身份与日期 |
| Subaward.prime_awardee_uei / subawardee_uei | 主授予接收方/分包接收方 | U/S2，分别逻辑连接sam_entity.uei |
| Subaward.subaward_action_date / subaward_amount / subaward_description | 分包日期/金额/内容 | U/S2，含报告修订时不得直接累加不同版本的金额 |

`darpa_program_usaspending_mapping` 继续复用：id PK，现有UNIQUE(program_nid,source_table,source_record_key)，没有物理FK；program_nid逻辑连接项目nid，source_table决定来源表，source_record_key对应上表native unique key，award_key仅是检索/展示线索。match_type/match_score/notes/evidence_payload保存内部关系证据，evidence_payload当前有object与array两种形状。建议补充明确relation_type/evidence_status，区分研究、支持服务、候选与已核定；同一项目/来源记录涉及多种明确角色时relation_type以角色集合保存，不为角色复制冲突行。通过source_record_key唯一命中源记录只是身份有效，不是项目归属已证实。

SAM Award Notice 的 award_number/awardee_uei 可用于发现U记录候选，不能直接当作已完成去重的一份Award。需要时在既有映射证据里记录确认的来源配对；本设计不新增一套未经来源对齐的“全球Award ID”。

### 7.3 机构 `sam_entity`

| 字段 | 键/含义 | 来源 |
| --- | --- | --- |
| uei | 文本PK，注册实体唯一标识 | E/S/U；缺UEI的来源行保留原名及来源，不伪造UEI |
| legal_name | 注册法律名称 | E |
| dba_name | 对外经营名称 | E，可能与法律名不同 |
| cage_code | CAGE业务代码 | E，作为另一标识保留，不取代UEI |
| url | 机构网址 | E，网页链接不作为唯一身份 |
| 原表注册地址/业务类别/NAICS/注册到期字段 | 地址、分类、注册状态的原始属性 | E；按实际可访问来源保存，不据历史快照推断当前有效性 |

集团、法律实体、项目团队不是同一个粒度。机构收到某Award资金只证明特定角色；参会、被提及、主承包、分包各自在对应关系上表达，不新增一个含糊的“参与项目=true”字段。

### 7.4 论文、报告、专利、新闻

| 表/字段 | 身份与含义 | 来源 |
| --- | --- | --- |
| dtic_publications.id | 字符串PK，例如pub.1167674711；表名不保证记录均来自DTIC | O原有来源身份/采集登记，保留source_type/source_site |
| .doi / pmid / pmc_id / arxiv_id | 各文献体系标识；不是每篇都有 | O页面/API/原文件 |
| .title / abstract / acknowledgements | 原标题、摘要、致谢 | O原文；致谢是资助号提取依据 |
| .full_text_md | 已解析全文字段；本轮重新解析可重建 | 原PDF/HTML经解析；不是上游天然字段 |
| .detail_url / external_linkout / linkout_oa / pdf_url | 详情、外链、开放访问、PDF链接 | O；链接存在不保证全文可下载 |
| dtic_technical_reports.id | 字符串PK，技术报告来源身份；与论文表独立 | O报告来源/采集登记 |
| .accession_number / report_number / doi | DTIC登记号、报告编号、可空DOI；都不自动替代本表PK | O详情页与原件；运行库无这些列的唯一约束 |
| .title / abstract / pub_date / pub_year | 标题、摘要、发布日期/年份 | O原文与元数据 |
| .publishing_org_id / publishing_org_name / publishing_org_city / publishing_org_country | 来源体系的发布机构身份、名称、城市、国家 | O，publishing_org_id不能当UEI |
| .linkout / pdf_url / detail_url / categories | 原始/全文/详情入口、来源分类 | O；原件另登记knowledges |
| darpa_program_technical_report_mapping.id / program_nid | id PK，program_nid已有FK→darpa_program.nid | L关系登记 |
| .report_id / report_table | 报告来源键/来源表线索；核定report_table后逻辑连接相应原表 | 当前无report_id FK；已有UNIQUE(program_nid,report_id)，未包括命名空间 |
| .match_type / match_score / match_reason / matched_field / context_snippet | 方法、分数、理由、匹配字段、原文上下文 | 内部加工与原文证据；建议补evidence_status |
| dtic_patents.id | 字符串PK，例如US-10000384-B2 | O已有专利记录身份 |
| .patent_number / family_id / jurisdiction / kind | 专利公布号、专利族、辖区、类型 | O专利来源；专利族不等于单篇公布文献 |
| .title / abstract / description / claims | 标题、摘要、说明书、权利要求 | O原文，长文本适合解析入库 |
| .linkout / full_text_url / detail_url | 原始页面/全文入口 | O |
| dtic_output_contract_mapping.id | 本地证据行PK | L |
| .output_type / output_id | publication→dtic_publications.id；patent→dtic_patents.id | 来源成果身份；多态逻辑引用 |
| .contract_number | 致谢/声明抽取的资助号原线索 | O原文；尚不是Award native key |
| .raw_text / context / source_field | 原文摘录、上下文、来自哪个字段 | O原文提取；须保留位置 |
| .match_type / evidence_payload | 提取方法与证据 | L加工，不代替原文 |
| project_outputs.id | 整理成果记录本地PK | L；不是外部DOI |
| .title / description / url | 整理标题、描述和外链 | 需回查原始来源；旧摘要不当权威 |
| .award_number / funding_opportunity_id / awardee_uei / source_system | 资助号、公告编号、机构、来源线索 | O/S/U及内部整理 |
| .metadata.program_nid | 当前项目归属，用文本连接darpa_program.nid | 内部加工，需要重核 |
| .metadata.local_publication_id / local_patent_id | 可回到原表的成果身份 | 分别连接两类成果PK；先验证存在性 |
| darpa_news.id | bigint PK | L |
| .source_type + source_id | 已有UNIQUE，来源命名空间+来源记录 | N采集 |
| .title / content / url / source_url / source_domain | 标题、报道正文、入口、原始来源URL、域名 | N |
| .published_at / crawled_at | 发布时间/采集时间 | N/L，分别保存 |
| darpa_news_program_person_office_link.news_id | FK→darpa_news.id | 来源报道 |
| .target_type / target_id / program_id | 多态目标类型/身份与额外上下文项目字段 | program_id→darpa_program.nid::text；target_type=program时target_id同样→nid::text；person时→人员nid::text；office时→办公室id |
| .relation_role / news_stage | 关系角色、新闻阶段 | N原文归类，不是来源天然ID |
| .evidence_text / evidence_url / matched_term | 原文证据/来源/命中词 | N；仅凭命中词不足以确认关系 |
| .match_type / score / review_status / has_conflict | 方法、分数、审阅状态、冲突标记 | L加工 |

成果—项目需要多对多。建议复用project_outputs承载现有整理结果，在其中将可靠关系提到 `program_nid`、`publication_id`、`patent_id` 类型化列（分别可空FK指向项目nid及两类成果PK），并保留原metadata以便追溯；同一成果关联多项目用多行关系表达。publication_id和patent_id不可同时非空；外部尚未收录的成果可二者皆空，继续保留外部URL/标识，不伪造原表行。非空的(program_nid,publication_id)/(program_nid,patent_id)分别做部分唯一约束。项目归属证据/status需要单独明确，不能因补上FK就自动认证旧关系。

新闻连接依据已核实源码 `app/modules/news_feed/entities.py:78`、`api.py:141` 及运行库：7,460条非空program_id、2,998条program目标target_id均能连接项目nid。数值“15”正确连接SAHARA(nid=15)，若错连内部id=15会得到RTA；禁止采用“先试id再试nid”的兜底。

技术报告已有 `/outputs/reports` 列表与详情消费者（`outputs/models/outputs.py:274`、`outputs/repository.py:352`、`outputs/router.py:170`）；运行库466条报告、608条项目映射。继续复用专门项目—报告表，不向project_outputs再增加重复report_id关系。实施时将report_table限定为核实过的来源表；若支持多种报告来源，唯一键应包含report_table，不能让跨来源同值ID相撞。`dtic_publication_references.source_report_id`逻辑引用报告id，publication_id为原始论文引用线索，未核定前不能承诺直接命中dtic_publications.id。

成果—Award可扩展dtic_output_contract_mapping，增加 `resolved_award_source`、`resolved_award_key`（有白名单的两类Award来源及native key）、`evidence_status`；resolved二字段必须成对为空或成对非空。contract_number保留原线索，未核定完整身份时resolved均为空，多个候选保存在evidence中。运行库有两个同列独立唯一索引，均为(output_type,output_id,contract_number)，保留这个提取证据唯一语义；不复制同一提取行强行认定多个Award。同一成果有不同资助号时可以多行。验证完整Award身份前，不通过短号传播项目归属。

document_source_mapping 对论文使用source_table=dtic_publications、source_record_key=原表id；技术报告用dtic_technical_reports及原表id，document_type=technical_report；专利同理；新闻使用darpa_news及id十进制文本；Award使用相应源表及native unique key。一份成果可有摘要、正文、补充文件、多个版本，分别登记文档，来源映射连接同一个成果身份，文档之间的语义用类型/版本组表达。

以上字段标注没有包含一切机构地址/作者明细列，因为本次消费者是项目及资料关联；这些属性保留在现有来源表中，不新增复制表。完整原始响应仍可作为原件保存，不能因字段字典未展开就丢弃来源。

## 8. 查询与向量索引需要携带的身份

这里不规定文本切分方式。无论一份文件最终产生一个或多个向量记录，都保存能回到该资料版本的身份；FAQ 只需要材料类型，不要求 question_id。

| 索引字段 | 来自哪里 | 含义/约束 |
| --- | --- | --- |
| knowledge_base_id | knowledges.knowledge_base_id | 授权范围，由后端决定 |
| document_id | knowledges.id | 必需；某一资料版本 |
| chunk_id/现有向量记录ID | chunks.id/现有索引身份 | 必需；定位当前解析输出，不增加新的FAQ业务实体 |
| document_type | 文档metadata.document_type | faq、solicitation、budget_book等 |
| document_family_id | 文档metadata | 同一资料版本组，支持选择/解释版本 |
| program_nids | 已核定项目—资料关系及合法范围 | 可多值；未知为空；局部关联不能无条件扩展到整份材料 |
| notice_ids | notice_document_mapping.sam_id | 当前明确指SAM来源身份；多值，允许官网直发资料为空 |
| 非SAM来源公告身份 | 文档metadata.source_notice_refs | Grants等使用命名空间+原始ID回查文档，不混入SAM notice_ids；需按来源过滤时扩展对应索引字段 |
| budget_item_ids | source mapping中预算条目及范围 | 预算范围查询所需；不等于PE编号 |
| award_refs / output_refs / news_refs | source mapping约定的命名空间和源记录键 | 按相应对象查询时携带；不能用无类型的id混装 |
| source_locator | 解析输出的位置 | 可回读页/章节/工作表等；不要求拆成问答对象 |

来源发布日期、版本与URL保存在文档登记里，检索结果可经 document_id 回查；无需每条向量复制完整关系证据。当前 ES 固定字段写入，不会自动同步任意 PostgreSQL metadata。需要把选择的字段贯通写入、过滤、结果返回及后续阅读。

若整本多项目资料只生成一个向量记录，它可以带多个 program_nids 表示覆盖这些项目，但这种过滤只能找到整份材料，不能承诺命中内容仅属于指定项目。要做到条目范围检索，需要解析结果具有可定位的内容范围；这是数据精度边界，与是否把 FAQ 拆成问题是两回事。本文不替用户决定 embedding 粒度。

## 9. 必须保留的关联语义

1. **来源ID与业务编号分开。** 内部id、官网nid、noticeId、公告编号、document_id、资源ID各指不同对象。
2. **项目—公告允许多对多。** 专属征集、活动、总纲和提及分开；阶段再次征集与旧公告修订也分开。
3. **官方直链与推断关系区别保存。** 文件中提到另一个项目，不等于本文件全部内容属于它。证据保存在关系上，不能用一份文档一个总置信度代替多条关系。
4. **版本不由“最大时间戳”统一决定。** 正文、FAQ、slides独立成组；新FAQ不会替代正文；历史/补充关系留证据。已知新版文件未取得时，不声称旧文件为当前完整依据。
5. **来源重复不等于独立证据。** 同份文件在SAM和官网重复发布，先保留两个入口，确认相同版本后可指向同一文档；来源身份不明时保留分开的记录并标待核定，不自动合并。
6. **机构身份与参与角色分开。** 主承研、分包、参会、被报道、项目经理是不同关系；模板列名不能当真实参与方。
7. **金额保留原口径。** 预算请求、批准/历史列、合同累计义务、当次义务变化、合同潜在上限不同；本地transaction不是付款。
8. **时间轴是派生视图。** 由公告、文件、新闻、授予生成，保留源键；无需再当成独立原始材料embedding并重复举证。
9. **原材料与解析结果分开。** 新解析可以替换解析输出，来源版本和原文件保留。更新关系通常只需更新metadata，不必重算未变文本的向量。
10. **引用不等于物理FK。** 前文标为逻辑引用的关系不会自动由数据库保证，实施必须明确验证和未知状态，不能用表名相近代替JOIN依据。

## 10. 复用依据、审阅与实施边界

核心源码（路径相对上述远端仓库）：`app/modules/program/models/programs.py:28`、`app/modules/program/repositories/program_repository.py:314`、`app/modules/office/models.py:15`、`app/modules/personnel/models.py:25`、`app/modules/opportunity/models.py:26`、`app/modules/knowledge/persistence/models.py:114`、`:190`、`:389`、`app/modules/knowledge/management/service.py:538`、`management/repository.py:449`。

预算及资金源码：`app/modules/budget/models.py:126`、`:332`、`:532`、`:778`；`app/modules/spending/models.py:25`、`:341`、`:576`、`:811`、`:911`；机构 `app/modules/organization/models.py:15`；成果 `app/modules/outputs/models/outputs.py:170`、`:357`；新闻 `app/modules/news/models.py:13` 与 `news_feed/entities.py:78`。

预算/Award/成果事实以当日只读数据库约束核对与相应源码为依据。约束检查使用只读事务与超时。资料来源的最新网页不保证完整历史；SAM API只提供latest active version，DTIC当日公开搜索不可用，均不转化为“来源不存在”。

现有资金/成果读取 `program_repository.py:935/:1179/:1219` 仍有按旧分数、短合同号归并的路径，需要改用完整来源身份和核定状态；增加列不会自动改变这些消费者。`program_knowledge`保存的是项目分析维度且按(program_nid,dimension)唯一，不能替代本文资料映射。

本文交付整体数据模型与字段字典；没有要求先做小样本或按MVP收缩范围。实施时仍须把建议列/表与迁移、采集、解析、索引发布分别落实，本轮没有执行这些操作。

独立审阅：修订后复审通过，范围为关系模型与字段字典；未实施数据库与索引改造。初审指出的预算映射唯一约束、独立技术报告及Grants保存位置缺口已按源码和只读约束修正，四张资料关系表保留。
