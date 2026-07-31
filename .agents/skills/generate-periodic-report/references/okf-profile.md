# LifeKernel OKF Profile

Use OKF v0.2 Markdown concepts under `feishu/logs/`. The bundle root is that directory, not the repository root. `feishu/logs/evidence/` is provenance storage and is excluded from OKF concept discovery.

## Facts frontmatter

```yaml
---
type: Daily Fact Record
title: 2026-07-26 当日事实记录
description: 2026-07-26 飞书活动中提取的可追溯事实
tags: [report, daily, work]
status: stable
generated:
  by: lifekernel-report/1
  at: 2026-07-27T03:08:00+08:00
sources:
  - id: datgs-chat
    resource: ../../../evidence/daily/2026/07/2026-07-26/runs/20260727T030000+0800/drafts/group_DATGS开发组.md
    author: process:lark-daily-export
    last_modified: 2026-07-26
x-lifekernel:
  period: day
  period_id: 2026-07-26
  start: 2026-07-26
  end: 2026-07-27
  coverage: complete
---
```

Use these type names:

| Period | Facts type | Analysis type |
|---|---|---|
| day | `Daily Fact Record` | `Daily Analysis` |
| week | `Weekly Fact Record` | `Weekly Analysis` |
| month | `Monthly Fact Record` | `Monthly Analysis` |
| year | `Yearly Fact Record` | `Yearly Analysis` |

Use `status: stable` only when required inputs were successfully read. Use `status: draft` when coverage is partial. Do not add `verified` automatically; add `verified: { by: human:krual, at: ... }` only after explicit human review.

For daily facts, make each source a draft or raw artifact actually used. For week and month facts, sources are daily fact concepts. For year facts, sources are monthly fact concepts. Use bundle-root paths for knowledge concepts.

## Facts body

```markdown
# <周期>事实记录

> 时间范围: YYYY-MM-DD ~ YYYY-MM-DD（不含结束日）
> 生成时间: YYYY-MM-DD HH:MM

## 主题: <主题名>

### 时间线
- **MM-DD HH:MM** | <地点> | <人物>: <事实>[^source-id]

### 当前状态
- 状态: <状态>
- 结果或产出: <结果>
- 待跟进: <待办或“无明确待跟进”>

## 零散事实

## 数据覆盖与缺口

[^source-id]: <来源说明>
```

Every factual sentence that materially affects status, result, risk, or follow-up needs a source footnote. Reuse a source ID when multiple claims come from the same artifact.

## Analysis frontmatter

The analysis has exactly one source: the matching facts concept.

```yaml
---
type: Daily Analysis
title: 2026-07-26 当日分析
description: 基于当日事实记录形成的工作分析
tags: [report, daily, analysis]
status: stable
generated:
  by: lifekernel-report/1
  at: 2026-07-27T03:10:00+08:00
sources:
  - id: period-facts
    resource: /days/2026/07/2026-07-26-facts.md
    title: 2026-07-26 当日事实记录
x-lifekernel:
  period: day
  period_id: 2026-07-26
  start: 2026-07-26
  end: 2026-07-27
  coverage: complete
---
```

The body contains `# <周期>分析`, `## 总览`, `## 主要进展`, `## 风险与阻塞`, `## 协作观察`, and `## 下一周期建议`. Cite the facts source with `[^period-facts]` on material judgments.
