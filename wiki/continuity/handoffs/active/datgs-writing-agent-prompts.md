---
type: Continuity Handoff
title: DATGS 开发写作助手智能体 Prompt 方案
description: 恢复写作助手智能体架构、意图识别合同、宏观调研与总规划方法论进展
tags: [continuity, work, datgs, writing-agent, prompt]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-22T11:26:21+08:00
sources:
  - id: writing-agent-planning-meeting
    resource: ../../../../feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-analysis.md
    author: process:jarvis
    last_modified: 2026-08-18
  - id: write-v6-stage-control-meeting
    resource: ../../../../feishu/logs/evidence/daily/2026/08/2026-08-21/supplements/write-v6-stage-control-meeting.md
    author: process:meeting-note
    last_modified: 2026-08-21
  - id: datgs-write-v5-baseline
    resource: ssh://fayu-dev-tsk/~/projects/datgs-backend?ref=origin/ly/write_v3-20260805
    author: project:datgs-backend
    last_modified: 2026-08-20
  - id: writing-agent-prompt-design-conversation
    resource: conversation://lifekernel/2026-08-20-writing-agent-prompts
    author: human:tang-shaokun
    last_modified: 2026-08-21
  - id: macro-research-stage-design
    resource: https://lawftech.feishu.cn/docx/Vp0QdW95oofHFKx5urKcF6Nsnad
    author: process:jarvis
    last_modified: 2026-08-22
x-lifekernel-continuity:
  thread_key: datgs-writing-agent-prompts
  state: active
  protected: false
  last_engaged_at: 2026-08-22T10:41:18+08:00
  value:
    continuity: high
    durable: medium
    rationale: 该工作近期将继续进入 Prompt 设计和真实任务验证；V5 baseline 与模块职责边界会持续影响实现，但尚未形成稳定的长期产品知识。
  card:
    current: "写作意图和宏观调研阶段已形成确认版。汤少坤进一步明确目标写作方式是一次性生成全文，不是分章写作；当前远端 V6 实现仍按 article_section 逐章运行，与目标存在明确偏差。方法论上推荐“意图 → 宏观调研 → 研究与论证设计 v0 → 深度调研 → 证据分析与评估 → 论证定型 v1 → 一次性全文写作”；论证定型应作为证据后的自动规划修订步骤，暂不建议增加用户可见阶段或新智能体。"
    decision: "宏观调研首版工作稿定位为采用快速范围调研方法的前期范围界定阶段，唯一业务产物为 `macro_research.md`，包含主题认识、候选方向、资料与证据地形、争议与未知、可规划性判断五部分；不输出最终论点、完整计划或深度证据包，不使用复杂 JSON、稳定编号、逐字摘录和严格来源对象。该合同尚需真实任务验证后定版。"
    next: "汤少坤确认论证定型是否按“同一规划智能体的第二次自动调用”落地，以及它是修订同一份计划还是生成独立写作蓝图；随后设计 article prospectus、证据综合、论证定型和一次性全文写作的产物合同。"
---

# Handoff

## 前因

2026-08-18 的 AI 写作智能体规划会把架构收敛为“主智能体只编排，专项智能体承担重工作”，并将宏观分析与广度调研合并为宏观调研智能体，将计划智能体改为总规划智能体，将调研总结改为证据评估智能体，将质量核验改为审验智能体。会议没有闭环各智能体的输入、输出、工具、停止条件和失败交接。

DATGS 远端已有一套 Write V5 流程，可作为阶段机和产物合同的 baseline。V5 原流程包括意图确认、计划阶段、正式写作、审验、恢复与修订；原 plan 阶段仍由主智能体浅搜、拆方向、委派范围调研并汇总计划，与新架构的职责分离不一致。

## 用户意图

汤少坤准备开始执行“开发写作助手的所有智能体 Prompt 方案”任务。他希望先厘清完整执行流程，再逐个设计 Prompt；当前明确要求忽略现行代码实现，切换到 V5 作为 baseline，并首先说清宏观调研智能体接收什么、执行什么、产出什么。

## 关键演进

