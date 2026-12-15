---
type: Project Note
title: LifeKernel 能力源与 LifeKit 公共发布
description: LifeKernel 先实践验证，LifeKit 按功能提取；已取消 upstream，12项Skill分组与初始化模板更新已发布至公共 main 0614de2
tags: [lifekernel, git, template, upstream]
status: draft
sources:
  - id: public-update-20261107
    resource: https://github.com/Krual-T/LifeKit/tree/0614de2fed6cb820a7d4c7f16c690de96d438687
    author: LifeKit contributors
  - id: skill-packs-and-initialization-20261107
    resource: conversation://codex/01a1b18f-8658-7222-a001-83f421585de7
    author: human:tang-shaokun
    title: 批准迁移并调整 pack 组织，补充核对 Assistant 与 AGENTS 初始化模板
  - id: cancel-upstream-and-audit-20261106
    resource: conversation://codex/01a1b18f-8658-7222-a001-83f421585de7
    author: human:tang-shaokun
    title: 盘点待同步 Skill，并按私人侧先实践的约定取消 upstream
  - id: synchronization-audit-20261106
    resource: /semantic/entities/projects/lifekernel/upstream/2026-11-06/%E5%90%8C%E6%AD%A5%E7%9B%98%E7%82%B9.md
    author: agent:jarvis
  - id: native-initialization-approval-20261105
    resource: conversation://codex/01a1aa6c-c0e8-7a00-982a-7d2129576805
    author: human:tang-shaokun
  - id: native-initialization-validation-20261105
    resource: command://LifeKit/native-initialization/2026-11-05
    author: agent:jarvis
  - id: owner-clarification
    resource: conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1
    author: human:tang-shaokun
  - id: research-20261019
    resource: /semantic/entities/projects/lifekernel/upstream/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: t0-extraction-design
    resource: /semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E6%8F%90%E5%8F%96%E6%96%B9%E6%A1%88.md
    author: agent:jarvis
  - id: t0-extraction-result
    resource: /semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E9%A6%96%E6%89%B9%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md
    author: agent:jarvis
  - id: review-extraction-result
    resource: /semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md
    author: agent:jarvis
  - id: optional-title-plugin-choice
    resource: conversation://codex/01a154b8-f01d-7522-84c2-e2240fe6a4f4
    author: human:tang-shaokun
  - id: release-readiness-check
    resource: command://LifeKit/release-readiness/2026-10-20
    author: agent:jarvis
  - id: public-release-approval
    resource: conversation://codex/01a154b8-f01d-7522-84c2-e2240fe6a4f4
    author: human:tang-shaokun
  - id: public-github-repository
    resource: https://github.com/Krual-T/LifeKit
    author: LifeKit contributors
  - id: private-first-workflow-20261022
    resource: conversation://codex/01a1622f-c36d-7ed3-aa16-18acddeb2053
    author: human:tang-shaokun
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
---

# LifeKernel 能力源与 LifeKit 公共发布

## 当前协作方向（2026-11-07）

2026-11-06，本人提出应由 LifeKernel 产生改动，再由 KIT 按需拉取；随后明确“按之前的约定，我们把上游的直接取消掉就好了”。已移除 LifeKernel 指向本地 LifeKit 的 `upstream` 远程，核对 `git remote` 为空，现有 main 与已接入的公共历史保留。以下历史中的 `git fetch upstream`、`git merge upstream/main` 属于此前的接入流程。

日常能力在 LifeKernel 开发和实际使用，成熟后由 LifeKit 按功能提取、去除实例内容并验证。LifeKit 继续维护独立公共历史和发布入口；公共候选从 LifeKit 的历史建立，只带入选定功能的文件改动。今后需要采纳 KIT 独有修复时，按具体内容单独处理。其他使用者从 KIT 建立实例并接收公共更新的方式继续适用。

[同步盘点与交付记录](/semantic/entities/projects/lifekernel/upstream/2026-11-06/%E5%90%8C%E6%AD%A5%E7%9B%98%E7%82%B9.md)先核对了 LifeKernel 的15个项目 Skill 与 KIT 的10个入口。本人随后以“pack 这种组织。方式也改一下吧 go”批准实施，并提醒还更新过 Assistant 和 AGENTS 的 ini 模板。2026-11-07，KIT 本地 `main@0614de2` 已完成12项公共 Skill 的分组、新增与更新；根层保留方法和调研入口，其余归入科研、写作、工程、记忆四个 pack。

