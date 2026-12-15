---
type: Research Record
title: DARPA PR 43 前后 37 个工具返回信息完整性审查
description: 核对 37 个工具并补充项目公告正文入口；业务 ID 查询保持原流程，benchmarking 的 KB ID 只在顶层返回，记录验证与部署范围
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:32:25+08:00"
sources:
  - id: owner
    resource: conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007
    author: human:tang-shaokun
  - id: pr43
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43
    author: human:tang-shaokun
  - id: before
    resource: git://darpa_backend/0a01dadf91e3ab40d2c52a2dd7b2bbabf5aba240
    author: process:codex
  - id: original-refactor
    resource: git://darpa_backend/d5d80b6c2ed9cb42ca79518c0f3871e6ecd27b3b
    author: process:codex
  - id: pr-head
    resource: git://darpa_backend/40a221e4432193b0b7cc248912f51ed5cdff9c69
    author: process:codex
  - id: current
    resource: git://darpa_backend/034c401b
    author: process:codex
  - id: backend-fix
    resource: git://darpa_backend/d062dcdf868ad42c2cc72fdbcdfbba767dcb3437
    author: process:codex
  - id: frontend-integration
    resource: git://darpa_fullstack/777dc2c5d033e9958835a8e24dfbcffb526ab93c
    author: process:codex
  - id: backend-pr46
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46
    author: process:codex
  - id: frontend-pr23
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23
    author: process:codex
  - id: test-release-20261021
    resource: /semantic/entities/projects/darpa/test-deployment-preflight.md
    author: process:codex
  - id: readonly-verification
    resource: command://ssh/fayu-dev-tsk/2026-10-21-tool-return-completeness-audit
    author: process:codex
---

# DARPA PR 43 前后 37 个工具返回信息完整性审查

2026-10-21，汤少坤要求回看后端 PR #43 之前的工具返回，逐项检查全部 37 个工具是否缺信息；随后明确前端无需展示 `suggested_path`，并要求继续核对项目正文入口、KB ID 的用途及模型可见性。

## 结论

1. **项目和公告的正文入口缺口早于 #43。** 修复前两者都有类型和身份，缺的是对象上的 `content`。本轮为授权范围内存在正文的项目、公告补充 `document_id` 和公开 `content`。用户指定记录的五条公告中，四条已有可用知识库正文；另一条只有附件，保留无正文入口状态，并继续支持按公告业务 ID 查询附件。
2. **`suggested_path` 确实在 #43 的公开筛选中被移除，但模型仍收到它。** 最初按字段保全和原设计要求将其判为遗漏；用户明确前端不需要后，结论调整为：记录这项协议缩减，无需为前端恢复。当前前端源码也没有消费该字段的代码。
3. **前端的对象型 `content` 不会额外发给模型。** 其中 KB ID 用于定位知识库原件。benchmarking 已绑定唯一知识库，模型结果只在顶层返回一次 KB ID。按本人最终确认，搜索筛选继续使用 `program_nids/notice_ids`，关联查询继续使用 `entity_type/entity_id`；阅读工具使用文档 UUID。业务身份与正文入口分别保留。
4. **其余工具未发现需要补回的同类新增公开字段遗漏。** 文件、网页、知识文档主要完成等价字段迁移，Wiki 新增了公开业务回执。检索只展示文档、隐藏内部正文、四项聊天预览等有各自明确的展示边界。
5. **评测接口的额外检索证据覆盖有限。** 当前注册工具中，主要由三个 DARPA 工具提供；通用知识库和 Wiki 没有同等覆盖。这是已有边界，不是本轮工具引用重构删掉了全部原始结果。

## 比较基线与检查口径

通过开发机官方 `yx pr view 6040224 43 --json` 及远端 Git ref 核对：最初审查时，PR #43 状态为 `TO_BE_MERGED`，目标为 `main@0a01dadf`，来源最新为 `40a221e4`。当时 PR 尚未合入 main，开发机 develop 已包含相关实现；本轮修复准备发布时，#43 已进入 main。

