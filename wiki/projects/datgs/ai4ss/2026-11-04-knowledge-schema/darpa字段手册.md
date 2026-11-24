---
type: Research
title: DARPA 知识库数据库字段手册
description: 基于 DARPA 后端固定提交核对 14 张知识库表的全部 228 个字段、约束、读写流程及数据库外依赖
status: draft
tags: [AI4SS, DARPA, 知识库, 数据库, Schema]
generated:
  by: agent:jarvis
  at: 2026-11-04T14:26:23+08:00
sources:
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend?commit=2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: DARPA backend main 固定提交的 ORM、Alembic、仓储与服务源码
  - resource: /home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa
    title: 本次只读源码快照
---

# DARPA 知识库数据库字段手册

本手册覆盖 DARPA 后端提交 `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` 的知识库 schema：**14 张 PostgreSQL 表、228 个字段**，以及直接参与业务的 Elasticsearch、文件存储、Redis 和外部业务表。来源主机为 `fayu-dev-tsk`，仓库为 `/home/tsk/projects/darpa_fullstack/darpa_backend`，读取时分支为 `main`、工作区 clean。

证据来自固定提交的 ORM、Alembic 迁移和实际 repository/service 消费者。本次没有连接数据库、运行迁移或启动服务；因此本文描述源码定义及其迁移结果，已部署数据库是否执行到相应 revision 仍需以部署环境查询为准。正文源码链接指向本次本地只读快照，链接中的行号均属于上述提交。

## 1. 阅读约定与 schema 边界

字段表中的 `P` 是 SQLAlchemy `default`，`DB` 是 `server_default`；`—` 表示没有声明默认值。`dict()`、`list()` 表示每条记录创建新容器。`timestamptz` 对应 `DateTime(timezone=True)`。`Identity` 是 PostgreSQL identity 自增。全部 `id` 均为主键；UUID 主键同时声明 `P=generate_uuid()`、`DB=gen_random_uuid()`。普通字符串状态字段除明确列出的 CHECK 外，由应用校验。

所有 `updated_at` 的 ORM 定义均包含 `onupdate=func.now()`；这是 SQLAlchemy 在 UPDATE 时补充的表达式。迁移提供 `DEFAULT now()`，没有为这些列创建自动更新时间的数据库触发器。仓储通常还显式写入 UTC `now`。直接执行 SQL 时，应自行写入 `updated_at`。

本 schema 没有 `tenant_id`、`workspace_id`、独立 embedding 表或独立 Wiki 关系表。知识主体用 UUID，用户主体沿用 DARPA 的整数 `user_account.id`；多态标识如 `actor_id`、`owner_id`、`scope_id` 使用字符串，通常没有外键。资料目录保存在 `knowledges.folder_path`，Wiki 目录保存在 `wiki_folders`，二者各自维护。

| 表 | 字段数 | 一条记录代表什么 | 主要写入入口 | 主要读取入口 |
| --- | ---: | --- | --- | --- |
| `knowledge_bases` | 23 | 一个知识库及其处理配置 | management、configuration、document_queue、profile | 管理接口、解析、检索、Wiki 生成 |
| `knowledges` | 27 | 一份文档、一个 FAQ 条目或导入结果载体 | management、ingestion、FAQ、document_queue | 目录、文档读取、检索过滤、Wiki 来源 |
| `chunks` | 29 | 文本、父片段、摘要、图片解释或 FAQ 内容 | processing、postprocessing、FAQ、chunk | 检索回填、原文定位、Wiki 输入 |
| `chunk_revisions` | 11 | 一个 chunk 修改前的内容/启用状态 | chunk、FAQ | 历史版本、差异读取 |
| `knowledge_processing_spans` | 19 | 一次处理尝试内的根记录或阶段 | management、document_queue | 处理日志、错误、任务恢复 |
| `resources` | 15 | 一个文件对象的登记记录 | 上传、解析、删除 | 下载、预览、原文读取 |
| `resource_bindings` | 6 | 一个资源与业务对象的使用关系 | 上传、解析、删除 | 资源授权、附件列表、引用计数 |
| `audit_logs` | 17 | 一次业务操作及其结果 | management、FAQ、Wiki、ingestion | FAQ 导入结果恢复；审计条件索引 |
| `task_pending_ops` | 10 | 一项持久化待处理操作 | 文档队列、配置变更、Wiki | worker 领取、恢复、管理状态 |
| `task_dead_letters` | 9 | 一项失败后保留的任务 | 文档队列、通用任务仓储 | 失败查询、重新提交 |
| `wiki_folders` | 10 | 一个 Wiki 目录 | wiki_folder_repository | 页面目录、路径更新 |
| `wiki_pages` | 26 | 一个 Wiki 页面的当前状态 | wiki_repository、Agent、生成任务 | 页面浏览、搜索、Agent、引用关系 |
| `wiki_page_revisions` | 15 | 一个 Wiki 页面旧版本的正文相关内容 | Wiki 编辑、生成、删除、恢复 | 历史、差异、恢复 |
| `wiki_page_issues` | 11 | 一个 Wiki 页面问题 | issue、Agent issue | 问题列表、Agent 处理 |

表集合也被仓库的 [schema 回归测试](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/tests/integration/knowledge/persistence/test_knowledge_weknora_schema_postgres.py:15) 明确列出；本次只读检查没有执行该数据库测试。

## 2. `knowledge_bases`：知识库与处理配置

定义：[KnowledgeBaseModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:40)。创建和更新：[create_knowledge_base](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:143)、[update_knowledge_base](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:233)。配置经过 `KnowledgeBaseConfiguration` 校验，相关字段变化会在同一事务创建 `knowledge.configuration.pending` 操作，驱动文档重新解析或 FAQ 重新索引。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 知识库标识；所有下属文档、Wiki、任务范围引用 |
| `creator_user_id` | integer | 否 | — | — | 创建者；create 写入，生成任务用作 actor，外键连接用户 |
| `name` | varchar(255) | 否 | — | — | 显示名；创建/改名写入，列表读取 |
| `type` | varchar(32) | 否 | `'document'` | `'document'` | `document/faq/darpa`；决定普通上传、FAQ 或 DARPA 专用导入路径 |
| `is_temporary` | boolean | 否 | `false` | `false` | 临时库标记；创建写入，Agent scope 与 DARPA 导入要求永久库 |
| `document_queue` | jsonb | 否 | `dict()` | `'{}'::jsonb` | document_queue_repository 写入暂停、并发数和原因；调度领取读取 |
| `description` | text | 是 | — | — | 人工说明；管理接口读写 |
| `embedding_model_id` | varchar(128) | 否 | — | — | 向量模型标识；配置写入，processing/reindex/search 解析到运行时模型 |
| `summary_model_id` | varchar(128) | 否 | — | — | 摘要模型标识；配置写入，postprocessing 与摘要翻译读取 |
| `chunking_config` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 分段、父子片段、解析器选择规则；processing 读取 |
| `image_processing_config` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 图片模型的 `model_id`；multimodal 读取 |
| `vlm_config` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 图片描述/OCR 的启用、语言、指令、生成参数 |
| `asr_config` | jsonb | 是 | — | — | 音频转写配置；音频解析读取 |
| `extract_config` | jsonb | 是 | — | — | 结构化提取配置形状；当前 API 要求 `enabled=false` |
| `faq_config` | jsonb | 是 | — | — | FAQ 问题/答案索引方式；FAQ 库必须有值，其他类型要求空值 |
| `question_generation_config` | jsonb | 是 | — | — | 根据文本片段生成检索问题；postprocessing 读取 |
| `profile_config` | jsonb | 是 | — | — | 整库简介生成开关、模型和指令；profile_service 读取 |
| `generated_profile` | jsonb | 是 | — | — | 自动生成的库简介、主题、问题与统计；profile_service 写，管理视图读 |
| `wiki_config` | jsonb | 是 | — | — | Wiki 生成模型、页数、内容要求、批量/并发参数；生成任务读取 |
| `indexing_strategy` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 向量、关键词、摘要、Wiki、图谱开关；处理和检索读取 |
| `created_at` | timestamptz | 否 | — | `now()` | 创建时间；库列表排序和游标 |
| `updated_at` | timestamptz | 否 | — | `now()` | 配置/简介/状态更新时间；ORM onupdate 与仓储更新 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除时间；active 查询过滤，释放名称唯一性 |

约束与索引：`creator_user_id → user_account.id ON DELETE RESTRICT`，约束名 `fk_knowledge_bases_creator`；`ck_knowledge_bases_type` 限定三种类型。部分唯一索引 `uq_knowledge_bases_active_name(name) WHERE deleted_at IS NULL`；排序索引 `ix_knowledge_bases_created(created_at DESC,id)`。名称唯一性当前是整个表范围。

JSON 的实际形状以 [配置 schema](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/schemas.py:119) 为准：

