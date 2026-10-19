---
type: Project Note
title: LifeKernel 模板复用与上游更新
description: 现有私有仓库保留 Wiki 历史并接收公共更新；已调研 Quartz、Copier 等做法，方案尚未确定
tags: [lifekernel, git, template, upstream]
status: draft
sources:
  - id: owner-clarification
    resource: conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1
    author: human:tang-shaokun
  - id: research-20261019
    resource: ../../research/lifekernel-template-upstream/2026-10-19/调研报告.md
    author: agent:jarvis
---

# LifeKernel 模板复用与上游更新

2026-10-19，本人澄清当前要讨论的是“如何把现有 LifeKernel 变成模板并保留上游关系，以及行业已有做法”，此前“开个分支”不是要求立即开始模板改造。[本人澄清](conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1)

模板复用与私人 Wiki 继续进入 Git 的目标见[数据策略](../decisions/lifekernel-data-placement.md#模板化目标待定方案)。本轮补充区分了三种关系：GitHub fork 网络、Git 提交祖先关系，以及 Copier/Cruft 保存的模板来源与版本。

Jarvis 的当前建议是先借鉴 Quartz：建立不继承私人历史的公共基线，让现有私有仓库一次性接入，此后使用普通 Git 合并取得公共更新。若更重视按参数生成和更新不同实例，再评估 Copier。这是建议，尚未获本人采纳或实施。案例、理由和适用边界统一见[调研报告](../../research/lifekernel-template-upstream/2026-10-19/调研报告.md)。

已用两个合成仓库验证旧私人历史保留、首次接入与第二次普通合并；没有进行真实 LifeKernel 迁移。此前因误解创建的本地分支 `dev/lifekernel-template` 与工作树 `/home/Shaokun.Tang/Projects/worktrees/LifeKernel/lifekernel-template` 保留，仍基于原私有历史，不能作为已完成的公共模板。
