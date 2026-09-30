# DARPA 资料交付结构与 CSV 字段约定

2026-09-30。供数据准备人员与导入脚本开发者使用。压缩包包含 README.md、七张 CSV 和原文件目录。本次交付格式尚未在后端实现。包内 [README](delivery-contract-v1/template/README.md) 提供可独立阅读的字段来源、ID 格式与校验行为说明；本文补充数据库核查依据和设计取舍。

七张 CSV 共 35 列。此次修订固定四类材料、取消重复来源与状态列，改为按项目／公告组织原文件。独立复审通过，范围为字段、目录、缺失登记与导入契约；CSV 表头与 ZIP 内容一致，空白模板可正常解压。未进行后端实施验收。

准备范围为现有项目介绍、非授予公告及相关原文件。FAQ 按材料交付，不要求整理为问题列表；旧解析结果不计入此次解析成果。办公室、预算、Award 以后扩充数据范围和清单。

## 1. 交付内容和固定目录

| ZIP 根目录内容 | 用途 |
| --- | --- |
| `README.md` | 结构、字段来源和校验说明，不参与材料解析 |
| `programs.csv` | 项目清单，包含没有公告、没有正文的项目 |
| `notices.csv` | 公告清单，包含没有项目的公告 |
| `documents.csv` | 每份材料的身份、四类分类，以及具体文件链接 |
| `program_notice_links.csv` | 项目—公告关系 |
| `document_program_links.csv` | 材料—项目关系 |
| `document_notice_links.csv` | 材料—公告关系，区分正文、附件与引用 |
| `issues.csv` | 缺失、原因和后续排查记录 |
| `programs/` | 项目网页介绍与官网独立文件 |
| `notices/` | 每条公告的正文与附件放在一起 |
| `unresolved/` | 尚未核定发布归属的原文件 |

```text
programs/<program_nid>/
  overview/<document_id>/<原文件名.txt或html>
  files/<document_id>/<原文件名>
notices/sam/<sam_unique_id>/
  body/<document_id>/<公告正文.md>
  attachments/<document_id>/<原文件名>
unresolved/<document_id>/<原文件名>
```

公告路径中的 sam/<sam_unique_id> 对应 notice_key=sam:<sam_unique_id>。每个 document_id 在整个包内最多出现一个原件目录，目录内恰好一个普通文件、不再嵌套子目录。CSV 不再填 file_path；脚本扫描这些固定层级建立 document_id → 文件路径映射。父级 ID 如含路径分隔符等字符，目录段按 UTF-8 百分号编码（仅 A–Z、a–z、0–9、下划线、连字符保留原样），CSV 仍用原始 ID。

七张 CSV 都要有，空表保留表头。目录用于摆放，完整关系由 CSV 表达。相同文件关联多个项目／公告时，只保存一次原件、登记多行关系；放在一个已确认发布父级下，其他关系不受存放位置限制。已归档的原件不因新增其他父级而复制。父级未核定放 unresolved，核定后补交时可移至对应目录，document_id 不变。

CSV 使用 UTF-8，可有 BOM，逗号分隔，按标准 CSV 处理引号、逗号与单元格换行。所有 ID 按文本读取；空单元格表示未知，不写 null/N/A。表头与模板一致，未知字段或枚举报错。CSV 之外接受根目录 README.md 与上述目录内的原文件；ZIP 不允许绝对路径、`..`、符号链接和重复条目名。包内不放 package.json 或旧解析产物。

## 2. 数据来源和填写责任

本节“已有”依据 2026-09-30 对既有配置数据库的只读盘点，不表示所有记录均有值。

- **已有**：从已核实的数据库字段读取，保持原始含义。
- **生成**：由准备脚本根据固定规则生成，准备人员无需手编。
- **核定**：已有原料或关系线索，但要根据来源确认；不能复制旧分类、匹配分数或 reviewed 标签就认定正确。
- **填写原则**：数据库或原始来源有值就必须提供，确实没有则留空并在 issues.csv 登记。不是由准备人员自行决定是否填写，不为填满表格猜测。负责人等操作字段在实际分派／核定后填写。

身份 ID、关系端点和状态等脚本必需信息要按约定生成／核定，不能留空；无法辨认材料四类来源时允许 document_type 暂空并登记问题，留存原件、暂不发布向量。表格使用“填写规则”说明数据责任，不把缺失源字段变成删掉整行的理由。

当前关系库没有按这七张 CSV 分别组织的现成交付数据。项目与公告主键可复用；材料身份、可靠分类与资料关系需要在本次整理中建立。

