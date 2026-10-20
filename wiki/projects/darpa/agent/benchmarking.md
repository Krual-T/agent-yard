---
type: Note
title: "DARPA 对标镜鉴应用与查询契约"
description: "业务定位、本体语义、固定知识库、应用上下文与引用链路的已确认边界"
status: stable
generated:
  by: process:codex
sources:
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
  - id: citation-audit-frontend-20261020
    resource: git://darpa_fullstack/1c07a884/frontend/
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

截至 2026-10-15，`benchmarking/default`、固定知识库与查询工具已实现并合入开发机 `develop`，早期“尚未注册／尚未实现”的记录已经被替代。查询运行通过部分真实验证；回答的证据归属、成熟度判断、非空关系展开和全库效果仍未验收。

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
