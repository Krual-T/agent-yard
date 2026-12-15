---
type: Research Record
title: "DARPA 对标镜鉴：实体、标识与检索建模审阅"
description: "研究记录：DARPA 对标镜鉴：实体、标识与检索建模审阅；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-28-entity-and-retrieval-review.md"
    author: project:lifekernel
---

# DARPA 对标镜鉴：实体、标识与检索建模审阅

日期：2026-09-28。读者：负责解析、embedding、向量检索及 Agent 工具的开发者。本文是只读分析及建议，没有更改飞书文档、应用、数据库或远端配置。

## 判断与证据边界

《DARPA 项目数据全景》的主要业务划分成立：Program 是跨来源组织项目证据的重要入口，公告描述目标，预算表达年度资源安排，Award 与 Transaction 描述授予及后续动作，成果与新闻补充执行证据。区分来源自带关联、内部匹配关联、未建立关联，也很有价值。

但这份材料还不能直接作为向量索引的数据模型。它将业务对象、来源记录、文件版本、解析章节混在一起；部分“唯一标识”只是查找线索；对“唯一来源”“完全没有关系”“每次必须经过三步”的表述过强。

《对标镜鉴：检索主线与问题清单》适合作为常见工作流程，需允许技术发现、已知公告编号、已知文档等不同入口。解析与 embedding 属于入库流程；问答流程使用已经完成的解析结果，按需补齐缺失资料。

证据分为三层：

- 两份飞书文档描述的库内数量、覆盖率、提取质量，是作者的统计。本文没有重新执行共享库查询，不认证“801 个项目”“约 10%”“≥90”等数字的准确性或当前有效性。
- DARPA、GSA、USAspending、预算原文用于核实业务概念、标识语义和具体反例。
- 开发机后端源码用于核对已有模型和检索实现。源码基线及复用结论见后文；源码不能代替运行库约束及数据分布验证。