本轮版本包含此前的初始化修复 `303b47f`、本次能力迁移 `350be25` 及升级说明 `0614de2`。已核对 `Assistant.ini.md`、`AGENTS.ini.md` 和配置模板的更新均在其中；两份 Markdown 模板的正文与 LifeKernel 当前通用模板一致，AGENTS 中已更新分组路径。163项相关测试、12项真实宿主入口发现、新实例初始化和旧实例升级验证通过。个人实例配置、私人示例、受限 ISO 资产继续留在私人侧，第三方科研入门与 Langfuse 仅提供原作者的可选安装入口。

2026-11-07，本人在审阅 Moonguard 更新计划后以“go”授权实施。已将三个提交推送到公开 GitHub main，API 复核为完整提交 `0614de2fed6cb820a7d4c7f16c690de96d438687`；首发标签 `v0.1.0` 保留。本轮发布仍只有原公共根，无私人祖先。Moonguard 接收该版本的实际结果见[接入与更新记录](/semantic/entities/projects/moonguard-lifekit-migration.md)。

## 本人的目标与已确认选择

2026-10-19，本人希望把 LifeKernel 的公共能力供他人复用，同时继续通过私有 Git 保存自己的日常 Wiki 和全部旧历史，并持续接收公共更新。“开个分支”是在讨论拆分方式，没有要求把私人历史直接发布。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人回复“ok 就这个路子”，接受 Quartz 式路线：建立无私人祖先的公共根 T0，现有私人仓库一次性合并接入，以后普通 Git merge；新用户 clone 公共历史，以公共仓库为 upstream、自己的私有仓库为 origin。Git 祖先关系与 GitHub fork、模板按钮的区别及行业依据见[调研报告](/semantic/entities/projects/lifekernel/upstream/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

本人随后要求开始首批提取，提出人格也应模板化；又要求使用 AGENTS.ini.md、将模板放进 .codex，并明确“Jarvis还是改成Assistant吧”。公共默认名称据此使用 Assistant，三个模板为 `.codex/templates/AGENTS.ini.md`、`Assistant.ini.md` 和 `config.toml`。规则合入 AGENTS 初始化模板，说明合入 README，不另设 docs；当前私人活动 Jarvis 保留。

本人最新明确“人工搬运没关系”，重点是“哪些是 LifeKernel 的功能”“怎么拆分为有关联的两个仓库”“本地怎么改才能解耦”。三个模板更新后可以人工采纳，自动同步指令不构成当前要求。[本人最新补充](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

同轮进一步要求“不止首批”“全部一起考虑”，并要求解释两个原本无共同历史的 Git 仓库为什么能够合并。随后明确“dsh不需要迁移”，DSH 扩展、开发技能与部署配置留在私人实例。本人要求由 Jarvis 列出哪些需要、哪些不需要的建议，再由本人直接决定功能范围；这轮先完成范围讨论，原 v4 方案的先接入 T0、后决定其余功能的安排不再作为当前执行顺序。具体建议与回答记录见[事前判断](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md#2026-10-19--20--lifekernel-公共版的全量功能范围)。

2026-10-19 20:12，本人选择功能表的“1 2 3 5 6 7 8”：在已提取核心之外，纳入来源采集、日周月年复盘、定时准备与通知样板、通用对象存储及证据归档恢复、RustFS 部署运维、产品经理 Skill、Markdown 转 PDF。收藏未选，和 DSH 一起留私人。本人允许字体内嵌；要求配置与所属 Skill 绑定，能不配置的就不配置，不增加 `.lifekernel` 这类全局目录；飞书等安装写入仓库初始化流程。

本人随后明确“开始改吧，复盘的可以最后弄，另一个 agent 还在改复盘的存储位置”。据此先实施独立的公共能力和私人上游接入；采集、复盘、自动化及依赖它们的日证据归档一起后置，待另一任务的存储迁移合入后再按最终布局提取。完整公共范围没有缩减。[实施授权与顺序](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

## 可选信源与按需存储的讨论（2026-10-19）

本人在核对现有 `feishu/` 读取关系后，提出把飞书变成可选信源：建立信源目录，各来源可带脚本、初始化说明等，按插件方式选择多种来源，也可只读取某些 Codex 对话。临时文件放 `tmp/`，默认临时路径和对象存储路径可在 `.env` 配置；材料不一定复制到统一存储，只提供实际可用的阅读途径也可以。本人同时询问自动化是否只需负责触发时间和调用复盘 Skill 的提示词，并说明目前是在澄清一个尚未完全表达清楚的方向。[本人提议](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

这项提议改变了既有 v6 提取方案中“飞书为必需来源”和“日证据统一归档”的前提。公共复盘按用户登记的阅读办法取材，材料可以只有可读入口；现有私人 S3 原件、历史记录和通知授权仍按其原有规则运行。

本机既有日报自动化以每天 23:30 的触发规则，在 LifeKernel 项目中提示使用 `periodic-review` 并读取 `.agents/automations/report-day.md`。这些入口现在转向 Skill 的实际 AGENTS 与 Registry；已选的采集、S3 续聊和通知流程保留为私人扩展。`collect_day.py`、`daily_review.py` 和 `daily_storage.py` 继续服务这些既有任务，公共使用者无需采用它们。[私人实例约定](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/AGENTS.md)

来源由目录、说明和可选工具组成。材料入口应能定位原文并说明实际读取范围；只保留在线入口时，后续内容可能发生变化。跨天续聊的本人补充和引用保存在 Wiki 草稿或实例指定的持久记录中，`tmp/` 用于可清理的工作文件。

本人随后表示“可以这样做”，进一步列出 `sources/`、`Registry.ini.md`、`AGENTS.ini.md` 和 README，说明两个 ini 是初始化模板，可以单独放置；某个 Skill 使用后需要飞书通知等实例规则写进实际 AGENTS。本人也希望使用者自行定义具体复盘需求，并询问公共版是否应提供模板。[实例规则与模板的澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人进一步纠正：两个 ini 属于复盘 Skill，现有采集脚本应进入它的 `sources/`。随后用“用户注册了这些信源，你可以根据每个信源的阅读方式进行每日、周、月、年的复盘”明确预期，并回复“对 开始改”。因此公共 Skill 采用阅读指引：实际 AGENTS 定义个人要求，实际 Registry 登记来源与阅读方式，Agent 依此取材和复盘。新的来源可以只有说明或链接，同类来源可以登记多份；不要求固定 Python 接口、统一采集封存管线、S3 或完整下级报告。原提议将这两个样板放进 `.codex/templates/` 已撤回。[方向核对及回答](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md#2026-10-19--2250--公共复盘-skill-是否需要统一执行管线)

公共在 `.agents/skills/memory-pack/periodic-review/` 提供 `AGENTS.ini.md`、`Registry.ini.md`、`.env.example`、初始化说明及写法示例。私人在同目录维护实际 AGENTS、Registry 和来源参数。公共 `sources/` 提供飞书、Codex、Git、笔记的阅读说明与五个可选脚本。`.env` 只提供临时目录、可选对象存储配置路径和对象前缀，不承载账号、调度或复盘内容结构。[完整改动与验收](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md)

## 2026-11-05：初始化指令更新

本人以“go”批准同时精简 Jarvis、修正两个公共初始化模板及配套说明。公共仓库在独立公共历史中完成本地提交 `303b47f`，只涉及两个 Markdown 模板、配置模板、README 和 `.gitignore`；本轮没有推送，GitHub 的公开版本仍为此前发布的 `v0.1.0`。LifeKernel 的同路径模板与 README 已采用相同正文，实际 Jarvis 的版本与工程偏好归属见 [Jarvis 演进记录](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)。

- `Assistant.ini.md` 是人格与交互指令的初始化底稿，默认身份为通用 Assistant。新实例实际文件为 `.codex/model-instructions/Assistant.instructions.md`，通过 `.codex/config.toml` 的 `model_instructions_file` 加载；改名时同步配置路径与维护链接。
- `AGENTS.ini.md` 参考 LifeKernel 的结构，整理为记忆地图、记忆维护、项目运行边界与最近，移除手动读取根人格文件的要求和过程性说明。人格、独立判断与第一性原理放在助手指令中。
- README 的新建、提交与现有实例更新说明采用原生路径。初始化在任一目标已存在时停止，已有私人实例继续保留自己的文件名与加载入口，按模板差异采纳内容。`.gitignore` 放行整个 `.codex/model-instructions/`，凭据和宿主运行状态仍按原规则忽略。

隔离空实例按 README 的原命令初始化成功，生成内容与模板一致；重复运行会停止并保留文件。实际指令可正常加入 Git，运行状态、`.env` 和私钥仍被忽略；AGENTS 链接有效，`wiki-index ensure` 返回 `ok=true`、`fresh=true`。本机 Codex CLI 0.164.0 的只读 `config/read` 验证了两种条件：未信任目录的项目层被停用；隔离的临时宿主配置授予该目录信任后，实际指令路径被正确选中。没有发起模型请求或修改日常宿主信任设置。

公共候选仍只有原来的独立根提交，没有加入私人 AGENTS、Wiki、人格实际文件或私人祖先；变更中未发现已知私人实例标识。后续公开发布按相应授权执行。

## 2026-10-19—11-05 的提取、接入与发布历史

2026-10-19，本人明确选择公共版名称 **LifeKit**；私人实例继续叫 **LifeKernel**。公共目录由提取阶段的 `LifeKernel-public-t0` 改为 `LifeKit`，私人 `upstream` 随之更新。仓库可以不同名，Git 上下游关系由提交祖先决定；名字和目录变化不重建历史。[命名选择](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

2026-10-22，本人明确日常通常在私人侧实践，无法把日常开发改到 Kit。默认流程据此为：在 LifeKernel 开发和实际使用，待改动成熟后提取可复用部分到 LifeKit，验证公共版本，再由私人实例接收公共更新。LifeKit 承接通用能力的整理、验收与发布；公共提取所需的任务工作树不改变日常实践位置。[本人流程澄清](conversation://codex/01a1622f-c36d-7ed3-aa16-18acddeb2053)

私人到公共按功能单独制作补丁，分支从 LifeKit 的公共历史建立，不把 LifeKernel 的私人分支或整段历史合入公共仓库。公共到私人仍使用普通 Git 合并；私人保留同路径源码、自己的配置与 Wiki，运行时使用本实例源码。三个初始化模板继续保留，模板更新后人工采纳，没有额外公共指令加载层或模板同步器。提取与本地提交不代表获得公开发布授权。

全量范围按上文的本人选择确定。实际 AGENTS、人格、来源选择、身份、通知授权、Wiki 和轻量状态属于私人实例。功能地图与 Git 接入机制见[全量拆分方案](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E6%8F%90%E5%8F%96%E6%96%B9%E6%A1%88.md)；其中旧版“通用状态机、必须飞书、统一封存”的复盘计划已由阅读式实现取代。Git 数据边界继续遵守[数据策略](/semantic/methods/decisions/lifekernel-data-placement.md)。

公共仓库为 [Krual-T/LifeKit](https://github.com/Krual-T/LifeKit)，本地位于 `/home/Shaokun.Tang/Projects/LifeKit`，名称调整提交为 `6fcd506`。根提交仍为 `5f0e0fcf8f6586d35d627433b55de06f4461d37f`，无私人祖先。公共能力包括助手三模板、Wiki 导航检索、7 个通用 Skills、产品经理、PDF、通用 S3、RustFS，以及本轮阅读式周期复盘与可选信源工具。公共 PDF 随附可分发思源字体；私人命令显式保留原版宋体、黑体和 Times New Roman。产品经理隐藏库按固定版本恢复；飞书安装写入根 README。

2026-10-20，本人决定为 LifeKit 补充标题整理插件的可选安装入口和配置说明，安装原作者 `znbsf/codex-task-title-organizer` 的版本，不提取本机修改版或新建 fork。根 README 据此说明原作者安装命令、Hook 启用、默认检查轮次、实例配置和命名偏好；默认不创建生效配置。本次只更新文档，本机已安装的修改版保持原状，其修改历史仍见[标题插件记录](/semantic/entities/projects/codex-task-title-organizer.md)。[本人选择](conversation://codex/01a154b8-f01d-7522-84c2-e2240fe6a4f4)

私人通过双父合并 `bf0cdc26525a3c10b9b92017bdb16d252a30d5d7` 接入公共历史：第一父为原私人 `a223d00`，第二父为公共 `5b07b60`。私人恢复引用为 `codex/before-public-upstream`；当时 `upstream` 指向 `/home/Shaokun.Tang/Projects/LifeKit`，后续用普通 fetch、merge 接收公共更新，无须再使用 `--allow-unrelated-histories`。2026-11-06 已取消该远程，现行协作方向见本页开头。公共仓库没有私人祖先，`origin` 指向 `https://github.com/Krual-T/LifeKit.git`；本地公共 `main` 跟踪 `origin/main`。

本轮复盘公共提交 `4986f8c` 已合入 LifeKit main，LifeKernel 经普通合并 `d6204d8` 接收并合入自己的 main。完整复盘与存储归档离线回归共 298 项通过；本机排除名单迁入 Skill，保持全部 44 条记录，原 S3 前缀和定时配置沿用。逐项提取方式、实际路径与验证边界见[复盘验收记录](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md)。

2026-10-20，全公共仓库审阅未发现必须访问私人 LifeKernel、作者账号或机器的运行依赖；发现的旧周报目录扫描、宿主时区依赖及数字任务完成时间漏标已修复。公共修复提交 `41e3cc6`，私人普通合并接入提交 `23b882b`，73 项相关离线测试通过。具体影响、修法及未验证的外部能力见[公共耦合审阅](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md#公共耦合审阅2026-10-20)。

同日发布前检查覆盖截至 `ca22822` 的 10 个公共提交：仅有独立 T0 根，未包含私人 Wiki、飞书账号文件或实际 `.env`；按已知私人标识与常见凭据格式检索未发现私人资料或实际凭据，早期 README 中的 `Jarvis.ini.md` 只是改名示例。标题插件的实例配置原被忽略，已由公共提交 `745c909` 放行 `.codex/task-title-organizer.json`，其余本机状态和凭据仍被忽略。检查当时 GitHub 登录账号为 `Krual-T`，`Krual-T/LifeKit` 返回 404；预检查阶段没有创建或上传仓库。[检查记录](command://LifeKit/release-readiness/2026-10-20)

随后本人回复“发布”，按已说明的公开仓库与 MIT 方案完成首次发布。公共提交 `ab10cc9` 增加 MIT `LICENSE`，将 README 中的仓库地址换成真实地址，明确原创内容、第三方材料和实例个人内容的许可边界。匿名 GitHub API 返回 `visibility: public`、默认分支 `main` 和 MIT 许可。[发布授权](conversation://codex/01a154b8-f01d-7522-84c2-e2240fe6a4f4) · [公开仓库](https://github.com/Krual-T/LifeKit)

本人随后要求将 `t0` 换成正式标签。首发采用带注释的 [`v0.1.0`](https://github.com/Krual-T/LifeKit/tree/v0.1.0)，指向包含全部首发功能、MIT 许可和版本说明的 `1e068c4`；原 `t0` 仅指向最初的提取基线，已从 GitHub 和本地移除，原提交历史保留。`main` 和 `v0.1.0` 已推送至 GitHub。LifeKernel 在本地通过普通合并接收发布更新，私人历史、Wiki 和配置没有推送到公共仓库。

名称调整覆盖公共 README、初始化模板、项目元数据、工具帮助和引用说明。S3 配置、RustFS 服务和 AnyDoc 缓存继续使用既有 `lifekernel` 路径；不为品牌改名搬迁运行文件或触碰另一任务的复盘存储迁移。共享 Wiki 导航标题改为通用的“Wiki”，实例名称与助手名称仍由各自维护。

Jarvis 的实际加载、个人 Wiki、飞书、复盘、收藏、DSH 和实际宿主配置保留；本轮未重启 RustFS、注册自动化、发送消息或切换用户级工具。新实例初始化、后续普通合并、真实私人接入的 65 项 Wiki/检索回归，以及 PDF 和存储验收见[提取与接入记录](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E9%A6%96%E6%89%B9%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md#独立能力扩展与真实私人接入)。
