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
    resource: ../../../../projects/okf-retrieval/src/okf_retrieval/core.py
    author: process:jarvis
    last_modified: 2026-08-22
  - id: retrieval-contract
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md
    author: process:jarvis
    last_modified: 2026-08-20
  - id: retrieval-tests
    resource: ../../../../projects/okf-retrieval/tests/test_core.py
    author: process:jarvis
    last_modified: 2026-08-22
  - id: datgs-wiki-skill
    resource: ../../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md
    author: process:jarvis
    last_modified: 2026-08-22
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
  last_engaged_at: 2026-08-22T23:50:45+08:00
  value:
    continuity: high
    durable: high
    rationale: Wiki 检索运行层已成为 LifeKernel 利用长期知识的正式能力；DATGS 共同术语调研又形成了可直接影响下一步实验的候选工具比较、架构取舍和人工确认边界。
  card:
    current: "截至 2026-08-22，Fayu `/home/tsk/projects/datgs-backend/wiki/` 已初始化为无远端独立 Git 仓库，初始提交 `9a7ab40b01f0` 跟踪 18 个文件和 13 个知识页；正式路径 validate 0 错误/0 警告、索引 fresh、四个验收查询均命中预期首位。DATGS 父仓库仍干净，根 `.gitignore` 未改，只在 `.git/info/exclude` 加 `/wiki/`。"
    decision: "DATGS Wiki 只供开发者和开发智能体使用，位于 Fayu `datgs-backend/wiki/` 的无远端独立 Git 仓库；父仓库只用 `.git/info/exclude` 排除 `/wiki/`，不改根 `.gitignore`。首版只覆盖 agent_runtime/agent_sessions，不维护 active handoff。`$maintain-datgs-wiki` 只能显式触发，每轮候选 diff 必须先确认，确认前真实 Wiki 零写入。"
    next: "在 DATGS 开发中按需使用 `okf-retrieval query`；只有汤少坤显式调用 `$maintain-datgs-wiki` 时，才从 cursor `94e5394e16c3` 起审阅后续 develop merge 并先展示候选 diff。后续单独决定无远端 Wiki 是否需要备份。"
---

# Handoff

## 前因

LifeKernel 已用 OKF v0.2 Markdown、Git、目录索引、来源字段和 continuity handoff 管理长期知识，但实际利用长期依赖 Agent 临时从 `index.md` 和文件路径下钻，没有统一查询接口、中文相关性召回、分层读取选择或检索轨迹。

汤少坤在了解 OpenViking 后要求吸收四项思想：知识源与运行时分离、L0/L1/L2 分层、层级与混合检索、可观察的检索路径；随后批准实施成熟方案，而不是只做一次性原型。

## 用户意图

让长期知识稳定参与 Jarvis 的判断和行动，同时保留 LifeKernel 的人工确认、来源、时效、Git 审计和隐私边界。检索基础设施不能成为新的事实源，不能自动把会话写入正式记忆，也不能因追求语义召回就默认外发私人 Wiki。

2026-08-22，汤少坤进一步提出让 DATGS 支持“我们这套 Wiki”，随后明确纠正：Wiki 只供他作为 DATGS 开发者及开发智能体使用，不是 DATGS 产品能力，也不服务 DATGS 用户或 Project。目标因此回到仓库级开发者知识层，但范围仍比单一术语—代码地图更广，需支持跨会话开发记忆、架构与决定、事故与经验、术语语义和代码定位。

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
20. 用户随后把目标从“DATGS 术语 Wiki”升级为“DATGS 支持 LifeKernel 这套 Wiki”，并纠正该 Wiki 只供开发者本人和开发智能体使用，不是产品服务。新的架构判断仍是 OKF core + 领域 profile，但落点是 DATGS Git 仓库：core 规定 Markdown/frontmatter、来源、状态、验证、L0/L1/L2、链接和维护语义；DATGS profile 定义 concepts/architecture/decisions/incidents/lessons/flows/continuity、术语别名和可选代码引用。无需产品 API、数据库、项目权限、用户 UI 或运行时 Gateway。
21. 汤少坤批准执行独立工具方案。`okf-retrieval` 作为 LifeKernel Git 跟踪的 uv 工程落在 `projects/okf-retrieval/`，不理解项目 taxonomy；LifeKernel 用 `.okf-retrieval.yaml` 配置 continuity card，DATGS 用独立 Wiki 仓库和手动 Skill 维护。DATGS 首版范围进一步收敛为 `agent_runtime`、`agent_sessions`，不含 active handoff。

## 已确认决定

