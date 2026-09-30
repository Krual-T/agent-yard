# DARPA 资料压缩包交付约定 v1.0

日期：2026-09-30。读者：数据准备人员、资料导入与解析脚本开发者。

独立审阅：修订后复审通过，范围为交付格式、字段与处理规则；后端导入器尚未实施。

本约定交付项目介绍、公告说明及原始文件，并明确每份材料对应哪些项目、公告。数据准备人员按照清单交付，开发者按固定字段校验、登记、解析和索引。预算、办公室、Award 等资料以后通过新版约定增加；本次不要求准备这些数据。

这是交付格式与处理规则。现有后端尚未实现这种压缩包的导入器。FAQ 按材料交付，不要求整理成逐条问答；旧解析文本不计入此次解析成果。

## 1. 压缩包中放什么

ZIP 内直接放下列文件，不再套一层目录。CSV 供准备人员使用表格软件编辑，也供脚本读取。README 是本约定，随包提供。

附带的 ZIP 是空白模板，不含真实业务数据。先填写 package.json 的空白必填值与 CSV 数据，再加入原文件；模板本身不作为正式交付导入。

| ZIP 内路径 | 用途 | 是否必需 |
| --- | --- | --- |
| `package.json` | 本次交付身份、日期、范围与上一包身份 | 必需 |
| `programs.csv` | 项目清单，保留没有正文、没有公告的项目 | 必需 |
| `notices.csv` | 公告清单，保留没有关联项目的公告 | 必需 |
| `documents.csv` | 每份材料、版本、来源、原文件是否交付 | 必需 |
| `program_notice_links.csv` | 项目与公告之间的多对多关系 | 必需 |
| `document_program_links.csv` | 材料与项目之间的多对多关系 | 必需 |
| `document_notice_links.csv` | 材料与公告之间的多对多关系，明确附件所属公告 | 必需 |
| `issues.csv` | 缺失、待核定事项及原因、负责人、处理结果 | 必需；没有问题时保留表头 |
| `files/<document_id>/<filename>` | 按材料 ID 保存原文件；文件名可保留原名 | 有本次交付的原件时必需 |

七张 CSV 是交付清单，不要求数据库新增七张同名表。三张关系清单分别服务“哪些项目缺公告”“哪些公告缺项目”“附件属于哪个公告”和项目检索；文件按材料保存一次，多项目关系用多行表示。

```mermaid
flowchart LR
  P[programs.csv 项目] <-->|program_notice_links.csv| N[notices.csv 公告]
  M[documents.csv 材料版本] -->|document_program_links.csv| P
  M -->|document_notice_links.csv| N
  M -->|file_path| F[files 中的原文件]
  I[issues.csv 缺失与原因] -->|entity_type + entity_id| P
  I -->|entity_type + entity_id| N
  I -->|entity_type + entity_id| M
```

不要根据目录名、文件名、公告编号或项目名称推断关系，脚本以清单里的 ID 与已确认关系为准。

## 2. 通用格式与身份

### 2.1 文件格式

- JSON 与 CSV 均为 UTF-8；CSV 可带 UTF-8 BOM，逗号分隔，首行为固定英文表头。字段含逗号、引号、换行时按标准 CSV 引用，不使用手写 split(',') 解析。
- 所有 ID 按文本保存，特别是 SAM ID。表格软件导入时指定 ID 列为文本，避免科学计数法与前导零丢失。
- 空单元格表示未知或不适用，不填 `null`、`N/A`、`-`。必填字段不允许空。时间使用带时区的 ISO 8601，日期使用 `YYYY-MM-DD`。
- 同一关系对应一行，禁止在单元格中用逗号拼接多个 nid。脚本根据关系行聚合数组。
- 除明确列为可空的字段，其他字段必填。v1.0 表头必须与模板完全一致；空表保留表头。未知字段或枚举报告格式错误，不静默忽略。
- `file_path` 使用 ZIP 内相对路径和 `/`。禁止绝对路径、`..`、符号链接与同名重复 ZIP 条目；每个路径只属于一条材料记录。原文件禁止携带 Cookie、访问令牌等鉴权材料。

### 2.2 ID 对应关系

