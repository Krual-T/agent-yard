---
type: Continuity Handoff
title: DARPA 对标镜鉴实体与检索建模
description: 恢复 DARPA 全域关系图、实际主外键、字段来源与附件字典；整体建模，不预设FAQ拆分或MVP
tags: [continuity, work, darpa, retrieval, data-model]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-28T11:00:00+08:00
sources:
  - id: owner-retrieval-context
    resource: conversation://lifekernel/2026-09-28-darpa-benchmark-retrieval
    author: human:tang-shaokun
  - id: darpa-entity-overview
    resource: https://lawftech.feishu.cn/wiki/KrtbwAq9liQmzPkfE3Dc6yuZn4e
  - id: darpa-benchmark-scenario
    resource: https://lawftech.feishu.cn/wiki/DU16wSeOBios7CkV1ZlcZfUCn6e
  - id: analysis-artifact
    resource: ../../../../research/darpa/2026-09-28-entity-and-retrieval-review.md
    author: system:jarvis
  - id: raw-data-audit
    resource: ../../../../research/darpa/2026-09-28-raw-data-rebuild-audit.md
    author: system:jarvis
  - id: relational-dictionary
    resource: ../../../../research/darpa/2026-09-28-relational-model-and-field-dictionary.md
    author: system:jarvis
  - id: material-inventory
    resource: ../../../../research/darpa/2026-09-30-material-inventory.md
    author: system:jarvis
  - id: delivery-contract
    resource: ../../../../research/darpa/2026-09-30-delivery-spec.md
    author: system:jarvis
  - id: pre-export-snapshot
    resource: ../../../../research/darpa/2026-09-30-pre-export-snapshot.md
    author: system:jarvis
---

# DARPA 对标镜鉴实体与检索建模

2026-09-28，汤少坤说明：团队需要解析资料并完成 embedding，存入向量数据库；存储时携带业务实体 ID，让 AI 通过指定 ID 缩小检索范围。当前主要使用“对标镜鉴”场景。此次请求是分析两份文档是否合理、核实 DARPA 实体关系、面向缺少业务背景的开发者解释实体，并提供建模所需信息。没有要求实施或修改飞书文档。

## 当前产物

2026-09-30，用户要求交付压缩包组织约定，供数据准备人员与导入脚本开发者协作；明确登记项目缺公告、公告缺项目、公告附件缺所属公告，办公室／合同以后增量。最新[资料交付结构与字段约定](../../../../research/darpa/2026-09-30-delivery-spec.md)及 research/darpa/delivery-contract-v1/template/ 保存当前格式设计，未开发导入器或修改后端。包内为 README.md、七张 CSV 与 programs/、notices/、unresolved/。[包内 README](../../../../research/darpa/delivery-contract-v1/template/README.md)说明整体结构、逐字段来源、ID 与校验。七 CSV 共 25 个字段，三张 links 各两个 ID；最新明确 document_type 为四值枚举，未知暂空登记问题、其他非空值拒收。空白模板 ZIP 为 tmp/darpa-delivery-template-with-readme.zip；实际填充三张基础表的预导出包为 tmp/darpa-delivery-export-20260930-134833.zip。文档与实导出已独立复审通过，本地重算数量与问题 ID 集合一致；未认证源映射业务归属。原件接收继续区分零字节文件，允许同 ID 后续补齐。

用户指出包内 material_id 与 document_id 语义重复后，当前约定统一使用 **document_id**：整理时生成 UUID，文件路径、关系、knowledges.id 与向量均沿用该值；不保留第二套材料 ID 或映射。现有 create_document 自动生成 ID，实施导入器时需扩展为允许指定 document_id，并核对现有文档归属。每包累计七张 CSV（programs、notices、documents、三类关系、issues），原件可增量交付；由包内原件与导入器历史接收记录判断本次提供／历史复用／仍缺原件，不再填写 file_status。关系以两端 ID 构成唯一组合。公告目录下分 body 与 attachments，项目目录下分 overview 与 files；每份原件以 document_id 分目录，父级未核定放 unresolved，多父级只存一次。附件盘点在 issues 的 ATTACHMENT_INVENTORY_UNCHECKED 记录；没有该问题行不能推断已盘点。缺失保留对象，登记 open/resolved/accepted，正常缺失可接收，格式错误拒收。

