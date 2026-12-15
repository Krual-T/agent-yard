---
type: Research Record
title: "DARPA 本地接收、附件来源和处理进度讨论稿"
description: "研究记录：DARPA 本地接收、附件来源和处理进度讨论稿；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-local-ingestion-and-progress-proposal.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# DARPA 本地接收、附件来源和处理进度讨论稿

2026-10-11 起草，2026-10-12 更新。用户希望明确 ZIP 原件放置、文档 metadata、本地直接调用后端能力，以及整包处理进度的展示。用户已授权 `_archives` 校验和资料整理；metadata 明确指将来随文档分段进入向量数据库、供检索使用的属性，并要求考虑其他知识库的不同字段。metadata、接收复用和进度部分仍为讨论建议，未实施迁移；服务保持关闭，未正式导入。

代码基线为开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `f993afc`、原有 7 份分页暂存变更及本轮归档校验改动；前端读取同级 `frontend/components/knowledge/`。

## 1. 当前目录与建议位置

开发机后端下，当前准备资料与知识库存储分开：

| 相对后端的路径 | 当前用途 |
| --- | --- |
| `data/knowledge/deliveries/2026-10-09-fanhaoliang/DARPA实际数据交付_2026-10-09/` | 解出的交付原包 |
| `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-20261010/` | 之前准备包，包含原 ZIP 和已有独立成员 |
| `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011/` | 当前待导入包；成员各有独立 ID、包名前缀；清单共 13,922 份文档 |
| `data/knowledge/deliveries/2026-10-09-fanhaoliang/inspection-20261010/` | 检查结果、ZIP 成员与 ID 对照、问题记录 |
| `data/knowledge/objects/` | 应用接收后的永久原件及解析资源；物理路径采用知识库 ID／resource handle／文件名 |

新准备包内部保留 `programs/`、`notices/`、三张实体清单、三张关系清单、`issues/`、`warnings/` 和 README。公告附件现有结构为 `notices/sam/<公告ID>/attachments/<文档UUID>/<文件名>`。

新准备包各公告的 `attachments/_archives/<压缩包UUID>/<原ZIP名称>` 已放入 517 份 ZIP 原件，共 866,834,233 字节，与旧准备包逐字节一致。独立成员继续保留自己的位置和 UUID，旧交付材料保留。

包根新增可选 `archives.csv`，列为 `archive_id,notice_key,relative_path`。校验要求小写 UUID4、与文档 ID 分离、公告存在、路径符合该公告的归档目录、原件为安全普通 ZIP 文件。归档不列入 `documents.csv`，不生成文档或解析任务，其他未登记文件仍报错。`inspection-20261010/zip-members-archived-20261012.csv` 在既有成员对应表上补充归档相对路径，覆盖一包多成员、同一成员多包及嵌套包来源。两个零字节成员仍记录问题，不计作有效待解析文档。

如果用户指系统统一资源目录，则需通过现有存储与资源登记处理，手工放入 `objects/` 不会自动成为可下载附件。当前知识库永久资源与 Agent 会话附件有不同生命周期，不将原 ZIP 放进会话临时附件。

## 2. 文档 metadata、向量过滤与关系数据库

当前 `POST /api/knowledge-bases/{knowledge_base_id}/documents/upload` 以 multipart 接收 `file`、`title`、`file_name`、`folder_path`、`channel`、JSON 字符串 `custom_metadata`，返回 HTTP 202。202 表示接收并安排处理，处理完成另查文档状态。

`custom_metadata` 当前保存到文档。DARPA 项目／公告归属由导入 CSV 生成，进入内部 `metadata`；目录展示及检索过滤读取内部 `document_type`、`program_nids`、`notice_ids`。单纯把同名字段放进 `custom_metadata` 不会建立归属。

用户所说的 metadata 是每份文档的检索属性；生成分段时，允许过滤的属性复制到该文档的全部相关向量记录，作为过滤条件使用。属性本身不需要另做 embedding。关系数据库保存权威值，ES 保存可以重新生成的查询副本。

建议以知识库为单位定义字段名、类型、是否必需及是否允许过滤。DARPA 定义 `document_type`、`program_nids`、`notice_ids`；其他知识库可以定义自己的分类和关联 ID。通用接收服务按所属知识库定义校验业务 metadata，系统维护 `knowledge_base_id`、`document_id`、`chunk_id`、处理状态及内部批次字段。DARPA 接收适配负责从 CSV 生成字段值、核验项目与公告存在及归属规则。

关系数据库的记录安排：

