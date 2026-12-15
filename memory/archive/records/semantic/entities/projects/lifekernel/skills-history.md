---
type: Capability Map
title: LifeKernel 技能盘点与安装历史
description: 保存技能盘点、安装与退役依据，记录2026-11-06目录分组和find-methodology项目级重构
tags: [lifekernel, skills, organization]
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
    title: output-style更名为Presentation Style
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
    resource: /semantic/entities/projects/product-management-skills.md
    author: agent:jarvis
  - id: frontend-installation
    resource: /semantic/entities/projects/frontend-development-skills.md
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

# LifeKernel 技能盘点与安装历史

现行入口见[方法论与技能使用地图](/semantic/entities/projects/lifekernel/skills-map.md)，现行方法定位与目录分组见[重构记录](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)。2026-11-06，`output-style` 按本人要求更名为 `presentation-style`（Presentation Style）；下方历史记录保留当时名称，现行链接指向新入口。

## 2026-11-06：目录分组与方法入口重构

本人审阅目录与 `find-methodology` 正文后明确要求开始改。当前 15 个入口按两个根层入口和四个用途分组组织，产品管理纳入工程组；具体位置见[现行地图](/semantic/entities/projects/lifekernel/skills-map.md)。13 个 Skill 随项目 Git 管理，科研指南和 Langfuse 两项安装继续保持本地来源与忽略边界。

`find-methodology` 从用户级迁入项目，原始 15 个文件完整保存于提交 `89fa3206`，随后改写入口与 13 份方法参考。新正文区分核心动作、独立使用与嵌入工作流的职责，并写明产出和完成条件；任务规模决定篇幅、追问和案例数量。其他任务 Skill 保留自身职责与资源。

移动同步更新脚本、Hook、模板、文档引用及本地命令链接。个人配置、字体、产品参考库和第三方安装随资源目录保留，主工作区其他未提交修改继续保留。验证范围与结果见[重构记录](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)。

## 历史背景

2026-10-17，汤少坤在完成产品经理技能分层后，提出仓库技能较多、感觉混乱，希望梳理。以下地图保留当日盘点；飞书在 10 月 18 日清理旧副本，10 月 19 日按本人要求切换为官方 `lark-suite`，删除自有 hub。其他整理建议仍是 Jarvis 的判断，尚未作为新的技能规则实施。

2026-10-22，汤少坤再次表示累计的 Skill 仍然有些乱，尤其认为许多 Skill 可以内化到 `find-methodology`。这是本人当时的整理意向，尚未批准具体迁移范围。[本人陈述](conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e)

