---
type: Capability Map
title: LifeKernel 技能地图与整理建议
description: 区分仓库、全局与插件技能，列出 13 个仓库入口的职责、重复来源和建议整理顺序
tags: [lifekernel, skills, organization]
status: stable
generated:
  by: agent:jarvis
sources:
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
---

# LifeKernel 技能地图与整理建议

2026-10-17，汤少坤在完成产品经理技能分层后，提出仓库技能较多、感觉混乱，希望梳理。以下地图保留当日盘点；2026-10-18 的飞书版本核对与 Claude 副本清理记在飞书小节。其他整理建议仍是 Jarvis 的判断，尚未作为新的技能规则实施。

当前判断：先分清技能来源、任务职责和维护位置。仓库保有 13 个独立能力入口，其中多数有不同的任务目标；现有证据支持优先处理飞书副本与路由歧义，暂不把它们全部包进一个总入口。没有统计使用频率，也没有证据说明某项能力已经无用。

## 数量与来源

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
- 飞书子技能仍在普通 `references/` 下，会被发现，但本机用户配置逐路径将其禁用；总入口仍可读取其正文。
- 用户全局安装的另 28 个 `lark-*` 技能也已禁用独立加载。25 + 28 对应上述 53 个禁用条目。
- 10 月 17 日 `.claude/skills/` 另有 26 个飞书文件入口，当次 Codex 发现结果未把它们作为另一套启用入口；10 月 18 日已按本人要求移出，恢复位置见下文。

## 仓库能力地图

下列五组是阅读分类，不是新增的五个 Skill，也不改变现有目录与调用路径。

