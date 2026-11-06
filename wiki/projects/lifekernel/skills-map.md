---
type: Capability Map
title: LifeKernel 方法论与技能使用地图
description: 盘点13项方法、12个项目Skill及产品科研参考库，区分工作树、用户级与本地安装范围
tags: [lifekernel, methodology, skills, organization]
aliases: [方法论地图, 方法盘点, 方法库, 思考工具箱, 技能地图]
keywords: [苏格拉底式提问, 第一性原理, 本体论, 本体工程, 反向拆解, 跨领域借解, 经典问题, 横纵分析, 横纵分析法, 事实核查, 专家会诊, 双向钢人论证, 最小实验, 双层解释法, 天赋探索, 人生设计术]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-06T21:41:08+08:00
sources:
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
    resource: skills-history.md
    author: agent:jarvis
---

# LifeKernel 方法论与技能使用地图

2026-11-06，汤少坤明确按四步推进：盘点现有方法 → 确定存在的问题 → 重新确定 `find-methodology` 的定位 → 重构。本页完成第一步，按现有存放位置登记用途、输入、动作、产出与读取范围；[讨论页](methodology-consolidation-proposal.md)记录第二步的问题分析与第三步的定位、正文和目录草案，重构留在后续步骤。

盘点主体为 `find-methodology` 的 13 项正文，以及与本次讨论直接相关的 9 个任务入口。产品库的 77 项参考、科研入口的 17 篇手册链接按各自目录单列；工程专用与工具操作入口列在后部。方法条目、Skill 入口和参考文档采用各自的计数单位。

## 项目 Skill 总览（2026-11-06 补充）

`presentation-style` 原名 `output-style`，2026-11-06 按本人要求更名。此前的三组“与任务 Skill 配合”是示例。截图所示工作树原有 11 个项目 Skill，本轮按本人要求迁入 `pytorch-patterns` 后共 12 个；`write/` 是分类目录，其下的 Skill 是 `ai-writing-rules`。

| 用途 | 项目入口 |
| --- | --- |
| 调研与产品 | [research](../../../.agents/skills/research/SKILL.md)、[product-management](../../../.agents/skills/product-management/SKILL.md) |
| 写作与解释 | [ai-writing-rules](../../../.agents/skills/write/ai-writing-rules/SKILL.md)、[presentation-style](../../../.agents/skills/presentation-style/SKILL.md) |
| 设计与协作 | [write-technical-design](../../../.agents/skills/write-technical-design/SKILL.md)、[orchestrate-subagents](../../../.agents/skills/orchestrate-subagents/SKILL.md) |
| 记忆与复盘 | [using-wiki](../../../.agents/skills/using-wiki/SKILL.md)、[periodic-review](../../../.agents/skills/periodic-review/SKILL.md) |
| 文档读取与导出 | [read-local-documents](../../../.agents/skills/read-local-documents/SKILL.md)、[markdown-to-pdf](../../../.agents/skills/markdown-to-pdf/SKILL.md) |
| 专用工程 | [develop-dsh-plugins](../../../.agents/skills/develop-dsh-plugins/SKILL.md)、[pytorch-patterns](../../../.agents/skills/pytorch-patterns/SKILL.md) |

主工作区还另有 [research-starter-kit](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/research-starter-kit/SKILL.md) 和 [langfuse](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/langfuse/SKILL.md) 两项本地安装，未随 Git 复制到当前工作树。本机 `skills/list` 已核对这两个目录在主工作区可发现；当前会话是否可用仍以宿主清单为准。用户级和插件入口见后文。