| 比较对象 | 版本 | 用途 |
| --- | --- | --- |
| 重构前 | `0a01dadf` | 用户所问的 PR 前基线 |
| 最初工具对象重构 | `d5d80b6c`，父提交为 `0a01dadf` | 区分重构自身造成的变化 |
| #43 最新来源 | `40a221e4` | 包含引用处理、评测等组合改动的实际 PR |
| 最初审查时的运行实现 | `034c401b` | 已包含后续排除主智能体的修复 |

核对覆盖工具注册、实际生产者、各工具 projector、公共字段筛选、存储序列化、聊天摘要、授权详情和评测快照。下表列出业务返回信息及其迁移，不逐字复制内部异常、原始正文或全部供应商字段。旧版原始结果与旧版公开结果分别说明，避免把“前端没收到”理解为“模型没收到”。

```mermaid
flowchart LR
    T[工具原始结果] --> M[模型工具消息]
    T --> P[工具 projector 与公开字段筛选]
    P --> S[完整公开结果存储]
    S --> C[聊天摘要：最多四项预览]
    S --> D[授权详情：分页读取]
    T --> E[支持工具的 evidence 筛选]
    E --> V[授权评测快照]
```

这里的“完整公开结果”仍经过字段筛选。`evidence` 也是选择性保存的检索证据，不等于所有工具原始返回的副本。普通聊天不返回 `evidence`；评测快照保留它，同时 `output` 仍按聊天摘要序列化。

## 37 个工具逐项对照

“保留”表示源码对照中未发现相应业务信息的新遗漏，不表示本轮执行了该工具的全部成功、失败和并发分支。实际数据验证范围见文末。

### 文件、命令与图片

| # | 工具 | 重构前提供的信息 | #43／当前返回与结论 |
| --- | --- | --- | --- |
| 1 | `read` | 模型：正文、文件路径、行数及续读位置。公开：路径、成功状态、`start_line/returned_lines/total_lines/next_line_offset/truncated`；不公开正文。 | 路径迁入输入对象和成功 `files` 引用，行数与分页保留。Skill 按明确分类展示。模型正文保留。 |
| 2 | `write` | 模型：保存状态、文件路径；命名失败时有原因、违规项及 `suggested_path`。公开：保存状态、路径及建议路径，写入正文隐藏。 | 成功文件迁入 `files`，增加 `delivery/success_count`；当前模型结果增加 `citation_check`，公开其状态。`suggested_path` 从公开白名单消失，模型仍保留；用户明确无需前端展示，不列为修复项。 |
| 3 | `edit` | 模型：编辑结果、文件路径或失败原因。公开：成功状态及路径；替换前后文本隐藏。 | 文件引用和交付标记承接路径，增加引用检查反馈。共用 write 的 projector，但 edit 没有新建文件命名校验分支，不能将 suggested_path 的触发条件套到 edit。 |
| 4 | `glob` | 模型：匹配文件列表、总量、截断状态。公开：业务主题、成功状态、`total/truncated/count`；不展开原始匹配列表。 | 原公开统计保留；Skill 识别改为结构化分类。文件匹配结果仍给模型。 |
| 5 | `grep` | 模型：命中内容或文件列表及数量。公开：主题、`total_matches/total_files/truncated/count`。 | 原信息保留，输入新增公开 `output_mode`。原始文本命中没有在本次被删掉。 |
| 6 | `bash` | 模型：命令输出和执行状态。公开：业务用途、通用命令名称和成功状态；实际命令、stdout/stderr 不公开。 | 保留原边界，Skill 分类改为对象。聊天中看不到命令正文是原有行为。 |
| 7 | `view_image` | 模型：图片内容及读取结果。公开：图片路径和成功状态，图像二进制不公开。 | 增加图片文件引用及成功数；真实失败不产生成功图片。支持上限为四张，不存在受支持的第五张被预览截掉的回归。 |
| 8 | `image_reader` | 模型：图片分析结果。公开：目标路径和成功状态，不公开分析正文。 | 增加成功图片的引用及计数，分析正文仍返回模型。支持最多四张。 |
| 9 | `check_manuscript` | 模型与公开均有字数、疑点组和位置；公开保留 `groups.code/name/count`、`locations.line/column/context`、`warning_count`。 | 原检查字段保留并增加稿件引用。疑点数量不等于执行失败，详情仍可逐项读取。 |
| 10 | `verify_citations` | 模型：校验结果及详细错误。公开：`verified_count/updated`，失败时的 `error_code/requires_revision`。 | 原结果保留并增加文件引用；当前模型错误反馈增加行列、附近原文及检查未完成状态。引用检查未完成与需要作者修改分开表达。 |