## 3. programs.csv：4 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `program_nid` | 每行提供，项目唯一身份，所有项目关系都引用它 | 已有：darpa_program.nid，不能用内部 id 替代 |
| `title` | 数据库有就原样填写；用于列表展示与识别，缺失登记 | 已有：darpa_program.title |
| `full_name` | 数据库有就原样填写；保留完整名称，不用 title 代填，缺失登记 | 已有：darpa_program.full_name |
| `source_url` | 要求补齐的项目官网入口；库中有就填，缺失补查，未取得前留空并登记 | 已有入口：darpa_program.view_node；相对路径与官网域名组合 |

本次 825 个项目均有 title 与 full_name，其中 613 个取值不同，应分别保留。783 个有 view_node，42 个缺失；source_url 是补齐目标，不能为了形式非空而猜测 URL 或丢掉这 42 个项目。

主清单保留没有正文或没有公告的项目。正文从 darpa_program.body 原样导出为 UTF-8 txt；正文含 HTML 时可原样保存为 html，不让准备人员做摘要和翻译。每份导出内容登记 documents.csv，并建立材料—项目关系。

## 4. notices.csv：5 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `notice_key` | 每行提供，来源公告唯一身份 | 生成：当前 SAM 为 `sam:<sam_unique_id>`；将来 Grants 为 `grants_gov:<原来源ID>` |
| `notice_number` | 数据库有就原样填写，缺失登记；用于人工核对，不作唯一键 | 已有：sam_opportunity.funding_opportunity_id |
| `title` | 数据库有就原样填写，缺失登记 | 已有：sam_opportunity.title |
| `notice_type` | 数据库有就填写，如 PS/SOL/SN/SS，缺失登记 | 已有：sam_opportunity.notice_type |
| `source_url` | 数据库有就填写；缺失补查并登记，用于回查公告与附件目录 | 已有：sam_opportunity.solicitation_url |

notice_key 的第一个冒号之前为来源命名空间，后面完整保留来源 ID。因此不再重复维护 source_system、source_notice_id 两列。数据库中的 SAM 主键仍使用不带前缀的 sam_unique_id，Grants ID 不进入该字段。

同一公告编号可能有多条公告记录，必须保留不同 notice_key。本次 4,489 条公告中 33 条缺 funding_opportunity_id，全部有 solicitation_url；没有公告编号仍可由 sam_unique_id 唯一定位。公告说明从非授予记录的 award_description 或重新取得的公告正文整理为 UTF-8 Markdown（.md），登记 document_type=notice_page，并关联该公告。源内容含 HTML 时在准备阶段转换，保留正文、标题、列表、表格信息与链接，相对链接按实际源页面补全；不摘要、不翻译、不改写，不以改扩展名代替转换。公告正文不交付 HTML 或 TXT。

删除 attachment_inventory_status/ref。附件“已绑定公告”只能证明已登记材料有归属，不能证明没有漏下第十份附件。准备脚本为每条公告建立 ATTACHMENT_INVENTORY_UNCHECKED 问题，核对 attachments_json.files[]、已知页面入口和本次约定的来源目录后才标 resolved，在 details 写核对入口、范围与数量；无法访问保持 open，已查明但无法补齐可 accepted。没有该问题行不能视为已经盘点，导入时补 open。已确认空目录同样记录核对结果；完成库内盘点不等于已覆盖官网最新目录和全部历史资料。

源目录中的每项都应对应 documents 记录，即使原件未取得，也登记 FILE_MISSING。重复来源项可对应同一 document_id，区分来源项所需的 relative_path／资源 ID 写在关系 evidence，不再维护单独的目录引用列。

## 5. documents.csv：4 个字段

| 字段 | 必要性与填写规则 | 数据库来源 |
| --- | --- | --- |
| `document_id` | 每行提供 UUIDv4，36 位小写带连字符标准形式；整理、知识库、向量统一使用 | 生成：准备脚本用 UUID 库首次分配并保留登记，再次交付复用。现有业务原料没有可直接复用的统一知识库 UUID |
| `title` | 来源有标题就填写；没有正式标题时用原文件名，连名称也未知则留空并登记 SOURCE_FIELD_MISSING | 项目／公告标题、附件目录文件名 |
| `document_type` | 按下表四类核定；暂不明确时留空并登记 TYPE_UNCONFIRMED | 发布页面、文件入口和附件登记；不依赖旧 FAQ 分类 |
| `source_url` | 网页正文留空，复用主表页面 URL；两类文件有具体链接就填写，尚未找到则登记缺失 | 附件登记中的 url 等文件入口；官网独立文件采集时保存具体下载链接 |