document_id 采用 UUIDv4，首次登记分配、同一原件补交复用；用户要求 README 的 UUID 说明只写 Python 标准库，现保留 `str(uuid.uuid4())`，已移除示例、位数、variant 和正则的长篇解释。详细格式契约仍见主规范。README 七张表的全部字段分别标明“数据库已有／本次生成或核定／清单引用”，已有数据逐项写出具体 `表名.字段名` 与必要转换，避免把已有 ID、关系线索和本次建立的材料关系混称为现成数据库字段。program_nid 为源 nid 正整数文本；notice_key 对 SBIR_TOPIC 为 sbir_topic: 加 sam_unique_id 原值，其余五类为 sam: 加原值。SBIR 的数据库 ID 不宣称是官网原生 ID。校验分为格式／身份／引用错误整包拒收，资料缺失接收并登记，解析／范围定位逐文件报告。离线导入不能证明源字段已完整导出、关系语义真实或附件盘点完整；这些由准备人员对照来源核定。此为约定，未实现完整导入校验器。

用户随后明确公告正文要 Markdown、不要 HTML：notice_page 一律交付 UTF-8 .md，源 HTML 在准备阶段转换，保留正文结构、表格信息与链接，不摘要／翻译／改写、不仅更名后缀。README、主规范和当前模板 ZIP 同步更新，格式检查对 notice_page 要求 .md 与 UTF-8；项目官网介绍格式未在这次要求中调整。

用户指出 README 的“没有 package.json”等表述在重复已撤销设计，要求交付文档直接描述最终约定，不把助手加错又删掉的内容写成成果或解释。已删除点名整句并精简同类说明；后续修订沿用这一表达要求，必要校验规则仍在对应章节定义。

七张 CSV 当前共 25 列：programs 为 program_nid/title/full_name/source_url；notices 为 notice_key/notice_number/title/notice_type/source_url；documents 为 document_id/title/document_type/source_url。四类固定枚举为 program_page、notice_page、notice_attachment、program_file；FAQ 按发布入口归类，附件中的介绍 PDF 仍属第 3 类。源字段统一“数据库有就必须填，确实缺失登记”，项目官网 URL 要补齐；项目／公告正文可由父级 ID 回库，文件 source_url 保留具体下载入口，ZIP 成员沿用父 ZIP 下载链接。向量 program_nids/notice_ids 从两张直接资料关系表生成，同文档 chunk 继承文档级 ID，不经项目—公告关系无差别传播；notice_ids 使用完整 notice_key。这些 ID 表达材料相关，不证明每个 chunk 都在讲该项目；chunk 页码／章节由解析器生成。变化后的原件另建 document_id。

用户认为 links 的 status/evidence 冗余，并进一步质疑 relation_type/scope_locator 的可靠来源，明确先预演排查再交付。当前三张表只有 program_nid/notice_key、document_id/program_nid、document_id/notice_key 两端 ID；文档类别用 document_type，定位信息留到解析阶段。问题进入 issues 的 RELATION_UNRESOLVED，排查结论保留 details；issues.status 表达问题处理状态。正式交付的三张 links 为本任务完整关联集合，撤销关系从表内移除；导入预演与本任务已接收关系比较增删差异，操作者确认后原子同步，失败不改变旧关系，其他任务不受影响。主实体和原件不因缺行删除。预导出保存数据库现有映射，明确区分结构检查与业务核验，不将原 auto/reviewed 标签当作正确性证据；旧全域模型中的关系审核字段不再作为交付清单要求。