| 字段 | 含义与取得方式 | 稳定性 |
| --- | --- | --- |
| `program_nid` | 现有 `darpa_program.nid`，十进制文本 | 沿用现有值，不使用 `darpa_program.id` 替代 |
| `notice_key` | `source_system:source_notice_id`；SAM 示例为 `sam:a0160217c997497c897c3320db9dcb7f` | 保留来源命名空间；SAM 的 source_notice_id 为 sam_unique_id |
| `notice_number` | 人类阅读的公告编号，如 `DARPA-PS-26-02` | 可以重复，不能作为公告主键 |
| `document_id` | 数据准备登记材料时生成的 UUID；一份来源内容版本一个 ID | 重交、补下载和补关系沿用 ID；内容变化生成新 ID |
| `document_family_id` | 同一材料历次版本的共同 UUID，首版可等于 document_id | FAQ、征集正文、演示分别成组；不能把同项目所有文件放一组 |
| `package_id` | 本次交付生成的 UUID | 同一包重试沿用；修改任何交付内容生成新 package_id |

UUID 均为小写、带连字符的标准 UUID，由工具生成，无需人工编排。新发现项目尚无 nid 时，先由项目数据维护方登记并取得真实 nid，再加入项目表；在此之前材料可以保留，项目关系保持未知并登记问题。

`document_id` 从资料整理到入库始终使用同一个值，对应现有 `knowledges.id`。准备脚本首次登记时自动生成 UUID，数据准备人员保留编号；导入器创建知识库文档时沿用它，向量也引用它。现有创建方法需增加接收包内 document_id 的能力，见 §11。三张关系表直接使用各自的唯一业务组合识别行，不另设关系编号。

## 3. package.json：交付范围

| 字段 | 含义 |
| --- | --- |
| `schema_version` | 固定为 `1.0` |
| `package_id` | 本次包的 UUID |
| `previous_package_id` | 上一个已接收包的 UUID；首次交付使用 JSON null |
| `created_at` | 制作完成时间 |
| `prepared_by` | 交付负责人姓名或固定团队标识 |
| `source_snapshot_at` | 本次数据库导出／源资料盘点时点，不冒充每份文件的下载时间 |
| `scope` | 文字说明项目和公告选择范围、来源环境、是否包含历史记录；例如“指定环境的全部 darpa_program 与全部 PS/SOL/SN/SS 公告，另保留历次交付记录” |

每次交付七张**累计清单**，保留上次已经交付的实体、材料与关系。原文件可以只交新增部分。首次准备须分别导出项目全集与约定范围内的公告全集，再关联；不能从项目—公告 INNER JOIN 的结果生成两个主清单，否则没有关联的对象会直接消失。

scope 必须明确“全部”或具体筛选条件。首次交付时，准备人员应使用同一来源快照独立核对导出项目数、公告数与源查询结果；导入器只能检查包内对象，不能凭 ZIP 判断数据库中是否有整行被漏导。以后扩展范围时保留已有对象，并在 scope 说明新增范围。

准备人员还须逐项核对范围内每条公告的来源附件登记（现有库为 attachments_json.files[]，必要时补核官方目录）：每个来源文件项都要对应 documents.csv 的一行及公告关系。重复登记可以指向同一 document_id，但关系证据必须能追溯对应来源项；未取得原件时登记 missing。不能只检查已经整理好的文件夹。核对完成在 notices.csv 标记 checked 并保留依据；来源附件目录尚未盘点或无法读取时标记 unchecked/unavailable，为该公告登记 ATTACHMENT_INVENTORY_UNCHECKED。checked 只说明已核对约定来源范围，不能扩大为整个互联网或全部历史附件已经齐全。

目标 `knowledge_base_id` 由开发者在导入命令中指定并检查权限，数据包不决定导入账号或权限。

## 4. 三张对象清单

### 4.1 programs.csv

| 字段 | 含义／来源 |
| --- | --- |
| `program_nid` | 项目身份，唯一 |
| `title` | 原项目名称，来自 darpa_program.title/full_name |
| `source_url` | 项目官网来源地址；可空，现有入口通常来自 view_node |

正文放入材料文件，不塞进项目清单。每个有介绍正文的项目建立一条 `program_overview` 材料以及一条材料—项目关系；没有正文的项目仍留在这里。

### 4.2 notices.csv

