# Continuity Handoff Schema

## Frontmatter

```yaml
---
type: Continuity Handoff
title: <可扫描的主题名>
description: <一句话说明这个 handoff 能恢复什么上下文>
tags: [continuity, <domain>]
status: stable
generated:
  by: lifekernel-continuity/1
  at: <ISO 8601 datetime>
sources:
  - id: <stable-source-id>
    resource: <URL、相对路径或 conversation:// 范围>
    author: <actor>
    last_modified: <YYYY-MM-DD>
x-lifekernel-continuity:
  thread_key: <稳定、唯一、kebab-case>
  state: active          # active | waiting | paused | completed
  protected: false       # 最多两个；仅用于近期承诺、截止时间或等待结果
  last_engaged_at: <ISO 8601 datetime>
  value:
    continuity: high     # low | medium | high
    durable: medium      # low | medium | high
    rationale: <分别说明近期连续性和长期价值>
  card:
    current: <目前进行到哪里>
    decision: <最重要且不应重复争论的决定>
    next: <下一位 Agent 应做什么>
---
```

`status` 是 OKF 文档生命周期；`x-lifekernel-continuity.state` 是 handoff 的工作状态，两者不要混用。

`card.current`、`card.decision`、`card.next` 是兼容现有 handoff 的内部字段；同步到 `AGENTS.md` 时分别显示为“最近”“已经确定”“接下来”，完整 handoff 链接显示为“相关记忆”。

## Required body

```markdown
# Handoff

## 前因

## 用户意图

## 关键演进

## 已确认决定

## 当前状态

## 未决事项

## 下一步

## 深入资料
```

验收问题：一个没有历史对话的新 Agent 仅读取该文件，能否说明为什么做、用户要什么、已经决定什么、现在到哪里、下一步做什么、去哪里验证。如果不能，继续补全而不是依赖 AGENTS 的“最近”或聊天历史。

## Value guidance

- `continuity: high`：预计近期继续、存在承诺/截止时间/等待结果，或遗失会迫使用户重新解释。
- `continuity: medium`：可能继续，但完整信息可从明确来源恢复。
- `continuity: low`：已完成、暂停或近期复用概率低。
- `durable: high`：稳定身份、长期目标、重大决定、反复验证的模式或难以重建的经验。
- `durable: medium`：可能形成长期知识但仍需观察或验证。
- `durable: low`：一次性事务、临时状态或容易从其他资料重建。

`completed` 是短暂交接状态，不是永久档案。确认没有后续行动价值后删除该 handoff；需要历史时从 Git 恢复，避免旧状态继续污染当前上下文。