最初的问题是“先设计哪个智能体的 Prompt”。当前判断为先设计宏观调研，再设计总规划，最后完善主智能体：总规划依赖宏观调研产物，主智能体路由又依赖所有下游合同。

V5 不原样照搬。保留产品阶段、用户确认门和恢复/审验/修订语义；重构 plan 阶段，把问题空间探索交给宏观调研，把计划、一级大纲、研究包和验收条件交给总规划，主智能体只维护状态、路由和失败回退。

## 已确认决定

- 以 V5 为 baseline，不以当前代码为设计依据。
- 设计依据的优先级为：用户最新明确决定与最新讨论/设计文档定义目标，V5 提供阶段骨架和既有合同；两者冲突时以最新目标为准，当前代码不构成约束。
- 最新讨论和设计文档属于设计时约束，不作为每次宏观调研运行时的默认输入；运行时只传入已确认写作契约、任务材料和调研配置。
- Prompt 设计顺序为：宏观调研 → 总规划 → 主智能体。
- 主智能体只负责编排；不能重新承担搜索、方向拆分或计划撰写。
- 宏观调研只建立问题空间，不写正文、不生成完整计划或大纲、不输出最终论点、不替代深度调研和证据评估。
- 当前先用中文定义输入输出，并采用剃刀原则：不预设机器字段、状态枚举、双格式产物或细分实体；只有真实调用证明总规划无法消费时才增加。
- 写作意图阶段的唯一产物为 `representation.json`，固定只有 `task`、`purpose`、`audience`、`situation_genre` 和 `constraints` 五项。
- Agent 假设、高影响问题、G1、用户确认、版本及运行状态不进入 `representation.json`；高影响问题必须在产出前通过 `ask_user_questions` 批量解决，确认状态由主流程维护。
- 社科研究、政策分析和党政公文方法只用于理解任务；研究问题、论述类型、范围、立场状态、制度主体、行文关系和政策阶段等必要信息合并进五项语义，不建立扩展对象。

## 当前状态

2026-08-20，Fayu 开发机 `~/projects/datgs-backend` 已从个人仓库地图分支安全切换到 `develop`，当前为 `6558cee1`，与 `origin/develop` 一致且工作区干净。原本地 `develop` 的 `860fdcc0` 已由 `backup/develop-before-v6-20260820` 保留；其补丁也与个人分支上的 `43e7b99e` 完全一致。

V6 已实现意图确认、宏观调研、规划、G2 计划确认、深度材料调研、证据评估、分章写作、全文审验和 G3 批注修订。当前六个专项角色为宏观调研、规划、深度调研、证据评估、写作和审验；数据查询能力并入深度调研，没有新增数据分析或协作智能体。首版体裁仅有通用长文与内参专报。

继续核对真实运行链后确认：专项子智能体在独立 child thread 中执行，不继承主智能体消息历史，只接收主智能体显式任务和服务端冻结上下文。子智能体的搜索、读写和提交工具轨迹不会完整进入主智能体消息；`spawn_agent` 只向主线程返回完成回执、最多约 500 字结果预览、中间结果文件路径和工具调用数，完整子任务过程保存在子线程。当前所谓“验收”主要由子智能体 `RequiredSubmissionMiddleware`、提交工具 Schema/业务校验和 `stage_run` 终态检查完成，主智能体并未真正读取完整结构化产物后作语义批准；对有子智能体的阶段，主智能体的现实职责更接近委派与等待。

2026-08-21 已并行调研写作认知、修辞学、编辑/内容设计和人机协作写作资料。候选判断为：“写作意图明确”不是字段填满，而是形成一份一致、可执行、可检验且可版本化的修辞任务表征，使后续调研、规划、写作和审验能判断相关性、取舍与偏题。最低语义候选包括写作缘起、目标读者及其当前状态、预期读者变化、核心问题或信息、论点/立场状态、范围与非目标、证据契约、真实交付约束、成功条件，以及区分用户明确内容、Agent 推断和高影响未决项。标题、完整大纲、最终论点和来源清单不属于默认意图产物；这套合同仍待汤少坤审阅确认，不能晋升为正式长期知识。