| 字段 | 含义／来源 |
| --- | --- |
| `notice_key` | 来源公告身份，唯一；必须等于 source_system + ':' + source_notice_id |
| `source_system` | 当前允许 `sam`、`grants_gov` |
| `source_notice_id` | SAM 使用 sam_unique_id；Grants.gov 使用该来源真实公告记录 ID |
| `notice_number` | 公告业务编号；可空，SAM 对应 funding_opportunity_id |
| `title` | 公告原始标题 |
| `notice_type` | 原来源类型代码；可空，SAM 常见 PS/SOL/SN/SS |
| `source_url` | 来源公告页面；可空，缺失时登记 SOURCE_UNKNOWN |
| `published_at` | 来源发布日期 YYYY-MM-DD；可空，不能用下载日期代替 |
| `attachment_inventory_status` | `checked` 已逐项核对约定来源目录；`unchecked` 尚未核对；`unavailable` 来源目录无法访问 |
| `attachment_inventory_ref` | 核对的来源目录 URL／数据库记录与说明；checked 必填，其余可空；确认无附件时也写明依据 |

同一公告编号出现多个来源 ID 时分别保留。两个网站发布相似公告时分别登记，不按编号直接合并。Grants.gov 记录不写入 SAM 主键字段。

### 4.3 documents.csv

一行描述一份待解析内容的一个来源版本。文件下载失败也登记一行。

| 字段 | 含义与约束 |
| --- | --- |
| `document_id` | 材料 UUID，唯一 |
| `document_family_id` | 同一材料版本组 UUID；未知关系时自身一组 |
| `title` | 材料标题 |
| `document_type` | 下表的内容类型 |
| `origin_type` | 当前已核定的来源类别：`program_page`、`notice_page`、`notice_attachment`、`program_resource`、`unknown`；已确认具有公告附件身份时使用 notice_attachment |
| `file_status` | `included`=原件在本包；`reuse`=原件已在此前已接收包中；`missing`=未取得原件 |
| `file_path` | included 必填 `files/<document_id>/<filename>`；reuse/missing 留空 |
| `source_url` | 官方页面或文件来源 URL；可空，不使用含临时签名的下载地址 |
| `source_record_ref` | 数据库来源定位；可空，与 source_url 至少一个非空，否则登记 SOURCE_UNKNOWN。例如 `darpa_program:nid=4425:body` 或 `sam_opportunity:sam_unique_id=…:award_description` |
| `source_resource_id` | 来源平台资源／附件 ID，如确有该字段则原样保留；可空，不用数组下标冒充 |
| `version_label` | 来源明确标注的 v2、Amendment 1 等；可空 |
| `published_at` | 该材料来源发布日期 YYYY-MM-DD；可空 |
| `acquired_at` | 本份原件下载或字段导出的时间；included/reuse 必填，missing 可空 |
| `supersedes_document_id` | 明确替代的上一版 document_id；可空，必须引用累计 documents.csv 中另一条同版本组记录；不能引用自身或形成替代循环；不以新 FAQ 替代征集正文 |

`origin_type` 可随核定结果更正并重新计算缺失项；一旦确认材料具有公告附件身份，就填写 notice_attachment，其他发布入口通过关系和证据保留。同一文件具有多个发布入口时继续追加关系，不复制原件。它不限制一份材料能关联多少项目或公告。

| document_type | 交付内容 |
| --- | --- |
| `program_overview` | 项目网页介绍，或明确以项目介绍为主体的独立材料 |
| `notice` | 公告网页说明／公告说明字段导出 |
| `solicitation` | 完整征集文件、技术要求正文 |
| `faq` | FAQ／Q&A 原文件，不预设问题级拆分 |
| `amendment` | 修订／更正文件 |
| `presentation` | 宣讲、技术演示、Proposers Day slides |
| `instructions` | 申报说明、提交指南 |
| `template` | DOCX/XLSX 等申请模板 |
| `other` | 已读取但不属于以上类型；说明写入来源材料标题或关联证据 |
| `unknown` | 尚不能判断类型；登记 TYPE_UNCONFIRMED |

空白模板也保留原件；是否有值得 embedding 的内容由解析阶段判断。`unknown` 可以交付供排查，不发布为已经分类的检索材料。

**已有文本如何交付：** `darpa_program.body` 与非授予公告的 `sam_opportunity.award_description` 可以原样导出为 UTF-8 `.txt`，仅有 HTML 标记时用 `.html`，每份内容各一条 documents.csv 记录。source_record_ref 写明源表、原始键和字段，acquired_at 写导出时点。不要让数据准备人员先做摘要、翻译或重新排版。以本次重新解析为准，旧 `cleaned_markdown` 等加工输出不作为原件。