用户要求提前导出项目、公告、关系并在 README 给数量及缺失，随后明确纳入 SBIR_TOPIC 和 JA。当前交付为 2026-09-30 14:57:21（Asia/Shanghai）的[六类记录快照](../../../../research/darpa/2026-09-30-six-type-export.md)：825 项目、4,908 条 PS/SOL/SN/SS/SBIR_TOPIC/JA 记录、2,275 对关系。723 项目有关联，102 无关联（68 完全没有源关系记录、34 仅关联其他类型）；2,273 公告／课题有项目，2,635 无项目。源映射 7,601 行中，5,307 行指向其他类型，19 行引用缺失记录并影响 18 项目；本次 2,275 行中 2,031 标 auto，未认证业务正确性。具体目录为 tmp/darpa-delivery-export-20260930-145721/，同名 ZIP 为当前下载文件；原数据和生成脚本均在 tmp、不进入 Git。此前[四类快照](../../../../research/darpa/2026-09-30-pre-export-snapshot.md)仅为历史记录，不能再当当前导出。

此前[公告类型范围复核](../../../../research/darpa/2026-09-30-notice-type-audit.md)确认原四类过滤不覆盖全部公告。当前用户已明确纳入 JA 111、SBIR_TOPIC 308；AWD 随合同结果后续补充，类型为空的 37 条待回来源核定，README 保留该项。sam_opportunity 还混有 AWARD/OT/分包和参考实体，不能全表视为公告。SBIR 308 条中，269 来源为 sbir.gov、39 为 darpa.mil，均保留数据库 sbir-topic-... 原值；5 组课题编号对应 10 条多来源记录，逐条登记 POSSIBLE_DUPLICATE_NOTICE，核定前保留全部记录和材料，不按编号直接合并。

用户要求 README 不用“本包”，明确当前导出的项目数、公告数与关联对数，并把问题分表说明。当前六组表为：项目无公告、公告无项目且按类型、引用缺失、字段／正文缺失、疑似重复课题、材料和关系待核查。字段缺失：42 项目缺 URL、45 公告缺编号（SN 33、JA 12）、13 项目 body 空、246 公告／课题 award_description 空；空值只检查 NULL/空字符串/普通空格，未单独识别仅换行或制表符，不证明其他正文完整。issues 共 8,002 行（102 项目无公告、2,635 公告无项目、10 疑似重复课题、329 来源字段缺失、4,908 附件未盘点、18 关系待排查）。材料及两张材料 links 尚未准备，附件缺公告未统计，不能写 0。问题分表在 README 展示、具体 ID 仍统一在 issues.csv，七张 CSV 的列结构不变。CSV 标准库处理逗号／引号／换行，正文独立存放。

本轮数据库只读补查：825 个项目均有两种名称，613 个不同；42 个缺 view_node。4,489 条非授予公告中 33 条缺编号，全部有来源 URL。限定项目资源字段／表名检索未找到完整统一的官网独立文件清单；source_evidence 中少量文件线索、15 条 body 文件扩展名提及不能当成已下载原件。详情已补入[材料盘点](../../../../research/darpa/2026-09-30-material-inventory.md)，这不等于证明第 4 类完全不存在。

[全域关系模型与字段来源字典](../../../../research/darpa/2026-09-28-relational-model-and-field-dictionary.md)是当前讨论入口。用户明确纠正：先整体梳理关系图、关系数据库表结构、字段连接/含义/获取来源、附件内容与提取难度，不要再转向MVP/先跑通；FAQ只是资料类型，不预设按单个问题拆分，embedding切分策略后续再议。该文档区分现有字段、数据库约束和建议新增项，覆盖项目、组织、公告、资料版本、预算、Award/Transaction/Subaward、成果与新闻，尚未实施。

[实体与检索建模审阅](../../../../research/darpa/2026-09-28-entity-and-retrieval-review.md)包含 12 类实体解释、两份原文的修订建议、资料／版本／chunk 的身份区分、metadata 与工具职责、官方来源及源码证据。报告中的模型是 Jarvis 的建议，尚未经用户批准为实现方案。