| JSON 字段 | 当前键与含义 |
| --- | --- |
| `document_queue` | `concurrency` 为本库文档并发数（当前允许 1–5）；`paused`；故障暂停时另存 `reason/error_details/paused_at`。resume 重写为并发数与 `paused=false` |
| `chunking_config` | `chunk_size/chunk_overlap/separators/strategy/token_limit/languages/enable_parent_child/parent_chunk_size/child_chunk_size/parser_engine_rules`；规则项由 `ParserEngineRule` 校验 |
| `indexing_strategy` | `vector_enabled/keyword_enabled/summary_enabled/wiki_enabled/graph_enabled`；前三项 API 默认 true，Wiki 与 graph 默认 false；graph 开启会被校验拒绝 |
| `image_processing_config` | `model_id`，格式为 provider/model；当前图片处理统一从此处选择模型 |
| `vlm_config` | `enabled/description_language/custom_instructions/max_output_tokens/temperature`；当前 API 默认语言 `en-US`、token 上限 8192、temperature 0；其默认指令包含 DARPA 领域要求 |
| `asr_config` | `enabled/model_id/language`；启用时需要 model_id |
| `extract_config` | `enabled/text/tags/nodes/relations/custom_instructions`；nodes 为 `{name,chunks,attributes}`，relations 为 `{node1,node2,type}`；当前生产入口要求关闭 |
| `faq_config` | `index_mode=question_only/question_answer`，`question_index_mode=combined/separate` |
| `question_generation_config` | `enabled/question_count/custom_instructions`；每片段问题数允许 1–10 |
| `profile_config` | `enabled/model_id/custom_instructions` |
| `generated_profile` | `gist/topics/typical_questions/stats/aggregate_hash/status/error/model_id/generated_at`；stats 有文档数、已有 profile 数、文件类型/标签/主题/文档类型计数、目录和最早/最晚时间 |
| `wiki_config` | `synthesis_model_id/max_pages_per_ingest/extraction_granularity/content_instructions/extraction_instructions/ingest_batch_size/ingest_map_parallel/ingest_reduce_parallel/ingest_max_inflight`；max_pages_per_ingest=0 表示不限 |

数据库 `{}` 默认值与 API 的完整配置默认值分属两层。创建服务使用 [default_configuration](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/knowledgebase_config.py:9) 填充运行时模型及完整配置；直接向数据库插入 `{}` 不会自动获得这些键。

## 3. `knowledges`：文档、FAQ 与导入结果

定义：[KnowledgeDocumentModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:118)。普通上传与手工文本经 [create_document](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:445) 同时登记原资源、绑定、审计和文档队列操作。DARPA 专用材料由 [accept_delivery](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/ingestion/repository.py:113) 写入。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 文档/FAQ 标识；导入包也可提供固定 UUID |
| `knowledge_base_id` | uuid | 否 | — | — | 所属知识库；所有文档作用域查询使用 |
| `type` | varchar(50) | 否 | — | — | 文档格式/业务种类，如 markdown、pdf、url、faq、faq_import_result |
| `title` | varchar(255) | 否 | — | — | 文档标题或 FAQ 标准问题；目录、检索上下文与 Wiki 来源标题读取 |
| `description` | text | 是 | — | — | 文档说明；创建/管理视图读写 |
| `source` | varchar(2048) | 否 | — | — | URL、`manual`、FAQ 或系统来源；URL 下载和来源展示读取 |
| `channel` | varchar(50) | 否 | `'web'` | `'web'` | 导入渠道；DARPA 使用 `delivery`，FAQ 结果载体使用 `system` |
| `parse_status` | varchar(50) | 否 | `'unprocessed'` | `'unprocessed'` | 文档处理状态；队列、processing、Wiki 完成阶段写入；检索要求 completed |
| `pending_subtasks_count` | integer | 否 | `0` | `0` | 尚未完成的后续处理计数；Wiki 开启时使文档进入 finalizing |
| `summary_status` | varchar(32) | 否 | `'none'` | `'none'` | 摘要生成状态；processing 设置 pending，postprocessing 更新 |
| `profile` | jsonb | 是 | — | — | 文档画像兼容数据；profile_service 聚合 tags/topics/doc_type，本快照当前处理路径未找到写入者 |
| `enable_status` | varchar(50) | 否 | `'enabled'` | `'enabled'` | 文档是否可用；DARPA 归档文件禁用，删除置 disabled；检索与 Wiki 校验读取 |
| `file_name` | varchar(255) | 是 | — | — | 原文件名；上传/下载补充，解析器与下载响应读取 |
| `folder_path` | varchar(1024) | 否 | `''` | `''` | 资料目录相对路径；浏览目录按此聚合，DARPA 使用 delivery/name |
| `file_type` | varchar(50) | 是 | — | — | 格式后缀，如 `.md`；上传检测/URL 下载写，解析与统计读 |
| `file_size` | bigint | 是 | — | — | 原始对象字节数；存储写入后记录 |
| `file_hash` | varchar(64) | 是 | — | — | 原始内容 SHA-256；storage 产生，重复 DARPA 导入比较 |
| `file_path` | text | 是 | — | — | 原始对象在知识存储中的 object key；处理器读取；URL 待下载时可为空 |
| `storage_size` | bigint | 否 | `0` | `0` | 原文件加当前解析资源大小；attach/replace_parsed_resources 更新 |
| `metadata` | jsonb | 是 | — | — | 系统元数据；ORM 属性名 `metadata_`；任务进度、错误、DARPA 范围信息 |
| `custom_metadata` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 用户提交的扩展属性；创建写入，管理接口返回 |
| `last_faq_import_result` | jsonb | 是 | — | — | FAQ 最近导入结果；faq_import_repository 写入和读取 |
| `created_at` | timestamptz | 否 | — | `now()` | 创建与列表游标时间 |
| `updated_at` | timestamptz | 否 | — | `now()` | 文档元数据/处理状态更新时间 |
| `processed_at` | timestamptz | 是 | — | — | 处理完成时间；进入 finalizing 清空，完成后写入 |
| `error_message` | text | 是 | — | — | 可展示的失败原因；处理失败写入，重新处理/完成清空 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除时间；目录、检索、解析和 Wiki 来源查询过滤 |

约束与索引：`knowledge_base_id → knowledge_bases.id ON DELETE CASCADE`，约束名 `fk_knowledges_kb`；`ix_knowledges_base_id(knowledge_base_id)`、`ix_knowledges_parse_status(parse_status)`、`ix_knowledges_enable_status(enable_status)`、`ix_knowledges_folder_path(knowledge_base_id,folder_path)`。当前表没有文件哈希唯一约束。

`parse_status` 的应用状态为 `unprocessed/processing/finalizing/completed/failed/cancelled/deleting`；`summary_status` 为 `none/pending/processing/completed/failed`。取值来自 [domain.py](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/core/domain.py:14)，数据库列未加相应 CHECK。

`metadata` 的主要结构：

- `document_task`：`status/enqueued_at/started_at/finished_at/updated_at/last_error/error_details/retry_count/wait_until/stage`，由 document_queue_repository 管理，供进度展示；它不保存执行租约 owner。
- `processing_error`：处理错误的结构化描述。重新领取和成功完成会清除旧错误。
- DARPA 材料：`delivery_name/delivery_archive/delivery_postprocessed/source_urls/document_type/program_nids/notice_ids`。其中 `program_nids`、`notice_ids` 决定领域检索范围，并被复制到 Elasticsearch 和部分 chunk 元数据。
- FAQ 结果载体：`{"system_role":"faq_import_result"}`。有 FAQ 条目时，最近结果写入所有活动 FAQ 文档；没有条目时创建 `type=faq_import_result`、`enable_status=disabled` 的文档承载结果。见 [FAQ 导入结果写入](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/faq/faq_import_repository.py:59)。

`last_faq_import_result` 包含 `task_id/status/mode/dry_run/total/succeeded/failed/partial/added/merged/skipped/imported_at/display_status/items`；items 按输入顺序记录 outcome 与 details。已完成任务的可恢复结果还写进 `audit_logs.details`。

## 4. `chunks`：检索片段与派生内容

