# DARPA 原始资料交付说明

供数据准备人员与导入脚本开发者使用。交付内容为项目、公告／课题、待解析材料及关联关系。材料解析后沿用 document_id，并将直接关联的 program_nids、notice_ids 写入向量 metadata。完整导入校验器和后端导入尚未实现。

项目从 darpa_program 全量导出；公告筛选条件为 sam_opportunity.notice_type IN ('PS', 'SOL', 'SN', 'SS', 'SBIR_TOPIC', 'JA')。下文“公告”包含 SBIR/STTR 课题。项目与公告分别导出，关系表保留两侧记录均存在且符合筛选条件的关系。

README 开头列明快照时间、筛选条件、项目数、公告数、关联对数，并分别展示项目未关联公告、公告未关联项目的统计。两种未关联情况可以正常存在，在 warnings/ 保留提醒明细，不判为错误，也不阻止材料解析入库。公告未关联项目按 notice_type 展示类型分布；一个对象有多条关系时，对象数按 ID 去重。

## 1. 目录结构

```text
交付目录/
├── README.md
├── programs.csv
├── notices.csv
├── documents.csv
├── program_notice_links.csv
├── document_program_links.csv
├── document_notice_links.csv
├── warnings/
│   ├── program_without_notice.csv
│   └── notice_without_program.csv
├── issues/
│   ├── source_field_missing.csv
│   ├── relation_unresolved.csv
│   ├── possible_duplicate_notice.csv
│   ├── attachment_without_notice.csv
│   ├── program_overview_missing.csv
│   └── notice_body_missing.csv
├── programs/
│   └── <program_nid>/overview/<document_id>/<网页原文.txt或html>
├── notices/
│   └── <namespace>/<sam_unique_id>/
│       ├── body/<document_id>/<公告正文.md>
│       └── attachments/<document_id>/<原文件名>
└── unresolved/
    └── <document_id>/<尚未确定所属公告的附件>
```

每个 document_id 至多有一个原件目录，目录内恰好一个普通文件，不再嵌套。同一材料涉及多个项目或公告，只保存一份原件，全部已确认关系写入 CSV。公告目录的 <namespace>/<sam_unique_id> 对应 notice_key=<namespace>:<sam_unique_id>；SBIR_TOPIC 的 namespace 为 sbir_topic，其余五类为 sam。

父级 ID 作为路径段时，仅保留英文字母、数字、下划线、连字符，其余字符按 UTF-8 百分号编码。CSV 保留原值。目录中的父级与关系表必须一致。

## 2. ID 与通用规则

CSV 使用 UTF-8（允许 BOM）、英文逗号分隔。单元格内的逗号、双引号和换行按标准 CSV 转义，脚本使用 Python 标准库 csv 等标准库读取。表头名称、顺序和列数必须一致。ID 按文本读取，空单元格表示未知。

数据库或原始来源有值就填写；确实缺失时留空并登记。身份 ID、关系端点及 document_type 等结构字段必须有值，不猜编号和归属。

| ID | 具体来源与生成方式 | 校验要求 |
| --- | --- | --- |
| program_nid | darpa_program.nid 的十进制文本 | 正整数，无符号、小数、前导零或空白；不能替换成 darpa_program.id |
| notice_key | SBIR_TOPIC 为 sbir_topic: 加 sam_opportunity.sam_unique_id 原值；其余五类为 sam: 加原值 | 前缀与公告类型一致，冒号后的数据库 ID 非空、无首尾空白；不用公告编号代替 |
| document_id | Python 标准库 uuid：str(uuid.uuid4()) | 主清单唯一，目录与所有关系引用一致 |

首次登记实际材料时生成 document_id；同一原件补交或更正关系时复用。已接收原件内容变化时生成新 ID。SBIR_TOPIC 的数据库 ID 如 sbir-topic-10674，导出为 sbir_topic:sbir-topic-10674；它不等同于 SAM ID，也不保证等同于官网原生 ID。回查数据库时只去掉第一个冒号前的命名空间，完整保留后面的值。

## 3. 三类材料的准备方式

document_type 必须是以下三个值之一，大小写敏感，由准备入口确定。

| document_type | 内容与来源 | 存放位置 |
| --- | --- | --- |
| program_page | darpa_program.body，或重新取得的项目官网介绍正文 | programs/<nid>/overview/ |
| notice_page | sam_opportunity.award_description，或重新取得的公告／课题正文 | notices/<namespace>/<数据库ID>/body/ |
| notice_attachment | 已有文件目录中的公告／课题附件，或本次补采的附件 | notices/<namespace>/<数据库ID>/attachments/ |

