---
type: Project Note
title: LifeKit 公共上游与 LifeKernel 私人实例
description: 公共版定名 LifeKit，与私人 LifeKernel 通过 Git 合并更新；独立能力已提取，复盘链路尚待提取
tags: [lifekernel, git, template, upstream]
status: draft
sources:
  - id: owner-clarification
    resource: conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1
    author: human:tang-shaokun
  - id: research-20261019
    resource: ../research/lifekernel-template-upstream/2026-10-19/调研报告.md
    author: agent:jarvis
  - id: t0-extraction-design
    resource: ../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md
    author: agent:jarvis
  - id: t0-extraction-result
    resource: ../research/lifekernel-template-upstream/2026-10-19/T0首批提取与验收.md
    author: agent:jarvis
---

# LifeKit 公共上游与 LifeKernel 私人实例

## 本人的目标与已确认选择

2026-10-19，本人希望把 LifeKernel 的公共能力供他人复用，同时继续通过私有 Git 保存自己的日常 Wiki 和全部旧历史，并持续接收公共更新。“开个分支”是在讨论拆分方式，没有要求把私人历史直接发布。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人回复“ok 就这个路子”，接受 Quartz 式路线：建立无私人祖先的公共根 T0，现有私人仓库一次性合并接入，以后普通 Git merge；新用户 clone 公共历史，以公共仓库为 upstream、自己的私有仓库为 origin。Git 祖先关系与 GitHub fork、模板按钮的区别及行业依据见[调研报告](../research/lifekernel-template-upstream/2026-10-19/调研报告.md)。

本人随后要求开始首批提取，提出人格也应模板化；又要求使用 AGENTS.ini.md、将模板放进 .codex，并明确“Jarvis还是改成Assistant吧”。公共默认名称据此使用 Assistant，三个模板为 `.codex/templates/AGENTS.ini.md`、`Assistant.ini.md` 和 `config.toml`。规则合入 AGENTS 初始化模板，说明合入 README，不另设 docs；当前私人活动 Jarvis 保留。

