---
type: Continuity Handoff
title: LifeKernel Wiki 检索运行层与 DATGS 共同术语调研
description: 恢复 Wiki 只读检索运行层，以及 DATGS 开发者共同术语到代码映射的候选工具、架构判断和实验边界
tags: [continuity, lifekernel, wiki, retrieval, openviking, datgs, terminology, code-map]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-22T22:25:35+08:00
sources:
  - id: lifekernel-project-definition
    resource: ../../../projects/lifekernel.md
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: wiki-policy
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-policy.md
    author: process:jarvis
    last_modified: 2026-08-14
  - id: retrieval-runtime
    resource: ../../../../.agents/skills/maintain-continuity/scripts/wiki_retrieval.py
    author: process:jarvis
    last_modified: 2026-08-20
  - id: retrieval-contract
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md
    author: process:jarvis
    last_modified: 2026-08-20
  - id: retrieval-tests
    resource: ../../../../.agents/skills/maintain-continuity/tests/test_wiki_retrieval.py
    author: process:jarvis
    last_modified: 2026-08-20
  - id: implementation-approval
    resource: conversation://lifekernel/2026-08-20-wiki-retrieval-v1-approval
    author: human:tang-shaokun
    last_modified: 2026-08-20
  - id: concept-code-map-reuse-investigation
    resource: conversation://lifekernel/2026-08-22-concept-code-map
    author: human:tang-shaokun
    last_modified: 2026-08-22
  - id: moosedev-repository
    resource: https://github.com/Trivyn/moosedev
    author: project:moosedev
    last_modified: 2026-08-21
  - id: moosedev-paper
    resource: https://arxiv.org/abs/2608.13662
    author: research:moosedev
    last_modified: 2026-08-20
  - id: coldstart-repository
    resource: https://github.com/AkashGoenka/coldstart
    author: project:coldstart
    last_modified: 2026-08-16
  - id: github-copilot-memory
    resource: https://docs.github.com/en/copilot/concepts/agents/copilot-memory
    author: vendor:github
    last_modified: 2026-08-22
  - id: ai-memory-repository
    resource: https://github.com/akitaonrails/ai-memory
    author: project:ai-memory
    last_modified: 2026-08-22
  - id: codebase-context-repository
    resource: https://github.com/PatrickSys/codebase-context
    author: project:codebase-context
    last_modified: 2026-07-26
  - id: skos-reference
    resource: https://www.w3.org/TR/skos-reference/
    author: standards:w3c
    last_modified: 2009-08-18
x-lifekernel-continuity:
  thread_key: lifekernel-wiki-retrieval-runtime
  state: active
  protected: false
  last_engaged_at: 2026-08-22T22:35:00+08:00
  value:
    continuity: high
    durable: high
    rationale: Wiki 检索运行层已成为 LifeKernel 利用长期知识的正式能力；DATGS 共同术语调研又形成了可直接影响下一步实验的候选工具比较、架构取舍和人工确认边界。
  card:
    current: "截至 2026-08-22，汤少坤将目标从 DATGS 专用术语—代码地图扩展为让 DATGS 支持 LifeKernel 这套 OKF Wiki。推荐把 OKF 定义为可移植协议与一致性测试，DATGS 用自身 Project、权限、版本存储和 Agent Runtime 实现项目级 Wiki；术语/代码映射作为 DATGS profile，而不是整个系统的唯一模型。"
    decision: "当前架构判断是协议兼容而非脚本复制：共享 Markdown/frontmatter、L0/L1/L2、来源、治理和提案式写入语义；LifeKernel 继续使用 Git + 本地 CLI，DATGS 建设 server-native Wiki 服务、项目绑定和 Agent 工具。首期只读确定性检索，之后再接受控变更提案；不把 Wiki 降格为现有 KB，不把全量 Wiki 注入 Prompt，也不先引入 OpenViking或 embedding。该方案尚未获汤少坤批准实施。"
    next: "先确认目标范围是 DATGS 产品中的项目级 Wiki（推荐）还是仅 DATGS 开发仓库 Wiki；若批准产品方向，先写 v0.1 设计与 OKF core/profile 边界，再做一个项目、8—12 个真实概念的只读纵切：query/get L0-L2、治理警告、来源绑定、Project 权限、Agent 工具和可重建索引。"