项目正文保存为 UTF-8 txt/html。公告正文保存为 UTF-8 Markdown（.md）；源为 HTML 时转换为 Markdown，保留正文、标题层级、列表、表格和链接，相对链接按来源页面补全。不得用摘要或旧解析报告代替原文，也不得仅修改 HTML 扩展名。

附件以实际文件为原料。准备脚本读取现有文件目录或配套记录中的公告标识，与 notices.csv 核对后生成 document_notice_links.csv。使用公告编号时，必须唯一对应一条记录；多候选时继续核对来源，不能任选一条。当前未约定旧目录的具体命名模式，实施准备脚本前需据实际目录确定读取规则。无法对应公告的附件分配 document_id、登记 documents.csv，放 unresolved，并登记 attachment_without_notice.csv。

数据库中的 sam_opportunity.attachments_json.files[] 可作为已有文件名、链接或公告归属的补充线索，不能替代实际文件目录，也不能据此宣称文件已经入库或附件已全部收齐。

公告附件中的 FAQ、介绍 PDF/PPT、征集书、修订文件和模板均为 notice_attachment。每份 FAQ 按完整文件交付。项目官网独立文件留待后续扩展。办公室、预算和合同也在后续范围。

官方 ZIP 自身和展开成员分别登记 document_id；父 ZIP 存档，成员按格式解析。成员的 source_url 可使用父 ZIP 下载链接。展开时禁止越界路径和符号链接。

## 4. 六张业务 CSV

### programs.csv

表头：program_nid,title,full_name,source_url

| 字段 | 数据库情况与具体来源 | 含义与校验 |
| --- | --- | --- |
| program_nid | 已有：darpa_program.nid | 项目 ID，本表唯一 |
| title | 已有：darpa_program.title | 显示标题，原样导出 |
| full_name | 已有：darpa_program.full_name | 完整名称，独立原样导出 |
| source_url | 已有：darpa_program.view_node | 项目官网入口；相对地址与官方域名组合，缺失需补查 |

### notices.csv

表头：notice_key,notice_number,title,notice_type,source_url

| 字段 | 数据库情况与具体来源 | 含义与校验 |
| --- | --- | --- |
| notice_key | 已有记录 ID 加前缀：sam_opportunity.sam_unique_id，规则见第 2 节 | 公告／课题记录 ID，本表唯一 |
| notice_number | 已有：sam_opportunity.funding_opportunity_id | 公告业务编号；SBIR_TOPIC 行为课题编号，直接读取，非本次解析所得；允许重复，不作主键 |
| title | 已有：sam_opportunity.title | 公告／课题标题，原样导出 |
| notice_type | 已有：sam_opportunity.notice_type | 本次六类筛选的依据，与 document_type 无关 |
| source_url | 已有：sam_opportunity.solicitation_url | 来源页面地址，缺失补查 |

### documents.csv

表头：document_id,title,document_type,source_url

| 字段 | 数据库情况与具体来源 | 含义与校验 |
| --- | --- | --- |
| document_id | 准备时生成，见第 2 节 | 材料 ID；导入后沿用为 knowledges.id |
| title | 项目正文取 darpa_program.title；公告正文取 sam_opportunity.title；附件取实际文件名或原文标题 | 有名称就填写，缺失登记 |
| document_type | 准备时按第 3 节入口生成，无可靠统一数据库分类字段 | program_page / notice_page / notice_attachment 三值枚举；空值或其他值预演报错 |
| source_url | 文件下载记录中的实际来源链接；可核对 sam_opportunity.attachments_json.files[].url，ZIP 成员用父 ZIP 链接 | 网页正文留空并回查项目／公告主表；文件链接有就填写，未知留空并登记 |

首次只登记已取得的实际材料；后续增量清单可引用目标系统已经接收的原件。没有正文材料时在对应的正文缺失 CSV 登记项目或公告 ID，不生成虚构的材料记录。文件 URL 优先原始来源，已有稳定 OSS 链接也可保留；不以项目首页代替下载链接，不保存临时签名或鉴权参数。

### 三张关系 CSV

