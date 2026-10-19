---
type: Project Note
title: LifeKernel 模板复用与上游更新
description: 全量范围已选定：核心、采集复盘、自动化、存储及 RustFS、产品经理与 PDF；收藏和 DSH 留私人，配置随能力，尚未接入上游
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

# LifeKernel 模板复用与上游更新

## 本人的目标与已确认选择

2026-10-19，本人希望把 LifeKernel 的公共能力供他人复用，同时继续通过私有 Git 保存自己的日常 Wiki 和全部旧历史，并持续接收公共更新。“开个分支”是在讨论拆分方式，没有要求把私人历史直接发布。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人回复“ok 就这个路子”，接受 Quartz 式路线：建立无私人祖先的公共根 T0，现有私人仓库一次性合并接入，以后普通 Git merge；新用户 clone 公共历史，以公共仓库为 upstream、自己的私有仓库为 origin。Git 祖先关系与 GitHub fork、模板按钮的区别及行业依据见[调研报告](../research/lifekernel-template-upstream/2026-10-19/调研报告.md)。

本人随后要求开始首批提取，提出人格也应模板化；又要求使用 AGENTS.ini.md、将模板放进 .codex，并明确“Jarvis还是改成Assistant吧”。公共默认名称据此使用 Assistant，三个模板为 `.codex/templates/AGENTS.ini.md`、`Assistant.ini.md` 和 `config.toml`。规则合入 AGENTS 初始化模板，说明合入 README，不另设 docs；当前私人活动 Jarvis 保留。

本人最新明确“人工搬运没关系”，重点是“哪些是 LifeKernel 的功能”“怎么拆分为有关联的两个仓库”“本地怎么改才能解耦”。三个模板更新后可以人工采纳，自动同步指令不构成当前要求。[本人最新补充](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

同轮进一步要求“不止首批”“全部一起考虑”，并要求解释两个原本无共同历史的 Git 仓库为什么能够合并。随后明确“dsh不需要迁移”，DSH 扩展、开发技能与部署配置留在私人实例。本人要求由 Jarvis 列出哪些需要、哪些不需要的建议，再由本人直接决定功能范围；这轮先完成范围讨论，原 v4 方案的先接入 T0、后决定其余功能的安排不再作为当前执行顺序。具体建议与回答记录见[事前判断](lifekernel-pre-question-judgments.md#2026-10-19--20--lifekernel-公共版的全量功能范围)。

2026-10-19 20:12，本人选择功能表的“1 2 3 5 6 7 8”：在已提取核心之外，纳入来源采集、日周月年复盘、定时准备与通知样板、通用对象存储及证据归档恢复、RustFS 部署运维、产品经理 Skill、Markdown 转 PDF。收藏未选，和 DSH 一起留私人。本人允许字体内嵌；要求配置与所属 Skill 绑定，能不配置的就不配置，不增加 `.lifekernel` 这类全局目录；飞书等安装写入仓库初始化流程。这是公共版范围与设计约束的选择，尚未实际提取其余模块或执行首次合并。

## 当前方案与真实状态

Jarvis 据此将方案聚焦到功能所有权和实例输入：公共维护可复用实现，私人保留同路径源码、自己的配置与 Wiki，通过 Git 合并更新，运行时各自使用本实例源码。此前围绕模板不能自动同步、因此需要额外公共指令层的建议撤回；三个初始化模板可以继续保留。这是本轮技术建议，不表示本人已批准全部实现细节。

全量范围按上文的本人选择确定，不以现有 T0 的文件数量界定最终功能。实际 AGENTS、人格、来源选择、身份、通知授权、Wiki 和轻量状态属于私人实例。功能地图、配置归属、初始化和 Git 接入机制统一见[全量拆分方案](../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md)；Git 数据边界继续遵守[数据策略](../decisions/lifekernel-data-placement.md)。

公共候选位于 `/home/Shaokun.Tang/Projects/LifeKernel-public-t0`，main 为 `41834b22ce0a2f9abd8c520aa74661afd11bba22`，51 个跟踪文件。根提交和标签 t0 为 `5f0e0fcf8f6586d35d627433b55de06f4461d37f`，无私人祖先。首批包含三份模板、记忆检索与 7 个通用 Skills；对应版本的独立审阅和运行验证见[提取验收](../research/lifekernel-template-upstream/2026-10-19/T0首批提取与验收.md)。

首批核查以私人 `46cdb40`、公共 `41834b2` 为基线：双方没有 remote、没有共同祖先，私人目录还没有 `.codex/templates/`。本轮全量方案已纳入私人 `a4dd863` 的存储实现变化，v6 独立复审通过；公共候选仍为 `41834b2`，首次上游接入尚未执行。现有私人目录继续运行 Jarvis；这次只形成并审阅本地解耦方案，没有迁移运行配置或提取后续模块。自有内容的公开许可、发布目标和远程发布也尚未处理。