**ZIP 附件如何处理：** 先把官方 ZIP 作为一份材料登记并关联公告；展开后的每个实际文件再单独登记材料，source_record_ref 填 `archive:<父document_id>:<成员路径>`，复制已核定的公告附件关系。父 ZIP 只作原件存档，不计算文本向量；子文件按实际类型解析。保留来源日期和父 ZIP 路径，未取得内层文件时登记问题。

## 5. 三张关系清单

三张表都有 `status,evidence_ref,evidence_text`：

| 公共字段 | 含义 |
| --- | --- |
| `status` | `confirmed` 已有明确依据；`candidate` 待确认；`rejected` 已排除／撤销 |
| `evidence_ref` | 证据所在官方 URL、`document:<document_id>#<位置>` 或数据库记录定位；confirmed 必填 |
| `evidence_text` | 原文短摘录或可核验说明；confirmed/rejected 必填。旧匹配分数和 reviewed 标签不足以单独证明关系 |

### 5.1 program_notice_links.csv

专有列：`program_nid,notice_key,relation_type`。

relation_type 允许 `dedicated`（项目专属征集）、`event`（项目活动公告）、`umbrella`（项目适用总纲）、`mentions`（仅提及）。同一项目可对应多条公告，一条公告也可对应多个项目。唯一业务组合为 `(program_nid,notice_key,relation_type)`，相同组合只保留一行。

项目与公告的有效关联只统计 confirmed 且 relation_type 为 dedicated/event/umbrella 的行。仅提及和候选不用于填补关联缺失。

### 5.2 document_notice_links.csv

专有列：`document_id,notice_key,relation_type`。

relation_type 允许 `body`（公告页面正文／字段正文）、`attachment`（该公告发布的文件）、`reference`（公告引用的其他资料）。唯一组合为 `(document_id,notice_key,relation_type)`。origin_type=notice_attachment 的材料必须有至少一条 confirmed attachment 关系，或进入 ATTACHMENT_WITHOUT_NOTICE 问题清单。

公告发布的附件属于哪个公告，以来源附件目录、资源记录或已存采集记录证明。附件文字提到了某公告编号，单凭这一点只能先登记 candidate，不能直接确认为发布关系。

### 5.3 document_program_links.csv

专有列：`document_id,program_nid,relation_type,scope_locator`。

relation_type 允许 `about`（直接介绍／说明该项目）、`applies_to`（要求适用于该项目）、`mentions`（仅提及）。scope_locator 表示**这条项目关系适用于材料的哪一部分**；confirmed 必填，candidate/rejected 可空，空表示范围未知：

- 整份适用：`all`。
- PDF 页码：`pdf:8-12`，从文件第一页按 1 开始计数，包含首尾。
- PPT 页码：`slides:3-7`，从第一张幻灯片按 1 开始计数。
- 其他格式或页内局部：`text:<原文标题路径与边界说明>`，如 `text:Technical Area 2/Scope，至Technical Area 3之前`。脚本只能把它作为待解析的定位说明，不能直接扩成全篇。

唯一组合为 `(document_id,program_nid,relation_type,scope_locator)`。同一材料关联两个项目时填写两行，允许范围相同或不同。没有明确边界时保持 candidate、scope_locator 留空，不猜测页码。范围查明后，将旧空范围组合标为 rejected，再新增具有明确范围的 confirmed 组合。

项目过滤使用 confirmed 且 about/applies_to 的关系。公告的项目关系**不会自动赋给所有附件**；准备人员或导入流程可生成候选关系，经原文／发布上下文核定后才改为 confirmed。官网直接发布的 FAQ 可以只有材料—项目关系，无需虚构一个公告。

解析器生成的 `source_locator` 是命中内容在原文件的位置，由解析结果产生；上述 scope_locator 是关系适用范围，由准备人员提供。这两者都不属于语义 query。

## 6. 缺失登记与三项必查关系

缺失对象留在对象清单中，问题写入 issues.csv；不得为消除问题而伪造关系。脚本应按字段重新计算缺失项并与 issues.csv 比对，漏登记时生成 open 问题：owner 默认 prepared_by，reason 填“待排查”，updated_at 为本次检查时间。源目录是否完成核对依据 notices.csv 的声明和证据，包内校验不能替代准备人员对外部来源的逐项盘点。

