---
type: Decision Record
title: LifeKernel 记忆存储与索引
description: Wiki 保存长期和短期记忆，AGENTS.md 提供通常指向近期短期记忆的索引
tags: [decision, lifekernel, memory, wiki]
aliases: [LifeKernel 单一存储与热缓存记忆模型, LifeKernel 长期记忆模型, 开放长期记忆, LifeKernel 开放长期记忆模型]
keywords: [长期记忆, 短期记忆, Wiki, AGENTS, 记忆索引, 自动记忆]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
verified:
  by: human:tang-shaokun
  at: 2026-08-26T13:23:15+08:00
sources:
  - id: idea-box-20261108
    resource: conversation://codex/01a1b943-d358-7820-8d68-22e7ac0ae4a7
    author: human:tang-shaokun
  - id: memory-curation-feedback-20261019
    resource: conversation://codex/01a14fd4-ba50-7931-8597-0bce55ee2b72
    author: human:tang-shaokun
  - id: initial-project-curation
    resource: git://lifekernel/355ffe1
    author: process:codex
  - id: memory-curation-approval-20261015
    resource: conversation://codex/01a13e70-1905-74a1-a1ad-7edadcd220d6
    author: human:tang-shaokun
  - id: memory-model-clarification-20261010
    resource: conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7
    author: human:tang-shaokun
  - id: simplified-memory-model-approval
    resource: conversation://lifekernel/2026-08-26-single-store-hot-cache
    author: human:tang-shaokun
  - id: original-continuity-design
    resource: git://lifekernel/181b0fe-continuity-design
    author: process:codex
  - id: open-memory-plan
    resource: conversation://lifekernel/2026-08-26-open-long-term-memory
    author: human:tang-shaokun
---

# LifeKernel 记忆存储与索引

