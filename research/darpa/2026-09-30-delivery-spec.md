# DARPA 资料交付结构与 CSV 字段约定

2026-09-30。供数据准备人员与导入脚本开发者使用。本文单独提供，压缩包只包含七张 CSV 和原文件目录。本次交付格式尚未在后端实现。

独立复审通过，范围为交付字段、来源说明与处理规则；七张 CSV 共 39 列，空白模板已校验可读取和解压。

准备范围为现有项目介绍、非授予公告及相关原文件。FAQ 按材料交付，不要求整理为问题列表；旧解析结果不计入此次解析成果。办公室、预算、Award 以后扩充数据范围和清单。

## 1. 交付内容和固定目录

| ZIP 根目录内容 | 用途 |
| --- | --- |
| `programs.csv` | 项目清单，包含没有公告、没有正文的项目 |
| `notices.csv` | 公告清单，包含没有项目的公告，以及附件目录核对状态 |
| `documents.csv` | 每份材料的身份、类型、来源与原件状态 |
| `program_notice_links.csv` | 项目—公告关系 |
| `document_program_links.csv` | 材料—项目关系 |
| `document_notice_links.csv` | 材料—公告关系，区分正文、附件与引用 |
| `issues.csv` | 缺失、原因和后续排查记录 |
| `files/<document_id>/<原文件名>` | 每个 document_id 目录恰好一个原文件 |

七张 CSV 都要有，空表保留表头。不以目录或文件名称猜项目和公告关系；脚本读取关系清单。相同文件关联多个项目／公告时，只保存一次原件、登记多行关系。

CSV 使用 UTF-8，可有 BOM，逗号分隔，按标准 CSV 处理引号、逗号与单元格换行。所有 ID 按文本读取；空单元格表示未知，不写 null/N/A。表头与模板一致，未知字段或枚举报错。CSV 之外只接受 files 目录内的原文件；ZIP 不允许绝对路径、`..`、符号链接和重复条目名。

## 2. 数据来源和填写责任

本节“已有”依据 2026-09-30 对既有配置数据库的只读盘点，不表示所有记录均有值。

- **已有**：从已核实的数据库字段读取，保持原始含义。
- **生成**：由准备脚本根据固定规则生成，准备人员无需手编。
- **核定**：已有原料或关系线索，但要根据来源确认；不能复制旧分类、匹配分数或 reviewed 标签就认定正确。
- **选填**：来源明确给出时保留，未知留空，不为填满表格猜测。

当前关系库没有按这七张 CSV 分别组织的现成交付数据。项目与公告主键可复用；材料身份、可靠分类与资料关系需要在本次整理中建立。

## 3. programs.csv：3 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `program_nid` | 必填，项目唯一身份，所有项目关系都引用它 | 已有：darpa_program.nid，不能用内部 id 替代 |
| `title` | 必填，便于准备人员识别、排查对象 | 已有：darpa_program.title/full_name |
| `source_url` | 选填，用于回查项目官网、补采资源 | 已有入口：darpa_program.view_node；相对路径与官网域名组合 |

主清单保留没有正文或没有公告的项目。正文从 darpa_program.body 原样导出为 UTF-8 txt；正文含 HTML 时可原样保存为 html，不让准备人员做摘要和翻译。每份导出内容登记 documents.csv，并建立材料—项目关系。

## 4. notices.csv：7 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `notice_key` | 必填，来源公告唯一身份 | 生成：当前 SAM 为 `sam:<sam_unique_id>`；将来 Grants 为 `grants_gov:<原来源ID>` |
| `notice_number` | 选填，人类核对的公告编号，不作唯一键 | 已有：sam_opportunity.funding_opportunity_id |
| `title` | 必填，公告原始标题 | 已有：sam_opportunity.title |
| `notice_type` | 选填，来源类型代码，如 PS/SOL/SN/SS | 已有：sam_opportunity.notice_type |
| `source_url` | 选填，回查公告与附件目录；缺失登记问题 | 已有：sam_opportunity.solicitation_url |
| `attachment_inventory_status` | 必填：checked/unchecked/unavailable，区别已核对、未核对、来源无法访问 | 核定：本次逐项检查的结果，现有库没有该可靠结论 |
| `attachment_inventory_ref` | checked 时必填，记录核对的是哪个目录、哪些来源；其余可空 | 核定：官方目录 URL 或 `db:sam_opportunity:<sam_unique_id>:attachments_json`，可以附说明 |

