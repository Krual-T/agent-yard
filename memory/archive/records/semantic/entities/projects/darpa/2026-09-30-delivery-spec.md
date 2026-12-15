---
type: Research Record
title: "DARPA 资料交付约定与后端接入"
description: "研究记录：DARPA 资料交付约定与后端接入；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-09-30-delivery-spec.md"
    author: project:lifekernel
---

# DARPA 资料交付约定与后端接入

2026-09-30。面向数据准备人员和导入脚本开发者。[交付 README](s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa) 是目录、字段来源、ID 和校验规则的统一入口；本文保留数据依据和后端接入要求。当前仅实现本地预导出，完整导入、材料解析和向量业务过滤尚未实施。

## 数据范围与组织

项目取 darpa_program 全量；公告取 sam_opportunity.notice_type IN ('PS', 'SOL', 'SN', 'SS', 'SBIR_TOPIC', 'JA')。项目与公告分别导出，三张关系表表达已采用的关系。program 与 notice 均可独立存在，未关联在 warnings/ 生成提醒明细，不判错误或阻止解析。源关系引用不存在的记录时，登记 issues/关联记录不存在.csv。

材料类型为 program_page、notice_page、notice_attachment。项目介绍取 darpa_program.body 或官网原文；公告／课题正文取 sam_opportunity.award_description 或来源页面，保存 UTF-8 Markdown；附件以现有实际文件为准。用户确认附件目前以文件形式存放，尚未按这套材料模型入库，公告关联存在于文件目录或配套记录中。附件登记和归属准备应扫描这些文件，与 notices.csv 核对，不能假定已有可靠附件入库表。

项目官网独立文件、办公室、预算和合同留待后续扩展。FAQ 若为公告附件，按完整文件解析；不拆为问题清单。

