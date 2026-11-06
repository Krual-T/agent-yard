---
type: Technical Reference
title: LifeKernel 方法与工作流：问题分析与重构讨论
description: 围绕更好地发现与组合Skill，采用目录分组并保留独立入口；讨论通用调研与科研分工，维护find-methodology草案
tags: [lifekernel, methodology, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T22:20:12+08:00
sources:
  - id: product-group-and-methodology-body-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 讨论产品管理归入工程组，并要求改造后的find-methodology完整正文
  - id: complete-group-directory-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 要求给出最终版本的完整group目录结构
  - id: directory-groups-and-research-naming-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 直接在.agents/skills下按目录分组，指出通用research不适合科研组，并讨论是否改名investigation
  - id: nested-skill-discovery-check-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: skills/list确认write/ai-writing-rules/SKILL.md在当前项目以repo范围启用
  - id: skill-packs-and-generic-body-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 将output-style改名为Presentation Style，按技能包分组；正文不出现LifeKernel，仍在当前仓库维护
  - id: official-plugin-packaging
    resource: https://developers.openai.com/plugins/build/plugins
    author: OpenAI
  - id: official-skill-discovery
    resource: https://learn.chatgpt.com/docs/build-skills
    author: OpenAI
  - id: task-skill-coverage-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 指出任务Skill列举不足，并要求PyTorch改为LifeKernel项目级启用
  - id: repositioning-draft-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 重新确定find-methodology定位，用两个代码块给出拟议具体内容与目录结构
  - id: relationship-problems-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 围绕方法和工作流的关系不直观，完成盘点后进入第二步确定问题
  - id: relationship-source-review-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 核对方法正文、调研与解释入口、产品实验参考及技术设计与写作规则的组合约定
  - id: organization-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
  - id: current-inventory-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
  - id: problem-and-alternatives-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 追问最终保留的Skill、实际变化、问题成因与更好的方案
  - id: agent-skills-specification
    resource: https://agentskills.io/specification
    author: project:agentskills
  - id: diataxis-compass
    resource: https://diataxis.fr/compass/
    author: human:daniele-procida
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md
    author: project:lifekernel
---

# LifeKernel 方法与工作流：问题分析与重构讨论

本人指定按四步推进：盘点现有方法 → 确定存在的问题 → 重新确定 `find-methodology` 的定位 → 重构。[第一步盘点](skills-map.md)已完成；2026-11-06 围绕“方法和工作流的关系不直观”完成问题分析，并进入第三步的定位草案讨论。以下保留问题依据与拟议正文，供继续讨论；活动 Skill 尚未重构。

## 当前问题判断

现有资料已经能回答“有哪些方法、分别能做什么”。对具体请求，仍有四处关系需要临时推断：一个条目参与任务的多大范围、多个入口怎样配合、完整方法 Prompt 怎样嵌入已有流程，以及新经验应归入哪里。

这里按任务中的职责分析内容。方法可以指导一个局部动作，也可以展开成完整流程；Skill 是装载说明与资源的形式，其内部可以同时包含方法和流程。[Agent Skills 规范](https://agentskills.io/specification)允许正文包含步骤、输入输出示例，并通过参考文件按需加载内容。第一步的“13 项方法文件、9 个相关任务入口”采用存放位置计数，不能据此划出互斥的内容类别。

## 四项具体问题

### 1. 同列条目的参与范围差异很大，入口没有表达出来

[双层解释法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/02-two-layer-explanation.md)可以用于一段说明；[人生设计术](/home/Shaokun.Tang/.codex/skills/find-methodology/references/12-life-design.md)规定四阶段对话、6～9 个主问题、三个五年方案与完整报告。[横纵分析法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/04-horizontal-vertical-analysis.md)同时包含分析视角、来源要求、未来推演和报告结构。

它们在 `find-methodology` 中都以“遇到什么情况 → 用哪个方法”并列出现。阅读索引时，使用者仍需打开全文判断：这是给当前流程补一个分析动作，还是会展开成另一套完整任务流程。入口没有说明这一参与范围，构成理解关系的第一处障碍。

### 2. 同一请求能命中多个入口，主次与配合方式缺少约定

[`find-methodology`](/home/Shaokun.Tang/.codex/skills/find-methodology/SKILL.md)要求开始任何任务前查看自己的 13 项索引；[`research`](../../../.agents/skills/research/SKILL.md)、[`presentation-style`](../../../.agents/skills/presentation-style/SKILL.md)、[`product-management`](../../../.agents/skills/product-management/SKILL.md)也各有场景选择规则。方法库与这些入口之间，尚未说明谁组织整项任务、何时引入另一份材料，以及各自负责什么产物。

| 同一个请求 | 当前可命中的材料 | 未明确的配合关系 |
| --- | --- | --- |
| 研究某技术的发展，并比较同类方案 | 横纵分析；research 的系统调研 | 两份材料都组织研究和报告，分析动作与整项调研如何分工 |
| 把一个概念给新手讲清楚，再给专业解释 | 双层解释；presentation-style | 解释内容的层次与呈现形式的选择如何配合 |
| 验证一个产品假设 | 最小实验；product-management 的 [pol-probe-advisor](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/product-management/references/.library/skills/pol-probe-advisor/SKILL.md) | 通用假设筛选与产品验证方式选择在什么条件下接续或择一使用 |

这些交集需要按各自产物判断。事实核查还审查推理、因果与价值判断，research 的事实查证主要核实事实；通用最小实验会筛选关键假设，产品实验参考进一步选择验证方式。主题相近本身不足以决定合并。

本轮实读了产品入口与 `pol-probe-advisor` 的用途、输入、五类验证方式和交互依赖段落；其他产品子技能的覆盖范围沿用第一步的目录核对，不外推为已逐篇审查。

### 3. 方法与独立对话的要求写在一起，嵌入工作流时依赖临时裁剪

横纵分析指定 10000～30000 字；[双向钢人论证](/home/Shaokun.Tang/.codex/skills/find-methodology/references/09-two-sided-steelman.md)要求问一个问题并等待回答后再作判断；人生设计同时安排追问、阶段推进和最终报告。这些是当前方法 Prompt 的交互与交付要求。

`find-methodology` 已写明“篇幅和交互按实际需要调整”。因此已有总体调整原则；具体缺口在于：当这些材料参与别的工作流时，哪些是保留其作用所必需的分析动作，哪些是独立使用时的对话安排，正文没有拆开说明。每次组合仍要临时判断哪些部分适用。

例如，在已有充分材料的技术方案比较中借用钢人论证，双方最强理由与成立条件直接服务于比较；额外一轮提问是否需要，应结合当前缺口判断。方法正文将这两部分连成固定顺序，使嵌入关系难以直接读出。

### 4. 新方法的收录规则，缺少跨入口的归属判断

`find-methodology` 要求出现新的可复用方法时存入 `references/`、更新索引，并对照已有方法避免重复。现有可复用做法还分布在任务 Skill、产品参考库、常驻要求及学习记录中，具体分布见[盘点](skills-map.md)。

当前收录说明没有交代：新经验适合独立成为通用方法、补充某个任务流程，还是引用已有正文；“对照已有方法”也没有说明如何与这些其他存放位置核对。以后沉淀一条写作或产品验证经验时，仍需临时决定正文归属。重复保存与规则分叉是这处缺口需要观察的后续影响。

## 已有的清楚配合关系

[`write-technical-design`](../../../.agents/skills/write-technical-design/SKILL.md)明确负责技术结构与工程判断，并引用 [`ai-writing-rules`](../../../.agents/skills/write/ai-writing-rules/SKILL.md)处理文字质量；后者也写明领域 Skill 主导结构、专业判断与验证，同一文档选一个结构主 Skill。

这说明现有库已经有可直接读懂的组合约定。本轮问题集中在方法库与调研、解释、产品等任务入口之间，以及方法 Prompt 内部的参与范围；不同位置应逐项判断。

## 核对范围与下一步边界

本人已经明确反馈“方法和工作流的关系不直观”，此前的分类与保留清单也未让实际变化变得清楚。本轮进一步核对了入口、方法正文及几组具体场景，确认以上四处说明缺口。误选入口、重复读取、多余追问与不合适篇幅的发生频率和改善幅度，留给真实任务对照验证。

第二步的问题定义是：**方法与工作流之间的参与范围、调用分工、嵌入边界与正文归属缺少明确说明，组合使用依赖临时判断。** 第三步的定位草案见下文，第四步再落实改动。`find-methodology` 正文与安装位置保持原状；本人随后单独要求的 PyTorch 项目级迁移见[安装记录](../../research/pytorch-engineering-skills/调研报告.md#改为-lifekernel-项目级启用同日)。

## 第三步：find-methodology 定位草案

本人要求提供改造后的具体正文与目录结构，用两个代码块展示。Jarvis 建议定位为通用思考方法的选用与维护入口：已有任务工作流负责整体交付，本入口按具体卡点补充方法；库内两个个人探索流程可以直接组织专题对话。保留 13 份参考文件，在索引中区分 11 项可组合方法与 2 项专题流程，目录沿用一层结构。

下方为拟议 `SKILL.md` 和目录。参考正文的改写需一并落实核心动作、独立使用与嵌入范围的区分；当前未写入活动 Skill，等待后续讨论进入第四步。

本人指出初稿仅列 research、output-style、product-management，看起来遗漏了其他任务 Skill，随后又明确目标是更好地使用 Skill、考虑按科研等用途组成技能包，通用 Skill 正文不出现 LifeKernel。Jarvis 据此修正上一版：完整项目清单保存在[盘点](skills-map.md#项目-skill-总览2026-11-06-补充)，`find-methodology` 保留方法选用、组合和维护边界。后续已确定采用普通目录分组，继续在当前仓库维护。

```markdown
---
name: find-methodology
description: 选择、运用和维护通用思考方法，明确方法与当前工作流的分工。用于出现分析卡点、用户指定方法、个人探索，或整理可复用方法时。
---

# find-methodology

根据当前问题选择方法，把方法产生的结果用于推进任务。
本库保存可组合的思考方法，以及天赋探索、人生设计两个专题流程。

## 如何参与当前任务

- 已有合适的任务工作流：由它负责整体交付、领域约束和验证；按具体卡点补充方法。
- 当前请求可以由一个方法直接完成：读取该方法，直接形成所需结果。
- 用户指定方法：结合当前目标使用；已有材料继续复用。
- 现有工作流已经足够：直接推进。

选用时明确这个方法要解决什么问题、产出什么结果，只读取相关文件。
嵌入已有工作流时，保留方法的核心分析动作，复用已有材料，沿用当前任务的交互节奏与交付格式。
独立使用时，按请求范围展开方法自身的引导流程。
结果足够支持下一步时继续任务；仍有具体缺口时再组合其他方法。
篇幅、追问和案例数量按当前需求决定，影响判断或行动的信息缺口才触发追问。

## 可组合的思考方法

| 当前需要 | 方法 | 交给当前任务的结果 |
| --- | --- | --- |
| 澄清困惑与卡点 | [苏格拉底式提问](references/01-socratic-inquiry.md) | 准确的问题、已知事实与待验假设 |
| 兼顾通俗理解与专业深度 | [双层解释](references/02-two-layer-explanation.md) | 两层解释、术语对应与适用边界 |
| 从优秀成品学习做法 | [反向拆解](references/03-reverse-teardown.md) | 关键选择、成立条件与可复用做法 |
| 理解演变并比较同类 | [横纵分析](references/04-horizontal-vertical-analysis.md) | 时间线、共同比较维度与变化解释 |
| 检查说法和推理 | [事实核查](references/05-fact-checking.md) | 事实依据、推理缺口与结论边界 |
| 综合不同专业视角 | [专家会诊](references/06-expert-panel.md) | 互补分析、关键分歧与综合判断 |
| 从基本事实重新推导 | [第一性原理](references/07-first-principles.md) | 基本约束、可变假设与可行路径 |
| 借用其他领域的解法 | [跨领域借解](references/08-cross-domain-transfer.md) | 可迁移机制、适用条件与验证办法 |
| 公平比较两个选择 | [双向钢人论证](references/09-two-sided-steelman.md) | 双方最强理由、成立条件与取舍判断 |
| 用行动减少不确定性 | [最小实验](references/10-minimum-experiment.md) | 关键假设、实验动作、指标与停止条件 |
| 梳理概念和关系 | [本体工程](references/13-ontology-engineering.md) | 概念、关系、约束与实例检验结果 |

## 专题引导流程

请求需要系统探索时，以下条目可以组织多轮对话；只需局部分析时读取相关阶段。

| 当前需要 | 流程 | 主要产出 |
| --- | --- | --- |
| 探索个人优势与适用环境 | [天赋探索](references/11-hidden-talents.md) | 基于经历的优势假设与验证行动 |
| 探索未来生活与职业方向 | [人生设计](references/12-life-design.md) | 生活方向、备选方案与原型行动 |

## 与已有任务 Skill 配合

根据任务目标，从当前环境可用的 Skill 中选择对应工作流。
任务 Skill 负责整体交付与专业判断，本库的方法负责具体分析问题。
已有工作流覆盖的步骤直接复用，方法的结果交回当前任务继续使用。
当前环境有对应 Skill 时，可按实际需要采用以下配合方式：

| 任务入口 | 可配合的方法 | 分工 |
| --- | --- | --- |
| research | 横纵分析、事实核查 | research 组织取证、来源核验与报告；方法补充演变比较和未覆盖的论证审查 |
| presentation-style | 双层解释 | presentation-style 选择呈现形式；双层解释组织通俗与专业内容 |
| product-management | 最小实验 | 产品子方法负责具体验证方式；通用方法按需补充关键假设筛选，复用已有假设和实验设计 |

独立 Skill 保留自己的入口和触发条件；本库通过分工与结果衔接进行组合。

## 方法正文包含什么

每份正文写清适用问题、必要输入、核心动作、产出和完成条件。
分别说明独立使用时的引导安排，以及嵌入其他流程时负责的部分。
专题流程另写阶段衔接和收尾条件；示例的篇幅、轮次和数量按任务需要调整。

## 新方法放在哪里

维护时先检索本库与相关任务 Skill，再决定正文归属：

- 跨任务复用的思考方法：补充本库已有正文，确有独立用途时新增参考文件。
- 依赖某个领域流程的具体做法：补充对应任务 Skill。
- 已有权威正文：引用原文，需要时在入口说明配合关系。
- 个人经历、任务记录或一次性结论：保存到当前环境的知识库或任务记录。

每项内容保留一处权威正文，更新正文时同步其索引和相关引用。
```

```text
find-methodology/
├── SKILL.md                              # 定位、选用、组合关系、维护归属
└── references/
    ├── 01-socratic-inquiry.md            # 可组合方法：澄清问题
    ├── 02-two-layer-explanation.md       # 可组合方法：双层解释
    ├── 03-reverse-teardown.md            # 可组合方法：反向拆解
    ├── 04-horizontal-vertical-analysis.md # 可组合方法：演变与同类比较
    ├── 05-fact-checking.md               # 可组合方法：事实与论证核查
    ├── 06-expert-panel.md                # 可组合方法：互补视角
    ├── 07-first-principles.md            # 可组合方法：第一性原理
    ├── 08-cross-domain-transfer.md       # 可组合方法：跨领域借解
    ├── 09-two-sided-steelman.md          # 可组合方法：比较取舍
    ├── 10-minimum-experiment.md          # 可组合方法：最小实验
    ├── 11-hidden-talents.md              # 专题流程：天赋探索
    ├── 12-life-design.md                 # 专题流程：人生设计
    └── 13-ontology-engineering.md        # 可组合方法：本体工程
```

## 目录分组与独立 Skill 的边界

本人将总目标明确为更好地使用 Skill。Jarvis 的判断是：按需选择方法、写清局部产物与流程衔接、明确内容归属值得保留；把全部已安装 Skill 写入 `find-methodology` 会重复维护宿主已有的发现信息，并把方法工具箱绑定到当前安装清单。因此本轮将该清单移回盘点页，草案正文保持通用。

| 对象 | 负责什么 | 保存什么 |
| --- | --- | --- |
| 分组目录 | 按用途组织相关技能，方便查找和维护 | 若干独立 Skill 目录；分组本身不设置 SKILL.md |
| 独立 Skill | 说明触发条件，完成具体任务或一类方法工作 | 自己的 SKILL.md、所需脚本、资源与参考 |
| references | 为所属 Skill 提供按需读取的细节 | 方法说明、步骤、示例、约束与资料 |

其他独立 Skill 保留各自入口。仅当一种能力明确作为某个入口的内部步骤、由该入口组织使用时，才适合成为其参考材料；产品统一入口下的子方法是已有例子。科研、PyTorch、呈现等独立能力无需迁入 `find-methodology/references/`。

本人明确选择直接在 `.agents/skills/` 下按目录组织。方案因此采用普通分组目录，移除此前的 `plugins/`、`plugin.json` 和安装打包安排。2026-11-06 通过本机 Codex 的 `skills/list` 核对，已有嵌套入口 `.agents/skills/write/ai-writing-rules/SKILL.md` 被识别为 `repo` 范围且已启用，可沿用这种组织方式。

按本人要求，以下给出完整目录建议：2 个根层入口、4 个用途分组，共 15 个 Skill。通用方法和通用调研放在根层，其余技能按主要用途归组。本人追问产品管理的归属后，Jarvis 将 `product-management` 调整到 `engineering-pack`，组名说明为“产品、工程与协作”，覆盖从需求与产品决策到技术设计、开发协作和验证的交付过程。产品入口仍保留其定位、市场、增长等职责及内部参考。跨组使用通过现有入口组合，同一 Skill 的正文保留一处；目录归属不限制其适用领域。

这是用于后续重构的完整目标结构，尚未迁移。下图省略各 Skill 内部已有的 `SKILL.md`、`references/`、`scripts/` 和 `assets/` 等文件：

```text
.agents/skills/
├── find-methodology/             # 通用思考方法与专题引导
├── research/                     # 通用查证与调研
│
├── research-pack/                # 科研
│   ├── research-starter-kit/     # 科研与论文工作指南
│   └── pytorch-patterns/         # 模型、训练与实验工程
│
├── writing-pack/                 # 表达与文档
│   ├── ai-writing-rules/         # 起草、审校与改写
│   ├── presentation-style/       # 文字、图解、交互与视频解释
│   ├── read-local-documents/     # 读取与提取本地文档
│   └── markdown-to-pdf/          # Markdown 排版与 PDF 导出
│
├── engineering-pack/             # 产品、工程与协作
│   ├── product-management/       # 需求、产品决策与交付
│   ├── write-technical-design/   # 技术设计与评审
│   ├── orchestrate-subagents/    # 子智能体与独立会话协作
│   ├── develop-dsh-plugins/      # DSH 插件开发与维护
│   └── langfuse/                 # LLM 可观测性与评估
│
└── memory-pack/                  # 记忆与复盘
    ├── using-wiki/               # 记忆检索与维护
    └── periodic-review/          # 日、周、月、年复盘
```

覆盖范围为当前 12 个项目 Skill、主工作区本地安装的 `research-starter-kit` 与 `langfuse`，以及当前仍在用户级的 `find-methodology`。后者列入目标结构表示建议纳入项目维护，其作用域迁移与其余目录移动留待重构阶段；两项本地安装尚未纳入版本管理。其他用户级和 Codex 插件提供的技能继续沿用各自维护位置。

四个 `*-pack/` 是普通分组目录，不设置 `SKILL.md`；每个技能目录保留自己的入口和所需资源。目录负责组织，各 Skill 继续通过自己的名称、触发描述和正文参与任务。跨组协作按任务需要在相关正文中说明，分组不另加总入口。

关于名称，Jarvis 建议继续使用 `research`。现有职责涵盖查资料、核实事实、专题调研和方案比较，属于通用调研；`investigation` 在这里更容易引出事件调查、故障追因或取证的预期。将通用调研放在科研组外，并保留“调研分析”的中文标题，能够解释两者的职责差别。这是命名建议，尚未改名或迁移。

目录分组有助于查找和维护；选用质量还取决于各 Skill 的触发描述、按需读取和步骤衔接。后续用具体任务检查：能否选到对应入口、能否保留必要产物、组合时是否重复执行，再落实其余重构。

## Presentation Style 改名

按本人明确要求，将 `output-style` 的目录和技能 ID 改为 `presentation-style`，标题改为 `Presentation Style`，保留文字、图解、交互解释和旁白视频的既有职责。当前入口为 [SKILL.md](../../../.agents/skills/presentation-style/SKILL.md)，项目引用与跟踪规则同步更新。

本人进一步澄清，“不要耦合 LifeKernel”指通用 Skill 正文不出现该项目名，继续在当前仓库维护。本页为项目讨论记录；本页中的 Skill 草案与活动 Presentation Style 入口按该要求保持通用。

## 此前候选与判断变化

- 2026-10-22：本人希望把较多方法内化到 `find-methodology`；Jarvis 曾提出将调研、写作、解释、产品、科研入口归入统一入口，涉及产品参考库、科研手册、调用者与资源迁移。该候选未实施，详见[原始记录](git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md)。
- 2026-11-06 早先：Jarvis 提出保留 10 个相关入口，将事实核查、横纵分析、双层解释正文分别归入调研或解释入口，并精简 Prompt、把方法库纳入 Git。本人追问实际变化、问题成因与更好的办法后，Jarvis 将建议缩为原位修正文与触发边界，三处迁移暂缓。
- 随后本人指定四步讨论顺序。当前按盘点结果重新确定问题；先前的迁移、原位修订与版本维护方案作为候选历史保留，尚未成为本轮重新定位或重构的结论。前两版可视化展示的是此前候选。
- 同日讨论分组时，Jarvis 曾按[插件格式](https://developers.openai.com/plugins/build/plugins)提出 `plugins/research-pack/`；本人明确采用 `.agents/skills/` 下的普通目录分组，当前方案据此更新。

先前候选的具体改动、真实请求验证场景和恢复安排保存在[本页上一版](git://lifekernel/36d882af/wiki/projects/lifekernel/methodology-consolidation-proposal.md)；安装与整理时间线见[技能历史](skills-history.md)。
