# DARPA 原始资料交付说明

供数据准备人员与导入脚本开发者共同使用。交付目标是保存待解析原件、项目与公告身份、已核定关联和资料缺口。解析后沿用 document_id，并将确认的 program_nids、notice_ids 写入向量 metadata。

本文是交付与校验约定，校验器和后端导入尚未实现。本次导出包含项目，以及 PS（预征集）、SOL（正式征集）、SN（特别公告）、SS（潜在供应方征询）、SBIR_TOPIC（SBIR/STTR 研究课题）、JA（采购理由与批准公告）六类记录和相关材料。下文“公告”包含课题记录，统一使用 notices.csv 和公告目录。资料从原始来源重新整理，FAQ 按完整材料交付。办公室、预算和合同以后扩展。

项目从 darpa_program 全量导出；公告筛选条件为 sam_opportunity.notice_type IN ('PS', 'SOL', 'SN', 'SS', 'SBIR_TOPIC', 'JA')。项目与公告分别导出，关联表只保留双方均在导出清单中的记录。

交付时在 README 开头列明筛选条件，再填写本次导出的项目数、公告数、关联对数，以及有／没有公告关联的项目数、有／没有项目关联的公告数。关联统计以本次导出的三张表为准：项目看 programs.csv，公告看 notices.csv，关联看 program_notice_links.csv。一对关联是一行“项目 ID + 公告 ID”；同一项目可以关联多条公告，同一公告也可以关联多个项目。统计项目数或公告数时，同一 ID 只计一次。

问题分表说明：项目没有关联公告、公告没有关联项目（按 notice_type 展示导出总数／有关联数／无关联数）、关系引用不存在的记录、字段或正文缺失、疑似重复课题、材料和关系待核查。各表写明数量、含义与排查动作，具体 ID 在 issues.csv 登记。

## 1. 包结构

```text
交付包/
├── README.md
├── programs.csv
├── notices.csv
├── documents.csv
├── program_notice_links.csv
├── document_program_links.csv
├── document_notice_links.csv
├── issues.csv
├── programs/
│   └── <program_nid>/
│       ├── overview/<document_id>/<网页原文.txt或html>
│       └── files/<document_id>/<原文件名>
├── notices/
│   └── <namespace>/<sam_unique_id>/
│       ├── body/<document_id>/<公告正文.md>
│       └── attachments/<document_id>/<原文件名>
└── unresolved/
    └── <document_id>/<尚未核定归属或类型的原文件>
```

- 每个 document_id 在包内最多一个原件目录，目录内恰好一个普通文件，不再嵌套。没有取得原件时只登记 CSV，不创建空 document_id 目录。
- 同一材料涉及多个项目或公告，只保存一份原件；放在一个已确认发布父级下，完整关系写在 CSV。目录不自动生成业务关系。
- 公告目录 <namespace>/<sam_unique_id> 对应 notice_key=<namespace>:<sam_unique_id>。SBIR_TOPIC 使用 namespace=sbir_topic，其余五类使用 sam。父级 ID 作为路径段时，仅保留英文字母、数字、下划线、连字符；其余字符按 UTF-8 百分号编码，CSV 仍填原始 ID。
- 未核定发布父级或类型的原件放 unresolved；后续核定可以移动目录，沿用 document_id。

## 2. 通用填写规则与 ID

CSV 保存 ID、标题、链接、关联关系和问题清单；文章正文与附件保存在第 1 节约定的独立文件中。

CSV 使用 UTF-8（允许 BOM）、英文逗号分隔。包含逗号、双引号或换行的单元格按标准 CSV 转义，例如标题 `Sensors, Systems` 写为 `"Sensors, Systems"`。脚本使用 Python 标准库 csv 等标准读写库，不按逗号或物理行直接切分。表头名称、顺序与空白模板一致；每条记录的字段数一致。所有 ID 按文本读取，避免电子表格转成浮点数或科学计数法。空单元格表示未知，不填 null、N/A、未知等占位文字。

