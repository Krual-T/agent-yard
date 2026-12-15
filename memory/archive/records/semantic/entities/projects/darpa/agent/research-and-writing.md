---
type: Note
title: "DARPA 调研与写作协作"
description: "2026-10-23 对标能力精简已合入 main 并部署：主助手清空 Skill，子智能体仅保留 BenchmarkingResearcherSubAgent；保留精简前能力盘点"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:34:06+08:00"
sources:
  - id: owner-benchmarking-merge-and-deploy-20261023
    resource: conversation://codex/01a16964-319c-7402-b51c-0e637ef45208
    author: human:tang-shaokun
  - id: benchmarking-main-deployment-20261023
    resource: command://ssh/fayu-dev-tsk/2026-10-23-benchmarking-main-deployment
    author: process:codex
  - id: benchmarking-research-only-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/59
    author: process:codex
  - id: owner-benchmarking-scope-20261023
    resource: conversation://codex/01a16906-c5ad-75e2-9d01-6c1b0b1f4060
    author: human:tang-shaokun
  - id: benchmarking-main-capabilities-20261023
    resource: git://darpa_backend/49e8b632a035ccf11d247cc7c6183d309119c418/app/modules/agent/applications/benchmarking/assistants/main/definition.py
    author: project:darpa
  - id: benchmarking-main-ui-20261023
    resource: git://darpa_fullstack/be5aee7b1fa499d4e03d3e1410593a1abc38e85f/frontend/lib/agent/applications.ts
    author: project:darpa
  - id: owner-research-skill-copy-20261018
    resource: conversation://codex/01a14dcb-b6f8-7f20-84a3-3b3ebb19c73d
    author: human:tang-shaokun
  - id: knowledge-tools-pr-release-20261018
    resource: /episodic/2026/10/17/delivery/darpa/pr-20261017/README.md
    author: process:codex
  - id: knowledge-tools-implementation-20261018
    resource: command://ssh/fayu-dev-tsk/2026-10-18-agent-knowledge-tools-implementation
    author: system:jarvis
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
    resource: /semantic/concepts/agents/research-depth.md
    author: system:jarvis
  - id: benchmarking-instruction-responsibilities-20261014
    resource: /semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 调研与写作协作

## 本期精简决定（2026-10-23）

