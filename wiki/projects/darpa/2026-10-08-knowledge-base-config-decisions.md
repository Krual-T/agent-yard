---
type: Research Record
title: "DARPA 知识库配置说明与决定记录"
description: "研究记录：DARPA 知识库配置说明与决定记录；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-base-config-decisions.md"
    author: project:lifekernel
---

# DARPA 知识库配置说明与决定记录

2026-10-08，汤少坤要求：逐项解释知识库配置及其实际可用情况，由本人确定取值，Jarvis 记录，最后统一修改默认配置并创建知识库；前端仅提交少数可修改字段。同时明确删除 `knowledge_delivery_imports`，说明现有 `audit_logs` 的用途和使用模块。

本人已确认采用下列配置，重复 OCR 暂时保留；开发环境已创建“DARPA 项目与公告知识库”，ID为 `3b310c70-d348-4d11-ad19-830b988f7004`，永久document库，创建账号为开发管理员id=1。数据库回读确认配置与下表一致，本任务不涉及Agent绑定，也未导入正式材料。统一默认配置、公开字段限制及分段修复已实现，真实服务验证通过；代码存在及样本通过均不能证明正式材料的解析和检索质量。

代码位置：开发机 `fayu-dev-tsk`，后端 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion`，默认取值提交 `1998a7b`，创建时复制、整库共用配置提交 `edc2b7b`；前端工作树 `/home/tsk/projects/darpa-kb-config-frontend`，配置只读提交 `bc5d9db`、文案提交 `b0e207f`。当前验证与既有提交见[开发记录](../../journal/investigations/2026/10/08/darpa/2026-10-08-knowledge-ingestion-implementation.md)，前次运行证据见[配置核查](../../journal/investigations/2026/10/08/darpa/2026-10-08-knowledge-configuration-audit.md)。

## 已确定的结构

2026-10-09，本人明确：创建知识库时复制默认配置，暂不提供处理配置修改API，也不提供单文档配置覆盖。

- 后端维护有类型的数据结构及统一默认实例。创建知识库时深复制并验证，保存到现有 `knowledge_bases` 配置列。
- 每个知识库持有独立配置，该库材料统一使用已保存配置。修改代码中的默认实例只影响之后创建的知识库。
- 沿用 Pydantic `KnowledgeBaseConfiguration`；`management/knowledgebase_config.py` 维护 `DEFAULT_KNOWLEDGE_BASE_CONFIG`，负责独立复制、填写应用模型角色并校验。
- 新建接口接受 `name/type/description`，基本信息更新接受名称和说明；处理配置仅供查看。
- 文档摘要由知识库 `indexing_strategy.summary_enabled` 控制，默认开启。上传、CLI、worker与后处理均读取知识库配置。
- `knowledge_delivery_imports` 的模型、注册及未应用迁移已移除，开发机提交 `4b3aa03`，相关验证已完成。业务库实查没有该表，未执行 DROP、没有删除业务数据。本轮默认值改造与知识库创建已获本人授权。
- 本次材料导入使用完整交付包；清单、关系原表和问题记录保留在交付压缩包，文档归属进入现有 metadata。

## 解析器负责什么

解析器接收原文件，输出供后续处理的 Markdown/正文、结构位置和可提取的图片等资源。其后执行分段、图片增强、embedding、数据库与 Elasticsearch 写入，以及可选的摘要和问题生成。

```mermaid
flowchart LR
    A[PDF / Word / Markdown 等原文件] --> B[按文件类型选择解析器]
    B --> C[正文与结构信息、图片资源]
    C --> D[分段与可选图片文字识别、描述]
    D --> E[Embedding 与 Elasticsearch 索引]
    E --> F[知识库检索]
    D --> G[可选文档摘要、检索问题]
    G --> E