| 数据 | 存放与用途 |
| --- | --- |
| 知识库及其字段定义 | `knowledge_bases` 已有，需扩展字段定义的持久化；当前没有 metadata_schema 配置，具体迁移尚未实施 |
| 文档及其完整业务 metadata | `knowledges.custom_metadata` 保存经所属知识库字段定义校验的业务属性，`knowledges.metadata` 保留内部处理信息；DARPA 现有业务属性的存量值及读取位置须随实施统一调整，避免两列长期保存同一业务属性 |
| 知识库→文档→分段 | 现有 `knowledges.knowledge_base_id`、`chunks.knowledge_id` 等外键保留 |
| 文档→原件／解析资源 | 复用 `resources`、`resource_bindings`；处理阶段沿用已有 spans 和状态 |
| 文档→项目／公告 | 当前归属保存在文档 metadata 数组，项目、公告及项目公告关系已有业务表；本次不新增重复权威关系表 |
| ZIP→独立成员 | 当前只有准备目录中的 CSV。若应用要展示来源，可在文档 JSONB 保存 `archive_sources` 数组，每项含 archive_id、archive_name、member_path；尚未接入数据库 |
| 项目／公告其他展示字段 | 按业务 ID 从业务数据库查询，向量记录只携带过滤所需字段及关联 ID |

ZIP 原件相对路径保留在准备包对应表；不要把开发机绝对文件路径作为 API 的可访问下载地址。应用内若要提供“下载来源 ZIP”，需要注册资源并建立有效资源绑定，不能只保存一个本地路径后声称可下载。本次知识库 UI 仍按独立文档展示，不增加文档到文档的 ZIP 树。现有整包接收把 custom_metadata 写为 `{}`，CSV 额外列又会被忽略，因此来源对应表需要由本地接收入口明确读取、按文档 ID 合并，才能把 archive_sources 入库；当前尚未实现。

HTTP 和本地 CLI 共用按知识库定义校验的业务 metadata 参数，DARPA 字段通过该参数传递。检索入口使用字段过滤条件，服务核验所属库、字段和类型后转换为 ES 查询。必须在选取 top-k 之前限制范围；检索后按 ID 查库适合补齐展示信息，事后过滤无法补回此前漏掉的候选。清单 UUID 的现有消费者为本地 CLI，HTTP 继续由服务生成 ID；底层 `repository.create_document` 已支持可选 `document_id`，不需要新增 ID 表。

当前 ES 写入白名单包含 `document_type`、`program_nids`、`notice_ids`；检索请求仅支持后两项归属过滤，尚未提供通用业务属性过滤。普通 custom_metadata 不会自动进入 ES。共享索引 `darpa_knowledge_chunks` 也不能直接接受任意动态类型，同名字段会共享 mapping。字段通用化需要同时处理上传、整包接收、普通分段、摘要、图片、单段重索引和检索入口，不能只改上传表单。

ES 物理字段方案须在实施前按实际版本验证：当前的 ID／类别过滤可以使用 keyword 语义；[flattened 官方说明](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/flattened)允许任意键且只占一个 mapping 字段，但普通叶子值按 keyword 处理，范围比较遵循字符串顺序，不能承诺数值和日期范围语义。这里先确定每库字段定义、SQL 权威值和 ES 查询副本的职责；尚未选定适用于后续数值／日期需求的物理映射，也没有执行索引迁移。

本轮确定接收时的业务属性保存与检索传播。现有重索引会重新生成 embedding；仅修改属性而保留向量的同步能力尚未实现，不能直接以现有分段索引状态认定其完成。字段定义变更若影响现有值或 mapping，实施前需要专门的数据校验与索引迁移方案。

2026-10-12 独立审阅已实读目标仓库并通过上述职责讨论；结论不包含通用 metadata 的实现、迁移或数值／日期索引映射验收。

## 3. 网络上传和本地调用

当前两条路径已经共用文档处理与数据库底层登记，但接收入口不同：

```mermaid
flowchart LR
  A[浏览器文件与表单] --> B[HTTP 上传路由]
  B --> C[ingest_uploaded_document]
  C --> D[单文档登记和任务投递]
  E[开发机文件与 CSV] --> F[ingestion.accept]
  F --> G[整包登记]
  D --> H[process_document 与后处理]
  G --> H
```

本地脚本可以直接调用 Python 业务服务，无需启动 HTTP 服务或把服务器文件通过 HTTP 回传。当前整包 CLI 已这样工作。直接调用 FastAPI 路由函数会要求 Request、依赖注入和上传对象，不宜作为本地导入入口。

建议保持 HTTP 和本地 CLI 两个入口，在已有模块内复用文件检测、流式存储、业务字段校验与处理函数。API 用上传流；CLI 用本地文件流并携带清单 UUID。保留单文件与整包各自的事务边界：现有整包 `accept_delivery` 在一次事务中登记所有文档，并通过 `_insert_document` 创建资源绑定、审计记录；不能改成循环调用会逐文件提交、自动投递的上传函数而悄悄失去整包语义。