**数据库或原始来源有值就必须提供；确实缺失留空并登记问题。** 不根据缺失字段删掉整个项目／公告，也不猜编号和链接。身份 ID、关系端点和问题状态等结构信息不能缺失。各字段的例外见下表。

| ID | 类型与生成方式 | 校验要求 |
| --- | --- | --- |
| program_nid | darpa_program.nid 的十进制文本 | 正整数，无符号、小数、前导零或空白；不能替换成 darpa_program.id |
| notice_key | SBIR_TOPIC 为 `sbir_topic:` 加 sam_opportunity.sam_unique_id 原值；其余五类为 `sam:` 加原值 | 前缀与 notice_type 一致，冒号后原样保留非空数据库 ID，无首尾空白；不用公告编号代替 |
| document_id | 用 Python 标准库 `uuid` 的 `str(uuid.uuid4())` 生成 | 主清单唯一，目录与所有引用一致 |

首次登记材料时生成 document_id；相同材料补交或更正关系时复用，已接收原件内容变化时生成新 ID。

SBIR_TOPIC 的 sam_unique_id 是数据库记录 ID，例如 sbir-topic-10674，导出为 sbir_topic:sbir-topic-10674；它不是 SAM 公告 ID，也不保证等同于官网原生 ID。回查数据库时只去掉第一个冒号前的命名空间，完整保留后面的值。SBIR 官网与 DARPA 官网的课题均按此规则处理，来源页面见 source_url。

## 3. 四类材料从哪里取得

`document_type` 是枚举字段，非空值限定为下表四种，大小写敏感。类型待核定时留空并登记 TYPE_UNCONFIRMED，暂不发布向量；其他非空值校验不通过。

| document_type | 待解析内容来源 | 存放位置 |
| --- | --- | --- |
| program_page | darpa_program.body 原样导出为 UTF-8 txt/html，或重新取得的项目官网介绍原文 | programs/<nid>/overview/ |
| notice_page | 本次导出公告／课题的 sam_opportunity.award_description，或重新取得的来源正文；统一整理为 UTF-8 Markdown（.md） | notices/<namespace>/<数据库ID>/body/ |
| notice_attachment | sam_opportunity.attachments_json.files[] 登记指向的原文件，或补采的公告／课题附件 | notices/<namespace>/<数据库ID>/attachments/ |
| program_file | 项目官网直接提供、公告附件清单未收录的独立文件 | programs/<nid>/files/ |

`sam_opportunity.file_urls.html_url` 是页面入口，不能证明附件已齐全。body/award_description 是现有正文入口，准备时需核对来源；发现正文缺失或来源不一致时，在预演报告与对应问题的 details 中记录。不要把 summary、旧 cleaned_markdown 或生成报告当成官网原文。

公告正文统一交付 UTF-8 .md。源内容为 HTML 时，在准备阶段转换成 Markdown，完整保留正文、标题层级、列表、表格信息和链接；相对链接按实际来源页面转换为完整地址。纯文本直接保存为 UTF-8 .md。

FAQ、征集书、修订文件、介绍 PDF/PPT、模板等按发布入口归类。公告附件里的项目介绍 PDF 仍为 notice_attachment；官网独立 FAQ 为 program_file。同一原件两处发布时优先归 notice_attachment，保留核定后的两侧关系。

官网独立文件的库内清单完整性尚未核实，需要核对官网和已有存储。材料类型暂不能核定时 document_type 留空并登记 TYPE_UNCONFIRMED。

官方 ZIP 自身和展开成员分别登记 document_id，分类沿用发布入口，成员的 source_url 使用父 ZIP 下载链接。父 ZIP 只存档，成员按文件格式解析，展开时同样禁止越界路径和符号链接。

## 4. 七张 CSV 的每个字段

“数据库已有”表示已有原料字段可读取，不表示每条记录都有值；“本次生成／核定”表示准备时产生，当前没有已核实可直接复用的统一交付字段。“清单引用”从本次交付的对应 CSV 取值。下表的 `files[]` 表示 JSON 字段内的数组元素。