---

# Handoff

## 前因

LifeKernel 已用 OKF v0.2 Markdown、Git、目录索引、来源字段和 continuity handoff 管理长期知识，但实际利用长期依赖 Agent 临时从 `index.md` 和文件路径下钻，没有统一查询接口、中文相关性召回、分层读取选择或检索轨迹。

汤少坤在了解 OpenViking 后要求吸收四项思想：知识源与运行时分离、L0/L1/L2 分层、层级与混合检索、可观察的检索路径；随后批准实施成熟方案，而不是只做一次性原型。

## 用户意图

让长期知识稳定参与 Jarvis 的判断和行动，同时保留 LifeKernel 的人工确认、来源、时效、Git 审计和隐私边界。检索基础设施不能成为新的事实源，不能自动把会话写入正式记忆，也不能因追求语义召回就默认外发私人 Wiki。

2026-08-22，汤少坤进一步提出让 DATGS 支持“我们这套 Wiki”。当前按范围升级理解为：不只为 DATGS 开发者维护术语—代码地图，而是把 OKF Wiki 的文档协议、分层读取、治理、来源和受控维护能力做成 DATGS 可使用的项目级能力；LifeKernel 的个人分支和 continuity 特例仍不应成为通用产品契约。

## 关键演进

1. 采用现有 `maintain-continuity` Skill 承载检索能力，不新增 Skill、MCP 或常驻服务。
2. 权威层仍是 `wiki/` 和 Git；派生索引位于 Git 忽略的 `.lifekernel/wiki-retrieval/index.sqlite3`，权限分别为目录 `0700`、数据库和锁文件 `0600`。
3. 索引只覆盖 `wiki/` 中除 `index.md`、`log.md` 外的概念，包括 active handoff；不覆盖 `feishu/logs/`、证据层或 Wiki 外文件。
4. SQLite 保存概念 metadata、治理字段、章节、检索文本和源文件的修改时间/大小。源变化时增量同步，schema 变化或损坏时全量重建；新索引通过完整性检查后原子替换。
5. L0 来自 title、description、type、tags、branch、status、verified 和 handoff 状态；L1 对正式概念抽取标题树与各二级章节首段，对 handoff 优先使用 `card.current/decision/next`；L2 始终读取原始 Markdown。
6. 中文检索使用确定性二元/三元字符词组，英文使用小写词元；字段权重为标题/标签、description/handoff card、标题层级、正文、路径。
7. 排序显式处理 `stable/draft/deprecated/verified/stale_after`，当前状态查询加权 active handoff，稳定知识查询优先正式概念；`sources` 数量不用于推断可信度。
8. 公共 CLI 提供 `sync`、`status`、`query`、`get --level l0|l1|l2`，默认 JSON schema version 为 `1`，返回分数、匹配原因、治理字段、警告和检索轨迹。
9. v1 不使用 embedding。结果中的 `semantic` 固定为 `null`，排序阶段保留可选语义得分位置，未来增加后端不改变调用接口。
10. Jarvis 在需要回想身份、人物、目标、项目、决定、经验、基础设施或近期主题，且准确路径不明确时默认查询；已由“最近”唯一命中的 handoff 直接完整读取，实时外部事实不查 Wiki。
11. 2026-08-22 将该运行层与 DATGS 的“开发者自然术语 → 代码模块”需求对照。用户先澄清最终能力不用于 LifeKernel，随后明确 DATGS 现有 repo map 没有实际作用，不要求复用。因而这里只把 Wiki 作为机制样板，目标能力必须自行完成规范词、别名、相关词到代码模块/文件/符号/流程的映射和过期检测。
12. 进一步调研 MOOSEDev、coldstart、Serena、Codebase-Memory 和 OpenHands Skills。MOOSEDev 已具备类型化项目知识图谱、术语到本体类的对齐、代码符号实体、人工 ratification 队列、生命周期与代码变更提示，是概念上最接近目标的现成机制；但它不把 DATGS 自身业务词的规范名、持久别名、相关词、上下位关系和废弃叫法作为一等项目对象，且代码符号重命名会形成新实体和孤儿实体，不能自动迁移原映射。
13. coldstart 已具备任务后渐进捕获、`identityAliases`/`incidentAliases`、文件/符号/跨文件 flow 锚点、查询时新鲜度检查、字节不变文件移动识别和 alias repair 工作单，日常使用闭环成熟度高；但别名仍是扁平检索词，没有稳定规范概念、概念关系或开发者批准队列，符号重命名和语义重构也不能只靠 Prompt 解决。其 frozen note shape、append-only fold、搜索、repair、hooks 和 UI 都会被新概念类型牵动，直接 fork 的长期升级成本高。
14. Serena 和 Codebase-Memory 适合作为当前代码符号/依赖验证层，OpenHands Skills/AGENTS.md 适合作为工作流触发层；它们都缺少共同术语事实源、候选—批准—更新闭环，不能单独满足目标。
15. 综合判断改为：轻量自建 DATGS 原生术语层，吸收 MOOSEDev 的类型化关系与批准队列、coldstart 的任务后捕获与失效检查、LifeKernel Wiki 的权威源/派生索引分离和治理字段，但不直接复用三者的数据模型或运行代码。
16. 扩展核对 GitHub Copilot Memory：它会从 Agent 会话中积累仓库级记忆，为记忆附加代码位置引用，并在使用时对当前代码做即时验证；用户可以查看、删除或关闭记忆。它证明“持续捕获 + 当前代码验证”可行，但记忆是自然语言陈述，缺少可审计的规范词、可互换别名、相关词、上下位关系、废弃叫法和候选批准模型，也不能作为跨 Agent 的 DATGS 权威术语层。
17. 扩展核对 ai-memory 与 Codebase Context。ai-memory 具备 observation、wiki、图关系、冲突/审批工作流和自动改进，但其实体仍是页面检索标签，当前符号/调用链明确应交给 Serena 等结构化代码工具；Codebase Context 具备文件/符号作用域的团队记忆、模式漂移和过期提示，但记忆类型固定为 convention/decision/gotcha/failure，过期主要是按时间衰减，不是术语到代码关联的结构变化。
18. 术语语义本身已有成熟标准原语：SKOS 的 `prefLabel`、`altLabel`、`broader`、`narrower`、`related` 可直接对应规范词、别名、上下位和相关关系。但“已废弃叫法”应作为标签级状态和替代项单独建模，不能把整个仍然有效的概念标记为 deprecated。SKOS 只解决语义结构，不解决任务捕获、代码验证、人工批准和重构迁移。
19. 对 OpenViking 与 DATGS OKF Wiki 做了直接架构比较。OpenViking 的强项是层级资源、L0/L1/L2、混合检索、检索轨迹和会话记忆，但公开稳定能力仍以文件/目录级上下文为主，代码符号、调用/继承/依赖关系与稳定命名的项目概念不是成熟一等对象；若让它成为权威源，还会弱化 Git diff、人工评审和确定性治理。推荐因此改为“DATGS OKF-lite Wiki 权威源 + 可替换派生运行层”：首期用本地 SQLite/FTS 和 AST/LSP 做确定性检索与代码验证，只有真实漏召回或跨资源需求证明必要时才把 OpenViking 接在下游，不让 OpenViking 自动记忆回写权威 Wiki。
20. 用户随后把目标从“DATGS 术语 Wiki”升级为“DATGS 支持 LifeKernel 这套 Wiki”。新的架构判断是把 OKF 拆成通用 core 与领域 profile：core 规定 Markdown/frontmatter、来源、状态、验证、L0/L1/L2、链接和变更提案语义；LifeKernel profile 保留 identity/people/goals/continuity 与人工长期记忆批准；DATGS profile 定义 concepts/architecture/decisions/incidents/flows、术语别名和可选代码引用。两端共享协议和一致性样例，不直接共享绑定个人目录、时区和 handoff 的运行脚本。