定义：[KnowledgeChunkModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:193)。文本片段由 [processing_service](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/processing_service.py:63) 生成，经 [replace_chunks](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:909) 整份替换；摘要由 `upsert_summary_chunk` 写入，FAQ 由 faq_repository 写入。检索得到 ES 命中后，使用 [materialize_document_hits](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/retrieval/vector_hit_repository.py:14) 回查本表、父片段及文档状态。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 片段身份；ES source_key 使用 chunk UUID，Wiki 引用和历史关联使用 |
| `seq_id` | bigint | 否 | — | `Identity` | 全表自增序号，另有 UNIQUE；当前知识业务读写路径未主动消费它 |
| `knowledge_base_id` | uuid | 否 | — | — | 冗余库范围；检索和权限查询过滤 |
| `knowledge_id` | uuid | 否 | — | — | 所属文档/FAQ；片段列表与重处理替换范围 |
| `content` | text | 否 | — | — | 当前正文/回答/摘要；处理器和 FAQ 写，检索与 Wiki 读 |
| `source_content` | text | 否 | `''` | `''` | 解析原文内容；Agent 原文定位比对；FAQ 保存全部回答以空行连接的文本 |
| `context_header` | text | 否 | `''` | `''` | 章节上下文；分段器写，向量索引组合标题/章节/正文 |
| `content_revision` | integer | 否 | `0` | `0` | 内容或启用状态修订号；编辑递增，索引任务与回填核对 |
| `index_status` | varchar(16) | 否 | `'ready'` | `'ready'` | `processing/ready/failed`；编辑置 processing，发布当前版本索引后置 ready |
| `last_editor_id` | varchar(64) | 否 | `''` | `''` | 最后编辑者标识字符串；chunk/FAQ 编辑写入，历史记录读取 |
| `chunk_index` | integer | 否 | — | — | 文档内顺序编号；分段/摘要写入，阅读与拼接排序 |
| `is_enabled` | boolean | 否 | `true` | `true` | 是否参与检索/Wiki；用户启停、FAQ 编辑写入 |
| `flags` | integer | 否 | `1` | `1` | FAQ 推荐位；位 0 表示推荐，FAQ 读写；普通文档沿用默认 |
| `status` | integer | 否 | `0` | `0` | 兼容保留状态列；当前处理/检索使用 index_status 与 is_enabled |
| `start_at` | integer | 否 | — | — | 在解析文本中的起始位置；原文窗口读取使用 |
| `end_at` | integer | 否 | — | — | 结束位置；需要 end_at≥start_at；派生摘要/图片通常为自身内容长度 |
| `pre_chunk_id` | uuid | 是 | — | — | 前一个可导航 text chunk；处理器写，检索扩展读取；没有 FK |
| `next_chunk_id` | uuid | 是 | — | — | 后一个可导航 text chunk；同上，没有 FK |
| `chunk_type` | varchar(20) | 否 | `'text'` | `'text'` | `text/parent_text/summary/image_ocr/image_caption/faq` 等；决定索引与展示方式 |
| `parent_chunk_id` | uuid | 是 | — | — | 父片段；文本父子结构、图片所属正文；检索回填扩展到父/祖父片段 |
| `relation_chunks` | jsonb | 是 | — | — | 直接关联片段的保留数组；本快照未发现当前生产/读取流程 |
| `indirect_relation_chunks` | jsonb | 是 | — | — | 间接关联片段的保留数组；本快照未发现当前生产/读取流程 |
| `metadata` | jsonb | 是 | — | — | ORM 属性 `metadata_`；FAQ 完整内容、生成问题、双语摘要、图像模型/范围信息 |
| `content_hash` | varchar(64) | 是 | — | — | 普通片段/摘要的正文 SHA-256；FAQ 对完整 FAQ 内容计算；ES 命中物化检查当前内容 |
| `image_info` | jsonb | 是 | — | — | 图片引用、OCR 与描述；multimodal 写，检索图像上下文读取 |
| `video_info` | jsonb | 是 | — | — | 视频信息保留对象；本快照未发现当前生产/读取流程 |
| `created_at` | timestamptz | 否 | — | `now()` | 创建时间；片段接口游标 |
| `updated_at` | timestamptz | 否 | — | `now()` | 变更/索引状态时间，写入历史时使用 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除过滤；整份重新解析通过物理 DELETE 替换旧 chunks |

约束与索引：`fk_chunks_kb`、`fk_chunks_knowledge` 分别连接库和文档，均 `ON DELETE CASCADE`；`fk_chunks_parent(parent_chunk_id) → chunks.id ON DELETE SET NULL`。唯一约束 `uq_chunks_seq_id(seq_id)`、`uq_chunks_knowledge_index(knowledge_id,chunk_index)`；CHECK `ck_chunks_span(end_at>=start_at)`；索引 `ix_chunks_kb_knowledge(knowledge_base_id,knowledge_id)`、`ix_chunks_knowledge_enabled(knowledge_id,is_enabled,deleted_at)`、`ix_chunks_parent_id(parent_chunk_id)`。

关键 JSON 结构：

- FAQ metadata：`standard_question/similar_questions/negative_questions/answers/answer_strategy/is_recommended/source`；answer_strategy 为 `all/random`。FAQ 的 `content/source_content` 均为全部回答以空行连接的文本；完整问题和答案在 metadata，回答选择在读取业务中进行。见 [FAQ 数据投影](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/faq/faq_repository.py:28)、[FAQ 创建](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/faq/faq_repository.py:192)。
- 文本 metadata 的 `generated_questions` 为 `[{"question":"…"}]`；写入时检查 `content_revision`，变更启用状态时清除此数组。问题作为 ES 中的独立检索记录，命中仍回到同一个 chunk。
- 摘要 metadata 的 `summary_zh/summary_en` 保存语言版本及状态/修订关联；英文摘要读取会比较 `content_revision`，避免返回旧翻译。
- 图片 metadata：`asset_handles:[handle]`、`vlm_model:model_name`；`image_info={"images":[{"url":"resource://…","original_url":"resource://…","start_pos":0,"end_pos":0,"caption":"…","ocr_text":"…"}]}`。见 [multimodal](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/multimodal.py:184)。
- 领域范围：`document_type/program_nids/notice_ids` 从文档复制；它们服务于 DARPA 检索过滤。

当前普通文档 chunk 的正文为只读，公开编辑入口允许修改 `is_enabled`；正文变更和恢复历史正文返回 422。FAQ 内容可以编辑。`chunk_type` 枚举还列有 `wiki_page`，当前 Wiki 正文实际保存在 `wiki_pages`，该枚举值不能据此认定有 Wiki chunk 写入路径。见 [edit_chunk](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/chunks/chunk_repository.py:206)、[rollback_chunk](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/chunks/chunk_service.py:302)。

## 5. `chunk_revisions`：片段旧版本

定义：[KnowledgeChunkRevisionModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:287)。`chunk_repository.edit_chunk` 在启用状态真正变化时保存旧记录；FAQ 更新也保存历史。历史读取和 diff 使用 chunk_repository。文档重新解析物理删除旧 chunks 时，会通过 FK 级联删除这些旧 chunk 的 revision。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 历史记录主键 |
| `knowledge_base_id` | uuid | 否 | — | — | 历史记录所属库；读取按库过滤 |
| `knowledge_id` | uuid | 否 | — | — | 历史记录所属文档/FAQ |
| `chunk_id` | uuid | 否 | — | — | 对应当前 chunk；版本读取条件 |
| `revision` | integer | 否 | — | — | 被保存的旧 content_revision |
| `content` | text | 否 | `''` | `''` | 旧正文；chunk 写旧 content，FAQ 历史可存完整序列化内容 |
| `is_enabled` | boolean | 否 | `true` | `true` | 旧启用状态；diff 读取 |
| `editor_id` | varchar(64) | 否 | `''` | `''` | 普通 chunk 从旧 last_editor_id 复制；FAQ 更新记录本次操作者 |
| `edit_source` | varchar(16) | 否 | `'user'` | `'user'` | 修改来源标签；chunk 编辑入口传入，历史展示 |
| `edited_at` | timestamptz | 否 | — | — | 被保存版本的编辑时间；普通 chunk 使用旧 updated_at |
| `created_at` | timestamptz | 否 | — | `now()` | 历史行写入时间 |

FK：`knowledge_base_id → knowledge_bases.id`、`knowledge_id → knowledges.id`、`chunk_id → chunks.id` 均 `ON DELETE CASCADE`，模型未显式命名这三条 FK。唯一约束 `uq_chunk_revisions_chunk_revision(chunk_id,revision)`；索引 `ix_chunk_revisions_kb_chunk(knowledge_base_id,chunk_id)`。本表没有保存片段 metadata、父子关系或位置字段。

## 6. `knowledge_processing_spans`：处理尝试与阶段

定义：[KnowledgeProcessingSpanModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:335)。[claim_document_processing](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:1023) 创建根 span，阶段开始/结束写子记录；`list_processing_stages` 默认展示最新 attempt，也支持所有尝试。document_queue 在进程中断和重领时结束遗留 running span。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | bigint | 否 | — | `Identity` | 处理日志主键 |
| `knowledge_id` | uuid | 否 | — | — | 对应文档；日志列表与尝试分组 |
| `attempt` | integer | 否 | `1` | `1` | 文档解析尝试号；claim 取本文件 max+1，ES 记录相同号 |
| `span_id` | varchar(64) | 否 | — | — | 本次尝试内阶段标识；由 generate_uuid 生成 |
| `parent_span_id` | varchar(64) | 是 | — | — | 根/父阶段的逻辑引用；没有 FK |
| `name` | varchar(255) | 否 | — | — | 根名 knowledge.document.process 或 docreader/chunking/embedding 等阶段名 |
| `kind` | varchar(16) | 否 | — | — | root/stage 等；当前 repository 主要写这两类 |
| `status` | varchar(16) | 否 | — | — | 当前代码写 running/completed/failed/cancelled 等；日志和恢复读取 |
| `input` | jsonb | 是 | — | — | 根 span 的 parser_state；用于解析请求恢复 |
| `output` | jsonb | 是 | — | — | 根完成输出，如 `{chunk_count:n}` |
| `metadata` | jsonb | 是 | — | — | ORM metadata_；解析器、质量信号、配置、耗时、产物数量、错误详情 |
| `error_code` | varchar(64) | 是 | — | — | 处理错误类型；失败和中断写入 |
| `error_message` | text | 是 | — | — | 阶段错误摘要；日志读取 |
| `error_detail` | text | 是 | — | — | 详细错误保留列；当前主要错误结构写 metadata.error_details |
| `started_at` | timestamptz | 是 | — | — | 开始时间；创建根/阶段时写入 |
| `finished_at` | timestamptz | 是 | — | — | 完成、失败或取消时间 |
| `duration_ms` | bigint | 是 | — | — | 开始至结束毫秒数；结束时计算 |
| `created_at` | timestamptz | 否 | — | `now()` | 记录创建时间 |
| `updated_at` | timestamptz | 否 | — | `now()` | 日志状态更新时间 |