最新 #43 组合改动还简化了 write/edit 的异常文本：路径或权限错误采用业务说明，未预期异常返回异常类型，详细异常保留到服务日志；write 的超长建议路径也有限制。这些是模型返回中明确发生的缩减，不能说所有原始异常文本逐字未变。本轮没有发现因此丢掉必要资料正文的实际案例。

### 网页、知识库与人物资料

| # | 工具 | 重构前提供的信息 | #43／当前返回与结论 |
| --- | --- | --- | --- |
| 11 | `web_search` | 模型：搜索结果、来源、摘要和引用编号。公开：来源标题、URL、类别、摘要及数量。 | `title/url/source_kind` 迁为 `label/content.url/category`；摘要、状态、来源下标和数量保留。 |
| 12 | `get_search_results` | 模型：指定引用记录及 `missing_indices`。公开：可找到的来源及数量；缺失编号不公开。 | 区分网页和知识文档；新增成功数、不可用数和完整／部分／不可用结果类型。缺失编号保持内部信息，数量有公开表达。 |
| 13 | `web_reader` | 模型：网页正文及逐网址读取状态。公开：URL、标题、状态和部分成功计数；正文、供应商错误原因已由旧 projector 隐藏。 | URLs 迁入对象；逐来源状态、成功与失败计数保留。公共转换去掉 summary，没有造成旧公开网页正文的新丢失。 |
| 14 | `search_knowledge` | 模型：文档／FAQ 命中片段、文档与知识库身份、来源 URL 等；配置 handles 时另有短身份。公开：按文档去重的标题、摘要、文档 ID、KB ID 和链接。 | 身份与链接迁入 `key/content`，摘要保留，新增模型可用引用 index。原始结果仍给模型；额外评测 evidence 尚未覆盖当前 `items` 形态。 |
| 15 | `read_knowledge_document` | 模型：知识文档正文、文档／KB 身份、行数和续读位置。公开：文档入口、摘要、行数与分页。 | 授权后补齐目标标题，入口迁入 `content`，行数分页保留；模型仍有正文与引用 index。无同等的额外评测 evidence。 |
| 16 | `search_darpa_knowledge` | 模型：`documents/programs/notices`、命中片段、摘要及归属。旧公开结果曾同时列这三类。 | 公开仅统计、展示去重文档，项目和公告作为文档归属，符合已确认的展示要求。模型结果和 DARPA evidence 保留三类信息，不能将公开计数减少判为资料丢失。 |
| 17 | `read_darpa_knowledge_document` | 模型：正文、文档身份、来源、行数及续读位置。公开：文档入口与行数；evidence 保存阅读正文。 | 入口迁入 `content`，模型正文和续读信息保留，新增引用 index。本工具从会话取得唯一 KB，调用参数只需文档 ID。 |
| 18 | `list_darpa_related` | 模型：主体、分组、分页总量、关联项目／公告／文档、摘要、直接关系及经公告关联路径。旧公开结果展平为 sources。 | 主体转为输入对象，公开来源继续展平并增加 `truncated`；分组及关联路径保留在模型结果和 evidence。项目、公告正文入口的已有缺口由本轮授权正文关联补充。 |
| 19 | `persona_search_reference` | 模型：人物参考材料命中及来源。公开：`path:null/matches/sources/count`。 | 原信息保留；网页来源按 web 分类，入口改用对象。 |
| 20 | `persona_read_reference` | 模型：人物参考文件正文、阅读位置及网页来源。公开：参考文件名称、成功数和来源列表，不公开内部正文。 | `path` 迁入 `reference`，新增公开 `next_offset`；引用网页保留。人物包内部文件没有 Workspace file_id，不能伪造工作区入口。 |

