---
type: Capability Map
title: LifeKernel 方法论与技能使用地图
description: 现行16项Skill按2个根层入口与4个用途分组组织；find-methodology保留11项思考方法和2项专题流程
tags: [lifekernel, methodology, skills, organization]
aliases: [方法论地图, 方法盘点, 方法库, 思考工具箱, 技能地图]
keywords: [苏格拉底式提问, 第一性原理, 本体论, 本体工程, 反向拆解, 跨领域借解, 经典问题, 横纵分析, 横纵分析法, 事实核查, 专家会诊, 双向钢人论证, 最小实验, 双层解释法, 天赋探索, 人生设计术]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-06T22:40:48+08:00
sources:
  - id: skill-group-refactor-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 审阅目录与find-methodology正文后明确要求开始改
  - id: skill-group-refactor-verification-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 目录与资源迁移、13项方法改写、脚本回归及技能发现核验
  - id: presentation-style-rename-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 将output-style改为Presentation Style，通用Skill正文不出现项目名
  - id: project-skill-coverage-and-pytorch-scope-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 补全已有任务Skill，并将PyTorch从用户级迁到LifeKernel项目级
  - id: project-skill-discovery-20261106
    resource: command://codex/lifekernel-pytorch-skill-scope/2026-11-06
    author: agent:jarvis
    title: 核对项目文件与skills/list实际作用域
  - id: relationship-problems-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 盘点后进入第二步，确定方法和工作流关系中存在的问题
  - id: staged-inventory-request-20261106
    resource: conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90
    author: human:tang-shaokun
    title: 按盘点、确定问题、重新定位、重构四步推进，当前只做第一步
  - id: current-inventory-20261106
    resource: command://codex/lifekernel-methodology-organization/2026-11-06
    author: agent:jarvis
    title: 实读13项方法与相关任务入口，核对产品77项目录及本地文件、科研17篇手册链接和既有学习记录
  - id: methodology-consolidation-request-20261022
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: human:tang-shaokun
  - id: earlier-inventory
    resource: /semantic/entities/projects/lifekernel/skills-history.md
    author: agent:jarvis
---

# LifeKernel 方法论与技能使用地图

2026-11-06，按本人指定的“盘点 → 确定问题 → 重新定位 → 重构”完成方法与技能整理。现行结构保留独立 Skill 的触发与交付职责，`find-methodology` 负责通用方法选用、嵌入工作流和方法维护。[重构记录](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)保存问题依据、目录与验证范围。

## 项目 Skill 总览（2026-11-06 补充）

当前维护 16 个独立入口：14 个随项目 Git 管理，`research-starter-kit` 与 `langfuse` 两个第三方安装保持本地维护。四个分组目录不设 `SKILL.md`，技能可以跨组组合使用。

中文表达审查优先使用 `chinese-pos-expression-audit`。`ai-writing-rules`、`presentation-style` 和 `document-to-markdown` 需点名调用。

| 位置与用途 | 项目入口 |
| --- | --- |
| 根层：通用方法与调研 | [find-methodology](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/SKILL.md)、[research](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/SKILL.md) |
| research-pack：科研 | [research-starter-kit](../../../.agents/skills/research-pack/research-starter-kit/SKILL.md)、[pytorch-patterns](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research-pack/pytorch-patterns/SKILL.md) |
| writing-pack：表达与文档 | [chinese-pos-expression-audit](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/chinese-pos-expression-audit/SKILL.md)、[ai-writing-rules](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md)、[presentation-style](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md)、[document-to-markdown](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/document-to-markdown/SKILL.md)、[markdown-to-pdf](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/markdown-to-pdf/SKILL.md) |
| engineering-pack：产品、工程与协作 | [product-management](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/SKILL.md)、[write-technical-design](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/write-technical-design/SKILL.md)、[orchestrate-subagents](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/orchestrate-subagents/SKILL.md)、[develop-dsh-plugins](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/develop-dsh-plugins/SKILL.md)、[langfuse](../../../.agents/skills/engineering-pack/langfuse/SKILL.md) |
| memory-pack：记忆与复盘 | [using-wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md)、[periodic-review](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/SKILL.md) |