- 吸收 OpenViking 的思想，不安装或直接依赖 OpenViking。
- 首期范围只包括正式 Wiki 与 active handoff，不包括飞书周期事实和整个 LifeKernel 仓库。
- 首期入口为本地统一 CLI，Codex 直接调用；DSH 后续只能做薄适配，不复制检索逻辑。
- L1 采用规则抽取，不调用模型、不产生摘要漂移。
- 首版不接本地或远程 embedding，不扩大数据边界。
- 查询和索引结果不自动写回正式知识；正式 Wiki 的人工批准规则保持不变。
- `draft`、`deprecated` 默认排除，只有显式参数才返回；过期结果必须警告。

## 当前状态

独立工具阶段已在提交 `1d49146` 落地：包含 `okf-retrieval` 包与 CLI、DATGS 手动 Skill、部署用 AGENTS 片段、16 项工具/CLI/merge 维护测试以及 LifeKernel `projects/` 精确放行。editable 安装后 `okf-retrieval 0.1.0` 可用。

工具不硬编码 LifeKernel taxonomy、continuity schema、目录语义、时区或查询同义词；LifeKernel 专属 handoff card 通过 `wiki/.okf-retrieval.yaml` 声明。索引改到各 Wiki 自身的 `.okf/`，继续使用增量复制、排他锁、完整性检查和原子替换。

六个 LifeKernel 真实问题的权威文件仍排第一：本名与常用标识、LifeKernel 服务对象、学校 GPU 服务器访问、DSH rc.8 当前进展、正式记忆人工批准理由、Wiki 检索运行层决定。旧 `wiki_retrieval.py`、原测试和 `.lifekernel/wiki-retrieval/` 缓存已删除；16 项独立工具测试、7 项 continuity 测试及全量检查通过。

DATGS Skill 的权威源码位于 `projects/okf-retrieval/integrations/datgs/skill/`，`allow_implicit_invocation: false` 已通过 Skill 校验。确定性脚本覆盖 review/update-review 前置条件、first-parent merge 枚举、相关路径筛选、Wiki HEAD 防漂移、patch check、验证和提交；语义修改仍由 Agent 在临时 clone 中生成并先展示。

Fayu 部署已完成：工具位于 `/home/tsk/tools/okf-retrieval/` 且 `okf-retrieval 0.1.0` 可用；Skill 位于 DATGS `.agents/skills/maintain-datgs-wiki/`；本地 AGENTS 已改为路径不明确时先查 Wiki、L2 + 当前源码核验、已知路径直接 `rg`、Skill 只能显式触发。DATGS 父仓库仍是干净的 `develop...origin/develop`，真实 `/home/tsk/projects/datgs-backend/wiki/` 尚不存在。

初始化候选位于 `.lifekernel/datgs-wiki-candidate/`，包含 13 个固定知识页、`index.md`、`log.md`、`.gitignore`、`.okf-retrieval.yaml` 和 merge cursor；cursor 固定为当前 `origin/develop` `94e5394e16c348f4343e8dceb6afabff7b3859a6`。完整 18 文件、834 行新增 diff 位于 `.lifekernel/datgs-wiki-initialization.patch`，已在空 Git 仓库通过 `git apply --check`。候选 validate 为 13 文档、0 错误、0 警告，sync fresh；四个验收问题均命中预期首位；29 个引用源码/文档/测试文件与 Fayu 当前 `origin/develop` blob 哈希完全一致。

汤少坤已确认并应用候选。Fayu `/home/tsk/projects/datgs-backend/wiki/` 现为 `main` 分支的独立 Git 仓库，初始提交 `9a7ab40b01f056b0153ad727148f5feac1426ae5`，无远端，工作区干净。正式路径重新 validate 为 13 文档、0 错误、0 警告，重新 sync 后索引 fresh，四个验收查询仍命中预期首位。DATGS 父仓库只在 `.git/info/exclude` 第 8 行加入 `/wiki/`，根 `.gitignore` 无变化，父工作区保持干净。

## 未决事项

- DATGS Wiki 无远端，整机丢失仍不可恢复；当前方案接受该风险，但后续是否增加备份仍需单独决定。
- 真实使用中是否出现高影响漏召回或无关读取；没有证据前不接 OpenViking、embedding、MOOSEDev 或额外服务。

## 下一步

1. 在 DATGS 开发中观察真实查询的召回质量、页面新鲜度和维护成本。
2. 只有汤少坤显式调用 `$maintain-datgs-wiki` 时，才从 `maintenance/merge-cursor.yaml` 的 `94e5394e16c3` 起审阅后续 develop merge，并继续遵守确认前真实 Wiki 零写入。
3. 后续单独决定是否为无远端 Wiki 增加可恢复备份；当前不自动增加远端、数据源或权限。

## 深入资料

- [Wiki 检索运行层使用契约](../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md)
- [okf-retrieval 核心实现](../../../../projects/okf-retrieval/src/okf_retrieval/core.py)
- [okf-retrieval 测试](../../../../projects/okf-retrieval/tests/test_core.py)
- [DATGS Wiki 手动维护 Skill](../../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md)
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
