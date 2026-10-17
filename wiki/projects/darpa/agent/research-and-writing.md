---
type: Note
title: "DARPA 调研与写作协作"
description: "通用 research、领域分析 Skill 的职责、最新合并状态与质量缺口"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-knowledge-tool-todos-20261018
    resource: conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb
    author: human:tang-shaokun
  - id: knowledge-tool-todos-20261018
    resource: command://ssh/fayu-dev-tsk/2026-10-18-knowledge-tools-todos
    author: system:jarvis
  - id: researcher-tool-boundary-inspection-20261017
    resource: command://ssh/fayu-dev-tsk/2026-10-17-benchmarking-researcher-tools
    author: system:jarvis
  - id: owner-builtin-researcher-20261015
    resource: conversation://lifekernel/2026-10-15-benchmarking-builtin-researcher
    author: human:tang-shaokun
  - id: builtin-researcher-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-benchmarking-builtin-researcher
    author: system:jarvis
  - id: owner-shared-skill-usage-20261015
    resource: conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d
    author: human:tang-shaokun
  - id: shared-skill-usage-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-shared-skill-usage
    author: system:jarvis
  - id: owner-research-routing-20261015
    resource: conversation://lifekernel/2026-10-15-research-routing
    author: human:tang-shaokun
  - id: research-routing-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-routing-validation
    author: system:jarvis
  - id: owner-orchestration-skill-reuse-20261015
    resource: conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d
    author: human:tang-shaokun
  - id: orchestration-skill-reuse-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-orchestration-skill-reuse
    author: system:jarvis
  - id: owner-research-skill-expression-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-expression
    author: human:tang-shaokun
  - id: research-skill-depth-merge-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge
    author: system:jarvis
  - id: owner-research-skill-implementation-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-implementation
    author: human:tang-shaokun
  - id: research-skill-depth-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation
    author: system:jarvis
  - id: owner-research-skill-depth-feedback-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-depth-feedback
    author: human:tang-shaokun
  - id: benchmarking-research-depth-20261015
    resource: ../../../../research/darpa/benchmarking-research-depth-20261015.md
    author: system:jarvis
  - id: benchmarking-instruction-responsibilities-20261014
    resource: ../../../../research/darpa/benchmarking-instruction-responsibilities-20261014.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 调研与写作协作

2026-10-15 的实现包含 `research 3.0.0`、直接复用本地正文的 `orchestrate-subagents 2.1.0`、三个主助手共用的 Skill 使用指引，以及直接用于 benchmarking 的内置资料调研专家，当次最终合入提交为 `ff727561`。资源检查和提交门禁通过，当次未推送或重启服务。模型仍有证据含义扩大、引用遗漏等内容质量问题，persona 主动读取 Skill 也不稳定，完整任务质量尚未验收通过。2026-10-17 的工具配置排查见下节。

## 资料调研角色的工具配置排查（2026-10-17）