### 协作与交互

| # | 工具 | 重构前提供的信息 | #43／当前返回与结论 |
| --- | --- | --- | --- |
| 21 | `spawn_agent` | 模型：子智能体创建回执。公开：角色名称、任务描述、`agent_id/state/turn_id` 及外层 `child_thread_id`，委派 prompt 隐藏。 | 主要回执保留；既有公开边界不变。 |
| 22 | `send_message` | 模型：消息投递回执。公开：目标智能体、投递方式、`message_id/state/turn_id/revision` 等；消息正文隐藏。 | 回执保留，消息正文继续不进入普通聊天工具展示。 |
| 23 | `wait_agent` | 模型：返回原因和智能体状态。公开：目标集合、`until/reason`、完整 agents 状态，摘要与 agents 详情分开。 | `completed/message/timeout` 等原因及状态保留；超时仍不等于任务成功。 |
| 24 | `cancel_agent` | 模型与公开：目标智能体及取消后的状态。 | 保留，未发现新增遗漏。 |
| 25 | `list_agents` | 模型和公开曾包含根智能体及子智能体、角色、描述、状态、轮次和版本。 | #43 原工具重构没有删掉这组字段；后续 `034c401b` 按用户要求排除根智能体“专业版”，保留子智能体字段。内部调度目录仍包含根智能体。 |
| 26 | `ask_user_question` | 模型调用包含问题和选项，恢复后收到答案映射；公开交互包含问题、标题、多选标志、选项说明、选择状态及自定义答案。 | 专用交互与答案完整保留，没有转成普通来源摘要。 |
| 27 | `update_task_board` | 模型：任务板更新结果。公开：任务条目、更新原因、成功状态、task_board 和 notes。 | 专用结构保留，内部 ToolMessage 没有新增公开。 |

### Wiki

重构前这十个工具的模型原始结果已有页面或问题业务信息，但缺少专用公开转换。公开白名单通常只留下少量标量，页面／问题主体常被丢弃，不能把旧原始结果误当作旧前端已展示的信息。

| # | 工具 | 重构前模型结果与旧公开情况 | #43／当前返回与结论 |
| --- | --- | --- | --- |
| 28 | `wiki_read_page` | 页面身份、标题、slug、版本、摘要、正文、来源和入出链；重复阅读与同名候选信息。旧公开缺页面对象映射。 | 新增 pages 对象、版本、already_seen、截断与内容续读位置、ambiguous_slugs。正文与来源关系仍给模型；公开页面暂无打开内容入口。 |
| 29 | `wiki_search` | 分组页面命中、标题、slug、摘要等；旧公开缺专用结果列表。 | 新增按身份去重的页面对象、摘要和数量。模型分组命中保留。 |
| 30 | `wiki_read_source_doc` | 来源文档、命中／选中片段、正文和续读位置；旧公开缺文档主体映射。 | 新增知识文档入口、total_chunks、match_count、selected_chunks、returned_chunks、reached_limit、两个 next offsets 及成功数。正文仍给模型。 |
| 31 | `wiki_write_page` | 写入回执，含页面身份、版本和 action；旧公开仅有命中通用白名单的标量。 | 新增页面对象、slug、version、action，写入正文仍隐藏。 |
| 32 | `wiki_replace_text` | 页面修改回执及 replacement_count。 | 新增页面回执公开映射，并保留替换次数。替换文本仍给执行端，不进入公开输入。 |
| 33 | `wiki_rename_page` | 改名后的页面回执及受影响页面列表。 | 新增原／新 slug、页面对象、action、version；完整 affected_pages 存储并可读详情，聊天用 affected_page_count。 |
| 34 | `wiki_delete_page` | 删除回执及受影响页面列表。 | 新增页面回执与受影响页面详情，聊天保留影响数量。 |
| 35 | `wiki_flag_issue` | 问题 ID、类型、状态、描述、KB 和页面身份；旧公开缺问题对象映射。 | 新增 issue 对象、类型、状态、说明及页面关联。公开描述最多 300 字，完整原始说明仍给模型。 |
| 36 | `wiki_read_issue` | 问题列表和业务分页游标；旧公开缺专用列表映射。 | 新增 items/count/next_cursor 及问题详情，聊天取有限预览。 |
| 37 | `wiki_update_issue` | 更新后的问题回执、状态和说明。 | 新增问题对象和明确状态，未发现新增遗漏。 |