| 文件 | 内容 |
| --- | --- |
| programs.csv | program_nid,title,full_name,source_url |
| notices.csv | notice_key,notice_number,title,notice_type,source_url |
| documents.csv | document_id,title,document_type,source_url |
| program_notice_links.csv | program_nid,notice_key |
| document_program_links.csv | document_id,program_nid |
| document_notice_links.csv | document_id,notice_key |
| issues/*.csv | 按问题类型分文件，统一 entity_type,entity_id,status,details,owner |
| warnings/项目未关联公告.csv | program_nid,title,details；未关联公告的项目提醒 |
| warnings/公告未关联项目.csv | notice_key,title,notice_type,details；未关联项目的公告提醒 |

业务表共六张、19 列。issues/ 包含关联记录不存在、项目介绍缺失、公告正文缺失三种 CSV，具体触发规则和状态见 README 第 5 节。文件名表达问题类型，每文件以 (entity_type,entity_id) 唯一。源字段缺失在 README 统计，具体待补项由预演列出，补齐后更新完整主表中的原行。空表保留表头，但准备工作未执行时不能把空表当作已检查且零问题。

warnings/ 两张 CSV 由主清单与关系表生成，引用主清单中的字段，details 写明缺关联情况；每次导出重新计算，不设处理状态，不作为关系同步依据。提醒不计入问题数，不阻止解析入库。

## 数据库来源与身份

已核实资料见[材料盘点](/episodic/2026/09/30/investigations/darpa/2026-09-30-material-inventory.md)、[全域实体字典](/semantic/entities/projects/darpa/2026-09-28-relational-model-and-field-dictionary.md)和[六类导出快照](/episodic/2026/09/30/investigations/darpa/2026-09-30-six-type-export.md)。目标后端为 fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend，核实基线 71f14169566366534d683a172ab5dbf35370fca8。

- program_nid 保留 darpa_program.nid，不能用内部 id 替换。
- sam_opportunity 混存多类记录，notice_type 是本次筛选依据。SBIR_TOPIC 的课题编号直接取 funding_opportunity_id，未在本次解析网页或附件提取。
- notice_key 对 SBIR_TOPIC 为 sbir_topic: 加 sam_unique_id 原值，其余五类为 sam: 加原值。回查时去掉第一个冒号之前的命名空间，保留后面的完整数据库 ID；SBIR 数据库 ID 不宣称为官网原生 ID。
- darpa_program_sam_mapping.program_nid/sam_id 提供项目—公告关系，直接采用两端存在且符合范围的记录；按 sam_id 查到公告类型后采用相同前缀规则。
- document_id 用 Python 标准库 uuid 的 str(uuid.uuid4()) 生成，材料、目录、关系与 knowledges.id 沿用同一 ID。
- sam_opportunity.attachments_json.files[] 中已查到文件名／链接等线索，但不能证明现有文件全部登记、已入库或完整可得。sam_opportunity.file_urls.html_url 只是页面入口。

SBIR 同编号多来源记录保留各自 notice_key。公告编号不做唯一键，也不据此自动合并；核实为同一原件时，一份材料可以关联多个公告。

## 文件与关系处理

准备脚本从项目记录、公告记录、实际附件三个入口生成材料类型。正文直接取得所属对象 ID；附件按现有目录中的公告标识与主清单核对。旧目录命名规则尚未实读，实施时按真实格式确定提取方式。仅有公告编号且出现多条候选时不能任意选择；预演报告原文件路径、候选 ID 及原因，原件保留在准备目录，核定归属后进入正式材料清单。

首次只登记已经取得的原件；缺正文时在正文缺失表登记项目／公告 ID。数据库字段为空与最终未取得材料是两种状态，后者在完成该对象的材料准备后判断。当前尚未执行正文准备和附件目录扫描，附件无法归属及最终正文缺失数量均未统计。

导入预演核对固定表头、ID、枚举、文件与关系。类型为空或非三值、主键／组合重复、悬空引用、材料缺所属 ID、未登记文件、目录与关系冲突等结构错误在写入前报错。文件读取失败、零字节或清单记录在本次和历史接收处均无原件时预演报错，不按数据库字段猜测文件存在。

同一原件只存一份，可以有多个已核定关系。官方 ZIP 父容器存档，成员独立登记并解析；展开检查路径越界和符号链接。解析失败按 document_id 报告，可逐文件重试。

## 检查脚本实现细节

检查阶段只读，不写入目标数据库。错误输出文件名、行号、字段、原值和原因；文件错误输出具体路径。准备期间可保留 open 问题，正式交付按 README checklist 验收。脚本结果与人工排查结论汇总为预演报告，写明检查的文件目录和公告范围、发现的问题及处理结果；已记录在 issues 的问题引用对应 CSV 和对象 ID 即可。

| 检查 | 实现要求 |
| --- | --- |
| 目录和表头 | 六张业务 CSV、三张 issues CSV、两张 warnings CSV 均存在；列名、顺序、列数与约定一致；未知列或未知问题文件报错 |
| 路径安全 | 拒绝绝对路径、越界路径、符号链接和重复 ZIP 条目。编码后的 ID 只作为一个路径段，不把解码值直接拼接为路径 |
| ID 和类型 | ID 按 README 第 2 节校验；三张主表各自主键唯一，三张关系表各自两端组合唯一，所有引用存在。document_type 为约定三值；问题对象类型、状态及文件适用对象匹配 |
| 网址 | 非空 URL 必须是有主机名的绝对 http/https 地址，且没有未编码空白。按字段约定识别缺失；网页材料的 documents.source_url 可留空并回查主表。暂时无法访问单独报告，不算格式错误 |
| 材料归属 | program_page 有项目关系；notice_page 和 notice_attachment 有公告关系。document_notice_links 只连接后两种材料；目录父级 ID 必须出现在该材料对应的关系表中 |
| 文件与历史原件 | 每个 document_id 至多一个原件目录，目录内恰好一个普通文件且已登记；本次无文件时，必须能确认目标系统已接收同一原件。两处均无文件、零字节或不可读时报错。复用的权限和覆盖限制见后端接入要求第 2 项 |
| 公告正文 | notice_page 使用 UTF-8 .md；内容转换完整性由准备人员确认，不能只更改扩展名 |
| 问题记录 | 每文件的 (entity_type,entity_id) 唯一，details 非空；正式交付时 owner 非空、open 为零。resolved 的修正可验证，accepted 有原因、影响及验收人确认；同一行涉及多条源关系时逐条给出结论 |
| 汇总一致性 | README 的范围和数量与 CSV 一致，warnings 由最终主表和关系重新计算。已接受的正文缺失可以交付；不能用附件充当已取得的公告正文 |

材料同时有项目和公告关系时，对每个直接关联项目，检查能否经该材料的至少一条公告关系在 program_notice_links 中找到对应关系。找不到时报告具体 ID，由准备人员修正；不自动补边或把公告的全部关联项目复制给材料。例如公告 N 关联 P1、P2，附件 D 只讲 P1，D→N、D→P1、P1→N、P2→N 即可，不要求 D→P2。材料表为空时，即使引用检查没有报错，也不能判定正文和附件已准备完成。

## 最终验收边界

数据准备人员按 README 末尾的“数据准备与交付 checklist”逐项完成，开发者按本文实现检查脚本。先处理已发现的问题，逐个项目和公告准备正文，再逐公告确认附件列表、下载文件并整理归属。没有附件是正常情况，来源无法访问不能当作没有附件；无法取得的文件在预演报告中按公告 ID、附件名称、来源及原因说明，由验收人确认。项目—公告关系直接采用数据库现有关系。项目或公告缺正文时必须有 accepted 的对应 issue；所有 issue 的 open 数为零，责任人与排查结论完整，accepted 由验收人确认。

项目可以只交付介绍材料，公告可以只交付正文和附件。当前材料尚未准备，数据准备人员需完成 checklist；解析和向量查询由开发侧在数据准备验收后验证。

## 后端接入要求

1. **复用知识库身份和原件存储。** knowledges.id 用作 document_id，原件复用 resources/resource_bindings。现有 management/repository.py 的 create_document 自动生成 ID，导入时需支持传入交付 UUID，普通创建仍自动生成。导入入口负责知识库权限，当前 HTTP 授权位于 knowledge/router.py。
2. **保护已接收原件。** 仅在目标知识库内有本任务接收依据时复用 document_id。其他知识库／其他归属冲突报错，同 ID 不同内容不覆盖；内容变化分配新 ID。后续累计清单可以引用历史已接收原件，本次只提供新增或补齐的文件。
3. **同步明确采用的关系。** 三张 links 为本任务完整关系集合，导入前展示与已接收关系的增删差异，操作者确认后原子同步。取消或失败保留旧关系；空表也必须确认撤销差异，其他任务不受影响。主记录和原件不因清单缺行删除，旧清单倒序提交同样需确认差异。
4. **保留排查结果。** issues/ 中每文件按对象唯一组合接收状态和结论；缺少历史问题行不表示已经解决。可计算条件与 resolved 声明矛盾时输出预演错误或待核查结果，不能静默当作通过。accepted 必须有依据；原有问题只因排查结论或实际条件变化更新。
5. **写入向量业务范围。** document_type 是 metadata 标签，不替代 knowledges.type。program_nids 取 document_program_links，notice_ids 取 document_notice_links，并保留完整 notice_key。同文档 chunk 继承文档级 ID；解析器生成页码和章节，不在准备阶段填写 chunk 定位字段。
6. **支持独立项目和公告检索。** 项目介绍可只有 program_nids；无项目关联的公告及附件可只有 notice_ids。工具允许直接搜索公告／课题，确定范围后按相应 ID 过滤。显式空查询范围返回无材料，不能取消范围过滤。
7. **关系更正无需重新 embedding。** 文本不变时只更新向量过滤 metadata，撤销关系则移除对应 ID。同步失败时暂停该文档检索，避免继续使用旧归属。项目—公告关系用于导航，不把项目的所有公告无差别传播给材料。

接收报告区分结构错误、清单和原件接收、问题登记；解析和索引另报结果。现有六类预导出已检查快照转换、数量、唯一性与引用；材料准备尚未执行。后续实体扩展时同步修改双方格式约定和脚本，当前不预建未来实体表。

解析入库后核对每个应解析的 document_id：有成功结果或逐件失败说明；向量中的 document_id、document_type、program_nids、notice_ids 与最终 CSV 一致，所有 chunk 继承文档级 ID。用项目介绍、公告正文、附件、一对多关系及独立公告样例验证按 ID 查询的结果范围，显式空范围应返回空结果。关系更正后检查旧过滤 ID 已移除、新 ID 已生效，正文不变时无需重算 embedding。
