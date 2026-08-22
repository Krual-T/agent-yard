---
type: Continuity Handoff
title: LifeKernel Wiki 检索运行层
description: 恢复 Wiki 只读检索运行层的架构边界、v1 实现、调用规则、验证结果与后续语义升级条件
tags: [continuity, lifekernel, wiki, retrieval, openviking]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-22T12:32:18+08:00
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
x-lifekernel-continuity:
  thread_key: lifekernel-wiki-retrieval-runtime
  state: active
  protected: false
  last_engaged_at: 2026-08-22T12:32:18+08:00
  value:
    continuity: high
    durable: high
    rationale: Wiki 检索运行层已成为 LifeKernel 利用长期知识的正式能力，其架构可能复用于 DATGS 的开发者共同术语到代码位置映射；后续需要独立评估术语事实源、代码索引和演进机制，不受 DATGS 现有 repo map 约束。
  card:
    current: "Wiki 检索运行层 v1 已实现并进入真实使用观察期。2026-08-22 澄清：共同术语—代码地图的目标项目是 DATGS，LifeKernel 查询只用于验证中文概念路由能力。虽然 DATGS 存在分层 repo map，但汤少坤认为它目前没有实际作用，明确要求后续方案不复用、不围绕它设计。"
    decision: "不在 LifeKernel Wiki 建设 DATGS 术语地图，也不把 DATGS repo map 作为底座或约束。调研对象是独立的项目内共同术语能力：自然语言/别名解析到规范概念，再直接关联代码模块、文件、符号和流程，并随真实开发演进。LifeKernel Wiki 只作为可比较的检索与治理机制。"
    next: "继续调研是否已有满足该闭环的 Skill 或工具，并比较轻量自建、改造 coldstart、抽取 Wiki 检索核心三条路径；批准前不修改 DATGS、LifeKernel Wiki schema、检索引擎或安装外部工具。"
---

# Handoff

## 前因

LifeKernel 已用 OKF v0.2 Markdown、Git、目录索引、来源字段和 continuity handoff 管理长期知识，但实际利用长期依赖 Agent 临时从 `index.md` 和文件路径下钻，没有统一查询接口、中文相关性召回、分层读取选择或检索轨迹。

汤少坤在了解 OpenViking 后要求吸收四项思想：知识源与运行时分离、L0/L1/L2 分层、层级与混合检索、可观察的检索路径；随后批准实施成熟方案，而不是只做一次性原型。

## 用户意图

让长期知识稳定参与 Jarvis 的判断和行动，同时保留 LifeKernel 的人工确认、来源、时效、Git 审计和隐私边界。检索基础设施不能成为新的事实源，不能自动把会话写入正式记忆，也不能因追求语义召回就默认外发私人 Wiki。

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

Skill 使用契约和 AGENTS 记忆地图已经接入，continuity 维护与派生索引增量刷新通过。v1 现已进入真实使用观察期。

## 未决事项

- 真实对话中是否出现高影响漏召回、同义表达漏召回或跨概念查询反复全库读取。
- 当前规则排序在 Wiki 扩大后是否仍能控制无关候选；结果数量和 L1 长度是否需要基于真实任务调整。
- 飞书周期事实何时需要纳入统一接口；在此之前继续使用 `feishu/logs/index.md` 和周期 Skill。
- DSH 是否需要调用 CLI 的薄适配；没有真实宿主需求前不增加 MCP 或常驻服务。
- DATGS 的共同术语事实源应放在 `docs/`、项目 Agent 专用目录还是独立知识目录；它需要同时服务开发者和 Agent，因此不应默认藏在运行态或 LifeKernel 中。
- DATGS 结构化字段最小集合是仅含 `canonical_term/aliases/code`，还是还需区分子概念、相关词、废弃词、关键符号和跨文件流程。
- DATGS 代码路径或符号发生重构后，使用轻量路径/符号校验是否足够；没有真实失效样本前不引入完整调用图或后台索引器。

## 下一步

1. 在之后的真实回想问题中使用查询 CLI，只记录可归因的漏召回类型，不保存原始私人查询日志。
2. 出现一次高影响的身份、权限或重要决定漏召回，或纯同义表达漏召回在至少两个日期累计三次时，才提出隔离语义检索实验。
3. 语义实验优先比较本地 embedding 与只读 OpenViking，不外发 Wiki、不启用自动会话记忆；持久安装仍需另行批准。
4. 若检索没有减少遗漏或无关读取，先修正规则或停止自动调用；完整回滚只需撤销接入提交、撤销引擎提交并删除 `.lifekernel/wiki-retrieval/`。
5. 若汤少坤批准 DATGS 共同术语实验，从 DATGS 的真实开发概念中选择少量高频词，直接映射到模块、入口文件、关键符号和跨文件流程，用中文、英文、旧叫法和相关词验证；不依赖 repo map，也不把 LifeKernel 三个概念作为候选样本。

## 深入资料

- [Wiki 检索运行层使用契约](../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md)
- [Wiki 检索运行层实现](../../../../.agents/skills/maintain-continuity/scripts/wiki_retrieval.py)
- [Wiki 检索运行层测试](../../../../.agents/skills/maintain-continuity/tests/test_wiki_retrieval.py)
- [LifeKernel Wiki Policy](../../../../.agents/skills/maintain-continuity/references/wiki-policy.md)
- [maintain-continuity Skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [LifeKernel 正式定位](../../../projects/lifekernel.md)