## 项目、公告正文入口的根因与真实记录

用户指定会话为 `8b6161c1-5d6f-4d0b-819f-c6f30ba1688c`，目标 cell 为 `95098e11-2a5c-5afd-a127-13c8cba2bd04`。工具为 `list_darpa_related`，主体是 `program:3290`（Assured Autonomy）。该历史结果有六项，`truncated:false`：一份文档有知识库 content，五条公告均没有 content。以下根因与示例描述修复前的实现和已保存记录。

代码链路：

- `agent_directory_repository._entity_card()` 只为 document 生成 `source_url`；program、notice 只生成实体身份与标题。
- `_load_card_summaries()` 能从公告正文生成摘要，并记录 `summary_source.document_id`。项目摘要还可能优先取业务项目表，此时 `summary_source.kind` 为 record。**摘要来源不能直接充当统一正文入口。**
- `entity_reference()` 对 program、notice 只生成 label、category、type、key；公共 `_source()` 走该分支，也不会补上知识文档定位。
- 旧版公共 `_source()` 同样没有收到这些实体的 source_url。因此缺口早于 #43。

以下是第二条公告的真实记录节选。第一段来自存储的 `evidence.output`，它是保留的业务证据，并非整个原始 ToolMessage 的无损副本：

```json
{
  "type": "notice",
  "id": "sam:d1733d01a7e756d7454c0cc661e80d6a",
  "title": "Assured Autonomy",
  "direct": true,
  "summary_source": {
    "kind": "document_summary",
    "document_id": "ed3dd2bd-04c5-4087-8457-729c3f5e1692"
  }
}
```

重构前的公开结果保留 `type/id/title/direct/summary/source_kind/source_index`，但没有 `source_url`。该历史记录的公开结果节选如下，摘要仍在完整 sources 中：

```json
{
  "label": "Assured Autonomy",
  "category": "item",
  "type": "notice",
  "key": "notice:sam:d1733d01a7e756d7454c0cc661e80d6a",
  "direct": true,
  "source_index": 2
}
```

线程授权知识库为 `3b310c70-d348-4d11-ad19-830b988f7004`，未额外限制 document_ids。五条公告的知识材料核对如下，ID 均保留 `sam:` 前缀：

| 公告 ID | 标题 | 可用正文情况 |
| --- | --- | --- |
| `sam:038cf3096667fd15e72f759e1c7b049d` | Assured Autonomy | 无 notice_page，有四份附件；业务表另有 narrative 和原站地址。 |
| `sam:d1733d01a7e756d7454c0cc661e80d6a` | Assured Autonomy | 正文 `ed3dd2bd-04c5-4087-8457-729c3f5e1692`。 |
| `sam:6ffc6c738560d93bdec48d08247a6db1` | Assured Autonomy Proposers Day | 正文 `633dde4c-588d-4762-b38b-5d2ed38076b8`。 |
| `sam:3e79fa057b67449692ba84f73ed4e235` | I2O Office Wide | 正文 `4b181c1b-8d4d-43fa-8ce4-e13750437b5f`。 |
| `sam:d5cebae9eb894f9bb84a65dc8fdd4f98` | Information Innovation Office (I2O) Office-Wide Special Notice for Proposers Day | 正文 `970c4247-c215-4c76-83c4-437dab5fda3b`。 |

后四份正文均未删除、已启用、解析完成，并有有效正文分段。两条同名 Assured Autonomy 是不同公告，不能按名称合并。另有业务表 URL 与公告正文来源 ID 不一致的实例，因此不能直接把业务表 URL 当成可靠的通用回退。

