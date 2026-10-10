# 范浩良 DARPA 交付包检查

2026-10-10。检查对象为范浩良当天北京时间 01:02 发送的后一份 `DARPA实际数据交付_2026-10-09.7z`。已在开发机完成解压和数据检查。已登记原件、身份与关系的基础结构可用。按本人要求，后端已支持按列名读取必需字段、忽略额外列并记录 warning；原目录仍有 1,072 条含空格来源 URL 和 226 个辅助文件被现有接收校验拒绝。完整来源覆盖尚未达到正式验收要求。

## 保存位置

开发机：`fayu-dev-tsk`。

- 原压缩包：`/home/tsk/downloads/darpa-20261010/DARPA实际数据交付_2026-10-09.7z`，3,267,913,026 字节。
- 解压目录：`/home/tsk/projects/darpa_fullstack/darpa_backend/data/knowledge/deliveries/2026-10-09-fanhaoliang/DARPA实际数据交付_2026-10-09/`。
- 本次报告和检查证据：上述交付批次父目录的 `inspection-20261010/`。
- 检查工作目录：后端 `.test-impact/darpa-delivery-audit-20261010/`，其中 `contract-view/` 仅用于按原约定校验，原件通过硬链接复用。

选择 `data/knowledge/deliveries/`，因为交付原件需要长期保留、重试和追溯；该位置由现有 `data/knowledge/` Git 忽略规则覆盖。解压保留完整目录和扩展字段，没有修改交付文件、数据库或知识库。本轮代码改动仅涉及 CSV 兼容读取、对应测试与接入文档。原件和检查证据均保存在开发机，LifeKernel 只保存本文与任务状态。

## 对照的交付约定

沿用 2026-09-30 的[准备说明](delivery-contract-v1/template/README.md)和[后端接入要求](2026-09-30-delivery-spec.md)。现有后端 `docs/darpa-delivery-ingestion.md` 及 `app/modules/knowledge/ingestion/package.py` 实现固定六张业务 CSV、三张 issues CSV、两张 warnings CSV、项目／公告原件目录的只读校验。

| 文件 | 原约定列数 | 本次根目录列数 | 实际行数 |
| --- | ---: | ---: | ---: |
| programs.csv | 4 | 31 | 825 |
| notices.csv | 5 | 60 | 4,909 |
| documents.csv | 4 | 21 | 14,433 |
| program_notice_links.csv | 2 | 9 | 2,276 |
| document_program_links.csv | 2 | 7 | 825 |
| document_notice_links.csv | 2 | 13 | 15,890 |

根目录使用扩展字段表，并带有 `audit/`、`db_source/`、`schema_reference/`。`schema_reference/` 的六张表符合原表头，已按记录完整多重集合逐表比对，与根目录相应核心字段全部一致。

本人明确要求 CSV 只读取需要的列，额外列输出 warning 日志，不阻止接收。开发机后端提交 `4462b14`、未 push，已按列名读取，允许调整顺序；额外列只进入 `ignored_columns` 提醒和 warning 日志，缺列、重名、空列名及行列数错误仍拒绝。专项 97 passed；提交门禁 769 passed、2 skipped、6 deselected。完整回归 `uv run python -m pytest -q tests` 为 1,046 passed、14 skipped、17 warnings，耗时 1,408.56 秒，退出码 0。测试后其他任务在远端 management／router 等文件形成新改动，本次没有整理或提交这些内容。

修改后的读取程序已直接检查本次原目录：六张业务表全部完整读取，对六份表各生成一条额外列提醒；剩余错误为 1,072 条 `invalid_url` 和 226 个 `unregistered_file`。后者属于 `audit/`、来源快照、兼容表等辅助材料，与 CSV 表头是独立限制。既有 `contract-view/` 检查副本仅包含约定表格与原件，其错误只有 URL；原包所有辅助材料继续保留。没有重复 ID、重复关系、悬空引用、缺原件、零字节原件、目录归属或正文格式错误。

## 原件与关系核对

| 内容 | 核对结果 |
| --- | --- |
| 项目介绍 | 825 份 |
| 公告正文 | 4,706 份 |
| 公告附件 | 8,902 份 |
| 原件合计 | 14,433 份，4,388,432,746 字节；与清单、`relative_path`、`file_bytes` 一一对应 |
| 包内全部普通文件 | 14,671 份；其余为说明、兼容表、来源快照和审计证据 |
| 同时关联多个公告的材料 | 2,260 份；保留一份原件与多条关系 |
| 项目直接关联 | 825 条，全部为项目介绍；公告及附件没有直接项目关系 |