```

### 解析器选项的实际状态

| 选项 | 用途 | 当前接入与环境状态 |
| --- | --- | --- |
| `builtin` | 内置文本、HTML、表格和 PDF 处理 | 已注册；本地 readiness 通过。PDF 和 Excel 的具体能力还依赖其库和文件内容，readiness 不能替代每种格式的实测 |
| `simple` | 底层规则中保留的别名 | 公开配置不接受此名称，统一使用 `builtin` |
| `anydoc` | Office 等文档转正文 | 已注册；本地依赖检查通过。当前 DOCX/PPTX/XLSX 默认采用它 |
| `paddleocr_vl` | PDF、图片的 OCR 和结构解析 | 已注册；真实PNG解析及关键词检索、PDF解析与摘要生成验证通过。正式材料质量及吞吐尚未验收 |
| `markitdown` | Office/PDF/网页等格式转 Markdown | 已注册；同日依赖检查未就绪，当前不能直接选用 |
| `opendataloader` | PDF 文本及结构解析 | 已注册；同日依赖检查未就绪，当前不能直接选用 |
| `mineru`、`mineru_cloud`、`paddleocr_vl_cloud`、`weknora_cloud` | 对应解析服务适配器 | 正式 registry 未注册，公开配置在接收时拒绝这些名称 |
| `weknoracloud` | 底层规则中的别名 | 目标引擎未注册，公开配置拒绝 |

未填写规则时，MD/TXT/HTML 默认 `builtin`，PDF/PNG 默认 `paddleocr_vl`，DOCX/PPTX/XLSX 默认 `anydoc`。自动选择依赖实际注册和配置状态；本轮已在统一默认实例中明确填写上述三组解析规则。

### 解析规则字段

| 字段 | 当前默认 | 含义和执行行为 |
| --- | --- | --- |
| `chunking_config.parser_engine_rules` | 明确的三组格式规则 | MD/Markdown/TXT/HTML/HTM→builtin；PDF/PNG/JPG/JPEG/BMP/TIF/TIFF→paddleocr_vl；DOC/DOCX/PPT/PPTX/XLS/XLSX→anydoc。其他格式按系统路由及实际支持范围处理 |
| `file_types` | 必填 | 本条规则匹配的扩展名，如 `pdf`、`docx`；同一类型匹配第一条规则 |
| `engine` | 必填 | 使用哪个解析器；规则中的空字符串选择 `builtin` |
| `xlsx_first_row_as_header` | `null` | Excel 第一行是否作为列标题。只有 `builtin` 处理 XLS/XLSX 时消费该字段，AnyDoc 路径不会使用它 |

处理时按知识库保存的 `parser_engine_rules` 匹配格式；未匹配类型使用系统默认路由。解析失败后报告错误，由操作者定位并重试。

## 知识库基本信息与模型

| 字段 | 当前默认或来源 | 用途及状态 |
| --- | --- | --- |
| `name` | 创建时必填 | 知识库显示名称，已实现 |
| `type` | `document` | `document` 接收文件/正文；`faq` 接收结构化问答。DARPA 材料属于 document；某份附件叫 FAQ 不会改变知识库类型 |
| `description` | `null` | 人工填写的说明，已实现，不是模型生成的简介 |
| `embedding_model_id` | `application:embedding` | 生成文档与查询向量；应用实际模型为 `qwen3.7-text-embedding`、1024 维。同日已有真实 embedding 测试通过，正式材料检索效果未验收 |
| `summary_model_id` | 当前创建时为 `application:chat` | 文档摘要使用的模型；未配置独立摘要模型时使用聊天模型，当前为 `deepseek-v4.1-flash`；配置独立摘要模型后使用 `application:summary`。真实PDF正文摘要与开关行为已验证 |
| `is_temporary` | 永久知识库为 `false` | 系统生命周期属性，新建普通知识库时由后端确定；不作为本次调参项 |

模型 ID 在当前应用中是角色或已配置模型的标识；只改知识库里的字符串不能接入另一家服务。模型地址、凭据、embedding 维度、请求批量和超时属于应用运行配置。

## 分段配置 `chunking_config`

长度默认按字符计算。父子分段用较小子段参与检索，命中后取较大父段作为上下文。

| 字段 | 当前默认 | 用途与实际状态 |
| --- | --- | --- |
| `strategy` | `auto` | 自动分析标题、章节、编号等结构选择分段方式。已实现；`heading` 优先按 Markdown 标题，`heuristic` 使用章节等启发式边界，`recursive` 与 `legacy` 当前走同一路径 |
| `enable_parent_child` | `true` | 开启父子分段。预览与正式处理共用父子切分实现；预览返回检索子段，诊断信息描述父层策略 |
| `parent_chunk_size` | `4096` | 父段目标字符数，提供较完整上下文；开启父子分段时生效 |
| `child_chunk_size` | `1024` | 子段目标字符数，用于检索；子段重叠按长度五分之一派生并受有效预算限制，当前为204 |
| `chunk_size` | `512` | 普通分段目标字符数；父子模式分别以父段和子段长度替换。完整表格、代码等保护内容可能超过目标长度 |
| `chunk_overlap` | `200` | 父段重复保留的目标字符数；显式0保持0。父子分段各自按自身长度归一化，父段重叠不再受普通段和子段token预算限制 |
| `separators` | 空行、换行、`。` | 沿用已有递归分段边界；auto策略还会识别标题和章节结构 |
| `token_limit` | `0` | 0使用字符长度；正数按语言比例估算子段预算，不能当成严格tokenizer上限；父段保持自己的长度和重叠预算 |
| `languages` | `["en"]` | 用于token到字符预算的比例估算，只使用第一项；token_limit=0时不改变预算，不控制翻译或回答语言 |

`parser_engine_rules` 及其子字段见前面的解析规则表。

父子配置分别归一化，重叠各自受有效长度的一半限制。选择正数 token_limit 会改变子段实际预算；分段目标值与实际语义边界仍需区分。

## 检索开关 `indexing_strategy`

| 字段 | 当前默认 | 用途与实际状态 |
| --- | --- | --- |
| `vector_enabled` | `true` | 是否生成向量并允许语义检索。处理与检索路径都读取，已实现 |
| `keyword_enabled` | `true` | 是否允许该知识库参与关键词检索。检索路径读取，已实现；关闭后 ES 仍保存文档文本，前端说明已修正 |
| `wiki_enabled` | `false` | 文档生成 Wiki 页面；仓库有相关处理代码，但公开配置接口禁止启用，交付导入器也不接受 Wiki 开启的目标库 |
| `graph_enabled` | `false` | 图谱处理，配置校验明确禁止开启，当前不可用 |

## 图片处理 `image_processing_config` 与 `vlm_config`

解析器负责取得正文和图片；本组设置负责对解析得到并能关联正文分段的图片额外识别文字、生成描述。关闭此组增强不会关闭 PaddleOCR 解析 PDF 所需的 OCR。

| 字段 | 当前默认 | 用途与实际状态 |
| --- | --- | --- |
| `image_processing_config.model_id` | `dashscope/qwen3.7-flash-2026-07-15` | 实际选择图片增强模型，已接入 |
| `vlm_config.enabled` | `true` | 是否执行图片文字识别及描述。已实现；每张可关联图片通常分别发起 OCR、描述两次模型调用，无图片时跳过 |
| `vlm_config.description_language` | `en-US` | 图片描述使用的语言。提示词消费该值，OCR 要求保留原文语言；配置类型支持英文和中文，前端只读展示 |
| `vlm_config.custom_instructions` | 已有 DARPA 图片处理要求 | 添加到 OCR 和描述提示词；保留术语、编号、单位、公式及可见关系，不编造数值，对不清楚处说明不确定性。已接通 |
| `vlm_config.max_output_tokens` | `8192` | 每次 OCR/描述模型输出预算，范围 1–32768；已传入模型调用 |
| `vlm_config.temperature` | `0` | 模型生成随机程度，范围 0–2；已传入模型调用，0 不等于模型输出绝对可复现 |

真实VLM调用已通过图片OCR及描述验证，能生成可索引文字；这不代表正式材料的图表质量已验收。本组配置随知识库创建保存，前端只读展示。

同日按本人关于 Paddle 与应用图片增强的疑问核对实际请求：`paddleocr_vl_common.recognition_parameters` 将 `useOcrForImageBlock` 设为 false；默认 registry 仅传 endpoint，`chart_enabled` 使用 false 默认值，因此 `useChartRecognition` 也为 false。应用的 `multimodal.enrich_image_assets` 对每张可关联图片分别调用 VLM OCR 和描述，由同一个 `vlm_config.enabled` 控制，没有按 Paddle 已识别内容自动跳过 OCR 的判断。这里“本地”指后端编排代码，视觉模型通过模型服务调用，不能视为本地运行模型。普通 PDF 插图处理可补充解析器未识别的图片内容；单独上传图片时，Paddle 适配器会保留原图供后续增强，因此存在再次 OCR 的调用路径。本人确认开启图片增强，并明确重复OCR暂不处理。

## 文档摘要、问题生成与知识库简介

| 字段 | 当前默认 | 用途与实际状态 |
| --- | --- | --- |
| 知识库 `indexing_strategy.summary_enabled` | `true` | 每份文档生成摘要，并按向量开关为摘要建立索引；开关随知识库创建保存，该库材料统一使用 |
| `question_generation_config.enabled` | `false` | 为文本子段生成可能被提问的问题，增加检索入口；已实现，增加逐段模型调用。仅在向量开启且生成非空问题时追加 embedding 请求 |
| `question_generation_config.question_count` | `3` | 每段至多保留的问题数，范围 1–10；已实现，模型可能返回更少问题 |
| `question_generation_config.custom_instructions` | 空字符串 | 附加到问题生成提示词；已实现。该功能实际使用应用聊天模型 |
| `profile_config.enabled` | `false` | 生成整库简介、主题与典型问题；服务已实现。当前交付 CLI 没有上传 API 的自动 profile 投递步骤，启用该项需同时补齐调度 |
| `profile_config.model_id` | 当前创建时为 `application:chat` | 整库简介使用的模型；类型字段默认是 application:summary，创建函数按应用实际摘要角色覆盖，已接通 |
| `profile_config.custom_instructions` | 空字符串 | 附加到整库简介提示词；已接通 |

文档摘要当前截取最多 120000 字符的组合内容，输出预算 2048 token。整库简介每份文档最多取 3000 字符的摘要或首个文本分段，再将整体材料截到 120000 字符；它不能代表模型完整阅读全库。这些预算现在写在代码中，未作为知识库可配置字段。

`generated_profile` 及其 gist/topics/typical_questions/stats/status/error/model_id/generated_at 等是生成结果和统计信息，不参与默认配置选择。

## 音频、FAQ、结构化提取及 Wiki

| 字段 | 当前默认 | 用途与实际状态 |
| --- | --- | --- |
| `asr_config.enabled` | `false` | 音频转写入口已实现；开启需要应用 ASR 模型。DARPA 当前交付主要为文档，本轮未测试音频服务 |
| `asr_config.model_id` | 应用 ASR 未配置时为空 | 转写模型，开启后不能为空 |
| `asr_config.language` | 空字符串 | 给转写服务的语言提示，已传入调用 |
| `faq_config` | document 库为 `null` | 独立 FAQ 知识库使用；文档知识库不可直接设置成 FAQ 配置 |
| FAQ `index_mode` | `question_answer` | 索引问题加答案；`question_only` 只索引问题。FAQ 索引路径已实现，本次文档库不使用 |
| FAQ `question_index_mode` | `combined` | 标准问题与相似问题合并索引；`separate` 分别索引。FAQ 路径已实现 |
| `extract_config.enabled` | `false` | 结构化提取校验禁止开启，当前不可用 |
| `extract_config.text` | 空字符串 | 设计含义为提取范围说明，目前没有可启用执行入口 |
| `extract_config.tags` | `[]` | 待识别标签，目前没有可启用执行入口 |
| `extract_config.nodes` | `[]` | 实体定义；子字段 name 为名称、chunks 为相关分段、attributes 为属性。当前不可用 |
| `extract_config.relations` | `[]` | 实体关系定义；子字段 node1/node2 为两端、type 为关系名称。当前不可用 |
| `extract_config.custom_instructions` | 空字符串 | 结构化提取要求，当前不可用 |
| `wiki_config.synthesis_model_id` | 当前创建时为 `application:chat` | 页面生成模型；类型字段默认 application:summary，创建时按应用摘要角色覆盖。整组 Wiki 配置当前不允许通过公开接口修改或启用 |
| `wiki_config.max_pages_per_ingest` | `0` | 设计含义为每次页面数量上限，0 不限制；当前不可作为可用调参项 |
| `wiki_config.extraction_granularity` | `standard` | focused/standard/exhaustive 候选页面提取范围；当前不可作为可用调参项 |
| `wiki_config.content_instructions` | 空字符串 | 页面生成要求；当前不可作为可用调参项 |
| `wiki_config.extraction_instructions` | 空字符串 | 候选页面提取要求；当前不可作为可用调参项 |
| `wiki_config.ingest_batch_size` | `5` | 每批文档数；当前不可作为可用调参项 |
| `wiki_config.ingest_map_parallel` | `10` | 文档提取并发；当前不可作为可用调参项 |
| `wiki_config.ingest_reduce_parallel` | `10` | 页面写入并发；当前不可作为可用调参项 |
| `wiki_config.ingest_max_inflight` | `4` | 同库同时处理批次数；当前不可作为可用调参项 |

`extract_config` 所指的结构化提取，是从正文抽取业务字段、标签、实体和关系，例如把“项目A由机构B负责，目标精度达到95%”转为项目、机构、指标及“负责”关系；该例仅解释概念。它与解析器恢复标题、表格、版面结构是不同的处理阶段，也不负责读取交付CSV里的既有ID和归属。当前只有配置类型，启用时校验明确拒绝，不能当成可用功能。

## 参数问题与修复边界

统一默认实例时已处理公开 parser 允许名单、父子预览一致性、零重叠、视觉模型唯一字段与关键词说明。源码中另有重复领取、取消后继续写回等并发问题，见前次核查；本次保持文档串行，不扩大到并发编排改造。

新增数据迁移 `20261008_0048` 仅移除旧配置中的 `vlm_config.model_id`，不新增表或列、不改变其他配置；回退时从 `image_processing_config.model_id` 恢复。已应用的0047迁移历史不改写。

当前 CLI 的文档并发是1；Celery普通worker配置4、heavy配置1，实际槽位取决于运行实例；embedding每请求10段、图片增强默认并发4。上述属于运行调度和服务限制，不能用wiki_config控制。本轮按已批准配置验证真实服务，不改变运行并发。

## 本人决定记录

| 决定项 | 已确认内容 / 当前状态 |
| --- | --- |
| 后端配置结构 | 有类型配置 + 统一默认实例；创建时深复制保存，前端只读展示处理配置 |
| 接收快照表 | 已按本人要求移除模型、注册与未应用迁移；开发机提交 4b3aa03，业务库无需 DROP |
| 知识库创建时机 | 已获授权并在开发环境创建，数据库回读配置通过；未导入正式材料 |
| 名称、说明、绑定使用者 | 本人确认“DARPA 项目与公告知识库”；说明为项目介绍、公告正文及关联附件；本人明确知识库与Agent无关，本任务不做Agent绑定 |
| 各格式解析器 | 本人已确认：Markdown/TXT/HTML → builtin；PDF/受支持图片 → paddleocr_vl；Word/PPT/Excel → anydoc，已写入统一默认实例 |
| 是否配置备用链 | 不配置自动备用链，失败后定位并重试 |
| 父子分段 | 本人已确认采用；统一执行时修复预览与正式处理入口不一致 |
| 分段策略、大小和重叠 | 已确认按建议：父4096/子1024字符、父重叠200/子派生204、auto、token_limit=0、languages=[en] |
| 图片增强开关、描述语言及模型要求 | 开启、英文描述、沿用应用模型；本人明确重复OCR先不处理 |
| 文档摘要、问题生成、整库简介 | 摘要开启，问题生成与整库简介关闭 |
| 向量、关键词及其他功能开关 | 向量/关键词开启；音频、Wiki、图谱、结构化提取关闭，文档库FAQ配置为空 |
| 前端允许修改的字段范围 | 名称和说明；处理配置仅供查看 |

本人已完成配置决定，开发环境已应用0048配置清理迁移并创建知识库。代码仅在开发工作树，未推送或部署到正式服务。

### 已确认配置的用途与边界

本人已确认采用以下建议，具体模型服务状态以实际验证结果为准：

| 配置组 | 建议 | 决策影响及实现边界 |
| --- | --- | --- |
| 图片增强 | 开启，英文描述；模型与其余生成参数沿用现配置 | 将可关联图片的文字与图意补充为可检索文本；通常每图两次模型调用，增加耗时和费用。真实VLM的OCR及描述已验证；关闭不影响 Paddle 解析自身 OCR |
| 文档摘要 | 开启 | 每份文档生成摘要并可建立摘要索引；已有实现，增加文档级模型调用，处理开关已纳入同模块的统一默认实例 |
| 检索问题生成 | 暂关 | 已实现；开启会为每个文本子段生成问题并增加索引，逐段调用成本较高，正式材料尚无效果依据 |
| 整库简介 | 暂关 | 提供整库主题和典型问题；服务已有实现，但 CLI 未接自动投递，开启需补齐编排 |
| 向量与关键词检索 | 两者开启，沿用应用当前 embedding 配置 | 分别支持语义与术语/编号匹配；当前路径已实现，embedding 真实调用已验证 |
| 备用解析器 | 暂不自动降级，失败后定位并重试 | 备用链已实现；主解析器未注册时不能靠备用链补救，且当前尚无各格式备用解析质量验证 |
| 音频及暂不可用功能 | 音频关闭；Wiki、图谱、结构化提取保持关闭；FAQ配置为空 | 当前目标为文档库；后三项公开配置入口禁止启用，FAQ是另一类知识库 |
| 前端编辑范围 | 名称、说明 | 用于知识库管理，材料处理配置只读 |

知识库名称已确认，本任务不涉及Agent绑定。文档并发保留当前1，embedding每请求10段、图片增强并发4属于不同层级的运行参数，不作为分段或Wiki参数配置。

## `audit_logs` 的用途与消费者

现有 `audit_logs` 保存操作追溯：操作人、动作、知识库或对象范围、目标对象、时间和少量补充信息。例如创建知识库、修改配置、删除文档。它不保存交付 CSV 快照，也不承担原文件、段落和向量的存储。

| 使用模块 | 已接通的审计动作 |
| --- | --- |
| 知识库管理 | `knowledge_base.create/update/delete`；修改配置记录变更字段名称 |
| 文档管理 | `knowledge.create/delete`；上传、手工正文和 URL 文档通过共同创建路径记录 |
| FAQ 管理与批量导入 | `faq.create/update/delete`；批量导入复用逐条操作，dry_run 不写入 |
| Wiki 页面与 Agent 编辑工具 | `wiki.page.create/update/delete/revert`；Agent 编辑复用对应路径；Agent 重命名路径目前未写审计 |
| Wiki 文件夹 | `wiki.folder.create/update/delete` |
| Wiki 问题管理及相关 Agent 工具 | `wiki.issue.create/update` |
| Wiki 后台任务 | `wiki.pending.ingest.complete/retract.complete/finalize.complete` |
| DARPA 交付导入 | `knowledge.delivery.accept`；一次性导入实现的 details 保存 name、created 材料 ID 列表、accepted 材料数，并复用逐文档创建审计 |

确认范围为源码中的入口和调用关系，尚未检查线上实际日志条数。Wiki 审计消费者存在，不表示当前公开入口允许开启 Wiki 生成。

主要字段有 `actor_type/actor_id/actor_role`、`action`、`scope_type/scope_id`、`target_type/target_id`、`target_user_id`、`request_id/request_path/request_method/remote_address`、`outcome/details/created_at` 和主键 `id`。当前业务写入大多只填操作人、动作、范围、对象及 details，请求上下文和角色没有完整填充；包括后台与 Agent 路径在内均以 user 类型记录。

审计与业务变更使用同一事务，主要保留成功变更；失败事务会一同撤销日志，无法把此表当作完整失败访问日志。目前未找到业务查询 API、前端审计页面、定期清理或专用脱敏逻辑。知识库和文档删除不会级联删除这些审计记录。现有 details 主要是名称、字段名称、任务标识和结果数量，未保存 FAQ 或手工 Wiki 正文。

另有未被调用的 `persistence/audit_repository.py:persist_event` 使用了不属于当前表的 `resource_type/resource_id` 字段；该辅助函数不能视为可用的统一审计入口。本轮未修改此模块。

## 源码依据

相对于后端工作树：`management/schemas.py` 定义完整字段与校验，`management/service.py` 创建默认值并限制更新，`management/repository.py` 合并及保存配置、触发重处理；以上均位于 `app/modules/knowledge/`。

同模块下 `documents/parsing/parsers.py` 定义 registry 与路由，`documents/chunks/chunking.py` 执行分段，`documents/processing_service.py` 编排解析与向量化，`documents/multimodal.py` 消费视觉配置，`documents/postprocessing_service.py` 生成摘要和问题，`management/profile_service.py` 生成整库简介，`retrieval/search_service.py` 消费检索开关，`faq/faq_schemas.py` 定义 FAQ 参数。前端配置页面为 `app/(dashboard)/knowledge-bases/page.tsx`。