项目 `3290` 同样有真实正文：文档 `0d550562-b10c-4825-87de-f3d2549f4a76`，标题 Assured Autonomy，`document_type=program_page`，已启用、解析完成，PostgreSQL 中有九个有效分段。它作为 document 条目已经提供内容入口，program 实体对象自身仍没有入口。

实际查询当前配置的 Elasticsearch 索引，以上五份正文全部命中，共十六条索引记录，均有 embedding。项目正文有八条索引记录，四份公告正文各有两条。索引 `_source` 顶层确实保留 `document_id`、`knowledge_base_id`、`document_type`、`program_nids`、`notice_ids`，与 PostgreSQL 的文档 metadata 对应。项目的九个数据库分段与八条向量索引记录是不同查询口径，本轮未逐分段比较，不据此认定索引缺失。

用同一批真实 metadata 调用生产 `_entity_card()` 和 `entity_reference()`：program、notice 仍只得到实体身份与标题，没有正文入口；同一正文按 document 类型生成时，能得到完整知识库 content。由此确认断点在实体与正文的关联生成、以及后续引用转换，现有 metadata 已足以修复这五份正文的入口，无需为此重建向量索引。`list_darpa_related` 本身直接读取数据库关系，不经过向量搜索；向量命中经过 `describe_documents()` 时也会遇到同一个实体卡片缺口。

后端现按线程授权范围关联 `program_page/notice_page`，为有确切正文的项目和公告提供内容定位；没有正文时保留无入口状态。正文选择独立于摘要来源，继续限制为已授权、已启用、解析完成且未删除的知识文档。

## KB ID 是否属于无效输出，模型能否看见

对象型 `content` 是前端内容定位协议，例如：

```json
{
  "type": "knowledge",
  "knowledge_base_id": "3b310c70-d348-4d11-ad19-830b988f7004",
  "document_id": "ed3dd2bd-04c5-4087-8457-729c3f5e1692"
}
```

这段是本轮为有授权正文的公告补充的定位格式。KB ID 与文档 ID 一起供前端打开原件；读取权限仍由服务端检查，ID 本身不是授权凭据。

`ToolManager` 包装工具时返回原业务结果；`EventProjector` 另行调用 projector 生成公开 Cell。因此这套包含 KB ID 的前端 content 对象不会被再次加入模型工具消息。阅读工具原始结果中也可能存在名为 `content` 的字符串正文，这是另一个含义，模型可以读到。

| 位置 | 模型可见性 | 判断 |
| --- | --- | --- |
| 前端 `content.knowledge_base_id` | 不因公开投影而额外发送给模型 | 前端定位原件需要，保留。 |
| 通用 `search_knowledge` 原始命中里的 KB／文档 ID、来源 URL | 原始结果返回模型；配置 handles 时还添加短身份 | 跨库读取需要库身份；完整 ID、短身份和重复地址之间存在可精简空间，不能直接删掉所有库身份。 |
| 通用 `read_knowledge_document` 的库身份 | 模型调用需传入 knowledge_base_id，后端也支持解析短身份 | 有实际调用用途。 |
| DARPA 搜索／阅读／关联结果中的 KB ID | 模型可见，结果顶层返回一次 | 本轮移除条目和片段中的重复知识来源 URL；公开投影从顶层取得 KB ID，生成前端所需的内容定位。 |

当前通用工具的短身份恢复依赖 checkpoint 消息中的“UUID＋handle”配对：`AgentKnowledgeHandles.from_checkpoint_messages()` 会据此重建映射。因此不能只从原始结果删掉 UUID；需要同时处理恢复依赖，或者调整是否保留短身份。DARPA 工具没有同样的短身份调用契约，文档参数仍要求 UUID。

本轮没有做 token 节省测量。通用跨库工具的身份与来源字段保持既有行为。

### 本人确认的 benchmarking 字段与调用流程

汤少坤确认 benchmarking 的 KB ID 只在结果顶层提供一次，并在核对查询流程后要求继续使用原业务 ID 调用方式。前端引用仍包含打开原件所需的 KB ID 和文档 ID。

