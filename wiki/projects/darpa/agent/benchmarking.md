---
type: Note
title: "DARPA 对标镜鉴应用与查询契约"
description: "业务定位、本体语义、固定知识库和应用上下文的已确认边界"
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
  - id: citation-audit-frontend-20261020
    resource: git://darpa_fullstack/1c07a884/frontend/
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
