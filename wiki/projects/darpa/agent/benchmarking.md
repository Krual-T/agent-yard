---
type: Note
title: "DARPA 对标镜鉴应用与查询契约"
description: "业务定位、本体语义、固定知识库、应用上下文与引用链路的已确认边界"
status: stable
generated:
  by: process:codex
sources:
  - id: citation-delivery-backend-20261020
    resource: git://darpa_backend/48bf2aa3/app/modules/agent/
    author: process:codex
  - id: citation-delivery-frontend-20261020
    resource: git://darpa_fullstack/d26a9e44/frontend/
    author: process:codex
  - id: citation-lookup-performance-backend-20261020
    resource: git://darpa_backend/3d6c60ec/app/modules/agent/
    author: process:codex
  - id: citation-lookup-performance-sample-20261020
    resource: ssh://tsk@fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/unified-knowledge-citations-20261020/citation-eval/candidate/mixed/workspace/artifacts/search_records.sqlite3
    author: process:codex
  - id: citation-prompt-history-datgs-20260831
    resource: git://datgs-backend/49702cc8/server/agent_runtime/prompts/write/zh/sub_agent/research_specialist.md
    author: process:codex
  - id: citation-prompt-expression-reference-20261020
    resource: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
    author: organization:anthropic
  - id: citation-html-cite-semantics-20261020
    resource: https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-cite-element
    author: organization:whatwg
  - id: citation-table-diagnosis-backend-20261020
    resource: git://darpa_backend/3980beac/app/modules/agent/
    author: process:codex
  - id: citation-table-diagnosis-frontend-20261020
    resource: git://darpa_fullstack/e625148c/frontend/
    author: process:codex
  - id: citation-report-evidence-20261020
    resource: ssh://tsk@fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/unified-knowledge-citations-20261020/citation-eval/candidate/report/
    author: process:codex
  - id: citation-implementation-backend-20261020
    resource: git://darpa_backend/96382bc5/app/
    author: process:codex
  - id: citation-implementation-frontend-20261020
    resource: git://darpa_fullstack/7d925eef/frontend/
    author: process:codex
  - id: citation-evaluation-20261020
    resource: git://darpa_backend/7cda6fd5/docs/experience/benchmarking-application.md
    author: process:codex
  - id: owner-citation-optimization-20261020
    resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - id: citation-audit-backend-20261020
    resource: git://darpa_backend/a92ee597/app/modules/agent/
    author: process:codex
  - id: citation-audit-knowledge-20261020
    resource: git://darpa_backend/a92ee597/app/modules/knowledge/
    author: process:codex
  - id: citation-audit-export-20261020
    resource: git://darpa_backend/a92ee597/app/core/document/
    author: process:codex
  - id: citation-plan-backend-20261020
    resource: git://darpa_backend/738bf369/app/
    author: process:codex
  - id: citation-audit-frontend-20261020
    resource: git://darpa_fullstack/1c07a884/frontend/
    author: process:codex
  - id: citation-plan-frontend-20261020
    resource: git://darpa_fullstack/a47915ac/frontend/
    author: process:codex
  - id: citation-reference-datgs-backend-20261020
    resource: git://datgs-backend/38ebda93/server/agent_runtime/
    author: process:codex
  - id: citation-reference-datgs-export-20261020
    resource: git://datgs-backend/38ebda93/server/document/citation_footnotes.py
    author: process:codex
  - id: citation-reference-datgs-frontend-20261020
    resource: git://datgs-frontend/1b082a95/src/components/
    author: process:codex
  - id: owner-demand-contact-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: benchmarking-code-design-20261014
    resource: ../../../research/darpa/benchmarking-code-design-20261014.md
    author: system:jarvis
  - id: benchmarking-capability-audit-20261014
    resource: ../../../research/darpa/benchmarking-eval/capability-audit-20261014.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 对标镜鉴应用与查询契约

截至 2026-10-20，`benchmarking/default`、固定知识库、查询工具与网页／知识库统一引用已实现并合入开发机 `develop`，开发服务已更新。三个真实对照样本能够生成并解析引用；报告仍有漏引，部分指标条件被扩大。回答内容质量、非空关系的模型使用和全库效果仍未验收通过。

## 业务目标与本体边界

汤少坤准备开发 `benchmarking`，要求用本体工程指导开发前的信息梳理，并认可讨论中的概念模型作为后续分析起点。用途为：围绕用户的决策目标，在明确条件下，依据证据比较相关对象，形成差距判断和可借鉴经验。核心概念包括对标任务、对标对象、比较维度、带条件的陈述、可定位的证据，以及比较结论与建议。

已认可的语义边界：标杆是对象在某次任务和维度中的角色；项目、技术路线、系统及子系统须区分比较粒度；目标、要求与实测结果属于不同性质的陈述，可在同一项目中并存。指标须结合单位、基线、负载、环境、阶段和时间理解，证据支持具体陈述；未知、未找到与不存在不能混同。没有己方材料时，仍可发现候选、分析路线及提出比较维度，不强制补造己方对象或指标。

这些语义用于指导查询与判断，尚未据此确定新增本体数据库或知识图谱。无己方材料时可发现候选和分析路线，产出可为问答、局部分析或完整报告；联网补充资料作为可选能力，开启条件与默认状态尚未确定。

### 2026-10-15 的需求沟通背景