- `search_darpa_knowledge` 保留 `program_nids/notice_ids` 筛选；搜索结果中的项目、公告保留业务 `id`，文档保留关联的业务 ID 列表。
- `list_darpa_related` 直接接受 `entity_type/entity_id`，返回原有分组、分页、`direct` 和 `via_notice_ids`。模型可以把搜索返回的业务 ID 直接用于关联查询。
- `read_darpa_knowledge_document` 继续接受文档 UUID。项目、公告新增的可空 `document_id` 指向授权正文，供阅读和公开引用使用。
- 公开引用保留 `program:业务ID`／`notice:业务ID` 的稳定 `key`；存在正文时补充 `content`。评测证据保留业务身份、正文文档 ID 与顶层 KB ID。

真实记录中的公告 `sam:038cf3096667fd15e72f759e1c7b049d` 没有 `notice_page`。用当前代码按其业务 ID 只读查询，正文入口为空，四份授权附件仍全部返回；另外五份项目／公告正文都通过原件授权查询。模型关联结果中的 KB ID 只出现一次，六项公开来源中五项有内容入口。

## suggested_path 的变化及用户取舍

生产 write 在新建业务文件命名不合规时生成建议路径。实际 projector 仍保留建议；#43 从 `RESULT_FIELDS` 一并删掉 `file_path/path/suggested_path`，前两者有对象结构承接，建议路径没有替代字段。

使用生产命名校验器和实际 write projector 进行无文件写入的确定性复核：相同输入在旧公共转换中包含 `suggested_path:"工作区/未命名文件"`，在当前公共转换中缺失。返回给模型的原始结果不经过这项公开筛选，模型仍能使用建议纠正后续写入。建议路径不代表已经创建的文件，也不应生成可点击文件引用。

[原协议设计](/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md)曾要求保留该字段。用户本次明确表示前端没有必要知道它，当前结论按这一最新偏好调整：**不为前端恢复或新增展示**。这是展示范围取舍，不能用来解释公告的正文入口缺失。

## 评测证据边界

`knowledge_evidence()` 在原工具对象重构中没有修改。当前 37 个注册工具里，实际增加独立检索 evidence 的主要是：`search_darpa_knowledge`、`read_darpa_knowledge_document`、`list_darpa_related`。

代码仍有旧名称分支；`search_knowledge` 只有 output 含 `documents` 才采集，但当前通用搜索返回 `items`，因此不会进入。`read_knowledge_document` 和 Wiki 工具也没有同等采集分支。当前 benchmarking 主流程使用的三个 DARPA 工具仍有证据；如果评测要覆盖通用知识库或 Wiki，应另外补充证据契约，不能将当前快照称为 37 工具完整原始结果存档。

## 实际验证与交付状态

- 真实注册结果为 37 个工具，与逐项表一致。
- 只读查询目标会话及后代线程，得到 45 条 tool cells，覆盖 19 种工具；没有改写业务记录。
- 将这 45 条存储结果再次进行公共转换，没有发现字段继续变化；聊天摘要二次转换也没有变化。这验证现有样本的重复序列化稳定性，不证明所有可能输入都完整。
- 对目标关联结果的保留证据分别使用旧／新公共函数重放，均为六项，公告正文入口两版均缺失。
- 只读查询 PostgreSQL 与实际 Elasticsearch 索引，核对一份项目正文和四份公告正文的文档身份及业务 metadata；索引共十六条命中记录，均有 embedding。用这些真实 metadata 调用生产卡片与引用函数，复现了实体对象没有入口、文档对象有入口的差异。
- 三个 DARPA 工具共六条已返回结果有 evidence；另一条读取调用已取消、output 为 null，没有可保存的阅读正文。
- suggested_path 复核使用真实校验器与 projector，未创建文件，也未调用模型。所有 37 工具完成代码路径对照，未声称全部逐一执行真实业务调用。