| issues.csv 字段 | 含义 |
| --- | --- |
| `issue_code` | 下表问题代码 |
| `entity_type` | `program`、`notice`、`document` |
| `entity_id` | 对应 program_nid、notice_key 或 document_id |
| `status` | `open` 待排查；`resolved` 缺失条件已消失；`accepted` 已查明客观原因、仍然缺失 |
| `reason` | 原因或当前未知点；未知写“待排查”，不要编造结论 |
| `checked_sources` | 已检查的 URL、数据库记录或包内材料位置；open 可空，resolved/accepted 必填 |
| `owner` | 后续排查负责人 |
| `updated_at` | 本次问题状态更新时间 |
| `resolution` | 处理结果；open 可空，resolved/accepted 必填 |

问题唯一键为 `(issue_code,entity_type,entity_id)`；同一问题更新同一行，不重复新增。问题再次出现时恢复 open。accepted 保留在缺失统计中，不能统计为关系已补齐。

| 问题代码 | 触发条件 | 处理与检索影响 |
| --- | --- | --- |
| `PROGRAM_WITHOUT_NOTICE` | 项目没有 §5.1 定义的有效公告关联 | 必查①；保留项目及其直接材料，排查漏采、错配、未公开征集等原因 |
| `NOTICE_WITHOUT_PROGRAM` | 公告没有 §5.1 定义的有效项目关联 | 必查②；保留公告与附件。通用公告可以有客观原因，不强行指定项目 |
| `ATTACHMENT_WITHOUT_NOTICE` | origin_type=notice_attachment，缺少 confirmed attachment 关系 | 必查③；原件保留待核定，不发布为已确认的公告附件 |
| `ATTACHMENT_INVENTORY_UNCHECKED` | 公告 attachment_inventory_status 为 unchecked 或 unavailable | 保留待排查；不能将包内已登记文件全部有关系解释为公告附件已经齐全 |
| `DOCUMENT_WITHOUT_PARENT` | 材料没有 confirmed about/applies_to 项目关系，也没有 confirmed body/attachment 公告关系 | 保留文件待核定，暂不发布向量；仅提及／引用不消除此问题 |
| `FILE_MISSING` | file_status=missing | 登记原件未取得原因；只登记材料，不安排解析 |
| `SOURCE_UNKNOWN` | 材料 source_url/source_record_ref 都空，或公告 source_url 为空 | 登记来源缺失；材料来源未知时不发布向量 |
| `TYPE_UNCONFIRMED` | document_type=unknown | 待核定材料类型，不发布为已分类材料 |
| `PROGRAM_OVERVIEW_MISSING` | 项目没有 confirmed about/applies_to 关联、具有可用原件的 program_overview | 区分“项目已登记”和“介绍正文已准备” |
| `NOTICE_BODY_MISSING` | 公告没有已确认 body 关系且具有可用原件的 notice 材料 | 区分“公告记录存在”和“公告说明已准备” |

“可用原件”指 included 文件通过校验，或 reuse 成功找到已保存原件。已知附件下载失败也必须在 documents.csv 登记，保留与公告的关系，FILE_MISSING 说明下载失败、无权限或链接失效等具体原因。

没有 FAQ 记录不自动等于缺失：并非每个项目都会发布 FAQ。已经从来源发现某份 FAQ 但未取得文件时，按 documents.csv + FILE_MISSING 登记。

**格式错误单独处理：** 关系引用不存在的项目、公告或材料，重复 ID／唯一业务组合，缺必填字段，included 路径不存在，reuse 找不到历史原件，非法替代关系，未知 schema_version，均为导入错误。`files/` 内普通文件集合必须与本包 included.file_path 集合完全相同；任何未登记文件也按格式错误拒收。脚本输出具体 CSV、行号和错误原因，整个包保持未接收，修正后重新交付。缺失业务关系可以登记为 open；引用一个不存在的对象不能用 open 问题掩盖。

对于文件已经到手但无法判断来自哪个公告：保留 origin_type=notice_attachment、原文件与来源线索，不填写虚构 notice_key，登记 ATTACHMENT_WITHOUT_NOTICE。准备人员无法判断是否来自公告时 origin_type=unknown，登记 DOCUMENT_WITHOUT_PARENT，继续排查。

## 7. 解析、索引与接收结果

开发者按以下顺序处理，准备人员可据此自查：

