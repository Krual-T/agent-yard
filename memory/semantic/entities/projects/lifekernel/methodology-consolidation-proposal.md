---
type: Technical Reference
title: LifeKernel 方法与工作流：问题分析与重构讨论
description: 按2个根层入口与4个用途分组维护15项Skill，记录find-methodology定位、方法改写与迁移验证
tags: [lifekernel, methodology, reference, curation]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
sources:
  - id: review-problem-discovery-20261107
    resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
    author: human:tang-shaokun
    title: 复盘说明四步推进的起点是感觉Skill混乱、尚未知道具体问题
  - id: old-hook-directory-cleanup-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 指出using-wiki/scripts旧目录仍在，继续清理迁移时保留的Hook软链接
  - id: skill-group-refactor-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 审阅目录与find-methodology正文后明确要求开始改
  - id: skill-group-refactor-verification-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 目录与资源迁移、13项方法改写、脚本回归及技能发现核验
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

2026-11-06，本人按“盘点 → 确定问题 → 重新定位 → 重构”讨论后，明确要求“开始改”。本轮已实施目录分组、`find-methodology` 项目级迁移、入口改写和 13 份方法参考的使用边界整理。当前入口见[技能地图](/semantic/entities/projects/lifekernel/skills-map.md)。

## 复盘补充：整理从混乱感和问题未明开始

2026-11-07跨午夜继续11月6日复盘，Jarvis询问为何要求按四步推进。本人在[本轮会话](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)说明：“因为我直觉上觉得现在 skill 比较混乱 所以其实也不知道问题出现在哪里”。据此，本人开始整理时的状态为察觉整体混乱、尚未定位具体问题；“盘点 → 确定问题 → 重新定位 → 重构”为这一状态提供逐步查清问题的安排。本次说明不自动外推为本人对所有重构的固定要求。

随后Jarvis列出方法参与范围、多个入口配合、固定步骤嵌入任务、新经验归属四项问题，询问哪项最能解释原有混乱感。本人回答“第二个”，指向多个入口怎样配合不明确。据此，本人认为最贴合该混乱感的是同一任务中各入口的配合关系。当前明确的是问题解释；重构后的真实选用与配合效果继续通过后续任务观察。

## 重构前的问题依据

以下分析基于当时入口与原始 Prompt；原方法已完整保存于提交 `89fa3206`，用于对照与恢复。原先的固定篇幅、强制追问和旧发现规则属于重构前状态。

## 当前问题判断

现有资料已经能回答“有哪些方法、分别能做什么”。对具体请求，仍有四处关系需要临时推断：一个条目在多大范围内参与任务、多个入口怎样配合、完整方法 Prompt 怎样嵌入已有流程，以及新经验应归入哪里。

