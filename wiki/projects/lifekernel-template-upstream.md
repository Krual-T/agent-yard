---
type: Project Note
title: LifeKernel 模板复用与上游更新
description: 公共候选已将 AGENTS.ini.md、Assistant.ini.md 与配置样板收拢至 .codex/templates；本地验收通过，尚未发布或接入私人主线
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

2026-10-19，本人澄清当前要讨论的是“如何把现有 LifeKernel 变成模板并保留上游关系，以及行业已有做法”，此前“开个分支”不是要求立即开始模板改造。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人希望把 LifeKernel 的公共能力供他人复用，同时继续通过私有 Git 保存自己的日常 Wiki 和全部旧历史，并让本人及其他使用者持续接收公共更新。当前[数据策略](../decisions/lifekernel-data-placement.md#公共上游与私人-git)继续约束私人记录与禁入数据；公共仓库另行提取，不能将现有仓库直接改为公开。

2026-10-19，本人回复“ok 就这个路子”，接受 Quartz 式路线，并要求分析如何提取公共 T0：先建立不继承私人历史的独立公共根提交，再让现有私人仓库一次性接入，之后普通 Git 合并。新用户 clone 公共历史，以自己的私有仓库为 origin、公共仓库为 upstream；GitHub 模板按钮不作为建立共同祖先的推荐入口。GitHub fork 网络、Git 祖先关系、Copier/Cruft 来源跟踪的区别与行业依据见[调研报告](../research/lifekernel-template-upstream/2026-10-19/调研报告.md)。[本人采纳与本轮请求](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

同日，本人进一步要求开始首批提取，并指出其他使用者可能不想叫 Jarvis，名称和人格应提供为初始化模板。首批实现后，本人质疑额外新增的 `docs/`，提出使用 `AGENTS.ini.md`、把 `templates/` 放进 `.codex/`，随后明确“Jarvis还是改成Assistant吧”。当前公共模板据此统一为 `.codex/templates/AGENTS.ini.md`、`Assistant.ini.md` 和 `config.toml`；助手默认名为 Assistant，使用者仍可自定义。通用规则合入 AGENTS 初始化模板，接入说明合入根 README，不再单设 `docs/`。[本人补充与命名修正](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

实际 `AGENTS.md`、人格文件、Wiki 与启用配置仍由个人私有 Git 维护。公共工具和 Skills 通过普通 merge 更新；三个模板只在首次初始化时复制，后续指令更新需按差异采纳，不能覆盖个人文件。旧布局已初始化的实例需要按 README 将通用规则合入个人 AGENTS，并消除旧 `docs/` 引用；当前个人活动 Jarvis 不因公共默认名改变而切换。

公共候选位于 `/home/Shaokun.Tang/Projects/LifeKernel-public-t0`，当前 `main` 为 `41834b22ce0a2f9abd8c520aa74661afd11bba22`，51 个跟踪文件，未配置远程。根提交与标签 `t0` 保持为 `5f0e0fcf8f6586d35d627433b55de06f4461d37f`，没有私人祖先。覆盖人格模板、Wiki 工具与 7 个通用 Skills；复盘采集通知、DSH 等仍留私人实例。根版本的 65 项回归、AnyDoc 冷热转换和两类实例合并演练，以及新布局的初始化、重复保护与旧版迁移验证，分别见[提取验收](../research/lifekernel-template-upstream/2026-10-19/T0首批提取与验收.md)；当前文件边界见[提取方案](../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md)。

私人分支 `dev/lifekernel-template` 只保存设计与记录，含私人历史，不能作为公共仓库发布；公共目录调整在独立公共分支 `dev/template-layout` 实现并合入其 `main`。正在使用的私人主线没有接入 T0，活动 Jarvis 和工具安装保持原样。自有内容的公开许可证、发布目标和远程发布尚未处理。