2026-10-18 回顾 15 日时，汤少坤明确补充：当时没有机会直接与实际使用对标报告的人沟通，只是询问了可能掌握更多项目上下文的人。“没有机会”是本人进一步确认的接触条件；“可能”仍保留，不认定被询问者掌握完整需求。这描述本人当时的信息获取方式，不据此判断整个团队没有需求渠道，也不外推为后续始终无法沟通。[本人复盘补充](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

## 应用与工具

2026-10-20 开发机源码中的应用包含 `general/default`、`persona/default`、`benchmarking/default`。应用工具位于 `applications/benchmarking/tools/`，每个工具一个同名文件：`search_darpa_knowledge`、`read_darpa_knowledge_document`、`list_darpa_related`，单库校验共用 `context.py`。主助手与 `benchmarking/researcher` 使用这些工具；通用知识库工具为 `search_knowledge`、`read_knowledge_document`。固定知识库配置只为新会话注入，更新和继续会话使用已保存范围；工具先应用会话授权范围，再处理结果。

本人认可搜索按文档聚合命中片段，项目和公告各返回一次标题摘要并通过关系连接；先取最终命中再分组，`limit` 仍统计命中项。`group` 的提问指搜索返回分组，`list_related` 分组是助手设计，不是本人单独指定。

最后批准的阅读契约为：`read_document` 读取 `parsed.md`，与通用 `read` 统一使用 `line_offset=0`、`line_limit=2000`（上限 5000），按完整行返回并提供 `next_line_offset`；chunk 正文不允许编辑，启停控制召回，全文保留原文。具体实现状态和验证以[代码设计](../../../research/darpa/benchmarking-code-design-20261014.md)及开发机后端经验记录为准，设计认可与运行验收分别判断。

## 上下文与 Skill 分工

本人确认应用通过异步 `ContextBuilder(ABC).build` 提供上下文，`AgentApplication` 必填构造策略、可选单个 `skills_dir`。Harness 负责授权、时间、附件、工具 Schema 和 Skill 清单等通用装配。

知识正文 `prompts/zh/knowledge.md` 使用单层 `darpa_knowledge_base` 与静态文本，名称直接写“DARPA 项目与公告知识库”，只说明三个工具各自的一句话用途、文档与项目／公告的关系和资料分布。较早“不提供库名称、按工具条件渲染”的方案已被替代。benchmarking 不登记知识库短标识，关闭 Skill 时查询说明仍能装配。

领域 Skill 与通用调研角色见[调研与写作](research-and-writing.md)；前端统一入口为 `/simulator/blueteam/benchmarking`。

## 已知质量问题

2026-10-14 的多次真实模型两轮对话能执行搜索、全文读取及空关联查询，但仍把最低交付要求推断为实际成熟度、引入用户未给出的负载、改写指标或添加无出处机制；有的轮次未读取已挂载 Skill、没有来源链接。固定英文摘录和仅关键词索引的运行结果不证明全库向量召回或非空关系正确。

首轮手工能力走查见[能力审查](../../../research/darpa/benchmarking-eval/capability-audit-20261014.md)，后续[评测设计](evaluation.md)与业务端到端验收分开维护。全部实现与验证证据位于开发机后端 `docs/experience/benchmarking-application.md`。

## 2026-10-20 引用接入检查

汤少坤准备优化 benchmarking 的引用表现，反馈 AI 不经常引用，要求先确认网页、通用知识库与 DARPA 专用知识库的引用适配。此次只读检查 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 的 `develop`：fullstack 为 `1c07a884`，独立后端为 `a92ee597`。结论基于该源码版本，未测量当前真实会话引用率，也未确认线上进程加载的版本。

| 链路 | 当前行为 | benchmarking 的接入情况 |
| --- | --- | --- |
| 网页编号引用 | 网页搜索将来源登记到 `search_ledger.py`，返回 `index`；`citation_hydration.py` 补全 `<citation index="…" desc="…" />`，聊天前端转换为编号链接 | 共用 Harness；应用提供网页工具，联网默认关闭。账本只接受 `source_type='web'` |
| 知识库来源链接 | 通用和 DARPA 工具共用 `knowledge/access/agent_views.py:98` 的 `document_source_url`；阅读返回文档链接，搜索返回带 chunk 的链接 | 已接入，地址为 `/knowledge-bases/{kb_id}?document={document_id}`，片段链接追加 `&chunk=…`；前端识别为知识库来源 |
| 知识库专用标记 | `knowledge/retrieval/citations.py` 实现 `<ref>` 到 `<kb>`／`<web>` 的转换 | 在当前 `app/` 与测试范围内，只找到定义和单元测试调用，未接入 Agent 工具、消息投影或 benchmarking |

影响引用行为的已确认事实：

- `harness/prompts/shared/zh/working_with_user.md:33` 将 `<citation>` 限定于文件产物，并明确禁止在公开过程说明和最终回复使用。benchmarking 主助手加载该共享片段。限制针对编号标记，普通 Markdown 来源链接仍可使用。
- 主 Prompt 只有“关键事实可追溯”的原则；`applications/benchmarking/prompts/zh/knowledge.md` 只说明三个工具与资料关系，没有解释 `source_url` 或如何在答复中使用它。主助手的直接答复缺少明确的来源格式说明。
- `builtin/researcher/prompts/zh.md:63`、`builtin/synthesizer/prompts/zh.md:17`、`builtin/writer/prompts/zh.md:28` 已要求保留知识库 `source_url`，报告与中间材料的指引比主助手答复更明确。综合者还明确要求不为知识库链接编造 citation index。
- `verify_citations` 只核对已有 `<citation>` 的格式及账本来源，不检查知识库 Markdown 链接，也不判断关键陈述是否缺少引用。`frontend/lib/agent/citations.ts:34` 只接受 HTTP(S) URL，知识库相对链接无法直接套用当前编号标记；普通链接由 `workspace-links.ts` 与 `workspace-markdown.tsx` 处理。

因此，“来源链接可以复用”已有实现依据，“所有来源已共用编号引用”不成立。我的判断是，应把主助手的来源表达要求与统一编号机制分别处理：前者直接关系到答复是否保留出处，后者需要让知识库来源进入现有账本、补全和展示链路。该判断尚未通过同条件模型实验验证，不能把全部漏引归因于提示词。

### SQLite 与消费者兼容性补查

同日用户继续询问知识库是否也应返回 `index`，以及引用是否保存在 sandbox 的 SQLite 中。后端仍为 `a92ee597`；fullstack 已到 `b7fe175b`，此次涉及的聊天引用与链接消费者相对 `1c07a884` 没有变化。

引用来源账本位于宿主机 `<sandboxes_root>/<sandbox_id>/workspace/artifacts/search_records.sqlite3`，对应容器 `/任务资料/工作区/artifacts/search_records.sqlite3`。`citation_index.index_number` 自增分配编号，`web_record` 保存标题、URL、摘要、作者和日期等来源信息；句子与引用的具体对应由文本中的 `index` 和 `desc` 表达。`agent_control.py:177` 为子智能体继承父级 `sandbox_id`，保存与恢复请求时继续保留，因此同一主子会话树使用同一份账本。独立会话使用各自的 sandbox。写入使用 WAL 和 `BEGIN IMMEDIATE`。

| 检查位置 | 知识库使用统一 index 的兼容情况 |
| --- | --- |
| 编号分配与主子共享 | 可以复用现有 sandbox 账本及其统一编号空间 |
| SQLite 表与来源读写 | 尚不支持：`citation_index` 的 CHECK 只允许 `web`，`_insert_index` 写死该类型，`_read_record` 只连接 `web_record`；Web 写入还要求绝对 HTTP(S) URL |
| 知识工具返回 | 通用和 DARPA 搜索、阅读目前均未注册账本或返回 citation index；`AgentKnowledgeHandles` 的 `b1`、`d1` 是调用资源的短标识，与账本编号用途不同 |
| 补全、查询和文件校验 | `LedgerRecord`、`build_web_result_item`、`_web_attributes` 仅表达网页；`get_search_results`、消息补全与 `verify_citations` 通过这条链路查询 |
| 聊天显示 | `<citation>` 转换只接受 HTTP(S) URL；当前知识库使用相对站内地址，需要适配来源类型和合法知识库目标 |
| 文件导出 | 普通脚注转换可复用；正式工作区导出调用 `convert_citation_tags_to_gbt7714_footnotes`，其格式化函数统一采用网页 `[EB/OL]`，还没有根据知识库文档身份和定位信息处理来源 |
| 已有 sandbox | `CREATE TABLE IF NOT EXISTS` 不会更新既有 CHECK；新增来源类型时需处理原数据库约束并保留已有网页编号 |

本次兼容性判断：统一引用时，知识库应由同一份 SQLite 账本登记真实来源并返回 `index`，通用与 DARPA 工具共用该能力。现有 sandbox 归属和编号分配可以沿用，其余消费者仍需适配；仅给工具结果增加一个数字字段不能完成统一引用。此次为源码检查，未执行数据库变更、端到端引用测试或导出渲染验收。

### DATGS 当前实现对照

同日按用户要求，对照开发机 `/home/tsk/projects/datgs-backend` 当前检出的 `38ebda93`（分支 `user/tangshaokun/20261010_refactor_native_library_descriptions`）和 `/home/tsk/projects/datgs-frontend` 的 `1b082a95`（分支 `codex/dev-proxy-5006`）。这些是源码检查版本，不代表已经核对部署进程。[早期设计](../../datgs/pishu-academic-search-design.md)中的统一账本已在上述后端实现，以下结论来自当前代码。

| 环节 | DATGS 的实现及位置 | 对 DARPA 的意义 |
| --- | --- | --- |
| 来源登记 | `server/agent_runtime/search_ledger.py:52` 的 `citation_index` 接受 `web/kb/paper`；`kb_record` 以 `(kb_id, doc_id)` 唯一识别文档，`_upsert_kb:660` 重用既有编号 | 通用知识库和 DARPA 专用查询可共用 `kb` 类型；固定库、项目和公告的检索语义无需另建引用类型 |
| 搜索返回 | `tools/registrants/search_impl.py:174` 先 `upsert_kb_records`，再由已提交记录构造 `index/source_type/title/summary/kb_id/doc_id`；写入失败时返回空结果和错误 | 应复用“真实来源入账后才返回编号”的契约，不把资源短标识或结果序号当 citation index |
| 回查与补全 | `get_search_results` 按类型恢复记录；`citation_hydration.py:573` 按来源补齐标签，`_kb_attributes:606` 提供 `source_type/kb_id/doc_id/title/document_type`；模型只写 `index` 与 `desc` | 需要同时扩展账本记录类型、查询和补全，现有文件校验可接入这条统一链路 |
| 展示与导出 | 前端 `ChatMessage.tsx:610`、`TaskMarkdown.tsx:189` 识别 `source_type='kb'`；`server/document/citation_footnotes.py:180` 按类型分支，知识库按文献类型输出，未知类型为 `[Z/OL]` | DARPA 现有 HTTP(S) 标签过滤与网页脚注格式需要适配。DATGS 前端跳到库级页面，且 KB 正式脚注只含标题和类型，不能据此认定精确定位已解决 |
| Prompt | `prompts/default/zh/main.md:301` 在有知识库或联网能力时要求检索内容带统一 citation；`prompts/write/zh/main.md:33` 仍将标签限定于文件 | DATGS 不同应用的引用要求不同。DARPA benchmarking 主助手当前加载的文件专用限制，需要按问答实际用途调整 |

DATGS 的 `list_doc_chunks`（`document_tools.py:257`）只深读，不入账或返回 citation index。因此，应区分“知识库搜索返回编号”和“所有知识库工具都分配编号”。DARPA 的 `list_darpa_related` 可返回文档，主助手也可凭已有文档 ID 直接调用 `read_darpa_knowledge_document`；如果后续只在搜索时登记，就仍有未经过搜索的新文档无法使用统一 citation。实现时应覆盖这条已有入口，保证首次实际使用该来源时能取得同一文档编号，不要求每次深读另起编号。

对 DARPA 的建议是沿用现有 sandbox 账本，补入 DATGS 已实现的 `kb` 登记、回查和补全能力；通用与专用知识工具共用登记逻辑，以文档为来源身份，继续保留 DARPA 已有的 `source_url`、chunk 和 `line_ranges` 定位信息。来源 index 不因报告显示顺序而改写，显示编号由展示或导出层处理。论文身份合并等 DATGS 特有能力不属于本轮必要范围。已有 DARPA SQLite 的 `web` CHECK 仍需单独处理，直接复制 DATGS 的 `CREATE TABLE IF NOT EXISTS` 不会更新旧约束。

源码之外，阅读了 DATGS 现有测试：`test_search_impl_ledger_contract.py` 覆盖已入账结果返回与写入失败行为，`test_search_ledger.py` 覆盖全局编号和回查，`test_citation_hydration.py` 覆盖三类来源补全，`test_citation_footnotes.py` 覆盖按类型生成脚注。此次未运行这些测试，未修改两个产品的代码，也未进行真实模型引用率实验；建议属于后续适配范围，尚未作为实施方案获批。

### 统一知识库引用改动计划

2026-10-20，汤少坤提出引用可能只需 `doc_id`，因为可以据此查询所属知识库，并建议取消共享 Prompt 对公开过程和最终答复使用 citation 的限制，要求提供改动计划。本节已按独立审阅修订并通过受影响章节的复核，随后本人明确授权“开始改”。方案依据开发机 fullstack `develop@a47915ac`、后端 `develop@738bf369`；实施从 fullstack `3ef9a72a`、后端 `2a5611f9` 创建任务工作树，实际结果见下方实施记录。

`knowledge/persistence/models.py` 中 `KnowledgeDocumentModel.id` 是 `knowledges` 表的 UUID 主键，`knowledge_base_id` 是其非空外键。DARPA 可用现有字段名 `document_id` 唯一识别文档。知识工具已经取得授权范围内的文档及所属库，可以直接生成来源链接；无需在流式引用补全时逐条查询业务数据库。

#### 1. 来源身份与账本

扩展现有 `harness/search_ledger.py`，让 `citation_index` 支持 `web/kb`，增加 `kb_record` 和 `upsert_kb_records`。知识记录以 `document_id` 唯一去重，保存消息和文件所需的标题、文档级来源 URL；回查需要的摘要和业务文档类型承接工具已有结果，不为补齐这些可空元数据增加查询。引用数据不另存 `kb_id`，也不新增 `doc_id` 别名。模型继续只写 `<citation index="17" desc="直接支撑的事实与必要条件" />`，`document_id` 用于账本追溯和后续读取。

复用现有 sandbox、事务、WAL 和编号分配。同一文档在搜索、深读、关联查询和主子智能体之间复用同一编号；批量登记提交后才返回编号。登记只接受现有知识服务完成授权后的结果，知识库范围、筛选与原文读取继续执行已有权限校验。

已有 sandbox 首次使用时，在事务中更新原来只允许 `web` 的表约束，保留网页来源、原 index 和自增进度；迁移失败整体回退并返回账本错误。直接修改 `CREATE TABLE IF NOT EXISTS` 无法完成这项更新。

#### 2. 五个知识工具接入

共用登记逻辑放在现有 `harness/tools/knowledge_context.py`。知识域继续负责查询和授权，工具层负责将成功取得的来源登记到当前 sandbox。

| 工具 | 返回 index 的位置 |
| --- | --- |
| `search_knowledge` | 每个命中项返回所属文档的 index |
| `read_knowledge_document` | 成功读取结果顶层返回文档 index |
| `search_darpa_knowledge` | 每个 `documents[]` 文档返回 index |
| `read_darpa_knowledge_document` | 成功读取结果顶层返回文档 index |
| `list_darpa_related` | 文档卡片及文档类型的 `subject` 返回 index |

项目和公告卡片保持导航语义，需要引用内容时使用相应来源文档，不能将项目或公告 ID 当作引用编号。登记失败时工具调用失败，不返回未入账的成功结果。保留现有内容、分页、`source_url`、chunk 和 `line_ranges`；原有调用资源的短标识与引用 index 各自表达其用途。

#### 3. 回查、消息与文件

`get_search_results`、`citation_hydration.py`、`verify_citations` 共用扩展后的来源记录。补全按来源类型生成标题、URL 等真实元数据；消息无效标记丢弃、正式文件发现无效引用时报错的边界保持一致。引用回查使用当前 sandbox 已登记的来源，原文读取仍通过知识工具授权。

工具注册不会自动开放给角色。将 `get_search_results` 加入 `general/default`、`benchmarking/default`、`persona/default` 及内置研究者、综合者、写作者、评审者的工具白名单；应用研究者和 benchmarking 写作者通过现有继承取得能力。为实际能交付文件的 general、benchmarking 主助手及内置写作者补入 `verify_citations`，研究者、综合者、评审者继续使用已有能力。正式文件写入或修改完成后，由交付该文件的角色调用校验补全，成功后才交付；失败时保留未完成状态并修正引用。工作区导出只转换 Markdown，不能替代这一步。

前端 `frontend/lib/agent/citations.ts` 复用 `workspace-links.ts` 的 `isKnowledgeSourceLink`，接受合法知识库来源地址。聊天和 `frontend/components/agent-chat/workspace-panel.tsx` 的 Markdown 文件预览共用 `linkifyCitations`，让已补全文件显示可点击编号。新增编号引用打开文档；搜索结果已有 chunk 链接继续定位片段。

`harness/presentation/tool_details.py` 对 `get_search_results` 按每条记录的 `source_type` 生成 `web` 或 `document` 来源类别与链接，修正按工具名把全部结果视为网页的现状。公开证据投影继续保存内容和定位，内部 index 不作为需要展示给用户的新字段。

`core/document/citation_footnotes.py` 按知识库来源生成文档脚注，使用真实标题及已有文献信息，作者、日期缺失时不编造。DARPA 的 `program_page`、`notice_attachment` 等业务文档类型不能直接当作 GB/T 文献类型。来源 index 在账本和标签中保持稳定；PDF/DOCX 继续按每次引用的出现顺序生成连续脚注号，同一来源再次引用仍生成新的脚注号，不按来源 index 重排。

#### 4. 引用指令

在 `shared/zh/working_with_user.md` 的原位置重写引用规则：公开答复、过程中的事实说明和文件使用来源事实时，就近添加 citation；纯进度说明无需引用。index 来自成功工具结果、账本回查或上游已有引用，desc 表达该来源支持的内容及必要条件。

研究者、综合者和写作者保留知识库 index 与已有 citation；尚未提供编号的旧材料继续保留真实来源链接和文件定位。按实际 Prompt 组合修改：已加载共享片段的角色复用其中的格式规则，角色自身说明材料传递、回查与文件校验职责。`persona/default` 和 `builtin/synthesizer` 没有加载该共享片段，在原有引用说明位置同步规则，不删除其唯一的格式说明，也不扩大整个共享片段的注入范围。

各知识工具说明文档 index 的用途；`get_search_results` 工具说明同步网页和知识库的实际登记入口，并明确可以用返回的 index 生成 citation。benchmarking 知识上下文继续说明查询用途与资料关系，引用规则由共享片段和工具说明维护。更新 Prompt CHANGELOG，核对 general、persona 及内置角色的直接消费者。实际编辑 Prompt 前，已从开发机 DATGS 仓库找到并读取模块规则引用的 `.agents/skills/fayu-team/design-agent-prompts/SKILL.md`，DARPA 的目录与上级规则优先。

#### 5. 验证与实施顺序

按账本及旧库处理、知识工具、引用消费者与前端、Prompt 的依赖顺序实现，合并前完成：

- 使用真实 SQLite 验证网页与知识库共用编号、同文档重复登记、混合并发、旧库保号和写入失败行为。
- 使用可丢弃知识数据验证授权范围、五个工具返回位置、关联后直接深读、主子智能体共享编号，以及实际角色能调用回查和文件校验工具。
- 验证消息分片、历史消息、知识库链接、原有网页引用及混合来源的工具展示；文件经过校验补全后，验证 Markdown 预览和 PDF/DOCX 导出。同一来源重复引用保持 index 稳定、脚注号按出现顺序递增；检索结果中的片段链接与行号保持可用。
- 固定问题和来源执行真实模型对照：关闭联网的知识库直接答复、多文档比较、关联资料深读、主子协作报告，以及开启联网的混合来源。检查关键事实的引用覆盖、编号可解析性和来源对相邻论断的支持，分别报告结果。

确定性测试验证数据与调用行为；引用覆盖和依据是否充分通过真实模型任务评估。

### 统一知识库引用实施记录

2026-10-20，在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/unified-knowledge-citations/darpa_fullstack` 及其独立后端工作树实施，两个仓库的任务分支均为 `dev/unified-knowledge-citations`。

已实现同一 sandbox SQLite 的 `web/kb` 来源登记、旧库事务升级与保号。知识文档以 `document_id` 去重，不新增 `kb_id` 或 `doc_id` 别名；五个知识工具在授权和成功获取结果之后登记来源，事务提交后才返回 index。通用与 DARPA 查询、阅读和关联资料复用文档编号，主子智能体继续共享 sandbox，chunk 链接与阅读行号保留。

引用回查、流式补全、历史工具投影与文件校验按真实来源类型处理。聊天、子智能体结果和 Markdown 文件预览共用编号链接转换，知识库来源跳转文档详情；DOCX/PDF 将知识来源标为 `[Z/OL]`、网页标为 `[EB/OL]`，脚注仍按每次出现次序递增。共享 Prompt 已允许公开事实答复和过程事实说明使用 citation，角色具备回查及相应文件校验能力；模型使用已登记来源编号。

后端实现提交 `96382bc5` 通过 48 项治理检查、782 项业务测试；5 项 external 排除，4 项依赖警告。定向验证包含真实数据库权限、五工具、主子共享、旧库升级、混合并发、批次失败无残留、历史恢复、角色装配及实际 DOCX/PDF 导出。前端实现提交 `7d925eef`；整合最新开发分支后，四组会话与组合测试共 40 项、TypeScript 和变更文件 ESLint 通过。后端合并新增性能测试后另有 2 项通过。各轮存在重叠，不相加为独立覆盖数量。

真实模型对照使用 `deepseek/deepseek-v4-pro-thinking` 与正式 Sessions，旧版为后端 `2a5611f9`，新版为 `3980beac`。三组同题样本均 completed：

| 场景 | 旧版 | 新版 |
| --- | --- | --- |
| OPTIMA 直接答复 | 无可点击来源引用 | 2 个知识库 citation，均为同一文档 index 1 |
| OPTIMA／HyDDENN 主子协作报告 | 无可点击来源引用 | 报告有 3 个知识库 citation；主子共用 index，写入后实际调用 `verify_citations` 并成功补全 3 处 |
| 官网与知识库混合答复 | 无 citation | 2 个网页和 4 个知识库 citation；网页 index 6、文档 index 1，共用编号且无冲突 |

新版全部引用的编号、文档身份、标题与 URL 均与 SQLite 一致。内容审阅仍发现：报告表格和最终交付摘要缺少相邻引用；OPTIMA FAQ Q2 只明确 `TOPS/W in the MAM` 的精度口径，模型将条件扩展到三个指标；HyDDENN 的 `better than` 被改写为 `≥`，联合指标被添加原文未定义的“合计”含义；混合答复的机构归属名称与保存的网页提炼不一致。引用存在及可解析不能证明相邻论断受到来源支持。

语料只有四份已核实英文摘录、关键词索引和空项目／公告关系，不能推算整体引用率、内容正确率或全库效果。混合场景两版均要求搜索并阅读官网；`web_reader` 直接读取不分配 index，网页编号来自 `web_search`。非空关联的模型使用和浏览器点击没有单独验收。

实现已合入 fullstack `develop@e625148c`、后端 `develop@3980beac`，验证说明提交为后端 `7cda6fd5`。开发服务经 `frontend-build.sh` 与 `run.sh` 更新；后端及全部服务就绪，前端 `7000/login`、后端 `7006/docs`、`7006/openapi.json` 均返回 200。未推送。

完整脚本、输入、Prompt、公开事件、报告、SQLite 备份与门禁日志保存在开发机主后端 `.test-impact/unified-knowledge-citations-20261020/`。模型验证进程和独立容器已退出，证据不纳入 Git。前后端任务工作树与旧版对照工作树已回收，分支和提交保留；测试生成的只读目录残留已移入开发机回收站，可恢复。

### 表格引用与指标表述诊断

2026-10-20，继续检查上述报告样本，判断表格引用是否被处理链路删除，以及 Prompt 是否需要优化。本轮只读检查产品代码和已有证据，未修改产品 Prompt，也未增加模型调用。

**现有证据支持生成内容的引用覆盖不足。** 报告 Markdown 第 9–15 行的表格没有 citation；全部 3 个标签位于表格后第 19、20、25 行。公开历史记录只有一次 `write` 和一次成功的 `verify_citations`，没有 `edit`；校验补全 3 处。`write` 原样写入正文，文件校验使用 `invalid_policy="error"`，遇到已识别的无效引用时返回原文和错误，成功后才写回，没有表格专属删除逻辑。前端 `WorkspaceMarkdown` 的引用转换只处理展示字符串，不保存文件；实际组件最小探针确认表格单元格中的合法知识库和网页 citation 均生成链接。

消息展示确实会清理无效 citation：后端公开事件补全采用 `drop`，前端也会清理缺失 URL、非法编号或地址的标签。这些条件与是否位于表格无关，不能解释本次正式文件成功校验后表格内完全没有标签。原始 `write` 正文未包含在公开工具历史中；本次评估关闭 Langfuse，原始 checkpoint 随临时目录清理。因此，文件处理逻辑和保存结果支持上述判断，但没有当次原始写入参数可供逐字对照。

**指标含义在两个阶段发生变化。** 研究者交回材料已将 HyDDENN 的 `better than` 写为 `≥10/≥10/≥100`，并为 `combined latency and projected power` 添加“合计”含义，主助手随后沿用。研究者对 OPTIMA 仍保留 `TOPS/W` 的精度限定，但省略 `in the MAM`；主助手在表格中进一步省略 `TOPS/W`，把 8-bit 条件放进统一的“指标条件”单元格，使条件看起来适用于全部三项指标。原文的 HD 向量维度本来就是 `≥500`，无需改动。

研究者交回文件只有文字来源编号、摘录和行号，没有 citation。`orchestrator.py` 从 Agent 状态中的最后一条 AI 消息读取正文，`subagent_result.py` 直接写入交回文件，不经过公开展示的 citation 清理。本次实际只调用研究者，主助手也已阅读两份原文；不能将问题归因于写作者角色或主助手没有看到原文。

**Prompt 存在可具体化的要求，尚无证据证明存在引用禁令冲突。** 当次主助手预装配快照包含共享规则的“就近引用、保留必要条件”和主助手的“条件靠近结论、摘要保留判断边界”。研究者规则按运行版本的继承关系核对，要求保留程度、范围、真实 index、摘录和定位。比较分析 Skill 已明确保留数值限定词和联合指标含义，但公开读取记录无法证明本次实际读到对应 reference，研究者没有读取 Skill 的工具调用。保存的 Prompt 属于 `production_bundle_preflight`，不等于完整原始模型请求，也不含子助手完整 Prompt 快照。

后续模型对照应分别核对表格事实引用覆盖和原文语义，不能只统计 citation 数量或以 `verify_citations` 成功代替内容判断。指标改写规则继续集中于现有比较分析 Skill，并核对执行角色是否实际读取相关内容。引用指令的重写方向由本人随后明确，见下节；产品 Prompt 尚未修改。

### 引用指令的表达与格式

2026-10-20，汤少坤指出已实现的共享引用指令表达过于机械，要求使用自然语言，并明确希望先交代动机：让用户知道信息有出处；再说明 Agent 应怎样引用、系统会怎样展示。本人要求参考 DATGS，并询问 `citation`、`cite` 及更适合 Agent 的格式。此要求不能仅以缩短原有条款或继续枚举输出场景代替。

在 DATGS 历史提交 `49702cc8`（2026-08-31）的 `prompts/write/zh/sub_agent/research_specialist.md:53` 找到对应原文：“为了让用户清楚了解信息来源，并让系统正确解析和渲染引用，实际调用检索工具并获得可引用来源后，必须使用搜索结果提供的 `<citation ... />` 格式。事实性陈述应在同句或紧随其后放置对应标签”。当前后端 `38ebda93` 的对应规则已使用 `index`、`desc` 简写，这段动机说明已不在当前对应位置。

格式核查结论：DATGS 与 DARPA 的后端补全、前端解析和文档导出均使用自闭合的 `<citation index="17" desc="引用内容的简要说明" />`。两者后端都要求 `index` 为正整数且存在 `desc`。DARPA 明确把 `<cite>` 识别为错误标签：聊天展示清理它，正式文件校验返回 `malformed_citation`。`cite` 当前不能作为别名使用。`desc` 在 DATGS 通用聊天中用于引用浮层，在 DARPA 的文档脚注生成中也有实际用途，省略它需要另行调整代码和产品行为。

显示形式以实际实现为准：DATGS 前端 `1b082a95` 的通用聊天及 Markdown 预览通过来源标题链接和浮层展示 citation；DARPA 前端 `e625148c` 的聊天及 Markdown 预览将其转换为可点击的 `[编号]`，未加上标样式。DARPA 的 DOCX/PDF 导出另将引用转换为脚注。现有引用指令应写“可点击的来源引用”；若产品要求统一上标，需要同步修改展示，不能只在 Prompt 中宣称已有此行为。

建议保留 `citation`，通过动机、一个完整句子中的引用示例和简短字段说明表达规则。尚无同条件模型实验支持 `cite` 比 `citation` 更容易遵守。WHATWG 的 `<cite>` 表示作品标题；Anthropic 官方 Prompt 指南建议说明动机、使用清晰一致的标签名并提供相关示例，这些建议不构成特定标签名在 DARPA 所用模型上更优的证据。Markdown 脚注等形式可以作为协议候选，但当前链路并不将其作为来源账本引用解析。本轮仅核查和讨论，未修改产品代码或 Prompt。

### 按编号查询来源的简化方向

2026-10-20，汤少坤认为系统自动补全引用过于繁琐，询问能否让前端根据 `index=17` 查询来源及对应内容。只读核对后端 `3d6c60ec`、前端 `e625148c` 后，判断此方向可行：正文保留短引用，来源元数据继续保存在现有 sandbox SQLite，在展示与导出时查询，无需反复将标题、URL、文档 ID 写回正文。

后端 `harness/search_ledger.py:get_ledger_records` 已支持按多个 index 回查完整来源，模型工具 `get_search_results` 也复用同一账本。目前缺少前端可调用的会话级引用查询接口。现有工具详情接口中的 `source_index` 是单张工具卡片里的位置编号，与 citation index 含义不同，不能直接互换。

来源读取复用会话访问校验，由后端解析主会话，查询编号对应的标题、链接、摘要及文档身份。前端如何取得来源映射的当前建议见下节。2026-10-20，汤少坤进一步明确：格式保留 `<citation index="17" desc="引用内容的简要说明" />`，校验工具和系统其他环节均不再补齐标签字段。`desc` 属于正文中这一次引用的说明，同一编号在不同位置可以使用不同说明。实现需要调整消息处理、文件校验及前端对已补全 URL 的依赖；DOCX/PDF 导出在服务端查询来源后生成脚注，源 Markdown 保持短标签。校验工具仍可检查格式与编号存在性并报告错误，不改写文件。

index 在 sandbox 内有效，主子智能体共享该范围，不是跨会话的全局编号。现有知识库编号按 `document_id` 去重，账本保存来源元数据和摘要，不保存每次引用的精确证据片段；仅凭 index 能找到文档，不能确定这句话引用了其中哪一段。需要段落定位时仍须携带已有 chunk 或行号信息。此为可行性判断及候选方向，本轮未修改产品代码或 Prompt。

### 按编号查询的性能与前端缓存

2026-10-20，继续评估上述候选方向的查询成本、前端存储和更新方式。核查版本为前端 `e625148c`、后端 `3d6c60ec`。本轮只读检查代码并测量已有评估样本，未修改产品实现或 Prompt。

调用正式 `get_ledger_records` 读取混合样本 workspace 的全部 10 条来源，包含 4 条知识库和 6 条网页记录。在同一 Python 进程和事件循环内顺序调用 201 次，首次调用为 6.78 ms，其余 200 次中位数为 1.46 ms、P95 为 1.85 ms。计时包含异步线程调度、建立及关闭 SQLite 连接、按编号查询和构造返回对象；不包含 HTTP、会话授权、JSON 序列化、浏览器处理或并发写入。来源查询 API 尚未实现，不能据此宣称端到端延迟或并发容量。

当前批量读取在一个连接内逐个编号查询，每个有效编号通常执行两条按主键检索的 SQL，没有读取时迁移或全表扫描。流式引用补全目前在每个完整 citation 出现时查询一次，消息结束后再对全文编号去重查询；文件校验另行查询。候选方案的成本应按不同来源数与实际批次数评估，并计入新增 HTTP 往返，不能将现有方案视为零查询成本。

样本全部记录的 UTF-8 JSON 为 256,849 字节，其中两个网页 `summary` 分别长达 29,979 和 218,421 字符。只保留 `index`、`source_type`、`document_id`（存在时）、`url`、`title`、`updated_at` 后为 2,157 字节；再附每条最多 300 字符的摘要预览为 3,854 字节。接口应明确返回展示字段，浮层如需摘要则返回有长度限制的预览，详细内容按用户打开来源的动作读取。浏览器对象内存不能直接等同 JSON 字节数。

2026-10-20，汤少坤进一步询问是否需要版本号来触发重取，以及一次性返回是否比前端按需请求更简单。本轮核查后端 `48bf2aa3`、前端 `d26a9e44` 后，将候选方案调整为：**进入会话时一次返回该主会话的轻量来源索引，运行中通过已有 SSE 连接发送新增或更新的来源。** 初始化读取整个来源索引，可以覆盖模型直接复用较早编号、没有再次调用来源工具的情况；仅附当前历史页涉及的来源，再推送新登记记录，不能覆盖这种用法。

初始化来源索引包含编号、类型、标题、链接、文档 ID 和下述 `version`；浮层确实需要摘要时才附有长度上限的预览。完整摘要和文档正文不随索引传输。来源登记提交后，将本批新增或更新记录的展示字段纳入公开会话事件；可使用登记写入返回的记录，无需再按每个编号查询数据库。当前公开工具输出经过摘要投影，不能由前端自行还原完整来源信息；这条来源事件传递链仍需实现，不能将现有工具卡片当成已提供映射。

前端在当前主会话页面保存一份 React 内存状态，逻辑键为 `(rootThreadId, index)`，聊天、子智能体和会话内文件预览共用。渲染时解析 `<citation>`，用 `index` 查来源，用标签里的 `desc` 展示这一次引用的说明。前端不再维护缺失编号收集、延时合批和独立补查队列。翻历史页与会话内文件预览复用已加载索引；脱离会话页面单独打开文件时，后端可在现有文件响应中一次附带该段预览涉及的来源，分段预览按返回内容处理。切换会话清理旧映射，沿用已有取消请求及会话代次检查，防止跨会话响应混入。

**建议每条来源增加一个 `version integer NOT NULL DEFAULT 1`。** 同一来源的标题、摘要等会更新，版本在有效变更的数据库写入中原子递增；来源身份和编号保持稳定。前端对同一 `(rootThreadId, index)` 只接受更高版本，尚未保存的编号直接加入，相同版本无需替换。它用于避免较早的文件或初始化响应覆盖较新的 SSE 数据，不保存历史版本，也不作为轮询或全量重拉的触发器。不增加全会话版本字段或版本表；正文标签仍只有 `index + desc`。现有公开事件的 `revision` 是回合修订号，文件 `etag` 代表文件内容，应用进程生成的 `update_time` 也没有保证同一来源更新单调递增，均不能直接充当来源版本。

重连时建议在订阅初始化阶段再附一次当前轻量来源索引，并按逐条版本合并。消息事件仍按已有 cursor 续播；cursor 过期时重建消息快照。当前实现仅在没有 cursor 时发完整会话快照，因此“每次连接附来源索引”需要明确接入，不能假定已有重连都会刷新来源。来源变更应进入现有可重放的公开事件链，不能只通知当前连接；正常运行不再每轮结束重新查一遍已缓存来源。

按 PostgreSQL 候选设计，初始化或重连各增加一次按主会话批量查询；之后的来源推送复用登记写入结果，渲染引用和翻历史页不逐条查询来源。独立文件预览一次批量查询所需编号。若会话来源表只有 6 条，即使正文出现 30 处引用，初始化也只查一次、返回 6 条。此方案会将尚未被正文引用的来源元数据一并送到前端，代价随会话已登记来源数增长；上面的十条样本只能说明精简字段的收益，不能证明长会话或 PostgreSQL 的端到端性能。实现后应测量真实长会话的索引大小与初始化延迟，再判断是否需要分页。

这套方案将前端职责收敛到映射合并与标签渲染，需要共同调整来源登记、公开事件、初始化响应、文件预览及导出。当前仍是设计讨论，未修改产品代码或执行迁移。此前测量说明 SQLite 批量读取成本较低；在采用 PostgreSQL 前，历史读取仍依赖 host workspace 中的来源账本保留，无需为查询启动 sandbox 容器。

### 服务端来源存储的选择

2026-10-20，汤少坤在确认保留 `index + desc` 和取消字段补全后，提出正在考虑将来源存入数据库。此处按使用现有 PostgreSQL 主库理解。用户尚在考虑存储选择；本轮只有代码核查和建议，没有执行迁移或修改产品实现。

当前会话、公开消息和交付物元数据已由 Sessions 保存到 PostgreSQL。`harness/persistence.py:RuntimePersistence` 及 `sessions/runtime_persistence.py:AgentSessionPersistence` 提供了运行时访问持久化的已有边界，由 `bootstrap.py` 注入。网页登记位于 `tools/search_impl.py`，知识库登记位于 `tools/knowledge_context.py`，目前都从后端进程读写 host workspace 的 SQLite 文件；不需要让 sandbox 内部脚本直接取得主库连接权限。

建议将来源记录作为会话数据保存在现有 PostgreSQL，按 `(root_thread_id, index)` 唯一定位，主子智能体共用主会话编号。一张会话来源表保存类型、文档 ID、来源链接、标题、摘要及记录时间，按同一会话内的文档 ID 或规范化网页 URL 去重。`KnowledgeDocumentModel` 已保存 `document_id` 对应的 `knowledge_base_id`，来源表无需重复增加独立的 `kb_id`。`desc` 继续保存在正文的引用标签内，不作为来源记录的单值字段。

工具通过已有运行时持久化边界批量登记来源，提交成功后再向模型返回编号；编号分配与来源去重需要在事务内处理主子智能体的并发。前端查询、模型的 `get_search_results`、格式校验与文档导出读取同一来源表。前端沿用上一节的会话内存缓存，不需要感知后端保存方式。

采用 PostgreSQL 的依据是来源与会话的持久化、访问授权和备份管理可以统一，历史展示与导出也不再需要定位 sandbox 文件。当前 SQLite 的小样本查询成本已经较低，不能将迁移解释为已证实的性能优化；PostgreSQL 将增加网络往返和主库负载，需要按批次读写，并在实现后验证实际延迟。迁移历史来源时须保留原会话编号，防止已有消息和文件的引用失效；目标是维护一份正式来源数据，不长期并行维护两份可写记录。

#### 会话来源表建议

2026-10-20，汤少坤继续询问 PostgreSQL 需要新增的具体表，并倾向于直接精简附加字段，不使用通用 `metadata` 容纳。建议新增 `agent_sessions_citation_source`，每行表示一个主会话登记的一份来源，服务于来源定位、查询和展示。以下为待实现结构，尚未执行 DDL。

| 字段 | PostgreSQL 类型 | 含义 |
| --- | --- | --- |
| `root_thread_id` | `varchar(36)` | 主会话 ID，关联现有 `agent_sessions_thread.id` |
| `citation_index` | `integer` | 会话内的正整数编号，对应标签中的 `index` |
| `source_type` | `varchar(8)` | `web` 或 `kb` |
| `document_id` | `uuid`，可空 | 知识库文档 ID；网页来源为空 |
| `url` | `text` | 来源链接；网页保存规范化 URL，知识库保存文档入口 |
| `title` | `text` | 来源标题 |
| `summary` | `text` | 已登记的来源摘要；前端响应只取需要的字段和有限长度预览 |
| `version` | `integer`，非空，默认 `1` | 同一来源有效变更时原子递增，前端据此合并初始化、预览与流式数据 |
| `create_time`、`update_time` | `timestamp` | 沿用项目时间字段及 `NaiveDateTime` 处理方式 |

来源查询返回上述核心信息，正文保留每次引用的 `desc`。实施时，文档导出需按来源标题、链接和对应引用说明生成脚注。当前 `citation_footnotes.py` 会消费已有作者、机构及日期属性，`search_ledger.py` 也会向模型返回部分附加字段，因此精简会减少新来源查询和导出中的这些信息；前端编号链接展示不依赖它们。本轮仅更新设计，尚未修改查询或导出代码。

复合主键使用 `(root_thread_id, citation_index)`；ORM 可直接继承已有 `Base`，无需额外 UUID 主键。主会话外键在会话物理删除时级联清理来源；会话软删除沿用现有访问校验。`document_id` 保存原文档身份，不设外键，以保留文档删除后的历史来源记录。`desc` 位于正文，`kb_id` 可从文档关系查询。

同一主会话内，知识来源对 `document_id` 建立条件唯一索引（`source_type = 'kb'`），网页来源对规范化 `url` 建立条件唯一索引（`source_type = 'web'`）。检查约束要求 `citation_index > 0`、合法 `source_type`，以及知识来源有 `document_id`、网页来源没有 `document_id`。登记和查询均由后端将当前助手解析到主会话后执行。

编号分配复用 `agent_session_thread_repository.get_thread(..., for_update=True)`：在一个短事务中锁定主会话记录，批量查找已有来源并复用编号，对新来源从当前最大编号加一分配，提交成功后返回。批次只读取一次最大编号，整个来源保留期内不单独物理删除来源记录或复用已登记编号；迁移保留原编号后可继续分配。锁只覆盖数据库登记，不覆盖搜索、原文读取或模型生成。此方案不需要新增计数器表或修改会话表字段；复合主键索引同时用于按会话及编号查询和寻找最大编号。