2026-10-10，汤少坤明确：Wiki 存储长期和短期记忆，`AGENTS.md` 是这些记忆的索引，通常索引近期相关的短期记忆。他指出 continuity 的任务交接组织偏离这一设想，同意移除独立的 continuity 分类并改名。当前模型按这次澄清执行。[本人要求](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

## 存储与索引

- Wiki 保存记忆正文，包括身份、偏好、经历、感受、灵感、临时状态和工作上下文，采用标准 OKF 0.2。目录按内容组织，不按长短期性质或任务活跃状态分层。
- `AGENTS.md` 提供主题提示和路径，方便找到当前可能用到的记忆。近期索引通常指向短期记忆，也可包含常用的长期记忆；是否进入索引不决定记忆的性质或保存期限。
- 当前对话上下文是临时工作材料；以后仍需回想的内容进入 Wiki，不另建任务交接记忆库，也不要求记忆有下一步。

飞书日志、项目文件和其他资料继续作为活动记录或外部证据，不因进入记忆链路而复制进 Wiki。

## 写入与索引维护

- 灵感统一收录到[灵感箱](/semantic/concepts/ideas/index.md)，按主题保存原意、日期和来源。2026-11-08，汤少坤提出整理到独立的灵感箱，本次将科研与 AI 开发、具身智能和工业 Agent 三篇灵感笔记归入 `wiki/ideas/`。[本人要求](conversation://codex/01a1b943-d358-7820-8d68-22e7ac0ae4a7)
- 产生以后仍需回想的信息时，按独立主题更新或创建普通 OKF 页面，并整理相关页面的新旧状态、必要历史与引用。2026-10-15，汤少坤指出目录扁平、单页膨胀和日期追加导致旧状态混杂，批准将主动整理、主题拆分与递归分组写入 `using-wiki` 并执行；具体规则由该 Skill 维护。[本人反馈与批准](conversation://codex/01a13e70-1905-74a1-a1ad-7edadcd220d6)
- 新增或更新后，判断近期是否可能再次用到；值得保留近期入口时，用 `wiki-index add` 加入或更新顺序。保存到 Wiki 不要求同时进入近期索引。
- 本人直接、明确、持续有用且无冲突的陈述可以自动写入；推断和冲突内容不写成正式结论，可以使用原生 `status: draft` 或在正文中明确主体与不确定性。
- 索引有时效性。2026-10-10本人进一步明确索引会过期，维护方式应与之前相近；据此恢复原有容量5、最多固定2个入口及近期使用顺序的淘汰策略。实际使用且仍有近期复用价值时更新顺序，不再相关时移除；固定入口只免于容量淘汰，不表示永久有效。当前不是按固定天数自动失效。[本人澄清](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)
- 移出索引不删除、移动或降级 Wiki 页面；找不到入口时仍可检索 Wiki 原文。
- `wiki-index` 维护入口和导航，提供 `sync / add / remove / check`；`wiki-retrieval` 搜索、读取页面并更新检索数据库。工具不决定记忆的长短期性质，不管理记忆生命周期。2026-10-10本人确认简化命令命名、合并原 `maintain/rebuild`、移除 `--note` 及每次更新必须追加日志的要求，保留已有日志；不新增固定或取消固定操作。读写流程见[using-wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md)。[本人确认](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

## OKF 边界

- Wiki 页面遵循 OKF v0.2：`type` 必填，标题、描述、标签、别名、关键词、状态、来源、生成者、复核者和过期时间按实际需要使用。
- `type` 和目录保持开放，不建立封闭 taxonomy。
- LifeKernel 运行态不得伪装成 OKF 本体；只有存在明确机器消费需求时才增加 namespaced extension。
- 普通记忆可以使用 `type: Note` 或适合内容的其他类型；不需要交接类型、晋升状态或固定正文模板。

## 时间、纠错与遗忘

- 带时间的事实在正文中写明“截至日期”、有效区间或核验日期；只有可靠时刻存在时才使用 `sources[].last_modified`，不为满足格式伪造时间。
- 确实存在复核期限时使用 OKF 原生 `stale_after`；不建立通用时间类型系统。
- 用户纠正时更新当前页面；曾经成立的旧状态可保留时间线，原本错误的内容从当前知识中移除。
- “忘掉”默认从当前页面、AGENTS 入口和派生检索索引移除；Git 历史是否彻底清除需要另行确认。

## 安全与可见性

- 当前私有 Git 可以保存个人和敏感叙述；密钥、token、Cookie、私钥、动态鉴权材料、可重放登录信息和原始附件仍然禁止进入。
- 自动新增、更正或删除正式长期知识后，Jarvis 在当前任务最终回复中逐条展示具体变化及对应页面。
- Wiki 页面保存便于回想的内容和必要背景；详细实现材料可通过项目文档、来源和 Git 链接回查。

## 目录整理复查

2026-10-19，汤少坤再次指出 `wiki/projects` 有很多平铺文档，并询问此前整理为何未解决。对照 10 月 15 日的整理提交 `355ffe1`、之后新增页面的提交与当前目录，首轮已完成 DARPA、DATGS、硕士及蓝藻的拆页与分组；当时顶层保留 14 篇正文页，此后新增 7 篇，当前为 21 篇，其中 LifeKernel 7 篇、Fayu 5 篇。计数均排除生成的 `index.md`；已有子目录保留。[本人反馈](conversation://codex/01a14fd4-ba50-7931-8597-0bce55ee2b72)

Jarvis 的核查结论是：首轮覆盖不全，后续写入也未持续落实已有的分组规则。`wiki-index` 负责按现有目录生成导航，目录归组仍由助手在写入和整理时判断执行。原改进项只验收三篇入口的字符数及三个已替代状态，不能证明整个目录已整理或持续维护有效。[删除前的改进项](git://lifekernel/a0e9165/improvements/items/wiki-active-curation.json)

本次建议补齐 LifeKernel、Fayu 等自然分组，并统一项目入口与专题页的放置方式；独立主题可保持浅层。此处记录诊断与建议，尚未执行本轮目录迁移，也未修改 Skill 或新增维护机制。

## 历史原因

2026-08-26曾用“单一存储与热缓存”描述记忆机制，取代更早的晋升状态机和通用时间扩展。早期维护逻辑曾错误地在淘汰入口时删除 Wiki 页面，之后已经分离入口和正文保存。[当时决定](conversation://lifekernel/2026-08-26-single-store-hot-cache) [原始设计](git://lifekernel/181b0fe-continuity-design)

2026-10-10先将记忆 skill 改为 `using-wiki`，随后把 `continuity/handoffs/active` 下31篇记忆迁到现有主题目录或 Wiki 根目录，保留内容与来源、更新引用；索引脚本改名为 `memory_index.py`。助手一度将容量淘汰和固定入口机制一起移除，本人指出索引仍有时效性、应沿用之前的维护方式后恢复；目录简化和脚本新名保留。Git 保留迁移前版本，不以 Git 历史替代当前可检索记忆。[本次澄清](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)