| 文件与表头 | 每个字段的来源 | 关系含义 |
| --- | --- | --- |
| program_notice_links.csv：program_nid,notice_key | program_nid 取 darpa_program_sam_mapping.program_nid；sam_id 对应 sam_opportunity.sam_unique_id 后按该行 notice_type 加前缀生成 notice_key；补采时引用两张主清单 ID | 项目与公告／课题相关 |
| document_program_links.csv：document_id,program_nid | document_id 引用 documents.csv；program_nid 引用 programs.csv；材料归属在准备时核定 | 材料与项目相关 |
| document_notice_links.csv：document_id,notice_key | document_id 引用 documents.csv；正文按所属数据库记录生成 notice_key；附件按现有文件目录或配套记录中的公告标识核对 notices.csv 后取得 notice_key | 材料是该公告的正文或附件 |

每张表的两个 ID 都不能为空，必须存在于相应主清单，组合唯一。项目和公告可以各自独立存在；项目无公告或公告无项目不阻止其材料接收。项目正文必须有项目关系，公告正文必须有公告关系；附件归属待查时按第 3 节保留在 unresolved。

正式关系由准备预演核定。现有 darpa_program_sam_mapping 可提前导出为准备快照，README 明确尚未逐条验证业务归属。材料涉及哪些项目要逐份确认，不能把公告的全部关联项目复制给每份附件。

## 5. issues/ 按问题类型组织

目录内每张 CSV 使用相同表头：entity_type,entity_id,status,details,owner。文件名表示问题类型。

| 字段 | 从哪里取得 | 填写规则 |
| --- | --- | --- |
| entity_type | 准备检查生成 | program / notice / document，符合下表适用对象 |
| entity_id | 引用 programs.csv.program_nid、notices.csv.notice_key 或 documents.csv.document_id | 必须存在于对应主清单 |
| status | 准备检查或排查人员填写 | open=待处理；resolved=已修正或疑点已排除；accepted=已核实并接受现状，需写原因 |
| details | 准备脚本或排查人员填写 | 具体字段、相关 ID、原文件位置、原因与处理结果；非空 |
| owner | 团队分派时填写 | 未分派留空 |

每张问题表的 (entity_type,entity_id) 唯一。同一对象同类问题合并为一行，在 details 列出全部情况。问题表无记录时保留表头；无记录只说明没有登记该问题，是否已检查由 README 的准备进度说明。

| 文件 | 对象 | 登记条件 |
| --- | --- | --- |
| source_field_missing.csv | program / notice / document | 应保留的来源字段为空，details 写明字段；包括 darpa_program.body、sam_opportunity.award_description 等数据库正文空值。网页材料的 documents.source_url 可空，owner 未分派不算缺失 |
| relation_unresolved.csv | program / notice / document | 已有关系引用不存在的记录，或有具体归属疑点；details 写源关系 ID 和相关记录 ID，问题挂在仍存在的对象上。确认或排除关系后填写结论 |
| possible_duplicate_notice.csv | notice | 同一 SBIR/STTR 课题编号有多条来源记录，核对是否同一课题及内容重复；details 列出相关 notice_key。编号相同不直接合并 |
| attachment_without_notice.csv | document | 实际附件无法唯一对应公告；details 保留原文件位置、目录标识及候选公告，原件放 unresolved，暂不发布向量 |
| program_overview_missing.csv | program | 准备该项目正文后仍未取得可用介绍材料；先核查来源，不能因材料准备尚未开始就批量判缺 |
| notice_body_missing.csv | notice | 准备该公告正文后仍未取得可用正文材料；保留公告及已取得的附件 |

数据库正文为空与最终没有正文材料分开记录：前者是源字段情况，后者是完成材料准备后的结果。后续从官网取得正文时，可解决材料缺失；数据库字段仍空的事实在 source_field_missing.csv 保留并说明替代来源或接受原因。

### warnings/ 关联提醒

warnings 是按主清单和关系表生成的报告，每次导出重新计算；关系表是关联事实来源。提醒不设处理状态，不参与关系同步或材料接收判定。实际发现关系错误或有疑点，再到 issues/relation_unresolved.csv 登记。

| 文件 | 表头及来源 | 含义 |
| --- | --- | --- |
| warnings/program_without_notice.csv | program_nid,title,details；ID 和标题引用 programs.csv，details 由源关系检查生成 | 未关联本次六类记录的项目；说明无任何源关系、仅关联其他类型，或源关系全部引用缺失记录 |
| warnings/notice_without_program.csv | notice_key,title,notice_type,details；前三项引用 notices.csv，details 由关系检查生成 | 未关联项目的公告／课题；正常独立记录与漏采尚需结合原文区分 |