FK `fk_kps_knowledge(knowledge_id) → knowledges.id ON DELETE CASCADE`；唯一约束 `uq_kps_attempt_span(knowledge_id,attempt,span_id)`；索引 `ix_kps_knowledge_attempt(knowledge_id,attempt)`、`ix_kps_status_started(status,started_at)`、部分索引 `ix_kps_parent(parent_span_id) WHERE parent_span_id IS NOT NULL`。

`input.parser_state` 保存 `processing_id`、`processing_started_at`。重新领取尚处于 processing 的文档时沿用前一次根 span 的这组值，并传给解析器以恢复同一解析请求；其他情况生成新值。metadata 按阶段保存 `parser/warnings/quality_signals/source_bytes/chunking_config/parent_chunk_count/text_chunk_count/image_processing/embedding_identity/embedding_duration_ms/indexing_duration_ms/error_details` 等。表中没有 knowledge_base_id，库范围通过 knowledges 获取。

当前 [ProcessingSpanStatus 枚举](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/core/domain.py:63) 的成功项是 `done`，实际 [finish_processing_stage](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:1160) 和 `finish_processing_span` 写 `completed`。接入方应按真实持久化值处理，并在迁移时统一这处应用定义差异。

## 7. `resources`：文件对象登记

定义：[KnowledgeResourceModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:392)。[上传服务](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/service.py:383) 先保存文件字节，随后创建资源行。解析器把 Markdown、图片和附件注册为新资源。表中保存定位和生命周期信息，文件字节由 KnowledgeStorage 保存。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 资源数据库身份；bindings 外键引用 |
| `handle` | varchar(22) | 否 | — | — | 随机公开句柄；拼成 resource://handle，下载入口按此读取 |
| `physical_path` | text | 否 | — | — | 存储 object key，上传一般为库UUID/handle/文件名；storage 读取/删除使用 |
| `location_hash` | varchar(64) | 否 | — | — | physical_path 的 SHA-256；用于活动存储位置唯一索引 |
| `kind` | varchar(32) | 否 | `'file'` | `'file'` | 文件/图片等对象类别；上传与解析写，附件/图片读取 |
| `mime_type` | varchar(255) | 否 | `''` | `''` | HTTP 类型；上传检测/解析产物写，下载响应读取 |
| `original_name` | varchar(1024) | 否 | `''` | `''` | 原始文件名或 parsed.md 等产物名 |
| `size` | bigint | 否 | `0` | `0` | 对象字节数；storage 写入结果，容量统计读取 |
| `content_hash` | varchar(64) | 否 | `''` | `''` | 文件内容 SHA-256；存储写入和解析资源核对 |
| `lifecycle` | varchar(16) | 否 | `'persistent'` | `'persistent'` | 资源生命周期；当前知识写入使用 persistent，Wiki 原文读取也检查此值 |
| `expires_at` | timestamptz | 是 | — | — | 可选过期时间；当前知识写入未设置定时过期流程 |
| `state` | varchar(16) | 否 | `'active'` | `'active'` | active/deleting/deleted；下载要求 active，删除流程推进状态 |
| `created_at` | timestamptz | 否 | — | `now()` | 登记时间 |
| `updated_at` | timestamptz | 否 | — | `now()` | 资源生命周期更新时间 |
| `deleted_at` | timestamptz | 是 | — | — | 资源不可用时间；访问过滤、释放活动位置唯一性 |

唯一约束 `uq_resources_handle(handle)`；部分唯一索引 `uq_resources_location(location_hash) WHERE deleted_at IS NULL`；普通索引 `ix_resources_state(state)`。本表没有知识库外键，所属关系通过 bindings 表达。handle 的生成和 `resource://` 编解码见 [storage.py](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/storage/storage.py:79)。

## 8. `resource_bindings`：资源被谁使用

定义：[ResourceBindingModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/platform_models.py:23)。上传的 source 绑定由 [_insert_document](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:504) 写入；解析产物由 `replace_parsed_resources` 写入；下载和 Agent 原文读取联查资源与绑定。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 一条使用关系的身份 |
| `resource_id` | uuid | 否 | — | — | 使用的资源；下载联查和删除引用计数 |
| `owner_type` | varchar(32) | 否 | — | — | 多态所属对象类型；知识流程写 knowledge |
| `owner_id` | varchar(64) | 否 | — | — | 所属文档 UUID 的字符串；没有文档外键，查询显式过滤 owner_type |
| `relation` | varchar(32) | 否 | `'attachment'` | `'attachment'` | source 原文件、parsed 解析 Markdown、image 图片、attachment 附件 |
| `created_at` | timestamptz | 否 | — | `now()` | 绑定创建时间 |

FK `fk_resource_bindings_resource(resource_id) → resources.id ON DELETE CASCADE`；唯一约束 `uq_resource_bindings_owner(resource_id,owner_type,owner_id,relation)`；索引 `ix_resource_bindings_owner(owner_type,owner_id)`。该唯一约束允许同一个文档有多个 parsed 资源，当前 [Agent 原文查询](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/access/agent_scope_repository.py:69) 对多个活动 parsed 资源返回冲突错误，替换流程负责维持单份当前解析结果。

## 9. `audit_logs`：业务操作审计与 FAQ 导入结果

定义：[KnowledgeAuditLogModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/models.py:447)。有效写入路径在 management.repository、faq_repository、faq_import_repository、wiki_repository、wiki_pending_repository 和 ingestion.repository，通常与业务变更处于同一事务。`faq_import_repository._completed_import` 按 request_id 读取审计 details，恢复已完成导入结果。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | bigint | 否 | — | `Identity` | 自增事件标识；索引支持倒序读取 |
| `actor_type` | varchar(16) | 否 | `'user'` | `'user'` | 操作者类型；当前有效知识业务写入主要为 user |
| `actor_id` | varchar(64) | 否 | `''` | `''` | 用户 ID 或系统身份字符串；业务仓储写入 |
| `actor_role` | varchar(32) | 否 | `''` | `''` | 角色保留字段；当前知识业务主要沿用空默认 |
| `action` | varchar(64) | 否 | — | — | 事件名，如 knowledge.create、wiki.page.update、faq.import |
| `scope_type` | varchar(32) | 否 | `''` | `''` | 所属范围类型；当前主要 knowledge_base |
| `scope_id` | varchar(64) | 否 | `''` | `''` | 所属知识库 UUID 字符串；导入恢复查询过滤 |
| `target_type` | varchar(32) | 否 | `''` | `''` | 被操作对象类型，如 knowledge、wiki_page、faq_import |
| `target_id` | varchar(64) | 否 | `''` | `''` | 被操作对象 ID 或导入 task_id |
| `target_user_id` | integer | 是 | — | — | 可选目标用户；当前知识业务未主动填充 |
| `request_id` | varchar(128) | 是 | — | — | 请求关联号；FAQ 导入写 task_id 并用于结果恢复 |
| `request_path` | varchar(512) | 否 | `''` | `''` | HTTP 路径保留字段；当前知识业务主要沿用默认 |
| `request_method` | varchar(16) | 否 | `''` | `''` | HTTP 方法保留字段；当前知识业务主要沿用默认 |
| `remote_address` | varchar(128) | 是 | — | — | 可选来源地址；当前知识业务未主动填充 |
| `outcome` | varchar(16) | 否 | `'success'` | `'success'` | 业务结果；当前多数写入为 success |
| `details` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 事件特定数据；配置字段列表、导入数量/结果、Wiki 批处理结果 |
| `created_at` | timestamptz | 否 | — | `now()` | 事件时间 |

FK `fk_audit_logs_target_user(target_user_id) → user_account.id ON DELETE SET NULL`。索引：`ix_audit_logs_created(id DESC)`、`ix_audit_logs_actor(actor_type,actor_id)`、`ix_audit_logs_action(action,created_at DESC)`、`ix_audit_logs_scope(scope_type,scope_id,id DESC)`、`ix_audit_logs_created_at(created_at)`。scope 和 target 没有实体外键，软删除主体后审计仍可保留。

`details` 的已用形状包括：配置更新 `{fields:[列名]}`；DARPA 接收 `{name,created:[document_id],accepted}`；FAQ 完成结果为上一节的导入结果加 `index_jobs/delete_jobs`。FAQ 用 `action='faq.import' AND request_id=task_id` 恢复结果，见 [导入完成记录](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/faq/faq_import_repository.py:118)。

快照还保留 [audit_repository.persist_event](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/audit_repository.py:10)，它传入 `resource_type/resource_id`，这两列不在当前 audit_logs 中；本次在 `app/**` 未找到该 helper 的调用者。复制有效审计流程时应采用当前业务仓储的 `target_type/target_id` 写法。

## 10. `task_pending_ops`：可恢复的待处理操作

