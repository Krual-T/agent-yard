---
type: Capability Map
title: LifeKernel 技能地图与整理建议
description: 按用途定位现行能力入口，保留历史盘点、安装记录和待批准的方法归并方案
tags: [lifekernel, skills, organization]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-28T13:09:23+08:00
sources:
  - id: official-browser-migration-20261028
    resource: conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a
    author: human:tang-shaokun
  - id: orchestration-modes-20261028
    resource: conversation://codex/01a17e0d-6fef-7ec0-94f7-31864b79cdae
    author: human:tang-shaokun
    title: 确认共用委派原则、区分子智能体和独立会话操作，并用具体 bad case 与好示例指导信息筛选
  - id: current-session-inventory-20261026
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: agent:jarvis
  - id: methodology-consolidation-request-20261022
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: human:tang-shaokun
  - id: methodology-consolidation-inspection-20261022
    resource: command://codex/lifekernel-skills-consolidation/2026-10-22
    author: agent:jarvis
  - id: official-skill-discovery-20261022
    resource: https://learn.chatgpt.com/docs/build-skills
    author: OpenAI
  - id: owner-request
    resource: conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e
    author: human:tang-shaokun
  - id: local-inspection
    resource: command://codex/lifekernel-skills-inventory/2026-10-17
    author: agent:jarvis
  - id: product-management-installation
    resource: product-management-skills.md
    author: agent:jarvis
  - id: frontend-installation
    resource: frontend-development-skills.md
    author: agent:jarvis
  - id: feishu-cleanup-request
    resource: conversation://codex/01a14ec4-4f06-7251-945a-75602bef51c6
    author: human:tang-shaokun
  - id: feishu-version-inspection
    resource: command://lark-cli/2026-10-18-embedded-skills-comparison
    author: agent:jarvis
  - id: feishu-routing-release
    resource: git:8ec0818
    author: agent:jarvis
  - id: feishu-single-entry-requirement
    resource: conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207
    author: human:tang-shaokun
  - id: official-suite-layout
    resource: https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/layout.go
  - id: official-skills-update
    resource: https://github.com/larksuite/cli/blob/v1.0.98/cmd/update/update.go
  - id: suite-installation-check
    resource: command://codex/lifekernel-lark-suite/2026-10-19
    author: agent:jarvis
  - id: langfuse-skill-upstream
    resource: https://github.com/langfuse/skills/tree/127253d0e26dfa77fb6d732d1b70c36625581eb4/skills/langfuse
  - id: langfuse-skill-installation-check
    resource: command://codex/lifekernel-langfuse-skill/2026-10-21
    author: agent:jarvis
---

# LifeKernel 技能地图与整理建议

## 现行入口与待处理事项

截至 2026-11-06，日常按任务用途从下方入口开始，准确可用名称以当前宿主提供的清单为准：

- 记忆与复盘：`using-wiki`、`periodic-review`；前者维护知识与检索，后者复用 Wiki 并按缺口回查经历。
- 调研、写作与解释：`research`、`ai-writing-rules`、`output-style`；分别负责查证分析、文本质量和解释形式。`find-methodology` 提供按需读取的方法参考。
- 产品与工程方案：`product-management`、`write-technical-design`、`orchestrate-subagents`；按需求决策、技术设计和协作执行各自取用。
- 外部应用：飞书使用官方 `lark-suite`；浏览器使用当前宿主提供的官方 Browser 或 Chrome 入口。Kimi WebBridge 已于 2026-10-28 退役。
- 办公文件：纯文本提取使用 `read-local-documents`；创建、编辑及版式核验使用对应的 Word、PDF、PPT 或表格技能；个人正式文稿排版使用 `markdown-to-pdf`。

10 月 22 日的五项方法入口合并方案仍是待批准候选。本次整理更新导航和历史分工，保留现有技能 ID、调用方式与安装位置。以下数量均对应各自盘点日期。

## 历史背景

2026-10-17，汤少坤在完成产品经理技能分层后，提出仓库技能较多、感觉混乱，希望梳理。以下地图保留当日盘点；飞书在 10 月 18 日清理旧副本，10 月 19 日按本人要求切换为官方 `lark-suite`，删除自有 hub。其他整理建议仍是 Jarvis 的判断，尚未作为新的技能规则实施。