`find-methodology` 已由用户级迁入项目，`research` 保持名称与通用调研职责。`presentation-style` 原名 `output-style`。两项本地第三方安装随目录迁移，新的工作树需要另行准备；当前任务工作树已复制入口和资源用于验证。产品隐藏参考库继续保持固定版本、本地安装和独立许可边界。

PyTorch 的来源和同日项目级迁移见[安装记录](/semantic/concepts/ml/pytorch-engineering.md#改为-lifekernel-项目级启用同日)。其他用户级和插件入口保持原有作用域，见后文。

## find-methodology 当前保存的内容

当前 [SKILL.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/SKILL.md)按具体问题选择方法，并明确方法产出如何交回当前任务。参考正文写清适用问题、输入、核心动作、独立使用、嵌入范围、产出和完成条件；篇幅、轮次和案例数量服从任务需要。

### 11 项可组合方法

| 当前需要 | 方法 | 交给当前任务的结果 |
| --- | --- | --- |
| 澄清困惑与卡点 | [苏格拉底式提问](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/01-socratic-inquiry.md) | 准确的问题、已知事实与待验假设 |
| 兼顾通俗理解与专业深度 | [双层解释](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/02-two-layer-explanation.md) | 两层解释、术语对应与适用边界 |
| 从优秀成品学习做法 | [反向拆解](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/03-reverse-teardown.md) | 关键选择、成立条件与可复用做法 |
| 理解演变并比较同类 | [横纵分析](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/04-horizontal-vertical-analysis.md) | 时间线、共同比较维度与变化解释 |
| 检查说法和推理 | [事实核查](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/05-fact-checking.md) | 事实依据、推理缺口与结论边界 |
| 综合不同专业视角 | [专家会诊](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/06-expert-panel.md) | 互补分析、关键分歧与综合判断 |
| 从基本事实重新推导 | [第一性原理](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/07-first-principles.md) | 基本约束、可变假设与可行路径 |
| 借用其他领域的解法 | [跨领域借解](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/08-cross-domain-transfer.md) | 可迁移机制、适用条件与验证办法 |
| 公平比较两个选择 | [双向钢人论证](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/09-two-sided-steelman.md) | 双方最强理由、成立条件与取舍判断 |
| 用行动减少不确定性 | [最小实验](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/10-minimum-experiment.md) | 关键假设、实验动作、指标与停止条件 |
| 梳理概念和关系 | [本体工程](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/13-ontology-engineering.md) | 概念、关系、约束与实例检验结果 |

### 2 项专题流程

| 当前需要 | 流程 | 主要产出 |
| --- | --- | --- |
| 探索个人优势与适用环境 | [天赋探索](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/11-hidden-talents.md) | 基于经历的优势假设与验证行动 |
| 探索未来生活与职业方向 | [人生设计](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/find-methodology/references/12-life-design.md) | 生活方向、备选方案与原型行动 |

原始 Prompt 与旧字数、轮次要求保存在[重构前版本](git://lifekernel/89fa3206/.agents/skills/find-methodology/SKILL.md)及该提交的 references 中，可按需对照；当前方法以项目内正文为准。

## 相关任务入口中已有的方法与流程

以下 9 个入口的正文已读。这里登记各入口当前组织的内容，保留其原名和独立输入产出。

| 当前入口 | 内部已有的方法或流程 | 主要输入 → 产出 |
| --- | --- | --- |
| [research](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/SKILL.md) | 事实查证；系统调研，包括初查、确定方向、深入分析、交叉检验和报告 | 待查问题、已有材料与用途 → 有来源的直接答复或调研报告 |
| [chinese-pos-expression-audit](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/chinese-pos-expression-audit/SKILL.md) | 中文表达审查，按需回查六课 | 中文句段 → 搭配判断与局部改法 |
| [ai-writing-rules](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md) | 起草、检测、改写三种模式；事实与语义核对、根因编辑、论证质量、变化说明 | 写作任务或原文、读者和证据 → 正文、质量缺口报告或改写稿 |
| [presentation-style](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md) | 按理解需要选择文本、图解、交互解释、旁白视频四种呈现；文本参考 ISO 24495-1 | 要说明的内容、受众及指定形式 → 相应解释产物 |
| [product-management](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/SKILL.md) | 常用任务路由及 77 项产品参考；含问题澄清、研究、战略、实验、PRD、路线图等 | 当前产品问题及资料 → 按所选子方法交付画布、分析、决策或产品文档 |
| [research-starter-kit](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/research-pack/research-starter-kit/SKILL.md) | 科研、论文写作、杂项三组手册目录，共 17 篇外部手册链接 | 具体科研或论文任务 → 对应手册与其指导的产物；手册正文需另读 |
| [write-technical-design](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/write-technical-design/SKILL.md) | 查已有实现 → 走通场景 → 定义结构与契约 → 对对象做减法 → 独立审阅与修订；引用写作规则 | 已明确需求、仓库、约束和目标读者 → HLD/LLD、设计取舍与审阅结论 |
| [orchestrate-subagents](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/orchestrate-subagents/SKILL.md) | 子智能体和独立会话两种协作模式；责任划分、信息筛选、跟进、验收 | 已授权任务、依赖和交付条件 → 分工、交接与经核验的整合结果 |
| [using-wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md) | 检索原文、增删改时同步整理、区分当前与历史、按主题组织、维护索引 | 待回想的信息或有依据的新信息 → 可追溯记忆和检索入口 |
| [periodic-review](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/SKILL.md) | 读登记来源 → 恢复经历变化 → 形成解释 → 交流 → 记录与回看改进；日周月年四种尺度 | 时期、经历、既有判断与本人补充 → 变化解释、改进建议或复盘记录 |

第一步盘点时，科研入口与产品隐藏参考库仅在主工作区核对。实施重构时已复制到任务工作树验证，两者继续遵循本地安装边界。科研外部手册的读取深度沿用下文说明。

### 产品参考库的现有目录

[完整 77 项目录](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/references/catalog.md)已经逐项核对本机文件存在，登记项与安装项一致。本轮核对目录和安装清单，子技能正文尚未逐项审读。

| 现有目录分组 | 条目数 | 目录中的例子 |
| --- | ---: | --- |
| 需求与问题 | 8 | 问题框定画布、Jobs to be Done、Lean UX、机会方案树 |
| 用户研究 | 5 | 访谈准备、产品发现、用户旅程、用户声音提取 |
| 定位与战略 | 9 | 定位声明、Ansoff、五力、SWOT、PESTEL、TAM/SAM/SOM |
| 优先级、路线图与实验 | 7 | 优先级选择、路线图、需求假设、功能投资、低成本验证 |
| PRD 与交付拆分 | 6 | PRD、Epic 拆解、用户故事、故事地图和故事拆分 |
| 市场与竞争情报 | 12 | 公司研究、市场格局、竞品快照、竞争分析、定价追踪 |
| 利益相关方与讨论 | 4 | 相关方识别、映射、沟通与讨论组织 |
| 增长、定价与财务 | 7 | 获客渠道、业务健康、定价财务影响、SaaS 指标 |
| AI 产品 | 4 | AI 构想画布、准备度、上下文设计、编排顾问 |
| 产品生命周期与退出 | 8 | 生命周期策略、退出准备度、流程、沟通与内部准备 |
| PM 职业发展 | 5 | 产品判断面试、视角跨度、总监与高管准备度、入职规划 |
| PM 方法沉淀 | 2 | PM Skill 创建、方法材料整理工作流 |

完整正文安装在 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/engineering-pack/product-management/references/.library/skills/`。条目依照上游名称登记为“子技能”，其中包括分析框架、互动顾问、参考表和完整流程。

### 科研手册的现有目录

核对范围为本地入口的链接标题和分组；以下 17 篇外部正文尚未在本轮访问。

| 现有分组 | 条目数 | 入口登记的手册 |
| --- | ---: | --- |
| 如何做科研 | 6 | 找论文、读论文、想 Idea、学术汇报、高效 Meeting、研究习惯 |
| 如何写论文 | 8 | 论文画图、Abstract、Introduction、Related Works、Methods、Experiments、Reference、Rebuttal |
| 杂项 | 3 | 学术会议参会、奖学金、AI 辅助科研 |

## 已在常驻指令或学习记录中出现的做法

这些记录与上面的条目可能指向同一做法，按实际保存位置登记：

| 已有做法 | 当前记录位置与内容 |
| --- | --- |
| 第一性原理 | [Jarvis 任务推进](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md#任务推进)中的常驻要求；方法库另有适用条件与展开步骤 |
| 寻找经典问题与已有解法 | 常驻任务推进已有要求；[学习记录](/semantic/entities/life/problem-solving-prompts.md)保存本人“我碰到的问题是什么经典问题的变体，并且有什么解法”的原话 |
| 借助领域专家视角 | [DARPA 学习记录](/semantic/entities/projects/darpa/learning-and-reflection.md)保存本人用相关领域专家视角思考问题的做法 |
| 向不熟悉背景的人说明变化 | [变化说明参考](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/references/change-narratives.md)按实际差异形成主题，连接动作、机制与直接效果；[学习记录](/semantic/entities/projects/darpa/learning-and-reflection.md)保存个人体会 |
| 用可视化说明复杂状态 | [DARPA 学习记录](/semantic/entities/projects/darpa/learning-and-reflection.md)记录通过可视化说清不同状态的预期效果；相关制作流程位于 `presentation-style` |
| 持续加工和修订知识 | [DARPA 学习记录](/semantic/entities/projects/darpa/learning-and-reflection.md)保存个人理解；`using-wiki` 与复盘参考已有对应整理、回看做法 |
| 复用已有实现、按实际需要决定新增对象 | [通用开发协作原则](/semantic/entities/projects/development.md#5-工程克制与-worktree-回收)及技术设计 Skill 中已有相应工程判断要求 |

## 工程专用和工具入口的登记

本轮对以下工程专用入口核对了名称、用途描述与章节目录，正文和子参考尚未逐项审读：

| 当前入口 | 声明的用途 |
| --- | --- |
| [pytorch-patterns](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research-pack/pytorch-patterns/SKILL.md) | 模型、数据、训练、项目结构、实验配置、记录与恢复的工程模式；已迁为项目级，入口与本地引用已核验 |
| [frontend-design](/home/Shaokun.Tang/.codex/skills/frontend-design/SKILL.md) | 前端视觉设计与设计推敲 |
| [vercel-composition-patterns](/home/Shaokun.Tang/.codex/skills/composition-patterns/SKILL.md) | React 组件组合、复用 API 与组件结构 |
| [vercel-react-best-practices](/home/Shaokun.Tang/.codex/skills/react-best-practices/SKILL.md) | React 与 Next.js 性能实践 |
| [web-design-guidelines](/home/Shaokun.Tang/.codex/skills/web-design-guidelines/SKILL.md) | 界面规范、可访问性和用户体验审查 |
| [reverse-engineer-anything](/home/Shaokun.Tang/.codex/skills/reverse-engineer-anything/SKILL.md) | 以发布产物或运行证据开展逆向分析 |
| [develop-dsh-plugins](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件的开发、验证、安装与回退 |

当前会话另有以下专用操作入口，本轮按宿主清单登记：

- 文档和媒体：`document-to-markdown`、`markdown-to-pdf`、`documents`、`pdf`、`presentations`、`spreadsheets`、`excel-live-control`、`imagegen`、`visualize`。
- 应用操作：`lark-suite`、Browser、Chrome、`use-musicli`。
- 技能、模板与环境：`skill-creator`、`skill-installer`、`template-creator`、`openai-docs`、`proxy-network-commands`、`organize-codex-task-titles`。

这些入口可能包含自己的操作方法；本页尚未把它们内部全部流程展开为方法条目。安装、退役和较早数量保留在[历史盘点](/semantic/entities/projects/lifekernel/skills-history.md)。

## 第一步盘点范围

- 已实读 13 项方法正文、9 个相关任务入口，以及直接相关的学习记录、复盘分析与变化说明参考。
- 已核对产品 77 项目录与安装文件一一对应，科研目录含 17 篇手册链接。
- 已登记 7 个工程专用入口，以及当前会话的文档、媒体、应用和工具入口；读取深度按上述各节标注。
- 第一步交付时保留活动 Skill 的正文、名称、位置与安装；后续本人单独要求的 PyTorch 项目级迁移见上方补充，本轮随后经本人明确要求进入重构，现行结构见本页前部。

[重构记录](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)保留问题判断、已实施定位及前几轮候选的变化。