## 已确认决定

- 吸收 OpenViking 的思想，不安装或直接依赖 OpenViking。
- 首期范围只包括正式 Wiki 与 active handoff，不包括飞书周期事实和整个 LifeKernel 仓库。
- 首期入口为本地统一 CLI，Codex 直接调用；DSH 后续只能做薄适配，不复制检索逻辑。
- L1 采用规则抽取，不调用模型、不产生摘要漂移。
- 首版不接本地或远程 embedding，不扩大数据边界。
- 查询和索引结果不自动写回正式知识；正式 Wiki 的人工批准规则保持不变。
- `draft`、`deprecated` 默认排除，只有显式参数才返回；过期结果必须警告。

## 当前状态

检索引擎、CLI 与 13 项专用测试已在提交 `2021b89` 中落地。与既有 continuity 7 项测试合计 20 项通过，`continuity.py check` 通过。

六个真实问题的权威文件均排在第一位：本名与常用标识、LifeKernel 服务对象、学校 GPU 服务器访问、DSH rc.8 当前进展、正式记忆人工批准理由、Wiki 检索运行层决定。当前状态查询优先 active handoff，稳定项目定位仍优先正式概念。

2026-08-22 又用三个 LifeKernel 概念做了机制检查：“周期复盘 日报 周报”和“个人总控简报”均把对应 handoff 排在第一；“continuity 跨对话记忆”能召回相关 Wiki，但第一名是检索运行层 handoff，而不是 `maintain-continuity` 的代码入口。这些结果只证明现有中文索引可以承担概念路由，不代表应在 LifeKernel 建设术语—代码地图。