在 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop@e10dd55d` 核对源码：`benchmarking/default` 仍直接引用 `builtin/researcher`；内置研究者的 `tool_allowlist` 包含应用工具 `search_knowledge`、`read_document`、`list_related`。`harness/tools/manager.py` 只有在 `context.assistant_id` 以 `benchmarking/` 开头且有知识范围时提供这三个工具。[源码核查](command://ssh/fayu-dev-tsk/2026-10-17-benchmarking-researcher-tools)

父级角色树装配时，子角色沿用 `benchmarking/default` 上下文。异步子任务通过 `AgentSessionAgentControl.spawn_agent` 保存 `subagent_id`，Orchestrator 再将其传入 `AssistantManager.resolve_bundle`；该入口把运行上下文的 `assistant_id` 设置为选中子角色的 ID，即 `builtin/researcher`。由此三个应用知识工具在独立执行时被过滤，`BenchmarkingContextBuilder` 也不再注入知识查询说明。在开发机既有虚拟环境直接调用真实 `ToolManager.resolve_allowlist`，使用应用默认知识范围及内置研究者白名单复现：`benchmarking/default` 上下文返回全部三个工具，`builtin/researcher` 上下文返回零个。本轮未执行模型、知识查询或完整异步任务，不将组件复现等同于已观察到某个线上任务失败。

现有 `test_benchmarking_roles_share_mounted_skills_without_changing_test_writer` 检查父级角色树的 Skill、挂载和超时，未提供知识范围，也未覆盖带 `subagent_id` 独立装配研究者后的知识工具集合。此前父级装配通过不能证明异步研究者能够查询资料。

Jarvis 建议使用 `BenchmarkingResearcherSubAgent(BuiltinResearcherSubAgent)`，沿用内置 Prompt 和通用 Skill，仅由应用子类追加上述三个工具，主助手引用 `benchmarking/researcher`，同时从内置研究者移出三个应用工具。仓库中的 `GeneralResearcherSubAgent` 已采用继承后追加应用工具的方式。实施时需同步角色注册、长任务超时与独立子任务工具装配回归，并核对已有可恢复任务的角色 ID。本轮仅排查，尚未修改或重启 DARPA；建议不记为已经批准或实施。

三个工具的实现已经位于 `applications/benchmarking/tools/`。源码中，搜索接受 `program_nids`、`notice_ids`，关联查询处理 `program`、`notice`、`document`，三个工具都要求单个知识库，并复用 `modules/knowledge` 的检索、正文读取和目录服务。因此 Jarvis 建议保留应用工具及其业务语义，继续复用已有底层服务；Harness 的内置角色不声明这三个工具，工具管理器也不维护 `benchmarking/` 专属前缀判断。工具集合由应用角色白名单声明，身份、授权范围与单库要求由既有配置和工具执行校验承担。此项为本轮架构建议，尚未实施。

同日继续核对通用知识库扩展：Harness 已有 `knowledge_search`、`knowledge_read_document`，由 `GeneralResearcherSubAgent` 继承基础工具后显式追加。前者支持选择授权知识库，但仍声明 `program_nids`、`notice_ids`，其接口包含项目与公告语义；后者显式接收知识库与文档 ID。Jarvis 建议将工具实现归属与角色授权分开维护：新增跨应用通用工具在 Harness 注册，再由需要它的角色加入白名单；只有确属所有研究者共同能力的工具才加入内置研究者。benchmarking 可以按需组合通用与应用工具，同一操作优先提供一套清晰接口。通用搜索的项目与公告参数应在核对消费者后收回应用接口，底层检索服务继续复用。以上均为扩展建议，尚未实施。

## 待办与实施优先级（2026-10-18）

汤少坤要求把上述工作记入现有 `TODOS.md`，并说明通用知识库工具当前无人使用、暂不急于整理；同时提出通过 `search_knowledge` 与 `search_darpa_knowledge` 区分通用和 DARPA 工具，类似工具沿用相同命名思路。[本人要求](conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb)

同日本人明确待办按模块维护：新增事项写入所属模块的 `TODOS.md`；过时事项或说明保留删除线，并在附近标注“已过时”及原因。已完成事项保持勾选，待验收、延后和低优先级事项继续保留未勾选状态。[本人要求](conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb)

开发机后端 `app/modules/agent/TODOS.md` 维护 benchmarking 研究者修复、通用知识工具整理和工具更名建议，并保留开发分支同期新增的能力定义与注册待办。`app/modules/knowledge/TODOS.md` 维护知识库接入、内容与检索验收、增量维护及 metadata 改造，旧 Celery 消费说明已用删除线标记过时并注明现用 Taskiq。两份文件互相引用，模块归属和状态标记规则保存在后端 `app/AGENTS.md`；有具体事项时创建模块待办，同一事项只维护一份。

首次导入状态更新提交为 `2d1a1125`；按模块整理的提交 `d4a801fa` 与合并提交 `4bb3aa9c` 已通过文档门禁与链接检查，最终快进合入 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。本轮只整理说明文档，工具与角色调整仍为待实施，通用工具整理继续暂缓。后续具体计划以对应模块待办为准。[记录与合入](command://ssh/fayu-dev-tsk/2026-10-18-knowledge-tools-todos)

## 本人确认的组织与产物

2026-10-15，汤少坤要求参考 DATGS 的 `server/agent_runtime/prompts/write/zh/sub_agent/pishu_report/research_specialist.md` 适配 Harness 内置“资料调研专家”，并明确删除 `benchmarking/researcher`，由对标应用直接使用 `builtin/researcher`。适配按现有委派内容、资料来源、任务目录和引用格式进行。[本人要求](conversation://lifekernel/2026-10-15-benchmarking-builtin-researcher)

2026-10-15，汤少坤确认按两类交付组织通用调研方法，并授权实施、合入开发机。先明确用户实际意图，再整理为具体调研问题；简单事实查证查找并核实材料后直接回答，系统调研形成经过交叉检验的调研报告。[本人确认](conversation://lifekernel/2026-10-15-research-routing)

- `SKILL.md` 维护交付路由与通用规则：理解实际意图、每次判断问题是否与时效性有关、依据材料形成分析与判断。
- `references/fact-check.md` 说明事实查证方法；`references/systematic-research.md` 说明系统调研方法。方法文件不写主子智能体编排。
- 系统调研先进行初步检索，理解基本情况后决定如何深入；能够沿一个问题继续时，保持单条主线。需要多个方向时，一般不超过 5 个，各方向互不干扰、能够独立进行，无需等待其他方向的中间结果。紧密依赖的问题放在同一方向，或先查明共同前提。
- 每个方向的 `调研中间材料.md` 大纲由调研角色 Prompt 维护，`调研报告.md` 大纲由综合角色 Prompt 维护。综合角色名称为“综合分析专家”，稳定 ID 沿用 `builtin/synthesizer`。

方法与标题使用“调研”，例如“调研问题与范围”。已有任务目录时沿用实际路径，未指定时使用 `报告/<主题>/`；方向成果保存为 `调研资料/<方向>/调研中间材料.md`，详细数据、案例和摘录放在同一方向目录并由中间材料引用；综合成果为任务目录下的 `调研报告.md`。[产物要求](conversation://lifekernel/2026-10-15-research-skill-implementation)

本人要求表述自然，先说明目的与行动。调研材料曾因防御性表述影响后续成稿，应避免反复使用“无法判断”“不能据此”，对确定性的要求应与实际用途相称，直接表达有依据的发现与判断。资料缺口具体说明，不扩大为对实际发展状态的断言；参考来源包括 DATGS 的 `evidence-research` 和皮书写作流程中的深度调研及角色 Prompt。[表达反馈](conversation://lifekernel/2026-10-15-research-skill-depth-feedback)

主智能体负责编排，按需委派可独立进行的工作；编排方式由 `orchestrate-subagents` 维护，具体查询、来源和调查手段交给执行者判断。写作角色保持通用，通过加载不同 Skill 撰写不同类型文章。

2026-10-15，汤少坤提出 DARPA 已支持异步子智能体，本地 `orchestrate-subagents` 可以直接复制复用，不再单独改写编排方法。开发机分支 `dev/reuse-orchestration-skill` 的实现提交 `c450fbed` 已将描述与正文逐字复制为 `2.1.0`，入口仅保留 DARPA 所需的中文 `name`；目录、稳定 ID 与中文运行路径沿用现有定义。正式加载和只读副本检查通过，提交门禁为 44 项治理与 39 项相关回归通过。工作树为 `/home/tsk/projects/worktrees/darpa/reuse-orchestration-skill/darpa_fullstack/darpa_backend`，已随共享指引合入开发机 `develop` 的 `46164a66`；多智能体完整协作效果尚未评测。[本人说明](conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d) [实施验证](command://ssh/fayu-dev-tsk/2026-10-15-orchestration-skill-reuse)

## 合并与质量状态

内置资料调研专家的实现提交为 `0f22d9fa`，验证记录提交为 `ff727561`，均已快进合入 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。工作树为 `/home/tsk/projects/worktrees/darpa/benchmarking-research-specialist/darpa_fullstack/darpa_backend`，分支为 `dev/benchmarking-research-specialist`。对标应用直接委派 `builtin/researcher`，三个知识工具按当前应用及授权范围提供，内置角色使用长任务超时；调研者使用通用调研与文档精读 Skill，领域 Skill 由主助手和写作者使用。Prompt 适配原始来源、时间与比较条件、方向分析和数据资料，结构化数据按需保存为方向目录下的 `数据/*.csv` 与 `数据索引.md`。[实施核对](command://ssh/fayu-dev-tsk/2026-10-15-benchmarking-builtin-researcher)

本次提交门禁通过 44 项治理检查和 467 项相关回归，5 项 external 排除；wheel 中的角色、Prompt、工具配置及应用入口与源码一致，删除的应用研究者包未进入安装包。真实模型完成事实查证与一个方向材料样本，能区分目标指标与实测结果，但简短答复没有来源，方向材料仍把减少数据搬运扩大为消除开销，并添加未给出的持续负载与尺寸约束。样本直接提供资料与方法，未执行自主检索、文件操作、数据导出或多智能体协作；不能作为内容质量通过的证据。日志与样本位于该工作树 `.test-impact/commit.log`、`.test-impact/build.log`、`.test-impact/specialist-eval/`。本次未推送或重启服务，旧角色历史任务恢复检查仍属于发布前验证。[验证结果](command://ssh/fayu-dev-tsk/2026-10-15-benchmarking-builtin-researcher)

`research 3.0.0` 在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/research-skill-depth/darpa_fullstack/darpa_backend` 的 `dev/research-skill-depth` 分支实施。合并开发机 `develop` 的 `575e046a` 后，形成提交 `aa313d32`；主仓库 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 当时快进到该提交，合并后主仓库与任务工作树均干净。这次替换 reference 路径并迁移大纲职责，稳定 Skill ID、角色 ID 和用户产物路径保持原有定义。[实施与合并](command://ssh/fayu-dev-tsk/2026-10-15-research-routing-validation)

正式资源检查通过：全部 Prompt 可加载，SkillManager 解析版本与来源正确；入口、两份新 reference 的只读运行副本与源文件一致，wheel 包含相同资源及两个角色 Prompt，运行副本和 wheel 均不含两个旧 reference。提交门禁通过 44 项治理检查与 405 项相关回归，5 项 external 排除，5 项警告。日志位于任务工作树 `.test-impact/research-routing-resources.log`、`.test-impact/research-routing-build.log` 和 `.test-impact/research-routing-commit.log`。

真实模型使用正式角色配置和给定的 FRANC、OPTIMA FAQ、IP2 原文摘录，完成事实查证、调研安排、两个方向材料及综合报告共五次调用。事实查证能够直接回答，两个方向材料和报告使用了迁入 Prompt 的大纲；调研安排仍将有先后依赖的方向称为独立方向，方向材料从历史项目目标推断当前成熟度，报告继续继承该判断并反复强调资料限制。输入与正文在 `.test-impact/research-prompt-eval-routing/`，日志为 `.test-impact/research-routing-eval.log`。这次采样直接提供 Skill、reference 和资料，不包含自主检索、文件工具、多智能体端到端运行或后续写作；不能据此认定内容质量已通过。

实现与详细验证记录以开发机后端 `docs/experience/benchmarking-application.md` 为准。

## 实施沿革

同日较早完成 `research 2.0.0`，提交 `65bd5d12`、`4bc2ad17`，合入开发机 `develop` 的提交为 `52d0e50e`。当时按方向调研和报告综合组织 reference，并将两份产物大纲放在 reference 中；运行副本、Prompt 加载、wheel 和相关回归通过，模型仍将资料未覆盖的成果推成技术发展状态。随后 `2.0.1`（`42778dfb`）按用户意图改写表达。本轮 `3.0.0` 按交付方式组织 reference，将大纲移入对应角色 Prompt，当前组织以上文为准。[早期实施验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation) [早期合并验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge)

端到端工具检索和多智能体协作尚未验证。早期调用曾在首轮无内容超时，这些记录不构成方法有效性的证据。

## 领域方法与主角色

2026-10-15，汤少坤要求 `benchmarking`、`test` 和 `persona` 的主助手积极使用 Skill，把选择、读取和使用方法放入共享提示词，并参考此前调研的 Codex prompt；通用指引不得绑定具体 Skill 名称。参考原文为[Codex 的 Using skills](../../../../research/system-prompts/darpa-harness-comparison/main.codex.md#using-skills)。方法依据当前可用清单的描述及任务收益选择，支持用户明确指定、按需组合与读取引用资源、沿用有效上下文；名称与可用范围由运行配置提供。[本人要求](conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d)

共享方法保存在 `harness/prompts/shared/zh/using_skills.md`，通过现有 Skill 清单装配入口提供给拥有 Skill 的角色，并参与启动校验。`persona/default` 增加通用调研和编排能力，角色正文维护人物判断、证据与表达责任。最终版本的真实模型首次决策抽样中，benchmarking 与 test 的调研请求都发起 Skill 读取；persona 同一请求三次中只有一次读取，另外两次直接查阅人物资料或委派，尚不能认为它稳定遵循指引。简单改写直接交付。抽样未执行工具或完整协作流程。[实施与模型观察](command://ssh/fayu-dev-tsk/2026-10-15-shared-skill-usage)

共享指引的实现提交为 `f1e8b663`，整合最新开发分支和最终文案的提交为 `e0df3a25`，验证记录提交为 `46164a66`。开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 已快进到 `46164a66`，包含编排 Skill 复用与共享指引全部提交，主工作区干净。最终门禁通过 44 项治理检查和 408 项相关回归，5 项 external 排除，5 项既有警告；wheel 中的共享 Markdown 与源码一致。日志为任务工作树 `.test-impact/skill-usage-final-merge.log`，模型输入输出为 `.test-impact/skill-usage-probe-final-instructions/`。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-shared-skill-usage)

领域 Skill 名称为 `technology-project-analysis`（科技项目发现与对标分析），应用与助手仍为 `benchmarking`、`benchmarking/default`。入口维护共同证据方法，项目发现、比较分析和不同报告类型按 reference 使用。早期“暂不引入 evidence-research”属于改名阶段，后续已转向通用 `research` 与 `orchestrate-subagents`。

本人要求主 Prompt 维护高级分析师的业务责任、证据边界和必要澄清；正式克制的标题、项目名加描述，减少重复，服从最新格式要求。Skill 维护研究方法，应用上下文维护资料关系和工具能力。职责设计见[分析说明](../../../../research/darpa/benchmarking-instruction-responsibilities-20261014.md)，方法研究见[调研深度报告](../../../../research/darpa/benchmarking-research-depth-20261015.md)。

后续引用卡片、小窗口及项目／公告关联的展示需求已记录，形式与协议仍待确定；不得据此认为引用改造已经实施。历史实现与全部验证记录以开发机后端 `docs/experience/benchmarking-application.md` 为准。