文件接收与开始处理是两个明确动作。当前 CLI `--accept-only` 已能只接收，`process` 才开始处理。未来 API 可复用接收能力，按入口约定在提交成功后投递已有 Celery 任务。服务关闭时本地接收仍需要 PostgreSQL 与存储可用；本地直接处理还需要模型、解析服务、ES 等依赖。共享业务函数只能消除 HTTP 传输，不能消除这些依赖。

原件由接收服务写入永久对象存储并登记资源，后续解析读取永久原件；准备包移动不会使已接收文档丢失。本地整包接收沿用清单 UUID；结果不确定时查询原 UUID 或以同一完整包重试，保持当前内容、归属或名称不一致即拒绝的行为。普通 HTTP 上传当前没有响应丢失后的幂等重传保证，不能将整包重试语义外推到 HTTP 上传。

接收成功与任务投递成功需要分别判定。若数据库提交后投递失败，应保留已接收文档，并支持按 ID 重新投递。当前 `claim_document_processing` 允许 processing 文档再次领取，事务行锁在领取结束后释放，不能防止处理过程重叠。按 ID 重新投递属于待实现的恢复能力，实施时须同时解决重复执行与中断恢复。

## 4. 进度如何展示

用户所说“思考进度”指让助手思考处理进度设计。本方案不增加模型内部思考展示。

| 展示位置 | 显示内容 |
| --- | --- |
| 整批顶部 | 该批次已接收的独立文档总数、等待数、处理中数、成功数、最终失败数；开始时间与最近推进时间；ZIP 归档与无效成员另列准备统计 |
| 分页材料列表 | 当前阶段、阶段已运行时间；排队／退避／失败原因；失败筛选 |
| 文档处理详情 | 解析→分段→图片→向量化与索引→摘要，各阶段开始结束与耗时；图片或分段批次的已完成／总数；重试次数、下次重试时间、安全错误详情；沿用已有 indexing span 展示向量化和索引的内部进度 |

批次结束比例为成功数与最终失败数之和除以已接收独立文档总数，成功率单独显示；暂时退避仍算处理中，准备阶段归档 ZIP、空成员不进入分母。启用摘要时，摘要完成后才计处理成功。整包接收采用一次事务，已接收数不显示成逐文件提交的实时进度。单份文档不为各阶段虚构固定百分比；解析器没有页级进度时显示阶段和耗时，图片与分段总量已知后显示真实计数。

复用 `KnowledgeProcessingSpanModel` 及其 metadata。阶段内补充完成数、总数、最近活动时间和重试信息，更新频率合并到约每 1–2 秒或阶段结束，错误即时记录。模型请求日志携带文档 ID、阶段、尝试次数和供应商 request_id；数据库记录阶段进度及最近错误，不为每段输出追加记录。

前端每约 3 秒查询批次聚合、当前可见页与打开文档详情；上次请求结束后再安排下一次，有处理活动才持续轮询。批次统计使用数据库聚合，不能调用返回全部文档的现有 CLI status 后当作轻量进度接口。旧分页逻辑继续按展开和页码读取。

活动中断只能标记“超过预期时间无更新”，不能单凭没有进度判定失败。模型限流显示退避及重试次数，ES 只读等全局故障显示批次暂停原因并停止领取新材料。现有文档状态和处理 span 可保存文档级状态；自动暂停控制的具体持久化与恢复机制应在实施前确定，本稿不把它写作已有功能。

## 5. 验证要求与范围

后续实现要验证：同一材料分别从 HTTP 与本地入口接收时，归属、资源绑定和处理结果一致；CLI 沿用清单 UUID 重试可识别已接收结果，内容／归属冲突明确拒绝；整包中途失败符合原事务边界；提交后投递失败可恢复；处理中重复投递不会并行执行；准备目录的 ZIP 原件不会进入解析队列；临时限流在预算内退避、永久错误及时终止；整批统计与分页详情一致，失败不能被计为成功。

模型请求级重试与结构化错误建议沿用上一份[代码核对](/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md#服务与重试进度核对)，应在 CLI 和 Celery 共用处理路径实施。当前服务继续关闭，尚未运行上述新行为测试。

独立审阅核实了现有接收与校验路径。此稿按审阅裁决限定 HTTP 与 CLI 的 UUID／重复接收语义、修正批次统计范围、记录重复领取缺口，并复用已有 indexing span。2026-10-12 复审通过，结论仅针对讨论稿；归档位置仍取决于用户所指的附件目录，功能尚未实施或验收。