用户随后澄清目标项目是 DATGS。只读检查 Fayu 开发机 `~/projects/datgs-backend` 的 `develop` 后确认：项目虽有 `repo_map/README.md`、根地图及 server/docs/tests/ops 的 28 个分层 `MAP.md`，但它只提供静态目录职责与进入条件，没有结构化规范词、中文/英文别名、开发者口语、符号关联或查询学习机制。汤少坤进一步明确该地图目前没有实际作用，后续不复用。LifeKernel 的 `wiki_retrieval.py` 则硬编码 `wiki/` 根、正式概念/active handoff、个人知识分支路由和 handoff L1 生成，也不能只替换 Skill Prompt 后原样放入 DATGS。

外部候选中，MOOSEDev 和 coldstart 明显高于普通代码搜索工具。MOOSEDev 的优势是类型化关系、项目图谱、代码实体、人工批准和历史状态；不足是业务术语实例及其别名关系并非其现成对象，发布版仍年轻，底层 MOOSE 引擎闭源。coldstart 的优势是低延迟代码导航、Agent 在真实任务后写笔记、身份/事件别名、文件/符号/flow 锚点和新鲜度检查；不足是术语语义扁平、没有人工批准队列，扩展其冻结 note shape 会形成实质 fork。两者均不能通过只改 Skill Prompt 和少量配置达到目标。

GitHub Copilot Memory 是最接近“无感持续形成”的托管机制，ai-memory 是最接近“可组合记忆层 + 审批闭环”的开源机制，Codebase Context 是有价值的团队记忆与结构验证工具；但三者都不能替代 DATGS 自己的规范术语事实源。OntologyEX 等 ontology-first Skill 适合一次性生成架构导航文档，不具备任务后候选、人工批准与重构失效闭环。

