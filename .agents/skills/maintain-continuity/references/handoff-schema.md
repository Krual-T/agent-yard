# Continuity Handoff Contract

Continuity Handoff 是 `wiki/` 中的普通 OKF 页面，用于保存尚需跨对话继续的任务状态。它与身份、项目、决定等页面共享同一个持久 backing store，不是容量受限的临时文件层。

## Frontmatter

唯一专属必填项是开放的 OKF `type`：

```yaml
---
type: Continuity Handoff
---
```

为了便于扫描和检索，通常建议按需补充：

```yaml
title: <主题名>
description: <这页能恢复什么任务上下文>
tags: [continuity, <domain>]
status: stable
generated:
  by: lifekernel-continuity/1
  at: <ISO 8601 datetime>
sources:
  - id: <stable-source-id>
    resource: <URL、相对路径或 conversation:// 范围>
    author: <actor>
    last_modified: <ISO 8601 datetime with explicit UTC offset>
```

这些常用字段不是 handoff 的强制 schema。不要为 `thread_key`、工作状态、保护位、价值评分、晋升状态或缓存卡另建 frontmatter 本体，除非未来存在依赖这些字段作出行为决策的明确机器消费者。

## 正文

正文只需让没有历史对话的新 Agent 恢复当前任务。通常包括：

- 当前状态；
- 已确认决定；
- 下一步；
- 验证结论所需的资料和路径。

可以根据任务补充前因、用户意图、关键演进、限制、未决事项等内容，也可以合并或重命名标题。以上是推荐信息，不要求固定八段结构。

验收问题：一个没有历史对话的新 Agent 仅读取该页面，能否说明现在做到哪里、哪些事项已经确定、下一步是什么、去哪里验证。不能时补充缺失信息，不要依赖 `AGENTS.md` 缓存卡或聊天历史。

正文可使用 CommonMark 内联链接、引用式链接和 Markdown 脚注绑定具体主张与来源；也可同时在 frontmatter 中维护 `sources`，两者不要求机械重复。

## 更新与缓存

- 同一任务主题更新同一权威页面，不因新对话创建重复 handoff。
- 状态变化时重写当前状态、决定和下一步，删除已经解决或不再影响行动的流水信息。
- handoff 不因未被缓存、缓存卡溢出或长期未访问而删除；需要合并、废弃或删除时应基于知识本身是否仍有价值，而不是缓存容量。
- `AGENTS.md` 的缓存卡只保存主题提示和 Wiki 路径。命中后必须读取本页 L2；缓存未命中但检索并读取本页后，可以通过 `maintain --touch <wiki-relative-path>` 升温。
- 日期优先在正文中明确表达；OKF 时间戳必须带显式 UTC offset，只有日期粒度时不伪造时刻。需要定期复核整页时使用 `stale_after`，不使用通用 temporal extension。
- 推断或待确认内容使用 `status: draft`，或在正文中明确主体、证据和不确定性。
