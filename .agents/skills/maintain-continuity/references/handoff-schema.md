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
x-lifekernel:
  temporal:                    # 可选；出现时必须符合下方时间合同
    kind: current              # enduring | current | interval | mixed
    valid_from: <YYYY-MM-DD>   # 可选；interval 必填
    valid_until: <YYYY-MM-DD>  # 可选；interval 必填
    current_as_of: <YYYY-MM-DD> # current、mixed 必填
x-lifekernel-continuity:
  thread_key: <稳定、唯一、kebab-case>
  state: active          # active | waiting | paused | completed
  protected: false       # 最多两个；仅用于近期承诺、截止时间或等待结果
  last_engaged_at: <ISO 8601 datetime>
  value:
    continuity: high     # low | medium | high
    durable: medium      # low | medium | high
    rationale: <分别说明近期连续性和长期价值>
  promotion:
    status: pending      # pending | resolved
    targets:             # 相对 wiki/ 根目录；resolved 时列出已承接知识的正式页
      - people/example.md
    rationale: <说明仍待晋升，或为何已完成／无需晋升>
  card:
    current: <目前进行到哪里>
    decision: <最重要且不应重复争论的决定>
    next: <下一位 Agent 应做什么>
---
```

`status` 是 OKF 文档生命周期；`x-lifekernel-continuity.state` 是 handoff 的工作状态，两者不要混用。

`card.current`、`card.decision`、`card.next` 是兼容现有 handoff 的内部字段；同步到 `AGENTS.md` 时分别显示为“最近”“已经确定”“接下来”，完整 handoff 链接显示为“相关记忆”。

## Promotion lifecycle

- `pending`：仍有长期知识需要判断或写入正式 Wiki。该 handoff 不参与自动淘汰，即使 `protected: false`。
- `resolved`：长期知识已经由 `targets` 中的正式 Wiki 页面承接，或已经明确没有晋升必要；后一种情况使用空列表。
- `targets` 必须是相对 `wiki/` 根目录的 Markdown 路径，不得使用绝对路径、`..`，也不得指向 `continuity/`。`pending` 可以引用尚未创建的候选页；`resolved` 的非空 target 必须已经存在。
- `value.durable` 只描述长期价值强度，不构成淘汰锁；淘汰资格由 `promotion.status` 明确决定。

## Temporal metadata

`x-lifekernel.temporal` 对所有 Wiki 文档均为可选。出现时：

- `kind` 必须是 `enduring`、`current`、`interval` 或 `mixed`。
- `valid_from`、`valid_until`、`current_as_of` 使用严格 `YYYY-MM-DD`。
- `current`、`mixed` 必须提供 `current_as_of`；`interval` 必须同时提供 `valid_from` 和 `valid_until`。
- 同时提供起止日期时，`valid_until` 不得早于 `valid_from`；再提供 `current_as_of` 时，它必须落在该闭区间内。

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