当前推荐的最小架构是 DATGS OKF-lite Wiki：Git 中的每概念权威页保存稳定 `concept_id`、规范词、可互换别名、相关/上下位关系、废弃叫法及替代项、代码模块/文件/限定符号/flow 步骤和来源；首期不复制 LifeKernel 的 identity/people/goals 等个人知识分支，只保留 `concepts/`、`flows/` 和按真实需求出现的 `decisions/`。Git 忽略的 SQLite/FTS 只做派生召回；未确认关联写入非权威候选队列。查询优先精确规范词和已确认别名，相关词与子概念只做受控扩展。每次召回先做路径与符号存在性检查；仅对自上次验证后实际变动的相关文件做深入复核。文件移动可利用 Git rename 作为提示，符号重命名只能生成迁移候选，不自动继承旧映射。OpenViking 若后续接入，只索引已确认 Wiki 与其他授权资源，不成为权威源、不自动回写。

范围升级后的推荐目标是 DATGS 项目级 Wiki，而不只是仓库术语目录。DATGS 应新增 server-native Wiki 领域服务和 Project 绑定：Agent Runtime 只依赖中立 `WikiGateway` 协议，由 Project SessionExtension 注入带用户、项目与权限范围的实现；工具面提供 `wiki_query`、`wiki_get` 和 `wiki_propose_change`，不提供 Agent 直接写权威页。产品 Wiki 的 Markdown 版本、当前 head 和审计由 DATGS 存储体系管理，索引始终可重建；开发仓库 Wiki 可作为 Git-backed adapter 和首个 dogfood 场景。当前 `wiki_retrieval.py` 不能原样复制，因为它硬编码 LifeKernel 路径、分支路由、handoff L1、同义词和上海时区。

Skill 使用契约和 AGENTS 记忆地图已经接入，continuity 维护与派生索引增量刷新通过。v1 现已进入真实使用观察期。

## 未决事项

- 真实对话中是否出现高影响漏召回、同义表达漏召回或跨概念查询反复全库读取。
- 当前规则排序在 Wiki 扩大后是否仍能控制无关候选；结果数量和 L1 长度是否需要基于真实任务调整。
- 飞书周期事实何时需要纳入统一接口；在此之前继续使用 `feishu/logs/index.md` 和周期 Skill。
- DSH 是否需要调用 CLI 的薄适配；没有真实宿主需求前不增加 MCP 或常驻服务。
- DATGS 权威术语文件最终放在 `docs/terminology/`、项目 Agent 目录还是独立顶层目录；判断原则是开发者可审阅、Agent 可确定性读取、不会与生成运行态混合。
- 最小 schema 是否需要首期就包含 `related` 与 `broader/narrower`；规范词、可互换别名、废弃叫法、代码引用和 flow 步骤已经确定不能省略。
- MOOSEDev 的隔离样本能否稳定解析 DATGS Python 符号、在文件移动和符号重命名后给出足够清晰的 orphan/stale 信号；结果将决定是否复用其代码 substrate，还是用 Python AST/现有 Agent 符号工具完成轻量验证。
- ai-memory 的 proposal/approval 机制是否值得作为候选队列交互参考；不考虑直接把它作为 DATGS 术语权威层，除非隔离实验能证明无需增加第二套记忆模型和向量运行时。
- DATGS OKF-lite 首期是否只保留 `concepts/` 与 `flows/`，还是立即增加 `decisions/`；只有真实任务需要稳定记录架构取舍时才应增加后一分支。
- OpenViking 是否能在同一批 DATGS 查询上显著减少规则检索的漏召回，同时保持来源绑定和刷新可控；没有真实漏召回前不值得增加服务、模型和同步链路。
- 候选确认默认应在任务结束时批量提出；只有歧义会改变当前修改范围或可能把两个概念误合并时才即时打断。该策略仍需通过真实任务观察打断密度。
- “DATGS 支持 Wiki”最终是面向 DATGS 产品 Project 的正式能力，还是只服务 DATGS 开发仓库与开发者 Agent；当前推荐前者，后者作为首个适配器和验证场景。
- DATGS 产品 Wiki 的权威存储应采用项目文件/对象存储加数据库 revision head，还是直接使用数据库保存 Markdown 版本；无论选择哪种，都必须保持单一当前 head、可导出 Markdown、可重建索引和并发审批冲突检测。
- OKF core 的一致性契约由独立 schema/fixture 测试共享，还是立即抽取跨仓库 Python 包；当前倾向先共享协议与 fixtures，避免把 LifeKernel CLI 和 DATGS 生产发布周期绑定在一起。