各表 ID 唯一，必须存在于对应主清单，空表保留表头。warnings 与 issues 可指向同一对象，例如无有效关联同时又存在失效关系，分别表达覆盖提醒与已发现的具体问题。

## 6. 预演与接收校验

准备脚本先只读预演，核对主清单、文件、所属公告及关系，再生成交付目录。字段和正文缺失、归属疑点按第 5 节登记，实际存在的其他内容继续保留。

以下结构错误在写入目标系统前报错，输出文件名、行号、字段和值；不是用问题表代替修复：

| 检查 | 规则 |
| --- | --- |
| 目录与表头 | 六张业务 CSV、issues/ 下六张问题 CSV、warnings/ 下两张提醒 CSV 及约定目录；列名、顺序、列数正确，未知列或未知问题文件报错 |
| 路径 | 禁止绝对路径、越界路径、符号链接、重复 ZIP 条目；编码 ID 只作一个路径段，不将解码值直接拼成文件路径 |
| ID 与引用 | 格式符合第 2 节，主键唯一，所有关系及问题对象存在；三个关系表各自两端组合唯一 |
| 类型与状态 | document_type 必须为三种材料类型之一；问题对象类型、状态及文件适用对象匹配 |
| 来源网址 | 非空 URL 为有主机名的绝对 http/https 地址，无未编码空白；缺失和链接暂时不可访问不等于格式错误 |
| 正文关系 | program_page 有项目关系；notice_page 有公告关系。document_notice_links 只连接 notice_page 或 notice_attachment。遗漏这些从源记录直接取得的 ID，预演报错 |
| 附件归属 | 已归属附件的公告必须存在于 notices.csv，目录与 document_notice_links 一致；未归属附件位于 unresolved 且登记 attachment_without_notice.csv |
| 材料与文件 | 每个 document_id 至多一个原件目录、目录内恰好一个普通文件；文件已登记。本次无原件时，须有目标系统已接收同一原件的依据；两处均无原件、零字节文件或文件无法读取，预演报错 |
| 公告正文格式 | notice_page 的文件为 UTF-8 .md；转换完整性由准备人员对照原文核对，不能只改扩展名 |
| 已接收原件 | 同 ID 不同原件内容、不同归属冲突报错；相同原件复用，不自动覆盖 |
| 问题记录 | 每文件的对象组合唯一，details 非空；resolved/accepted 写明处理结果或接受原因，不用“待排查”代替 |

网页正文和附件的类型及其直接所属关系在准备阶段确定。缺少项目关联的公告，正文和附件仍可正常解析；缺少公告关联的项目，项目介绍仍可正常解析。

上述校验不能证明原始网站的材料已经全部采集，也不能证明现有数据库关系的业务含义正确。README 分别记录正文准备、实际文件扫描和源站补采进度；尚未执行的检查写“未检查”，不按零问题解释。

## 7. 增量与向量关联

每次正式交付提供本任务累计清单，原件可以只提供新增或补齐部分。三张 links 表表示本任务当前完整的关联集合。导入预演与已接收关系比较增删差异，由操作者确认后原子同步；取消或失败保留旧关系，不影响其他任务。即使关系表只有表头，也需要确认撤销差异。项目、公告、材料主记录和原件不因清单缺行而删除。

问题记录继续保留排查状态；缺少某张问题表中的历史行不自动代表问题已解决。重复交付不重复创建；旧清单倒序提交的差异同样需确认。

向量沿用 document_id；program_nids 取 document_program_links，notice_ids 取 document_notice_links 并保存完整 notice_key。同一文档的 chunk 继承文档级 ID，用于缩小材料范围，不证明每段都涉及所有关联项目。两组 ID 可以只有一组有值，查询工具应支持直接按公告查材料，也支持按项目查材料。

关系更正后更新受影响文档的向量 metadata；文本不变时无需重新计算 embedding。撤销关系时移除对应过滤 ID，并重新检查发布条件；同步失败时暂停该文档检索，成功后再恢复。

附件尚未确定所属公告时暂不发布向量。文件解析失败、格式不支持等由解析器按 document_id 报告并允许重试。页码、章节等原文定位信息由解析器为 chunk 生成。接收成功与解析、索引完成分别报告。