notice_key 的第一个冒号之前为来源命名空间，后面完整保留来源 ID。因此不再重复维护 source_system、source_notice_id 两列。数据库中的 SAM 主键仍使用不带前缀的 sam_unique_id，Grants ID 不进入该字段。

同一公告编号可能有多条公告记录，必须保留不同 notice_key。公告说明从非授予记录的 award_description 原样导出为 txt/html，登记一条 document_type=notice 的材料，并关联该公告。

checked 指范围内已知源目录逐项核对完毕，包含确认目录为空；它不代表所有网站和历史版本已经齐全。目录中的每项都应对应材料记录，即使文件未下载，也登记 missing。重复来源项可对应同一 document_id，依据保存在关系 evidence。

## 5. documents.csv：7 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `document_id` | 必填，一份材料的一个来源版本一个 UUID；整理、知识库、向量统一使用 | 生成：准备脚本自动分配。现有业务原料没有可直接复用的统一知识库 UUID |
| `title` | 必填，材料标题；没有正式标题时可用原文件名 | 项目／公告标题、附件目录文件名；附件标题未必独立存储 |
| `document_type` | 必填，决定资料类别及查询筛选；不能确定填 unknown | 核定：旧分类不可靠，需要依据原件与来源 |
| `origin_type` | 必填，说明已核定的发布类别，支持识别附件缺公告 | 核定：来源入口与采集记录 |
| `file_status` | 必填，included/reuse/missing，区分本次原件、已接收原件和缺失原件 | 生成／核定：本次打包与已接收登记，不能照搬旧解析状态 |
| `source_ref` | 应保留；确实未知允许空，并登记 SOURCE_UNKNOWN | 部分已有：官网 URL、公告 URL、附件登记；字段导出时脚本生成数据库定位 |
| `version_label` | 选填，仅保存来源明确标注的版本文字，关联查询不依赖它 | 没有已核实的统一可靠字段；从文件名／正文的明确 v2、Amendment 1 等取值，未知留空 |

**版本的含义：** 某份 FAQ 的 v1/v2、某征集文件的 Amendment 1。数据库的更新时间、上传时间、ERI 的交付批次 version_label 都不能直接当作官方文件版本。相同来源版本重交沿用 document_id；文件内容出现新版本生成新 document_id，不覆盖旧原件。当前清单不要求准备人员建立版本组和替代关系，也不承诺自动判断哪份是当前适用版本；有版本冲突时返回原版本标签和来源，后续可补版本关系。

**来源的含义：** 回答“这份内容从哪里取得”，与包内文件存放位置分别处理。source_ref 只保存一个主要可回查入口，额外依据写在关系 evidence 或 issues.details：

| 来源 | source_ref 格式 |
| --- | --- |
| 稳定官网页面／文件链接 | 原样保存 `https://...`，不包含临时签名或鉴权参数 |
| 项目介绍字段导出 | `db:darpa_program:4425:body`，4425 为 nid |
| 公告说明字段导出 | `db:sam_opportunity:<sam_unique_id>:award_description` |
| 已登记公告附件 | `db:sam_opportunity:<sam_unique_id>:attachments_json#<原relative_path>`；优先保留真实来源链接，有相同文件名时在 evidence 补来源资源身份等区别信息 |
| 官方 ZIP 的展开成员 | `archive:<父document_id>:<成员完整路径>` |

这些 db 引用是交付侧约定，由脚本根据现有主键和字段拼出；数据库没有一列叫 source_ref。它们用于回查证据，不作为可执行 SQL。

**文件路径的含义：** 如 `files/550e8400-e29b-41d4-a716-446655440000/faq.pdf`，这是准备人员打包时创建的目录。它不等于现有数据库的 file_path、OSS URL 或源文件路径。按固定目录每个 document_id 恰好一个文件，脚本即可定位，因此 CSV 不再填写 file_path。原文件名任意，但同目录不能放第二份文件或子目录。

included 必须有对应目录和唯一文件；missing/reuse 在本包都不放原文件。reuse 只在目标系统已经接收同 document_id 的原件时有效，不依赖“以前发送过但未确认收到”的包。

