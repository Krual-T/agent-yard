---
type: Research
title: WeKnora 知识库数据库字段手册
description: 按固定源码提交核对 PostgreSQL 迁移、Go 模型与真实消费者，列出知识、Wiki、文件资源和直接支撑表的完整字段与读写关系。
status: draft
tags: [AI4SS, WeKnora, 数据库, 知识库, Wiki, schema]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:45:57+08:00"
sources:
  - id: weknora-source
    resource: https://github.com/Tencent/WeKnora/tree/e3fb2335bf3f8cadd32142380c60b2677a27bf99
    title: Tencent/WeKnora 固定源码提交 e3fb2335
---

# WeKnora 知识库数据库字段手册

本文核对的版本是 `Tencent/WeKnora@e3fb2335bf3f8cadd32142380c60b2677a27bf99`，核对日期为 2026-11-04。证据来自该提交的 PostgreSQL `migrations/versioned/*.up.sql`、Go 类型、repository 和 service；没有连接 WeKnora 线上数据库。字段表表达“按该提交完整执行迁移得到的结构”，生产实例还需核对已应用迁移版本。应用可通过 `AUTO_MIGRATE=false` 关闭自动迁移，迁移失败也可能继续启动，源码版本与实例结构需要分别确认。[启动迁移入口][migration-runtime]

范围覆盖 28 张知识核心及直接支撑表，共 407 个数据库列。`tenants`、`users`、`models`、`organizations`、组织成员、`sessions/messages` 等只作为外部关联说明；它们完整的账号、聊天与权限字段不属于本手册。向量驱动可能使用外部向量数据库；本文完整列出 PostgreSQL 的 `embeddings` 结构，不把它当成所有部署都必备的表。

阅读约定：`timestamptz` 表示 `timestamp with time zone`；`timestamp` 表示无时区列；“无”表示迁移未声明默认值；主键均隐含非空；“可空”完全按 SQL 约束判断，不以 Go 的零值或注释代替。每节先写该表的调用者和索引，再逐列说明用途与读写。业务引用不等于数据库外键，只有明确标为 FK 的关系由数据库约束。

## 1. 对象关系与职责

| 层次 | 表 | 一行代表什么、如何运作 |
| --- | --- | --- |
| 知识容器 | `knowledge_bases` | 一套资料集合、解析与索引配置；选择存储后端和向量后端 |
| 原始资料 | `knowledges` | 一份上传文件、URL、手写 Markdown 或 FAQ 容器；记录原件位置和处理状态 |
| 分类 | `knowledge_tags`、`knowledge_tag_relations` | 知识库内标签与文档多标签关联；FAQ 标签仍写在 `chunks.tag_id` |
| 可检索内容 | `chunks`、`chunk_revisions` | 当前解析片段及片段人工编辑的历史版本 |
| 图片浏览 | `chunk_images` | `chunks.image_info` 的数据库触发器投影，支持图库检索与分页 |
| 检索索引 | `embeddings` | 文本、问题、图片等检索来源的向量/BM25 索引副本 |
| 处理追踪 | `knowledge_processing_spans` | 某份资料某次解析的阶段树、耗时和错误 |
| Wiki 内容 | `wiki_pages`、`wiki_page_revisions` | 当前 Markdown 页面与被替换的内容版本 |
| Wiki 组织与纠错 | `wiki_folders`、`wiki_page_issues` | 可独立存在的目录、页面问题记录 |
| 文件身份 | `resources`、`resource_bindings`、`resource_access_grants` | 存储对象的稳定身份、多归属关系、临时访问能力 |
| 会话附件与产物 | `temporary_documents`、`message_artifacts` | 会话临时上传件的解析缓存、Agent 生成文件的归档清单 |
| 外部同步 | `data_sources`、`sync_logs` | 连接器配置、增量游标与每次同步结果 |
| 后端配置 | `storage_backends`、`vector_stores` | 对象存储实例与检索引擎实例 |
| 用户入口与共享 | `user_resource_favorites`、`user_kb_pins`、`kb_shares` | 个人置星、个人置顶、向组织共享知识库 |
| 活动与调度 | `audit_logs`、`task_pending_ops`、`task_dead_letters` | 谁做了什么、待处理操作、重试耗尽的失败记录 |

资料导航使用 `knowledges.folder_path`，没有独立的资料目录表；Wiki 使用 `wiki_folders` 保存空目录和父子关系。Wiki 网络由页面的 `out_links/in_links`、来源引用以及源文档摘要页计算，当前范围内没有独立 `wiki_edges` 表。[资料目录模型][knowledge-folder] [Wiki 网络计算][wiki-graph]

## 2. 知识容器、资料、标签

### 2.1 `knowledge_bases`

写入方是知识库创建/配置服务；上传、解析、检索、Wiki 生成、自动标签和概况聚合读取这里的配置。`type` 为 `document/faq/wiki`，四条索引管线再由 `indexing_strategy` 独立控制。`vector_store_id` 在 Go 模型中标为仅创建可写，资料存在后更换 embedding 模型也受服务约束。[SQL 初始结构][m-init] [模型与配置][kb-model] [配置服务][kb-service]

索引：PK `id`；`idx_knowledge_bases_tenant_id(tenant_id)`；`idx_knowledge_bases_tenant_creator(tenant_id,creator_id)`；`idx_knowledge_bases_storage_backend(tenant_id,storage_backend_id)`；`idx_knowledge_bases_tenant_vector_store(tenant_id,vector_store_id)`。vector_store_id 的迁移刻意不声明 FK，环境配置生成的虚拟实例 ID 也可能出现在此列。[创建者迁移][m-rbac] [存储迁移][m-storage] [向量绑定迁移][m-vector-binding]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / `uuid_generate_v4()` | 创建时生成；资料、Wiki、标签、共享与配置访问的集合标识 |
| `name` | varchar(255) | 否 / 无 | 用户写入名称；列表、选择器、Agent 工具显示 |
| `description` | text | 是 / 无 | 用户编写的集合说明；展示与 Agent 理解范围；机器概况另存 `generated_profile` |
| `tenant_id` | integer | 否 / 无 | 创建时写工作区；所有集合访问先落实租户范围 |
| `chunking_config` | jsonb | 否 / 历史分块对象，见下文 | 配置服务写；解析器、分块器、表格摘要任务读 |
| `image_processing_config` | jsonb | 否 / `{"enable_multimodal":false,"model_id":""}` | 配置服务写；图片描述、OCR、属性观察、图片向量管线读 |
| `embedding_model_id` | varchar(64) | 否 / 无 | 创建/允许的配置更新时写；分块和检索索引解析模型 |
| `summary_model_id` | varchar(64) | 否 / 无 | 摘要默认模型；自动标签、Wiki、概况可继承它 |
| `cos_config` | jsonb | 否 / `{}` | 历史存储配置；模型保留 `StorageConfig` 映射供兼容读取 |
| `vlm_config` | jsonb | 否 / `{}` | 图片描述模型与指令；解析服务读取 |
| `extract_config` | jsonb | 是 / NULL | 实体关系抽取配置；图抽取服务读取 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 创建时写；列表排序与时间展示 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 更新时由应用维护；列表与变更显示 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除标记；活跃集合查询排除 |
| `is_temporary` | boolean | 否 / false | 临时集合标记；列表隐藏临时容器 |
| `type` | varchar(32) | 否 / `'document'` | 创建时选择处理类型；上传/FAQ/Wiki 能力分支读取 |
| `faq_config` | jsonb | 是 / 无 | FAQ 问答与相似问的索引策略 |
| `question_generation_config` | jsonb | 是 / NULL | 问题生成模型、开关、数量和指令；解析后增强任务读取 |
| `storage_provider_config` | jsonb | 是 / NULL | 历史 provider 选择；未绑定具体存储实例时作为兼容回退 |
| `is_pinned` | boolean | 否 / false | 历史工作区级置顶列；当前 `KnowledgeBase` 用 `gorm:"-"`，不读写该列 |
| `pinned_at` | timestamptz | 是 / NULL | 历史置顶时间；当前响应值来自 `user_kb_pins` |
| `asr_config` | jsonb | 是 / 无 | 语音转写开关、模型和语言 |
| `vector_store_id` | varchar(36) | 是 / 无 | 创建时选择具体向量库；为空时走工作区/环境有效检索引擎 |
| `wiki_config` | jsonb | 是 / 无 | Wiki 生成模型、粒度、指令与并发配置 |
| `indexing_strategy` | jsonb | 是 / 无 | 四类管线开关；迁移对既有 NULL 行回填 vector+keyword 开启 |
| `creator_id` | varchar(36) | 是 / 无 | 创建者；判断贡献者是否仅可编辑自己的集合等 RBAC 规则时读取 |
| `storage_backend_id` | varchar(36) | 是 / 无 | 绑定 `storage_backends.id` 的具体实例；文件读写路由使用 |
| `auto_tag_config` | jsonb | 是 / 无 | 解析后从既有标签中自动选择；默认不主动启用 |
| `profile_config` | jsonb | 是 / 无 | 集合 AI 概况生成配置 |
| `generated_profile` | jsonb | 是 / 无 | 聚合任务写机器概况和生成状态；列表与 Agent 读取 |

`chunking_config` 的 SQL 历史默认是 `chunk_size=512,chunk_overlap=50,split_markers=["\n\n","\n","。"],keep_separator=true`。当前 Go 字段为 `chunk_size/chunk_overlap/separators/parser_engine_rules/enable_parent_child/parent_chunk_size/child_chunk_size/strategy/token_limit/languages/table_metadata_instructions`；`parser_engine_rules[]` 含 `file_types/engine/xlsx_first_row_as_header`。迁移默认中的 `split_markers/keep_separator` 与当前结构体键名并不相同，不能据 SQL 默认推断当前服务实际解析参数。[分块配置模型][kb-chunk-config]

其余 JSON 的实际关键结构：

| 列 | 当前结构与消费含义 |
| --- | --- |
| `image_processing_config` | `model_id/image_actions/image_attrs_enabled/image_pipeline/image_pipeline_params/image_vector_enabled`；管线参数按 `default.caption_enabled` 等槽位读取；历史默认里的 `enable_multimodal` 不是当前结构体字段 |
| `vlm_config` | `enabled/model_id/description_language/custom_instructions`；还兼容 `model_name/base_url/api_key/interface_type` |
| `asr_config` | `enabled/model_id/language`；开关和模型同时有效才执行转写 |
| `extract_config` | `enabled/text/tags/nodes/relations/custom_instructions`；限定抽取类型、示例和说明 |
| `faq_config` | `index_mode=question_only|question_answer`，`question_index_mode=combined|separate` |
| `question_generation_config` | `enabled/model_id/question_count/custom_instructions`；问题作为独立检索来源回指原 chunk |
| `storage_provider_config` | `{provider}`；凭证与具体实例配置在存储后端管理 |
| `cos_config` | 历史 `secret_id/secret_key/region/bucket_name/app_id/path_prefix/provider` 等；仅记录结构，不记录凭证值 |
| `indexing_strategy` | `vector_enabled/keyword_enabled/wiki_enabled/graph_enabled`；反序列化 NULL 时应用返回历史默认策略 |
| `wiki_config` | `auto_generate/synthesis_model_id/max_pages_per_ingest/extraction_granularity/content_instructions/extraction_instructions/ingest_batch_size/ingest_map_parallel/ingest_reduce_parallel/ingest_max_inflight`；SQL 注释中的 `auto_ingest/wiki_language` 已不能代表当前结构 |
| `auto_tag_config` | `enabled/model_id/max_tags/skip_if_tagged`；模型默认继承摘要模型，默认最多 3 个标签，上限 10，默认跳过已有标签的资料 |
| `profile_config` | `enabled/model_id/custom_instructions` |
| `generated_profile` | `gist/topics/typical_questions/stats/aggregate_hash/status/error/model_id/generated_at`；`stats` 含文档数、已概况文档数、文件类型/标签/主题/文档类型计数、顶层目录和时间范围 |