这里按任务中的职责分析内容。方法可以指导一个局部动作，也可以展开成完整流程；Skill 是装载说明与资源的形式，其内部可以同时包含方法和流程。[Agent Skills 规范](https://agentskills.io/specification)允许正文包含步骤、输入输出示例，并通过参考文件按需加载内容。第一步的“13 项方法文件、9 个相关任务入口”采用存放位置计数，不能据此划出互斥的内容类别。

## 四项具体问题

### 1. 同列条目的参与范围差异很大，入口没有表达出来

[双层解释法](git://lifekernel/89fa3206/.agents/skills/find-methodology/references/02-two-layer-explanation.md)可以用于一段说明；[人生设计术](git://lifekernel/89fa3206/.agents/skills/find-methodology/references/12-life-design.md)规定四阶段对话、6～9 个主问题、三个五年方案与完整报告。[横纵分析法](git://lifekernel/89fa3206/.agents/skills/find-methodology/references/04-horizontal-vertical-analysis.md)同时包含分析视角、来源要求、未来推演和报告结构。

它们在 `find-methodology` 中都以“遇到什么情况 → 用哪个方法”并列出现。阅读索引时，使用者仍需打开全文判断：这是给当前流程补一个分析动作，还是会展开成另一套完整任务流程。入口没有说明这一参与范围，构成理解关系的第一处障碍。

### 2. 同一请求能命中多个入口，主次与配合方式缺少约定

[`find-methodology`](git://lifekernel/89fa3206/.agents/skills/find-methodology/SKILL.md)要求开始任何任务前查看自己的 13 项索引；[`research`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/SKILL.md)、[`presentation-style`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md)、[`product-management`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/SKILL.md)也各有场景选择规则。方法库与这些入口之间，尚未说明谁组织整项任务、何时引入另一份材料，以及各自负责什么产物。

| 同一个请求 | 当前可命中的材料 | 未明确的配合关系 |
| --- | --- | --- |
| 研究某技术的发展，并比较同类方案 | 横纵分析；research 的系统调研 | 两份材料都组织研究和报告，分析动作与整项调研如何分工 |
| 把一个概念给新手讲清楚，再给专业解释 | 双层解释；presentation-style | 解释内容的层次与呈现形式的选择如何配合 |
| 验证一个产品假设 | 最小实验；product-management 的 [pol-probe-advisor](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/engineering-pack/product-management/references/.library/skills/pol-probe-advisor/SKILL.md) | 通用假设筛选与产品验证方式选择在什么条件下接续或择一使用 |

这些交集需要按各自产物判断。事实核查还审查推理、因果与价值判断，research 的事实查证主要核实事实；通用最小实验会筛选关键假设，产品实验参考进一步选择验证方式。主题相近本身不足以决定合并。

本轮实读了产品入口与 `pol-probe-advisor` 的用途、输入、五类验证方式和交互依赖段落；其他产品子技能的覆盖范围沿用第一步的目录核对，不外推为已逐篇审查。

### 3. 方法与独立对话的要求写在一起，嵌入工作流时依赖临时裁剪

横纵分析指定 10000～30000 字；[双向钢人论证](git://lifekernel/89fa3206/.agents/skills/find-methodology/references/09-two-sided-steelman.md)要求问一个问题并等待回答后再作判断；人生设计同时安排追问、阶段推进和最终报告。这些是当前方法 Prompt 的交互与交付要求。

`find-methodology` 已写明“篇幅和交互按实际需要调整”。因此已有总体调整原则；具体缺口在于：当这些材料参与别的工作流时，哪些是保留其作用所必需的分析动作，哪些是独立使用时的对话安排，正文没有拆开说明。每次组合仍要临时判断哪些部分适用。

例如，在已有充分材料的技术方案比较中借用钢人论证，双方最强理由与成立条件直接服务于比较；额外一轮提问是否需要，应结合当前缺口判断。方法正文将这两部分连成固定顺序，使嵌入关系难以直接读出。

### 4. 新方法的收录规则，缺少跨入口的归属判断

`find-methodology` 要求出现新的可复用方法时存入 `references/`、更新索引，并对照已有方法避免重复。现有可复用做法还分布在任务 Skill、产品参考库、常驻要求及学习记录中，具体分布见[盘点](/semantic/entities/projects/lifekernel/skills-map.md)。

当前收录说明没有交代：新经验适合独立成为通用方法、补充某个任务流程，还是引用已有正文；“对照已有方法”也没有说明如何与这些其他存放位置核对。以后沉淀一条写作或产品验证经验时，仍需临时决定正文归属。重复保存与规则分叉是这处缺口需要观察的后续影响。

## 已有的清楚配合关系

[`write-technical-design`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/write-technical-design/SKILL.md)明确负责技术结构与工程判断，并引用 [`ai-writing-rules`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md)处理文字质量；后者也写明领域 Skill 主导结构、专业判断与验证，同一文档选一个结构主 Skill。

这说明现有库已经有可直接读懂的组合约定。本轮问题集中在方法库与调研、解释、产品等任务入口之间，以及方法 Prompt 内部的参与范围；不同位置应逐项判断。

## 已实施的 find-methodology 定位

[现行 SKILL.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/SKILL.md)是唯一维护的入口正文，本页通过链接引用。它负责通用思考方法的选用与维护：已有任务工作流负责整体交付，方法按具体卡点参与；天赋探索和人生设计可以独立组织专题对话。

13 份参考均保留原编号和路径，在索引中区分 11 项可组合方法与 2 项专题流程。每份正文写清输入、核心动作、产出和完成条件，以及独立使用与嵌入工作流的区别。组合时复用已有事实、假设与实验设计，沿用当前任务的交互节奏和交付格式。

横纵分析的固定报告字数、双层解释的固定检查问题数、钢人论证的必经追问，以及个人探索的固定轮次和篇幅，均改为按任务需要展开。天赋探索继续依据具体经历提出可验证的优势假设；人生设计保留四阶段与不同生活版本的探索框架。本体工程保留七步框架、来源和工程映射。

完整技能清单在[地图](/semantic/entities/projects/lifekernel/skills-map.md#项目-skill-总览2026-11-06-补充)维护，独立任务 Skill 继续保留入口；通用正文不出现项目名。此前完整拟稿可从[实施前讨论版本](git://lifekernel/85443d14/wiki/projects/lifekernel/methodology-consolidation-proposal.md)查看。

## 目录分组与独立 Skill 的边界

本人将总目标明确为更好地使用 Skill。Jarvis 的判断是：按需选择方法、写清局部产物与流程衔接、明确内容归属值得保留；把全部已安装 Skill 写入 `find-methodology` 会重复维护宿主已有的发现信息，并把方法工具箱绑定到当前安装清单。因此本轮将该清单移回盘点页，现行正文保持通用。

| 对象 | 负责什么 | 保存什么 |
| --- | --- | --- |
| 分组目录 | 按用途组织相关技能，方便查找和维护 | 若干独立 Skill 目录；分组本身不设置 SKILL.md |
| 独立 Skill | 说明触发条件，完成具体任务或一类方法工作 | 自己的 SKILL.md、所需脚本、资源与参考 |
| references | 为所属 Skill 提供按需读取的细节 | 方法说明、步骤、示例、约束与资料 |

其他独立 Skill 保留各自入口。仅当一种能力明确作为某个入口的内部步骤、由该入口组织使用时，才适合成为其参考材料；产品统一入口下的子方法是已有例子。科研、PyTorch、呈现等独立能力无需迁入 `find-methodology/references/`。

本人明确选择直接在 `.agents/skills/` 下按目录组织。方案因此采用普通分组目录，移除此前的 `plugins/`、`plugin.json` 和安装打包安排。2026-11-06 通过本机 Codex 的 `skills/list` 核对，已有嵌套入口 `.agents/skills/writing-pack/ai-writing-rules/SKILL.md` 被识别为 `repo` 范围且已启用，可沿用这种组织方式。

按本人要求，当前目录采用：2 个根层入口、4 个用途分组，共 15 个 Skill。通用方法和通用调研放在根层，其余技能按主要用途归组。本人追问产品管理的归属后，Jarvis 将 `product-management` 调整到 `engineering-pack`，组名说明为“产品、工程与协作”，覆盖从需求与产品决策到技术设计、开发协作和验证的交付过程。产品入口仍保留其定位、市场、增长等职责及内部参考。跨组使用通过现有入口组合，同一 Skill 的正文保留一处；目录归属不限制其适用领域。

以下为已实施的结构。下图省略各 Skill 内部已有的 `SKILL.md`、`references/`、`scripts/` 和 `assets/` 等文件：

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

覆盖范围为 13 个项目跟踪 Skill，以及 `research-starter-kit` 与 `langfuse` 两个本地安装。`find-methodology` 现由项目维护，用户级副本停用。两项本地安装及产品的隐藏参考库随目录迁移，继续由各自来源维护并保持忽略。其他用户级和 Codex 插件技能沿用原有维护位置。

四个 `*-pack/` 是普通分组目录，不设置 `SKILL.md`；每个技能目录保留自己的入口和所需资源。目录负责组织，各 Skill 继续通过自己的名称、触发描述和正文参与任务。跨组协作按任务需要在相关正文中说明，分组不另加总入口。

通用调研入口继续使用 `research`。现有职责涵盖查资料、核实事实、专题调研和方案比较，属于通用调研；`investigation` 在这里更容易引出事件调查、故障追因或取证的预期。将通用调研放在科研组外，并保留“调研分析”的中文标题，能够解释两者的职责差别。本轮保留其名称与根层位置。

目录分组有助于查找和维护；选用质量还取决于各 Skill 的触发描述、按需读取和步骤衔接。后续观察真实任务中的入口选择、必要产物和重复步骤，根据实际结果继续调整。

## 验证与本机启用

2026-11-06，重构已合入本地 `main`，目录与入口改动为 `72b4d4cc`，`cabc4621` 保留迁移后 `wiki-index` 的可执行权限。原始方法的 15 个文件完整保存在 `89fa3206`，可用于对照和恢复。

- 15 个 Skill 均通过元数据校验，入口中的 70 个本地链接全部可读；四个分组目录均无 `SKILL.md`。
- 本机 `skills/list` 强制刷新后，主工作区与任务工作树均发现 15 个本地入口，且全部启用。`find-methodology` 为 `repo` 范围；在 `/tmp` 查询时，`find-methodology` 和 PyTorch 均不出现。既有 PDF 用户级软链接更新到新目录，保留原作用域。
- 现有测试通过：Wiki 46 项、周期复盘 305 项、存储迁移 6 项、PDF 导出 7 项，共 364 项。PDF 测试复用本机缓存的 Markdown 解析依赖；另核对 `wiki-index` 可直接执行，主工作区导航与检索同步返回 `fresh=true`。
- 字体、实例配置、产品隐藏库和第三方安装均随目录迁移；两项第三方入口与资源的内容保持一致。主工作区的其他未提交修改通过合并保留，包含同时更新的 DATGS 记录与导航。

迁移时曾为已打开会话缓存的旧 Wiki Hook 命令保留本地软链接。本人随后指出旧目录仍在，2026-11-06 23:05 已清理主工作区与当前任务工作树中的链接及空目录。脚本统一位于 `.agents/skills/memory-pack/using-wiki/scripts/wiki_sync_hook.py`，仓库配置与模板使用该路径。旧 systemd 复盘服务的脚本路径也已更新并重新加载配置，服务保持 inactive。

上述检查覆盖技能发现、资源路径与脚本运行；方法组合的选用质量继续通过真实任务观察。

## Presentation Style 改名

按本人明确要求，将 `output-style` 的目录和技能 ID 改为 `presentation-style`，标题改为 `Presentation Style`，保留文字、图解、交互解释和旁白视频的既有职责。当前入口为 [SKILL.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md)，项目引用与跟踪规则同步更新。

本人进一步澄清，“不要耦合 LifeKernel”指通用 Skill 正文不出现该项目名，继续在当前仓库维护。本页为项目讨论记录；现行 find-methodology 与 Presentation Style 入口按该要求保持通用。

## 此前候选与判断变化

- 2026-10-22：本人希望把较多方法内化到 `find-methodology`；Jarvis 曾提出将调研、写作、解释、产品、科研入口归入统一入口，涉及产品参考库、科研手册、调用者与资源迁移。该候选未实施，详见[原始记录](git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/projects/lifekernel-skills-map.md)。
- 2026-11-06 早先：Jarvis 提出保留 10 个相关入口，将事实核查、横纵分析、双层解释正文分别归入调研或解释入口，并精简 Prompt、把方法库纳入 Git。本人追问实际变化、问题成因与更好的办法后，Jarvis 将建议缩为原位修改正文与触发边界，三处迁移暂缓。
- 随后本人指定四步讨论顺序，最终选择普通目录分组、独立 Skill 与通用方法组合，并要求开始实施。前两版可视化展示的是更早的候选，现行结构以本页与技能地图为准。
- 同日讨论分组时，Jarvis 曾按[插件格式](https://developers.openai.com/plugins/build/plugins)提出 `plugins/research-pack/`；本人明确采用 `.agents/skills/` 下的普通目录分组，当前方案据此更新。

先前候选的具体改动、真实请求验证场景和恢复安排保存在[本页上一版](git://lifekernel/36d882af/wiki/projects/lifekernel/methodology-consolidation-proposal.md)；安装与整理时间线见[技能历史](/semantic/entities/projects/lifekernel/skills-history.md)。