本人最新明确“人工搬运没关系”，重点是“哪些是 LifeKernel 的功能”“怎么拆分为有关联的两个仓库”“本地怎么改才能解耦”。三个模板更新后可以人工采纳，自动同步指令不构成当前要求。[本人最新补充](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

同轮进一步要求“不止首批”“全部一起考虑”，并要求解释两个原本无共同历史的 Git 仓库为什么能够合并。随后明确“dsh不需要迁移”，DSH 扩展、开发技能与部署配置留在私人实例。本人要求由 Jarvis 列出哪些需要、哪些不需要的建议，再由本人直接决定功能范围；这轮先完成范围讨论，原 v4 方案的先接入 T0、后决定其余功能的安排不再作为当前执行顺序。具体建议与回答记录见[事前判断](lifekernel-pre-question-judgments.md#2026-10-19--20--lifekernel-公共版的全量功能范围)。

2026-10-19 20:12，本人选择功能表的“1 2 3 5 6 7 8”：在已提取核心之外，纳入来源采集、日周月年复盘、定时准备与通知样板、通用对象存储及证据归档恢复、RustFS 部署运维、产品经理 Skill、Markdown 转 PDF。收藏未选，和 DSH 一起留私人。本人允许字体内嵌；要求配置与所属 Skill 绑定，能不配置的就不配置，不增加 `.lifekernel` 这类全局目录；飞书等安装写入仓库初始化流程。

本人随后明确“开始改吧，复盘的可以最后弄，另一个 agent 还在改复盘的存储位置”。据此先实施独立的公共能力和私人上游接入；采集、复盘、自动化及依赖它们的日证据归档一起后置，待另一任务的存储迁移合入后再按最终布局提取。完整公共范围没有缩减。[实施授权与顺序](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

## 可选信源与按需存储的讨论（2026-10-19）

本人在核对现有 `feishu/` 读取关系后，提出把飞书变成可选信源：建立信源目录，各来源可带脚本、初始化说明等，按插件方式选择多种来源，也可只读取某些 Codex 对话。临时文件放 `tmp/`，默认临时路径和对象存储路径可在 `.env` 配置；材料不一定复制到统一存储，只提供实际可用的阅读途径也可以。本人同时询问自动化是否只需负责触发时间和调用复盘 Skill 的提示词，并说明目前是在澄清一个尚未完全表达清楚的方向。[本人提议](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

这项提议改变了既有 v6 提取方案中“飞书为必需来源”和“日证据统一归档”的前提。后续方案应分别说明信源选择、材料读取、可选归档和复盘流程；目录名、配置键及具体接口尚未作为已实现或已批准的细节。现有私人 S3 原件、历史记录和通知授权仍按其原有规则运行。

本轮核对的实现边界：本机日报自动化配置以每天 23:30 的触发规则，在 LifeKernel 项目中提示使用 `periodic-review` 并读取 `.agents/automations/report-day.md`；采集、归档、待聊和通知规则由仓库内流程执行。当前 `collect_day.py` 仍先解析飞书账号，`daily_review.py` 的通知仍固定读取 `feishu/身份/accounts.yaml`，`daily_storage.py` 将复盘元数据保存到 S3，因此改成可选信源、可选对象存储需要调整实际调用链，不能仅移动文件夹。[采集入口](../../.agents/skills/periodic-review/scripts/collect_day.py)、[复盘状态与通知](../../.agents/skills/periodic-review/scripts/daily_review.py)、[状态存储](../../.agents/skills/periodic-review/scripts/daily_storage.py)

Jarvis 的建议是先用目录、说明、必要脚本和明确选择实现可组合来源，不增加动态插件管理框架；材料入口需能定位原文、说明覆盖时间并实际读取。原件归档可以可选，但跨天续聊所需的进度和引用不能仅存放于可清理的 `tmp/`；只保留在线读取途径时，也不能承诺以后重读得到相同内容。这些是本轮建议，尚未切换私人运行配置或修改公共复盘代码。

本人随后表示“可以这样做”，进一步列出 `sources/`、`Registry.ini.md`、`AGENTS.ini.md` 和 README，说明两个 ini 是初始化模板，可以单独放置；某个 Skill 使用后需要飞书通知等实例规则写进实际 AGENTS。本人也希望使用者自行定义具体复盘需求，并询问公共版是否应提供模板。[实例规则与模板的澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

Jarvis 对这轮澄清的建议：`sources/` 保存可复用的读取能力和初始化说明；Registry 记录实例可用的来源、范围与读取入口；AGENTS 规定某项任务选用哪些来源、通知规则和个人复盘目标；复盘 Skill 保留通用流程与事实处理规则。先在 `AGENTS.ini.md` 中提供可删改的复盘约定，不另加一份必填的复盘配置；实际内容、对话方式、篇幅、正文结构和是否需要行动项由使用者定义。模板可沿用 `.codex/templates/`，初始化后的实际 Markdown 归私人实例。以上是职责与模板建议，未把模板位置或 Registry 接口记作已经迁移完成。

## 当前方案与真实状态

2026-10-19，本人明确选择公共版名称 **LifeKit**；私人实例继续叫 **LifeKernel**。公共目录由提取阶段的 `LifeKernel-public-t0` 改为 `LifeKit`，私人 `upstream` 随之更新。仓库可以不同名，Git 上下游关系由提交祖先决定；名字和目录变化不重建历史。[命名选择](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

公共维护可复用实现，私人保留同路径源码、自己的配置与 Wiki，通过 Git 合并更新，运行时各自使用本实例源码。三个初始化模板继续保留；模板更新后人工采纳，没有额外公共指令加载层或模板同步器。

全量范围按上文的本人选择确定，不以现有 T0 的文件数量界定最终功能。实际 AGENTS、人格、来源选择、身份、通知授权、Wiki 和轻量状态属于私人实例。功能地图、配置归属、初始化和 Git 接入机制的既有基线见[全量拆分方案](../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md)；其中复盘与信源的前提需要按上方的新讨论修订。Git 数据边界继续遵守[数据策略](../decisions/lifekernel-data-placement.md)。

公共候选位于 `/home/Shaokun.Tang/Projects/LifeKit`，名称调整已提交至公共 `6fcd506`；现有 71 个跟踪文件。根提交和标签 t0 仍为 `5f0e0fcf8f6586d35d627433b55de06f4461d37f`，无私人祖先。现已包含三模板、Wiki 导航检索、7 个通用 Skills、产品经理、PDF、通用 S3 和 RustFS。公共 PDF 随附可分发思源字体；私人命令显式保留原版宋体、黑体和 Times New Roman。产品经理隐藏库按固定版本恢复；飞书安装写入根 README。

私人已通过双父合并 `bf0cdc26525a3c10b9b92017bdb16d252a30d5d7` 接入公共历史：第一父为原私人 `a223d00`，第二父为公共 `5b07b60`。私人恢复引用为 `codex/before-public-upstream`；`upstream` 现指向 `/home/Shaokun.Tang/Projects/LifeKit`。以后在私人仓库执行 `git fetch upstream`、`git merge upstream/main`，不再需要 `--allow-unrelated-histories`。公共仓库没有私人祖先，也未配置发布 remote。

名称调整覆盖公共 README、初始化模板、项目元数据、工具帮助和引用说明。S3 配置、RustFS 服务和 AnyDoc 缓存继续使用既有 `lifekernel` 路径；不为品牌改名搬迁运行文件或触碰另一任务的复盘存储迁移。共享 Wiki 导航标题改为通用的“Wiki”，实例名称与助手名称仍由各自维护。

Jarvis 的实际加载、个人 Wiki、飞书、复盘、收藏、DSH 和实际宿主配置保留；本轮未重启 RustFS、注册自动化、发送消息或切换用户级工具。新实例初始化、后续普通合并、真实私人接入的 65 项 Wiki/检索回归，以及 PDF 和存储验收见[提取与接入记录](../research/lifekernel-template-upstream/2026-10-19/T0首批提取与验收.md#独立能力扩展与真实私人接入)。自有内容的公开许可、发布目标和首次发布仍未确定。