PyTorch 的内容、来源和本轮作用域迁移统一见[安装记录](../../research/pytorch-engineering-skills/调研报告.md#改为-lifekernel-项目级启用同日)。

## find-methodology 当前保存的内容

当前 [SKILL.md](/home/Shaokun.Tang/.codex/skills/find-methodology/SKILL.md) 写明两项职责：任务开始时查看是否有适用方法；对话出现新的可复用方法时收录到 `references/` 并更新索引。已有场景表包含以下 13 项。入口同时要求篇幅和交互按实际需要调整。

正文在本机 `/home/Shaokun.Tang/.codex/skills/find-methodology/references/`。以下按原文件编号排列，全部已实读；表中动作、数量与产物来自当前正文。

| 编号与方法 | 输入 | 核心动作 | 当前正文要求的产出 |
| --- | --- | --- | --- |
| 01 [苏格拉底式提问](/home/Shaokun.Tang/.codex/skills/find-methodology/references/01-socratic-inquiry.md) | 具体困惑、事情经过、自己的理解和卡点 | 逐次提问，区分事实、解释、价值和目标；最多 6 问，信息足够时停止 | 准确的新问题、已知事实、待验假设、关键变量；确认新问题后再给判断与行动 |
| 02 [双层解释法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/02-two-layer-explanation.md) | 想理解的概念或问题 | 用生活例子解释，再用专业术语解释机制和边界 | 两层解释、术语对应、易错点及 3 个理解检查问题 |
| 03 [反向拆解](/home/Shaokun.Tang/.codex/skills/find-methodology/references/03-reverse-teardown.md) | 一个优秀成品，以及想从中学会什么 | 还原服务对象、目标、结构、关键选择和完成标准 | 3～5 条可复用规律、操作清单、一个小练习 |
| 04 [横纵分析法](/home/Shaokun.Tang/.codex/skills/find-methodology/references/04-horizontal-vertical-analysis.md) | 产品、公司、人物、技术、行业或事件 | 沿时间梳理演变，按共同维度比较同类，再推演 3 条未来路径 | 结论、时间线、对比表、分析、未来判断与待确认项；正文指定 10000～30000 字 |
| 05 [事实核查](/home/Shaokun.Tang/.codex/skills/find-methodology/references/05-fact-checking.md) | 一项说法、观点、数据、结论或方案 | 拆分事实、推论和价值判断；核实来源并审查假设、因果和替代解释 | 事实可信程度、关键推理漏洞、补强后的版本与结论适用程度 |
| 06 [专家会诊](/home/Shaokun.Tang/.codex/skills/find-methodology/references/06-expert-panel.md) | 问题、事实、目标与约束 | 选择 3 种互补专业视角，各自分析并相互质疑；正文要求避免编造真实人物观点 | 综合方案、成立条件、风险、退出条件与第一步 |
| 07 [第一性原理](/home/Shaokun.Tang/.codex/skills/find-methodology/references/07-first-principles.md) | 想解决的问题 | 区分基本事实、惯常假设、目标和资源约束，再推导路径 | 新路径、成立前提、验证第一步，以及原方案的表面修补部分 |
| 08 [跨领域借解](/home/Shaokun.Tang/.codex/skills/find-methodology/references/08-cross-domain-transfer.md) | 背景、当前做法、约束和卡点 | 抽象问题结构，从历史及至少 3 个远距领域寻找相似机制，核对迁移条件 | 3 种可借用机制、当前场景的解法与一个可逆实验 |
| 09 [双向钢人论证](/home/Shaokun.Tang/.codex/skills/find-methodology/references/09-two-sided-steelman.md) | 两个选项、目标和现实约束 | 比较双方最强理由、条件、收益、风险与反对意见；提出一个关键问题 | 找出分歧与关键变量，等回答后给明确判断、理由和行动 |
| 10 [用最小实验替代空想](/home/Shaokun.Tang/.codex/skills/find-methodology/references/10-minimum-experiment.md) | 正在纠结的选择或想法 | 找出 3 个待验假设，选一个设计低成本、可逆实验 | 具体动作、时间资源、观察指标、继续与停止条件、新信息和第一步 |
| 11 [挖掘隐藏天赋](/home/Shaokun.Tang/.codex/skills/find-methodology/references/11-hidden-talents.md) | 童年、成年工作生活、投入感和羡慕对象等经历 | 沿 4 条主线逐次追问，最多 10 个主问题；把优势判断连接到具体经历 | 约一万字的天赋使用说明书，包含经历依据、适用环境与 30 天实验 |
| 12 [人生设计术](/home/Shaokun.Tang/.codex/skills/find-methodology/references/12-life-design.md) | 当前生活状态、工作观、人生观和具体经历 | 经由位置、指南针、寻路、生成可能四阶段，讨论 6～9 个主问题 | 3 个五年人生版本、原型行动与 8000～12000 字设计蓝图 |
| 13 [本体论（本体工程）](/home/Shaokun.Tang/.codex/skills/find-methodology/references/13-ontology-engineering.md) | 领域、要回答的问题、现有术语或工程材料 | 按七步明确范围、复用模型、定义概念关系与约束、用实例检验 | 范围与能力问题、概念模型、关系约束、验证结果和待确认项；需要时映射到代码与存储 |

01～12 主要以可复制 Prompt 保存；13 同时包含用法说明、设计准则、工程映射、实例和示例 Prompt。13 项均为现有 `find-methodology` 的参考文件。

## 相关任务入口中已有的方法与流程

以下 9 个入口的正文已读。这里登记各入口当前组织的内容，保留其原名和独立输入产出。

| 当前入口 | 内部已有的方法或流程 | 主要输入 → 产出 |
| --- | --- | --- |
| [research](../../../.agents/skills/research/SKILL.md) | 事实查证；系统调研，包括初查、确定方向、深入分析、交叉检验和报告 | 待查问题、已有材料与用途 → 有来源的直接答复或调研报告 |
| [ai-writing-rules](../../../.agents/skills/write/ai-writing-rules/SKILL.md) | 起草、检测、改写三种模式；事实与语义核对、根因编辑、论证质量、变化说明 | 写作任务或原文、读者和证据 → 正文、质量缺口报告或改写稿 |
| [presentation-style](../../../.agents/skills/presentation-style/SKILL.md) | 按理解需要选择文本、图解、交互解释、旁白视频四种呈现；文本参考 ISO 24495-1 | 要说明的内容、受众及指定形式 → 相应解释产物 |
| [product-management](../../../.agents/skills/product-management/SKILL.md) | 常用任务路由及 77 项产品参考；含问题澄清、研究、战略、实验、PRD、路线图等 | 当前产品问题及资料 → 按所选子方法交付画布、分析、决策或产品文档 |
| [research-starter-kit](/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/research-starter-kit/SKILL.md) | 科研、论文写作、杂项三组手册目录，共 17 篇外部手册链接 | 具体科研或论文任务 → 对应手册与其指导的产物；手册正文需另读 |
| [write-technical-design](../../../.agents/skills/write-technical-design/SKILL.md) | 查已有实现 → 走通场景 → 定义结构与契约 → 对对象做减法 → 独立审阅与修订；引用写作规则 | 已明确需求、仓库、约束和目标读者 → HLD/LLD、设计取舍与审阅结论 |
| [orchestrate-subagents](../../../.agents/skills/orchestrate-subagents/SKILL.md) | 子智能体和独立会话两种协作模式；责任划分、信息筛选、跟进、验收 | 已授权任务、依赖和交付条件 → 分工、交接与经核验的整合结果 |
| [using-wiki](../../../.agents/skills/using-wiki/SKILL.md) | 检索原文、增删改时同步整理、区分当前与历史、按主题组织、维护索引 | 待回想的信息或有依据的新信息 → 可追溯记忆和检索入口 |
| [periodic-review](../../../.agents/skills/periodic-review/SKILL.md) | 读登记来源 → 恢复经历变化 → 形成解释 → 交流 → 记录与回看改进；日周月年四种尺度 | 时期、经历、既有判断与本人补充 → 变化解释、改进建议或复盘记录 |

科研入口存在于主工作区的本地安装中，未出现在本轮会话可用 Skill 清单中。产品的隐藏参考库也在主工作区核对；任务工作树未自动复制这些忽略安装目录。

### 产品参考库的现有目录

[完整 77 项目录](../../../.agents/skills/product-management/references/catalog.md)已经逐项核对本机文件存在，登记项与安装项一致。本轮核对目录和安装清单，子技能正文尚未逐项审读。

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

完整正文安装在 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/product-management/references/.library/skills/`。条目依照上游名称登记为“子技能”，其中包括分析框架、互动顾问、参考表和完整流程。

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
| 第一性原理 | [Jarvis 任务推进](../../../.codex/model-instructions/Jarvis.md#任务推进)中的常驻要求；方法库另有展开用的 Prompt |
| 寻找经典问题与已有解法 | 常驻任务推进已有要求；[学习记录](../../life/problem-solving-prompts.md)保存本人“我碰到的问题是什么经典问题的变体，并且有什么解法”的原话 |
| 借助领域专家视角 | [DARPA 学习记录](../darpa/learning-and-reflection.md)保存本人用相关领域专家视角思考问题的做法 |
| 向不熟悉背景的人说明变化 | [变化说明参考](../../../.agents/skills/write/ai-writing-rules/references/change-narratives.md)按实际差异形成主题，连接动作、机制与直接效果；[学习记录](../darpa/learning-and-reflection.md)保存个人体会 |
| 用可视化说明复杂状态 | [DARPA 学习记录](../darpa/learning-and-reflection.md)记录通过可视化说清不同状态的预期效果；相关制作流程位于 `presentation-style` |
| 持续加工和修订知识 | [DARPA 学习记录](../darpa/learning-and-reflection.md)保存个人理解；`using-wiki` 与复盘参考已有对应整理、回看做法 |
| 复用已有实现、按实际需要决定新增对象 | [开发协作规则](../../../.agents/development.md#工程判断)及技术设计 Skill 中已有相应工程判断要求 |

## 工程专用和工具入口的登记

本轮对以下工程专用入口核对了名称、用途描述与章节目录，正文和子参考尚未逐项审读：

| 当前入口 | 声明的用途 |
| --- | --- |
| [pytorch-patterns](../../../.agents/skills/pytorch-patterns/SKILL.md) | 模型、数据、训练、项目结构、实验配置、记录与恢复的工程模式；已迁为项目级，入口与本地引用已核验 |
| [frontend-design](/home/Shaokun.Tang/.codex/skills/frontend-design/SKILL.md) | 前端视觉设计与设计推敲 |
| [vercel-composition-patterns](/home/Shaokun.Tang/.codex/skills/composition-patterns/SKILL.md) | React 组件组合、复用 API 与组件结构 |
| [vercel-react-best-practices](/home/Shaokun.Tang/.codex/skills/react-best-practices/SKILL.md) | React 与 Next.js 性能实践 |
| [web-design-guidelines](/home/Shaokun.Tang/.codex/skills/web-design-guidelines/SKILL.md) | 界面规范、可访问性和用户体验审查 |
| [reverse-engineer-anything](/home/Shaokun.Tang/.codex/skills/reverse-engineer-anything/SKILL.md) | 以发布产物或运行证据开展逆向分析 |
| [develop-dsh-plugins](../../../.agents/skills/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件的开发、验证、安装与回退 |

当前会话另有以下专用操作入口，本轮按宿主清单登记：

- 文档和媒体：`read-local-documents`、`markdown-to-pdf`、`documents`、`pdf`、`presentations`、`spreadsheets`、`excel-live-control`、`imagegen`、`visualize`。
- 应用操作：`lark-suite`、Browser、Chrome、`use-musicli`。
- 技能、模板与环境：`skill-creator`、`skill-installer`、`template-creator`、`openai-docs`、`proxy-network-commands`、`organize-codex-task-titles`。

这些入口可能包含自己的操作方法；本页尚未把它们内部全部流程展开为方法条目。安装、退役和较早数量保留在[历史盘点](skills-history.md)。

## 第一步盘点范围

- 已实读 13 项方法正文、9 个相关任务入口，以及直接相关的学习记录、复盘分析与变化说明参考。
- 已核对产品 77 项目录与安装文件一一对应，科研目录含 17 篇手册链接。
- 已登记 7 个工程专用入口，以及当前会话的文档、媒体、应用和工具入口；读取深度按上述各节标注。
- 第一步交付时保留活动 Skill 的正文、名称、位置与安装；后续本人单独要求的 PyTorch 项目级迁移见上方补充，`find-methodology` 仍处于草案讨论。

[问题分析与重构讨论](methodology-consolidation-proposal.md)记录第二步问题判断和第三步定位草案，并保留前几轮候选及依据；后续依本人指定顺序进入重构。