### programs.csv

表头：`program_nid,title,full_name,source_url`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| program_nid | 数据库已有 | `darpa_program.nid`，项目身份 | 按第 2 节格式填写，本表唯一 |
| title | 数据库已有 | `darpa_program.title`，项目显示标题 | 有值原样导出，缺失登记 SOURCE_FIELD_MISSING |
| full_name | 数据库已有 | `darpa_program.full_name`，项目完整名称 | 独立原样导出，缺失登记 |
| source_url | 数据库已有 | `darpa_program.view_node`，项目官网入口；相对地址与官方域名组合 | 要求补齐；未取得前留空并登记 |

### notices.csv

表头：`notice_key,notice_number,title,notice_type,source_url`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| notice_key | 数据库已有记录 ID，准备时加前缀 | `sam_opportunity.sam_unique_id`；SBIR_TOPIC 加 `sbir_topic:`，其余五类加 `sam:` | 按第 2 节格式填写，本表唯一 |
| notice_number | 数据库已有 | `sam_opportunity.funding_opportunity_id`，公告业务编号 | 有就填，缺失登记；允许重复，不作关联主键 |
| title | 数据库已有 | `sam_opportunity.title`，公告标题 | 有就原样填写，缺失登记 |
| notice_type | 数据库已有 | `sam_opportunity.notice_type`，公告／课题类型 | 本次导出筛选 PS/SOL/SN/SS/SBIR_TOPIC/JA；准备时类型缺失登记，其他类型先核定收集范围 |
| source_url | 数据库已有 | `sam_opportunity.solicitation_url`，公告页面地址 | 有就填写，缺失补查并登记 |

项目和公告分别完整导出，不使用两者的 INNER JOIN 结果代替主清单。缺失字段按本次快照统计，并登记在 issues.csv。

### documents.csv

表头：`document_id,title,document_type,source_url`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| document_id | 本次生成 | 见第 2 节生成方式；导入后沿用为 `knowledges.id` | 本表唯一 |
| title | 部分数据库已有，部分从原文件取得 | 项目网页取 `darpa_program.title`；公告正文取 `sam_opportunity.title`；公告附件可取 `sam_opportunity.attachments_json.files[].relative_path` 的文件名部分；官网独立文件取下载文件名或原文标题 | 没有正式标题时用原文件名；连名称也未知则留空并登记 SOURCE_FIELD_MISSING |
| document_type | 本次核定 | 根据第 3 节材料发布入口填写；无可直接复用的可靠统一分类字段 | 枚举：program_page / notice_page / notice_attachment / program_file；空值登记 TYPE_UNCONFIRMED，其他非空值拒收 |
| source_url | 公告附件数据库已有入口；官网独立文件需核对或补采 | 公告附件取 `sam_opportunity.attachments_json.files[].url`；官网独立文件取实际下载链接，目前未核实到统一库内字段；ZIP 成员取父 ZIP 下载链接 | 网页正文留空、回查主表；文件链接有就填，缺失登记 |

文件链接优先原始来源，只有稳定 OSS 镜像链接时可保留该链接。不能以项目首页代替文件下载链接；不保存临时签名或鉴权参数。有具体源目录项与原件时，缺直接链接不阻止解析。

### program_notice_links.csv

表头：`program_nid,notice_key`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| program_nid | 数据库已有关系线索 | `darpa_program_sam_mapping.program_nid`；补采关系引用 `darpa_program.nid` | 必须存在于 programs.csv，旧关系需重新核定 |
| notice_key | 数据库已有关系线索 | 用 `darpa_program_sam_mapping.sam_id` 对应 `sam_opportunity.sam_unique_id`，按该记录 notice_type 采用第 2 节前缀；补采关系直接引用 notices.csv.notice_key | 必须存在于 notices.csv |

唯一组合：`(program_nid,notice_key)`，一行表示项目关联该公告。

### document_program_links.csv