2026-10-22，汤少坤再次表示累计的 Skill 仍然有些乱，尤其认为许多 Skill 可以内化到 `find-methodology`。这是本人当前的整理意向，尚未批准具体迁移范围。[本人陈述](conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e)

Jarvis 当前建议：把 `research`、`ai-writing-rules`、`output-style`、`product-management`、`research-starter-kit` 收进一个按需读取的方法入口，保留各自的方法边界；`write-technical-design` 及工具操作、个人数据工作流本轮独立保留。具体方案见下节，活动 Skill 尚未迁移。此前“有独立用途就保留独立入口”的建议收窄：用途可以在同一个入口下分组保留，独立入口是否必要还要看触发、依赖和维护方式。

来源与维护记录继续保留。飞书已采用官方单入口，新增与更新由官方更新流程纳入；更新时效见下文。`evolve-life-kernel` 已于 2026-10-19 按本人要求退役，依据见[效果评估与退役记录](lifekernel-evolution-effectiveness.md)。

2026-10-28，按本人要求卸载 Kimi WebBridge，真实浏览器入口迁至 OpenAI 官方扩展；当前配置、验证结果与恢复位置见[设备与访问](../infrastructure/devices-and-access.md#本机浏览器自动化)。下方 10 月 26 日的数量和 Kimi 条目保留为卸载前的历史盘点。

## 2026-10-28：协作编排的两种模式

按本人确认的方向，[协作编排](../../.agents/skills/orchestrate-subagents/SKILL.md)扩展为子智能体与 Codex 独立会话两种模式；本轮保留 `orchestrate-subagents` 技能 ID。委派信息筛选、权限、分工和验收共用；两种模式的操作与跟进方式分别按需读取，另附 DATGS 交接的 bad case、好示例及完整改写。

独立会话模式要求主控先读最新进展、只补充本次增量、协调阻塞并验收成果，持续跟进按实际宿主能力安排。具体规则以 Skill 为准；以下 10 月 26 日清单保留为当时的盘点。

## 2026-10-26：当日会话的 35 个 Skill

本轮以会话实际提供的 Skill 清单为范围，逐一核对了 35 个入口文件均可读。按正文实际维护位置计数：LifeKernel 13 个、用户全局 9 个、插件 9 个、系统内置 4 个。`markdown-to-pdf` 的全局路径链接到 LifeKernel，仅计一次；这里没有把磁盘上可能存在但未提供给本会话的内容算作可用 Skill，也没有宣称各外部服务均已连通。

独立入口之外，本地还核对到 `find-methodology` 的 13 份方法文档、产品库的 77 个子技能，以及飞书的 28 份业务指南。它们由各自入口按需读取，不额外计入 35 个入口。

### 按用途查看

表中插件入口用短名称展示；完整调用名称以当前宿主的技能选择器为准。分类用于查找，尚未改变目录、触发或调用关系。

| 用途 | Skill | 负责什么 | 维护位置 |
| --- | --- | --- | --- |
| 思考、调研与产品 | `find-methodology` | 按问题选择思考方法，维护 13 项方法参考 | 用户全局 |
| 思考、调研与产品 | [research](../../.agents/skills/research/SKILL.md) | 事实查证、专题调研、现状梳理与方案比较 | LifeKernel |
| 思考、调研与产品 | [product-management](../../.agents/skills/product-management/SKILL.md) | 需求、用户研究、PRD、优先级、路线图；按需读取 77 个子技能 | LifeKernel |
| 思考、调研与产品 | [research-starter-kit](../../.agents/skills/research-starter-kit/SKILL.md) | 科研入门、找读论文、Idea、论文写作与 Rebuttal 的手册导航 | LifeKernel |
| 写作与解释 | [ai-writing-rules](../../.agents/skills/write/ai-writing-rules/SKILL.md) | 起草、审计、改写；维护事实、语义、论证与声线 | LifeKernel |
| 写作与解释 | [output-style](../../.agents/skills/output-style/SKILL.md) | 选择文字、图解、交互或视频来解释问题，并指导制作与验证 | LifeKernel |
| 个人记忆与复盘 | [using-wiki](../../.agents/skills/using-wiki/SKILL.md) | 长期和短期记忆的检索、保存、整理与导航同步 | LifeKernel |
| 个人记忆与复盘 | [periodic-review](../../.agents/skills/periodic-review/SKILL.md) | 按登记信源准备并完成日、周、月、年复盘 | LifeKernel |
| 工程协作与分析 | [write-technical-design](../../.agents/skills/write-technical-design/SKILL.md) | 编写与审阅 HLD/LLD，核实仓库复用并安排独立裁决 | LifeKernel |
| 工程协作与分析 | [orchestrate-subagents](../../.agents/skills/orchestrate-subagents/SKILL.md) | 判断委派价值，安排子智能体分工、监督与结果整合 | LifeKernel |
| 工程协作与分析 | [develop-dsh-plugins](../../.agents/skills/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件开发、构建、安装、升级与回退 | LifeKernel |
| 工程协作与分析 | [langfuse](../../.agents/skills/langfuse/SKILL.md) | AI 工程的追踪、观测、数据集、实验、评测及相关文档 | LifeKernel |
| 工程协作与分析 | `reverse-engineer-anything` | 安装包、二进制、Electron/JavaScript、固件等产物的逆向分析 | 用户全局 |
| 前端开发 | `frontend-design` | 网页和 UI 的视觉方向、排版、布局与风格 | 用户全局 |
| 前端开发 | `vercel-composition-patterns` | React 组件组合、状态共享与组件 API 设计 | 用户全局 |
| 前端开发 | `vercel-react-best-practices` | React/Next.js 数据获取、渲染与性能优化 | 用户全局 |
| 前端开发 | `web-design-guidelines` | 检查界面可用性、无障碍及 Web 设计规范 | 用户全局 |
| 文件与办公 | `documents` | 创建、修改和审阅 Word/文档产物，渲染检查版式 | 插件 |
| 文件与办公 | `pdf` | 读取、制作、编辑并检查 PDF 和表单版式 | 插件 |
| 文件与办公 | `presentations` | 读取、制作与编辑 PowerPoint/Google Slides 演示文稿 | 插件 |
| 文件与办公 | `spreadsheets` | 处理表格文件或 Google Sheets 的公式、数据、图表与格式 | 插件 |
| 文件与办公 | `excel-live-control` | 通过已连接会话操作正在打开的 Excel 工作簿 | 插件 |
| 文件与办公 | [read-local-documents](../../.agents/skills/read-local-documents/SKILL.md) | 把本地办公文件、文本型 PDF 等转成可读 Markdown | LifeKernel |
| 文件与办公 | [markdown-to-pdf](../../.agents/skills/markdown-to-pdf/SKILL.md) | 按个人中文正式文稿格式将 Markdown 导出 PDF | LifeKernel |
| 图像与可视化 | `imagegen` | 生成和编辑位图、插画、照片、透明背景素材等 | 系统 |
| 图像与可视化 | `visualize` | 在对话中制作交互图示、模拟和可视化工具 | 插件 |
| 外部应用与浏览器 | `lark-suite` | 飞书文档、任务、日历、消息、表格等业务的统一入口 | 用户全局 |
| 外部应用与浏览器 | `control-in-app-browser` | 通过 Browser 集成浏览、操作页面与做网页测试 | 插件 |
| 外部应用与浏览器 | `kimi-webbridge` | 通过本地 WebBridge 操作用户真实浏览器及其已登录页面 | 用户全局 |
| 技能与环境管理 | `skill-creator` | 创建、修改和验证 Skill 的职责、指令及配套资源 | 系统 |
| 技能与环境管理 | `skill-installer` | 从目录或 GitHub 安装 Skill | 系统 |
| 技能与环境管理 | `template-creator` | 把参考产物整理成可复用的个人模板 Skill | 插件 |
| 技能与环境管理 | `openai-docs` | 查阅 OpenAI、Codex、ChatGPT 和 API 的官方使用说明 | 系统 |
| 技能与环境管理 | `proxy-network-commands` | 外网 shell 命令的直连检查、代理选择与连接故障处理 | 用户全局 |
| 技能与环境管理 | `organize-codex-task-titles` | 按项目约定维护 Codex 对话标题 | 插件 |

### 当日观察到的重叠与分工

- **思考、调研与表达**：`find-methodology` 已有事实核查、横纵分析、双层解释，与 `research` 和 `output-style` 存在直接重叠；此前五项内化方案仍是候选。`ai-writing-rules` 负责文字内容质量，`output-style` 负责解释方式，`visualize` 负责宿主中的交互可视化产物。
- **文件读取与文件制作**：`read-local-documents` 适合文字提取、摘要和检索；Word、PDF、PPT 与表格技能分别处理格式、编辑、公式和视觉验证。`markdown-to-pdf` 保存本人的指定排版，`excel-live-control` 面向已打开的 Excel 会话。
- **浏览器入口**：当前使用官方 Browser 集成连接真实 Chrome，连接方式以[设备与访问](../infrastructure/devices-and-access.md#本机浏览器自动化)为准；Kimi 已于 2026-10-28 退役。
- **前端四项**：分别负责视觉设计、组件结构、性能和界面规范检查，可同时服务同一任务的不同部分。是否进一步收成一个前端入口，需结合实际触发与维护来源另行判断。
- **技能作者工具**：`skill-creator` 处理通用 Skill，`template-creator` 从参考产物提炼可复用模板，`skill-installer` 负责安装已有 Skill，三者产出不同。

2026-10-22 的五项合并方案尚未执行，`find-methodology` 仍维持 13 项方法入口。本轮只更新能力地图，尚未迁移、撤下或改写任何活动 Skill。逆向分析 `reverse-engineer-anything` 已出现在本轮会话清单中；这里只记录当前可用入口，不推断其安装日期或运行环境健康。

## 2026-10-22：方法入口合并方案（待批准）

### 已核实的问题

- 当前 `find-methodology` 有 13 项方法，前 12 项主要是可复制的完整 Prompt，第 13 项是较完整的方法说明。它同时包含通用思考、调研、解释和个人探索，已经具备方法库的用途。
- 现有“事实核查”与 `research` 的查证分支重叠；“横纵分析法”可作为系统调研的可选分析方法；“双层解释法”可归到解释分支。新增内容应合入这些位置，避免并列保留两份通用规则。
- 部分收藏 Prompt 规定了固定篇幅、数量或问答过程，例如横纵分析默认 10000～30000 字、天赋探索默认约一万字。迁为日常执行方法时，应保留有效机制，按用户用途决定篇幅、提问和输出。
- Codex 先读取 Skill 名称和描述，选择后才加载正文。减少入口可以缩短候选清单，但将所有正文一次性加载会抵消收益；本次目标同时包含减少入口和保持按需读取。[官方说明](https://learn.chatgpt.com/docs/build-skills)

### 具体去向

以下是 Jarvis 的建议，尚未生效。五个旧入口撤下后，其名称可保留为文本检索别名；别名不等于仍有原生 `$skill-name` 菜单入口。

| 现有入口 | 合并后的内容 | 必须保留的行为或资源 |
| --- | --- | --- |
| [research](../../.agents/skills/research/SKILL.md) | 事实核查、系统调研；横纵分析作为可选方法 | 事实与推断区分、时效、来源核验；报告和原始附件按目标项目规则放置 |
| [ai-writing-rules](../../.agents/skills/write/ai-writing-rules/SKILL.md) | 写作、审计、改写与工作变化说明 | 事实和语义忠实、领域 profile、只审不改的边界；具体模式按需读取 |
| [output-style](../../.agents/skills/output-style/SKILL.md) | 文字、图解、交互、旁白视频的选择与制作方法 | 用户指定形式、视觉与音频验证、可编辑源文件、工具能力与授权边界；保留现有标准材料、图和署名 |
| [product-management](../../.agents/skills/product-management/SKILL.md) | 产品方法分组，入口与目录迁入 | 77 项隐藏参考库及来源、许可和相对路径；按具体产品问题选方法；需求明确后转技术设计 |
| [research-starter-kit](../../.agents/skills/research-starter-kit/SKILL.md) | 科研与论文写作的外部手册索引 | 找论文、读论文、Idea、汇报、各章节与 Rebuttal 的映射；通过飞书入口读取所需原文。本次未核验远端手册内容及可访问性 |

`write-technical-design` 本轮保留独立入口：它连接命名 `technical_design_reviewer`、默认独立审阅和明确的设计交付契约。其通用写作引用改指新位置即可，不复制设计工作流。这个选择用于缩小首轮迁移范围，并不表示技术设计方法在结构上不能归入方法库。

`using-wiki`、`periodic-review`、`orchestrate-subagents`、飞书、浏览器、Langfuse、文件处理和 DSH 开发等继续承担各自的实际执行任务。系统、插件及前端上游技能本轮由原来源维护。

### find-methodology 的入口草案

入口保留现有名称，描述改为：

> 按当前问题选择解题、调研、产品、科研、写作与解释方法；用于需要澄清、分析、决策或组织表达的任务，以及收录新方法。

入口只交代选择规则与下表，不内嵌全部正文：

> 从用户目标和当前障碍选择最具体的方法，先复用已知事实和约束。方法已经明确时直接进入对应正文；简单任务无需展开完整流程。只读取当前需要的分支，执行中出现新的实际依赖再补读。方法规定的例子、篇幅和步骤应按任务使用；用户当前要求与目标项目约定优先。

| 当前需要 | 分组与内容 |
| --- | --- |
| 说清问题、拆假设、建模或借鉴解法 | 解题：苏格拉底式提问、第一性原理、本体工程、反向拆解、经典问题与跨领域借解 |
| 核查说法、研究对象或比较资料 | 调研：事实核查、系统调研、可选横纵分析 |
| 比较选项、引入互补视角或验证假设 | 决策：双向钢人论证、专家视角、最小实验 |
| 需求、用户研究、PRD、优先级或路线图 | 产品：常用方法直达，其余查现有分类目录 |
| 找论文、读论文、研究构思、学术汇报或论文写作 | 科研：按任务定位外部手册并读取原文 |
| 起草、审稿、改写或解释机制 | 表达：写作质量、变化说明、双层解释和呈现形式；图解、交互、视频按所需方式进入 |
| 探索个人优势或未来方向 | 个人探索：天赋探索、人生设计 |

刚学到的“当前问题是什么经典问题的变体”并入现有跨领域借解：先看结构映射、关键差异和解法前提，再选可验证的动作。本人学习经历的唯一记录仍在[解题 Prompt 学习记录](../life/problem-solving-prompts.md)，不重复保存。

### 文件与调用迁移

- 自有方法拟统一维护于 LifeKernel 的 `.agents/skills/find-methodology/`，纳入 Git；保留现有全局访问路径作为同一实现的链接。启用前检查实际发现结果，确保没有同名重复入口。合并后沿用 find-methodology 的全局可用范围，项目数据、报告位置和权限仍按任务所在项目处理。
- 各分支采用普通方法文档及资源目录，正文保留一份。产品上游库继续使用隐藏的 `.library/`，保持相对目录、固定版本、署名与许可证，不把 77 个上游 `SKILL.md` 暴露为顶层入口。科研安装目录含独立 Git 仓库，先保存可恢复的原安装，再处理入口，不能直接删除。
- 已发现的调用者包括 `write-technical-design/SKILL.md`、周期复盘的 `instance-day-automation.md` 和 `instance-automation.md`，需更新写作入口与变化说明链接。旧名称的显式调用需要迁移；若仍有依赖旧名称的实际消费者，则完成相应迁移后再撤下旧入口。
- 当前 `output-style/references/level-1-text.md` 有任务开始前的未提交修改，本次只读；实施时保留其内容与归属，不以旧提交覆盖或顺带提交。迁移也不能把旧 Prompt 中的固定问答要求提升成所有任务的规则。

### 验收与回退方案

实施后以以下实际请求验证路由和必要行为，不仅检查文件数量：

| 请求 | 预期行为 |
| --- | --- |
| “这条说法可靠吗？” | 进入事实核查，附必要来源，不默认写长报告 |
| “比较两条技术路线及适用条件” | 按用途做系统调研，横纵方法按需要使用 |
| “只指出这段文字的问题” | 进入写作审计，保持原文 |
| “用流程图解释这个机制” | 进入图解，保留事实、条件和可读性验证 |
| “根据这些访谈写 PRD” | 进入对应产品方法，不默认读全部 77 项 |
| “帮我准备 Rebuttal” | 定位并读取科研手册，不能只据目录概括原文 |
| “审核这份技术设计” | 继续使用独立技术设计入口与适用的裁决协议 |
| “查看飞书日程” | 使用飞书操作入口，方法库不接管业务 API |

另核对实际技能发现结果、链接与资源可达、旧名称调用者和缺库行为。本次已完成文件与依赖盘点，尚未实施这些迁移后行为验证。

已跟踪内容以独立 Git 提交保存；全局原方法库、科研独立仓库、产品隐藏库和相关入口状态先保存可恢复副本。验证失败时恢复对应目录、链接与调用引用，保留后续无关改动，不改写历史。活动迁移须获得批准；批准依据是本节的具体范围、验收和恢复方案。

## 2026-10-17 的数量与来源盘点

实查主机为 `Shaokun.Tang-ThinkPad`，仓库为 `/home/Shaokun.Tang/Projects/LifeKernel`，检查时 `main` 基线为 `f41cbfb`。当前会话提供了 33 个可选技能，按正文实际维护位置分为：

| 来源 | 数量 | 内容与边界 |
| --- | ---: | --- |
| LifeKernel 仓库 | 13 | 下方地图；11 个入口由 Git 跟踪，飞书与科研入口为忽略的本地安装 |
| 用户全局安装，正文在仓库外 | 7 | `find-methodology`、`kimi-webbridge`、`proxy-network-commands`，以及 4 个前端技能 |
| 插件 | 9 | Browser、任务标题、Word、PDF、PPT、表格、Excel 实时控制、模板、可视化 |
| 系统内置 | 4 | `imagegen`、`openai-docs`、`skill-creator`、`skill-installer` |

`markdown-to-pdf` 的正文在仓库内；`~/.codex/skills/markdown-to-pdf` 是指向该目录的符号链接，所以它具有用户级入口，但这里只有一份实现。不要把路径数量当成独立技能数量。

独立启动本机 Codex CLI `0.162.1` 的 app-server，调用 `skills/list` 并设置 `forceReload: true`，返回 34 个启用条目、53 个禁用条目，加载错误为零。与本会话清单的差异是多出一个系统级 `review-agent`；它未出现在本会话提供的可用技能表中。这里区分磁盘发现结果与当前会话实际提供的入口，不假定两者始终一致。验证结束后关闭独立进程，未重启服务中的 Codex。

仓库 `.agents/skills/` 实际有 115 个 `SKILL.md` 文件，组成是 **13 个入口 + 25 个飞书子技能 + 77 个产品经理子技能**：

- 产品经理子技能位于隐藏参考库，不作为独立技能登记，恢复方式见[安装记录](product-management-skills.md)。
- 当时飞书子技能在普通 `references/` 下，会被发现，但本机用户配置逐路径将其禁用；总入口读取其正文。
- 当时用户全局安装的另 28 个 `lark-*` 技能也已禁用独立加载。25 + 28 对应上述 53 个禁用条目；10 月 18 日整理后的状态见下文。
- 10 月 17 日 `.claude/skills/` 另有 26 个飞书文件入口，当次 Codex 发现结果未把它们作为另一套启用入口；10 月 18 日已按本人要求移出，恢复位置见下文。

## Langfuse：官方 skill 的项目安装

2026-10-21，按汤少坤要求，将官方 `langfuse/skills` 仓库的 `skills/langfuse` 安装到本机 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/langfuse/`。安装版本为上游提交 `127253d0e26dfa77fb6d732d1b70c36625581eb4`，包含一个 `SKILL.md` 和 13 份参考指南，保留官方原文。第三方安装目录按既有 Git 策略忽略；来源、版本与恢复方式由本页保存。[上游版本](https://github.com/langfuse/skills/tree/127253d0e26dfa77fb6d732d1b70c36625581eb4/skills/langfuse)

安装使用 Codex 内置 `skill-installer`，明确指定项目目录。恢复同一版本时，在目标目录不存在的情况下运行：

```bash
python3 /home/Shaokun.Tang/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py \
  --repo langfuse/skills --path skills/langfuse \
  --ref 127253d0e26dfa77fb6d732d1b70c36625581eb4 --method download \
  --dest /home/Shaokun.Tang/Projects/LifeKernel/.agents/skills
```

后续按需更新上游版本；更新前保留旧安装目录，验证失败时恢复。联网遵循 `proxy-network-commands`，本次直连超时后经本机代理完成下载。

验收确认 YAML 格式有效、13 份入口引用全部存在；独立 Codex app-server 的 `skills/list(forceReload: true)` 在 LifeKernel 下发现且启用唯一的 `langfuse`，作用域为 `repo`，加载错误为零。本次没有配置 API 凭据或调用 Langfuse 业务接口；既有部署与项目访问入口见 [Langfuse 部署记录](../infrastructure/fayu-langfuse-performance.md)。[本机验证](command://codex/lifekernel-langfuse-skill/2026-10-21)

## 优先整理的具体问题

### 飞书：已启用官方 suite 单入口

2026-10-19，汤少坤要求初始化对话只暴露一个飞书入口，业务指南按需读取，官方新增和更新技能也要同步；随后明确批准“启用 suite，我们的 hub 可以删除了”。逐路径禁用 28 个独立技能无法覆盖未来新增项，自有固定路由也不会随官方扩展，因此改用官方布局。[本人要求](conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207)

本机执行 `lark-cli update --skills-layout suite --json` 成功，返回 `skills_action: synced`、28 个官方技能全部更新。CLI 保持 `1.0.98`，`~/.lark-cli/skills-state.json` 已记录 `layout: suite`。当前安装位置：

```text
~/.agents/skills/lark-suite/
├── SKILL.md                     # 唯一可发现入口，含官方路由
└── references/lark-*/GUIDE.md    # 28 个按需读取的业务指南
```

官方安装器已移除原来的 28 个独立 `lark-*` 目录；`~/.agents/.skill-lock.json` 的飞书记录只剩 `lark-suite`。`~/.codex/skills`、`~/.claude/skills` 没有另建飞书副本。LifeKernel 删除自有 hub 及其 Git 放行规则，复盘技能、日报自动化入口和项目指令都改用官方 suite；用户级 Codex 配置中原先 28 条逐路径禁用项也已删除。

验收：独立 Codex app-server 调用 `skills/list(forceReload: true)`，飞书只发现且启用 `lark-suite`，加载错误为零；安装目录仅有一个 `SKILL.md` 和 28 个 `GUIDE.md`。28 条官方路由的目标全部存在，共享规则、任务和消息指南的关键引用可读。该验收确认安装与发现行为，不代表全部飞书业务接口均已重测。[本机验证](command://codex/lifekernel-lark-suite/2026-10-19)

**更新边界**：后续使用官方 `lark-cli update`。官方同步会保持 suite 布局，从官方清单纳入新增技能并更新入口路由，不再维护 LifeKernel 自有路由表。它不是后台自动更新：普通更新在 CLI 版本与已记录状态一致时会跳过技能同步；若需获取同版本下的技能变化，使用 `lark-cli update --force`，这也会重装 CLI。本次没有设置定时更新或使用前自动刷新，因此不保证官方发布后立即同步。[布局实现](https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/layout.go) [同步逻辑](https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/sync.go) [更新实现](https://github.com/larksuite/cli/blob/v1.0.98/cmd/update/update.go)

本次本机备份：`~/.local/share/lifekernel/backups/feishu-suite-20261019-b50JJD/`，包含切换前的 28 个全局技能、技能安装状态、安装锁文件和仅含飞书禁用项的配置片段。恢复旧布局优先用官方 `lark-cli update --skills-layout separate`；需要精确恢复时使用备份中的技能和状态。恢复 hub 及项目引用使用本次迁移的 Git 逆向提交，并按需插回配置片段，保留之后的其他配置与安装记录。

### 飞书整理历史：2026-10-18 的全局源统一

10 月 17 日曾建议以仓库版为基线；10 月 18 日核对后修正：仓库与 Claude 的 338 个文件相同，但与全局版 25 个同名入口中有 22 个正文不同；全局 28 份入口正文与 `lark-cli 1.0.98` 配套内容一致。新版待办摘要也明确要求 `--complete=false`。[版本核对](command://lark-cli/2026-10-18-embedded-skills-comparison)

10 月 18 日按本人要求在 `main` 落地 `8ec0818`：移出仓库内 25 个旧业务子技能和 Claude 副本，自有 hub 只读取全局技能，删除 25 条旧仓库路径禁用项。当时保留的 28 条全局禁用项和自有 hub 已被 10 月 19 日的 suite 方案替代。此前沿 hub 读取指南后的日程、未完成任务两次用户身份只读调用成功。

更早的恢复材料仍在 `~/.local/share/lifekernel/backups/feishu-global-source-20261018-zvy4f4/`：`original-feishu-lark-hub/` 是移出的原目录，`feishu-lark-hub/` 是副本，`nested-feishu-config.toml` 保存 25 条旧配置。Claude 原目录另存于 `~/.local/share/lifekernel/backups/claude-feishu-removal-20261018-0e3YWp/feishu-lark-hub/`，只有本人要求恢复 Claude 使用时才放回。

### 文件读取与办公插件的任务边界

`read-local-documents` 的描述覆盖 Word、PPT、Excel、CSV、PDF 的读取和分析；宿主插件也覆盖其中多个任务。现有正文提示了版式、图表与公式可能丢失，但入口仍容易同时命中。

建议把主导关系写清楚：纯文字提取、搜索和摘要由本地读取技能处理；公式计算、工作簿编辑、幻灯片布局、PDF 版式检查和扫描件读取由对应文件技能处理。`markdown-to-pdf` 保留为本人格式的专用导出入口。这里重叠的是触发范围，能力本身并非可以互相替换。

### 内容质量与解释形式

`ai-writing-rules` 负责文章如何写、怎样审改；`output-style` 负责怎样向人解释以及选择什么呈现形式。技术设计已经引用前者，后者又有自己的文本表达参考。两者有交叉，但删除任一项都会失去独立用途。

2026-10-17 曾建议保留两个入口。2026-10-22 修正为：两类用途均保留，入口可以归入同一个表达分组；文稿写作与改稿以写作规则为主，解释机制与图解以呈现方法为主。通用文字要求只维护一处，标准原文和来源材料保留独立参考。当前输出形式参考文件仍有其他未提交工作，本轮未改动。

### 科研入口的正文与可恢复性

`research-starter-kit/SKILL.md` 为 93 行，主体仍是上游 README，包含项目介绍、作者介绍、徽章和外部手册链接。技能描述已经有较明确的科研用途，问题主要出现在真正读取正文时：缺少简明的任务到手册路由，且具体方法依赖外部飞书页面。

2026-10-17 曾建议保留一个科研入口；2026-10-22 建议将任务路由纳入方法库，具体方法仍按需读取外部手册。当前整个目录被 Git 忽略且含独立 Git 仓库；自有路由应进入版本管理，第三方来源与恢复信息保留。此判断没有包含对外部手册质量、访问权限或当前可用性的验证。

## 后续整理的验收与回退

飞书已完成官方 suite 迁移，更新时效遵循上述边界；当前待批准的方法整合按 2026-10-22 方案执行，文档读取边界另保留为待处理建议。前端四项属于本人明确安装的用户级技能，安装依据见[前端技能记录](frontend-development-skills.md)，不在本轮迁移范围。插件与系统技能由各自来源管理。

后续若实施其他建议，验收应围绕改变的行为：文字摘要和公式分析能选择不同的主导技能；科研入口能按找论文、读论文、写章节等实际意图定位手册。先保存既有忽略目录及相关配置的可恢复副本，自有规则用独立 Git 提交保存，失败时恢复对应路径和配置。
