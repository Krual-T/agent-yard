---
type: Decision Record
title: LifeKernel 数据放置与 Git 策略
description: 按业务所有权、持久价值、可重建性和凭据风险决定数据位置、Git 纳入范围与提交行为
tags: [decision, lifekernel, data, git, runtime, storage]
aliases: [LifeKernel 本地数据规则, LifeKernel 数据按所有权与生命周期放置, .lifekernel 整理决定, GIT_DATA_POLICY]
keywords: [data placement, git policy, local state, cache, evidence, artifacts, tmp]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-10-19T15:07:46+08:00
sources:
  - id: object-storage-target-20261019
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
  - id: template-and-personal-wiki-intent
    resource: conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1
    author: human:tang-shaokun
  - id: legacy-weekly-archive
    resource: conversation://codex/01a14fd6-b520-7453-8262-5c6738023d56
    author: human:tang-shaokun
  - id: policy-wiki-migration
    resource: conversation://lifekernel/2026-10-19-git-data-policy-wiki
    author: human:tang-shaokun
  - id: migrated-policy
    resource: git://lifekernel/4853a6fdd8eeeb4c6d838173b474ebc058153a3e/GIT_DATA_POLICY.md
    author: project:lifekernel
  - id: data-placement-correction
    resource: conversation://lifekernel/2026-09-08-local-data-placement
    author: human:tang-shaokun
  - id: official-feishu-suite
    resource: conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207
    author: human:tang-shaokun
---

# LifeKernel 数据放置与 Git 策略

本页统一保存 LifeKernel 的数据放置与 Git 提交规则，根目录 `AGENTS.md` 保留入口。文中的代码路径均相对仓库根目录，环境变量路径按各自主机解析。

LifeKernel 是私有仓库。数据先按所有者、可重建性、审计价值、体积和凭据风险决定位置，再决定是否进入 Git；“包含私人内容”或“由工具生成”本身都不是排除 Git 的理由。长期与短期记忆进入 `wiki/`，业务数据仍由所属模块管理，持久存放目标见下文。

## 已确认的迁移目标