表头：`document_id,program_nid`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| document_id | 清单引用 | `documents.csv.document_id`，本次分配的材料 ID | 必须存在于材料主清单 |
| program_nid | 数据库已有 ID，关系本次核定 | `darpa_program.nid`，通过 `programs.csv.program_nid` 引用；材料归属按原文核定 | 必须存在于 programs.csv，不能只按公告的全部关联项目复制 |

唯一组合：`(document_id,program_nid)`，一行表示这份材料与该项目有关。关联粒度为整份文档；一份材料涉及多个项目时写多行。

### document_notice_links.csv

表头：`document_id,notice_key`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| document_id | 清单引用 | `documents.csv.document_id`，本次分配的材料 ID | 必须存在于材料主清单 |
| notice_key | 数据库已有父级 ID，材料关系本次建立 | 正文取 `sam_opportunity.award_description` 所在行的 `sam_opportunity.sam_unique_id`；附件取 `sam_opportunity.attachments_json` 所在行的同一 ID，按第 2 节类型规则加前缀 | 必须存在于 notices.csv；补采关系按实际发布来源核定 |

唯一组合：`(document_id,notice_key)`，表示材料是该公告的正文或附件，具体类别由 documents.document_type 确定。

正式交付的三张 links 表记录预演排查后采用的关联；尚未判定的关系登记到 issues.csv，details 写明涉及的 ID、疑点和排查结果。按数据库现有映射提前导出时，README 应注明这是准备快照，并区分数量／引用校验与业务归属核验。仅在文字里提及另一个项目或公告，不自动建立关联。

### issues.csv

表头：`issue_code,entity_type,entity_id,status,details,owner`

| 字段 | 数据库情况 | 具体来源与含义 | 填写和校验 |
| --- | --- | --- | --- |
| issue_code | 本次生成 | 准备／导入检查按第 5 节条件产生 | 使用第 5 节枚举，不能空 |
| entity_type | 本次生成 | 根据受影响对象确定类型 | program/notice/document，与问题代码适用对象一致 |
| entity_id | 清单引用 | `programs.csv.program_nid`、`notices.csv.notice_key` 或 `documents.csv.document_id` | 必须存在于对应主清单 |
| status | 本次生成／核定 | 初始生成 open，后续依据排查结果更新 | open=待处理；resolved=条件已消失；accepted=已查明但缺失仍存在 |
| details | 本次填写 | 排查人员记录原因、检查来源和处理结果 | 非空，待查可填“待排查”；accepted 须有原因与依据，resolved 须写处理／核对结果 |
| owner | 本次填写 | 团队实际分派的负责人 | 已分派就填，未分派留空，不登记字段缺失 |

唯一组合：`(issue_code,entity_type,entity_id)`。同类问题的多个缺失字段合并在 details，不为每个字段重复创建同一组合。

## 5. 缺失登记

| issue_code | entity_type | 触发条件与处理 |
| --- | --- | --- |
| PROGRAM_WITHOUT_NOTICE | program | 无有效项目—公告关联；保留项目及其直接材料 |
| NOTICE_WITHOUT_PROGRAM | notice | 无有效项目关联；保留公告与附件 |
| POSSIBLE_DUPLICATE_NOTICE | notice | 同一 SBIR/STTR 课题编号存在多条来源记录，待核对是否同一课题及材料是否重复；details 列出全部相关 notice_key。核定后记录结论并 resolved；仅编号相同不直接合并 |
| ATTACHMENT_WITHOUT_NOTICE | document | notice_attachment 在 document_notice_links 中没有公告关系 |
| ATTACHMENT_INVENTORY_UNCHECKED | notice | 每条公告初始 open；附件目录核对完成后 resolved，details 写入口、范围与数量；无法完成保留 open/accepted |
| DOCUMENT_WITHOUT_PARENT | document | program_page/program_file 在 document_program_links 中无项目关系；notice_page/notice_attachment 在 document_notice_links 中无公告关系。附件同时登记专项问题 |
| RELATION_UNRESOLVED | program/notice/document | 关联有疑点、多候选尚未判定；details 记录相关 ID 和待排查原因，确认后补充 links 并 resolved。已排除该关联时也 resolved，保留排除结论；缺关联等其他问题按实际条件继续保留 |
| FILE_MISSING | document | 本次交付和目标系统都没有该 document_id 的原件 |
| SOURCE_FIELD_MISSING | program/notice/document | 应保留的来源属性或数据库正文为空，details 列出字段，包括 darpa_program.body 或 sam_opportunity.award_description；documents.source_url 的网页正文豁免、owner 未分派不算缺失 |
| TYPE_UNCONFIRMED | document | document_type 为空；先登记此项，分类后再按类型检查发布父级 |
| PROGRAM_OVERVIEW_MISSING | program | 没有有效关联且原件可用的 program_page |
| NOTICE_BODY_MISSING | notice | 没有通过 document_notice_links 关联且原件可用的 notice_page |