原文：[数据全景](https://lawftech.feishu.cn/wiki/KrtbwAq9liQmzPkfE3Dc6yuZn4e)、[场景与问题清单](https://lawftech.feishu.cn/wiki/DU16wSeOBios7CkV1ZlcZfUCn6e)。

## 一、从 DARPA 如何组织研究理解这些实体

DARPA 的 Program Manager 提出研究方向、定义目标并组织项目；企业、大学等团队提交方案，被选中后通过具体资助或采购安排开展研究。一个 Program 可以包含多个技术领域、阶段和承研团队。官方说明还列出挑战赛、探索、小企业研究等资助路径，所以“一个项目发布一份公告，再签一份合同”只适用于非常简化的例子。[DARPA 组织与资助方式](https://www.darpa.mil/about)、[CMO 的授予工具](https://www.darpa.mil/about/offices/contracts-management)。

| 实体 | 具体作用 | 关系与开发用途 |
| --- | --- | --- |
| Program，研究项目 | 一组围绕明确研究目标组织的活动，例如 SPCE；可以有多阶段、多团队 | 对标比较的主要对象。`program_nid` 是现有库采用的官网节点标识；要区别数据库自增 `id`。名称、缩写、曾用名供发现，ID 供关联 |
| Office，技术办公室 | DARPA 内部负责某些技术方向的组织单位 | 按研究方向或组织归属过滤项目。办公室可能调整；当前归属不能自动覆盖历史公告归属。库中 9 行也不等于现在有 9 个技术办公室 |
| Person，人员 | 包括项目经理、办公室领导等。PM 是组织研究的人 | 管理人、任职、联系方式检索；关系需表达角色及能确认的时间。不能把 PM 当作承研方研究负责人 PI |
| Opportunity / Notice，征集或通知 | 对外发布研究机会、征集要求或相关活动。BAA、PS 等说明拟开展研究；SN 可以通知 Proposers Day | 一个项目可关联多个公告，办公室通用公告也可能不对应具体项目。需要分别保存业务编号、来源 notice ID 和版本 |
| Award，授予 | 政府选择团队后建立的具体资助或采购安排；包括采购合同、grant、cooperative agreement、OT 等 | 回答谁承担、哪份授予、金额和期限。它是业务对象；SAM、USAspending 可能各有一份来源记录，不应累计成两份合同 |
| Transaction，授予动作 | 一份 Award 的初始动作及后续修改、追加、撤销义务等 | 表达变化历史。一条 Transaction 不等于银行付款；金额可为零或负数。汇总要区分本次变化额与累计余额 |
| Entity，机构 | 公司、大学、实验室等参与组织，在合同里通常有明确收款主体 | UEI 识别注册实体；集团母公司、子公司、研究团队不能无条件合并成一个法律实体。主承包、分包、参会是不同关系 |
| Subaward，分包／子授予 | 主承研方将部分工作交给另一组织 | 补全团队关系。主授予加承研单位 UEI 不能唯一标识每笔分包；同一对象之间可以多次分包 |
| Budget，预算 | 年度预算书中不同层级的资金安排、计划和说明 | 支持经费趋势、年度计划、增减原因。必须记录预算文件版本、财年、层级、金额性质与单位 |
| Output，产出 | 论文、专利、技术报告等研究成果 | 回答做出了什么；通过合同致谢、项目名等关联。一个成果可受多个项目资助，不能强制单一 `program_id` |
| News，新闻 | DARPA 或其他机构发布的项目报道 | 提供演示、进展、转化线索。需要发布者、日期、来源；报道陈述与原始测试结果应区分 |
| Timeline Event，时间轴事件 | 从公告、合同、新闻、成果等整理出的事件 | 用来导航和展示顺序。它是派生视图，应保留依据；同一新闻及其派生事件不能算两份独立佐证 |

当前 DARPA 官网介绍列出 6 个技术办公室；历史办公室和辅助组织可以继续保留在机构表，通过类型、时间及来源区别。[DARPA About](https://www.darpa.mil/about)

Award、Transaction、Subaward 的业务区别可以对照 [USAspending Federal Spending Guide](https://www.usaspending.gov/data/Federal-Spending-Guide.pdf)。UEI 在 2022 年替代 DUNS，历史记录需要保留其原始标识及已确认映射，不可强行补造 UEI。[GSA 说明](https://www.gsa.gov/about-gsa/newsroom/news-releases/gsa-systems-switch-to-unique-entity-id-sam-on-april-4-2022-03162022)

### 公告里的几个概念

- **BAA**：Broad Agency Announcement，研究提案征集方式。可以对应具体项目，也可以面向整个办公室的研究兴趣。公告不保证最后一定授予。[官方 BAA 说明](https://www.darpa.mil/research/opportunities/baa)
- **PS / PA**：DARPA 文件类型或编号中的标识，应按文件自身定义保存。它们与 SAM 平台的 notice 分类是两套字段，缩写相同不能直接合并。
- **SN**：Special Notice。可能只是一则通知，也可能是重要活动材料的入口；技术问答不能一律忽略 SN。
- **Proposers Day**：面向潜在申报团队的说明活动。演示材料表达项目经理的解释；参会名单表明参与活动，不能证明获得资助。
- **FAQ**：针对征集要求的问答，可能解释技术指标，也可能解释提交、资格、经费要求。版本和适用公告重要。
- **TA**：Technical Area，项目内的技术领域编号。不同项目都可能有 TA1，因此 TA1 只在所属项目／征集范围内有意义。
- **Phase、Base、Option**：研究阶段或执行安排。合同的 option 与公告的 Phase 不能仅凭编号视为相同对象。
- **Metric、Go/No-Go**：量化要求和阶段进入条件。数字必须连同技术领域、阶段、测量条件、单位、最低要求或目标值解释。

### 预算里的 Project 不等于研究项目 Program

预算常见层级是预算版本 → Budget Activity → Program Element（PE）→ 预算 Project → 具体条目。预算 Project 是较大的预算组织单位；具体条目才可能对应 SPCE 这样的研究项目。一个 PE 的金额不能当作某个研究项目的金额。

同一研究项目会跨版本、跨 PE 迁移；同一条目也可能覆盖多个研究活动。预算匹配必须保存匹配粒度。金额行的身份至少包含预算条目、财年及金额口径；文本行还需要计划、成果、增减说明等类型。

PB2027 原文的 SPCE 位于 PE 0602025E、MSL-02，并注明此前归属 PE 0602716E、ELT-02；这支持原文关于跨 PE 查询的提醒。但预算书中的未来年度完成说明应按其时间解释，不应单独据此认定阅读当天已结束。[PB2027，PDF 第 149–150 页](https://comptroller.war.gov/Portals/45/Documents/defbudget/FY2027/budget_justification/pdfs/03_RDT_and_E/RDTE_Vol1_DARPA_MasterJustificationBook_PB_2027.pdf)

## 二、两份文档中需要修改的判断

| 原文位置／判断 | 审阅结论 | 建议表达或处理 |
| --- | --- | --- |
| 全景：公告是唯一由 DARPA 说明目标的来源 | 不成立。官方项目页也直接描述目标、指标、技术途径 | 公告是详细目标、组织方式和申报要求的重要来源；项目页、官方活动材料等也可提供第一手信息 |
| 场景：项目未确定，禁止搜索公告／预算 | 与技术方向发现流程冲突，会遗漏项目描述中没有的专业术语 | 发现时跨授权资料检索，利用命中证据反查候选项目；确定范围后使用项目 ID 收窄 |
| 场景：每次必须走项目→公告→附件三步 | 不适用于已知公告编号、已知 FAQ、纯经费问题及发现类问题 | 保留这条常见导航路径；允许按已知来源 ID 直接检索，按实际问题决定资料类型 |
| 场景：无公告时标注“该项目无公开公告” | 库内未关联、尚未下载、解析失败都不能证明没有公开公告 | 返回具体状态，例如“库中未关联到公告”“发现附件但尚未解析” |
| 场景：同公告编号取最新一条记录 | 可能丢失仍有效的正文、FAQ、活动资料；来源记录也未必每次产生新 notice ID | 区别逻辑征集、notice 记录、来源快照、正文／FAQ 各自版本。按替代关系组成当前有效资料集合 |
| 全景：合同号是唯一标识；交易用合同号+修改号 | 作为检索线索有用，不能直接用作跨源唯一键 | 优先保留 USAspending 原生 Award／Transaction 唯一键；合同号及机构、父 Award 等用于匹配和展示 |
| 全景：按 PE+版本+缩写连接预算条目 | 这个条件只能取得候选，缺少条目唯一键中的 project_number | 映射表含 program_nid、pe_number、source_doc 及冗余 program_acronym，语义仍为 PE 级。确认具体条目后才能传播项目身份 |
| 全景：分包唯一标识为主合同号+分包 UEI | 粒度不足，同一主合同可以多次向同一机构分包 | 保留来源分包 ID／报告 ID，以及主 Award、分包编号、日期等原始字段 |
| 全景：预算和合同完全没有关系 | 适用于当前库缺少 PE／条目到 Award 的关联，不能推广为外部数据绝无关系 | USAspending 有账户到 Award 的关联；账户粒度不等于 DARPA 预算条目。当前对标场景仍不能直接对账 |
| 全景：同一财年固定三版；按年份自动赋 Actual/Enacted/Request | 可作入门解释，不能直接做无条件解析规则 | 保存源表实际列名、预算版本、财年、Base／Total 等组成和状态；缺失状态明确未知。最新版本不能修复错误的层级或单位 |
| 全景：只看 Overview、I、II；SN 降权 | 适合技术内容检索，不适合全部问题 | 资格、涉密、评审问题须路由到相应章节；按材料类型和问题决定召回，不永久删除这些内容 |
| 场景：模板、表格、清单全部不查 | 与“哪些单位参加 Proposers Day”的问题冲突，也可能排除指标表 | 空白提交模板可不参与默认技术检索；指标表、参会名单、限制清单按内容保留 |
| 场景：默认选择 3–5 个项目 | 适合明确标注为样本的比较，不适合完整列举或计数 | 区分“选几个比较”和“全部有哪些／多少个”；完整列表使用枚举和分页 |
| 全景：原始数据来自 8 个互不引用的来源 | 来源间实际共享合同号、UEI，USAspending 还整合其他来源数据 | 保存来源血缘；同一条采购记录在 SAM、FPDS、USAspending 的复制不构成三份独立证据 |

合同及交易复合唯一键的官方依据：[USAspending 数据发布说明](https://github.com/fedspendingtransparency/usaspending-website/wiki)。分包的独立编号、报告编号见 [GSA Subaward API](https://open.gsa.gov/api/acquisition-subaward-reporting-api/)。SAM 公共机会 API 明确只提供机会的最新 active version，完整版本需使用相应 Data Services；不能从日常抓取结果直接假设历史完整。[GSA Opportunities API](https://open.gsa.gov/api/get-opportunities-public-api/)

FPDS 应在文档中区分历史来源与当前采集入口。GSA 已将其公开查询转入 SAM.gov；新集成应核对 SAM Contract Awards API，现有 `fpds_transaction` 历史表名可以保留。[SAM 官方迁移说明](https://sam.gov/fpds)

### 已核实的 Perrseus 例子

2026-09-28 读取的 DARPA [Perrseus 项目页](https://www.darpa.mil/research/programs/perrseus)包含项目目标、PS 编号及资源链接：

- FAQs 链接实际指向 [FAQ Version 10](https://www.darpa.mil/sites/default/files/attachment/2026-09/faqs-darpa-program-perrseus.pdf)，文件内日期 2026-09-17。
- 页面标为 Presentation 的链接，当时实际指向 [FAQ Version 5](https://www.darpa.mil/sites/default/files/attachment/2026-08/perrseus-faqs.pdf)，文件内日期 2026-08-31。

因此不能把链接标签直接作为 `document_type`，也不能把“最后抓到的文件”直接当作最新版本。需要用文件内容、版本标识和发布关系确认。场景文档的 FAQ Version 1 可以作为示例，但不能代表目前公开版本。

## 三、用于检索的对象模型

保留已有业务表作为关联事实来源，复用已有知识库的文档和 chunk。向量索引保存能执行过滤的字段及回到原文的标识。当前需求无须另外引入图数据库。

```mermaid
flowchart TD
  P[研究项目 Program] -->|经映射关联，可多对多| N[征集／通知及来源记录]
  P -->|官网直接发布| D[资料及其版本]
  N -->|正文、FAQ、活动材料、修订| D
  D -->|解析保留位置| C[章节、问答、表格]
  C -->|建立索引| V[文本 chunk 与 embedding]
  P -->|经映射关联| B[预算条目及年度数据]
  P -->|经映射关联| A[Award]
  A --> T[Transaction]
  A --> E[承研机构／分包]
  P --> O[成果／新闻]
  B -->|叙述进入文本检索| D
  O --> D
```

图中的箭头是检索关系，不要求每种方框新建数据库表。

**需要清楚区分的四种身份：**

1. 业务对象：哪一个 Program、哪一个 Award、哪一个预算条目。
2. 来源记录：SAM 哪条 notice、USAspending 哪条 Award 记录。
3. 资料与版本：同一征集的 FAQ 和正文是不同资料；FAQ v5、v10 是不同版本。
4. 检索片段：该版本的第几节、第几问或哪张表，对应哪些 chunk。

### ID 规则

| 字段／标识 | 所标识的对象与规则 | 用途 |
| --- | --- | --- |
| `program_nid` | 现有库统一采用的 Program 标识，保持与 `darpa_program.id` 区别；记录其来源命名空间 | 项目关联和范围过滤；不要根据项目名称自行生成 |
| `notice_id`／现有 `sam_unique_id` | 来源中的单条 notice 身份；是否相等须由采集字段映射确认 | 追溯来源、关联附件 |
| `solicitation_number_raw/normalized` | 人类可读业务编号。原样与归一化值均保留；归一化规则按来源和标识类型确定 | 精确查找与候选归组；不能只按字符串相同就合并所有记录 |
| `document_id` | 每个需要保留历史的来源资料版本登记为独立知识库文档，复用该文档 UUID | 列举和读取具体版本；接收新版不能覆盖旧版文档 |
| `document_family_id` | 同一逻辑资料的版本组，例如某次征集的 FAQ | 版本选择；正文、FAQ、slides 各自成组，不能全项目只剩一个“最新文档” |
| `version_label`、来源版本字段 | 文件自身的 Version 10／Amendment 02 等，保留原始日期与来源 | 当前、历史及版本比较。网页抓取日期单独保存 |
| `section_id`、`chunk_id` | 绑定特定文档版本和解析结果；重新解析后的 ID 不承诺不变 | 命中定位、读取完整问答／表格、引用回溯 |
| Award／Transaction／Subaward 原生唯一键 | 保留来源命名空间与完整原生键，另存 PIID、FAIN、UEI 等业务线索 | 防止重复计数和错误连接 |
| `budget_item_id` | 优先复用条目主键；保留 source_doc、PE、budget Project、条目名称／缩写 | 预算文字与金额连接；不能仅用项目缩写建立全库唯一键 |

`program_nid`、TA 编号和 document UUID 的类型不同。工具接口明确字段类型；Agent 使用工具返回的 ID，不凭记忆编造。外部编号中的前导零与原始大小写写法应保留在原始值中。

### 哪些字段随 embedding 保存

公共字段以当前知识库模型为基础；以下是建议的语义字段，不表示仓库已实现同名字段。

| 字段组 | 建议内容 | 当前消费者 |
| --- | --- | --- |
| 访问与身份 | 已有知识库范围 ID、`document_id`、`chunk_id` | 所有检索；权限由后端计算，业务 ID 不能扩大授权范围 |
| 业务范围 | `program_nids`、来源 notice ID（允许多值） | 指定一个或多个项目／公告过滤；未建立关系时保存空集合 |
| 材料与版本 | `document_family_id`、`document_type`、版本标识；当前有效文档集合由关系层解析 | FAQ、正文、slides、修订资料选择；历史问题指定版本 |
| 原文定位 | 章节路径、章节／问答／表格标识、PDF 物理页码、印刷页码、来源 URL | 返回引用及扩展阅读。签名下载 URL 不作为长期身份 |
| 语义范围 | `section_role`，可确认的 TA、Phase 标签、语言 | 技术内容与申报要求区分；TA、Phase 未知时不强制过滤 |
| 特定来源 | 预算文本附预算条目、PB 版本、财年、叙述类型；其他资料按需附 Award／Output ID | 年份和来源范围查询，不给每段填满所有实体 ID |

办公室归属、人员、置信度和复核状态优先在关系库解释。只有实际检索需要时才冗余为向量过滤字段，并说明其历史语义及更新责任。

**多项目文档的处理：** 文档层的 `program_nids` 表示覆盖或关联范围，不等于每个 chunk 都在谈每一个项目。已能定位的章节使用自身项目关联；混合章节保留完整上下文并标记多项目，回答时再确认具体归属。办公室通用 BAA 不应复制到该办公室所有项目并伪装成专属公告。

**关联置信度放在关系上：** A 项目与某文档已人工确认，B 项目仅名称匹配，不能用一个文档级 confidence 代表两者。复用映射表保存匹配方法、审核状态和证据；查询侧先选择满足关系条件的文档／章节，再执行向量召回。`match_score=90` 是现有系统分值，未经校准不能解释为 90% 的正确概率。

**过滤要进入召回过程：** 根据关系查询得到当前可用文档集合后，在关键词与向量召回阶段都限定这一集合，再合并、重排。全库先取 top-k、之后才删除其他项目，会让相关资料在进入结果前就被挤掉。

**文档内还有范围时继续过滤：** 一整本预算书包含很多项目，`document_id` 只能限定版本，不能限定条目。此时把已确认的条目／章节标识写入 chunk 对应的 ES 记录并支持过滤；或在现有后端增加 chunk 范围过滤。本文建议使用条目／章节字段过滤，不建立第二份全文副本。预算条目尚未匹配时不执行声称“某项目预算”的限定查询。

**同一范围约束返回内容的构造：** 命中补全、父级替换、邻居扩展、结果合并与后续阅读也遵守业务范围。只有确认新增内容仍属于允许范围时才扩展；否则保留原始命中。业务身份对应实际证据单元，不能用子 chunk 的身份覆盖整个父级内容。扩展现有补全与上下文方法即可，不增加独立系统。

## 四、解析、版本与索引更新

入库顺序：登记原始资料及来源 → 确认材料类型与版本关系 → 解析保留结构和位置 → 建立业务关联 → 生成 chunk 与 embedding → 发布可检索状态。

- FAQ 按完整问答组织。多段答案需要保留同一问题引用；“有哪些技术问题”应枚举适用问答，分类后汇总，不能只返回相似度最高的几问。
- 公告按章节组织，保留父章节路径。指标表保留表头、单位、脚注、TA／Phase；过大的表可用检索片段定位，读取时获取完整表格。
- 幻灯片按页及标题组织，表格和关键图示需进入解析覆盖检查。只有图片而未完成 OCR／图表读取时，不报告已完整解析。
- 父标题缺失时，可以利用编号、相邻章节、页码及原件检查恢复结构；保留不确定状态，不能声称规则一定能自动判对所有文件。
- 模板分类须区分空白表单与含实质要求的附录。资格、涉密问题使用相应材料角色，技术查询默认排除提交格式要求。
- 补充修订和被完整替换的版本分别处理。FAQ v10、当前正文及仍有效的补充修订可能同时组成答案依据。晚发布的 slides 不能自动覆盖正式征集要求。
- 每个需保留的来源版本使用独立 document_id，同一逻辑资料的版本共享 document_family_id。重新解析可以更新该版本的 chunk；接收新版创建新文档，旧版本的文档身份与来源继续可查。
- 默认返回当前有效材料；历史时点问题返回该时点可用版本，版本差异问题同时读取指定版本。发布时间、生效时间、抓取时间分别表达，未知值不补造。

**更新责任：** 业务关联变更通常只更新关系及向量 metadata，无需重新调用 embedding；文本或模型改变才重算向量。过滤以关系库选出的可访问、当前有效 `document_id` 集合为准；冗余 `program_nids` 未同步期间不能独立决定正确性。

**发布条件：** 新版本只有完成所需解析和索引后才成为可检索版本。已知新版未准备好时返回该状态；如提供旧版内容，明确旧版标识。旧版向量保留供历史查询时，默认范围必须排除它。工具区分关联缺失、文件缺失、解析失败、索引未就绪与真实检索零命中；有 ID 过滤的查询不得静默改成全库查询。

## 五、Agent 所需的工具能力

以下名称表达职责；实现时扩展已有工具，不要求新建同名服务或六个模块。

| 能力 | 主要输入 | 必须返回 |
| --- | --- | --- |
| `find_programs` | 名称／缩写／技术问题、可选办公室／日期 | Program ID、候选理由和来源；技术发现允许从公告、预算叙述等命中反查项目；支持分页 |
| `list_materials` | Program IDs 或已知 notice／公告编号；材料类型；当前或指定版本条件 | 可用文档 ID、材料类型、版本、来源、关联依据、解析与索引状态；编号有歧义时返回候选 |
| `search_evidence` | 查询文本、项目或明确文档集合、可选章节角色／TA／Phase／财年 | 在授权且有效范围中进行混合检索，返回片段、文档／chunk ID、原文定位与关联信息 |
| `read_evidence` | 文档 ID，章节／问答／表格／chunk 定位或分页参数 | 完整证据单元及来源。用于指标表、全部 FAQ、上下文扩展与指定版本读取 |
| `get_program_facts` | Program ID、所需预算／Award／参与方字段、年份及口径 | 结构化事实、单位、日期／版本、映射粒度及缺失说明；数值聚合由后端执行 |

版本差异可以通过两次 `read_evidence` 读取指定版本后比较，无需先增加独立比较系统。全文过长时按目录和分页完整遍历；返回明确 `has_more`／覆盖范围。

工具返回的数据应足够支持下一次调用，避免“返回名字但不给 ID”。资料集合过大时，在现有检索后端中执行筛选和分页，不把数千个 ID 暴露给模型手工传递；当前 ID 数量上限和 ES 请求能力需由实现测试确定。

### Perrseus 问题实际怎样执行

用户问“Perrseus 的 FAQ 中对技术指标有哪些澄清”：

1. `find_programs` 精确匹配 Perrseus，返回数据库真实 `program_nid`。本文没有查库确认这个 ID，不提供猜测数字。
2. `list_materials` 返回相关 PS、SN、项目页直接发布的 FAQ 及其文档版本。选择同一 FAQ 资料组中已确认有效且可读的版本。
3. 对“某个指标”用 `search_evidence` 搜索，再 `read_evidence` 读取完整问答；对“有哪些澄清”用 `read_evidence` 分页遍历全部 FAQ，筛选技术问题。
4. 引用公告编号、FAQ 版本、日期、问题号和页码；若只掌握旧版，明确资料截止情况。

用户问“类似某种技术的 DARPA 项目有哪些”：先跨资料发现、按项目聚合证据，再形成候选列表。需要比较时选明确数量；要求完整列举时继续分页，不以 top-5 假装全量。

用户问“SPCE 每年经费多少”：项目定位后调用结构化预算查询。返回条目级数据、财年、预算版本、金额状态和单位；仅有 PE 级映射时报告层级不足，不返回 PE 金额冒充项目金额。

## 六、验证这些建议所需的事实

开发前应从现有表和真实样本核实以下内容，而不是只依据字段名：

1. `darpa_program.nid` 的非空、唯一性，以及旧表引用 `id` 的范围。
2. `sam_unique_id` 与 SAM `noticeId` 的采集映射；同一业务编号、多来源记录、版本历史怎样表达。
3. 公告附件登记中可取得哪些稳定身份、日期、版本、原始 URL 和解析状态；正文和 FAQ 能否分组。
4. Program→公告映射与 Program→知识库文档的转换；一份资料多个项目、尚未关联的资料怎样处理。
5. 预算映射是否包含 budget `project_number`，实际连接能否唯一落到条目；仅 PE 级匹配能否被明确识别。
6. Award／Transaction 是否保留原生复合唯一键；跨来源去重是否仅凭 PIID，是否存在歧义。
7. FAQ v5/v10、包含完整指标表的 BAA、跨项目资料、父标题缺失、仅有附件登记的实例，能否完整通过解析、过滤、阅读、引用流程。

验收必须包括：两个项目都存在 TA1 时不串项目；一份共用文档不把所有句子归给全部项目；旧版 FAQ 不混入当前默认结果；完整问题清单不被 top-k 截断；新增版本解析失败时不伪装已更新；错误业务 ID 与空命中可区分；预算单位及层级正确；关键词与向量检索使用相同业务范围及权限。

上下文范围的具体验收：同一预算 PDF 中相邻的 A、B 条目，限定 A 查询后，父级补全、邻居扩展及合并均不引入 B 的专属内容。

## 七、现有实现核对与审阅状态

源码位置为远端 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，HEAD `71f1416`，2026-09-28 读取开始时工作树干净。以下路径都相对此远端仓库；没有读取密钥或运行库数据。

| 可复用／需扩展部分 | 已核实实现 |
| --- | --- |
| 复用文档与 chunk 身份 | `app/modules/knowledge/persistence/models.py:114`、`:190`：`knowledges.id` 是文档 UUID，`chunks.knowledge_id` 指向它；API 和 ES 将这一身份称为 document_id；有 chunk 父子关系及内容修订 |
| 复用文档范围过滤 | `app/modules/knowledge/retrieval/search_service.py:30`、`:187`、`:216`：传递 knowledge_base_ids 和 document_ids，文档 ID 数量上限为 100；当前没有 Program／notice／预算条目过滤参数 |
| 复用召回前过滤，扩展必要业务字段 | `app/modules/knowledge/indexing/elasticsearch_vector_store.py:74`、`:174`、`:338`、`:376`：固定字段构造 ES 记录；文档、知识库、记录类型、启用状态、embedding 模型身份进入过滤，document_ids 进入 knn.filter；没有自动转存任意 metadata |
| 接入来源与业务身份 | `app/modules/knowledge/documents/processing_service.py:56`、`:442`：普通切块 metadata 初始为空，ES 记录固定构造；文档／chunk JSONB 有容纳 metadata 的位置，但需贯通索引和查询 |
| 扩展命中后补全的范围约束 | `app/modules/knowledge/retrieval/vector_hit_repository.py:112`、`:119`、`:127`：会将命中提升为父／祖父全文，子 metadata 覆盖父 metadata；`search_context.py:34` 仅按知识库和文档读取邻居，`merge.py:165` 的合并分组缺业务范围。须贯通条目／章节范围并保留真实片段身份 |
| 复用项目→公告映射 | `app/modules/program/models/programs.py:28` 与 `app/modules/program/repositories/program_repository.py:314`：program_nid 使用 nid；sam_id 连 sam_unique_id |
| 明确来源记录 ID | `app/modules/opportunity/models.py:29`、`:230`：sam_unique_id 为主键；funding_opportunity_id 为普通索引字段；子表 sam_funding_opp_id 指向 sam_unique_id |
| 正确限定预算条目 | `app/modules/budget/models.py:535`、`:785`：条目唯一键为 pe_number+project_number+program_acronym+source_doc；项目预算映射含 program_nid、pe_number、source_doc 及冗余 program_acronym，缺 project_number／条目 ID，仍为 PE 级 |
| 修订已有表说明 | `docs/database-schema.md:259` 将 program_nid 注成 darpa_program.id；`:658` 说明 PE 级映射，`:1673` 却描述为预算子项目。应以 ORM 与真实 SQL 核对后的语义修订 |

因此具体实现路径是：扩展现有资料入库的业务来源关联及版本分组；业务工具将 Program／notice 条件解析成授权文档范围；对预算等混合文档增加条目／章节过滤字段，贯通 ES mapping、记录写入、关键词与 knn 过滤；复用现有命中回查和上下文阅读。不要把 ES 的 `source_type=faq` 自动等同于“来自 DARPA 的 FAQ PDF”，它目前表达的是知识库检索记录类型。

接入时明确两项当前行为：`document_ids=[]` 在现有 ES 过滤构造中意味着没有文档限制，因此业务范围解析为空时直接返回状态，不将空列表传入检索；`SearchHit` 和 `public_items()`（`search_service.py:48`、`:82`）会移除未声明的 metadata 等字段，需要扩展业务工具返回结构，显式保留版本、原文定位与关联依据。

当前 `processing_service.py:460–470` 按文档身份替换索引与 chunks。以上独立版本文档规则确保重新解析不会把另一个来源版本误当成同一文件覆盖。

超过 100 个文档的业务范围应在服务内支持完整筛选，不能直接把第 101 个之后的文档丢掉。实现时可以让内部检索接口接受关系查询产生的完整范围，同时单独限制 Agent 的显式参数数量；需要用实际数据验证 ES 范围查询的规模。这不要求现在新增范围句柄服务。

源码复用已核对；运行库的实际唯一性、映射覆盖和 metadata 内容仍未复查。本文提供建模判断及开发输入，尚未执行 DDL、代码实现、向量重建或端到端验收。

独立技术审阅已实读场景文档 revision 36、数据全景相关原文及上述源码；据其裁决修订预算映射字段、上下文范围、空集合接入、返回字段及版本登记规则。原审阅者已复核受影响内容，结论为通过、原阻断消除。该结论限于逻辑模型和复用建议，不覆盖所有公开网页论据、运行库、代码实现或端到端验收。