定义：[TaskPendingOpModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/platform_models.py:56)。文档任务使用 [document_queue_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/document_queue_repository.py:41)，Wiki 和配置任务使用 [task_queue_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/task_queue_repository.py:83)。业务事务负责登记，worker 负责领取和执行；消息 broker 中的任务用来唤醒执行。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | bigint | 否 | — | `Identity` | 操作序号；领取顺序、批次合并、完成删除依据 |
| `task_type` | varchar(64) | 否 | — | — | knowledge.document、knowledge.wiki.pending、knowledge.configuration.pending |
| `scope` | varchar(32) | 否 | — | — | 任务范围；当前知识操作为 knowledge_base |
| `scope_id` | varchar(64) | 否 | — | — | 知识库 UUID 字符串；worker 分库处理、恢复查询 |
| `op` | varchar(32) | 否 | — | — | process；ingest/retract/finalize；reprocess_document/reindex_faq |
| `dedup_key` | varchar(128) | 否 | `''` | `''` | 文档 ID 等逻辑合并键；文档入队以此去重 |
| `payload` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 执行参数与文档任务的投递/领取身份；各任务服务读写 |
| `fail_count` | integer | 否 | `0` | `0` | 失败/中断次数；恢复或进入失败记录时使用 |
| `enqueued_at` | timestamptz | 否 | — | `now()` | 入队时间；合并请求可刷新 |
| `claimed_at` | timestamptz | 是 | — | — | 当前领取/续租时间；空值表示未领取，过期后允许恢复 |

没有 FK。索引：`uq_document_pending(task_type,scope,scope_id,dedup_key) WHERE task_type='knowledge.document'` 为部分唯一索引；`ix_task_pending_ops_claim(task_type,scope,scope_id,claimed_at,id)`；`ix_task_pending_ops_scope(task_type,scope,scope_id,id)`；`ix_task_pending_ops_dedup(task_type,scope,scope_id,dedup_key)`。

payload 与消费规则：

- 文档 `knowledge.document/process`：初始 `{knowledge_id}`；投递时增加 `dispatch_token/dispatch_at`，worker 接受投递后移除这两项并增加 `owner`；等待 Wiki 时增加 `phase='wiki'`。执行入口传入 pending_id 与 dispatch_token。当前全局并发上限 5、租约 120 秒、投递预留 120 秒，heartbeat 每 20 秒续租。
- Wiki `knowledge.wiki.pending`：`{knowledge_base_id,knowledge_id,actor_user_id}`，op 为 ingest/retract/finalize。按库批量领取、按 dedup_key 合并文档操作；重新生成与撤回由同一机制驱动。
- 配置 `knowledge.configuration.pending`：`{knowledge_base_id,knowledge_id}`，op 为 reprocess_document/reindex_faq。处理器取同文档最新操作的参数，进行刷新后完成整个分组。

通用 `_enqueue` 对 Wiki/配置任务使用 PostgreSQL advisory lock 和行锁合并相同 `(task_type,scope,scope_id,op,dedup_key)`；显式 `merge=False` 允许保留多条操作。只有文档任务由数据库部分唯一索引直接限制重复。各操作最终成功后删除 pending 行，失败重试更新计数，达到阈值转入 task_dead_letters。

## 11. `task_dead_letters`：失败任务及重新提交

定义：[TaskDeadLetterModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/platform_models.py:107)。[通用失败迁移](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/task_queue_repository.py:495) 在同一事务添加失败记录并删除 pending。文档队列的失败写入在 [finish](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/document_queue_repository.py:280)。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | bigint | 否 | — | `Identity` | 失败记录标识；重提接口定位 |
| `task_type` | varchar(64) | 否 | — | — | 原任务类型；文档失败写 knowledge.document.process 或 knowledge.document.postprocess |
| `scope` | varchar(32) | 否 | — | — | 范围类型，通常 knowledge_base |
| `scope_id` | varchar(64) | 否 | — | — | 所属知识库；失败列表和重提限定范围 |
| `related_id` | varchar(64) | 否 | `''` | `''` | 相关文档/实体 ID；查询最近失败与定向恢复 |
| `payload` | jsonb | 否 | — | — | 通用任务保留原 payload 加 op/dedup_key；文档失败保留库ID/文档ID/error_details |
| `last_error` | text | 否 | `''` | `''` | 最后错误摘要；管理界面读取 |
| `fail_count` | integer | 否 | — | — | 最终失败次数；从 pending 复制或文档失败时加一 |
| `failed_at` | timestamptz | 否 | — | `now()` | 失败归档时间；列表倒序 |

没有 FK 和额外唯一约束。索引：`ix_task_dead_letters_scope(scope,scope_id,failed_at DESC)`、`ix_task_dead_letters_task_type(task_type,failed_at DESC)`、`ix_task_dead_letters_failed_at(failed_at)`。

通用 resubmit 读取 payload 中的 op/dedup_key，重新创建 pending 后删除该失败记录。文档队列的 retry 从文档失败状态重新入队，不能将其 payload 当成通用 Wiki/配置任务 payload 直接提交；两种失败记录的字段内容存在明确差别。

## 12. `wiki_folders`：Wiki 目录

定义：[KnowledgeWikiFolderModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_models.py:21)。[wiki_folder_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_folder_repository.py:79) 创建、移动、改名和软删除。移动/改名会更新全部后代目录与其中页面的 category_path/wiki_path/depth；当前应用限制最多三级目录并防止循环。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 目录标识；页面与子目录引用 |
| `knowledge_base_id` | uuid | 否 | — | — | 所属知识库；目录操作范围 |
| `parent_id` | uuid | 是 | — | — | 父目录；根目录为空；创建/移动写入 |
| `name` | varchar(255) | 否 | — | — | 当前层目录名；目录列表与路径计算 |
| `path` | varchar(1024) | 否 | `''` | `''` | 完整目录路径缓存；移动时连同后代更新 |
| `depth` | integer | 否 | `0` | `0` | 路径深度；创建/移动计算并用于深度限制 |
| `sort_order` | integer | 否 | `0` | `0` | 同层排序；创建/列表使用 |
| `created_at` | timestamptz | 否 | — | `now()` | 创建时间 |
| `updated_at` | timestamptz | 否 | — | `now()` | 改名/移动/删除时间 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除过滤；当前只允许删除没有活动子目录和页面的目录 |

FK：`fk_wiki_folders_kb(knowledge_base_id) → knowledge_bases.id ON DELETE CASCADE`；`fk_wiki_folders_parent(parent_id) → wiki_folders.id ON DELETE RESTRICT`。部分唯一索引 `uq_wiki_folders_parent_name(knowledge_base_id,parent_id,name) WHERE deleted_at IS NULL`；索引 `ix_wiki_folders_parent(knowledge_base_id,parent_id)`、`ix_wiki_folders_deleted_at(deleted_at)`。根目录 parent_id 为 NULL，数据库普通 UNIQUE 的 NULL 语义仍适用；仓储 `_target` 在持有库锁时检查同层重名。

## 13. `wiki_pages`：当前 Wiki 页面

定义：[KnowledgeWikiPageModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_models.py:75)。[wiki_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_repository.py:305) 负责页面 CRUD、历史、恢复与入链重建；[wiki_agent_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/editing/wiki_agent_repository.py:125) 复用这些写入并增加作用域检查、改名和正文替换；[wiki_pending_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/generation/wiki_pending_repository.py:213) 写入文档自动生成页。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 页面稳定身份；历史 FK 引用 |
| `knowledge_base_id` | uuid | 否 | — | — | 页面所属知识库；全部页面查询过滤 |
| `slug` | varchar(255) | 否 | — | — | 库内可读唯一标识；双链、Agent 查页、问题记录使用 |
| `title` | varchar(512) | 否 | `''` | `''` | 页面标题；用户/Agent/生成写入，目录/搜索读取 |
| `page_type` | varchar(32) | 否 | `'summary'` | `'summary'` | summary/entity/concept/index/synthesis/comparison；分类和作用域读取 |
| `status` | varchar(32) | 否 | `'published'` | `'published'` | draft/published/archived；编辑写入，搜索排除 archived |
| `content` | text | 否 | `''` | `''` | Markdown 正文；双链解析、搜索、展示、Agent 阅读 |
| `summary` | text | 否 | `''` | `''` | 页面摘要；生成/编辑写入，搜索和页面视图读取 |
| `aliases` | jsonb | 否 | `list()` | `'[]'::jsonb` | 字符串别名数组；编辑去重，搜索读取 |
| `parent_slug` | varchar(255) | 否 | `''` | `''` | API 可保存的逻辑父页标识；无 FK，目录位置主要由 folder_id/path 决定 |
| `folder_id` | uuid | 是 | — | — | 所属 Wiki 目录；为空表示根位置 |
| `category_path` | jsonb | 否 | `list()` | `'[]'::jsonb` | 目录名字符串数组；placement/移动目录重算 |
| `wiki_path` | varchar(1024) | 否 | `''` | `''` | 目录路径加 slug；树排序与路径展示 |
| `depth` | integer | 否 | `0` | `0` | category_path 的长度；目录层级显示 |
| `sort_order` | integer | 否 | `0` | `0` | 页面排序权重；编辑与树列表读取 |
| `source_refs` | jsonb | 否 | `list()` | `'[]'::jsonb` | 实际存储文档UUID与标题组合的字符串数组；来源展示、权限、生成撤回 |
| `chunk_refs` | jsonb | 否 | `list()` | `'[]'::jsonb` | chunk UUID 字符串数组；来源片段证据；写入时校验当前库 |
| `in_links` | jsonb | 否 | `list()` | `'[]'::jsonb` | 引用本页的 slug 数组；依据当前库所有 out_links 重建 |
| `out_links` | jsonb | 否 | `list()` | `'[]'::jsonb` | 本页正文的目标 slug 数组；解析双链写入 |
| `page_metadata` | jsonb | 否 | `dict()` | `'{}'::jsonb` | 自定义页面数据与生成贡献 sources；生成/撤回读写 |
| `version` | integer | 否 | `1` | `1` | 页面当前修订号；expected_version 乐观并发控制 |
| `last_edit_source` | varchar(16) | 否 | `''` | `''` | user/agent/pipeline/revert 等；生成入库检查页面是否已人工或 Agent 编辑 |
| `last_editor_id` | varchar(64) | 否 | `''` | `''` | 编辑者用户 ID 字符串；历史保存与操作追溯 |
| `created_at` | timestamptz | 否 | — | `now()` | 创建时间 |
| `updated_at` | timestamptz | 否 | — | `now()` | 编辑、生成或目录移动的时间；搜索排序 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除时间；释放活动 slug 唯一性，查询过滤 |