汤少坤说明领导决定暂时收缩功能，本期不开展模型评测；盘点后明确要求主助手的 Skill 全部移除，子智能体只保留 `BenchmarkingResearcherSubAgent`。[本轮会话](conversation://codex/01a16906-c5ad-75e2-9d01-6c1b0b1f4060)

后端以远程 `origin/main@49e8b632` 为基线，在 `user/tangshaokun/benchmarking-research-only` 任务工作树调整：主助手 `skill_allowlist = ()`，`subagents = (BenchmarkingResearcherSubAgent,)`。研究者继续继承 `research`、`document-reading-contract` 及原有工具；基础委派使用共享指引。主 Prompt 同步明确由主助手承担成果核对，证据缺口交给研究者补充。角色包与共享资源继续保留，未声明的子角色无法通过该应用启动。[实现现场](command://ssh/fayu-dev-tsk/2026-10-23-benchmarking-research-only)

实现提交 `d9d54a82` 已推送，并通过 `yx` 创建面向 `main@49e8b632` 的 [后端 PR #59](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/59)。提交门禁通过 68 项治理检查和 965 项代码回归，35 项跳过、21 项排除；本人明确要求跳过相同提交的重复推送回归，随后按该授权完成推送。本期未开展模型评测。

同日按本人要求，通过 `yx` 以 `no-fast-forward` 合并后端 #59 与前端 #36，并将开发机两个主工作区快进到远端最新 `main`。后端合并提交为 `2c2317f8`，前端为 `f7f211ef`；重新构建正式前端并重启前后端，主助手清空 Skill、仅保留研究者的定义已进入当前部署。服务健康与部署后附件验证见[附件上传记录](/semantic/entities/projects/darpa/agent/architecture.md#附件上传无反馈排查2026-10-23)。两个任务工作树均已回收，分支和提交保留；后端残留目录已移入回收站，可恢复。主工作区原有编辑器配置修改保持原样。

## 精简前的 main 能力盘点（2026-10-23）

盘点阶段按远程 `main` 定位子智能体、Skill 与写作入口，以下为当时的配置快照和处理建议。

本轮在 `fayu-dev-tsk` 抓取两仓 `origin/main`，初始后端基线为 `2b8507a9c936d9e351fb9eaa99b03949d87c4cb0`，前端及文档基线为 `2c5ccb104d463f8b18171ea30fda348071588538`。在 `/home/tsk/projects/worktrees/darpa/benchmarking-capability-audit/darpa_fullstack` 建立嵌套的两仓工作树，分支均为 `user/tangshaokun/benchmarking-capability-audit`，按该基线只读盘点。

盘点收尾时重新抓取，后端 `origin/main` 为 `49e8b632a035ccf11d247cc7c6183d309119c418`，前端及文档为 `be5aee7b1fa499d4e03d3e1410593a1abc38e85f`；新增差异仅涉及开发协作规则及开发用 Skill，本页涉及的业务源码相同。核对无未提交内容、保留材料、进程或容器占用后，已按先后端、后 fullstack 的顺序回收两个盘点工作树，分支和初始基线提交保留。盘点阶段没有修改业务源码、配置和共享服务，未运行模型或评测。以下描述适用于盘点收尾时的远程 main。

### 盘点时的子智能体

主助手为 `benchmarking/default`。六类子智能体集中声明在后端 `app/modules/agent/applications/benchmarking/assistants/main/definition.py:48`；均为主助手直接委派的角色，配置没有规定必须逐个执行。

| 子智能体 | 当前职责 | 根据本期范围建议 |
| --- | --- | --- |
| `benchmarking/researcher` | 检索知识库、查询项目与公告关联、阅读原文、核实事实和指标、整理数据与方向分析 | 保留 |
| `builtin/synthesizer` | 综合多个方向的材料，交叉核对并生成调研报告 | 从 benchmarking 的委派列表移除，主助手负责回答所需的综合判断 |
| `benchmarking/writer` | 根据已有材料撰写或修改完整正文，加载领域报告要求 | 从 benchmarking 的委派列表及应用注册入口移除 |
| `builtin/data_analyst` | 数据处理、统计分析、生成数据图表 | 从 benchmarking 的委派列表移除 |
| `builtin/diagram_designer` | 根据节点和关系生成 `.drawio` 与 PNG 结构图 | 从 benchmarking 的委派列表移除 |
| `builtin/reviewer` | 检查正文结构、逻辑、事实、引用、图表和表达 | 从 benchmarking 的委派列表移除 |

主助手自己已经具备三个 DARPA 知识工具、来源查询与引用检查、文件读取与写入、必要澄清以及子任务管理。研究者继承通用研究角色，追加相同的三个 DARPA 工具，并保留 `bash`、文件工具、引用工具和联网工具。联网搜索默认关闭，启用条件由 `use_search` 控制。主助手和研究者都能完成资料获取，现有 Prompt 已将整体安排、跨方向综合和最终交付交给主助手。

综合、数据分析、绘图和审阅的内置角色也被 `general` 使用；通用 writer 同样有其他应用消费者。本期范围适合通过 benchmarking 的能力声明调整，共享角色与通用工具按各应用原有用途保留。

### 盘点时的 Skill

整棵角色树涉及六项 Skill，主助手只直接加载其中三项。写作内容集中在领域 Skill 和角色 Prompt 中，当前没有独立的 `writing` Skill。

| Skill | 当前加载角色 | 内容及处理建议 |
| --- | --- | --- |
| `research` | 主助手、researcher、synthesizer | 通用事实查证与系统调研，保留研究方法；其中仍有完整调研报告的交付说明 |
| `document-reading-contract` | researcher | 文档定位、精读和证据提取，保留 |
| `technology-project-analysis` | 主助手、writer | 同时包含项目发现、比较分析和报告交付；保留前两项，移除正式报告的路由与写作要求 |
| `orchestrate-subagents` | 主助手 | 多方向依赖、并发、文件归属和核对方法；按简化协作范围建议移除，基础委派由共享 Prompt 提供 |
| `data-viz` | data_analyst | 数据图表方法；随对应角色退出 benchmarking 的能力树 |
| `diagram-design` | diagram_designer | 结构图制作方法；随对应角色退出 benchmarking 的能力树 |

### 写作与交付的具体位置

以下后端路径均位于 `app/modules/agent/`：

| 位置 | 当前内容 | 需要处理的范围 |
| --- | --- | --- |
| `applications/benchmarking/assistants/main/definition.py:47` | 三项主助手 Skill、六类子智能体和工具列表 | 缩减本应用的委派范围，调整 Skill 选择 |
| `applications/benchmarking/assistants/__init__.py:2` 与 `assistants/subagent/writer/` | 注册并导出应用 writer | 处理应用专属 writer 的注册和资源 |
| `applications/benchmarking/assistants/main/prompts/zh.md:33` | 将正文交给审验专家 | 更新为主助手承担保留范围内的核对责任 |
| `applications/benchmarking/skills/technology-project-analysis/zh/SKILL.md:23` | 调研答复、调研报告和专题分析报告的交付路由；第 39 行要求按写作职责组织正文 | 改为本期研究与分析范围 |
| 同 Skill 的 `reference/research-report.md`、`reference/analysis-report.md` | 两类完整报告的写作要求 | 从本期领域 Skill 的有效资源与引用中移除；`project-discovery.md`、`comparative-analysis.md` 保留 |
| `harness/skills/research/zh/SKILL.md:15` 与 `references/systematic-research.md:52` | 系统调研最终形成 `调研报告.md` | 属于共享研究方法；应用需要明确自身交付范围，避免把移除 writer 视为完整报告入口已全部关闭 |
| `harness/assistants/builtin/researcher/prompts/zh.md:3`、`:63`、`:113` | 为后续综合、写作交回材料；最终交付归主助手 | 研究者仍可交回事实、判断、引用和中间文件；共享角色文案应按应用使用范围处理 |
| `harness/prompts/shared/zh/working_with_user.md:23` 与 `output_format.md:73` | 用户要求正式正文时交付完整内容；包含报告导出示例 | 属于多个应用共用的指引，功能范围应在 benchmarking 内说明 |

`technology-project-analysis/skill.yaml` 维护领域 Skill 版本；应用 `AGENTS.md` 和共享 Prompt 变更记录也是后续配置调整的直接维护位置。

### 前端与执行范围

前端 `frontend/lib/agent/applications.ts:19` 的 benchmarking 入口提供“寻找相关项目”“了解项目类型”“梳理可借鉴研究思路”三项建议。页面复用 `AgentChatPage`，本轮查到的入口文案没有单独的写作功能按钮。

文件预览和下载属于共享工作区功能：`frontend/components/agent-chat/workspace-panel.tsx:315` 提供 Markdown、Word、PDF 下载，后端对应 `app/modules/agent/sessions/workspace/api.py:176`。移除写作角色后，这些文件功能继续存在；主助手的 `write`、`edit` 与研究者的文件和代码工具也继续可用。本期调整需要分别表达专业报告、图表制作的产品范围，以及研究过程的材料保存需求。

“保留 researcher 一种角色”与“同时只执行一个 researcher”有两个不同配置含义。`subagents` 控制角色类型；`spawn_agent` 可以多次启动同一类型。共享 `SubagentLimitMiddleware` 按单次模型回复限制启动次数，默认值为 5；它没有表达整棵会话树最多只能有一个活动研究者。本轮先按角色类型盘点，未增加实例数量限制。

`harness/assistants/manager.py:183` 在独立子任务启动与恢复时检查主助手当前允许的角色树。移除某类角色后，旧子任务再次执行会遇到角色不在允许范围的错误；已有历史消息的读取属于另外的流程。实施时需要核对本应用是否有需要继续执行的旧子任务，本轮没有查询或修改业务会话。

盘点阶段的建议范围为：保留主助手的对标问答、项目发现、比较分析和引用表达；保留 researcher 的检索、阅读、核验及调研材料整理；暂停独立报告写作、独立综合成稿、统计图表、结构图和专门审阅角色。随后本人确认的实施范围见本页“本期精简决定”。

## 2026-10-18 的实现与发布

2026-10-18，汤少坤要求修复 benchmarking 研究者的工具缺失，并完成 Agent 模块 `TODOS.md` 全部事项、同步前端。当前实现采用应用研究者继承内置角色，通用与 DARPA 工具分别命名，Python 能力声明直接引用工具对象和角色定义类。此前“通用工具暂缓”已被本次明确要求替代。后端 `ba936aaf`、前端 `f9066402` 已验证并合入开发机各自的 `develop`，开发服务已更新且入口正常。随后按本人要求加入原有前后端 PR，并以 `f61ca9af`、`f9c72961` 推送中央远程；两个 PR 均待合并。Codeup、本地文案和统一飞书文档已同步，完整发布与发送结果见[PR 发布记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md#知识工具与研究者更新2026-10-18)。[本人要求](conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb) [实施验证](command://ssh/fayu-dev-tsk/2026-10-18-agent-knowledge-tools-implementation)

模型仍有证据含义扩大、引用遗漏等既有内容质量问题，persona 主动读取 Skill 也不稳定。本次工具与能力调整没有重新评测模型成稿质量，完整调研质量仍未验收通过。

## 知识工具与能力声明实现（2026-10-18）

`BenchmarkingResearcherSubAgent(BuiltinResearcherSubAgent)` 使用 `benchmarking/researcher`，继承通用 Prompt、Skill 与共同工具，仅在应用子类追加三个 DARPA 工具。主助手引用该类，每个 Bundle 使用自身角色身份，独立子任务仍受主助手声明树授权。内置研究者不再包含应用工具，通用工具管理器移除 `benchmarking/` 判断；各工具通过注册的 `available_when` 声明运行条件，既有执行入口继续验证身份、知识范围与单库限制。

| 能力 | 当前工具名 | 历史工具名 |
| --- | --- | --- |
| 通用知识库搜索 | `search_knowledge` | `knowledge_search` |
| 通用知识正文读取 | `read_knowledge_document` | `knowledge_read_document` |
| DARPA 项目／公告资料搜索 | `search_darpa_knowledge` | `search_knowledge` |
| DARPA 资料正文读取 | `read_darpa_knowledge_document` | `read_document` |
| DARPA 项目／公告／文档关联查询 | `list_darpa_related` | `list_related` |

通用搜索移除 `program_nids`、`notice_ids` 和业务返回字段，保留授权库、多库选择、文档与查询语义，底层继续复用知识库服务。以后新增跨应用知识工具可在 Harness 注册，由需要的角色显式加入白名单；确属全部研究者的共同能力才加入内置研究者。

`tool_allowlist` 引用已注册工具对象，`subagents` 引用 `AssistantDefinition` 子类；Skill 继续通过稳定 ID 选择资源。同名工具对应不同函数、同 ID 角色对应不同类或引用与注册对象不一致时立即拒绝。语言版本、事件投影、独占执行与子任务工具元信息继续由现有运行机制处理。

前后端同步当前名称、中文展示和图标，同时读取历史名称；历史 DARPA `search_knowledge` 与当前通用搜索按返回结构区分。迁移 `20261018_0058` 仅更新 benchmarking 会话的 `subagent_type` 和 `runtime_config.subagent_id`，历史消息、公开事件与评测证据保留原名。真实 PostgreSQL checkpoint 验证新旧通用工具消息恢复后，独立研究者可继续使用文档短标识；此证据不覆盖任意在途旧工具调用重放。

真实 PostgreSQL／Elasticsearch 与正式 Bundle、ToolNode 入口验证独立研究者的三个工具、授权拒绝、多用户多库隔离及搜索阅读；迁移升降级、历史事件和 wheel 资源检查通过。正式后端提交门禁通过 48 项治理检查与 814 项业务回归，5 项 external 按规则排除，5 项警告。前端 41 项测试、ESLint、完整 TypeScript 检查及生产构建通过。后端工作树为 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/knowledge-tools-todos/darpa_fullstack/darpa_backend`，分支 `dev/knowledge-tools-todos`；前端工作树为 `/home/tsk/projects/worktrees/darpa/agent-tool-frontend/darpa_fullstack`，分支 `dev/agent-tool-frontend`。后端 `ba936aaf` 与前端 `f9066402` 分别快进合入两个主仓库的 `develop`。后端门禁日志为工作树 `.test-impact/knowledge-tools-commit-final.log`，前端构建日志为 `.test-impact/frontend-build-deploy.log`。[实施验证](command://ssh/fayu-dev-tsk/2026-10-18-agent-knowledge-tools-implementation)

切换前核对活跃工作、正式数据库、Redis 队列、进程与服务锁，没有执行中的 Agent 任务、排队消息、待处理操作或 Taskiq 队列积压。通过 `service/` 构建前端、停止旧后端，执行 Alembic `20261018_0058` 后重新启动前后端。旧研究者记录从 5 条变为 0 条，4 个等待用户输入的会话状态保持不变。北京时间 01:24 启动后端 PID `2011388` 与前端 PID `2012507`，工作目录均为主工作区，前端构建 ID 为 `Buh2DVcMXpLsMMgh0xtZs`；运行代码对应上述两个提交。后端全部进程就绪，`7000/login`、`7006/docs`、`7006/openapi.json` 均返回 200，数据库迁移为 `20261018_0058 (head)`。前端主区原有 `.vscode/settings.json` 修改保留，后端主区干净。

## 资料调研角色的工具配置排查（2026-10-17）

在 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop@e10dd55d` 核对源码：`benchmarking/default` 仍直接引用 `builtin/researcher`；内置研究者的 `tool_allowlist` 包含应用工具 `search_knowledge`、`read_document`、`list_related`。`harness/tools/manager.py` 只有在 `context.assistant_id` 以 `benchmarking/` 开头且有知识范围时提供这三个工具。[源码核查](command://ssh/fayu-dev-tsk/2026-10-17-benchmarking-researcher-tools)

父级角色树装配时，子角色沿用 `benchmarking/default` 上下文。异步子任务通过 `AgentSessionAgentControl.spawn_agent` 保存 `subagent_id`，Orchestrator 再将其传入 `AssistantManager.resolve_bundle`；该入口把运行上下文的 `assistant_id` 设置为选中子角色的 ID，即 `builtin/researcher`。由此三个应用知识工具在独立执行时被过滤，`BenchmarkingContextBuilder` 也不再注入知识查询说明。在开发机既有虚拟环境直接调用真实 `ToolManager.resolve_allowlist`，使用应用默认知识范围及内置研究者白名单复现：`benchmarking/default` 上下文返回全部三个工具，`builtin/researcher` 上下文返回零个。本轮未执行模型、知识查询或完整异步任务，不将组件复现等同于已观察到某个线上任务失败。

现有 `test_benchmarking_roles_share_mounted_skills_without_changing_test_writer` 检查父级角色树的 Skill、挂载和超时，未提供知识范围，也未覆盖带 `subagent_id` 独立装配研究者后的知识工具集合。此前父级装配通过不能证明异步研究者能够查询资料。

当次发现三个工具实现已经位于应用目录，主要问题在内置角色声明与通用管理器筛选；通用 `knowledge_search` 也带有 `program_nids`、`notice_ids`。当时参考 `GeneralResearcherSubAgent` 提出继承后追加应用工具的建议，仅完成排查。2026-10-18 用户授权完成 Agent 待办后，按上节实现工具归属、名称与接口调整。

## 待办与实施优先级（2026-10-18）

汤少坤要求把上述工作记入现有 `TODOS.md`，并说明通用知识库工具当前无人使用、暂不急于整理；同时提出通过 `search_knowledge` 与 `search_darpa_knowledge` 区分通用和 DARPA 工具，类似工具沿用相同命名思路。[本人要求](conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb)

同日本人明确待办按模块维护：新增事项写入所属模块的 `TODOS.md`；过时事项或说明保留删除线，并在附近标注“已过时”及原因。已完成事项保持勾选，待验收、延后和低优先级事项继续保留未勾选状态。[本人要求](conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb)

开发机后端 `app/modules/agent/TODOS.md` 维护 benchmarking 研究者修复、通用知识工具整理和工具更名建议，并保留开发分支同期新增的能力定义与注册待办。`app/modules/knowledge/TODOS.md` 维护知识库接入、内容与检索验收、增量维护及 metadata 改造，旧 Celery 消费说明已用删除线标记过时并注明现用 Taskiq。两份文件互相引用，模块归属和状态标记规则保存在后端 `app/AGENTS.md`；有具体事项时创建模块待办，同一事项只维护一份。

首次导入状态更新提交为 `2d1a1125`；按模块整理的提交 `d4a801fa` 与合并提交 `4bb3aa9c` 通过文档门禁与链接检查，快进合入开发机后端 `develop`。该阶段只整理说明文档。随后用户要求完成 Agent 待办全部事项，当前工具与能力实现见前文的知识工具与能力声明实现一节；Agent 待办已逐项勾选，过时的暂缓说明保留删除线并标注原因。知识库模块自己的待办不在这次实现范围内。[记录与合入](command://ssh/fayu-dev-tsk/2026-10-18-knowledge-tools-todos)

## LifeKernel 复用（2026-10-18）

汤少坤明确要求将调研 Skill 直接复制到 LifeKernel。已将开发机后端 `develop@ba936aaf` 中 `research 3.0.0` 的中文入口和两份参考文件原样复制到 [LifeKernel 调研分析 Skill](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/SKILL.md)，由 LifeKernel Git 跟踪。来源目录为 `app/modules/agent/harness/skills/research/zh/`，文件为 `SKILL.md`、`references/fact-check.md` 和 `references/systematic-research.md`。[本人要求](conversation://codex/01a14dcb-b6f8-7f20-84a3-3b3ebb19c73d)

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

## 2026-10-15 合并与质量状态

内置资料调研专家的实现提交为 `0f22d9fa`，验证记录提交为 `ff727561`，均已快进合入 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。工作树为 `/home/tsk/projects/worktrees/darpa/benchmarking-research-specialist/darpa_fullstack/darpa_backend`，分支为 `dev/benchmarking-research-specialist`。对标应用直接委派 `builtin/researcher`，三个知识工具按当前应用及授权范围提供，内置角色使用长任务超时；调研者使用通用调研与文档精读 Skill，领域 Skill 由主助手和写作者使用。Prompt 适配原始来源、时间与比较条件、方向分析和数据资料，结构化数据按需保存为方向目录下的 `数据/*.csv` 与 `数据索引.md`。[实施核对](command://ssh/fayu-dev-tsk/2026-10-15-benchmarking-builtin-researcher)

本次提交门禁通过 44 项治理检查和 467 项相关回归，5 项 external 排除；wheel 中的角色、Prompt、工具配置及应用入口与源码一致，删除的应用研究者包未进入安装包。真实模型完成事实查证与一个方向材料样本，能区分目标指标与实测结果，但简短答复没有来源，方向材料仍把减少数据搬运扩大为消除开销，并添加未给出的持续负载与尺寸约束。样本直接提供资料与方法，未执行自主检索、文件操作、数据导出或多智能体协作；不能作为内容质量通过的证据。日志与样本位于该工作树 `.test-impact/commit.log`、`.test-impact/build.log`、`.test-impact/specialist-eval/`。本次未推送或重启服务，旧角色历史任务恢复检查仍属于发布前验证。[验证结果](command://ssh/fayu-dev-tsk/2026-10-15-benchmarking-builtin-researcher)

`research 3.0.0` 在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/research-skill-depth/darpa_fullstack/darpa_backend` 的 `dev/research-skill-depth` 分支实施。合并开发机 `develop` 的 `575e046a` 后，形成提交 `aa313d32`；主仓库 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 当时快进到该提交，合并后主仓库与任务工作树均干净。这次替换 reference 路径并迁移大纲职责，稳定 Skill ID、角色 ID 和用户产物路径保持原有定义。[实施与合并](command://ssh/fayu-dev-tsk/2026-10-15-research-routing-validation)

正式资源检查通过：全部 Prompt 可加载，SkillManager 解析版本与来源正确；入口、两份新 reference 的只读运行副本与源文件一致，wheel 包含相同资源及两个角色 Prompt，运行副本和 wheel 均不含两个旧 reference。提交门禁通过 44 项治理检查与 405 项相关回归，5 项 external 排除，5 项警告。日志位于任务工作树 `.test-impact/research-routing-resources.log`、`.test-impact/research-routing-build.log` 和 `.test-impact/research-routing-commit.log`。

真实模型使用正式角色配置和给定的 FRANC、OPTIMA FAQ、IP2 原文摘录，完成事实查证、调研安排、两个方向材料及综合报告共五次调用。事实查证能够直接回答，两个方向材料和报告使用了迁入 Prompt 的大纲；调研安排仍将有先后依赖的方向称为独立方向，方向材料从历史项目目标推断当前成熟度，报告继续继承该判断并反复强调资料限制。输入与正文在 `.test-impact/research-prompt-eval-routing/`，日志为 `.test-impact/research-routing-eval.log`。这次采样直接提供 Skill、reference 和资料，不包含自主检索、文件工具、多智能体端到端运行或后续写作；不能据此认定内容质量已通过。

实现与详细验证记录以开发机后端 `docs/experience/benchmarking-application.md` 为准。

## 实施沿革

同日较早完成 `research 2.0.0`，提交 `65bd5d12`、`4bc2ad17`，合入开发机 `develop` 的提交为 `52d0e50e`。当时按方向调研和报告综合组织 reference，并将两份产物大纲放在 reference 中；运行副本、Prompt 加载、wheel 和相关回归通过，模型仍从资料未覆盖相关成果这一点推断技术发展状态。随后 `2.0.1`（`42778dfb`）按用户意图改写表达。本轮 `3.0.0` 按交付方式组织 reference，将大纲移入对应角色 Prompt，当前组织以上文为准。[早期实施验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation) [早期合并验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge)

端到端工具检索和多智能体协作尚未验证。早期调用曾在首轮无内容超时，这些记录不构成方法有效性的证据。

## 领域方法与主角色

2026-10-15，汤少坤要求 `benchmarking`、`test` 和 `persona` 的主助手积极使用 Skill，把选择、读取和使用方法放入共享提示词，并参考此前调研的 Codex prompt；通用指引不得绑定具体 Skill 名称。参考原文为[Codex 的 Using skills](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.codex.md?versionId=86278dce-aedf-4712-be4e-584eb3bb7abf)。方法依据当前可用清单的描述及任务收益选择，支持用户明确指定、按需组合与读取引用资源、沿用有效上下文；名称与可用范围由运行配置提供。[本人要求](conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d)

共享方法保存在 `harness/prompts/shared/zh/using_skills.md`，通过现有 Skill 清单装配入口提供给拥有 Skill 的角色，并参与启动校验。`persona/default` 增加通用调研和编排能力，角色正文维护人物判断、证据与表达责任。最终版本的真实模型首次决策抽样中，benchmarking 与 test 的调研请求都发起 Skill 读取；persona 同一请求三次中只有一次读取，另外两次直接查阅人物资料或委派，尚不能认为它稳定遵循指引。简单改写直接交付。抽样未执行工具或完整协作流程。[实施与模型观察](command://ssh/fayu-dev-tsk/2026-10-15-shared-skill-usage)

共享指引的实现提交为 `f1e8b663`，整合最新开发分支和最终文案的提交为 `e0df3a25`，验证记录提交为 `46164a66`。开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 已快进到 `46164a66`，包含编排 Skill 复用与共享指引全部提交，主工作区干净。最终门禁通过 44 项治理检查和 408 项相关回归，5 项 external 排除，5 项既有警告；wheel 中的共享 Markdown 与源码一致。日志为任务工作树 `.test-impact/skill-usage-final-merge.log`，模型输入输出为 `.test-impact/skill-usage-probe-final-instructions/`。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-shared-skill-usage)

领域 Skill 名称为 `technology-project-analysis`（科技项目发现与对标分析），应用与助手仍为 `benchmarking`、`benchmarking/default`。入口维护共同证据方法，项目发现、比较分析和不同报告类型按 reference 使用。早期“暂不引入 evidence-research”属于改名阶段，后续已转向通用 `research` 与 `orchestrate-subagents`。

本人要求主 Prompt 维护高级分析师的业务责任、证据边界和必要澄清；正式克制的标题、项目名加描述，减少重复，服从最新格式要求。Skill 维护研究方法，应用上下文维护资料关系和工具能力。职责设计见[分析说明](/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md)，方法研究见[调研深度报告](/semantic/concepts/agents/research-depth.md)。

后续引用卡片、小窗口及项目／公告关联的展示需求已记录，形式与协议仍待确定；不得据此认为引用改造已经实施。历史实现与全部验证记录以开发机后端 `docs/experience/benchmarking-application.md` 为准。