2026 年 10 月 19 日，汤少坤选择先试用 RustFS，并明确纠正归档范围：飞书正式日志与个人复盘归 Wiki，证据进入对象存储；`data/` 和完整 `research/` 资料纳入，收藏按平台组织、不加日期层。本人最新要求按实际用途分清保留与剔除；此前对 `improvements/` 的“先纳入、以后可能删除”不再作为整目录照搬的依据，尚未决定具体文件删除。[本人确认与纠正](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

| 内容 | 目标位置 |
| --- | --- |
| `feishu/logs/` 中正式日、周、月、年事实、分析及个人复盘内容 | 归并到 Wiki 管理，保持一份权威正文；有用的本人纠正、感受与决定保留陈述时间和会话来源 |
| 每日原文、附件、被采用的提取稿、会议转写等补充原件及有用的历史回补证据 | 自控设备上的对象存储，Wiki 通过稳定引用访问；复盘正文不再复制一份进入对象存储 |
| `data/` 中的业务数据，包括收藏数据、来源清单和仍有用途的队列 | 纳入对象存储；收藏采用 `data/favorites/<平台>/`，不加日期层，日期与覆盖信息保存在元数据中 |
| `research/` 中的完整报告、研究资料、来源快照和附件 | 纳入对象存储，不仅限于附件；Wiki 保存主题入口、需要回想的结论与材料引用 |
| `improvements/` 现存历史评估材料 | 按实际用途筛选；正式结论复用 Wiki，具体归并与剔除建议见范围分析，尚未实施删除 |

目录里的活跃生成器、Skill 和程序配置仍按代码维护，例如 `data/favorites/build-index.mjs`；用于解释研究或实验的脚本版本可以随资料保存冻结副本。运行进度、锁和通知回执由所属模块维护，凭据留在原凭据系统。

按上述目标，Jarvis 建议收藏索引与视图只作可重建缓存，完成后的复盘提要、重复草稿及旧流程展示退出长期归档；`backfills/` 和 `improvements/` 中有用的内容归入对应日期证据或研究主题，不延续独立分类。收藏旧快照需按内容 ID 合并后再处理；review 中的有用内容先接入 Wiki 并修改消费者，不能直接删除仍被事实页引用的唯一记录。逐项依据见[范围分析](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#目录纳入范围)。

**当前只确认目标，尚未迁移。** 下方“放置判断”“进入 Git”“不进入 Git”描述迁移前仍在使用的布局与提交规则，不构成排除上述范围的理由。实施时需同步调整写入、读取、聚合、引用和校验入口；在对象恢复与引用验证完成前保留现有文件。选型与目录细节见[对象存储与知识归档](../projects/lifekernel-evidence-storage.md)。

## 放置判断

| 数据性质 | 位置 | Git |
| --- | --- | --- |
| 小型、持续有用、难以可靠重建、需要跨设备恢复或审计 | 对应业务目录 | 进入 |
| 长期与短期记忆，包括知识、经历、感受、灵感和工作状态 | `wiki/` | 进入 |
| 周期报告的原始证据和中间提取结果 | `feishu/logs/evidence/` | 除轻量 manifest/latest 外不进入 |
| 模块构建产物 | 所属模块的忽略目录，如 `dsh-extensions/.artifacts/` | 不进入 |
| 实验室附件和外部项目材料 | `projects/lab/` 或对应外部事实源 | 不重复进入 |
| 一次性任务工作区 | `tmp/` 或 `mktemp -d` | 不进入，任务结束清理 |
| 可重新安装或计算的缓存 | `${XDG_CACHE_HOME:-$HOME/.cache}/lifekernel/` | 不进入 |
| 机器本地备份副本 | `${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/` | 不作为当前仓库内容进入 |
| 密钥、token、Cookie、私钥和可重放鉴权材料 | 原凭据系统 | 禁止进入 |

`.lifekernel/` 已于 2026 年 9 月 8 日停用，不再作为项目目录或通用忽略边界。新代码不得重新创建它，也不得把目录名当成生命周期或保密保证；数据必须直接进入上表所列的实际所有者位置。

## 进入 Git

- 项目指令、自动化入口和依赖定义：`AGENTS.md`、`CLAUDE.md`、`.agents/automations/`、`pyproject.toml`、`uv.lock`。
- LifeKernel 自有自动化与技能：`.agents/skills/periodic-review/`、`.agents/skills/using-wiki/`、`.agents/skills/orchestrate-subagents/`、`.agents/skills/write-technical-design/`。
- LifeKernel 自有、profile 无关的 OKF Wiki 检索工具与集成模板：`projects/okf-retrieval/`。该目录虽位于默认忽略的 `projects/` 下，但作为可复用工具代码精确放行；派生索引和部署副本不进入 Git。
- 项目级 Codex 配置、固定上游模型目录与已启用的 Jarvis 提示词资产：`.codex/config.toml`、`.codex/model-catalogs/`、`.codex/model-instructions/`。包括为保持 Jarvis 指令优先级所需的版本化模型兼容覆盖、固定上游 baseline、当前带版本号的提示词、稳定激活软链接、`CHANGELOG.md` 和来源声明；精确旧版本与差异由 Git 历史保存，不含原始回答批量转储。
- 有明确消费者且不含密钥的共享配置，放在消费者所属模块并进入 Git；无消费者的配置直接删除，不为保留目录而保留。
- 可审计且难以从外部精确重建的研究成果进入 `research/`，按研究主题命名，不放入通用 `output/`。
- 项目级技术设计审阅角色：`.codex/agents/technical_design_reviewer.toml`；只保存角色说明与只读设置，不保存运行会话或鉴权信息。
- 飞书知识：`feishu/身份/`、`feishu/联系人/`、`feishu/群组/`。
- 日、周、月、年的 OKF 事实、分析、索引和最终日志：`feishu/logs/`（包括迁入的历史周报最终事实、分析和简报，不含 `evidence/` 的原始证据）。
- Wiki 中以后仍需回想的长期和短期记忆、索引和更新日志：`wiki/`。Wiki 是跨对话记忆的唯一持久存储；`AGENTS.md` 提供记忆入口，通常指向近期相关的短期记忆，移除入口不删除对应 Wiki 页面。汤少坤本人直接、明确、以后仍需回想且无冲突的私人或敏感叙述可以进入当前私有仓库，不要求再次批准文件写入；推断、歧义、冲突和第三方未经核验的客观主张仍需确认。
- 经人工确认的设备与访问资产：设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明；不含任何认证材料或短期运行状态。
- 日采集的轻量运行元数据：`manifest.json` 和 `latest.json`；日复盘 `review/manifest.json` 仅保存状态、证据指针、对话来源与通知回执，可变且进入 Git。提要与本人补充正文留在忽略的 `review/` 目录，正式语义进入报告，不将原始聊天写入 manifest。
- 私人收藏库的来源快照、采集 manifest、生成器和目标明确的研究队列：`data/favorites/`。派生索引和可读视图不进入 Git。

## 不进入 Git

- 临时画图及其 JSON、PNG、SVG、预览图等可重建产物统一放在 `tmp/`；该目录只提交 `.gitignore`，不提交目录内产物。
- 飞书、OpenAI、Tailscale 或 SSH 密钥、token、`.env*`、私钥、密码和本机凭据。
- 持续增长的大型原始附件和可重建运行环境。
- `.venv/`、Python cache、测试 cache、IDE 和操作系统文件。
- 通过安装或符号链接得到的 `.agents` / `.claude` 第三方 skills。
- 飞书使用官方全局 `~/.agents/skills/lark-suite/`，入口及业务指南由官方安装与更新，第三方正文不复制进仓库；安装决定与恢复信息见[技能地图](../projects/lifekernel-skills-map.md)。
- `tmp/legacy-weekly-reports/` 中归档的旧周报 `raw/`、`drafts/`、原始 JSON、图片和附件，以及 `feishu/logs/evidence/` 中的 raw-derived 内容。这些内容可能包含聊天中出现的凭据或连接串，私有仓库也不提交。旧周报证据标记为 legacy，仅供历史回查，仍有引用时不因位于 `tmp/` 就直接清理。
- 生成的 HTML 看板、Codex 自动化日志和周期聚合临时输入。
- `.codex/` 中未被显式列入上方清单的本机状态。
- `improvements/evidence/` 中的原始实验材料、历史能力观察和渲染看板；正式决定进入对应 Prompt/Skill 历史或 Wiki，不把原始对话复制进 Git。
- `tmp/` 中的历史个人总控简报、试验工作区、未批准草稿、验证截图和一次性外部源码副本；这些内容不应成为长期唯一副本。
- Wiki 下由 `wiki-retrieval` 生成的 `.okf/` SQLite 索引、锁文件和临时文件。
- `projects/lab/` 中的实验室项目资料与原始附件，以及 `projects/fayu/` 中用于只读分析的 Fayu 外部项目本地克隆；这些内容保留各自的资料或 Git 事实源，不作为 LifeKernel 仓库内容重复提交。

## 提交行为

- 交互任务形成范围清晰、验证通过的阶段成果时，可以主动创建本地提交；汤少坤明确不希望提交、文件归属不清、校验失败或存在敏感信息风险时不得提交。
- 已授权的自动化可以在校验通过后创建本地提交，但只能暂存该次运行负责的目录和文件。
- 自动化开始时目标作用域必须干净；发现既有修改时停止，不得混入或覆盖。
- 交互任务和自动化都必须按明确路径暂存；禁止使用 `git add -A` 或提交任务开始前已有的无关修改。
- 不自动 push、amend、rebase、reset 或改写历史。
- Git 提交权限不能绕过正式 Wiki 的来源、冲突、日期、复核和禁入数据边界；Agent 推断、歧义内容和未经核验的第三方客观主张不得借自动提交写成稳定事实，可按合同保留为 `status: draft` 或在正文中明确主体归因。

## 上库前检查

1. 运行 `git status --short --ignored` 确认新文件的分类。
2. 检查 staged diff 中是否出现 `secret`、`token`、`password`、`api_key` 或私钥内容。
3. 单个大文件和可重建二进制文件不应直接进入 Git；确有长期保存需求时单独评估 Git LFS 或对象存储。

## 模板化目标（待定方案）

2026 年 10 月 19 日，汤少坤提出将 LifeKernel 做成模板仓库，同时要求继续用 Git 保存自己的日常 Wiki 记录；随后进一步询问其他使用者如何同步模板的后续更新。仓库组织与升级方式仍在讨论。[本人意向与问题](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

## 决定与迁移历史

### 2026 年 9 月 8 日：按所有权与生命周期放置

汤少坤指出 `.lifekernel/` 已堆积大量用途不明的目录，并要求重新判断为什么数据放在那里、为什么不进入 Git。LifeKernel 因此取消“只要不进 Git 就放入 `.lifekernel`”的默认做法。首轮迁移记录如下：

- 私人收藏来源快照、manifest、生成器和研究队列迁入 Git 跟踪的 `data/favorites/`；派生索引和视图保持忽略。
- 已确认的改进项与聚合 JSON 快照迁入 Git 跟踪的 `improvements/`；原始实验材料和 HTML 看板保持忽略。
- 日报项目对话回补快照迁入 `feishu/logs/evidence/backfills/`；四份已被新口径取代的 2026-09-06 中间快照移入系统回收站。
- AnyDoc 安装迁入 XDG cache，DATGS Wiki 镜像迁入 XDG data，蓝藻论文导入暂存迁入对应 `projects/lab/` 目录。
- 旧总控简报、运行日志、草稿、验证截图和一次性 DATGS Wiki 工作副本集中到 `tmp/legacy-lifekernel/`，明确为待清理材料，不再继续增长。
- DSH 构建包迁入 `dsh-extensions/.artifacts/`；2026 年 9 月 8 日通过仓库安装器重写当前 Web profile，使其直接引用模块 artifact，随后删除兼容链接和 `.lifekernel/`。历史 DSH 切换备份改为引用备份自带的 `profile-artifacts/`，不再依赖项目目录。
- 根目录 `output/` 中可长期审计的系统提示词重建稿迁入 `research/system-prompts/`，空的 ImageGen 输出目录随之删除；无项目消费者的 `config/mcporter.json` 直接删除，不迁入 `tmp/`。

### 2026 年 10 月 19 日：策略统一纳入 Wiki

汤少坤提出，Git 数据策略应纳入 Wiki。原根目录文件的放置判断、Git 纳入范围与提交规则合入本页，根目录文件移除；`AGENTS.md`、相关 Skill 和文档统一链接本页。[本人要求](conversation://lifekernel/2026-10-19-git-data-policy-wiki)

### 2026 年 10 月 19 日：旧周报证据标记为 legacy

本人提出将旧 `周报/` 收入临时区并标记为 legacy。核对后，正式周事实、分析和简报已在 `feishu/logs/weeks/`，旧目录仅剩 8 个历史周的 raw、drafts 和附件。沿用仓库现有的 `tmp/`，将原目录整体移至 `tmp/legacy-weekly-reports/`，原有 1,964 个文件全部保留；状态和恢复方式见本机归档目录的 `README.md`。[本人要求](conversation://codex/01a14fd6-b520-7453-8262-5c6738023d56)

当前资料中的原始证据路径改为归档位置，正式报告入口保持 `feishu/logs/weeks/`；历史报告的 `migrated_from` 继续记录当初迁移前的路径。归档不再参与自动采集，部分历史报告和联系人资料仍引用其中证据，清理前须确认引用不再需要或已有可恢复副本。