FK：`fk_wiki_pages_kb(knowledge_base_id) → knowledge_bases.id ON DELETE CASCADE`；`fk_wiki_pages_folder(folder_id) → wiki_folders.id ON DELETE RESTRICT`。索引完整列表：

| 索引 | 字段/表达式 | 作用 |
| --- | --- | --- |
| `uq_wiki_pages_kb_slug` | UNIQUE `(knowledge_base_id,slug) WHERE deleted_at IS NULL` | 限定当前页 slug 唯一 |
| `ix_wiki_pages_tree` | `(knowledge_base_id,page_type,wiki_path,sort_order,title)` | 树列表排序 |
| `ix_wiki_pages_folder` | `(knowledge_base_id,folder_id)` | 目录内页面 |
| `ix_wiki_pages_source_refs` | GIN `source_refs jsonb_path_ops` | JSONB 来源包含条件 |
| `ix_wiki_pages_title_trgm` | GIN `lower(title) gin_trgm_ops` | 标题相似/模式查询能力，依赖 pg_trgm |
| `ix_wiki_pages_fulltext` | GIN `to_tsvector('simple', title \|\| ' ' \|\| content)` | PostgreSQL 全文检索表达式 |

当前 [search_pages](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/search/wiki_search_repository.py:13) 实际使用 title/slug/summary/content/aliases 的 `ILIKE`，按标题、别名、slug、摘要、正文的 CASE 权重排序。它没有发出全文 `@@` 查询，也没有采用 `lower(title)` 的 trigram 表达式；复制索引时应将真实查询方式一并审阅。

引用和贡献的实际结构：

```json
{
  "source_refs": ["<document_uuid>|来源文档标题"],
  "chunk_refs": ["<chunk_uuid>"],
  "in_links": ["other-page"],
  "out_links": ["concept/example"],
  "category_path": ["主题", "子主题"],
  "page_metadata": {
    "knowledge_id": "<按字符串排序的首个来源文档uuid>",
    "sources": {
      "<document_uuid>": {
        "title": "候选页标题",
        "content": "该来源贡献的正文",
        "summary": "该来源贡献的摘要",
        "aliases": ["别名"],
        "chunk_refs": ["<chunk_uuid>"],
        "source_ref": "<document_uuid>|来源文档标题"
      }
    }
  }
}
```

API 的 source_refs 输入是 `[{document_id:UUID}]`，repository 校验文档可用并转换成上述字符串；Agent 输入也会转换。`parse_source_ref` 用第一个 `|` 分隔 ID 和标题。双链格式为 `[[slug]]` 或 `[[slug|显示文字]]`，out_links 保存规范化 slug，允许正文提到尚不存在的页面；in_links 只从当前存在的页面计算。见 [引用转换与入链重建](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_repository.py:186)、[双链规则](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_rules.py:52)。

生成时按来源 UUID 排序，合并各来源贡献的正文、摘要、别名和 chunk_refs；重新生成只替换对应来源的贡献。`page_metadata.sources` 支持删除某文档时撤回它的贡献；剩余来源为空时归档并软删除自动页。`source_refs/chunk_refs/in_links/out_links` 都没有数据库外键，完整性由仓储校验与维护。

## 14. `wiki_page_revisions`：Wiki 正文版本

定义：[KnowledgeWikiRevisionModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_models.py:199)。[_save_revision](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_repository.py:279) 在当前页被更新、删除、重命名、重新生成或恢复前保存旧值；新建页面以 version=1 保存在 wiki_pages，首次修改才产生历史行。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 历史记录主键 |
| `knowledge_base_id` | uuid | 否 | — | — | 历史所属库；读取过滤 |
| `page_id` | uuid | 否 | — | — | 对应页面稳定 ID；改名后仍关联原页 |
| `slug` | varchar(255) | 否 | — | — | 保存时的旧 slug；历史展示与按库/slug 索引 |
| `version` | integer | 否 | — | — | 被保存的旧 version |
| `title` | varchar(512) | 否 | `''` | `''` | 旧标题；恢复时使用 |
| `page_type` | varchar(32) | 否 | `'summary'` | `'summary'` | 旧页面类别；恢复时使用 |
| `status` | varchar(32) | 否 | `'published'` | `'published'` | 旧状态；恢复时使用 |
| `content` | text | 否 | `''` | `''` | 旧 Markdown；历史 diff 和恢复 |
| `summary` | text | 否 | `''` | `''` | 旧摘要；恢复时使用 |
| `aliases` | jsonb | 否 | `list()` | `'[]'::jsonb` | 旧别名数组；恢复时使用 |
| `edit_source` | varchar(16) | 否 | `''` | `''` | 被保存版本的 last_edit_source |
| `editor_id` | varchar(64) | 否 | `''` | `''` | 被保存版本的 last_editor_id |
| `edited_at` | timestamptz | 否 | — | — | `_save_revision` 调用者传入的保存时刻，通常为本次修改 now |
| `created_at` | timestamptz | 否 | — | `now()` | 历史行实际创建时间 |

FK：`fk_wiki_page_revisions_kb(knowledge_base_id) → knowledge_bases.id`、`fk_wiki_page_revisions_page(page_id) → wiki_pages.id`，均 `ON DELETE CASCADE`。唯一约束 `uq_wiki_page_revisions_version(page_id,version)`；索引 `ix_wiki_page_revisions_kb_slug(knowledge_base_id,slug)`。

历史保存的业务内容是 title/page_type/status/content/summary/aliases；[revert_page](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_repository.py:587) 恢复这六项，重新解析 out_links、重建 in_links，再将 version 加一并标记 `last_edit_source='revert'`。历史表没有 source_refs、chunk_refs、page_metadata、folder_id、category_path、wiki_path、parent_slug；当前恢复操作保留这些当前值，也保留当前 slug。需要追溯历史来源和目录的产品，应在自身设计中明确扩展历史内容。

## 15. `wiki_page_issues`：Wiki 问题记录

定义：[KnowledgeWikiIssueModel](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/issues/wiki_issue_models.py:10)。[wiki_issue_repository](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/issues/wiki_issue_repository.py:93) 校验页面及来源后创建，支持状态更新和筛选；Agent 使用对应 issue repository/service。页面重命名时同步更新活动问题记录的 slug。

| 列 | PostgreSQL 类型 | 可空 | P 默认 | DB 默认 | 用途与具体读写 |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | 否 | `generate_uuid()` | `gen_random_uuid()` | 问题身份；读取和更新接口定位 |
| `knowledge_base_id` | uuid | 否 | — | — | 所属库；全部问题查询过滤 |
| `slug` | varchar(255) | 否 | — | — | 相关页面的 slug；创建验证，Agent 改名同步；没有 page FK |
| `issue_type` | varchar(50) | 否 | — | — | mixed_entities/contradictory_facts/out_of_date/other；输入 schema 校验 |
| `description` | text | 否 | — | — | 问题说明；人或 Agent 报告 |
| `suspected_knowledge_ids` | jsonb | 是 | — | — | 涉嫌提供问题内容的文档 UUID 字符串数组；创建校验库和启用状态 |
| `status` | varchar(20) | 否 | `'pending'` | `'pending'` | pending/ignored/resolved；用户或 Agent 更新 |
| `reported_by` | varchar(100) | 否 | — | — | 报告者字符串；普通入口写 context.user_id |
| `created_at` | timestamptz | 否 | — | `now()` | 创建时间；列表游标 |
| `updated_at` | timestamptz | 否 | — | `now()` | 状态变更或页面改名时间 |
| `deleted_at` | timestamptz | 是 | — | — | 软删除过滤字段；当前普通问题接口主要提供状态更新 |

FK `fk_wiki_page_issues_kb(knowledge_base_id) → knowledge_bases.id ON DELETE CASCADE`；索引 `ix_wiki_page_issues_kb(knowledge_base_id)`、`ix_wiki_page_issues_slug(knowledge_base_id,slug)`、`ix_wiki_page_issues_status(status)`。问题类别和状态的可选值由 [wiki_issue_schemas](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/issues/wiki_issue_schemas.py:7) 限定，数据库没有枚举/CHECK。

## 16. 业务流程怎样读写这些表

### 16.1 上传、解析、索引和检索