2026-08-21，汤少坤决定先逐阶段设计产出，再由产出反推输入和 Prompt，并要求首阶段“写作意图”独立于现有 V6 重新研究。公开写作研究与专业写作指南支持把清晰意图理解为一份能约束后续选择的决策合同，而不只是主题、受众、体裁和“说明/说服”等标签：至少要明确写作缘起、主要读者及使用情境、期望产生的读者变化、核心问题与范围边界、论述任务、交付环境与硬约束，并显式保留会实质改变文章的未决问题；不应在证据型写作的意图阶段提前锁定未经研究支持的最终结论。精简调研结果、证据 URL、G1 判定、带中文示例和逐字段行内注释的 JSONC 开发阅读版，以及机器校验用 JSON Schema 已写入飞书文档：`https://lawftech.feishu.cn/docx/AJYcdoaTlokbHUxP98PclAXgnib`。

2026-08-21 进一步回到成熟写作理论后，方法论边界收敛为三层。第一层是所有写作任务直接适用的修辞情境、体裁即社会行动和写作任务表征，用于识别任务、目的/预期读者变化、受众、使用情境/体裁和真实约束。第二层是按任务加载的扩展：社科研究补充核心问题、描述/解释/评价/规范/建议等论述任务、分析范围与立场开放状态；政策与官方写作补充制度主体、面向对象、要完成的制度性行动、政策阶段、既定立场和公开/内部边界。第三层是研究设计、Toulmin 论证、IMRaD、结构、风格和证据计划等下游方法，不应成为通用意图表单。`国家层面`、`宏观层面`和`官方文章`分别描述尺度、议题/视角与发布身份，并不自动等于社会科学论文；是否采用社科方法取决于文本的知识任务和证据主张，是否采用公文/政策写作方法取决于它要完成的制度性行动。此时该方案仍待用户确认，随后按下一段所述正式收敛。

2026-08-21，汤少坤明确确认采用单一、最小的 `representation.json`，固定只保留 `task`、`purpose`、`audience`、`situation_genre` 和 `constraints`。此前包含 occasion、evidence contract、success criteria、authorship control、assumptions/readiness 和版本元数据的完整 JSONC/JSON Schema 正式废弃；相关语义要么由后续调研与规划推导，要么属于主流程状态。飞书文档 `https://lawftech.feishu.cn/docx/AJYcdoaTlokbHUxP98PclAXgnib` 已全文覆盖并重命名为“写作意图识别阶段”，保存本次决策演进、适用方法边界、澄清规则、最终 Prompt 和唯一 JSON 产物；覆盖后 revision 为 6，已回读标题、目录、Prompt 和 JSON 章节。

同日，汤少坤进一步要求该飞书设计文档完全不提历史方案，只专注当前设计。文档再次全文覆盖，删除“为什么重新设计”、旧 Schema、演进与取舍叙述，只保留阶段目标与边界、方法依据、五字段语义、执行与澄清规则、Prompt 和 `representation.json`；当前 revision 为 8，已回读检查，不含“最初方案、重新设计、旧方案、原方案、废弃、此前、先前、收敛、演进、取舍过程”等历史表述。

验证结果：`tests/unit/write_v6` 101 项通过，`tests/integration/write_v6` 6 项 PostgreSQL 流程测试通过。集成测试由测试代码直接提交结构化产物，没有执行真实模型、真实联网调研或前端交互；当前汤少坤目录也没有运行本仓库的 Uvicorn 服务，因此不能据此认定已部署完成。

与最新设计目标相比，当前有三项关键偏差：宏观调研合同要求稳定编号、逐字摘录和严格来源对象，比最小语义合同更重；规划必须在深调前用宏观调研的逐字摘录支持中心判断，存在过早锁定结论的问题；证据评估的 `ready_for_writing=false` 当前不会阻断文章流水线，也没有按证据缺口自动触发补充调研。