| document_type | 对应材料 | 分类规则 |
| --- | --- | --- |
| `program_page` | Program 官网网页介绍 | 库内 body 导出或官网页面原文；不混入项目介绍 PDF |
| `notice_page` | 公告网页正文 | 库内 award_description 或公告页面正文，统一整理为 UTF-8 .md；格式校验见 README 第 6 节 |
| `notice_attachment` | 公告附件 | FAQ、完整征集书、项目介绍 PDF/PPT、修订文件、模板等均在此类 |
| `program_file` | 项目官网独立文件 | 官网直接提供、尚未被公告附件清单收录的文件；可能也是 FAQ 或介绍 PDF |

四类按材料发布入口区分，不再以 FAQ、presentation 等内容用途细分。附件里的项目介绍 PDF 仍为 notice_attachment，不转放 program_page。同一原件同时在官网和公告出现时优先归 notice_attachment，保存两侧已经核定的关系，不复制文件；后来发现附件身份可以更正分类，document_id 不变。

**来源保留到哪里：** 项目 nid＋body、公告 sam_unique_id＋award_description 已足够回查固定正文导出字段，所以删除重复的 source_ref。父公告 ID 只能回查附件集合；文件原名、具体链接和关系 evidence 中的源目录项帮助定位集合里的某份文件。第 4 类可能根本不在附件库中，因此仍保留 source_url 这一列。它保存稳定的原始文件链接；只有现存 OSS 链接时保留该链接，说明来自镜像，不冒充官网地址。不保存临时签名或鉴权参数，也不拿项目首页代填文件链接。

正文若从官网重新获取，或由 body 之外的源字段补充，关系 evidence 写明本次实际来源；ID 能定位数据库当前记录，原文件用于保存本次交付的内容。具体文件 URL 未取得时登记 SOURCE_FIELD_MISSING；如果已有明确的源目录项与发布关系，不因为没有直接下载 URL 就禁止解析。

**不填 file_status：** 包内有可用原件则接收；本包没有但目标系统已保存相同 document_id 的原件则复用；两处都没有则登记 FILE_MISSING，保留清单，暂不解析。零字节文件不登记为已接收原件、不参与原件内容冲突判断，未有可用原件时登记 FILE_MISSING，后续沿用 document_id 补交；已有可用原件时忽略本次空文件、在报告说明并复用已有原件。接收记录由导入器保存，不能用“以前发过”或旧解析成功作为已收到原件的依据。

**不填 version_label：** 不要求从文件名或内容猜测版本。相同原件重交沿用 document_id；原件内容发生变化则另分配 document_id，不覆盖旧原件，不自动推断新旧适用顺序。

**官网独立文件的库内现状：** 本次限定检查项目相关表及 URL／资源字段，没有找到完整统一的官网资源清单。program.source_evidence 里少量 files/pdf_sources/source_files 键，以及 15 条 body 的文件扩展名文字提及，仅构成补查线索，不证明原件已下载。program_report.word_oss_url 是报告入口、program_knowledge 是加工入口，不能据其名字认定是官网原件。第 4 类需要继续核对官网与既有存储，不能宣布已齐备或完全不存在。

原始 ZIP 自身登记 document_id；展开成员各登记 document_id，继承发布入口的四类分类。在成员与父级公告／项目的关系 evidence 中记录父 ZIP 的 document_id 与成员完整路径，成员没有独立 URL 时允许留空，不登记链接缺失。父 ZIP 只存档，不生成文本向量；子文件按真实格式解析。所有原件保留，旧 cleaned_markdown 等解析输出不作本次原料。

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
| `owner` | 已分派就填写，未分派留空；不影响解析或关联判定 | 团队分工，库中没有对应值 |

不在 CSV 重复维护更新时间；开发者可在接收／更正日志记录系统时间。问题唯一键为 `(issue_code,entity_type,entity_id)`，同一问题更新原行。accepted 继续计入缺失数量；resolved 须经检查确认条件已经消失。未解决项再次触发时保持 open，出现新证据推翻 accepted 原因时重新排查。