document_type 允许 program_overview、notice、solicitation、faq、amendment、presentation、instructions、template、other、unknown。origin_type 允许 program_page、notice_page、notice_attachment、program_resource、unknown；一旦确认具有公告附件身份就标 notice_attachment，其他发布关系继续保留在关系表。FAQ 可以由官网直接发布，不必虚构公告。

原始 ZIP 附件自身登记一份材料及公告关系；每个展开后的实际文件另分配 document_id、登记 archive 来源并关联公告。父 ZIP 只存档，不生成文本向量；子文件按真实类型解析。所有原件保留，旧 cleaned_markdown 等解析输出不作本次原料。

## 6. 三张关系 CSV

### 6.1 共同字段及其必要性

| 字段 | 必要性与填写规则 | 数据库情况 |
| --- | --- | --- |
| `relation_type` | 必填，区分专属征集、通用总纲、附件、仅提及等，防止无区别传播项目 ID | 核定；既有映射没有统一可靠语义 |
| `status` | 必填：confirmed/candidate/rejected；只有 confirmed 的有效关系进入过滤 ID | 核定；旧 match_type、分数和 reviewed 标记不能直接代替 |
| `evidence` | confirmed/rejected 必填；candidate 可空。一个文本字段记录来源定位和支持／排除关系的依据 | 现有 notes、附件登记、原文可作为线索，需要复核；没有统一可信证据列 |

evidence 示例为“项目官网 URL 的 Opportunities 栏明确链接该公告”或“db:sam_opportunity:…:attachments_json 中 relative_path=Attachments/FAQ.pdf”。来源与说明合并到一个单元格，脚本不需要解析其内部格式，也不重复维护 evidence_ref/evidence_text 两列。

### 6.2 program_notice_links.csv：5 个字段

`program_nid,notice_key,relation_type,status,evidence`

- program_nid 与 notice_key 必填、必须存在于对应主清单。来源是既有 darpa_program_sam_mapping.program_nid/sam_id 及本次核定；sam_id 加 sam: 前缀形成 notice_key。
- relation_type：dedicated、event、umbrella、mentions。唯一组合为 `(program_nid,notice_key,relation_type)`。
- 项目／公告有效关联只统计 confirmed 的 dedicated/event/umbrella；候选和仅提及均不消除关联缺失。

### 6.3 document_program_links.csv：6 个字段

`document_id,program_nid,relation_type,scope_locator,status,evidence`

- document_id、program_nid 必填，分别引用材料与项目主清单；这条资料关系需要本次整理建立。
- relation_type：about、applies_to、mentions。有效关系为 confirmed 的 about/applies_to。
- scope_locator 记录该项目适用范围；它通常不是数据库现成信息。confirmed 必填，整份适用填 all；PDF 文件页码填 pdf:8-12，PPT 填 slides:3-7（均从 1 开始、包含首尾）；章节或局部说明填 text:标题路径和范围。candidate/rejected 允许空表示范围未知。
- 唯一组合为 `(document_id,program_nid,relation_type,scope_locator)`；同一材料对应多个项目写多行。范围从未知变为已知时，旧空范围组合标 rejected，再新增明确组合。
- 公告有项目关系，不代表所有附件的全部内容都属于该项目。可以生成候选，但需核定材料范围；解析器不能定位局部范围时，不把该项目 ID 写到全文向量。

### 6.4 document_notice_links.csv：5 个字段

`document_id,notice_key,relation_type,status,evidence`

- document_id 与 notice_key 必填并引用主清单；来自附件登记所属的公告，或正文导出的源记录。整理时建立材料 ID 与来源公告 ID 的连接。
- relation_type：body、attachment、reference；有效关系为 confirmed 的 body/attachment。
- 唯一组合为 `(document_id,notice_key,relation_type)`。同一文件对应多个公告时写多行。
- 原件已知属于公告附件但公告不明时，先登记 documents.csv 和问题；不在此表填不存在的 notice_key。

## 7. issues.csv：6 个字段

