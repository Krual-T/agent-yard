# DARPA 原始资料交付说明

供数据准备人员与导入脚本开发者使用。交付内容为项目、公告／课题、待解析材料及关联关系。材料解析后沿用 document_id，并将直接关联的 program_nids、notice_ids 写入向量 metadata。完整导入校验器和后端导入尚未实现。

项目从 darpa_program 全量导出；公告筛选条件为 sam_opportunity.notice_type IN ('PS', 'SOL', 'SN', 'SS', 'SBIR_TOPIC', 'JA')。下文“公告”包含 SBIR/STTR 课题。项目与公告分别导出，关系表保留两侧记录均存在且符合筛选条件的关系。

warnings/ 保存项目未关联公告、公告未关联项目的明细。这两种情况可以正常存在，不要求为了消除提醒而补造关系。

## 数据准备与交付 checklist

准备人员完成并复查后勾选。无法解决的情况须留下具体对象、原因和处理结论，由验收人确认后再勾选。

- [ ] **关联记录不存在的问题已处理。** 逐条排查 issues/关联记录不存在.csv 中的源关系和缺失 ID，补齐记录或修正引用；无法解决的，在 details 写明核查来源、原因及影响。
- [ ] **项目介绍已准备。** 每个 program 已有可用介绍；未取得的登记 issues/项目介绍缺失.csv，并说明查找过的来源和未取得原因。
- [ ] **公告正文已准备。** 每条 notice 已有 Markdown 正文；未取得的登记 issues/公告正文缺失.csv，并说明原因。正文保留标题、列表、表格和链接。
- [ ] **已逐条确认公告有无附件。** 对照公告来源页面的附件列表核查；公告没有附件可以正常交付，来源无法打开或本地目录为空不能当作“没有附件”。无法确认的，按公告 ID 在预演报告中说明。
- [ ] **有附件的公告，附件已下载齐。** 将来源附件列表与实际文件逐份对照；无法下载的，在预演报告中列出公告 ID、附件名称、来源链接和原因，由验收人确认接受缺失。已有文件逐份核对，排除的文件也写明原因。
- [ ] **附件已按公告重新整理。** 每份附件已登记 documents.csv，按公告目录存放，并在 document_notice_links.csv 中关联所属 notice_key；同一文件属于多个公告时保留全部关系。无法确定归属的先排查。
- [ ] **待补字段和未分类记录已处理。** 项目官网地址、公告编号能补齐的写回原行；没有编号或无法取得值的，在预演报告中说明。类型为空的数据库记录已确认分类，属于六类范围的补入公告清单及关系。
- [ ] **三张关联 CSV 已核对。** 所有 ID 都能在主表找到，关系不重复；项目介绍能找到所属项目，公告正文和附件能找到所属公告，目录中的 ID 与关系一致。项目—公告关系采用数据库现有记录。
- [ ] **文件与材料清单一一对上。** 每条材料记录能找到原件或已接收的同一原件；每份范围内文件都有登记或明确排除原因。文件非空、可打开，正文不是错误页或摘要，代表性格式已做解析试读。
- [ ] **所有异常已有处理结论。** issues 中没有 open；每条 resolved / accepted 均已填写 owner 和 details。resolved 的修正结果已复查，accepted 的缺失及影响已获验收人确认。预演报告中的未取得材料、无法确认附件及其他例外也都有结论。

以上全部完成后交付材料。解析、embedding 和按 ID 查询的验收由开发侧在入库后执行。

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
│   ├── 项目未关联公告.csv
│   └── 公告未关联项目.csv
├── issues/
│   ├── 关联记录不存在.csv
│   ├── 项目介绍缺失.csv
│   └── 公告正文缺失.csv
├── programs/
│   └── <program_nid>/overview/<document_id>/<网页原文.txt或html>
└── notices/
    └── <namespace>/<sam_unique_id>/
        ├── body/<document_id>/<公告正文.md>
        └── attachments/<document_id>/<原文件名>