1. 校验 ZIP 路径、schema_version、表头、ID、文件与引用；读取所有累计清单，核对是否保留前一包登记的对象与关系。若 document_id 已在知识库存在，须属于当前交付链和目标知识库，否则整包报告 ID 冲突；不得覆盖其他文档。
2. 重新计算 §6 的缺失项，合并问题清单；已解决问题要同时验证缺失条件消失。accepted 仅关闭排查工作，不产生虚构关系。
3. 保存清单与原件，登记本包已接收。资料登记成功与解析完成分别报告；接收失败不触发解析，已存的中间原件不能成为检索结果。
4. 在指定知识库按包内 document_id 创建或复用文档；仅对有原件、类型已明确、来源可追溯且没有 DOCUMENT_WITHOUT_PARENT 的材料安排解析。尚无公告的项目介绍可解析；尚无项目的公告及其已确认附件可按公告范围解析。创建时再次检查 ID 归属，处理校验后发生的并发冲突；冲突文档不覆盖、不发布，处理报告登记失败原因。
5. 公告附件如果仍有 ATTACHMENT_WITHOUT_NOTICE，保留待核定，即使它已经有项目候选也不能作为已确认附件发布。ZIP 容器仅存档，里面的实际文件单独解析。
6. 解析保留页码／章节等 source_locator。对有局部项目范围的材料，只有解析器已定位该范围才写对应内容的 program_nids；无法定位时记录处理失败原因，保留材料，不能把该项目 ID 赋给整篇。
7. 写入向量及 metadata，按实际结果返回每份材料的 document_id、解析状态、索引状态和失败原因。解析失败可以单独重试，无需再次接收整个包。

向量 metadata 使用现有 knowledge_base_id/document_id/向量记录 ID，加 document_type、由材料—项目有效关系生成的 program_nids、由材料—公告 confirmed body/attachment 关系生成的来源公告身份及 source_locator。SAM notice_ids 使用 source_notice_id；其他来源另带 source_system，不混入 SAM ID。仅引用、仅提及和候选关系不进入这些过滤数组。空数组保持空，查询不得把“指定对象无材料”解释成取消过滤。

原始材料与来源版本保留，全文内容是否分段由解析方案决定；本交付约定不要求把 FAQ 分解为单独问题。

接收报告至少给出：本包状态；项目、公告、材料数量；三个必查问题的对象 ID 清单与 open/accepted 数量；新增 open 项；格式错误及行号；included/reuse/missing 数量。后续处理报告单列解析／索引结果，不将“包已接收”写成“已可检索”。报告是导入器输出，不要求准备人员手填第二份统计清单。

## 8. 重复交付、补充与更正

- 同一 package_id 重试只返回已有接收状态；包内容不可修改。修正内容后生成新 package_id，previous_package_id 仍指向上一个**已接收**包。
- 每条交付链串行接收：previous_package_id 必须等于该链最后已接收包。首次为空；尚未完成的同包重试继续原任务。并发的不同后继包保留一个已接收结果，另一包重新整理后再交付。
- 每个新包仍包含完整累计清单。前次交付过的实体、材料、关系和问题行不能直接删除。同一关系组合直接更新 status、证据；端点、relation_type 或 scope_locator 变化时，将旧组合标为 rejected，再新增正确组合。
- included 的原件保存后，下次以同 document_id、file_status=reuse 引用。reuse 必须在当前交付链的已接收历史中有可读取的原件。新导入环境首次接收该链时需要 included 全部已取得原件，不能依赖未知历史包。
- missing 后补齐同一来源版本文件，沿用 document_id，改 included。若只能取得新版文件，旧版继续 missing，新版另建 document_id；不要把新版当作旧版补齐。
- 同 document_id 的原件不可替换。来源内容变化建立新材料；发现原件对应的标题／类型标错，可更正 metadata，但需重算受影响的索引。来源版本组与 supersedes 关系按证据更正，不按下载时间自动判定。
- 文本不变、只补关系时更新受影响向量的过滤 metadata，无需重新计算 embedding。撤销关系时要移除相应过滤 ID，并重新判定材料是否仍满足发布条件；无法同步时暂时禁用该材料的检索，不能保留旧关系继续返回。
- supersedes 表达来源替代事实，不自动删除旧版本。历史材料继续保存；工具按版本选择检索范围，不能默认所有文件同时代表当前要求。