825 份项目正文的文件文本与交付 `content` 完全一致；4,689 份公告正文完全一致，17 份由 HTML 转为 Markdown。项目和公告正文的 `content` 均与对应主表的 `body`／`award_description` 一致。转换文件已抽读，未逐段人工证明全部格式语义无损。

项目范围检索需要关注最后一项：现有向量范围取材料直接关系。按 `program_nids` 查询只能覆盖这些项目介绍；要查询相关公告和附件，应先经项目—公告关系取得公告范围。不能把公告关联的全部项目未经核定地复制到每份附件。

## 需要处理的问题

**1. 来源 URL：1,072 条含未编码空格，现有导入程序会拒绝接收。**

全部发生在材料来源链接中，域名均为 `darpa.oss-cn-beijing.aliyuncs.com`。现有代码在 `urlsplit` 后用 `any(char.isspace() for char in value)` 拒绝未编码空白，没有自动编码处理。2026-10-10 只读查询现有 `sam_opportunity` 表的 `file_urls`、`attachments_json`，1,072 条 URL 全部能找到原样记录；空格已存在于源数据库，交付没有新引入这批空格。

例如材料 `18f8a88a-6557-4f12-bb68-3c8d5245b3bf` 的路径包含 `Living Foundries`、`2 Sept 11`。HTTPX 将路径中的空格编码为 `%20` 后，真实 HEAD 请求返回 HTTP 200、`application/pdf`、215,851 字节，与交付文件大小一致。本次仅对这一条做可达性检查，不能外推全部链接当前在线。接收层可对路径中的空格规范编码，同时保留原交付值；不要删除空格或将整个 URL 的冒号、斜线一并编码。本轮没有修改 URL 校验或数据。完整明细保存于 `core-validation.json` 和 `invalid-urls.csv`。

**2. 两张 warnings 表各有一条过期提醒。**

- 未关联公告的项目应为 101 个，表内列出 102 个；多余项目为 `5469`。
- 未关联项目的公告应为 2,635 条，表内列出 2,636 条；多余公告为 `sam:4aebea40da4b41dd9d2a99b6b998ed69`。

这两条对应同一组对象：Surgical 项目（5469）与 `DARPA Surgical Competition (DSC) Industry Day` 公告。关系表已有 `mapping_id=10494`，创建于 2026-10-09 16:31:24；两张提醒表仍分别写“项目没有公告”和“公告没有项目”。因此是提醒清单未刷新，现有交付已经包含这组关联。没有漏列的未关联对象，按当前关系重新生成两张提醒表即可。独立项目和公告本身符合原约定。

**3. 正文覆盖有明确缺口。**

4,909 条公告中，203 条来源正文为空，没有登记虚构正文；对应 issues 标为 `accepted`。另外 11 份已登记正文的内容仅为 `*` 或 `No Description Provided`，无法提供有效公告全文检索。项目来源 URL 缺失 41 个、公告编号缺失 45 个，均为描述字段提醒。正文问题表另有 43 条 `resolved`，最终材料中能找到正文；关系问题表为 16 条 `resolved`、2 条 `accepted`，全部问题表没有 `open`。

issues 三表保留历史问题与处理结论，字段为 `entity_type,entity_id,status,details,owner`。`resolved` 表示记录声称问题已处理；`accepted` 表示缺口继续存在、接受其影响；`open` 表示尚未取得处理结论。没有 open 不代表资料完整。

关系问题的具体例子：项目 2119 的旧关联指向不存在的 SAM ID `55769cf6bacf8ea5a2d345c4b0a833c5`；提供方说明核查旧页后确认编号 DARPA-BAA-09-68、标题 Enabling Stress Resistance，与现有公告一致，且已有有效关系，所以标为 resolved。两条 accepted 分别涉及 Reefense（3536）和 AutoDIDACTS（4725），旧公告详情无法取得，也不能确认相似现行公告能够替代，因而没有生成该缺失端的关联。

203 条正文 accepted 记录的共同影响是：数据库正文为空，没有交付对应 `notice_page`，保留已有附件，检索不能覆盖缺失的公告正文。抽读记录还包含精确旧公告来源核查依据。包内填写了“少坤”、确认日期及处理理由；部分 details 同时保留“待少坤逐项验收”和“已确认保留空值”两种表述。它们是交付方提供的声明，本次不将其视为已独立核实的本人验收。

**4. 附件的来源覆盖尚不完整。**

对包内逐公告核查表重新计数：4,526 条公告标记官网清单已确认，36 条只有数据库清单线索，347 条清单未知，合计 4,909。资源核查表按公告 ID 与资源 ID 去重后为 76 对：59 对被标记官网已删除、6 对受控、1 对官网无文件、7 对公开活动资源尚未取得合格原件、3 对身份或归属待核定。