来源：[图像/模型/FAQ 配置][kb-image-config] [WikiConfig][wiki-config] [IndexingStrategy][indexing] [集合概况结构][kb-profile]。`KnowledgeCount/ChunkCount/IsProcessing/ProcessingCount/ShareCount/CreatorName` 以及当前响应的 `IsPinned/PinnedAt` 都是查询或调用者上下文补出的值，不新增数据库列。

### 2.2 `knowledges`

写入路径包括文件/URL 导入、手写内容、FAQ 导入、外部同步、重新解析和删除；读取方包括资料列表、解析任务、检索证据、Wiki 来源展开、原件下载、表格分析。它把资料身份、原件、解析状态与摘要集中在同一行。[创建与入队][knowledge-create] [Knowledge 模型][knowledge-model]

索引：PK `id`；单列 `tenant_id/knowledge_base_id/parse_status/enable_status/summary_status`；`(tenant_id,knowledge_base_id,folder_path)`；活跃资料的表达式 `(knowledge_base_id,(metadata->>'external_id') text_pattern_ops)`。原 `tag_id` 已在迁移 63 删除，标签通过关联表读取。[目录迁移][m-folder] [外部 ID 索引][m-external-id] [多标签迁移][m-tags]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / `uuid_generate_v4()` | 创建资料时生成；chunk、来源引用、处理任务和原件访问回指 |
| `tenant_id` | integer | 否 / 无 | 所属工作区；读写隔离、用量归属 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 所属集合；列表、配置解析和批量删除依据 |
| `type` | varchar(50) | 否 / 无 | `file/url/manual/faq` 等处理入口；上传服务显式赋值 |
| `title` | varchar(255) | 否 / 无 | 资料展示标题；上传初始通常取文件名；列表与 Wiki 引用读取 |
| `description` | text | 是 / 无 | 资料说明/生成摘要；详情、检索与 Wiki 读取 |
| `source` | varchar(2048) | 否 / 无 | URL 或来源标识；URL 导入、手写来源和去重使用 |
| `parse_status` | varchar(50) | 否 / `'unprocessed'` | SQL 历史默认；当前创建显式写 pending，处理状态见下文 |
| `enable_status` | varchar(50) | 否 / `'enabled'` | 当前资料是否启用；文件创建先写 disabled，解析完成路径更新 |
| `embedding_model_id` | varchar(64) | 是 / 无 | 创建时记录所用 embedding 模型；重建/迁移索引读取 |
| `file_name` | varchar(255) | 是 / 无 | 原件展示名称；上传、下载、关键词筛选使用 |
| `file_type` | varchar(50) | 是 / 无 | 扩展名/资料类型；解析器路由及 CSV/Excel 分析使用 |
| `file_size` | bigint | 是 / 无 | 原文件字节数；配额、展示与重复检查 |
| `file_path` | text | 是 / 无 | 原件稳定资源引用或兼容存储路径；解析、下载、DuckDB 装载读取 |
| `file_hash` | varchar(64) | 是 / 无 | 原件内容摘要；上传去重和 source locator 的来源版本核对 |
| `storage_size` | bigint | 否 / 0 | 处理后索引等存储用量；租户统计与删除回收使用 |
| `metadata` | jsonb | 是 / 无 | 内部导入、来源与处理状态扩展；各服务按约定键读写 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 创建/重复上传刷新时写；列表排序 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 内容、状态变化时写；筛选/排序 |
| `processed_at` | timestamptz | 是 / 无 | 完成处理时写；展示处理完成时点 |
| `error_message` | text | 是 / 无 | 失败路径写；资料详情、重试提示读取 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除；常规查询排除 |
| `summary_status` | varchar(32) | 是 / `'none'` | 摘要任务的 none/pending/processing/completed/failed |
| `last_faq_import_result` | json | 是 / NULL | FAQ 导入任务写统计、失败文件、耗时和展示状态；注意 SQL 类型为 json |
| `channel` | varchar(50) | 否 / `'web'` | web/api/browser_extension/feishu/notion 等接入渠道；展示与筛选使用 |
| `pending_subtasks_count` | integer | 否 / 0 | 待完成增强任务计数；原子递减到 0 后推动 finalizing → completed |
| `custom_metadata` | jsonb | 否 / `{}` | 用户描述性键值；编辑接口写，检索上下文/资料详情读；与内部 metadata 分开 |
| `folder_path` | varchar(1024) | 否 / `''` | 集合内逻辑目录；上传路径拆分、目录导航与搬移更新；不改变物理文件路径 |
| `profile` | jsonb | 是 / 无 | 摘要同轮生成的 `gist/topics/doc_type/typical_question`；集合概况聚合读取 |

当前解析状态为 `pending → processing → finalizing → completed`，另有 `failed/deleting/cancelled`。`finalizing` 表示主解析已有可用结果、增强任务仍在运行；Wiki 等任务也可占用待完成计数。取消保留已有资料/chunk/index，重新解析另开 attempt；attempt 的持久记录在处理 span 中。[状态定义][knowledge-status] [计数迁移][m-subtasks] [原子完成实现][knowledge-repo]

`metadata` 中实际使用的键包括：外部同步的 `datasource_id/external_id`；手写 Markdown 的顶层 `content/format/status/version/updated_at`；单文件配置覆盖 `process_overrides`；移动/复制恢复状态 `_knowledge_transfer`。手写的 `version` 是当前元信息版本，当前 schema 没有对应 `knowledge_revisions` 表。`last_faq_import_result` 包含 `total_entries/success_count/failed_count/partial_failed_count/skipped_count/merged_count/added_count/import_mode/imported_at/task_id/failed_entries_url/display_status/processing_time`。[手写与覆盖结构][knowledge-metadata] [FAQ 导入结果][faq-result]

`Tags`、`DescriptionSpecified` 是 `gorm:"-"` 字段，不是列；前者由 `knowledge_tag_relations` 批量回填，后者区分更新请求中省略说明与主动清空说明。

### 2.3 `knowledge_tags`

