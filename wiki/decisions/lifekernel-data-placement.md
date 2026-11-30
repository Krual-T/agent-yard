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
  - id: wiki-layout-approval-20261124
    resource: conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924
    author: human:tang-shaokun
  - id: workspace-closeout-20261020
    resource: conversation://codex/01a1583c-5aef-74a3-b4f0-6324bd039ca4
    author: process:codex
  - id: owner-development-rules-location-20261019
    resource: conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204
    author: human:tang-shaokun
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

2026年11月24日，本人批准 [Wiki 分层、ingest 与归档方案](../projects/lifekernel/wiki-organization-ingest.md)：日常与过程记录使用 journal；可复用知识使用 topics；精读来源摘要使用 sources，PDF 等原件保存到 RustFS。接收暂存位于 `tmp/ingest/<材料>/`；原件按指定版本回读核验、正文及导航验证并提交后，再清理本次暂存。每周整理、每月归档明确结项的项目，原件保留策略沿用现有授权。

2026 年 10 月 19 日，汤少坤选择先试用 RustFS，并明确纠正归档范围：飞书正式日志、个人复盘和研究正文归 Wiki，证据与业务数据进入对象存储；收藏按平台组织、不加日期层，旧周报证据放入 `legacy`。本人要求按实际用途分清保留与剔除；此前“完整 research 进入对象存储”已由最新说明替代，对 `improvements/` 也不再整目录照搬。[本人确认与纠正](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

| 内容 | 目标位置 |
| --- | --- |
| 正式日、周、月、年事实、分析及个人复盘内容 | `wiki/journal/` 管理完整正文，日目录为 `days/YYYY/MM/DD/`；有用的本人纠正、感受与决定保留陈述时间和会话来源 |
| 每日原文、附件、被采用的提取稿、会议转写等补充原件及有用的历史回补证据 | 自控设备上的对象存储，Wiki 通过稳定引用访问；复盘正文不再复制一份进入对象存储 |
| `data/` 中的业务数据，包括收藏数据、来源清单和仍有用途的队列 | 纳入对象存储；收藏采用 `data/favorites/<平台>/`，不加日期层，日期与覆盖信息保存在元数据中 |
| `research/` 中的研究报告、分析与结论 | 按用途归入 `wiki/topics/`（复用知识）、`wiki/projects/`（设计与交付）或 `wiki/journal/`（过程），精读外部输入摘要进入 `wiki/sources/`；Wiki 保存正文和来源 |
| 研究原文快照、附件、实验数据等依据 | 由 Wiki 页面引用，目标为对象存储 `data/wiki/<主题>/`；活跃实验代码继续按代码维护 |
| 旧周报仍有用的独有证据 | 归入 `data/legacy/weekly_log/<周>/`，只作历史回查，停止新增周报 raw |
| 旧 `improvements/` 历史评估材料 | 本地目录已按本人要求删除；信源观察归 Wiki，保留的评估依据归 `data/wiki/lifekernel-evolution/`，其余退出长期资料库；去向与恢复位置见[归档记录](../projects/lifekernel/evidence-storage.md#improvements-清理) |

活跃生成器、Skill 和程序配置仍按代码维护，收藏程序统一位于 `scripts/favorites/`；用于解释研究或实验的脚本版本可以随资料保存冻结副本。运行进度和通知回执由所属模块保存到对象存储，凭据留在原凭据系统。本机日锁统一位于主工作区 `tmp/periodic-review/locks/`，供同机工作树共用，不提供多设备并发协调。

同日，本人进一步明确日常直接访问 RustFS，不需要常驻本地缓存。已归档原件以 `s3://lifekernel/<key>` 在 Wiki 正文与来源中引用；收藏查询在内存中处理已发布版本，不保存磁盘索引和视图。日采集 run manifest、latest、archive 和 review 状态也保存到 S3，不进入 Git、不留本地副本。未完成采集和上传前材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，核验回执与远端对象后连本地 manifest 一并清理；失败保留现场。必须接受文件路径的工具使用临时下载，结束后清理。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

本人实质补充及时写入 Wiki draft `reflection.md`，不等收尾才保存，也不依赖本地 dialogue。待聊提要由 `ready` 上传 S3 后清 tmp，本人明确收尾才 `finish`；成稿并 finalize 后删除远端 brief 当前版本。状态流转、旧 prepared 的一次性迁移链接与清理细则集中在[存储入口](../../scripts/rustfs/README.md#本地工作材料与清理)。

完成后的复盘提要、重复草稿及旧流程展示退出长期归档；`backfills/` 和 `improvements/` 中有用的分析归 Wiki，原件与实验数据归对应证据主题，不延续独立分类。收藏旧快照需按内容 ID 合并后再处理；review 中的有用内容先接入 Wiki 并修改消费者，不能直接删除仍被事实页引用的唯一记录。逐项依据见[范围分析](../projects/lifekernel/storage/2026-10-19/调研报告.md#目录纳入范围)。

**RustFS 已在个人 ThinkPad 部署；126 篇研究正文、正式日志与个人复盘已归入 Wiki，收藏及被采用的日证据接入对象存储。** 两篇蓝藻稿包含本人授权的未提交修改。旧周报证据已归档至 `data/legacy/weekly_log/`；实验代码和项目数据留在项目原位，Wiki 记录路径和版本。精读原件和核心证据按下文边界筛选。实施和恢复验证见[对象存储与知识归档](../projects/lifekernel/evidence-storage.md)。

## 放置判断

| 数据性质 | 位置 | Git |
| --- | --- | --- |
| 小型、持续有用、难以可靠重建、需要跨设备恢复或审计 | 对应业务目录 | 进入 |
| 长期与短期记忆，包括知识、经历、感受、灵感和工作状态 | `wiki/` | 进入 |
| 静默日摘要、每周复盘简报和通知回执 | RustFS `data/daily_log/YYYY/MM/DD/summary.md` 与 `data/weekly_review/YYYY/YYYY-Www/`；新日采集原件仅临时使用，不上传散件 | 不进入；本人收尾后的 `wiki/journal/weeks/YYYY/YYYY-Www/review.md` 和常青更新按 Wiki 规则处理 |
| 历史封存报告的原始证据、运行清单与状态 | 保留对象存储 `data/daily_log/YYYY/MM/DD/` 下既有归档与引用 | 不进入；旧 facts/analysis/reflection 保留 |
| 模块构建产物 | 所属模块的忽略目录，如 `dsh-extensions/.artifacts/` | 不进入 |
| 实验室附件和外部项目材料 | `projects/lab/` 或对应外部事实源 | 不重复进入 |
| 一次性任务工作区 | `tmp/` 或 `mktemp -d` | 不进入，任务结束清理 |
| 可重新安装或计算的缓存 | `${XDG_CACHE_HOME:-$HOME/.cache}/lifekernel/` | 不进入 |
| 机器本地备份副本 | `${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/` | 不作为当前仓库内容进入 |
| 密钥、token、Cookie、私钥和可重放鉴权材料 | 原凭据系统 | 禁止进入 |

### RustFS 与任务暂存

- **本机个人记忆与知识附件库。** LifeKernel 的 RustFS 仅通过 `127.0.0.1` 访问。只归档个人数据快照（飞书、日摘要、收藏）及 Wiki 正文直接引用的少数精读原件与核心证据。后者保存到 `s3://lifekernel/data/wiki/<主题>/`，Wiki 保留可回读的版本 URI。
- **项目资产留在原位。** 远端训练数据、模型权重、批量图片、业务知识库及 OSS 原件留在对应服务器或业务存储，不同步到本机 RustFS。Wiki 记录原路径与版本。
- **临时产物验收后清理。** 一次性回归截图、大体积诊断 JSON 和中间文件在任务期间放 `tmp/`，验收后直接清理，不归档。确需作为 Wiki 长期引用的原件或核心证据，上传并按返回版本回读核验后再清理本地副本；核验失败或归属不明的材料保留现场。
- **个人日快照优先按日聚合或打包。** 同一日的原件和证据优先归为一个包或少数聚合对象，避免批量写入零碎小对象。存量对象和现行归档读写格式保持原样；[当前归档脚本](../../scripts/archive_daily.py)尚未切换到按日打包。

`.lifekernel/` 已于 2026 年 9 月 8 日停用，不再作为项目目录或通用忽略边界。新代码不得重新创建它，也不得把目录名当成生命周期或保密保证；数据必须直接进入上表所列的实际所有者位置。

## 进入 Git

- 项目指令、[通用开发协作原则](../projects/development.md)、自动化入口和依赖定义：`AGENTS.md`、`CLAUDE.md`、`wiki/projects/development.md`、`.agents/automations/`、`pyproject.toml`、`uv.lock`。开发协作正文在 LifeKernel 统一维护，本机由仓库根 [`AGENTS.md`](../../AGENTS.md) 提供入口。
- LifeKernel 自有自动化与技能：`.agents/skills/memory-pack/periodic-review/`、`.agents/skills/memory-pack/using-wiki/`、`.agents/skills/engineering-pack/orchestrate-subagents/`、`.agents/skills/engineering-pack/write-technical-design/`。
- LifeKernel 自有、profile 无关的 OKF Wiki 检索工具与集成模板：`projects/okf-retrieval/`。该目录虽位于默认忽略的 `projects/` 下，但作为可复用工具代码精确放行；派生索引和部署副本不进入 Git。
- Codex Yard 源码、测试、说明与运行必需的固定界面和工具适配器快照：`projects/codex-yard/`。2026-10-30 按本人要求迁回 LifeKernel 统一维护，独立仓库 `main` 历史随源码导入；模块 `.local/`、依赖、凭据与私人验收材料继续忽略。[维护位置决定](../projects/agent-task-workbench.md)
- 项目级 Codex 配置、固定上游模型目录与 Jarvis 指令资产：`.codex/config.toml`、`.codex/model-catalogs/`、`.codex/model-instructions/`。实际指令固定为 `Jarvis.md`，由项目配置直接加载；`CHANGELOG.md` 记录变化，Git 保存精确历史，`baseline/` 保存注明来源的上游比较材料。维护约定见 [Jarvis 指令说明](../../.codex/model-instructions/README.md)，当前状态见 [Jarvis 演进记录](../projects/lifekernel/jarvis-assistant.md)。
- 有明确消费者且不含密钥的共享配置，放在消费者所属模块并进入 Git；无消费者的配置直接删除，不为保留目录而保留。
- 有持续用途的研究报告、分析和结论按用途进入 `wiki/topics/`、`wiki/projects/` 或 `wiki/journal/`；保留来源、适用日期与验证边界，不因迁移自动升级为已人工复核。`research/` 当前仍保存活跃实验代码和配套资料，原始资料的对象存储迁移另行筛选实施。
- 项目级技术设计审阅角色：`.codex/agents/technical_design_reviewer.toml`；只保存角色说明与只读设置，不保存运行会话或鉴权信息。
- 飞书知识：`feishu/身份/`、`feishu/联系人/`、`feishu/群组/`。
- 日、周、月、年的 OKF 事实、分析、本人复盘、索引和最终日志：`wiki/journal/`（包括历史周报最终事实、分析和简报）。原始证据不进入 Wiki。
- Wiki 中以后仍需回想的长期和短期记忆、索引和更新日志：`wiki/`。Wiki 是跨对话记忆的唯一持久存储；`AGENTS.md` 提供记忆入口，通常指向近期相关的短期记忆，移除入口不删除对应 Wiki 页面。汤少坤本人直接、明确、以后仍需回想且无冲突的私人或敏感叙述可以进入当前私有仓库，不要求再次批准文件写入；推断、歧义、冲突和第三方未经核验的客观主张仍需确认。
- 经人工确认的设备与访问资产：设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明；不含任何认证材料或短期运行状态。
- 私人收藏库的生成器、同步入口和说明：`scripts/favorites/`。稳定平台数据与发布清单以 RustFS 为权威，日常直接读取并在内存查询，不保留磁盘索引和视图；收藏精读摘要进入 `wiki/sources/`，可复用结论进入 `wiki/topics/`，阅读流水进入 `wiki/journal/`。本地不再使用 `data/favorites/`，S3 对象路径继续采用 `data/favorites/`。
- 共用对象存储客户端及部署说明：`scripts/object_store.py`、`scripts/archive_daily.py`、`scripts/rustfs/`；本机凭据与卷数据不进入 Git。

## 不进入 Git

- 临时画图及其 JSON、PNG、SVG、预览图等可重建产物统一放在 `tmp/`；该目录只提交 `.gitignore`，不提交目录内产物。
- 飞书、OpenAI、Tailscale 或 SSH 密钥、token、`.env*`、私钥、密码和本机凭据。
- 持续增长的大型原始附件和可重建运行环境。
- `.venv/`、Python cache、测试 cache、IDE 和操作系统文件。
- 通过安装或符号链接得到的 `.agents` / `.claude` 第三方 skills。
- 飞书使用官方全局 `~/.agents/skills/lark-suite/`，入口及业务指南由官方安装与更新，第三方正文不复制进仓库；安装决定与恢复信息见[技能地图](../projects/lifekernel/skills-map.md)。
- S3 中的日摘要、周简报和周通知回执，旧 `data/daily_log/` 中的 run manifest、latest、archive、review manifest，以及上传前的临时材料。正式周复盘中的本人补充按长期价值保存，原始聊天不复制到对象清单。
- S3 `data/legacy/weekly_log/` 中的旧周报 raw、drafts、原始 JSON、图片和附件，以及日证据和旧 `feishu/logs/evidence/` 中的 raw-derived 内容。这些内容可能包含聊天中出现的凭据或连接串，私有仓库也不提交。旧周报证据仅供历史回查；未结束的 `.incomplete` 迁入 tmp 时保留一次性原路径链接，维持冻结原文与预算，正常 seal 后清链接。
- 收藏平台文件、发布 manifest、旧日期快照和索引视图：已合并上传对象存储，旧快照从当前 Git 树退出，历史提交与本机迁移备份仍可恢复。
- 生成的 HTML 看板、Codex 自动化日志和周期聚合临时输入。
- `.codex/` 中未被显式列入上方清单的本机状态。
- 历史评估的原始测量数据与冻结审计脚本保存于 S3 `data/wiki/lifekernel-evolution/`；有用分析和正式决定进入 Wiki 或所属 Prompt/Skill 历史。旧 `improvements/` 已删除，不把原始对话或可重建看板复制进 Git。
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

## 公共上游与私人 Git

私人 Wiki 继续由当前私有 Git 保存；公共版本从独立、干净的历史起步，不改变本页的数据禁入边界。已确认的上游路线、T0 提取进展和未实施事项统一见[模板复用与上游更新](../projects/lifekernel/template-upstream.md)。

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

本人提出将旧 `周报/` 收入临时区并标记为 legacy。核对后，正式周事实、分析和简报已在 `wiki/journal/weeks/`，旧目录仅剩 8 个历史周的 raw、drafts 和附件。当时先移至 `tmp/legacy-weekly-reports/`，原有 1,964 个文件全部保留。[本人要求](conversation://codex/01a14fd6-b520-7453-8262-5c6738023d56)

当前资料中的原始证据路径改为归档位置，正式报告入口保持 `wiki/journal/weeks/`；历史报告的 `migrated_from` 继续记录当初迁移前的路径。归档不再参与自动采集，部分历史报告和联系人资料仍引用其中证据，清理前须确认引用不再需要或已有可恢复副本。

### 2026 年 10 月 19 日：研究正文归 Wiki，旧周报证据归 legacy

本人确认研究正文属于 Wiki、旧周报证据应放入 legacy，并授权开始修改。本轮将 124 篇已有研究正文迁入 `wiki/research/`，补充 OKF 元数据和原 Git 来源，保留研究记录的日期与事实边界；正文、来源和附件链接同步调整。两篇已有未提交修改的蓝藻文稿未移动，避免接管未完成工作。原始 Prompt 快照、程序生成的实验结果、数据模板及发布产物继续作为资料，不按 Markdown 后缀全部迁入 Wiki。[本人要求](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

旧周报证据从临时区移至 `data/legacy/weekly_log/`，移动前后核对 1,965 个文件（含归档说明）的相对路径和大小一致，原有 1,964 份证据未删除；随后更新归档说明和引用。本机目录被 Git 忽略，同日后续已上传 RustFS；独立备份仍待落实。迁移可通过 Git 恢复正文旧路径，并将旧周报目录移回原位置；无需改写历史。

### 2026 年 10 月 19 日：RustFS 部署与核心迁移

本人进一步授权两篇有未提交修改的蓝藻稿一并迁移，并要求开始 RustFS 部署、日报／复盘归并与收藏迁移。原稿修改先形成 `c7a80f9` 本地提交，再随完整正文迁入 Wiki；正式报告 200 篇与 16 篇已收尾个人复盘进入 `wiki/logs/`。95 份 sealed manifest 保持字节不变，活动状态、通知回执和待聊语义不变。[本人授权](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

RustFS 单机服务只监听本机，桶启用版本控制。84 个被事实、复盘或 latest 引用的日 run、外置补充材料、legacy 旧周报与合并后的收藏已上传；已归档原件按 S3 URI 直读。该阶段曾保留本地轻元数据、状态与未上传材料，后续运行约定已调整为清单和状态也进入 S3，仅在 tmp 暂存未成功上传的材料，具体迁移与验证见[实施记录](../projects/lifekernel/evidence-storage.md#本地副本与后续使用)。收藏来源从当前 Git 树退出，通过固定版本清单读取、内存查询；原队列中唯一的 PDF 解析分析全文移入 Wiki，代码继续按原所有权维护。具体数量与后续范围见[实施结果](../projects/lifekernel/evidence-storage.md#当前实施结果)。

### 2026 年 10 月 20 日：工作区收尾与未完成重组保全

本人要求处理工作区积压。复盘证据修复 `9a91a3d` 通过现有 13 项生命周期测试后合入 `main`；已合入且没有未交付内容的旧工作树按占用与忽略文件检查结果回收，保留 Git 分支和提交。[本次处理](conversation://codex/01a1583c-5aef-74a3-b4f0-6324bd039ca4)

旧 `wiki-curation` 工作树有 61 个变更条目，属于未完成的目录重组，并包含指向尚不存在页面的引用。本轮没有将旧重组覆盖到当前 Wiki；完整现场保存为 stash 对象 `a61567dac81671713d7612cf7dfdb32133a8f1ac`，另由分支 `dev/wiki-curation-wip-20261020` 保持可达，已逐文件核对保存内容。5 份忽略的辅助文件保存在本机 `~/.local/share/lifekernel/backups/workspace-closeout-20261020.DzDXlX/wiki-curation-helpers.tar.gz`。原工作树已回收，恢复时使用 stash apply，不能只 cherry-pick 该引用。

`darpa-review-sources` 留存的约 326 MiB Git 采集验证快照及其检查脚本移入本机回收站；验证结论已在[复盘改造记录](../projects/lifekernel-periodic-review-v2.md)保存，这批试验快照未作为正式日报原件，不另整包归档到 S3。无现有消费者引用的 `tmp/diagrams/` 一并移入回收站。仍被研究报告或生成脚本引用的材料、临时 Git 副本、配置及在用内容保留。

本机恢复步骤与准确位置见[工作区收尾恢复说明](/home/Shaokun.Tang/.local/share/lifekernel/backups/workspace-closeout-20261020.DzDXlX/README.md)。回收站材料尚可恢复，未清空；正式日报和 S3 原件未改动。