只读核对远端 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend@71f1416`。现有 `knowledges.id` 即检索使用的 document_id；ES 已在 knn.filter 中使用文档范围，但 PostgreSQL metadata 不会自动进入 ES。项目、公告、预算业务 ID 到知识库文档的检索通路尚需扩展。现有 SearchRequest 的 document_ids 上限为 100。

预算模型尤其需要复查：当前 ORM 的 `darpa_program_budget_mapping` 含 `program_nid`、`pe_number`、`source_doc` 及冗余 `program_acronym`，语义仍为 PE 级；条目唯一键是 `pe_number + project_number + program_acronym + source_doc`。需要确认具体条目后才能把金额或文本关联给研究项目。

独立审阅核实：现有父级补全、邻居扩展及结果合并只按文档等条件处理，需要继续传递业务范围；空 `document_ids` 当前会取消文档过滤，业务范围为空时应直接返回状态；来源不同版本需使用独立文档 UUID，按资料组关联；工具响应需显式保留业务 metadata 与引用字段。

官方资料核实的实例：Perrseus 项目页 2026-09-28 的 FAQs 链接指向 FAQ v10（文件日期 2026-09-17）；标为 Presentation 的链接实际指向 FAQ v5。版本与材料类型需核验文件内容，不能只信链接标签。

## 2026-09-28 数据实查

用户继续询问现有数据是否实际支撑、需要补充爬取哪些资料。通过上述后端既有配置连接数据库，执行受超时约束的只读查询；未修改数据库、应用或远端文件，未查询其他环境及 ES。结果和口径保存在[数据可用性核查](../../../../research/darpa/2026-09-28-data-readiness-audit.md)。

- 实测 801 个项目、85 个 ERI；ERI 中 67 个有关联非授予公告，37 个有 ERI 章节数据；合并通用 PDF 与 ERI 章节后 66 个关联到某份解析文本，但包含通用公告，不代表 FAQ／指标全部完整。
- 980 个通用 PDF 解析行；PS／SOL 2,272 条中 950 条关联 PDF。附件登记声明的文件项远多于解析记录，需先查已有 OSS，再补抓缺失文件。
- Perrseus nid=5161，PS/SN 关联存在，file_urls 只有 HTML 入口，通用 PDF 无记录；ERI 表实际有正文 28 节。缺口是统一资料入口、FAQ 等附件及版本链路，不能说没有正文。
- SAM、USAspending 映射分数均混用 0–1 与 0–100；Perrseus reviewed 类关联为 1.00，不能统一以 >=90 过滤。SPCE 专属 BAA 被通用解析分类成 office_wide_baa，分类也不能直接用于排除。
- 按 PE+版本+缩写连接预算，有 19 行多候选，ERI 占 13 行；CHIPS、CRAFT 同时在多个 budget Project 出现，需确认真实列支关系而非任选一行。
- 本次配置库有效知识库 0、有效文档 0，8 条文档均软删除；223 条未软删除 chunks 指向这些文档。不能据此判断其他部署环境；该连接库尚无可用知识库链路。

## 非 ERI 原料重建审查

用户进一步明确：不能只看 ERI 或受既有交付加工影响，要从原始来源判断能否重新加工、需要补采什么及现实上限。未授权实施重建。Jarvis 已完成全库与非 ERI 为主体的只读检查、少量 OSS 原件读取及官方来源核验，详见[原始数据重建审查](../../../../research/darpa/2026-09-28-raw-data-rebuild-audit.md)。用户对既有交付动机的怀疑未被当作事实。

- 非 ERI 716 项中，602 项有非授予公告、501 项可连接某份通用 PDF、311 项有预算映射、585 项有 USAspending 映射；这些均不是关系正确率或可回答覆盖率。Current 183 项中只有 113 项能关联通用 PDF。
- SHINE 有 PDF 但只是总纲，专题正文/FAQ 缺失；官网可取得介绍与 FAQ。Smart-RBC 已有专属正文但缺其他公开材料。IMR 的 PS-26-138 已于 2026-09-25 在官网发布，本次库内零记录。新公告、附件、版本均需补采。SHINE 官网与库内 SAM ID 不同，尚未核定版本关系。
- PS/SOL/SN/SS 的 4,485 条记录只有 513 条非空 raw_record；非 ERI 非授予公告映射 1,940 行中 1,816 行为 auto。OSS 抽样有真实可读 PDF/DOCX/ZIP/Markdown，但不能外推全库可用率。
- 预算 6,747 条完整复合键唯一，9,099 条叙述均可连接条目；项目归属、页码/原始文件溯源及早年解析缺口仍需处理。PB 年份标签尚未逐版认证官方原件。
- 非 ERI 本地 Award/Transaction 映射 1,831 行均可按 source_table/source_record_key 唯一回到源记录，原生身份值得复用；项目归属仍待认证。不可只按 0002 等短订单号关联。
- 全库 75,857 篇论文只有 3,365 篇有 >100 字符全文，62,348 篇有致谢；原始成果合同映射 raw_text/context 可用于重新抽取。现有成果视图继承上游项目—Award 关系，不能当独立证据；未证明短订单号已造成错挂。

## 后续恢复

- 2026-09-30 用户当前关注数据库是否已有 program_overview、notice、FAQ，以及附件与材料类型的关系；此前询问预算、办公室、Award 是否可后续增量，尚未要求实施。最新[材料盘点](../../../../research/darpa/2026-09-30-material-inventory.md)通过同一只读快照确认：825 个项目中 812 个有 body；4,489 条 PS/SOL/SN/SS 公告中 4,285 条有 award_description，样本内容为征集说明。1,951 条公告附件登记共 10,103 文件项，文件名检出 298 个 FAQ/Q&A 候选项、涉及 176 个公告；3 个原 PDF 起始字节抽查成功。这些数量不代表去重、分类、全文完整性或项目归属已认证。387 条 file_urls 只有 HTML 入口。附件是发布关系，FAQ 等是内容类型；官网独立资源仍需覆盖。旧解析不计入新成果。

- 用户先要求材料/ID清单和真实网站链路，随后明确纠正为整体关系模型和字段字典。以“当前产物”里的全域字典为准，旧解析不计入完成度，不继续讨论FAQ问题拆分，不主动缩成小样本试跑。Smart-RBC原始官网/PDF实例仍是已核实来源，SAM完整实时附件目录未核定。
- 项目与公告整体允许多对多，需区分专属征集、活动、适用总纲和阶段再次征集；修订版本单独表达。Smart-RBC FAQ 提到办公室替代征集和 RBC-Factory 独立项目，不能据提及自动挂关系。预算/Award/成果链路作为扩展路径，尚未确认 Smart-RBC 的这些具体关系。2026-09-28 DTIC 官网显示公开报告搜索暂时离线，是当日获取边界，不永久外推。
- 用户继续讨论时先读取报告，并以其最终审阅状态为准；当前未做代码、DDL、向量重建或端到端验收。
- 若进入具体开发，以最新原料审查为入口，先重建官方来源/附件清单、逐份文件与版本、带原文依据的项目关系；旧分类、分数、reviewed 标签和 LLM 摘要作为待核验加工结果。不要将表存在、解析状态成功或 index_status=ready 当作完整可回答性。
- 新核实：knowledges可登记原件为空、unprocessed的URL文档，故资料登记可复用而无需复制材料表；公开创建入口会自动入队，尚无只登记参数。新闻program_id与program目标target_id引用nid文本，误用内部id存在真实项目碰撞。两类USAspending Transaction在运行库均缺Award native父键；ORM的assistance_award_unique_key声明与部署库不同，不能当现有JOIN使用。
- 全域字典独立复审已通过（仅模型/字典，非实施验收）。修订了预算旧UNIQUE(program_nid,pe_number,source_doc)与多个条目冲突：建议用PE候选/已核定条目的两条部分唯一索引；补了独立dtic_technical_reports及既有项目映射；Grants无已核实公告主表时以文档metadata保留来源命名空间+公告ID，不混进SAM外键。四张建议资料关系表保留，未执行DDL。
- 建议优先复用现有关系库、知识库文档／chunk、ES 召回前过滤和命中回查；整本预算等混合文档需要章节／条目范围，只有 document_id 不够。
- 发现候选时允许跨资料检索；确定项目后按 ID 收窄。完整 FAQ／项目列表使用枚举和分页，技术问题使用定向检索和完整证据读取。正式采用前仍需用户确认需求与实现范围。