1. 管理服务读取 knowledge_bases，校验 type 与配置。手工文本保存为 Markdown；文件上传检测格式；URL 文档先保存 URL，处理阶段下载原文。storage 写入字节后返回 size/content_hash。
2. `create_document` 在事务内写 knowledges、resources、source binding、audit_logs 和 knowledge.document pending。文件写入与 PostgreSQL 事务分属不同系统。普通上传要求 type=document；type=darpa 通过专用交付包入口接收，type=faq 通过 FAQ 接口写入。
3. 调度器读取 document_queue 的暂停/并发设置，从 pending 表预留投递；worker 凭 dispatch_token 领取，写 owner 与 claimed_at。`claim_document_processing` 将 parse_status 改为 processing，创建新的根 span 与 attempt。
4. 解析器读取 file_path 的原件，输出 Markdown 和图片/附件。资源替换事务登记当前 parsed/image/attachment 绑定、更新 storage_size，并返回可清理的旧物理路径。分段器生成 text/parent_text，图片处理补充 image_ocr/image_caption；上下文、位置和父子关系保存在 chunks。
5. embedding/关键词索引写入 Elasticsearch；随后 `replace_chunks` 物理删除该文档旧 chunks 并插入新行。Wiki 开启时写 ingest pending，文档进入 finalizing；否则设为 completed。后处理创建 summary chunk、生成问题、更新 summary_status，整库简介写 generated_profile。
6. 搜索服务读取库配置，调用 ES 做关键词/向量检索。`materialize_document_hits` 回查 PostgreSQL，要求库/文档/chunk 活动、文档 completed、chunk enabled 且 index_status=ready，并核对 content_revision/content_hash。命中图片或子片段时，加载父/祖父正文补充上下文；Agent 原文阅读另经 parsed binding 读取 Markdown。

关键源码：[ingest_uploaded_document](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/service.py:450)、[process_document](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/processing_service.py:349)、[索引写入顺序](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/processing_service.py:523)、[命中回填](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/retrieval/vector_hit_repository.py:78)。

重新解析会分配新的 chunk UUID，并级联删除旧 chunk_revisions。Wiki 的 chunk_refs 是 JSONB 数组，其更新依赖随后的 Wiki 生成流程。当前资料历史和 Wiki 正文历史具有不同的保留方式，迁移时需要一起考虑引用可追溯范围。

### 16.2 Wiki 生成、编辑、版本和双链

1. Wiki worker 从 pending 读取 ingest/retract/finalize，读取 knowledge_bases.wiki_config 与当前可用 text chunks，在数据库事务外调用模型生成页面草稿。
2. 入库时锁定 pending 行、文档和相关页面，比较生成前快照中的文档 title、wiki_config、chunk 身份/正文/revision/hash。来源变化时拒绝这次入库并交给任务重试。每份文档要求有 `knowledge/<document_uuid>` 摘要页。
3. 自动生成更新 `page_metadata.sources[document_id]`，合并页面内容，保存旧 revision，再更新 source_refs/chunk_refs/out_links。已有同 slug 页面若 last_edit_source 不是 pipeline，生成处理返回冲突；用户或 Agent 编辑具有明确的保留边界。
4. 人工更新检查 expected_version，保存旧 revision、写当前页面，再递增 version；Agent 写页复用该逻辑。Agent 改名还修改引用者正文中的双链、为受影响页面保存历史、更新 issue.slug；随后按当前页面 out_links 重建 in_links。
5. 恢复旧版本恢复六个正文相关字段，新增一个当前版本；引用与目录继续采用当前值。删除页面保存旧版本并设置 archived/deleted_at。文档删除或禁用 Wiki 时，retract 移除该文档对生成页的贡献。

关键源码：[生成前快照复核](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/generation/wiki_pending_repository.py:213)、[来源贡献合成](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/generation/wiki_pending_repository.py:338)、[页面更新](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/wiki_repository.py:407)、[Agent 改名](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/editing/wiki_agent_repository.py:214)。

### 16.3 资源删除与共享绑定

文档删除事务先锁定并删除该文档的 resource_bindings，对每个 resource_id 统计剩余绑定。仍有任何绑定的资源继续保留；零绑定资源标记 state=deleting，并设置 deleted_at，将物理路径返回给服务。文档本身软删除、禁用，写审计；开启 Wiki 时登记 retract pending。事务提交后，服务删除 ES 文档索引，再逐个 storage.delete，最后将资源 state 改为 deleted。

解析资源替换采用相同的剩余绑定判断，但旧资源在数据库中直接标记 deleted，再在事务外删除返回的 retired_paths。数据库与对象存储之间没有共同事务，失败时可能留下已标记但物理对象仍存在的记录；当前这条流程没有独立的资源删除任务表。复制时应保留“剩余绑定为零”的判定及对象删除状态的语义。

关键源码：[文档删除和引用计数](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:712)、[物理清理调用](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/service.py:634)、[解析资源替换](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:1281)、[retired_paths 清理](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/processing_service.py:339)。

### 16.4 任务恢复与旧结果写入的边界

| 状态位置 | 当前权威含义 | 检查它的代码 |
| --- | --- | --- |
| `task_pending_ops.payload.dispatch_token/dispatch_at` | 本次 broker 投递的身份和预留时间；被 worker 领取后清除 | document_queue_repository.reserve_dispatches/claim |
| `task_pending_ops.payload.owner` | 当前执行者身份；每次重新领取创建新值 | `_owned`、heartbeat、report_progress、finish |
| `task_pending_ops.claimed_at` | 当前租约续期时间 | heartbeat 更新，过期重领检查 |
| `task_pending_ops.fail_count` | 队列失败/中断次数；队列返回的 task.attempt 为 fail_count+1 | document_queue_repository.claim/finish |
| `knowledge_processing_spans.attempt` | 文档解析尝试编号；按同文档 max+1 创建 | claim_document_processing；阶段日志和 ES 文档 attempt |
| `knowledge_processing_spans.input.parser_state` | 解析任务恢复状态；含 processing_id/processing_started_at | 重新领取处和解析器 |
| `chunks.content_revision` | 单片段修订号 | 编辑入口、生成问题写入、reindex 前检查、发布索引后检查、命中物化 |
| `wiki_pages.version` | 页面当前编辑修订号 | 人工/Agent 修改的 expected_version |
| Wiki 生成内存快照 | 生成输入是否仍相同：title/wiki_config/chunks | wiki_pending_repository._ingest 入库检查 |

文档队列使用 PostgreSQL advisory lock 控制全局名额，文档领取使用行锁；worker heartbeat 失去领取权时取消其执行协程并等待清理。配置刷新遇到 processing/finalizing/unprocessed、摘要处理中或存在后续子任务，会暂缓该文档，见 [prepare_configuration_document](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/management/repository.py:336)。Wiki/配置 pending 可以扫描可领取范围恢复唤醒；Wiki 还使用 Redis inflight 限制同库并行批次。

`attempt` 与队列失败次数采用两套编号。`replace_chunks` 只接受库 ID、文档 ID 与新片段，检查文档未删除且未取消；它没有接收当前 attempt 或 owner。ES `replace_document` 先按文档范围删除 document/generated_question 记录，再写入带 attempt 的记录；取消补偿按 attempt 删除。单片段 reindex 在 ES 写入前后核对 content_revision，ES bulk 本身按固定 source_key 覆盖，未使用外部版本号 CAS；若旧 ES 结果晚到，读取端会因数据库 revision/hash 不符过滤它。上述边界应作为复制时的并发适配依据，不能把 span.attempt 当作所有写入都已使用的数据库条件。

证据：[租约与取消执行](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/document_queue_service.py:102)、[owner 检查](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/tasks/document_queue_repository.py:220)、[单片段重新索引](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/chunks/chunk_service.py:208)、[ES bulk](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/indexing/elasticsearch_vector_store.py:225)。

## 17. PostgreSQL 之外与核心表之外的直接依赖

### 17.1 Elasticsearch 记录

当前源码没有独立 PostgreSQL embedding 表。Elasticsearch 同时提供文档/FAQ 的关键词和向量检索，index 名称及连接配置由运行时 KnowledgeSettings 提供。其 mapping 在 [ensure_index](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/indexing/elasticsearch_vector_store.py:107) 创建，记录在 [_record](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/indexing/elasticsearch_vector_store.py:305) 组装。

| ES 字段 | mapping | 含义/来源 |
| --- | --- | --- |
| `knowledge_base_id` | keyword | 所属库 UUID；查询范围 |
| `document_id` | keyword | 所属文档/FAQ UUID |
| `chunk_id` | keyword | 对应 PostgreSQL chunk；回填定位 |
| `source_type` | keyword | document/faq/generated_question 等来源类别 |
| `source_id` | keyword | 当前来源 ID |
| `source_key` | keyword | 唯一索引记录键，也是 ES `_id`；普通片段为 chunk:UUID |
| `chunk_type` | keyword | text/summary/image_ocr 等类型 |
| `content` | text | 索引文本，普通文档包含标题/章节上下文/正文 |
| `content_hash` | keyword | 对应源内容摘要值；回填核验 |
| `content_revision` | integer | 对应 chunk 当前修订号 |
| `matched_question` | text，含 keyword 子字段 | FAQ 或生成问题命中信息 |
| `category_id` | keyword | FAQ 类别字段；记录构造保留可选值 |
| `is_recommended` | boolean | FAQ 推荐标记 |
| `is_enabled` | boolean | chunk/FAQ 当前启用状态 |
| `document_enabled` | boolean | 文档启用状态；默认输入为 true |
| `embedding_identity` | keyword | 运行时 embedding 模型身份；向量查询匹配同一模型 |
| `embedding` | dense_vector | 可为空；有向量时按实际 dims 创建 cosine 索引 |
| `attempt` | integer | 解析 attempt；单片段补写使用 0，取消文档处理按 attempt 清理 |
| `document_type` | keyword | DARPA 材料类型，从文档 metadata 复制 |
| `program_nids` | keyword | DARPA 项目 ID 数组 |
| `notice_ids` | keyword | DARPA/SAM 公告标识数组 |