三项必查关系始终在累计清单上计算，不能只检查本包新增的文件。这样补交一份 FAQ 或一条关系时，不会把其他项目误判为缺失。

## 9. 办公室、Award 与其他后续资料

以后增加办公室／Award 时，可发布新 schema_version，增加对应实体与关系清单，继续使用现有 document_id、program_nid 和来源身份。旧文件与旧项目／公告关联无需重新编号，未变文本无需重新 embedding。

当前不添加空的办公室、预算和合同表，也不允许把这些 ID 临时塞进 program_nid 或 notice_key。将来的 Award 使用来源命名空间与完整来源键，不能以短合同号作为唯一身份。v1.0 导入器遇到新 schema_version 明确提示升级，不能静默丢弃新增关系。

## 10. 按真实业务情况验收格式

| 场景 | 预期结果 |
| --- | --- |
| 一个项目关联两个公告；一条公告关联两个项目 | 对象各一行，关系多行，原文件不复制 |
| 项目有官网 FAQ、没有公告 | PROGRAM_WITHOUT_NOTICE 保留；FAQ 有来源及已确认项目关系时可解析 |
| 公告未关联项目，但有附件 | NOTICE_WITHOUT_PROGRAM 保留；附件有 confirmed 公告关系可按公告范围解析 |
| 原件已知是公告附件，所属公告未知 | 登记 ATTACHMENT_WITHOUT_NOTICE，保留原件待核定 |
| 附件已找到公告，下载失败 | 保留材料与附件关系，file_status=missing，登记 FILE_MISSING |
| 仅提及其他项目或仅有匹配候选 | 不生成该项目的过滤 ID，不消除项目／公告关联缺失 |
| 一份多项目文件只有部分章节属于目标项目 | 记录局部范围；无法定位时不把目标项目 ID 扩到全文 |
| 后续只补关系或补原件 | 同 document_id，不创建重复资料；受影响缺失项更新 |
| 官方 FAQ 发布新版 | 新 document_id、相同 family；有明确依据才填写 supersedes |
| 压缩包只带已有关联的项目／公告 | 数据准备阶段判定漏导；不能据此报告“零缺失” |
| 来源目录有附件，但 documents.csv 漏登记 | 准备阶段逐项核对发现遗漏，补登记材料及公告关系，未下载也登记 missing |
| 文件已经放进 files/，但没有 included 行 | 格式校验拒收并列出文件路径 |
| 公告附件目录无法读取 | 登记 ATTACHMENT_INVENTORY_UNCHECKED；不报告附件完整 |

## 11. 与现有后端的连接依据

目标代码库：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，2026-09-30 只读核对 HEAD `71f14169566366534d683a172ab5dbf35370fca8`，工作树干净。

- 项目与公告沿用 `darpa_program.nid`、`sam_opportunity.sam_unique_id`，业务关系参考既有 `darpa_program_sam_mapping`。来源与正文位置见同目录上级的 2026-09-30 材料盘点。
- `app/modules/knowledge/persistence/models.py:114` 的 KnowledgeDocumentModel 使用 knowledges、UUID 主键与 metadata；原件复用 resources/resource_bindings，不新增交付专用附件主表。
- 包内 document_type 是材料内容标签，保存到文档 metadata.document_type，保持 knowledges.type 的既有用途；FAQ 原文件走普通文件解析，不因该标签自动进入逐条问答导入流程。
- `app/modules/knowledge/management/repository.py:449` 的 create_document 当前自动生成 ID，需扩展为导入时可传入 document_id 并沿用，普通创建仍可自动生成。该方法检查知识库存在，登记文档、资源绑定和审计；HTTP 入口在 knowledge/router.py 通过 require_knowledge_super_admin 授权。导入命令须在调用 repository 前完成相应授权检查。
- 项目—SAM 公告复用既有映射。program_document_mapping、notice_document_mapping 是此前《DARPA 全域关系模型、表结构与字段来源》§6 提出的资料关系结构，尚未实施（源文件：research/darpa/2026-09-28-relational-model-and-field-dictionary.md）。带 Grants 来源的关系不能直接写入 SAM 外键。
- 本次不执行 DDL 或后端改造。接收状态、document_id 幂等登记、缺失报告、批量接收后再解析、业务 metadata 的索引写入与撤销，仍需在开发导入器时实现；不能把本模板当作后端已支持的上传格式。
