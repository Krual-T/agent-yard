---
type: Project Note
title: LifeKernel 能力源与 LifeKit 公共发布
description: LifeKernel 是少坤日常实践和验证能力的私人实例，LifeKit 从中按功能提取可复用部分，独立维护公共历史。私人库已取消 upstream，LifeKit 的 12 项公共 Skill 分组与初始化模板更新已发布至 main 的 0614de2。
tags:
- lifekernel
- git
- template
- upstream
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/template-upstream.md
  title: LifeKernel 能力源与 LifeKit 公共发布（重写前全文）
- resource: "/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E9%A6%96%E6%89%B9%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md"
  title: "LifeKernel 公共 T0 提取与接入验收"
- resource: "/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md"
  title: "LifeKit 阅读式复盘提取与私人接入"
- resource: "/semantic/entities/projects/moonguard-lifekit-migration.md"
  title: "Moonguard 与 LifeKit 的接入和更新"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md"
  title: "提问前判断记录：2026-W43"
- resource: "/semantic/methods/decisions/lifekernel-data-placement.md"
  title: "LifeKernel 数据放置与 Git 策略"
- resource: "/semantic/entities/projects/codex-task-title-organizer.md"
  title: "Codex 对话标题插件：标题格式、侧栏主题与运行维护"
- resource: "https://github.com/Krual-T/LifeKit/tree/0614de2fed6cb820a7d4c7f16c690de96d438687"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · public-update-20261107"
- resource: "conversation://codex/01a1b18f-8658-7222-a001-83f421585de7"
  title: "盘点待同步 Skill，并按私人侧先实践的约定取消 upstream"
- resource: "conversation://codex/01a1aa6c-c0e8-7a00-982a-7d2129576805"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · native-initialization-approval-20261105"
- resource: "conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · owner-clarification"
- resource: "conversation://codex/01a154b8-f01d-7522-84c2-e2240fe6a4f4"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · public-release-approval"
- resource: "https://github.com/Krual-T/LifeKit"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · public-github-repository"
- resource: "conversation://codex/01a1622f-c36d-7ed3-aa16-18acddeb2053"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · private-first-workflow-20261022"
- resource: "https://github.com/Krual-T/LifeKit/tree/v0.1.0"
  title: "LifeKernel 能力源与 LifeKit 公共发布 · `v0.1.0`"
---

# LifeKernel 能力源与 LifeKit 公共发布

## 两个仓库怎样协作

少坤希望别人能复用助手能力，同时保留自己的全部私人历史和日常记忆。他平时在 LifeKernel 工作，功能成熟后，我从 LifeKit 的公共历史建立候选分支，按功能带入改动，去掉实例资料，用独立环境验证。公开推送另需少坤授权。

LifeKernel 曾通过双父合并 `bf0cdc2` 接入独立公共根，后来按少坤的决定移除了指向本地 LifeKit 的 `upstream`，已合入的历史仍在。此后 KIT 独有的修复逐项采纳。其他使用者仍可从 LifeKit 建立自己的实例，以公共仓库为 upstream、私人仓库为 origin 接收更新。各实例运行自己的源码。

## 公共能力与个人选择

LifeKit 提供助手模板、当时的 Wiki 导航检索、通用 Skills、阅读式周期复盘、可选信源工具、S3、RustFS、产品经理和 PDF 导出。少坤的实际 Jarvis、身份、记忆、通知授权、收藏、DSH 和受限素材留在私人侧。现行记忆由 Mneme 维护。

`.codex/templates/` 下的 `AGENTS.ini.md`、`Assistant.ini.md` 和 `config.toml` 用于初始化。公共默认助手叫 Assistant，由 `model_instructions_file` 加载实际指令。初始化遇到已有目标就停止，旧实例按模板差异人工采纳。Codex CLI 0.164.0 的隔离验证显示，目录获信任后项目配置才生效。

## 已发布的版本

`Krual-T/LifeKit` 以 MIT 许可首发，带注释标签 `v0.1.0` 指向 `1e068c4`，替代早期 `t0` 标签。后续公开 main 已更新到 `0614de2`，包含初始化修复 `303b47f` 和能力迁移 `350be25`，公共历史仍只有原来的独立根。

这次发布把 12 项公共 Skill 中的方法和调研入口留在根层，其余分入科研、写作、工程、记忆四个 pack。163 项相关测试、12 项真实宿主入口发现、新实例初始化和旧实例升级均通过。标题整理插件、第三方科研入门和 Langfuse 提供原作者的可选安装入口。

[对话《批准迁移并调整 pack 组织，补充核对 Assistant 与 AGENTS 初始化模板》](conversation://codex/01a1b18f-8658-7222-a001-83f421585de7)

延伸阅读　[LifeKernel 到 LifeKit 的 Skill 同步盘点](/semantic/entities/projects/lifekernel/upstream/2026-11-06/%E5%90%8C%E6%AD%A5%E7%9B%98%E7%82%B9.md) · [LifeKernel Jarvis 个人助手演进](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [LifeKernel 模板复用与上游更新](/semantic/entities/projects/lifekernel/upstream/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [LifeKernel 全量功能边界与 Git 上游接入方案](/semantic/entities/projects/lifekernel/upstream/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《LifeKernel 能力源与 LifeKit 公共发布》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/template-upstream.md)