`dimension` 是写入函数的参数，用于校验向量与 mapping，并未作为字段写入 `_record`。删除文档和全文重建需要同时维护 ES 与 PostgreSQL；只复制 14 张表无法获得原检索行为。Wiki 搜索目前直接查询 PostgreSQL 的 wiki_pages。

### 17.2 文件存储与 Redis

知识资源使用 [SystemKnowledgeStorageResolver](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/storage/storage_resolver.py:9)：配置 MinIO endpoint 时建立 MinioKnowledgeStorage，否则使用 data_root 下配置的本地目录；当前 resolver 的所有库/文档/资源共享同一个 base_storage。原件、parsed.md、图片和附件均经 resources.physical_path 定位，连接凭据由运行时配置提供。

Redis 用于任务 broker 及运行协调：Wiki 同库 inflight 配额、解析器并发准入/租约、模型请求并发与冷却时间。相关入口为 [wiki_inflight](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/wiki/generation/wiki_inflight.py:48)、[parser_admission](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/documents/parsing/parser_admission.py:518)、[request_control](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/model_factory/request_control.py:60)。持久化文档任务真值仍在 task_pending_ops；Redis 还承担执行协调，部署迁移需要一并配置。

### 17.3 身份与 DARPA 专用关系表

| 外部对象 | 本知识模块实际依赖 | 接入时需要保留的含义 |
| --- | --- | --- |
| `user_account` | FK 使用 id；权限查询读 id/role/is_active | creator_user_id、target_user_id 和 actor/editor 字符串必须转换为目标项目用户身份 |
| `darpa_program` | material_relations 查询 nid/title | program_nids 的领域项目名称解析 |
| `sam_opportunity` | 查询 sam_unique_id/title/notice_type | notice_ids 中 sam 与 sbir_topic 的公告解析 |
| `darpa_program_sam_mapping` | 查询 sam_id/program_nid | 将公告关联到 DARPA 项目 |
| Agent session 的知识 scope | 请求侧携带 knowledge_base_ids/document_ids，访问时检查 | 可访问资料范围，当前核心 schema 没有空间成员表 |

关系查询的完整证据是 [load_material_relations](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/persistence/material_relations.py:7)。`notice_ids` 以 `sam:<source_id>` 或 `sbir_topic:<source_id>` 区分来源，无前缀的历史 ID 只查普通 SAM 公告。这些键也进入 DARPA 专用检索过滤，不宜直接当成 AI4SS 通用资料关系。

权限入口 [require_system_actor](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/access/authorization.py:9) 要求活动 admin；Agent scope 的 [wiki_scope_predicate](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/app/modules/knowledge/access/agent_scope_repository.py:52) 用 source_refs 的文档 ID 与本次文档范围联查，并排除 index 页。source_refs 的实际字符串格式会参与权限 SQL。

## 18. ORM、迁移与消费者差异

迁移链的关键节点如下。日期属于迁移文件名称，应用状态以各 upgrade 代码为准。

| Revision | 对当前 schema 的影响 | 证据 |
| --- | --- | --- |
| `20260922_0046` | 创建当前 14 表，迁移旧数据，删除原 knowledge_* 实体/关系/配置/索引登记表；启用 pgcrypto、pg_trgm | [upgrade](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/alembic/versions/20260922_0046_rebuild_weknora_knowledge_schema.py:1260) |
| `20260923_0047` | 给 knowledge_bases 增 embedding_model_id、summary_model_id；回填后设置 NOT NULL；规范化配置 JSON | [配置迁移](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/alembic/versions/20260923_0047_knowledge_configuration.py:38) |
| `20261008_0048` | 从 vlm_config 移除 model_id，统一保留在 image_processing_config | [模型配置迁移](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/alembic/versions/20261008_0048_single_vision_model.py:12) |
| `20261012_0049` | 知识库 CHECK 增加 darpa，新增 document_queue，创建 uq_document_pending；识别既有 DARPA 交付库 | [队列迁移](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/alembic/versions/20261012_0049_document_queue.py:12) |
| `20261016_0055/0056` | 0055 加 snapshot 与写入 guard；0056 已删除该列与全部 guard | [移除 snapshot](/home/Shaokun.Tang/Projects/LifeKernel/tmp/ai4ss-schema-20261104/darpa/alembic/versions/20261016_0056_remove_knowledge_snapshot.py:12) |

本次用 Python 标准库 AST 读取 ORM 与迁移，逐列比较名称、类型、nullable、server_default、Identity 和列内 FK，并人工检查表级唯一约束、CHECK 与索引：当前 14 表的 228 列与上述有效迁移定义一致。检查脚本仅解析源码，没有导入应用或访问数据库；脚本位于本次被 Git 忽略的中间材料目录。库内另有 PostgreSQL schema 回归测试，检查当前迁移结果与 ORM 列/约束/索引的一致性。

需要区分的差异有具体来源：

- 0046 单独创建时 type CHECK 只有 document/faq；0049 才扩展 darpa，故建表时应采用完整有效迁移链。
- 0047 写入的是当时的配置值，当前 Pydantic 默认值已演进，例如 summary_enabled、VLM 语言与生成参数；JSONB 类型相同并不代表现有行已补齐所有新默认键。
- ORM 的 `onupdate` 与 Python `default` 不会成为数据库 UPDATE 触发器或 server default；直接 SQL 写入须承担相同业务职责。
- `wiki_pages.page_type` 的 ORM/DB 默认是 summary，公开 `WikiContent` 默认是 concept；实际创建经过 API schema 时采用输入层默认。
- span 成功状态枚举 done 与实际写入 completed 有差异；通用 audit_repository 的遗留列名与当前有效业务写入有差异，详见对应表。
- `relation_chunks/indirect_relation_chunks/video_info` 等保留列存在，但当前业务没有对应生产/读取路径；graph_enabled 和 extract_config.enabled 还被配置校验要求关闭。

0046 的 upgrade 含旧表删除，downgrade 显式不可逆；复制结构到已有项目应提取目标 schema 并编写目标迁移，直接运行这份历史重建脚本会影响它列出的旧表。当前源码也没有 snapshot 冻结列，不能照旧设计文档恢复该已移除对象。

## 19. 复制到其他项目时必须适配的字段与行为

| 需要适配的部分 | DARPA 的真实机制 | 迁移时应明确的决定 |
| --- | --- | --- |
| 用户与空间归属 | creator_user_id/target_user_id 连接整数 user_account；核心表无 workspace/tenant；入口 admin | 接到目标项目已有身份、空间和访问规则；连带修改范围索引与授权查询 |
| 知识库类型 | type=darpa 要求专用导入且要求关闭 Wiki，普通上传拒绝 darpa | 目标知识库类型与导入入口；保留需要的业务限制 |
| DARPA 领域元数据 | metadata/ES 使用 program_nids、notice_ids、document_type，material_relations 查询三张领域表 | 用目标领域资料关系替换这些消费者；不要复制 SAM 专用关联作为通用知识关系 |
| 模型及配置 JSON | application:* 运行时模型标识；image_processing_config 的模型；VLM 默认 DARPA 指令 | 接到目标模型配置、提示词和解析器目录，迁移已有 JSON 值 |
| 资源路径与使用关系 | resource://handle、共享 base_storage、owner_type=knowledge、bindings 引用计数 | 目标 storage 的 object key、稳定资源 URL、访问检查和删除恢复方式 |
| 片段身份与版本 | UUID、content_revision、content_hash；重解析物理替换旧 chunks | 目标重解析历史、引用追溯与外部索引重建方式 |
| 文档任务恢复 | pending payload.owner/dispatch_token、claimed_at；span.attempt 独立编号 | 每次回写采用哪个当前身份，如何限制旧尝试写入及清理 ES |
| Wiki 来源表示 | source_refs 为 UUID与标题的字符串；sources 保存按来源贡献；作用域 SQL 按分隔符取 ID | 目标来源格式、权限 SQL、删除/撤回和多来源合成规则 |
| Wiki 历史范围 | revision 保存六个正文相关字段，恢复保留当前来源/目录 | 是否需要历史来源、chunk_refs、page_metadata 和目录的完整追溯 |
| 链接维护 | slug 双链、应用重建 in_links、Agent 改名同步正文及 issue.slug | 目标稳定页标识、重命名以及批量编辑的一致性 |
| 检索实现 | ES 文档关键词+向量，PG 回填验证；Wiki 搜索当前 ILIKE | 索引 mapping、重建/删除、查询表达式与状态过滤一起迁移 |
| 审计和重试记录 | audit details 参与 FAQ 完成结果恢复；失败任务 payload 按类型不同 | 目标事件字段、任务类型与重提方法保持可恢复 |

这些适配项是固定提交中已存在的依赖和行为；AI4SS 最终采用哪些表、如何连接空间资料与知识素材，由对应目标设计说明确定。
