---
type: Project Note
title: LifeKernel 模板复用与上游更新
description: 已选择独立公共 T0 与私人实例普通 Git 合并的路线；正在设计提取边界，尚未生成或发布公共版本
tags: [lifekernel, git, template, upstream]
status: draft
sources:
  - id: owner-clarification
    resource: conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1
    author: human:tang-shaokun
  - id: research-20261019
    resource: ../../research/lifekernel-template-upstream/2026-10-19/调研报告.md
    author: agent:jarvis
  - id: t0-extraction-design
    resource: ../../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md
    author: agent:jarvis
---

# LifeKernel 模板复用与上游更新

2026-10-19，本人澄清当前要讨论的是“如何把现有 LifeKernel 变成模板并保留上游关系，以及行业已有做法”，此前“开个分支”不是要求立即开始模板改造。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

本人希望把 LifeKernel 的公共能力供他人复用，同时继续通过私有 Git 保存自己的日常 Wiki 和全部旧历史，并让本人及其他使用者持续接收公共更新。当前[数据策略](../decisions/lifekernel-data-placement.md#公共上游与私人-git)继续约束私人记录与禁入数据；公共仓库另行提取，不能将现有仓库直接改为公开。

2026-10-19，本人回复“ok 就这个路子”，接受 Quartz 式路线，并要求分析如何提取公共 T0：先建立不继承私人历史的独立公共根提交，再让现有私人仓库一次性接入，之后普通 Git 合并。新用户 clone 公共历史，以自己的私有仓库为 origin、公共仓库为 upstream；GitHub 模板按钮不作为建立共同祖先的推荐入口。GitHub fork 网络、Git 祖先关系、Copier/Cruft 来源跟踪的区别与行业依据见[调研报告](../../research/lifekernel-template-upstream/2026-10-19/调研报告.md)。[本人采纳与本轮请求](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

Jarvis 基于真实仓库提出的 [T0 提取方案](../../research/lifekernel-template-upstream/2026-10-19/T0提取方案.md)建议先覆盖公共 Jarvis 指令、Wiki 工具和通用 Skills；实际 AGENTS、Wiki 与启用配置由各自私人实例保存，公共侧仅提供规则与初始化模板。复盘采集通知、DSH 等模块按耦合情况后续提取。这些文件边界是本轮技术设计，尚不能记为已实施或已获本人逐项确认。

已用两个合成仓库验证旧私人历史保留、首次接入与第二次普通合并；没有进行真实 LifeKernel 迁移。此前因误解创建的本地分支 `dev/lifekernel-template` 与工作树 `/home/Shaokun.Tang/Projects/worktrees/LifeKernel/lifekernel-template` 现用于提取设计，仍继承原私人历史，不能作为公共 T0 发布。公共候选、真实接入和远程发布尚未完成。