宏观调研先收缩为最小合同：接收写作任务、已有材料和必要边界；执行材料盘点、广度探索、方向整理与覆盖判断；产出一份宏观调研报告，主体只有主题认识、候选方向、资料/争议/缺口和是否足以进入总规划。方向停止条件是新增探索已不再产生重要新方向，而不是固定搜索次数。

2026-08-20 继续核对 V6 阶段控制后确认：`task.stage` 只有意图、规划、写作三个大阶段，真正决定 Prompt、工具和子智能体的是 `stage_run.run_kind`。因此用户提出的“专用 API 调整阶段”方向可行，但不应直接更改单一字段；应作为事务性业务命令，同时处理运行隔离、版本指针、冻结输入、事件和新运行创建。相关临时小会记录位于 `feishu/logs/evidence/daily/2026/08/2026-08-21/supplements/write-v6-stage-control-meeting.md`。

2026-08-21，汤少坤澄清原 `.lifekernel/meetings/2026-08-18-ai-writing-agent-planning/` 与 `.lifekernel/meetings/2026-08-21-write-v6-stage-control/` 对应的都是真实发生的临时小会。会议是否正式不影响证据分类。现已把 08-18 的统一原始逐字稿、校订原文和独立解读迁入 `feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/`，并修正会议补充材料的内部链接；08-21 记录迁入 `feishu/logs/evidence/daily/2026/08/2026-08-21/supplements/write-v6-stage-control-meeting.md`。原 `.lifekernel/meetings` 已清空并移除。

2026-08-22 已完成宏观调研方法论的公开资料调研。没有发现与本产品阶段完全同构、可直接照搬的单一成熟方法；当前最有解释力的组合是：以范围综述和系统性证据地图定义“绘制问题空间、证据类型与空白”的主任务，以多声部综述覆盖学术、官方、行业与实践材料，以信息觅食和意义建构支持迭代扩词、聚类和重构分类，以情报分析标准约束事实、判断、来源质量、替代解释与不确定性。趋势或政策任务再加载环境与地平线扫描，争议性议题再加载争议或替代观点地图。工程化候选是“快速、多声部的范围与证据地图”，但其最终产物、停止规则和 Prompt 尚待汤少坤确认，不属于已批准设计。

同日进一步提出首版产物和 Prompt 候选。唯一业务产物建议为 `macro_research.md`，采用“主题认识、候选方向、资料与证据地形、争议与未知、可规划性判断”五部分固定结构，主要事实和判断使用就近链接或脚注，参考来源只作轻量汇总。该阶段不输出最终论点、完整大纲、分章任务、深度证据结论或固定数量的方向。Prompt 候选按材料盘点、宽搜扩词、问题空间聚类、交叉核对、覆盖判断和报告提交执行；以新增检索不再改变主要问题结构、各候选方向具有最低可追溯依据、重大争议和缺口已显式化作为停止标准。由于该设计尚未获得汤少坤确认，只保留为待审候选。

汤少坤随后要求把完整调研过程、阶段产物和 Prompt 精简为正式调研报告并写入飞书，同时为事实和结论携带出处链接。现已创建飞书文档“写作 V6 宏观调研阶段：方法论调研、产物合同与 Prompt”：`https://lawftech.feishu.cn/docx/Vp0QdW95oofHFKx5urKcF6Nsnad`，当前 revision 10。文档包括调研问题与检索路径、范围综述/范围界定/证据地图/快速证据评估等方法对照、方法论结论、`macro_research.md` 合同与模板、完整 Prompt、七项验收标准、三类验证任务及十项可点击参考资料；已全文回读并修正 Big Picture Review 与 2025 快速范围综述指南的题名和 DOI。