后端修复 `d062dcdf` 已合入 develop：补充授权正文入口，保留业务 ID 查询流程，并将 benchmarking 的 KB ID 集中在顶层。前端来源行修复 `1f59643b`、引用上标去底色 `5ed48e17` 与最新 develop 整合为 `777dc2c5`，已合入主工作区。八项 UI 的交互范围及保留原工作树的要求见[Agent 架构记录](/semantic/entities/projects/darpa/agent/architecture.md#对话与工作区八项-ui-优化2026-10-21)。

最终验证范围：

- 前端四组相关回归共 70 项通过，TypeScript、相关 ESLint 和生产构建通过；未进行本批浏览器视觉验收。
- 后端 governance 48 项通过；真实 PostgreSQL 工具投影测试 3 项通过，包含 `ToolNode → EventProjector → Cell/evidence` 的业务身份与正文入口验证。
- 自动选测扩展至 959 项后，按本人要求中止。停止时 377 passed、35 skipped、17 deselected，未出现业务断言失败；35 项跳过原因是缺少 Langfuse 评测配置。随后缩小的容器检查因主机负载中止，清理阶段超时，未取得完整汇总。两次均不计为整批测试通过；提交与推送仅当次跳过 Hook 重跑，仓库 `.githooks` 配置保持原样。
- 当前代码对真实会话的只读核验通过：五份项目／公告正文可授权读取；无正文公告按业务 ID 返回四份附件；KB ID 在模型关联结果中只出现一次；六个公开来源中五个具有 `content`。将授权文档范围限制为一份附件后，相关项目、公告的 `document_id` 均为空，没有返回范围外正文。

2026-10-21 已通过统一 service 入口完成构建与重启，运行前端 `777dc2c5`、后端 `d062dcdf`，Build ID 为 `x81eSCiRFwnfITvdv-SoO`。后端 API、worker 与调度器就绪，`7000/login`、`7006/docs`、`7006/openapi.json` 均返回 200。重启前确认业务 active turns、pending jobs、处理中的文档与附件均为空，Redis owner 为 0，九个 Taskiq 队列 pending／lag 均为 0。主工作区原有 `.vscode/settings.json` 修改保持原样。历史已存工具结果不会自动补充正文入口，新工具调用生效。

### 本批 develop 到 main 的 PR

本人要求将最新 develop 改动一起对比远端 main 并提 PR，随后授权合并与部署 test。以下两项已于 2026-10-21 合入 main：

| 仓库与 PR | 远端 main 起点 | develop 验证版本与来源提交 | 完整差异 |
| --- | --- | --- | --- |
| [后端 #46](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46) | `bc602154083957d8d2a9c2ab2d3f3aa4b3a186e4` | `d062dcdf868ad42c2cc72fdbcdfbba767dcb3437` | 28 文件，新增 371 行、删除 159 行；资料正文、工作区路径、排除主智能体。 |
| [前端 #23](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23) | `569e3f4ad82b83eba244fbb8c01850897595a4a5` | `777dc2c5d033e9958835a8e24dfbcffb526ab93c` | 34 文件，新增 1185 行、删除 188 行；八项 UI、正文入口、引用上标、专家图标、完整工作区路径和 PR 协作规则。 |

后端来源分支为 `user/tangshaokun/20261021_fix_agent_material_navigation`，前端为 `user/tangshaokun/20261021_opt_agent_workspace`。沿用已在 develop 验证的任务整合历史，先合并后端、再合并前端，均使用保留父历史的普通 merge；两个来源分支保留。

实际合并后的后端 main 为 `005bb5546e0283a114b3c0aef0737ea67c2ddd23`，前端 main 为 `84042136233790969f98e7fe3f708cae111a7ea0`。合并后分别 fetch 远端 main，并与上表对应的验收版 develop 执行两端点文件比较，差异均为空；已确认实际 main 的全部受跟踪文件与各自验收版本一致。

两项 main 已部署 test，后端、常规前端及 demo 的必要验收通过；运行版本、配置、验证范围和恢复位置见[测试环境部署记录](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md#发布历史2026-10-21前后端-main-部署-test)。原 `dev/agent-ui-polish` 分支和嵌套工作树继续保留。

相关记录：[37 个工具的改后公开协议示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)、[PR 组合与合入审查](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md)。