```

每个 document_id 至多有一个原件目录，目录内恰好一个普通文件，不再嵌套。同一材料涉及多个项目或公告，只保存一份原件，全部已确认关系写入 CSV。公告目录的 <namespace>/<sam_unique_id> 对应 notice_key=<namespace>:<sam_unique_id>；SBIR_TOPIC 的 namespace 为 sbir_topic，其余五类为 sam。

父级 ID 作为路径段时，仅保留英文字母、数字、下划线、连字符，其余字符按 UTF-8 百分号编码。CSV 保留原值。目录中的父级与关系表必须一致。

## 2. ID 与通用规则

CSV 使用 UTF-8（允许 BOM）、英文逗号分隔。单元格内的逗号、双引号和换行按标准 CSV 转义，脚本使用 Python 标准库 csv 等标准库读取。表头名称、顺序和列数必须一致。ID 按文本读取，空单元格表示未知。

数据库或原始来源有值就填写；确实缺失时留空。README 按字段统计缺失数量，具体待补项由预演按文件名、行号、对象 ID 和字段名列出，补齐后更新主表原行。programs.csv 和 notices.csv 各保存完整清单，关联表始终引用这些主表中的 ID。身份 ID、关系端点及 document_type 等结构字段必须有值，不猜编号和归属。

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

附件以实际文件为原料。准备脚本读取现有文件目录或配套记录中的公告标识，与 notices.csv 核对后生成 document_notice_links.csv。使用公告编号时，多候选需继续核对来源；确认同一原件属于多个公告时登记全部关系。当前未约定旧目录的具体命名模式，实施准备脚本前需据实际目录确定读取规则。附件无法确定公告时，预演报告原文件路径、候选 ID 和失败原因，原件保留在准备目录；归属核定后再进入正式材料清单。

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
| title | 项目正文取 darpa_program.title；公告正文取 sam_opportunity.title；附件取实际文件名或原文标题 | 有名称就填写，缺失由预演列出 |
| document_type | 准备时按第 3 节入口生成，无可靠统一数据库分类字段 | program_page / notice_page / notice_attachment 三值枚举；空值或其他值预演报错 |
| source_url | 文件下载记录中的实际来源链接；可核对 sam_opportunity.attachments_json.files[].url，ZIP 成员用父 ZIP 链接 | 网页正文留空并回查项目／公告主表；文件链接有就填写，未知留空 |

首次只登记已取得的实际材料；后续增量清单可引用目标系统已经接收的原件。没有正文材料时在对应的正文缺失 CSV 登记项目或公告 ID，不生成虚构的材料记录。文件 URL 优先原始来源，已有稳定 OSS 链接也可保留；不以项目首页代替下载链接，不保存临时签名或鉴权参数。

### 三张关系 CSV

| 文件与表头 | 每个字段的来源 | 关系含义 |
| --- | --- | --- |
| program_notice_links.csv：program_nid,notice_key | program_nid 取 darpa_program_sam_mapping.program_nid；sam_id 对应 sam_opportunity.sam_unique_id 后按该行 notice_type 加前缀生成 notice_key；补采时引用两张主清单 ID | 项目与公告／课题相关 |
| document_program_links.csv：document_id,program_nid | document_id 引用 documents.csv；program_nid 引用 programs.csv；材料归属在准备时核定 | 材料与项目相关 |
| document_notice_links.csv：document_id,notice_key | document_id 引用 documents.csv；正文按所属数据库记录生成 notice_key；附件按现有文件目录或配套记录中的公告标识核对 notices.csv 后取得 notice_key | 材料是该公告的正文或附件 |

每张表的两个 ID 都不能为空，必须存在于相应主清单，组合唯一。项目和公告可以各自独立存在；项目无公告或公告无项目不阻止其材料接收。项目正文必须有项目关系，公告正文及附件必须有公告关系。

项目—公告关系直接采用 darpa_program_sam_mapping 中两端存在且符合导出范围的关系。预演检查主键、两端引用、重复组合和导出筛选。材料涉及哪些项目在准备材料时确定，不能把公告的全部关联项目复制给每份附件。

## 5. issues/ 按问题类型组织

目录内每张 CSV 使用相同表头：entity_type,entity_id,status,details,owner。文件名表示问题类型。

| 字段 | 从哪里取得 | 填写规则 |
| --- | --- | --- |
| entity_type | 准备检查生成 | program / notice / document，符合下表适用对象 |
| entity_id | 引用 programs.csv.program_nid、notices.csv.notice_key 或 documents.csv.document_id | 必须存在于对应主清单 |
| status | 准备检查或排查人员填写 | open=待排查或待确认；resolved=已经修正且复查通过；accepted=仍有缺失，验收人已确认接受，需写明影响与原因 |
| details | 准备脚本或排查人员填写 | 相关 ID、核查了什么来源、发现原因、处理动作及结果；accepted 还需验收人和确认日期。URL、文件路径或源记录 ID 可直接写在此列 |
| owner | 团队分派时填写 | 排查责任人；准备中未分派可空，最终验收时须填写 |

每张问题表的 (entity_type,entity_id) 唯一。同一对象同类问题合并为一行，在 details 列出全部情况。问题表无记录时保留表头；无记录只说明没有登记该问题，是否已检查由 README 的准备进度说明。

| 文件 | 对象 | 登记条件 |
| --- | --- | --- |
| 关联记录不存在.csv | program / notice | 源关系引用的项目或公告记录不存在；details 保留源关系 ID、缺失端 ID，问题挂在仍存在的对象上。补齐真实记录或核实为错误引用后修正交付关系；不能通过伪造主记录消除问题 |
| 项目介绍缺失.csv | program | 准备该项目正文后仍未取得可用介绍材料；先核查来源，不能因材料准备尚未开始就批量判缺 |
| 公告正文缺失.csv | notice | 准备该公告正文后仍未取得可用正文材料；保留公告及已取得的附件 |

正文缺失以最终材料为准；数据库正文为空时，可从官网补采。resolved 必须能在最终清单和文件中验证修正结果；只把悬空关系从导出表删掉、尚未调查原因时，问题仍为 open。accepted 保留真实缺失及其检索影响，不能豁免正式 CSV 的悬空引用或附件缺所属公告。

### warnings/ 数据准备提醒

warnings 是按主清单和关系表生成的报告，每次导出重新计算；关系表是关联事实来源。提醒不设处理状态，不参与关系同步或材料接收判定。实际发现错误关系时，在准备阶段核实并修正；源关系引用缺失记录时登记对应 issue。

| 文件 | 表头及来源 | 含义 |
| --- | --- | --- |
| warnings/项目未关联公告.csv | program_nid,title,details；ID 和标题引用 programs.csv，details 由源关系检查生成 | 未关联本次六类记录的项目；说明无任何源关系、仅关联其他类型，或源关系全部引用缺失记录 |
| warnings/公告未关联项目.csv | notice_key,title,notice_type,details；前三项引用 notices.csv，details 由关系检查生成 | 未关联项目的公告／课题；正常独立记录与漏采尚需结合原文区分 |

各表 ID 唯一，必须存在于对应主清单，空表保留表头。warnings 与 issues 可指向同一对象，例如无有效关联同时又存在失效关系，分别表达覆盖提醒与已发现的具体问题。

## 6. 预演与接收校验

准备脚本先只读预演，核对主清单、文件、所属公告及关系，再生成交付目录。源字段缺失在 README 汇总；源关系缺失和最终正文缺失按第 5 节登记。准备快照可保留 open 问题；正式交付按前文 checklist 逐项核对。

以下结构错误在写入目标系统前报错，输出文件名、行号、字段和值；不是用问题表代替修复：

| 检查 | 规则 |
| --- | --- |
| 目录与表头 | 六张业务 CSV、issues/ 下三张问题 CSV、warnings/ 下两张提醒 CSV 及约定目录；列名、顺序、列数正确，未知列或未知问题文件报错 |
| 路径 | 禁止绝对路径、越界路径、符号链接、重复 ZIP 条目；编码 ID 只作一个路径段，不将解码值直接拼成文件路径 |
| ID 与引用 | 格式符合第 2 节，主键唯一，所有关系及问题对象存在；三个关系表各自两端组合唯一 |
| 类型与状态 | document_type 必须为三种材料类型之一；问题对象类型、状态及文件适用对象匹配 |
| 来源网址 | 非空 URL 为有主机名的绝对 http/https 地址，无未编码空白；缺失和链接暂时不可访问不等于格式错误 |
| 正文关系 | program_page 有项目关系；notice_page 有公告关系。document_notice_links 只连接 notice_page 或 notice_attachment。遗漏这些从源记录直接取得的 ID，预演报错 |
| 附件归属 | 每份 notice_attachment 至少关联一条 notices.csv 中的公告，目录父级公告在该材料的 document_notice_links 中；无法归属的附件必须先排查 |
| 材料与文件 | 每个 document_id 至多一个原件目录、目录内恰好一个普通文件；文件已登记。本次无原件时，须有目标系统已接收同一原件的依据；两处均无原件、零字节文件或文件无法读取，预演报错 |
| 公告正文格式 | notice_page 的文件为 UTF-8 .md；转换完整性由准备人员对照原文核对，不能只改扩展名 |
| 已接收原件 | 同 ID 不同原件内容、不同归属冲突报错；相同原件复用，不自动覆盖 |
| 问题记录 | 每文件的对象组合唯一，details 非空；resolved/accepted 写明处理结果或接受原因，不用“待排查”代替 |

网页正文和附件的类型及其直接所属关系在准备阶段确定。缺少项目关联的公告，正文和附件仍可正常解析；缺少公告关联的项目，项目介绍仍可正常解析。

### checklist 的核对规则

交付前按前文 checklist 逐项核对，预演不得有未修正的结构错误。README 中的筛选范围、实体及关系数量与实际 CSV 一致；warnings 按最终主表和关系重新计算。同一行 issue 包含多条源关系时，每条均需有结论。正文缺失只有经验收人接受后才满足对应项目／公告的交付要求；附件不能代替公告正文。

预演报告是准备脚本和准备人员汇总的检查结果，保存待补字段、异常文件及排查结论，供验收人查看；同一问题已写在 issues 的，报告引用对应 CSV 和对象 ID 即可。报告写明实际扫描的文件目录和来源附件核查范围，避免漏扫文件或漏查公告。

三张关系表不要求形成全连接三角形。项目可以只有介绍材料，独立公告可以只有正文和附件。对一份同时关联项目和公告的材料，检查每个直接关联项目是否至少能通过该材料的一条公告关系，在 program_notice_links 中找到对应关系；找不到时核查是漏关系还是材料误关联，不能自动补边。反方向不成立：公告关联某项目，并不意味着该公告的每份附件都关联该项目。

例如公告 N 关联 P1、P2，附件 D 只讲 P1：D→N、D→P1、P1→N、P2→N 是有效结果，不要求补 D→P2。关系数量和外键校验通过，只能证明结构完整；正文、附件两张材料关系表为空时，不能宣称材料关联验收通过。

解析入库后另行验证：每个应解析的 document_id 均有成功结果或逐件失败说明；向量的 document_id、document_type、program_nids、notice_ids 与最终 CSV 一致，所有 chunk 继承相同文档级 ID。选择项目介绍、公告正文、附件、一对多关系及独立公告样例，按 ID 查询返回正确范围；显式空范围返回空结果。关系更正后验证旧 ID 已移除、新 ID 已生效，正文不变时无需重算 embedding。

## 7. 增量与向量关联

每次正式交付提供本任务累计清单，原件可以只提供新增或补齐部分。三张 links 表表示本任务当前完整的关联集合。导入预演与已接收关系比较增删差异，由操作者确认后原子同步；取消或失败保留旧关系，不影响其他任务。即使关系表只有表头，也需要确认撤销差异。项目、公告、材料主记录和原件不因清单缺行而删除。

问题记录继续保留排查状态；缺少某张问题表中的历史行不自动代表问题已解决。重复交付不重复创建；旧清单倒序提交的差异同样需确认。

向量沿用 document_id；program_nids 取 document_program_links，notice_ids 取 document_notice_links 并保存完整 notice_key。同一文档的 chunk 继承文档级 ID，用于缩小材料范围，不证明每段都涉及所有关联项目。两组 ID 可以只有一组有值，查询工具应支持直接按公告查材料，也支持按项目查材料。

关系更正后更新受影响文档的向量 metadata；文本不变时无需重新计算 embedding。撤销关系时移除对应过滤 ID，并重新检查发布条件；同步失败时暂停该文档检索，成功后再恢复。

文件解析失败、格式不支持等由解析器按 document_id 报告并允许重试。页码、章节等原文定位信息由解析器为 chunk 生成。接收成功与解析、索引完成分别报告。