| 字段 | 必要性与填写规则 | 来源 |
| --- | --- | --- |
| `issue_code` | 必填，供脚本分类处理，值见下表 | 根据检查结果生成 |
| `entity_type` | 必填：program/notice/document | 根据受影响对象生成 |
| `entity_id` | 必填：相应 program_nid/notice_key/document_id，必须存在于主清单 | 现有清单 |
| `status` | 必填：open 待排查；resolved 条件已消失；accepted 已查明但缺失仍然存在 | 初始生成 open，后续核定 |
| `details` | 必填；待排查时写“待排查”，之后记录原因、已检查来源和处理结果 | 排查填写；不能从旧解析状态推断 |
| `owner` | 选填，后续负责人；不影响解析或关联判定 | 团队分工，库中没有对应值 |

不在 CSV 重复维护更新时间；开发者可在接收／更正日志记录系统时间。问题唯一键为 `(issue_code,entity_type,entity_id)`，同一问题更新原行。accepted 继续计入缺失数量；resolved 须经检查确认条件已经消失。未解决项再次触发时保持 open，出现新证据推翻 accepted 原因时重新排查。

| issue_code | 检查条件与处理 |
| --- | --- |
| PROGRAM_WITHOUT_NOTICE | 必查①：项目没有有效公告关系；保留项目和直接材料 |
| NOTICE_WITHOUT_PROGRAM | 必查②：公告没有有效项目关系；保留公告和附件，不强行配项目 |
| ATTACHMENT_WITHOUT_NOTICE | 必查③：origin_type=notice_attachment，缺少 confirmed attachment 关系；保留原件待核定，不发布为已确认附件 |
| ATTACHMENT_INVENTORY_UNCHECKED | 公告附件目录为 unchecked/unavailable；不能据已有文件宣布附件完整 |
| DOCUMENT_WITHOUT_PARENT | 材料没有有效项目或公告关系；保留待核定，不发布向量 |
| FILE_MISSING | file_status=missing；保留材料登记和已知关系，排查文件未取得原因 |
| SOURCE_UNKNOWN | 材料 source_ref 为空，或公告 source_url 为空；未知来源材料不发布向量 |
| TYPE_UNCONFIRMED | document_type=unknown；待核定材料类型 |
| PROGRAM_OVERVIEW_MISSING | 项目没有有效关联且原件可用的 program_overview |
| NOTICE_BODY_MISSING | 公告没有有效 body 关系且原件可用的 notice 材料 |

没有 FAQ 不自动登记缺失；已发现具体 FAQ 却未取得原件时登记 FILE_MISSING。正常业务缺失保留对象、记录问题；引用不存在的 ID、重复唯一组合、原文件未登记等属于格式错误，不以问题行掩盖。

## 8. 数据准备、增量与导入规则

准备人员先分别导出约定环境内的全部项目、PS/SOL/SN/SS 公告；不得用项目—公告 INNER JOIN 的结果代替两个主清单。用同一来源快照独立核对数量，并逐项核对源附件登记。约定外的对象需纳入双方明确的准备范围后交付；具体环境与筛选条件由任务沟通确定，不增加包内管理文件。

每次提供七张累计清单，保留已登记的对象、关系和问题；原文件可只交新增内容。补交材料或更正关系沿用同一 document_id，文件状态使用 included/reuse/missing；不同来源版本使用不同 document_id。以唯一业务组合定位关系：同组合更新状态与证据，组合变化则旧行 rejected、新增正确行。未出现于本次清单不代表删除，正式交付也不应省略以前的清单行。

导入器处理规则：

1. 读取固定表头并校验 ID、枚举、唯一组合、跨表引用。逐个检查 files/<document_id>/ 下恰好一个普通文件；全部文件目录必须与 included 行完全对应。未登记文件、included 缺原件、reuse 无已接收原件均整包拒收并输出位置和原因。
2. 检查现有 document_id 的归属。首次创建使用包内 UUID；同一目标知识库内有本任务接收登记时复用，其他知识库／无交付依据的冲突不能覆盖。同 ID 原件不替换；重新提交已接收原件时须确认内容一致，否则拒绝并要求为不同来源版本分配新 ID。
3. 重新计算上述缺失，遗漏问题自动新增 open、details=待排查、owner 留空。核对已有 resolved 与缺失条件是否一致，accepted 的 details 必须包含原因与依据。来源目录逐项核对仍由准备人员负责，脚本只检查声明和包内引用。
4. 新记录正常登记；相同记录重复提交不重复创建。与已接收清单存在值冲突时，先输出差异，由导入操作者明确采用本次更正后更新并记录日志。取消或失败的更正不改变旧关系；不能因文件名像“新版”就自动覆盖。没有包内批次顺序，脚本不承诺自动识别旧清单倒序提交。
5. 所有格式检查和必要更正确认完成后，保存清单与原件，报告接收结果。接收与解析、索引成功分别报告；无原件、来源未知、类型未知或缺有效父级关系的材料继续留在待排查状态。
6. 沿用 document_id 创建知识库记录，FAQ 走普通文件解析。解析输出 source_locator；仅把已确认且适用该内容范围的 program_nids、公告来源 ID 写入向量 metadata。仅提及、引用和候选关系不进入过滤数组。
7. 文本未变而关系更正时更新向量过滤 metadata，无需重算 embedding。关系撤销后移除对应过滤 ID；同步失败时暂停该文档检索，不能继续使用旧归属。空范围查询返回无材料，不取消范围过滤。