以上来源状态来自随包保存的 2026-10-09 核查记录；本次没有访问官网重新验证。它们不等于当前全部缺失文件的数量。交付包自己的 `audit/规范验收汇总.json` 也保留 `publishable=false`。已登记文件齐全与官网附件全量收齐需要分别判断。

## 文件可读性

- 4,937 份带 `.pdf` 后缀的文件全部通过 PyMuPDF 打开，共 89,264 页，没有发现密码要求、修复打开或无法打开的文件。另一个无后缀文件经后端内容识别确认为 24 页 PDF，也可打开；可识别 PDF 共 4,938 份。此次没有对全部页面运行 OCR 或图像完整性验收。
- DOCX、PPTX、XLSX 各抽读 3 份成功。文件类型探测存疑的另外 13 份 PPTX 均通过专用库打开。没有把全部 Office 文件的内容质量外推为已通过。
- 517 个 ZIP 共 1,991 个文件成员。1,989 个非空成员全部在同公告范围找到逐字节一致的独立登记原件；另外两个成员为零字节，分别是 `HR001119S0019-Amendment-02.pdf` 和 `Penta_Chart_Template.PPT`，包内待处理记录已说明对应精确资源缺失。它们未被伪装成有效独立材料。
- 1 份 `DARPAForm601.ifm` 为专用格式，现有解析器不支持；应保留原件并单独记录处理状态。

无后缀 PDF 的官网文件名已于 2026-10-10 实时核实：[SAM 资源清单接口](https://sam.gov/api/prod/opps/v3/opportunities/95d23533c3487b3eba4fd8b0761e0515/resources?api_key=null&excludeDeleted=false&withScanResult=false) 返回 HTTP 200。对应 resourceId=`d1488940ec968b9ffa1697a611e27fc0`，`name` 与 `uri` 均为 `baa_07_49_high_frequency_integrated_vacuum_electronics__hifive__`，没有 `.pdf`；`mimeType` 为 `.`，大小 152,638 字节，描述为 `DARPA BAA07-49 HiFIVE Amendment 2`。交付 PDF 第一页为同一修订、日期 2007-10-05、共 24 页。此轮验证了官网元信息，没有重新下载官网原件逐字节比较。

IFM 为旧版 Informed／FileNet 电子表单数据，IBM 将 `.ifm` 列为 Informed Data File／Desktop Form Data，见[官方版本说明](https://public.dhe.ibm.com/software/data/cm/filenet/fn2ibm_migration/ProductInfo/Products/FormsManager/ReleaseInformation/FormsManager4_2_0_ReleaseNotes.htm)。本件 4,096 字节，二进制内容可见姓名、出生地、国籍、签证、来访日期等字段，并引用 `DARPA60.itp`；包内没有 `.itp` 模板。支持完整内容读取需要兼容的 Informed／Desktop eForms 软件及适用模板，转换为 PDF 或标准数据后再接入现有解析流程。识别 `.ifm` 扩展名不代表能完整恢复版式和字段；当前没有验证过可用自动转换流程，本轮未新增解析器。

## 后续接收建议

组织包含六张业务表、原件、issues、warnings 的独立接收目录，原交付的来源证据与辅助文件保留作档案；业务表可以直接使用扩展字段版本。接收层的 URL 规范化尚未实施，两张 warnings 尚未刷新。203 条缺正文、11 条占位正文以及附件覆盖限制需带入接收说明。然后运行现有后端 `check` 和目标知识库 `plan`，再执行经授权的正式接收。

本次完成解压、数据检查与 CSV 兼容读取，未执行正式包导入、解析队列、embedding 或数据库修改。全量检索结果需在材料处理任务中验证。

## 可复核证据

证据目录为开发机批次目录下 `inspection-20261010/`。关键文件：

- `extraction.json`：归档大小、条目数和解压完成信息。
- `validation.json`：原目录直接运行现有校验器的输出。
- `core-validation.json`、`invalid-urls.csv`：按原约定字段校验后的实际错误。
- `audit-summary.json`、`original-file-inventory.csv`：表格、类型、身份、关系、原件路径及大小。
- `content-audit.json`：来源正文比对、全部 PDF 打开检查、代表性 Office 试读及覆盖统计。
- `gap-audit.json`：两张 warnings 差异、11 条占位正文、ZIP 成员逐字节匹配。
- `format-candidate-checks.json`：存疑 PPTX、无后缀 PDF、IFM 与导入字段长度检查。
- 同目录保留本次检查脚本；运行环境使用后端原 `.venv`，解压单独使用隔离的 py7zr 1.1.3，没有更改项目依赖。
