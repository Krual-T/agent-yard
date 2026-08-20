---
type: Continuity Handoff
title: LifeKernel Wiki 检索运行层
description: 记录是否吸收 OpenViking 思想、Wiki 当前利用缺口、建议架构边界与待批准的最小实验
tags: [continuity, lifekernel, wiki, retrieval, openviking]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-20T15:45:00+08:00
sources:
  - id: lifekernel-project-definition
    resource: ../../../projects/lifekernel.md
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: wiki-policy
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-policy.md
    author: process:jarvis
    last_modified: 2026-08-14
  - id: openviking-repository
    resource: https://github.com/volcengine/OpenViking
    author: organization:volcengine
    last_modified: 2026-08-20
  - id: wiki-retrieval-discussion
    resource: conversation://lifekernel/2026-08-20-openviking-wiki-retrieval
    author: human:tang-shaokun
    last_modified: 2026-08-20
x-lifekernel-continuity:
  thread_key: lifekernel-wiki-retrieval-runtime
  state: active
  protected: false
  last_engaged_at: 2026-08-20T15:45:00+08:00
  value:
    continuity: high
    durable: high
    rationale: Wiki 检索运行层直接影响 LifeKernel 能否在知识增长后可靠利用长期知识；架构边界可能成为长期设计决定，但当前仍需实验和用户批准。
  card:
    current: "已确认 LifeKernel Wiki 有 OKF 治理、分层索引和按需下钻，但缺少统一查询接口、相关性召回、读取层级选择与检索轨迹；建议吸收 OpenViking 思想，不直接让其接管 Wiki。"
    decision: "建议保持 OKF/Git 文件为唯一事实源，把索引、摘要和向量表示限定为可删除重建的只读派生层；是否持久实现或引入 OpenViking 仍待汤少坤批准。"
    next: "若批准，先在 `.lifekernel/evolution/experiments/` 做无外部依赖的最小检索原型，以真实问题比较现有索引路由和派生检索；只有语义漏召回仍明显时再隔离评估 OpenViking/embedding。"
---

# Handoff

## 前因

LifeKernel 已将正式长期知识和 continuity 情景记忆保存为 OKF v0.2 Markdown，并通过根/局部 `index.md`、frontmatter、来源链接、生命周期字段和维护脚本治理。当前利用方式主要依赖 Agent 根据提示词从索引渐进下钻，再临时读取相关文件。

2026-08-20，汤少坤在了解 OpenViking 后指出：现有 Wiki 主要还是文件载体，缺少专门的利用手段，并询问是否应纳入 OpenViking 的思想。

## 用户意图

目标不是为了使用新项目而增加组件，而是让 LifeKernel 的长期知识真正参与检索、判断和行动，同时保留私人知识的可审计性、人工确认边界和 Git 可恢复性。

## 关键演进

1. 当前 Wiki 不是完全没有利用机制：已有目录索引、近期卡片、按需下钻、frontmatter 过滤和来源校验。
2. 真实缺口位于运行层：没有统一查询接口、语义相关性召回、L0/L1/L2 读取层级、结果排序理由和检索轨迹；每个 Skill 仍各自决定读什么。
3. OpenViking 值得吸收的是“知识源与检索运行时分离、分层展开、层级加语义检索、可观察检索路径”的思想，不是其全部存储模型或自动记忆写回。
4. LifeKernel 的知识治理比通用 Agent 上下文库更严格：`verified`、`status`、`stale_after`、`sources`、正式 Wiki 人工批准和隐私边界必须参与检索，不能在向量化后被抹平。
5. 当前 `wiki/` 规模约 296 KB，除索引和日志外只有少量正式概念与 5 个 active handoff。现在直接部署完整向量基础设施的维护成本可能大于收益，应先验证查询层本身。

## 已确认决定

- 尚未形成用户批准的持久实现决定。
- 当前建议是吸收架构思想，但不让 OpenViking 成为事实源，也不立即安装或接管 LifeKernel Wiki。
- 推荐边界：OKF Markdown 与 Git 是唯一权威层；目录摘要、全文索引、embedding、缓存和检索轨迹均是 Git 忽略、可删除重建的派生层。
- 自动从对话生成并写入正式记忆、把 OpenViking 内部状态反向覆盖 Wiki、索引密钥或原始私人证据，均不纳入建议范围。

## 当前状态

能力缺口已记录到 `.lifekernel/evolution/` 运行态观察账本，key 为 `wiki-retrieval-runtime`。尚未安装 OpenViking、增加依赖、创建持久 Skill 或修改 Wiki 正式知识。

建议的最小原型不先依赖 OpenViking：解析现有 OKF frontmatter 和标题/描述形成 L0，提取标题结构和摘要形成 L1，原文件作为 L2；用本地 SQLite FTS5 或同等轻量全文索引提供统一查询，并返回命中文档、命中原因、治理字段和检索轨迹。用真实问题观察是否比当前 `index.md + rg + 按需读取` 少读无关文件、减少遗漏。只有同义表达和跨概念查询仍明显失败时，再增加 embedding 或隔离运行 OpenViking 做对照。

## 未决事项

- 汤少坤是否批准开展只读、可删除的最小检索实验。
- 第一版查询范围只覆盖正式 `wiki/`，还是同时覆盖 `feishu/logs/`；后者规模和时间检索需求更强，但证据层与概念层边界更复杂。
- L1 摘要由确定性规则生成，还是允许模型生成后作为派生缓存；模型摘要需要记录生成版本和可重建性。
- 何时证明需要 embedding，以及是否采用 OpenViking 本体、独立向量库或 LifeKernel 自有薄层。
- 如何让 Codex、DSH 和未来其他宿主复用同一检索接口，而不把宿主机制写进知识文件。

## 下一步

1. 等待汤少坤确认是否开始最小实验；未确认前不安装或晋升任何外部组件。
2. 实验前列出 10–15 个来自真实使用的问题，覆盖明确关键词、同义表达、时间状态、来源可信度、过期内容和跨概念关联。
3. 先建立当前方法基线：记录找到的权威文件、读取文件数量、遗漏和错误采用的过期/未验证信息。
4. 在 `.lifekernel/evolution/experiments/wiki-retrieval/` 实现只读派生索引与查询轨迹，不修改 Wiki 内容。
5. 若结果没有改变真实检索质量或工作量，停止并删除实验；若有效，再提交持久能力方案、依赖/数据边界和回滚方式供批准。

## 深入资料

- [LifeKernel 正式定位](../../../projects/lifekernel.md)
- [LifeKernel Wiki Policy](../../../../.agents/skills/maintain-continuity/references/wiki-policy.md)
- [maintain-continuity Skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [evolve-life-kernel Skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
- [OpenViking 仓库](https://github.com/volcengine/OpenViking)