2026-10-22，Jarvis 建议把 `research`、`ai-writing-rules`、`output-style`、`product-management`、`research-starter-kit` 收进一个按需读取的方法入口，保留各自的方法边界；`write-technical-design` 及工具操作、个人数据工作流独立保留。这是当时尚未实施的五项入口合并候选，原范围见[历史候选](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md#此前候选与判断变化)。

2026-11-06，本人提出继续整理此前讨论的方法论。Jarvis 实读 13 项方法、相关任务入口与学习记录，将原技能地图整理为按问题查找的使用地图，并把常驻原则、思考方法、任务工作流和学习经历的归属说清。Jarvis 本轮建议保留现有任务入口，先处理三处重复正文、原始 Prompt 的机械要求与自有方法库的版本维护；具体见[归并候选](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)。该建议当时尚未获本人批准，活动 Skill 与安装未按候选迁移。[本轮讨论](conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90)

同日，本人看过可视化后继续追问最终保留的 Skill、实际变化、重构理由和更好的办法。Jarvis 重新核对正文，确认事实核查还包含独立的论证审查用途、双层解释为简短模板、现有入口已有按需索引；硬性篇幅与钢人论证的强制追问则有直接原文依据。因此将当前建议收缩为原位修正文与触发边界，三处正文迁移暂缓，方法库纳入 Git 单列为维护候选，后续结构调整依据真实任务中的具体失败决定。当时本人尚未批准新的实施范围，活动 Skill 仍未修改；随后确认的实施见本页前部。[问题与建议修订](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md#此前候选与判断变化)

来源与维护记录继续保留。飞书已采用官方单入口，新增与更新由官方更新流程纳入；更新时效见下文。`evolve-life-kernel` 已于 2026-10-19 按本人要求退役，依据见[效果评估与退役记录](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)。

2026-10-28，按本人要求卸载 Kimi WebBridge，真实浏览器入口迁至 OpenAI 官方扩展；当前配置、验证结果与恢复位置见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#本机浏览器自动化)。下方 10 月 26 日的数量和 Kimi 条目保留为卸载前的历史盘点。

## 2026-10-28：协作编排的两种模式

按本人确认的方向，[协作编排](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/orchestrate-subagents/SKILL.md)扩展为子智能体与 Codex 独立会话两种模式；本轮保留 `orchestrate-subagents` 技能 ID。委派信息筛选、权限、分工和验收共用；两种模式的操作与跟进方式分别按需读取，另附 DATGS 交接的 bad case、好示例及完整改写。

独立会话模式要求主控先读最新进展、只补充本次增量、协调阻塞并验收成果，持续跟进按实际宿主能力安排。具体规则以 Skill 为准；以下 10 月 26 日清单保留为当时的盘点。

## 2026-10-26：当日会话的 35 个 Skill

本轮以会话实际提供的 Skill 清单为范围，逐一核对了 35 个入口文件均可读。按正文实际维护位置计数：LifeKernel 13 个、用户全局 9 个、插件 9 个、系统内置 4 个。`markdown-to-pdf` 的全局路径链接到 LifeKernel，仅计一次；这里没有把磁盘上可能存在但未提供给本会话的内容算作可用 Skill，也没有宣称各外部服务均已连通。

独立入口之外，本地还核对到 `find-methodology` 的 13 份方法文档、产品库的 77 个子技能，以及飞书的 28 份业务指南。它们由各自入口按需读取，不额外计入 35 个入口。

### 按用途查看

表中插件入口用短名称展示；完整调用名称以当前宿主的技能选择器为准。分类用于查找，尚未改变目录、触发或调用关系。

| 用途 | Skill | 负责什么 | 维护位置 |
| --- | --- | --- | --- |
| 思考、调研与产品 | `find-methodology` | 按问题选择思考方法，维护 13 项方法参考 | 用户全局 |
| 思考、调研与产品 | [research](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/SKILL.md) | 事实查证、专题调研、现状梳理与方案比较 | LifeKernel |
| 思考、调研与产品 | [product-management](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/SKILL.md) | 需求、用户研究、PRD、优先级、路线图；按需读取 77 个子技能 | LifeKernel |
| 思考、调研与产品 | [research-starter-kit](../../../.agents/skills/research-pack/research-starter-kit/SKILL.md) | 科研入门、找读论文、Idea、论文写作与 Rebuttal 的手册导航 | LifeKernel |
| 写作与解释 | [ai-writing-rules](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md) | 起草、审计、改写；维护事实、语义、论证与声线 | LifeKernel |
| 写作与解释 | [output-style（现 presentation-style）](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/presentation-style/SKILL.md) | 选择文字、图解、交互或视频来解释问题，并指导制作与验证 | LifeKernel |
| 个人记忆与复盘 | [using-wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md) | 长期和短期记忆的检索、保存、整理与导航同步 | LifeKernel |
| 个人记忆与复盘 | [periodic-review](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/SKILL.md) | 按登记信源准备并完成日、周、月、年复盘 | LifeKernel |
| 工程协作与分析 | [write-technical-design](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/write-technical-design/SKILL.md) | 编写与审阅 HLD/LLD，核实仓库复用并安排独立裁决 | LifeKernel |
| 工程协作与分析 | [orchestrate-subagents](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/orchestrate-subagents/SKILL.md) | 判断委派价值，安排子智能体分工、监督与结果整合 | LifeKernel |
| 工程协作与分析 | [develop-dsh-plugins](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件开发、构建、安装、升级与回退 | LifeKernel |
| 工程协作与分析 | [langfuse](../../../.agents/skills/engineering-pack/langfuse/SKILL.md) | AI 工程的追踪、观测、数据集、实验、评测及相关文档 | LifeKernel |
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
| 文件与办公 | [read-local-documents](../../../.agents/skills/writing-pack/read-local-documents/SKILL.md) | 把本地办公文件、文本型 PDF 等转成可读 Markdown | LifeKernel |
| 文件与办公 | [markdown-to-pdf](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/markdown-to-pdf/SKILL.md) | 按个人中文正式文稿格式将 Markdown 导出 PDF | LifeKernel |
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
- **浏览器入口**：当前使用官方 Browser 集成连接真实 Chrome，连接方式以[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#本机浏览器自动化)为准；Kimi 已于 2026-10-28 退役。
- **前端四项**：分别负责视觉设计、组件结构、性能和界面规范检查，可同时服务同一任务的不同部分。是否进一步收成一个前端入口，需结合实际触发与维护来源另行判断。
- **技能作者工具**：`skill-creator` 处理通用 Skill，`template-creator` 从参考产物提炼可复用模板，`skill-installer` 负责安装已有 Skill，三者产出不同。

2026-10-22 的五项合并方案尚未执行，`find-methodology` 仍维持 13 项方法入口。本轮只更新能力地图，尚未迁移、撤下或改写任何活动 Skill。逆向分析 `reverse-engineer-anything` 已出现在本轮会话清单中；这里只记录当前可用入口，不推断其安装日期或运行环境健康。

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

- 产品经理子技能位于隐藏参考库，不作为独立技能登记，恢复方式见[安装记录](/semantic/entities/projects/product-management-skills.md)。
- 当时飞书子技能在普通 `references/` 下，会被发现，但本机用户配置逐路径将其禁用；总入口读取其正文。
- 当时用户全局安装的另 28 个 `lark-*` 技能也已禁用独立加载。25 + 28 对应上述 53 个禁用条目；10 月 18 日整理后的状态见下文。
- 10 月 17 日 `.claude/skills/` 另有 26 个飞书文件入口，当次 Codex 发现结果未把它们作为另一套启用入口；10 月 18 日已按本人要求移出，恢复位置见下文。

## Langfuse：官方 skill 的项目安装

2026-10-21，按汤少坤要求，将官方 `langfuse/skills` 仓库的 `skills/langfuse` 安装到本机 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/skills/engineering-pack/langfuse/`。安装版本为上游提交 `127253d0e26dfa77fb6d732d1b70c36625581eb4`，包含一个 `SKILL.md` 和 13 份参考指南，保留官方原文。第三方安装目录按既有 Git 策略忽略；来源、版本与恢复方式由本页保存。[上游版本](https://github.com/langfuse/skills/tree/127253d0e26dfa77fb6d732d1b70c36625581eb4/skills/langfuse)

安装使用 Codex 内置 `skill-installer`，明确指定项目目录。恢复同一版本时，在目标目录不存在的情况下运行：

```bash
python3 /home/Shaokun.Tang/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py \
  --repo langfuse/skills --path skills/langfuse \
  --ref 127253d0e26dfa77fb6d732d1b70c36625581eb4 --method download \
  --dest /home/Shaokun.Tang/Projects/LifeKernel/.agents/skills
```

后续按需更新上游版本；更新前保留旧安装目录，验证失败时恢复。联网遵循 `proxy-network-commands`，本次直连超时后经本机代理完成下载。

验收确认 YAML 格式有效、13 份入口引用全部存在；独立 Codex app-server 的 `skills/list(forceReload: true)` 在 LifeKernel 下发现且启用唯一的 `langfuse`，作用域为 `repo`，加载错误为零。本次没有配置 API 凭据或调用 Langfuse 业务接口；既有部署与项目访问入口见 [Langfuse 部署记录](/semantic/entities/infrastructure/fayu-langfuse-performance.md)。[本机验证](command://codex/lifekernel-langfuse-skill/2026-10-21)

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

飞书已完成官方 suite 迁移，更新时效遵循上述边界；当前方法论建议以[最小改动候选](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md)为准，10 月 22 日的入口合并方案保留为历史。文档读取边界另保留为待处理建议。前端四项属于本人明确安装的用户级技能，安装依据见[前端技能记录](/semantic/entities/projects/frontend-development-skills.md)，不在本轮迁移范围。插件与系统技能由各自来源管理。

后续若实施其他建议，验收应围绕改变的行为：文字摘要和公式分析能选择不同的主导技能；科研入口能按找论文、读论文、写章节等实际意图定位手册。先保存既有忽略目录及相关配置的可恢复副本，自有规则用独立 Git 提交保存，失败时恢复对应路径和配置。