已登记附件都有公告关系，不证明附件清单完整。准备人员需要逐项核对源目录，包括确认空目录；源目录每一项都应有材料记录或明确对应既有材料。尚未取得文件也要登记材料和 FILE_MISSING。

没有盘点问题行时，导入器补 open，不能当作已盘点；核对完成不代表覆盖所有网站与历史版本。发现新增附件或核对范围变化时重新 open。没有 FAQ 本身不产生缺失，已发现具体 FAQ 却没有原件才登记 FILE_MISSING。

## 6. 校验如何执行

准备脚本先预演：分别读取项目和公告主清单，核对正文／附件的源记录，检查缺关联、悬空 ID、重复关系和多候选归属，输出异常报告并登记 issues.csv。正文与附件的公告归属直接从所属数据库记录取得；涉及多个项目的公告逐份确认材料关联哪些项目。预演只读源数据，不创建知识库、上传原件或写入向量库。正式交付时 links 保存采用的关系，未解决问题继续留在 issues。

### 6.1 格式、身份与引用错误：拒收整包

在保存本次清单和原件之前完成以下检查；失败输出 CSV 文件名、数据行号（表头为第 1 行）、字段、问题值与原因，文件问题输出包内路径。

| 检查 | 规则 |
| --- | --- |
| 包结构 | 七张 CSV 齐全；仅允许 README.md、七 CSV 和约定原件目录。README 不要求内容完全一致，也不参与业务判断 |
| 安全路径 | 禁止绝对路径、越界路径、符号链接、重复 ZIP 条目；编码的 ID 只作为一个路径段，不将解码结果直接拼接文件路径 |
| CSV | UTF-8 可解析，表头及顺序正确、无重复／未知列，每行列数一致 |
| ID | 第 2 节格式校验；主清单 ID 不重复，关系端点和问题对象存在于对应清单。空 ID 不能用缺失登记代替 |
| 枚举 | 按各表限定值校验，大小写敏感；仅明确允许的字段可以空 |
| URL | 非空时必须是有主机名的绝对 http/https URL，无首尾或未编码空白；源相对路径在准备阶段转换。格式错误拒收，来源本来无 URL 则登记缺失 |
| 唯一组合 | 三张关系表和 issues 按各自组合键查重；即使内容完全相同的重复行也要求先整理 |
| 关系条件 | document_notice_links 中材料的非空类型应为 notice_page 或 notice_attachment；类型待核定时保留登记、暂不发布向量。同一原件同时出现在官网和公告时统一登记为 notice_attachment |
| 问题记录 | entity_type 与 issue_code 相容，entity_id 存在，details 非空；accepted/resolved 不接受“待排查”代替结论 |
| 原件目录 | 原件有材料登记；每个 document_id 最多一个目录且目录内一个文件；所在类别和父级与已确认发布关系一致，未知分类／发布归属放 unresolved |
| 公告正文格式 | document_type=notice_page 的本次文件必须为 .md 且可按 UTF-8 解码，否则拒收；即使放 unresolved 也适用。不得交付 HTML 页面或仅改扩展名的 HTML，转换完整性由准备人员对照来源核对；扩展名与编码通过不等于内容已完整转换 |
| 已接收 ID | 同 ID 只复用本任务目标知识库中有接收依据的材料；同 ID 不同原件内容、其他归属冲突拒收，不自动覆盖 |

