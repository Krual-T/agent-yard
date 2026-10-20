---
type: Capability Map
title: LifeKernel 技能地图与整理建议
description: 技能来源与职责盘点，官方 lark-suite 与 Langfuse skill 的安装、更新和恢复方式，以及待整理建议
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

2026-10-17，汤少坤在完成产品经理技能分层后，提出仓库技能较多、感觉混乱，希望梳理。以下地图保留当日盘点；飞书在 10 月 18 日清理旧副本，10 月 19 日按本人要求切换为官方 `lark-suite`，删除自有 hub。其他整理建议仍是 Jarvis 的判断，尚未作为新的技能规则实施。

当前判断：按技能来源、任务职责和维护位置管理能力。飞书已采用官方单入口，新增与更新技能由官方更新流程纳入；更新触发与同版本刷新边界见下文。原盘点的 13 个仓库入口多数有不同的任务目标，暂不把它们全部包进一个总入口。2026-10-19，按本人未感受到收益并提出删除的反馈，`evolve-life-kernel` 已从活动能力中退役，依据见[效果评估与退役记录](lifekernel-evolution-effectiveness.md)；其他入口未在本轮做使用效果评估。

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

## 仓库能力地图

下列五组是阅读分类，不是新增的五个 Skill，也不改变现有目录与调用路径。

| 分类 | 入口 | 负责什么 |
| --- | --- | --- |
| 个人系统 | [using-wiki](../../.agents/skills/using-wiki/SKILL.md) | 保存、查找和整理记忆；维护记忆导航 |
| 个人系统 | [periodic-review](../../.agents/skills/periodic-review/SKILL.md) | 日、周、月、年复盘及跨对话续聊 |
| 产品与科研 | [product-management](../../.agents/skills/product-management/SKILL.md) | 产品需求、用户研究、PRD、优先级与路线图；按需读取 77 个方法 |
| 产品与科研 | [research-starter-kit](../../.agents/skills/research-starter-kit/SKILL.md) | 导航到科研入门、论文阅读、写作与 Rebuttal 手册 |
| 内容与文件 | [ai-writing-rules](../../.agents/skills/write/ai-writing-rules/SKILL.md) | 写作、审稿和改写时的事实、语义与语言质量 |
| 内容与文件 | [output-style](../../.agents/skills/output-style/SKILL.md) | 为解释选择文字、图解、交互或旁白视频，并路由到制作方法 |
| 内容与文件 | [read-local-documents](../../.agents/skills/read-local-documents/SKILL.md) | 用本地 AnyDoc 将已有文件提取为可读 Markdown |
| 内容与文件 | [markdown-to-pdf](../../.agents/skills/markdown-to-pdf/SKILL.md) | 按本人指定的中文正式文稿格式将 Markdown 导出为 PDF |
| 工程协作 | [write-technical-design](../../.agents/skills/write-technical-design/SKILL.md) | 在需求已明确后编写、完善和审核技术设计 |
| 工程协作 | [orchestrate-subagents](../../.agents/skills/orchestrate-subagents/SKILL.md) | 判断委派价值并组织子智能体的分工、监督和整合 |
| 工程协作 | [develop-dsh-plugins](../../.agents/skills/develop-dsh-plugins/SKILL.md) | DSH/Cordis 持久插件的开发、构建、安装与回退 |
| AI 工程（项目安装） | [langfuse](../../.agents/skills/langfuse/SKILL.md) | 官方 Langfuse 文档、追踪、Prompt 管理、数据集与评测指南 |
| 飞书操作（全局安装） | `lark-suite`，见下文安装位置 | 官方飞书统一入口，按需读取业务指南；仓库内不再维护 hub |

产品需求与技术实现已有阶段边界：产品入口处理做什么与为何做，技术设计入口处理已明确需求如何实现。个人复盘、记忆存储和助手改进也各有独立成果与流程。仅因同属一个大类而合并，会使总入口描述更宽、选择多一步；目前看不到对应收益。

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

建议保留两个入口，在实际共同命中的任务中明确主次：文稿写作与改稿以写作规则为主，解释机制和制作图解以输出形式为主。重复的通用文字要求可在下一次相关修改时合并到一处，不为减少一个名字而合并全部参考材料。当前输出形式参考文件有其他未提交工作，本轮未改动。

### 科研入口的正文与可恢复性

`research-starter-kit/SKILL.md` 为 93 行，主体仍是上游 README，包含项目介绍、作者介绍、徽章和外部手册链接。技能描述已经有较明确的科研用途，问题主要出现在真正读取正文时：缺少简明的任务到手册路由，且具体方法依赖外部飞书页面。

建议保留一个科研入口，把正文缩成任务路由与读取边界，上游介绍作为参考。当前整个目录被 Git 忽略；若形成 LifeKernel 自有的路由适配，应参照产品经理入口跟踪自有部分并保存来源与恢复信息，第三方材料继续遵守 Git 数据策略。此判断没有包含对外部手册质量、访问权限或当前可用性的验证。

## 后续整理的验收与回退

飞书已完成官方 suite 迁移，更新时效遵循上述边界；文档读取边界和科研入口仍是待决定的建议。前端四项属于本人明确安装的用户级技能，安装依据见[前端技能记录](frontend-development-skills.md)，不借仓库分类将其迁移或停用。插件与系统技能由各自来源管理。

后续若实施其他建议，验收应围绕改变的行为：文字摘要和公式分析能选择不同的主导技能；科研入口能按找论文、读论文、写章节等实际意图定位手册。先保存既有忽略目录及相关配置的可恢复副本，自有规则用独立 Git 提交保存，失败时恢复对应路径和配置。
