---
type: Integration Note
title: 产品经理 Skills 的单入口安装
description: 少坤希望保留 deanpeters 的全部 77 个产品经理技能，同时让 Codex 只登记 `product-management` 一个入口。实测普通子目录仍会被递归发现，隐藏目录 `references/.library/` 才达到了目的。
tags:
- skills
- product-management
- codex
- lifekernel
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/product-management-skills.md
  title: 产品经理 Skills 的单入口安装（重写前全文）
- resource: "conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e"
  title: "产品经理 Skills 的单入口安装 · owner-request"
- resource: "https://github.com/deanpeters/Product-Manager-Skills/tree/cfcb697f14b8891d8b3ec43c16c3547df3e70e13"
  title: "产品经理 Skills 的单入口安装 · upstream"
- resource: "https://learn.chatgpt.com/docs/build-skills"
  title: "产品经理 Skills 的单入口安装 · codex-skill-loading"
---

# 产品经理 Skills 的单入口安装

LifeKernel 的产品经理技能从 `.agents/skills/engineering-pack/product-management/SKILL.md` 进入。常见任务直接查入口路由，其他任务按需读 `references/catalog.md`，再打开 `.library/skills/<name>/SKILL.md`。子技能引用的 `skills/`、`docs/`、`scripts/` 都从隐藏库根目录解析。上游个别地方写作 `stakeholder-map`，实际目录是 `stakeholder-mapping`。需求清楚后要做技术设计，可接 `write-technical-design`。

我在 `Shaokun.Tang-ThinkPad` 上用 Codex CLI `0.162.1` 的独立 app-server 强制重载技能列表。77 个顶层目录会登记 77 项，移入普通 `references/library/` 再加总入口会登记 78 项，改成 `.library/` 后只剩总入口。名称和完整描述合计从 14277 字符降到 89 字符，实际 token 节省量未测。77 项映射、原文完整性、链接和格式均已检查，尚未逐项试做产品任务。

LifeKernel Git 保存路由、目录和来源。换机时需从 `deanpeters/Product-Manager-Skills` 的 `cfcb697f14b8891d8b3ec43c16c3547df3e70e13` 恢复 `skills`、`docs`、`scripts`、`README.md` 和 `LICENSE` 到隐藏库。上游标注 `CC BY-NC-SA 4.0`。升级后要重新检查目录映射和实际登记数量。

延伸阅读　[LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md)

[《产品经理 Skills 的单入口安装》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/product-management-skills.md)