尚未关联公告的项目介绍仍可解析；尚未关联项目的公告及其已确认附件仍可按公告检索。原始 ZIP 容器只存档。局部范围无法定位时保留失败原因，不将局部项目关系扩展到全文。解析失败可以逐文件重试。

接收报告由导入器生成，包含各类记录数量、三项必查缺失的具体 ID、其他缺失、格式错误及文件位置，以及 included/reuse/missing 数量。处理报告另列 document_id、解析状态、索引状态和失败原因。

办公室／合同等后续增加相应实体与关系清单，继续沿用现有 document_id/program_nid。扩展格式需要同时更新双方约定和导入脚本，旧脚本遇到未知列或文件明确报错；本次不为未来对象创建空表。

## 9. 本次字段取舍

| 字段或字段组 | 决定与原因 |
| --- | --- |
| 包批次、包版本、负责人、上一包等管理字段 | 从交付文件删除；接收记录由导入工具自己维护，不转移到另一个 CSV |
| notice.source_system / source_notice_id | 删除重复值，由 notice_key 的命名空间与来源 ID 还原 |
| document_family_id / supersedes_document_id | 从本次清单删除；关联项目／公告不依赖版本链。每份来源版本仍独立保存，将来有明确依据再补版本关系 |
| document.source_resource_id | 删除独立列；已知来源资源 ID 可以保留在 source_ref 的引用依据或关系 evidence 中 |
| document.file_path | 删除，由 document_id 对应目录中唯一原文件定位 |
| document.source_url / source_record_ref | 合并为 source_ref，允许 URL、数据库字段、压缩文件成员三种可回查入口 |
| document.published_at / acquired_at、notice.published_at | 从本次清单删除；不是材料关联和文件读取必需字段。来源日期仍保存在原文件／原业务库，导入时间由脚本记录，不据此推断官方时间 |
| version_label | 保留选填，来源明确标注时保留原样；不要求人工建立版本链 |
| evidence_ref / evidence_text | 合并为 evidence，保留来源及说明，减少重复维护 |
| issues.reason / checked_sources / resolution | 合并为 details，继续保留排查原因、来源依据和结果 |
| issues.updated_at | 删除；系统接收／更正日志记录时间 |

## 10. 后端接入边界与核实依据

已核实资料见 [2026-09-30 材料盘点](2026-09-30-material-inventory.md)与[全域实体字典](2026-09-28-relational-model-and-field-dictionary.md)。前者确认项目 body、公告 award_description、附件 attachments_json.files[] 及 file_urls 的实际保存情况；后者区分数据库现有字段与建议新增字段。

目标后端为 fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend，核实基线 71f14169566366534d683a172ab5dbf35370fca8。knowledges.id 作为 document_id，原件复用 resources/resource_bindings。现有 management/repository.py 的 create_document 自动生成 ID，需扩展为导入时接收包内 UUID，普通创建仍自动生成。repository 检查知识库存在，授权由导入入口完成；当前 HTTP 入口的授权在 knowledge/router.py。

document_type 是 metadata 的材料标签，不替代 knowledges.type 的原用途，不触发逐问答导入。现有项目—SAM 公告映射可作候选；资料—项目／公告关系采用前述模型中的建议结构，尚未实施。完整压缩包校验、幂等创建、问题报告与业务 ID 的索引更新仍需开发，本文没有实施后端、解析或索引。