2026-08-22 继续调研总规划的社科方法论对应。结论是社科里没有与 V6 当前“中心判断 + 分论点 + 待证事项 + 章节 + 验收条件”完全同构的单一标准阶段。按工作时序，最接近 research prospectus/proposal development：在正式研究前明确问题、暂定回答/预期贡献、方法与研究计划，有时包含章节划分和时间计划。按实际产物，它又合并了 research design/protocol 的证据获取逻辑与 argument-outline 的论点、依据和展开顺序。关键时序冲突在于：研究计划和协议应在深入证据收集前形成，而完整 argument-outline 通常在分析证据后定型。因此当前合同强制以宏观调研逐字摘录支撑中心判断，会让范围界定材料过早承担深度证据角色并引入确证性搜索风险。候选改法是把深调前产物命名为“研究与论证设计”或 article prospectus：中心结论只是可修订的 working thesis/hypothesis，同时记录替代解释、反证条件、证据需求、调研协议和暂定结构；深调与证据评估后再形成用于写作的最终 argument-outline。因此推荐的完整主链是“意图识别 → 宏观调研 → 研究与论证设计 v0 → 深度调研 → 证据评估 → 论证定型 v1 → 写作”，而不是删除深调前规划，也不是在深调前锁定最终论点。该命名、双时点结构及合同尚未获用户确认。

汤少坤随后纠正目标写作流程：正式写作应一次性生成全文，不是分章调用。对远端源码的实时核对显示，当前 V6 写作 Prompt、`article_pipeline.py` 和调度器仍以 `article_section` 为单次 run，按服务端指定章节逐一提交，这是现实实现与目标流程的新确认偏差。方法论上，证据后的 argument-outline 仍有必要，但它不必新增为用户可见的产品阶段或新智能体；更符合现有专项分工的做法是在证据评估后第二次自动调用规划智能体，将 v0 的研究构想修订为供一次性写作消费的 v1 论证蓝图。只有 v1 实质改变用户确认的写作目的、角度、立场或范围时，才需要再次询问用户。该自动修订的产物形式尚未确认。

## 未决事项

- 用户是否认可完整主链、三个用户确认门和自动返修的回退路由。
- 第一批用于验证宏观调研 Prompt 的代表性任务与题材尚未确定。
- 总规划、主智能体及其他专项智能体的详细合同和 Prompt 尚未起草。
- 总规划是否改名为“研究与论证设计”，产物是否采用 article prospectus，以及是否把深调前暂定论点与证据评估后论证定型分为两个时点，尚待用户决定。
- 证据后论证定型是修订同一份计划，还是生成独立的一次性写作蓝图，尚待确定；目前不建议新增用户可见阶段或新智能体。
- 当前 V6 实现为 `article_section` 逐章写作，与用户明确的一次性全文写作目标冲突，后续产物合同与实现方案需以一次性写作为准。
- 是否直接把已发布的 V6 作为新 baseline，还是继续以 V5 加最新设计重新定义合同，尚待汤少坤决定。
- V6 的三项关键偏差是否先修复，以及是否安排真实模型、联网检索、前端和开发环境的端到端验收，尚未决定。
- 08-21 临时小会是否已对第一版回退方向、下游指针失效范围和证据不足分支形成明确决定，当前记录尚未闭环。
- 是否采用“快速、多声部的范围与证据地图”作为宏观调研母方法，以及最终报告的最小内容结构、可规划性标准和停止规则，尚待汤少坤确认。

## 下一步

1. 用通用长文、内参专报和高歧义官方文章请求验证写作意图 Prompt，检查提问门槛和五字段产物的可执行性。
2. 按最终交付需求逆推其余阶段产出，再由产出反推输入、工具和 Prompt；下一阶段从宏观调研开始。
3. 核对 2026-08-21 临时小会的实际结论，确认阶段切换、G1 意图确认、回退失效范围和 V6 单点特判的实现边界。
4. 决定 V6 是否取代 V5 成为当前 baseline，并安排真实模型、联网、前端和开发环境端到端验收。

## 深入资料

- `feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-analysis.md`
- `feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-transcript.md`
- `feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-source-unified-transcript.md`
- `feishu/logs/evidence/daily/2026/08/2026-08-21/supplements/write-v6-stage-control-meeting.md`
- Fayu 开发机 `~/projects/datgs-backend` 的 `origin/ly/write_v3-20260805`
- V5 关键目录：`server/agent_runtime/prompts/write_v5/`、`server/agent_runtime/subagents/definitions/write_v5/`、`server/write_v5/`