目录中的 program_page/program_file 需对应项目关系，notice_page/notice_attachment 需对应公告关系。缺这些关系时可以登记材料，但原件应放 unresolved，不能假装已有确定目录归属。

URL 校验不以实时网站可访问为入包前提；链接失效、鉴权、原件无法取得由准备人员记录到相应缺失问题，不因为网站临时故障拒收已有原件。有效 URL 的语法也不证明它就是正确来源。

### 6.2 资料缺失：接收清单并登记

项目缺公告、公告缺项目、已知材料缺原件、源属性缺失、发布父级未知、类型未核定，都保留对象并按第 5 节登记。导入器补充漏登问题，并重新核对可计算条件；resolved 与实际缺失冲突时改回 open，在报告保留原声明和触发原因。accepted 继续计入缺失，出现推翻原结论的新证据时回到 open。

原件状态由系统推导：本次提供可用原件则接收；本次没有提供但目标系统已保存则复用；两处都没有则 FILE_MISSING。零字节文件不登记为已接收原件，不占用该 document_id 的不可替换原件身份，也不参与同 ID 原件内容冲突判断；清单照常接收。若目标系统也没有可用原件，登记 FILE_MISSING 并说明“文件为空”，以后沿用 document_id 补交；若目标系统已有可用原件，则忽略本次提供的空文件、在报告说明并复用已有原件。空文件不送入解析。只缺 URL／公告编号不阻断来源身份与发布关系明确的原件解析。

“数据库有就填”由准备脚本在导出时对照源记录保证；离线导入器只能发现空值和格式错误，无法证明准备人员没有漏填源值。关系是否正确、公告附件是否收齐由准备阶段对照来源核对。

### 6.3 解析与索引：逐份报告结果

无可用原件、类型未核定或缺本类有效发布父级的材料不发布向量。父 ZIP 只存档；其他原件解析失败、格式不支持、扫描件无法提取文字等，记录 document_id 与失败原因，允许逐份重试，不宣称已经完成。

页码、章节等原文定位由解析器为 chunk 生成，并随检索结果返回。

向量记录沿用 document_id；program_nids 从 document_program_links 生成，notice_ids 从 document_notice_links 生成，保存完整 notice_key。同文档的 chunk 继承文档级关联 ID。这些 ID 用于缩小材料检索范围；多项目文件内的某段文字具体在讲哪个项目，仍需结合命中原文判断。官网材料没有直接公告关系时 notice_ids 可以为空，查询工具另经 program_notice_links 导航公告，不把每个项目的所有公告自动赋给全部材料。

## 7. 增量交付和接收结果

每次正式交付提供本任务的累计清单，原件可以只提供新增或补齐部分。三张 links 表表达本任务当前完整的关联集合：撤销的关系从表中移除，关联更正时用正确行替换。

导入预演将三张表与本任务已接收关系对比，列出新增和待撤销关系；操作者确认差异后，按本次清单同步本任务管理的关系并记录接收日志。未确认或应用失败时保留原关系；不处理其他任务的关系。即使某张 links 表只有表头，也需要明确确认其全部撤销差异。项目、公告、材料主记录和原件不因缺行而删除；未在本次交付的历史实体继续保留并参与缺失检查。重复交付不重复创建，旧清单倒序提交的差异同样需要确认。

接收报告区分“格式错误而未接收”“清单／原件已接收”“存在资料缺失”；另报解析与索引状态。三项核心缺失必须列具体 ID：项目缺公告、公告缺项目、公告附件缺公告。接收成功不等于所有材料已解析或可检索。

只更正关系时更新向量 metadata，不重算未变文本的 embedding；撤销关系后移除对应过滤 ID，同步失败则暂停该文档检索。指定业务范围没有材料时返回空结果，不自动取消范围过滤。