## 下一步

1. 在之后的真实回想问题中使用查询 CLI，只记录可归因的漏召回类型，不保存原始私人查询日志。
2. 出现一次高影响的身份、权限或重要决定漏召回，或纯同义表达漏召回在至少两个日期累计三次时，才提出隔离语义检索实验。
3. DATGS 首期实验以 OKF-lite + SQLite/FTS + AST/LSP 验证为基线。只有出现可归因的语义漏召回或跨代码/文档检索需求时，才将只读 OpenViking 作为派生索引加入同一样本对照；不外发私有数据、不启用自动会话记忆，持久安装仍需另行批准。
4. 若检索没有减少遗漏或无关读取，先修正规则或停止自动调用；完整回滚只需撤销接入提交、撤销引擎提交并删除 `.lifekernel/wiki-retrieval/`。
5. 若汤少坤批准 DATGS 项目级 Wiki 方向，先写 v0.1 设计：明确 OKF core、LifeKernel profile、DATGS profile、权威存储、Project 权限、revision、Agent Gateway、提案审批和索引边界。
6. 从 DATGS 选择一个项目和 8—12 个真实高频概念做只读纵切，验证 `query/get L0-L2`、中文/英文/简称/旧叫法、治理警告、来源绑定、项目授权、运行时 gating 和索引重建；不先做自动写入。
7. 只读链路成立后再增加 `wiki_propose_change`，复用 Project 的确认/冲突控制思想，但不让 Agent 直接修改权威页；术语—代码映射作为 DATGS profile 的可选字段和后续 stale 校验能力加入。
8. 对同一样本做一次隔离 MOOSEDev 对照，只验证 Python 符号覆盖、业务词实例表达、候选批准成本和重构后的 stale/orphan 可操作性；结果若不能减少自建范围，则不引入该依赖。OpenViking 和 embedding 继续等待真实漏召回证据。
9. 实验不依赖 DATGS repo map，不修改 LifeKernel Wiki schema，不安装到正式开发环境，不把未确认候选提交进 DATGS Git。

## 深入资料

- [Wiki 检索运行层使用契约](../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md)
- [Wiki 检索运行层实现](../../../../.agents/skills/maintain-continuity/scripts/wiki_retrieval.py)
- [Wiki 检索运行层测试](../../../../.agents/skills/maintain-continuity/tests/test_wiki_retrieval.py)
- [LifeKernel Wiki Policy](../../../../.agents/skills/maintain-continuity/references/wiki-policy.md)
- [maintain-continuity Skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [LifeKernel 正式定位](../../../projects/lifekernel.md)
- [MOOSEDev 仓库](https://github.com/Trivyn/moosedev)
- [MOOSEDev 论文](https://arxiv.org/abs/2608.13662)
- [coldstart 仓库](https://github.com/AkashGoenka/coldstart)
- [GitHub Copilot Memory](https://docs.github.com/en/copilot/concepts/agents/copilot-memory)
- [ai-memory 仓库](https://github.com/akitaonrails/ai-memory)
- [Codebase Context 仓库](https://github.com/PatrickSys/codebase-context)
- [W3C SKOS Reference](https://www.w3.org/TR/skos-reference/)