标签服务创建、改名、排序与删除；资料列表、FAQ 分类和自动标签读取。PK `id`；唯一 `(tenant_id,knowledge_base_id,name)`、`seq_id`；普通 `(tenant_id,knowledge_base_id)`。名称唯一索引没有 `deleted_at` 条件。迁移保留 `deleted_at`，Go `KnowledgeTag` 没有该字段，当前 repository 按模型删除会硬删除标签行。[建表][m-tags-init] [自增编号迁移][m-seq] [标签模型][tag-model] [标签读写][tag-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 标签身份；文档关联和 FAQ chunk 使用 |
| `tenant_id` | integer | 否 / 无 | 工作区隔离 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 标签仅属于一个集合；列出可选标签 |
| `name` | varchar(128) | 否 / 无 | 用户创建/改名；自动标签模型从已存名称选择 |
| `color` | varchar(32) | 是 / 无 | 标签展示颜色 |
| `sort_order` | integer | 否 / 0 | 用户排序；列表读取 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 标签创建时点 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 标签更新时点 |
| `deleted_at` | timestamptz | 是 / 无 | SQL 遗留列；当前 Go 模型不维护 |
| `seq_id` | bigint | 否 / `nextval('knowledge_tags_seq_id_seq')` | 面向外部 API 的整数编号；序列初始值 10000000 |

### 2.4 `knowledge_tag_relations`

设置标签时在事务中验证标签和文档归属，再替换/追加关联；读取资料时批量回填标签。PK `(knowledge_id,tag_id)`；单列索引各一；没有 SQL FK，租户边界由关联对象和服务检查实现。删除文档或标签的服务清理关联。[迁移][m-tags] [实际读写][tag-rel-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `knowledge_id` | varchar(36) | 否 / 无 | 文档身份；按文档读标签或删除关联 |
| `tag_id` | varchar(36) | 否 / 无 | 标签身份；按标签筛选文档 |
| `created_at` | timestamptz | 是 / NOW() | 记录建立关联的时点 |

## 3. 分块、检索与处理追踪

### 3.1 `chunks`

解析器、FAQ 导入、表格摘要、图抽取、图片处理和 Wiki 检索同步均可写不同 `chunk_type` 的片段。读方包括检索、片段编辑器、引用定位、邻居/父片段扩展、Wiki 来源和 `data_schema`。原始资料正文片段与衍生片段共享表，但每条索引仍可对应不同 `source_type`。[Chunk 模型][chunk-model] [解析写入][chunk-process] [片段仓储][chunk-repo]

索引：PK `id`；唯一 `seq_id`；普通 `parent_chunk_id`、`tag_id`、`(knowledge_base_id,tenant_id)`、`(knowledge_id,is_enabled,deleted_at)`。迁移 100 已删除旧 `chunk_type/content_hash/(tenant_id,knowledge_id)` 索引。模型 `DeletedAt` 带 index 标签不代表 versioned SQL 必然创建了独立 deleted_at 索引。[查询索引][m-chunk-index] [索引删除][m-index-diet]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / `uuid_generate_v4()` | 片段身份；检索索引、引用、邻接与修订回指 |
| `tenant_id` | integer | 否 / 无 | 片段所属工作区；读写过滤 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 集合内片段查询和批量索引清理 |
| `knowledge_id` | varchar(36) | 否 / 无 | 来源资料身份；重解析、删除和证据展开 |
| `content` | text | 否 / 无 | 当前有效片段文字；解析写入、用户可编辑，检索与生成读取 |
| `chunk_index` | integer | 否 / 无 | 资料内顺序；重组正文和分页 |
| `is_enabled` | boolean | 否 / true | 可独立停用片段；索引同步与检索过滤使用 |
| `start_at` | integer | 否 / 无 | 解析文本内起点；定位和邻居上下文使用 |
| `end_at` | integer | 否 / 无 | 解析文本内终点 |
| `pre_chunk_id` | varchar(36) | 是 / 无 | 前片段；重组与邻居扩展读取 |
| `next_chunk_id` | varchar(36) | 是 / 无 | 后片段；同上 |
| `chunk_type` | varchar(20) | 否 / `'text'` | 决定正文/父片段/图片/摘要/FAQ/表格/Wiki 等消费方式 |
| `parent_chunk_id` | varchar(36) | 是 / 无 | 子片段对应父正文；图片衍生片段也借它回到原文 |
| `image_info` | text | 是 / 无 | JSON 数组文本，记录图片引用/OCR/描述/属性；图库投影触发器读取 |
| `relation_chunks` | jsonb | 是 / 无 | 直接关联片段 ID 数组；图关系与证据展开 |
| `indirect_relation_chunks` | jsonb | 是 / 无 | 间接关联片段 ID 数组 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 片段创建时点；图库按上传时间排序 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 内容/状态更新；图库选同图最新副本 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除；重解析成功后可清理被替换旧片段 |
| `metadata` | jsonb | 是 / 无 | FAQ 问答或文档生成问题等结构；索引构造读取 |
| `tag_id` | varchar(36) | 是 / 无 | FAQ 单标签；FAQ 列表和检索过滤使用 |
| `status` | integer | 否 / 0 | 0 默认、1 已存储、2 已索引；处理任务更新 |
| `content_hash` | varchar(64) | 是 / 无 | FAQ 内容差异比较等使用；当前迁移无该列索引 |
| `flags` | integer | 否 / 1 | 位标志；bit 0 表示推荐候选 |
| `seq_id` | bigint | 否 / `nextval('chunks_seq_id_seq')` | 外部 API 的 FAQ 整数编号，序列初始值 100000000 |
| `video_info` | text | 是 / 无 | 迁移 33 添加的历史视频信息；当前 Chunk 模型无映射，当前上传服务拒绝视频 |
| `source_content` | text | 否 / `''` | 保存编辑前解析原文；新行可延迟到首次编辑才从 content 回填 |
| `content_revision` | integer | 否 / 0 | 每次人工编辑/回滚递增；乐观并发检查和生成问题版本关联 |
| `index_status` | varchar(16) | 否 / `'ready'` | ready/processing/failed；标识当前编辑版是否已同步检索存储 |
| `last_editor_id` | varchar(64) | 否 / `''` | 当前版本编辑者；保存历史版本快照时复制到 revision.editor_id |
| `context_header` | text | 否 / `''` | 标题路径；向量输入在正文前拼接它，后续编辑重建索引继续使用 |
| `source_locators` | jsonb | 是 / 无 | 原文件页/区域/工作表行/音频时间等证据定位；解析写，引用查看器读；人工改正文时清空 |

`chunk_type` 的当前常量包括 `text,parent_text,image_ocr,image_caption,image_vector,summary,entity,relationship,faq,web_search,table_summary,table_column,wiki_page`。`parent_text` 用于上下文扩展；`image_vector` 的 embedding 来自图片，重建时需要保留这项来源区别。[类型常量][chunk-model]

JSON 关键结构：

- `metadata` 的 FAQ 结构为 `standard_question/similar_questions/negative_questions/answers/answer_strategy/version/source`；文档结构为 `generated_questions:[{id,question,content_revision}]`、`generated_questions_revision`。[FAQ 与问题结构][faq-metadata]
- `image_info` 为 `[{sha256,url,original_url,start_pos,end_pos,caption,ocr_text,attrs}]`；属性观测映射位于 `attrs.attrs`，未观测属性缺键；图库从这个路径投影。[图片结构][chunk-image-model]
- `source_locators` 为对象数组，公共键 `type/mapping/partial/source_id/source_hash/title/quote`；位置按类型使用 `page/bbox`、`block`、`slide`、`sheet/row_start/row_end`、`start/end`、`start_ms/end_ms` 或 `section`。页、幻灯片、行、章节等序号从 1 开始；text 的 start/end 是 rune 偏移；bbox 为归一化页面区域。空列表按 SQL NULL 保存。[定位结构][source-locator]

### 3.2 `chunk_revisions`

编辑服务仅接受 `text/image_ocr/image_caption`，把被替换版本写入历史，并以 `id+tenant_id+expected content_revision` 条件更新当前片段；两步在同一事务中，冲突会撤销。正文变化会清空原文件定位 `source_locators`。回滚读取历史内容和启用状态，再复用编辑路径生成一个新的当前版本；索引同步失败时已保存的正文保留，当前 `index_status` 标为 failed。PK `id`；唯一 `(chunk_id,revision)`；索引 `(tenant_id,chunk_id)`。[迁移][m-chunk-edit] [原子保存][chunk-revision-save] [编辑/回滚服务][chunk-edit]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 单条修订身份；应用生成 |
| `tenant_id` | bigint | 否 / 无 | 历史查询隔离 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 快照所属集合，便于回溯 |
| `knowledge_id` | varchar(36) | 否 / 无 | 快照所属资料 |
| `chunk_id` | varchar(36) | 否 / 无 | 被快照的片段；历史列表与回滚定位 |
| `revision` | integer | 否 / 无 | 被替换的版本号；与 chunk_id 的组合唯一 |
| `content` | text | 否 / `''` | 当时正文；diff、查看、回滚读取 |
| `is_enabled` | boolean | 否 / true | 当时是否启用；回滚恢复 |
| `editor_id` | varchar(64) | 否 / `''` | 当时版本作者 |
| `edit_source` | varchar(16) | 否 / `'user'` | 当前编辑服务固定写 user；回滚也复用该路径，未单列 revert 来源 |
| `edited_at` | timestamptz | 否 / NOW() | 当时版本实际编辑时间 |
| `created_at` | timestamptz | 否 / NOW() | 该历史快照入库时间 |

历史表未保存 image_info、metadata、source_locators 或整份原文件，适用范围是片段内容版本。

### 3.3 `chunk_images`

这是数据库投影表，没有独立 `ChunkImage` 业务写模型。迁移创建触发器，将每个活跃 chunk 的 `image_info[]` 展开；图片内容变更重建投影，启用/状态/时间变化可原地更新，软删除/硬删除会移除投影。图库按 `image_key` 选最新片段副本再筛选分页。PK `(chunk_id,image_index)`；索引 `(knowledge_base_id,tenant_id,created_at,chunk_id,image_index)` 和 `(knowledge_base_id,tenant_id,image_key,updated_at,chunk_id,image_index)`。当 `pg_trgm` 可用时，另为 `caption/ocr_text` 各建 `gin_trgm_ops` GIN 索引并设置 `fastupdate=off`；扩展不可用时关键词查询扫描。[迁移与触发器][m-chunk-images] [图库消费者][image-gallery-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `chunk_id` | varchar(36) | 否 / 无 | 来源 chunk；触发器替换/删除定位 |
| `image_index` | integer | 否 / 无 | image_info 数组下标，从 0 起 |
| `tenant_id` | bigint | 否 / 无 | 从 chunk 复制；图库租户隔离 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 从 chunk 复制；集合图片列表 |
| `knowledge_id` | varchar(36) | 否 / 无 | 从 chunk 复制；图库显示来源资料 |
| `chunk_type` | varchar(20) | 否 / `''` | 来源片段类型；图片消费判断 |
| `image_key` | text | 否 / 无 | URL → original_url → chunk_id#index 回退，图库按它去重 |
| `url` | text | 否 / `''` | 存储图片引用；图片查看 |
| `original_url` | text | 否 / `''` | 原始图片引用；回退与定位 |
| `caption` | text | 否 / `''` | 图片描述；图库搜索和展示 |
| `ocr_text` | text | 否 / `''` | OCR 文字；图库搜索 |
| `attrs` | jsonb | 否 / `{}` | `image_info[i].attrs.attrs`；属性筛选 |
| `is_enabled` | boolean | 否 / true | 复制 chunk 启用状态；隐藏禁用结果 |
| `status` | integer | 否 / 0 | 复制 chunk 处理状态 |
| `created_at` | timestamptz | 是 / 无 | 复制 chunk 创建时间；上传顺序 |
| `updated_at` | timestamptz | 是 / 无 | 复制 chunk 更新时间；选同图最新副本 |

### 3.4 `embeddings`

仅在 PostgreSQL 检索驱动需要时创建，`app.skip_embedding=true` 会跳过。repository 接收 `IndexInfo`，维护文本和向量检索来源；正文、FAQ 问题、生成问题和图片可分别建立索引，`source_id/source_type` 唯一。它是可重建的检索存储，原件与编辑版正文仍在资源/knowledge/chunk 层。[条件迁移][m-embeddings] [数据库模型][embedding-model] [读写仓储][embedding-repo]

索引：PK `id`；唯一 `(source_id,source_type)`；单列 `is_enabled/knowledge_base_id/tag_id/knowledge_id/chunk_id`；BM25 索引覆盖 `id,knowledge_base_id,content,knowledge_id,chunk_id`；迁移含 3584、798、1024 维条件 HNSW，运行时还能按所用维度维护相应索引。没有 `tenant_id`，查询以已授权 `knowledge_base_id` 范围约束。[后补索引][m-embedding-fk-index] [动态 HNSW][embedding-hnsw]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | serial | 否 / 自增序列 | BM25 key_field 和内部结果标识 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 索引创建时间 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 索引刷新时间 |
| `source_id` | varchar(64) | 否 / 无 | 某正文/问题/图片索引来源的身份；upsert、删除定位 |
| `source_type` | integer | 否 / 无 | 区分来源类型；与 source_id 联合去重 |
| `chunk_id` | varchar(64) | 是 / 无 | 召回后回到可读片段；片段更新/删除索引 |
| `knowledge_id` | varchar(64) | 是 / 无 | 按资料删除/搬移索引 |
| `knowledge_base_id` | varchar(64) | 是 / 无 | 授权后的集合检索范围 |
| `content` | text | 是 / 无 | BM25 与重排读取文本；可包含 context_header 或问题文字 |
| `dimension` | integer | 否 / 无 | 向量维数；选择相应 halfvec cast/HNSW |
| `embedding` | halfvec | 是 / 无 | 模型生成的半精度向量；余弦相似检索 |
| `is_enabled` | boolean | 是 / true | 索引侧启用状态；由 chunk 状态同步 |
| `tag_id` | varchar(36) | 是 / 无 | FAQ 标签过滤；索引写入时复制 |

Go `pgVector` 将 `content/embedding` 标为 not null，versioned SQL 允许 NULL；本表以迁移约束为准。`pgVectorWithScore.Score` 是查询得分投影，迁移没有 `score` 列。

### 3.5 `knowledge_processing_spans`

SpanTracker 在上传解析、分块、embedding、多模态和后处理时写入；进度 API 按 `(knowledge_id,attempt)` 取平面记录，再组装树。PK `id`；唯一 `(knowledge_id,attempt,span_id)`；索引 `(knowledge_id,attempt)`、`(status,started_at)`、`parent_span_id WHERE parent_span_id IS NOT NULL`。该表没有 tenant_id，访问前必须先确认对所属资料的访问权限。[迁移][m-spans] [模型][span-model] [实际追踪器][span-tracker]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | bigserial | 否 / 自增序列 | 数据库记录身份 |
| `knowledge_id` | varchar(64) | 否 / 无 | 被处理资料；查询解析历史 |
| `attempt` | integer | 否 / 1 | 第几次解析；重新解析保留先前尝试 |
| `span_id` | varchar(64) | 否 / 无 | 本次 attempt 内节点身份 |
| `parent_span_id` | varchar(64) | 是 / 无 | 依赖/树层级；进度树和级联取消使用 |
| `name` | varchar(255) | 否 / 无 | 阶段或细分任务名；迁移 66 从 varchar(64) 扩宽 |
| `kind` | varchar(16) | 否 / 无 | root/stage/subspan/generation；决定展示层级与模型调用类型 |
| `status` | varchar(16) | 否 / 无 | pending/running/done/failed/skipped/cancelled；任务开始与终结更新 |
| `input` | jsonb | 是 / 无 | 阶段输入摘要，如 chunks_planned/image_count/language |
| `output` | jsonb | 是 / 无 | 结果计数，如 chunks_written/vectors_written/storage_bytes |
| `metadata` | jsonb | 是 / 无 | 额外追踪上下文，可含 langfuse_trace_id 等关联 |
| `error_code` | varchar(64) | 是 / 无 | 稳定错误码；前端映射处理建议 |
| `error_message` | text | 是 / 无 | 可展示错误摘要 |
| `error_detail` | text | 是 / 无 | 内部诊断详情；Go 默认 JSON 不输出 |
| `started_at` | timestamptz | 是 / 无 | 任务实际开始时间；卡住任务诊断 |
| `finished_at` | timestamptz | 是 / 无 | 任务终态时间 |
| `duration_ms` | bigint | 是 / 无 | 终态计算的耗时 |
| `created_at` | timestamptz | 否 / CURRENT_TIMESTAMP | span 入库时间 |
| `updated_at` | timestamptz | 否 / CURRENT_TIMESTAMP | span 最近状态变化 |

五阶段为 `docreader/chunking/embedding/multimodal/postprocess`。embedding 与 multimodal 共同依赖 chunking，postprocess 等待两者；阶段失败会把依赖它的未运行节点置 cancelled。`input/output/metadata` 是具体调用点写的 JSONMap，没有独立 JSON schema 表。[阶段依赖与类型][span-model]

## 4. Wiki 页面、目录、历史与问题

### 4.1 `wiki_pages`

Wiki ingest 从资料 chunk 提取实体/概念、生成文档摘要，按 slug 汇总到页面；人工编辑和 Agent 工具也通过页面服务写入。页面服务从正文解析出链，再增量维护目标页面反链。页面内容实际变化才增加 version 并写 revision；来源/目录等维护可以只更新元数据。[生成 Map/Reduce][wiki-map] [页面读写服务][wiki-service]

约束与索引：PK `id`；唯一 `(knowledge_base_id,slug) WHERE deleted_at IS NULL`；单列 knowledge_base_id、tenant_id、deleted_at、folder_id；组合 `(knowledge_base_id,page_type)`、`(knowledge_base_id,parent_slug)`、`(knowledge_base_id,page_type,wiki_path,sort_order,title)`、`(knowledge_base_id,folder_id)`。GIN 包括标题+正文 tsvector、source_refs jsonb_path_ops、source_refs 文本 tsvector、lower(title) trigram。`folder_id/parent_slug` 是应用引用，建表 SQL 没有 FK。[Wiki 建表][m-wiki] [补充索引][m-queue] [层级迁移][m-wiki-hierarchy]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 页面内部身份；revision.page_id 及检索同步使用 |
| `tenant_id` | bigint | 否 / 无 | 页面所属工作区；授权和跨集合查询过滤 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | Wiki 所属集合；slug 唯一的范围 |
| `slug` | varchar(255) | 否 / 无 | 稳定页面地址，如 entity/acme；链接、读取、去重与生成合并定位 |
| `title` | varchar(512) | 否 / `''` | 可读标题；编辑/生成写，目录、去重候选和搜索读 |
| `page_type` | varchar(32) | 否 / `'summary'` | summary/entity/concept/index/synthesis/comparison；生成与筛选使用 |
| `status` | varchar(32) | 否 / `'published'` | draft/published/archived；生成、发布和归档更新 |
| `content` | text | 否 / `''` | Markdown 当前正文；页面查看、工具读取、全文检索与链接解析 |
| `summary` | text | 否 / `''` | 目录与搜索用简短说明 |
| `parent_slug` | varchar(255) | 否 / `''` | 页面语义父级；与 folder_id 的目录归属并存 |
| `folder_id` | varchar(36) | 否 / `''` | 实际目录归属，空串为根目录；页面移动更新 |
| `category_path` | jsonb | 是 / `[]` | 目录名称链缓存；页面写入时由 folder_id 重新计算 |
| `wiki_path` | varchar(1024) | 否 / `''` | 类型、目录链、标题派生的可排序路径；浏览器/索引列表读取 |
| `depth` | integer | 否 / 0 | 目录深度缓存；筛选与展示 |
| `sort_order` | integer | 否 / 0 | 同级排序；人工/生成写，列表读取 |
| `source_refs` | jsonb | 是 / `[]` | 来源资料 ID 字符串数组，可用 `knowledge_id\|doc_title` 形式；来源展开、撤回和图连接读取 |
| `chunk_refs` | jsonb | 是 / `[]` | 精确来源 chunk ID 数组；证据查看与撤回；文档摘要页通常为空 |
| `in_links` | jsonb | 是 / `[]` | 指向本页的 slug 数组；增量维护反链、图邻居与反链列表 |
| `out_links` | jsonb | 是 / `[]` | 正文中指向其他页的 slug 数组；正文写后解析，网络画边读取 |
| `page_metadata` | jsonb | 是 / `{}` | 页级自由 JSON；页面更新/改名保留并写回，判断写入快照是否冲突时比较它；当前消费者未定义稳定的内部键 schema |
| `aliases` | jsonb | 是 / `[]` | 别名、缩写、译名；实体对齐、去重与搜索 |
| `version` | integer | 否 / 1 | 可见内容版本；乐观锁、历史和编辑冲突判断 |
| `created_at` | timestamptz | 否 / NOW() | 创建时间；展示/排序 |
| `updated_at` | timestamptz | 否 / NOW() | 最近写入时间；列表排序与历史 authored-at 来源 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除；允许删除后复用同一 slug |
| `last_edit_source` | varchar(16) | 否 / `''` | pipeline/agent/user/revert；空值按历史 pipeline 处理 |
| `last_editor_id` | varchar(64) | 否 / `''` | 当前版作者；后台 pipeline 通常为空 |

`source_refs/chunk_refs/in_links/out_links/aliases/category_path` 都是数组，不是关联子表。引用中的正文字符串和存量数组仍要由服务维护一致性。`WikiPageDetail.InLinkTitles`、图中的节点/边、目录树响应都是查询投影，不能按 Go 响应类型另画成数据库表。[页面模型][wiki-model] [网络计算][wiki-graph]

### 4.2 `wiki_folders`

目录可以没有页面。服务创建目录、递归改名/搬移、删除空目录链；改变目录后重新计算子树路径与受影响页面的 category_path/wiki_path/depth。PK `id`；唯一 `(knowledge_base_id,parent_id,name) WHERE deleted_at IS NULL`；索引 `(knowledge_base_id,parent_id)`、deleted_at。parent_id 为应用邻接关系，没有 SQL 自关联 FK。[建表][m-wiki] [目录服务][wiki-folder-service]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 目录身份；wiki_pages.folder_id 引用 |
| `tenant_id` | bigint | 否 / 0 | 所属工作区；服务创建时填写实际租户 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 目录树所属集合 |
| `parent_id` | varchar(36) | 否 / `''` | 上级目录 ID；空串为根；列子目录与搬移使用 |
| `name` | varchar(255) | 否 / 无 | 同级唯一名称；用户或生成器创建 |
| `path` | varchar(1024) | 否 / `''` | `/` 拼接的目录链；展示与派生页面路径 |
| `depth` | integer | 否 / 0 | 目录层数；导航和递归操作读取 |
| `sort_order` | integer | 否 / 0 | 同级目录顺序 |
| `created_at` | timestamptz | 否 / NOW() | 创建时间 |
| `updated_at` | timestamptz | 否 / NOW() | 改名/搬移等更新时间 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除；软删除后可在同级复用该名称 |

### 4.3 `wiki_page_revisions`

保存被替换页面版本的内容快照。UpdateWithRevision 在事务内快照旧版、校验并写新版；读取历史时按 page/version 获取，回滚从历史内容生成新的当前版本。PK `id`；唯一 `(page_id,version)`；索引 `(knowledge_base_id,slug)`。应用按当前 version 计算 50 版本软窗口，只裁剪 pipeline/空来源；200 版本硬窗口对全部来源生效。[迁移][m-wiki-revisions] [历史模型与保留策略][wiki-revision-model] [事务实现][wiki-revision-save]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 历史记录身份 |
| `tenant_id` | bigint | 否 / 无 | 历史访问隔离 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 所属集合与列表范围 |
| `page_id` | varchar(36) | 否 / 无 | 对应当前页面内部 ID |
| `slug` | varchar(255) | 否 / 无 | 当时页面地址；按地址列历史 |
| `version` | integer | 否 / 无 | 被替换的版本号 |
| `title` | varchar(512) | 否 / `''` | 历史标题；diff/回滚 |
| `page_type` | varchar(32) | 否 / `'summary'` | 历史页面类型；回滚 |
| `status` | varchar(32) | 否 / `'published'` | 历史发布状态；回滚 |
| `content` | text | 否 / `''` | 历史 Markdown；查看、diff、回滚 |
| `summary` | text | 否 / `''` | 历史摘要 |
| `aliases` | jsonb | 是 / `[]` | 历史别名数组 |
| `edit_source` | varchar(16) | 否 / `''` | 被快照版本本身的作者类别 |
| `editor_id` | varchar(64) | 否 / `''` | 被快照版本本身的作者 |
| `edited_at` | timestamptz | 否 / NOW() | 被快照版本作为当前版时的 updated_at |
| `created_at` | timestamptz | 否 / NOW() | 快照入库时点 |

**历史覆盖范围需要单独对照**：这张表没有 `source_refs/chunk_refs/in_links/out_links/page_metadata/folder_id/category_path/wiki_path/parent_slug/sort_order`。它保存可见内容及作者快照；如果需要知道某一历史版本用了哪份资料、哪条证据或当时放在哪个目录，现有 revision 行没有这些字段。[历史快照构造][wiki-snapshot]

### 4.4 `wiki_page_issues`

页面检查、Agent 或用户报告问题，服务列出 pending 问题并更新状态。PK `id`；单列索引 tenant_id、knowledge_base_id、slug、status；没有页面 FK，按集合+slug 业务定位。[建表][m-wiki] [模型][wiki-issue-model] [问题服务][wiki-issue-service]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 问题记录身份；状态更新定位 |
| `tenant_id` | bigint | 否 / 无 | 问题所属工作区 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 问题所属集合；列表与修改授权 |
| `slug` | varchar(255) | 否 / 无 | 被报告页面地址 |
| `issue_type` | varchar(50) | 否 / 无 | 问题分类；报告方填写，处理工具读取 |
| `description` | text | 否 / 无 | 可读问题描述与修复上下文 |
| `suspected_knowledge_ids` | jsonb | 是 / 无 | 怀疑相关的资料 ID 数组；核查来源 |
| `status` | varchar(20) | 否 / `'pending'` | 待处理/已解决等状态；处理完成时更新 |
| `reported_by` | varchar(100) | 否 / 无 | 报告者标识 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 报告时间 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 状态更新时间 |
| `deleted_at` | timestamptz | 是 / 无 | 软删除标记 |

`wiki_log_entries` 已由迁移 77 删除，旧 `page_type='log'` 行也被移除。当前知识库活动归入通用 `audit_logs`，不应把历史 Wiki 日志表重新算入当前 schema。[删除迁移][m-wiki-log-drop]

## 5. 资源文件、会话临时文档与生成文件

### 5.1 `resources`

ResourceCatalog 将一个物理存储对象登记为 `resource://<22字符handle>`，调用方在正文/元数据中保存稳定引用；下载时才解析 storage backend 和 physical_path。登记可按租户+位置复用；内容哈希查找还能复用相同字节。PK `id`；唯一 handle；部分唯一 `(tenant_id,location_hash) WHERE deleted_at IS NULL`；索引 tenant_id、storage_backend_id，另有活跃且 content_hash 非空的 `(tenant_id,content_hash)` 非唯一索引。[迁移][m-resources] [资源模型][resource-model] [登记/读取服务][resource-service] [内容索引][m-resource-hash]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 资源内部身份；绑定和访问 grant 的 FK 目标 |
| `handle` | varchar(22) | 否 / 无，唯一 | 外部稳定引用令牌；正文和 API 路径使用 |
| `tenant_id` | bigint | 否 / 无 | 资源租户边界；位置/内容复用限于本租户 |
| `storage_backend_id` | varchar(36) | 是 / 无 | 具体存储实例；兼容资源可为空后补绑定 |
| `provider` | varchar(32) | 否 / 无 | local/s3/minio/cos 等存储种类；解析后端 |
| `physical_path` | text | 否 / 无 | 真实对象位置；仅存储服务内部读取，普通 API 不输出 |
| `location_hash` | varchar(64) | 否 / 无 | 物理位置的摘要；登记时复用同位置资源 |
| `kind` | varchar(32) | 否 / `'file'` | 文件等资源类型；登记方填写 |
| `mime_type` | varchar(255) | 否 / `''` | 预览/响应 Content-Type |
| `original_name` | varchar(1024) | 否 / `''` | 原始显示文件名；下载响应与展示 |
| `size` | bigint | 否 / 0 | 存储对象字节数；展示和管理 |
| `content_hash` | varchar(64) | 否 / `''` | 精确字节复用查找；非唯一，已有重复对象可以并存 |
| `lifecycle` | varchar(16) | 否 / `'persistent'` | persistent/temporary；清理策略读取 |
| `expires_at` | timestamp | 是 / NULL | 临时资源到期时点 |
| `state` | varchar(16) | 否 / `'active'` | active/deleted；解析和访问 grant 校验 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 登记时间；重复字节候选按先后选择 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 资源状态/实例绑定变化 |
| `deleted_at` | timestamp | 是 / NULL | 软删除；位置唯一约束只管活跃行 |

### 5.2 `resource_bindings`

表示业务对象对文件的持有关系。一个文件可以同时被 message 与 knowledge 引用；删除一个 owner 的绑定后，服务检查是否还有其他绑定，再决定是否回收字节。PK `id`；FK resource_id → resources.id ON DELETE CASCADE；唯一 `(resource_id,owner_type,owner_id,relation)`；索引 `(tenant_id,owner_type,owner_id)`。[迁移][m-resources] [绑定与释放][resource-binding-service]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 绑定记录身份 |
| `resource_id` | varchar(36) | 否 / 无，FK | 被持有资源 |
| `tenant_id` | bigint | 否 / 无 | owner 查询的租户范围 |
| `owner_type` | varchar(32) | 否 / 无 | 当前常量 knowledge/message/temporary_document |
| `owner_id` | varchar(64) | 否 / 无 | 对应业务对象 ID；多态引用，由服务确认对象 |
| `relation` | varchar(32) | 否 / `'attachment'` | source_file/extracted_image/artifact/attachment；区分用途和访问依据 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 建立持有关系的时间 |

### 5.3 `resource_access_grants`

签发可到期、可撤销的资源读取权限；库内只保存 token_hash，不保存原令牌。PK `id`；唯一 token_hash；FK resource_id → resources.id ON DELETE CASCADE；索引 resource_id、expires_at。迁移 72 把三个时间列改成 timestamptz。[初始表][m-resources] [时区修正][m-auth-tz] [签发/校验][resource-grants]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | grant 身份 |
| `token_hash` | varchar(64) | 否 / 无，唯一 | 请求令牌摘要；查有效 grant |
| `resource_id` | varchar(36) | 否 / 无，FK | 允许读取的资源 |
| `access_scope` | varchar(16) | 否 / `'read'` | 能力范围 |
| `expires_at` | timestamptz | 否 / 无 | 签发时写；每次访问检查、定期清理 |
| `revoked_at` | timestamptz | 是 / NULL | 撤销标记；访问拒绝条件 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 签发时间 |

### 5.4 `temporary_documents`

会话附件上传时建行，异步解析写正文、分块和图片缓存；当前会话选取需要的部分进入上下文。它不写入持久知识库的 knowledges/chunks。到期清理还会检查活跃会话引用，避免移除仍被对话使用的附件。PK `id`；索引 `(tenant_id,session_id)`、status、expires_at。[迁移][m-tempdoc] [模型][temporary-model] [实际读写][temporary-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 附件身份；会话消息和解析任务引用 |
| `tenant_id` | bigint | 否 / 无 | 工作区隔离 |
| `session_id` | varchar(36) | 否 / 无 | 归属会话；附件访问授权 |
| `resource_ref` | text | 否 / 无 | 原件 resource:// 引用；解析和下载读取 |
| `file_name` | varchar(1024) | 否 / 无 | 附件名称 |
| `file_type` | varchar(32) | 否 / 无 | 解析器选择 |
| `mime_type` | varchar(255) | 否 / `''` | 预览和响应类型 |
| `file_size` | bigint | 否 / 无 | 上传字节数 |
| `status` | varchar(16) | 否 / `'uploaded'` | uploaded/processing/ready/failed；解析任务推进 |
| `content` | text | 否 / `''` | 全文解析缓存；上下文构造与附件工具读取 |
| `chunks` | jsonb | 否 / `[]` | 片段数组，字段 seq/content/context_header/start/end/token_count |
| `image_refs` | jsonb | 否 / `[]` | 图片数组，字段 original_ref/url/mime_type；图片查看 |
| `metadata` | jsonb | 否 / `{}` | 附件扩展与描述缓存；attachment_image_descriptions 在普通响应中隐藏 |
| `processing_options` | jsonb | 否 / `{}` | 上传时的解析选择；后台任务读取 |
| `token_count` | integer | 否 / 0 | 解析后 token 估计；上下文预算 |
| `chunk_count` | integer | 否 / 0 | 解析片段数；状态显示 |
| `error_message` | text | 否 / `''` | 失败原因；UI 与重试使用 |
| `expires_at` | timestamp | 否 / 无 | 临时数据到期候选；清理服务读取 |
| `started_at` | timestamp | 是 / NULL | 开始解析时间 |
| `ready_at` | timestamp | 是 / NULL | 解析完成时间 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 上传记录创建时间 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 最新处理状态变化 |
| `deleted_at` | timestamp | 是 / NULL | 软删除标记 |

### 5.5 `message_artifacts`

技能/Agent 执行产生文件后，收集器把清单写入该表；聊天消息加载会回填附件，跨会话产物库直接查询此表。PK `id`；唯一 `(message_id,position)`；索引 `(session_id,created_at)`，活跃行同组部分索引，以及活跃 url 索引。没有 tenant_id，产物库通过 session 等对象落实访问范围。[建表与迁移][m-artifacts] [模型][artifact-model] [产物读写][artifact-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / `uuid_generate_v4()` | 产物记录身份 |
| `session_id` | varchar(36) | 否 / 无 | 归属会话；跨消息文件列表与授权 |
| `message_id` | varchar(36) | 否 / 无 | 哪一轮回答生成；聊天附件回填 |
| `position` | integer | 否 / 无 | 消息内从 0 起的稳定文件位置；下载端点按它寻址 |
| `url` | text | 否 / `''` | 存储或 resource:// 引用；服务读取，普通客户端不直接收到此内部列 |
| `file_name` | text | 否 / `''` | 用户可见文件名 |
| `file_type` | varchar(32) | 否 / `''` | 类型展示和预览选择 |
| `file_size` | bigint | 否 / 0 | 文件字节数 |
| `content_hash` | varchar(64) | 否 / `''` | 文件收集去重/内容版本判断 |
| `source_path` | text | 否 / `''` | 沙箱内绝对路径；同会话同路径文件可形成多个版本 |
| `mod_time` | varchar(64) | 否 / `''` | RFC3339Nano 文本，保留纳秒精度；收集器判断文件变化 |
| `created_at` | timestamptz | 否 / CURRENT_TIMESTAMP | 产物时间；列表排序 |
| `deleted_at` | timestamptz | 是 / 无 | 墓碑标记；保留 position，防止收集器把已删文件重新附回 |

迁移 103 已将旧 `messages.artifacts` JSONB 迁入本表并清空旧值；旧列保留用于滚动升级兼容。迁移 107 使用墓碑保留寻址位置，文件字节在没有其他存活引用时才回收。[删除语义][m-artifacts-delete]

## 6. 外部同步与后端配置

### 6.1 `data_sources`

配置服务建行，调度器/手工同步触发 ProcessSync；连接器获取外部资料，新增/替换/删除 knowledges，并写回游标与结果。PK `id`；单列索引 tenant_id、knowledge_base_id、type、status、deleted_at。[迁移][m-datasources] [模型][datasource-model] [配置/同步消费者][datasource-service] [仓储][datasource-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 外部同步配置身份；任务和 knowledge.metadata.datasource_id 引用 |
| `tenant_id` | bigint | 否 / 无 | 所属工作区 |
| `knowledge_base_id` | varchar(36) | 否 / 无 | 同步目的知识库 |
| `name` | varchar(255) | 否 / 无 | 用户可读配置名 |
| `type` | varchar(50) | 否 / 无 | feishu/notion/confluence/rss/github 等连接器类型 |
| `config` | jsonb | 是 / 无 | 连接器配置与凭证；配置服务加密敏感项，连接器读 |
| `sync_schedule` | varchar(100) | 是 / 无 | cron 表达式；定时调度器读 |
| `sync_mode` | varchar(20) | 是 / `'incremental'` | incremental/full；决定增量游标使用 |
| `status` | varchar(32) | 是 / `'active'` | active/paused/error/deleted；调度和 UI 读取 |
| `conflict_strategy` | varchar(32) | 是 / `'overwrite'` | overwrite/skip；已有资料冲突处理 |
| `sync_deletions` | boolean | 是 / true | 是否把外部删除同步到知识库 |
| `last_sync_at` | timestamp | 是 / NULL | 最近成功同步时点；同步任务写、UI 读 |
| `last_sync_cursor` | jsonb | 是 / 无 | 下一轮增量所需游标 |
| `last_sync_result` | jsonb | 是 / 无 | 最近一轮统计与错误样本；列表避免逐次查完整日志 |
| `error_message` | text | 是 / 无 | 配置/同步错误摘要 |
| `sync_log_retention_days` | integer | 是 / 30 | 日志保留周期；清理任务读 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 创建时间 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 配置与同步状态更新时间 |
| `deleted_at` | timestamp | 是 / NULL | 软删除配置；停止后续调度 |

`config` 结构为 `type/credentials/resource_ids/settings`；credentials 内部键随连接器变化，resource_ids 是所选外部空间/目录/资源；settings 保存连接器特定选项。`last_sync_cursor` 为 `last_sync_time/connector_cursor/last_schema_hash`。`last_sync_result` 结构同下表 result。`TotalItemsSynced/LatestSyncLog` 均是 `gorm:"-"` 查询投影。[配置与游标类型][datasource-json]

### 6.2 `sync_logs`

每轮同步创建一行，执行中更新计数，终态写结果/错误；状态查询、避免重复运行和日志 UI 读取。PK `id`；FK data_source_id → data_sources.id ON DELETE CASCADE；索引 data_source_id、tenant_id、status、started_at。[迁移][m-datasources] [仓储读写][datasource-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 一轮同步身份 |
| `data_source_id` | varchar(36) | 否 / 无，FK | 对应同步配置；按配置列历史 |
| `tenant_id` | bigint | 否 / 无 | 访问隔离 |
| `status` | varchar(32) | 否 / 无 | running/success/partial/failed/canceled |
| `started_at` | timestamp | 是 / CURRENT_TIMESTAMP | 本轮开始时点 |
| `finished_at` | timestamp | 是 / NULL | 本轮结束时点 |
| `items_total` | integer | 是 / 0 | 已处理总项数 |
| `items_created` | integer | 是 / 0 | 新增资料数 |
| `items_updated` | integer | 是 / 0 | 更新资料数 |
| `items_deleted` | integer | 是 / 0 | 删除资料数 |
| `items_skipped` | integer | 是 / 0 | 跳过/未变化数 |
| `items_failed` | integer | 是 / 0 | 失败数 |
| `error_message` | text | 是 / 无 | 本轮总体错误摘要 |
| `result` | jsonb | 是 / 无 | total/created/updated/deleted/skipped/failed/deletion_failed/errors/next_cursor |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 日志创建时间 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 运行进度/结果刷新时点 |

result.errors 是有数量上限的逐项失败样本，包含稳定错误 code、参数和可展示描述；next_cursor 供继续同步。统计列便于列表筛选，JSON 保留更详细结果；两者由同步服务一起更新。[结果结构][datasource-result] [结果写入][sync-result-write]

### 6.3 `storage_backends`

工作区可登记多个相同 provider 的具体存储实例；KB 和资源绑定实例 ID，文件服务由 resolver 创建。PK `id`；活跃行唯一 `(tenant_id,name)`；活跃且 legacy_alias=true 时唯一 `(tenant_id,provider)`；索引 tenant_id。[迁移][m-storage] [模型与配置][storage-model] [仓储][storage-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 具体存储实例身份 |
| `tenant_id` | bigint | 否 / 无 | 工作区归属 |
| `name` | varchar(255) | 否 / 无 | 实例显示名；选择器与管理接口 |
| `provider` | varchar(32) | 否 / 无 | local/s3/minio/cos/tos/oss/ks3/obs 等实现选择 |
| `config` | jsonb | 否 / `{}` | endpoint、bucket、鉴权和路径等配置；resolver 读取 |
| `source` | varchar(16) | 否 / `'user'` | user/env；区分用户配置和环境导入 |
| `status` | varchar(16) | 否 / `'active'` | active/disabled；可用性检查 |
| `legacy_alias` | boolean | 否 / false | 迁移旧 provider 路径时的兼容实例 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 登记时间 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 配置更新时间 |
| `deleted_at` | timestamp | 是 / NULL | 软删除 |

config 的并集键为 `mode/endpoint/region/access_key_id/secret_access_key/bucket_name/path_prefix/app_id/use_ssl/force_path_style/use_temp_bucket/temp_bucket_name/temp_region`，具体 provider 校验自己的必需项。序列化在 AES key 可用时对鉴权字段加密；手册只描述键名，不带任何值。迁移还给 tenants 加了 default_storage_backend_id，给 KB 加了 storage_backend_id。[配置序列化][storage-model]

### 6.4 `vector_stores`

检索引擎连接管理表；创建 KB 时可绑定一个实例，运行时 factory 按 engine_type 构造对应向量/关键词引擎。PK `id`；活跃行唯一 `(name,tenant_id)`；单列索引 tenant_id、engine_type、deleted_at。[迁移][m-vectorstores] [模型][vectorstore-model] [仓储][vectorstore-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / 无 | 具体检索实例身份；KB 引用 |
| `name` | varchar(255) | 否 / 无 | 管理与选择器显示名 |
| `engine_type` | varchar(50) | 否 / 无 | PostgreSQL/Qdrant/ES/OpenSearch 等驱动选择 |
| `connection_config` | jsonb | 否 / `{}` | 地址、库名、鉴权、TLS 等连接参数 |
| `index_config` | jsonb | 否 / `{}` | 索引/collection 名称、分片、副本和 HNSW 参数 |
| `tenant_id` | bigint | 否 / 无 | 所属工作区 |
| `created_at` | timestamp | 是 / CURRENT_TIMESTAMP | 创建时间 |
| `updated_at` | timestamp | 是 / CURRENT_TIMESTAMP | 配置更新时间 |
| `deleted_at` | timestamp | 是 / NULL | 软删除；KB 引用由应用约束处理 |

connection_config 的关键键：`addr/username/password/api_key/insecure_skip_verify/host/port/use_tls/grpc_address/scheme/database/use_default_connection/http_port/version`。index_config 包括 `index_name/number_of_shards/number_of_replicas/collection_prefix/collection_name/shard_number/replication_factor/shards_num/replica_number/desired_shard_count/buckets_num/replication_num/hnsw_m/hnsw_ef_construction/hnsw_ef_search/knn_engine`。这些键按具体引擎消费，不能把所有字段视为每个驱动都有效。[配置结构][vectorstore-config]

## 7. 个人入口、共享与审计

### 7.1 `user_resource_favorites`

当前支持个人置星 `kb/agent`。Add 幂等插入，Remove 删除，List 按用户+租户+类型读取，再检查资源是否仍可见。PK `(user_id,tenant_id,resource_type,resource_id)`；索引 `(user_id,tenant_id,resource_type,created_at DESC)`、tenant_id；刻意没有指向 KB/Agent 的 FK。**这是个人快捷入口状态；把一段对话内容保存为知识资料，要另走 knowledge 创建和文件绑定路径。**[迁移][m-favorites] [模型][favorite-model] [仓储][favorite-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `user_id` | varchar(36) | 否 / 无 | 谁置星；当前调用者列表 |
| `tenant_id` | bigint | 否 / 无 | 在哪个工作区置星 |
| `resource_type` | varchar(16) | 否 / 无 | 当前 kb/agent；类型分区 |
| `resource_id` | varchar(64) | 否 / 无 | 被置星对象 ID；读取时补对象详情/可见性 |
| `created_at` | timestamptz | 否 / CURRENT_TIMESTAMP | 置星时间；倒序排列 |

### 7.2 `user_kb_pins`

个人 KB 列表置顶。repository 在 pin=true 时插入、pin=false 时删除，查询返回 `map[kb_id]pinned_at` 给列表补值。PK `(tenant_id,user_id,kb_id)`；索引 `(tenant_id,user_id,pinned_at DESC)`。与 favorites 分别管理。[迁移][m-pins] [实际读写][pin-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `tenant_id` | bigint | 否 / 无 | 置顶所属工作区 |
| `user_id` | varchar(36) | 否 / 无 | 置顶者；不改变其他人的列表 |
| `kb_id` | varchar(36) | 否 / 无 | 被置顶知识库 |
| `pinned_at` | timestamptz | 否 / CURRENT_TIMESTAMP | 置顶时间；排序与 API 回填 |

### 7.3 `kb_shares`

把知识库共享给组织；读取共享集合时结合组织的工作区成员资格与 permission 计算访问范围，source_tenant_id 使跨工作区检索能找到源模型/资源配置。PK id；FK knowledge_base_id → knowledge_bases.id、organization_id → organizations.id，均 ON DELETE CASCADE；活跃行唯一 `(knowledge_base_id,organization_id)`；索引 knowledge_base_id、organization_id、source_tenant_id、deleted_at。[迁移][m-kbshares] [模型][kbshare-model] [共享查询][kbshare-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | varchar(36) | 否 / `uuid_generate_v4()` | 一条共享授权身份 |
| `knowledge_base_id` | varchar(36) | 否 / 无，FK | 被共享集合 |
| `organization_id` | varchar(36) | 否 / 无，FK | 接收共享的组织 |
| `shared_by_user_id` | varchar(36) | 否 / 无 | 发起共享的用户；审计和显示 |
| `source_tenant_id` | integer | 否 / 无 | 集合原工作区；跨租户读取原配置 |
| `permission` | varchar(32) | 否 / `'viewer'` | admin/editor/viewer；访问能力计算 |
| `created_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 共享建立时间 |
| `updated_at` | timestamptz | 是 / CURRENT_TIMESTAMP | 权限变更时间 |
| `deleted_at` | timestamptz | 是 / 无 | 取消共享的软删除标记 |

Go 的 KnowledgeBase/Organization 关联指针用于预加载关联对象，不是两列 JSON。

### 7.4 `audit_logs`

通用工作区审计，知识库操作通过 recordKBActivity 指定 scope_type=knowledge_base、scope_id=KB ID，并记录具体 target。上传、解析、Wiki 修改等产生事件；活动页按 scope 分页。PK id；索引 `(tenant_id,id DESC)`、actor_user_id、`(tenant_id,action)`、created_at、`(tenant_id,scope_type,scope_id,id DESC)`。[建表][m-audit] [知识库范围迁移][m-audit-scope] [写入消费者][kb-activity] [模型][audit-model]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | bigserial | 否 / 自增序列 | 单调分页游标；事件身份 |
| `tenant_id` | bigint | 否 / 无 | 事件工作区范围 |
| `actor_user_id` | varchar(64) | 否 / `''` | 行为主体；迁移 135 扩宽以容纳 mcp-/embed- 合成身份 |
| `actor_role` | varchar(32) | 否 / `''` | 操作发生时角色 |
| `action` | varchar(64) | 否 / 无 | 操作类别；例如知识创建、解析、Wiki 写入等 |
| `target_type` | varchar(32) | 否 / `''` | 被直接操作对象类型 |
| `target_id` | varchar(64) | 否 / `''` | 被直接操作对象 ID |
| `target_user_id` | varchar(36) | 否 / `''` | 涉及某个用户的权限/成员类事件目标 |
| `request_path` | varchar(512) | 否 / `''` | HTTP 请求路径；诊断入口 |
| `request_method` | varchar(16) | 否 / `''` | HTTP 方法 |
| `outcome` | varchar(16) | 否 / `'success'` | success/accepted/failed/denied 等执行结果 |
| `details` | jsonb | 否 / `{}` | 动作特定上下文；活动 UI 和诊断读取 |
| `created_at` | timestamptz | 否 / CURRENT_TIMESTAMP | 事件发生/落库时间；保留期清理 |
| `scope_type` | varchar(32) | 否 / `''` | 父范围类型；知识活动写 knowledge_base |
| `scope_id` | varchar(64) | 否 / `''` | 父范围 ID；同一 KB 的多种对象活动聚合 |

知识操作 details 的实际键包括 `title/source_type/file_type/processing_status/failure_stage/task_id/trigger`；调用上下文可补 `via/agent_session_id/agent_id/agent_operation/agent_acting_via/api_key_id/api_key_name`。这些字段保存事件说明，不保存页面/资料的完整可回滚副本。数据库更新成功与审计成功也有区别：AuditLogService.Log 记录插入错误但不会让业务调用因此失败。[活动写入][kb-activity] [审计服务][audit-service]

## 8. 持久待处理队列与失败归档

### 8.1 `task_pending_ops`

Wiki ingest/retract/finalize 等服务先持久化操作，再触发后台任务。消费者按 `(task_type,scope,scope_id)` 取批次；同 dedup_key 的多行由服务折叠，数据库没有 dedup_key 唯一约束。PostgreSQL ClaimBatch 在事务中用 `FOR UPDATE SKIP LOCKED` 领取互不重叠的 key，按 fail_count 升序、id 升序优先处理；claimed_at 未过期时排除相同的 key，过期 claim 可重领。[迁移][m-queue] [领取实现][queue-repo] [Wiki 入队][wiki-enqueue]

PK id；索引 `(task_type,scope,scope_id,id)`、tenant_id。Go TaskPendingOp 中“claimed_at 尚未使用”的注释已经落后于真实 repository/service，以下按消费者说明。

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | bigserial | 否 / 自增序列 | 操作身份；领取、重试、删除定位与顺序 |
| `tenant_id` | bigint | 否 / 无 | 操作工作区；清理和范围核对 |
| `task_type` | varchar(64) | 否 / 无 | 任务种类，例如 wiki:ingest |
| `scope` | varchar(32) | 否 / 无 | knowledge_base/knowledge/tenant 等逻辑范围 |
| `scope_id` | varchar(64) | 否 / 无 | 对应范围对象 ID |
| `op` | varchar(32) | 否 / 无 | 具体 ingest/retract 等动作 |
| `dedup_key` | varchar(128) | 否 / `''` | Wiki 常写 knowledge_id；同资料操作批内合并与并发排他 |
| `payload` | jsonb | 否 / `{}` | 消费者定义的原始操作内容；处理与失败归档读取 |
| `fail_count` | integer | 否 / 0 | 批内失败次数；重试优先级与死信阈值 |
| `enqueued_at` | timestamptz | 否 / NOW() | 入队时点；积压诊断 |
| `claimed_at` | timestamptz | 是 / 无 | worker 成功领取时写；释放清空、崩溃超时后回收 |

Wiki ingest payload 实际写 `op/knowledge_id/language/attempt`；retract/finalize 的内容按各自 payload 定义扩展。处理成功删对应行，失败增加 fail_count，超过配额写入 task_dead_letters。它与标准模式的 Asynq 执行队列配合；这张表保存批处理待办，未宣称覆盖每一种后台任务的全部运行状态。

### 8.2 `task_dead_letters`

Asynq 死信中间件和 Wiki 批内重试服务在重试耗尽时写入；运维按范围/任务类型读取、人工处理后删除。PK id；索引 `(scope,scope_id,failed_at DESC)`、`(tenant_id,failed_at DESC)`、`(task_type,failed_at DESC)`。没有自动 TTL，归档需要显式清理。[迁移][m-queue] [模型][deadletter-model] [仓储][deadletter-repo]

| 数据库列 | PostgreSQL 类型 | 可空 / DB 默认 | 业务作用与读写场景 |
| --- | --- | --- | --- |
| `id` | bigserial | 否 / 自增序列 | 失败归档身份 |
| `tenant_id` | bigint | 否 / 无 | 所属工作区；中间件无法解析时应用可写 0 |
| `task_type` | varchar(64) | 否 / 无 | 原任务种类 |
| `scope` | varchar(32) | 否 / 无 | 原范围类型；无法识别时应用写 unknown |
| `scope_id` | varchar(64) | 否 / 无 | 范围对象 ID |
| `related_id` | varchar(64) | 否 / `''` | 次级定位对象；Wiki 写知识资料 ID |
| `payload` | jsonb | 否 / 无 | 最终失败时任务 payload；诊断/重投依据 |
| `last_error` | text | 否 / `''` | 最后一次错误详情 |
| `fail_count` | integer | 否 / 无 | 归档时累计失败次数 |
| `failed_at` | timestamptz | 否 / NOW() | 最终失败时间；倒序查询 |

## 9. 三条实际读写路径

### 9.1 上传文件 → 解析 → 可检索资料

1. `CreateKnowledgeFromFile` 读取 KB、存储配置、租户用量；拆分 folder_path/file_name，算原件 hash，按资料类型/来源身份检查重复。文件成功保存后写 knowledges，初始 parse_status=pending、enable_status=disabled，再写标签关系并投递 `DocumentProcessPayload`。入队失败会把已落库资料标失败并写审计，文件记录仍返回给调用者。[文件创建][knowledge-create]
2. `ProcessDocument` 重新读取租户、知识资料和 KB，检查资料是否已删除/取消、来源是否已替换、attempt 是否已过期，再调用解析器。解析得到 Markdown、图片和 source blocks；后续变换尽量保持原文件定位，locator.source_hash 关联当次原件 file_hash。[文档处理入口][document-process]
3. `processChunks` 保存正文和可选 parent_text，写 chunk_index/start_at/end_at、父子或前后关联、context_header/source_locators。只要进入该分块处理路径，chunk 会存储；向量/关键词开关另外决定是否写检索引擎。embedding 写失败会处理已写片段和索引，解析状态按重试是否终结更新。[片段持久化][chunk-process]
4. 多模态和后处理任务写衍生 chunk、摘要/profile、生成问题、图结果、自动标签或 Wiki 待办。span 表记录这轮各阶段；pending_subtasks_count 与 finalizing 配合，最后完成的子任务推动资料到 completed。activity 记录业务事件，dead_letters 记录重试耗尽失败。[后处理][knowledge-postprocess] [原子完成][knowledge-repo]

原件、资料身份、当前检索内容、处理过程分别存储。重新解析可以替换 chunk/index；用户手改 chunk 另有 revision/索引同步路径。这几类“版本”不可互换：file_hash 标识原件字节，attempt 标识一次处理，content_revision 标识人工修改的片段，Wiki version 标识页面内容版本。

### 9.2 来源资料 → Wiki 生成、编辑与知识网络

1. Wiki 开启且自动生成允许时，后处理为资料写 pending op，带 knowledge_id、language、attempt；触发任务按 KB 领取批次，同资料操作合并，失败留待重试。[入队][wiki-enqueue] [并发领取][queue-repo]
2. Map 阶段读取资料的 text/image_ocr chunks 并重组有效文字，生成文档摘要、实体/概念候选和 chunk 证据；按已有标题/别名/slug 进行实体对齐。Reduce 阶段按 slug 合并贡献、处理撤回，调用 WikiPageService 写 current page，维护 source_refs/chunk_refs/aliases 等字段。[Map 实现][wiki-map] [Reduce 实现][wiki-reduce]
3. 人工编辑器和 Agent 工具共享页面服务。标题、正文、摘要、类型、状态或别名变化时，在事务中快照旧版本，再更新当前版并增加 version；元数据维护不必增加 version。目录移动改变 folder_id，并重算路径缓存；回滚把历史内容写成一个新版本。[写入服务][wiki-service] [修订事务][wiki-revision-save] [目录服务][wiki-folder-service]
4. 正文 `[[slug]]` 链接被解析为 out_links，再更新目标页 in_links。GetGraph 读取集合页，按出入链建立邻居，还把共享 source_refs 的实体/概念页与文档摘要页关联，输出 overview 或 ego 子图；图节点和边是内存投影。[链接解析][wiki-links] [图读取][wiki-graph]

`indexing_strategy.graph_enabled` 对应的实体关系抽取另有图检索存储接口及 Neo4j 实现；它与上述 Wiki 页面链接图是两项独立消费路径。这里列出的 PostgreSQL 表中没有 Neo4j 的 node/relationship 表。[图抽取服务][graph-extract]

### 9.3 CSV/Excel → 表说明 → SQL 分析

1. CSV/XLS/XLSX 上传仍先成为 knowledges，原件走现有文件存储。创建路径还入队 DataTableSummary 任务；任务用 DataAnalysisTool 将原件数据加载到 DuckDB、读取 schema 和前 10 行样本，让模型产出表概述与列说明。[表格任务入队][table-task] [摘要处理][table-summary]
2. 产物持久化为 **两个 chunks**：`table_summary` 与 `table_column`。全部列说明合并在一个 table_column.content 里，并通过 parent_chunk_id 指向 summary，两个片段还设置前后关联。当前路径没有 `data_tables/data_columns` 这样的持久业务表。[两个片段的构造][table-chunks]
3. `data_schema` 从 PostgreSQL 查该 knowledge 下启用的这两类 chunks，并返回存下来的说明。它不在每次执行时实时 DESCRIBE 原件；实现要求摘要和列说明都存在。[工具执行][data-schema]
4. `data_analysis` 先确认对 knowledge 的访问权限，再经 file service 把原件物化到临时本地文件。依赖注入创建的是 `sql.Open("duckdb",":memory:")`。CSV 用 read_csv_auto 装载，Excel 枚举工作表并装载；物理表名是 `k_<knowledge_id去连字符>`，不是 PostgreSQL 持久业务表，也没有会话 ID 进入表名。[DuckDB 初始化][duckdb-init] [原件装载][data-materialize] [CSV 装载][data-csv] [Excel 装载][data-excel]
5. 执行一条查询时在所取连接上创建临时视图 `dataset` 指向该物理表，只允许受限制的单表 SELECT；完成后删除视图，工具 Cleanup 删除已记录的物理表。CSV 装载默认 all_varchar=true，数值分析要遵循真实装载类型。持久数据仍是上传文件与说明 chunks，SQL 查询结果通过工具返回。[查询约束与视图][data-query] [清理][data-cleanup]

因此，复现该提交现有 `data_schema/data_analysis` 能力需要原件引用、资料权限、表格说明片段和 DuckDB 执行器，**无需新增 PostgreSQL 的专门数据业务表**。是否需要持久表名、结构化列字典、用户修订的字段说明、多资料关联查询或 Parquet 管理，应按目标产品额外需求决定；这些不是上述 WeKnora 两个工具已经提供的持久 schema。

## 10. 对照时必须保留的边界与差异

| 类别 | 范围 | 对照含义 |
| --- | --- | --- |
| 知识核心 | knowledge_bases、knowledges、chunks、chunk_revisions、knowledge_tags、knowledge_tag_relations、knowledge_processing_spans | 资料身份、正文、分类、编辑历史和处理可观测性 |
| Wiki 核心，启用 Wiki 时使用 | wiki_pages、wiki_folders、wiki_page_revisions、wiki_page_issues | Wiki 当前内容、树结构、内容历史和问题处理 |
| 直接平台依赖 | resources、resource_bindings、resource_access_grants、storage_backends、audit_logs、task_pending_ops、task_dead_letters | 文件多归属、访问与实例路由、活动和可靠后台处理；应用其他模块也复用 |
| 按能力/驱动选用 | embeddings、chunk_images、vector_stores、data_sources、sync_logs | PG 检索、图库、可配置检索后端和外部同步 |
| 相邻入口与协作能力 | temporary_documents、message_artifacts、user_resource_favorites、user_kb_pins、kb_shares | 临时会话材料、生成文件、个人入口和组织共享 |

核心/依赖/可选描述的是职责和调用条件，不构成删表建议，也不意味着应用迁移会按该分组选择性建表。

| 需要核对的地方 | 固定提交中的事实 |
| --- | --- |
| 数据库类型与 Go 类型 | tenant_id 在早期知识表为 integer，后来表多为 bigint，Go 普遍用 uint64；JSON 的 GORM tag 常写 type:json，PG migrations 多为 jsonb。执行结构以迁移/实例为准 |
| NULL 与默认值 | 多数 created_at/updated_at 有默认但未声明 NOT NULL；Go time.Time 不等于数据库非空约束；应用 BeforeCreate/EnsureDefaults 会另补值 |
| `gorm:"-"` | Knowledge.Tags、响应计数、DataSource.LatestSyncLog 等不落列；KB IsPinned/PinnedAt 特殊在于 SQL 仍留旧列，但当前模型忽略它们 |
| 迁移历史列 | chunks.video_info、knowledge_tags.deleted_at 仍在 SQL；当前模型无对应字段。KB 的 rerank_model_id 已在迁移 1 删除，旧 vlm_model_id 在迁移 4 删除，不应列为当前列 |
| 迁移注释滞后 | wiki_config 注释仍用 auto_ingest/wiki_language；当前模型用 auto_generate 等键。TaskPendingOp 注释称 claimed_at 未用，当前 ClaimBatch 实际读写它 |
| 索引冲突 | WikiPage.Slug 的 GORM tag 写 uniqueIndex:idx_kb_slug，PG migration 实际约束是活跃行的 `(knowledge_base_id,slug)`；ChunkRevision 的 GORM 索引命名也与 migration 不同。避免从 tag 单独重建 PG schema |
| 源文件与正文历史 | 没有 knowledge_revisions 表；chunk_revisions 与 wiki_page_revisions 有自己的有限快照范围；消息产物同路径多版本又是另一机制 |
| Wiki 来源历史 | 当前页 source_refs/chunk_refs 记录来源；wiki_page_revisions 没有来源快照列；需要历史证据链时应另行覆盖该需求 |
| 权限链 | knowledge/chunk/Wiki 多数关联由应用保证；resource_bindings/resource_access_grants、sync_logs、kb_shares 的所述 FK 是实际 SQL 约束；不要把所有 ID 都画成强外键 |
| 收藏语义 | user_resource_favorites 当前表示个人 KB/Agent 星标；内容进入知识库通过 knowledges 及资源绑定实现 |
| 图语义 | Wiki 网络是页面链接/来源关系投影；graph_enabled 的实体关系抽取走图存储接口；关系图不能仅凭字段名混成一个模型 |
| 表格分析持久性 | 表格原件保存在资源层，说明保存在 chunks；DuckDB :memory: 装载与 dataset 临时视图用于执行查询；没有结构化持久列字典表 |

本次核对已经覆盖纳入范围的全部数据库列；约束按 PostgreSQL versioned migrations 汇总，JSON 键按当前 Go 类型与调用方概述。未运行迁移、未检查外部向量库/Neo4j 实例、未声称线上 schema 已核验。

[migration-runtime]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/container/container.go#L1117
[kb-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledgebase.go#L59
[kb-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledgebase.go#L1
[kb-chunk-config]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledgebase.go#L266
[kb-image-config]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledgebase.go#L547
[wiki-config]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/wiki_page.go#L537
[indexing]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/indexing_strategy.go#L8
[kb-profile]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledgebase_profile.go#L61
[knowledge-folder]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledge_folder.go#L1
[knowledge-create]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledge_create.go#L27
[knowledge-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledge.go#L167
[knowledge-status]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledge.go#L42
[knowledge-metadata]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledge.go#L320
[knowledge-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/knowledge.go#L661
[knowledge-postprocess]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledge_post_process.go#L270
[faq-result]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/faq.go#L476
[faq-metadata]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/faq.go#L16
[tag-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/tag.go#L12
[tag-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/tag.go#L23
[tag-rel-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/knowledge_tag.go#L15
[chunk-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/chunk.go#L12
[chunk-image-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/chunk.go#L97
[chunk-process]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledge_process.go#L610
[chunk-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/chunk.go#L55
[chunk-revision-save]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/chunk.go#L436
[chunk-edit]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/chunk.go#L495
[source-locator]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/source_locator.go#L32
[image-gallery-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/chunk_image_assets.go#L9
[embedding-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/retriever/postgres/structs.go#L15
[embedding-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/retriever/postgres/repository.go#L1
[embedding-hnsw]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/retriever/postgres/hnsw_index.go#L36
[span-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/knowledge_span.go#L5
[span-tracker]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledge_span_tracker.go#L1
[wiki-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/wiki_page.go#L191
[wiki-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L82
[wiki-graph]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L681
[wiki-folder-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L1762
[wiki-revision-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/wiki_page.go#L317
[wiki-revision-save]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/wiki_page.go#L112
[wiki-snapshot]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L340
[wiki-issue-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/wiki_page.go#L760
[wiki-issue-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L1729
[wiki-enqueue]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_ingest.go#L530
[wiki-map]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_ingest_batch.go#L1361
[wiki-reduce]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_ingest_batch.go#L2056
[wiki-links]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/wiki_page.go#L1378
[resource-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/resource.go#L18
[resource-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/resource.go#L47
[resource-binding-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/resource.go#L188
[resource-grants]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/resource.go#L316
[temporary-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/temporary_document.go#L28
[temporary-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/temporary_document.go#L1
[artifact-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/message_artifact.go#L12
[artifact-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/message_artifact.go#L34
[datasource-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/datasource.go#L71
[datasource-json]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/datasource.go#L224
[datasource-result]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/datasource.go#L409
[datasource-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/datasource_service.go#L628
[datasource-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/datasource_repo.go#L24
[sync-result-write]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/datasource_service.go#L1305
[storage-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/storagebackend.go#L29
[storage-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/storagebackend.go#L18
[vectorstore-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/vectorstore.go#L39
[vectorstore-config]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/vectorstore.go#L122
[vectorstore-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/vectorstore.go#L23
[favorite-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/user_resource_favorite.go#L5
[favorite-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/user_resource_favorite.go#L21
[pin-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/knowledgebase.go#L94
[kbshare-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/organization.go#L196
[kbshare-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/kbshare.go#L28
[kb-activity]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/kb_activity.go#L105
[audit-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/audit_log.go#L230
[audit-service]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/audit_log.go#L48
[queue-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/task_queue.go#L260
[deadletter-model]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/types/task_dead_letter.go#L9
[deadletter-repo]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/repository/task_queue.go#L580
[document-process]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/knowledge_process.go#L3816
[graph-extract]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/extract.go#L183
[table-task]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/extract.go#L164
[table-summary]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/extract.go#L645
[table-chunks]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/application/service/extract.go#L715
[data-schema]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_schema.go#L43
[duckdb-init]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/container/container.go#L2010
[data-materialize]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_analysis.go#L775
[data-csv]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_analysis.go#L548
[data-excel]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_analysis.go#L602
[data-query]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_analysis.go#L291
[data-cleanup]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/internal/agent/tools/data_analysis.go#L264
[m-init]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000000_init.up.sql#L73
[m-tags-init]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000001_agent.up.sql#L243
[m-embeddings]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000002_embeddings.up.sql#L23
[m-seq]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000010_add_seq_id.up.sql#L8
[m-kbshares]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000012_organizations.up.sql#L57
[m-chunk-index]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000026_chunks_query_indexes.up.sql#L12
[m-datasources]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000029_datasource_tables.up.sql#L6
[m-vectorstores]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000032_vector_stores.up.sql#L5
[m-vector-binding]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000036_kb_vector_store_id.up.sql#L12
[m-wiki]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000037_wiki_and_indexing.up.sql#L15
[m-queue]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000041_task_queue_and_wiki_indexes.up.sql#L51
[m-rbac]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000043_tenant_rbac.up.sql#L82
[m-audit]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000044_audit_log.up.sql#L21
[m-favorites]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000047_user_resource_favorites.up.sql#L24
[m-pins]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000050_user_kb_pins.up.sql#L21
[m-spans]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000055_knowledge_processing_spans.up.sql#L34
[m-subtasks]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000056_knowledge_pending_subtasks.up.sql#L30
[m-wiki-hierarchy]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000061_wiki_page_hierarchy.up.sql#L6
[m-tags]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000063_knowledge_multi_tags.up.sql#L6
[m-storage]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000068_storage_backends.up.sql#L1
[m-resources]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000069_resource_registry.up.sql#L1
[m-tempdoc]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000070_temporary_documents.up.sql#L1
[m-auth-tz]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000072_auth_timestamp_tz.up.sql#L25
[m-audit-scope]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000073_kb_activity_scope.up.sql#L3
[m-wiki-revisions]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000075_wiki_page_revisions.up.sql#L13
[m-external-id]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000076_knowledge_metadata_external_id_index.up.sql#L20
[m-wiki-log-drop]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000077_remove_wiki_log.up.sql#L8
[m-chunk-edit]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000078_chunk_editing_and_custom_metadata.up.sql#L2
[m-folder]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000079_knowledge_folder_path.up.sql#L7
[m-index-diet]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000100_chunks_index_diet.up.sql#L18
[m-artifacts]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000103_message_artifacts_table.up.sql#L11
[m-artifacts-delete]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000107_message_artifacts_deleted_at.up.sql#L17
[m-embedding-fk-index]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000112_embeddings_knowledge_chunk_index.up.sql#L18
[m-chunk-images]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000113_chunk_images.up.sql#L17
[m-resource-hash]: https://github.com/Tencent/WeKnora/blob/e3fb2335bf3f8cadd32142380c60b2677a27bf99/migrations/versioned/000123_resource_content_hash_index.up.sql#L14