| issue_code | 检查条件与处理 |
| --- | --- |
| PROGRAM_WITHOUT_NOTICE | 必查①：项目没有有效公告关系；保留项目和直接材料 |
| NOTICE_WITHOUT_PROGRAM | 必查②：公告没有有效项目关系；保留公告和附件，不强行配项目 |
| ATTACHMENT_WITHOUT_NOTICE | 必查③：document_type=notice_attachment，缺少 confirmed attachment 关系；保留原件待核定，不发布为已确认附件 |
| ATTACHMENT_INVENTORY_UNCHECKED | 每条公告初始 open；准备人员核对目录后填写结果并 resolved，无法完成则保留 open/accepted。没有问题行时导入器补 open |
| DOCUMENT_WITHOUT_PARENT | 缺少本类所需的 confirmed 发布关系：program_page/program_file 缺项目 about/applies_to；notice_page 缺公告 body；notice_attachment 缺公告 attachment。保留待核定，不发布向量；附件同时登记 ATTACHMENT_WITHOUT_NOTICE。分类为空先登记 TYPE_UNCONFIRMED，待分类后按本规则检查 |
| FILE_MISSING | 本包和目标系统都没有该 document_id 的原件；保留登记与关系，排查未取得原因 |
| SOURCE_FIELD_MISSING | 主清单应保留的来源字段或具体文件链接为空；details 列出全部缺失字段与补查情况，网页正文及 ZIP 成员的上述链接豁免不计入 |
| TYPE_UNCONFIRMED | document_type 为空；待核定四类中的哪一类 |
| PROGRAM_OVERVIEW_MISSING | 项目没有有效关联且原件可用的 program_page |
| NOTICE_BODY_MISSING | 公告没有有效 body 关系且原件可用的 notice_page |

没有 FAQ 不自动登记缺失；已发现具体 FAQ 却未取得原件时登记 FILE_MISSING。正常业务缺失保留对象、记录问题；引用不存在的 ID、重复唯一组合、原文件未登记等属于格式错误，不以问题行掩盖。

## 8. 数据准备、增量与导入规则

准备人员先分别导出约定环境内的全部项目、PS/SOL/SN/SS 公告；不得用项目—公告 INNER JOIN 的结果代替两个主清单。用同一来源快照独立核对数量，并逐项核对源附件登记。约定外的对象需纳入双方明确的准备范围后交付；具体环境与筛选条件由任务沟通确定，不增加包内管理文件。

每次提供七张累计清单，保留已登记的对象、关系和问题；原文件可只交新增内容。补交已登记但未取得的原件或更正关系沿用 document_id；已接收原件的内容变化则新建 document_id。以唯一业务组合定位关系：同组合更新状态与证据，组合变化则旧行 rejected、新增正确行。未出现于本次清单不代表删除，正式交付也不应省略以前的清单行。

导入器处理规则：

1. 按 README 第 2、6 节校验固定表头、ID 格式、枚举、唯一组合、URL 语法、范围语法和跨表引用。按第 1 节目录扫描原件：每个 document_id 至多一个目录、其中恰好一个普通文件；未登记文件、重复原件目录或目录归属与有效关系冲突均拒收。program_page 放 overview、notice_page 放 body、notice_attachment 放 attachments、program_file 放 files；所属父级未核定或分类未知时放 unresolved。目录中出现的已知父级须在主表且有匹配有效关系；项目页面／文件匹配项目 about/applies_to，公告正文／附件分别匹配 body/attachment。不要因文件名或摆放位置自动创建关系。无原件是可登记的资料缺失，不是格式错误。
2. 检查现有 document_id 的归属。首次创建使用包内 UUID；同一目标知识库内有本任务接收登记时复用，其他知识库／无交付依据的冲突不能覆盖。同 ID 原件不替换；重新提交已接收原件时须确认内容一致，否则拒绝并要求为不同来源版本分配新 ID。
3. 重新计算上述可计算缺失，遗漏问题自动新增 open、details=待排查、owner 留空。已有 resolved 与实际缺失冲突则改回 open，在报告保留原声明和原因；accepted 的 details 必须包含原因与依据。目录盘点无法从包内反推：每条公告缺盘点问题时补 open，resolved 必须有核对入口、范围与数量。新发现目录项后重新 open，补齐核对后再 resolved；核对范围变化不能沿用旧完成结论。
4. 新记录正常登记；相同记录重复提交不重复创建。与已接收清单存在值冲突时，先输出差异，由导入操作者明确采用本次更正后更新并记录日志。取消或失败的更正不改变旧关系；不能因文件名像“新版”就自动覆盖。没有包内批次顺序，脚本不承诺自动识别旧清单倒序提交。
5. 所有格式检查和必要更正确认完成后，保存清单与原件，报告接收结果。接收与解析、索引成功分别报告；无原件、类型未核定或缺有效发布父级关系的材料继续待排查。program_page/program_file 需有效项目关系；notice_page 需有效 body，notice_attachment 需有效 attachment。网页 URL／公告编号缺失本身不阻断已有明确身份和来源关系的原件解析，但问题继续保留。
6. 沿用 document_id 创建知识库记录，FAQ 走普通文件解析。解析输出 source_locator；由关系表生成 program_nids、notice_ids，并仅写入已确认且适用该内容范围的向量 metadata，不在 documents.csv 手填数组。notice_ids 存完整 notice_key（如 sam:…），回查 SAM 时去掉前缀；不得混入公告编号。项目仅取 document_program_links 的 confirmed about/applies_to，公告仅取 document_notice_links 的 confirmed body/attachment；不能通过项目—公告关系把所有公告／项目自动传播给每份材料。没有直接公告来源的官网介绍或独立文件，其 notice_ids 可以为空，工具通过 program_notice_links 另行导航关联公告。
7. 文本未变而关系更正时更新向量过滤 metadata，无需重算 embedding。关系撤销后移除对应过滤 ID；同步失败时暂停该文档检索，不能继续使用旧归属。空范围查询返回无材料，不取消范围过滤。