| 分类 | 入口 | 负责什么 |
| --- | --- | --- |
| 个人系统 | [using-wiki](../../.agents/skills/using-wiki/SKILL.md) | 保存、查找和整理记忆；维护记忆导航 |
| 个人系统 | [periodic-review](../../.agents/skills/periodic-review/SKILL.md) | 日、周、月、年复盘及跨对话续聊 |
| 个人系统 | [evolve-life-kernel](../../.agents/skills/evolve-life-kernel/SKILL.md) | 根据真实反馈改进助手行为，记录证据与效果 |
| 产品与科研 | [product-management](../../.agents/skills/product-management/SKILL.md) | 产品需求、用户研究、PRD、优先级与路线图；按需读取 77 个方法 |
| 产品与科研 | [research-starter-kit](../../.agents/skills/research-starter-kit/SKILL.md) | 导航到科研入门、论文阅读、写作与 Rebuttal 手册 |
| 内容与文件 | [ai-writing-rules](../../.agents/skills/write/ai-writing-rules/SKILL.md) | 写作、审稿和改写时的事实、语义与语言质量 |
| 内容与文件 | [output-style](../../.agents/skills/output-style/SKILL.md) | 为解释选择文字、图解、交互或旁白视频，并路由到制作方法 |
| 内容与文件 | [read-local-documents](../../.agents/skills/read-local-documents/SKILL.md) | 用本地 AnyDoc 将已有文件提取为可读 Markdown |
| 内容与文件 | [markdown-to-pdf](../../.agents/skills/markdown-to-pdf/SKILL.md) | 按本人指定的中文正式文稿格式将 Markdown 导出为 PDF |
| 工程协作 | [write-technical-design](../../.agents/skills/write-technical-design/SKILL.md) | 在需求已明确后编写、完善和审核技术设计 |
| 工程协作 | [orchestrate-subagents](../../.agents/skills/orchestrate-subagents/SKILL.md) | 判断委派价值并组织子智能体的分工、监督和整合 |
| 工程协作 | [develop-dsh-plugins](../../.agents/skills/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件的开发、构建、安装与回退 |
| 飞书操作 | [feishu-lark-hub](../../.agents/skills/feishu-lark-hub/SKILL.md) | 飞书日程、消息、文档、任务等操作的统一入口 |

产品需求与技术实现已有阶段边界：产品入口处理做什么与为何做，技术设计入口处理已明确需求如何实现。个人复盘、记忆存储和助手改进也各有独立成果与流程。仅因同属一个大类而合并，会使总入口描述更宽、选择多一步；目前看不到对应收益。

## 优先整理的具体问题

### 飞书的副本与禁用配置

10 月 17 日，仓库的 `.agents/skills/feishu-lark-hub/` 与 `.claude/skills/feishu-lark-hub/` 是两份实体目录，当次比较的 338 个文件全部相同。全局 `~/.agents/skills/` 另有 28 个 `lark-*` 技能：其中 25 个能与仓库子技能按名称对应，规范化换行后仅 3 个 `SKILL.md` 正文相同，其余 22 个不同；全局还多出 `lark-apps`、`lark-meeting`、`lark-note`。两套业务技能存在版本分叉。

飞书当前依靠 `~/.codex/config.toml` 中 25 条指向仓库绝对路径的禁用配置保持单入口。这在本机已生效，但目录本身不携带同样的发现边界；恢复到其他机器时需重新处理。它与产品经理隐藏参考库的做法不一致。

此外，总入口第一个 CRITICAL 段要求使用 Skill 工具，后文又明确禁止按技能名调用、要求直接读文件；这是现存的指令冲突。此前审视也已记录，见[Jarvis 演进记录](lifekernel-jarvis-assistant.md#2026-年-9-月-6-日原始材料查找与项目只读审视)。

10 月 17 日曾建议以仓库有效版本为整理基线，隐藏子技能并统一按文件路径读取；该基线建议已被下方版本核对修正。

2026-10-18，汤少坤明确要求删除 Claude 的飞书副本，并询问全局版与仓库版应以哪套为准。实查本机 `lark-cli version 1.0.98`，其 `skills --help` 说明技能正文和参考文件在构建时嵌入程序，与 CLI 版本配套。逐项比较 `lark-cli skills read <name>` 与全局安装目录，规范化换行后，**28 份 `SKILL.md` 正文全部一致**。此次没有逐份比较全部参考文件，也未进行飞书业务 API 验证。

一个已确认的行为差异：仓库版 `lark-workflow-standup-report` 把不带过滤参数的 `task +get-my-tasks` 当作未完成任务查询；本机命令帮助明确说明省略 `--complete` 会查询已完成和未完成任务。全局版已要求待办摘要显式传入 `--complete=false`。此外，全局版把 `lark-vc`、`lark-vc-agent`、`lark-minutes`、`lark-note` 作为兼容入口，转到 `lark-meeting`；仓库版仍保留旧的拆分结构。

Jarvis 据此修正判断：业务技能以当前 CLI 配套正文为版本依据，本次全局安装的入口正文与之吻合。后续若整理，应让 LifeKernel 总入口读取这套配套内容，避免继续独立维护旧业务副本。这个判断不等于每条上游说明均已通过实测。

本次获准的文件清理已完成：删除前再次确认 Claude 与仓库目录内容一致，将 `.claude/skills/feishu-lark-hub/` 移至机器本地备份 `/home/Shaokun.Tang/.local/share/lifekernel/backups/claude-feishu-removal-20261018-0e3YWp/feishu-lark-hub/`，可恢复。仓库总入口、仓库业务副本、全局技能及 Codex 禁用配置均未切换，当前总入口仍读取仓库副本。[本人要求](conversation://codex/01a14ec4-4f06-7251-945a-75602bef51c6) [本机核对](command://lark-cli/2026-10-18-embedded-skills-comparison)

### 文件读取与办公插件的任务边界

`read-local-documents` 的描述覆盖 Word、PPT、Excel、CSV、PDF 的读取和分析；宿主插件也覆盖其中多个任务。现有正文提示了版式、图表与公式可能丢失，但入口仍容易同时命中。

建议把主导关系写清楚：纯文字提取、搜索和摘要由本地读取技能处理；公式计算、工作簿编辑、幻灯片布局、PDF 版式检查和扫描件读取由对应文件技能处理。`markdown-to-pdf` 保留为本人格式的专用导出入口。这里重叠的是触发范围，能力本身并非可以互相替换。

### 内容质量与解释形式

`ai-writing-rules` 负责文章如何写、怎样审改；`output-style` 负责怎样向人解释以及选择什么呈现形式。技术设计已经引用前者，后者又有自己的文本表达参考。两者有交叉，但删除任一项都会失去独立用途。

建议保留两个入口，在实际共同命中的任务中明确主次：文稿写作与改稿以写作规则为主，解释机制和制作图解以输出形式为主。重复的通用文字要求可在下一次相关修改时合并到一处，不为减少一个名字而合并全部参考材料。当前输出形式参考文件有其他未提交工作，本轮未改动。

### 科研入口的正文与可恢复性

`research-starter-kit/SKILL.md` 为 93 行，主体仍是上游 README，包含项目介绍、作者介绍、徽章和外部手册链接。技能描述已经有较明确的科研用途，问题主要出现在真正读取正文时：缺少简明的任务到手册路由，且具体方法依赖外部飞书页面。

建议保留一个科研入口，把正文缩成任务路由与读取边界，上游介绍作为参考。当前整个目录被 Git 忽略；若形成 LifeKernel 自有的路由适配，应参照产品经理入口跟踪自有部分并保存来源与恢复信息，第三方材料继续遵守 Git 数据策略。此判断没有包含对外部手册质量、访问权限或当前可用性的验证。

## 后续整理的验收与回退

建议首先处理飞书的结构与路由冲突，再处理文档读取边界和科研入口。前端四项属于本人明确安装的用户级技能，安装依据见[前端技能记录](frontend-development-skills.md)，不借仓库分类将其迁移或停用。插件与系统技能由各自来源管理。

若实施上述建议，验收应围绕改变的行为：飞书仍只启用一个入口，子技能与共享认证引用可读取；文字摘要和公式分析能选择不同的主导技能；科研入口能按找论文、读论文、写章节等实际意图定位手册。先保存既有忽略目录及相关配置的可恢复副本，自有规则用独立 Git 提交保存，失败时恢复对应路径和配置。10 月 17 日仅完成盘点与建议；10 月 18 日按本人要求完成 Claude 副本清理，尚未切换业务技能来源，也没有以加载成功代替真实业务效果验证。