尚未关联公告的项目介绍仍可解析；尚未关联项目的公告及其已确认附件仍可按公告检索。原始 ZIP 容器只存档。局部范围无法定位时保留失败原因，不将局部项目关系扩展到全文。解析失败可以逐文件重试。

接收报告由导入器生成，包含各类记录数量、三项必查缺失的具体 ID、其他缺失、格式错误及文件位置，以及本次提供／历史复用／仍缺原件的数量。处理报告另列 document_id、解析状态、索引状态和失败原因。

办公室／合同等后续增加相应实体与关系清单，继续沿用现有 document_id/program_nid。扩展格式需要同时更新双方约定和导入脚本，旧脚本遇到未知列或文件明确报错；本次不为未来对象创建空表。

## 9. 本次字段取舍

| 字段或字段组 | 决定与原因 |
| --- | --- |
| 包批次、包版本、负责人、上一包等管理字段 | 从交付文件删除；接收记录由导入工具自己维护，不转移到另一个 CSV |
| notice.source_system / source_notice_id | 删除重复值，由 notice_key 的命名空间与来源 ID 还原 |
| document_family_id / supersedes_document_id | 从本次清单删除；关联项目／公告不依赖版本链。每份来源版本仍独立保存，将来有明确依据再补版本关系 |
| document.source_resource_id | 删除独立列；已知来源资源 ID 保留在关系 evidence 中 |
| document.file_path | 删除，由 document_id 对应目录中唯一原文件定位 |
| source_ref / source_record_ref | 删除通用来源引用；正文用父级 ID 回库，文件具体链接用 source_url，源目录项及 ZIP 成员位置写入已有 evidence |
| document.published_at / acquired_at、notice.published_at | 从本次清单删除；不是材料关联和文件读取必需字段。来源日期仍保存在原文件／原业务库，导入时间由脚本记录，不据此推断官方时间 |
| version_label | 删除，不做字符串版本识别；变化后的原件另建 document_id |
| origin_type | 删除，四类 document_type 已表达发布入口 |
| file_status | 删除，本包文件与接收记录足以计算是否有原件 |
| attachment_inventory_status / attachment_inventory_ref | 删除独立列，盘点是否完成及其依据统一写入 issues |
| evidence_ref / evidence_text | 合并为 evidence，保留来源及说明，减少重复维护 |
| issues.reason / checked_sources / resolution | 合并为 details，继续保留排查原因、来源依据和结果 |
| issues.updated_at | 删除；系统接收／更正日志记录时间 |

## 10. 后端接入边界与核实依据

已核实资料见 [2026-09-30 材料盘点](2026-09-30-material-inventory.md)与[全域实体字典](2026-09-28-relational-model-and-field-dictionary.md)。前者确认项目 body、公告 award_description、附件 attachments_json.files[] 及 file_urls 的实际保存情况；后者区分数据库现有字段与建议新增字段。

目标后端为 fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend，核实基线 71f14169566366534d683a172ab5dbf35370fca8。knowledges.id 作为 document_id，原件复用 resources/resource_bindings。现有 management/repository.py 的 create_document 自动生成 ID，需扩展为导入时接收包内 UUID，普通创建仍自动生成。repository 检查知识库存在，授权由导入入口完成；当前 HTTP 入口的授权在 knowledge/router.py。

document_type 是 metadata 的材料标签，不替代 knowledges.type 的原用途，不触发逐问答导入。现有项目—SAM 公告映射可作候选；资料—项目／公告关系采用前述模型中的建议结构，尚未实施。完整压缩包校验、幂等创建、问题报告与业务 ID 的索引更新仍需开发，本文没有实施后端、解析或索引。
