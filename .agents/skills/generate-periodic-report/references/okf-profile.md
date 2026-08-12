# LifeKernel OKF 输出契约

`feishu/logs/` 是 OKF v0.2 bundle 根；`evidence/` 是来源存储，不参与概念发现。

## 类型与来源层级

| Period | Facts type | Analysis type | Facts primary inputs |
|---|---|---|---|
| day | `Daily Fact Record` | `Daily Analysis` | 当日 draft/raw |
| week | `Weekly Fact Record` | `Weekly Analysis` | 本工作周日报 facts |
| month | `Monthly Fact Record` | `Monthly Analysis` | 当月日报 facts |
| year | `Yearly Fact Record` | `Yearly Analysis` | 当年月报 facts |

事实可以额外引用一份上一同周期稳定 facts 作为 `period-baseline`。Analysis 必须只有一个 source，即同周期 facts。

## Facts frontmatter

```yaml
---
type: Weekly Fact Record
title: 2026-W31 周事实记录
description: 2026-W31 飞书活动中提取的可追溯事实
tags: [report, weekly, work]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-08-01T10:00:00+08:00
sources:
  - id: day-0727
    resource: ../../../days/2026/07/2026-07-27/facts.md
  - id: period-baseline
    resource: ../2026-W30/facts.md
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-27
  end: 2026-08-01
  coverage: complete
  profile: periodic-review/v2
---
```

仅在必需输入成功读取时使用 `status: stable` 和 `coverage: complete`。输入部分失败时使用 `status: draft` 和 `coverage: partial`。只有汤少坤明确人工复核后才可增加 `verified`。

## Facts body

```markdown
# <周期>事实记录

> 时间范围: YYYY-MM-DD ~ YYYY-MM-DD（不含结束日）
> 生成时间: YYYY-MM-DD HH:MM

## 主题: <主题名>

### 时间线
- **MM-DD HH:MM** | <地点> | <人物>: <事实>。[来源](<相对来源路径>)

### 当前状态
- 状态: <已完成、推进中、阻塞、待确认或已转交>
- 结果或产出: <结果>
- 待跟进: <待办或“无明确待跟进”>

## 遗留事项状态

## 零散事实

## 数据覆盖与缺口
```

重要事实必须用 CommonMark 内联链接指向对应 `sources[].resource`，链接目标与 frontmatter 使用同一个相对路径。引用基线时明确说明该状态来自上期，若本期无新证据则标为“待确认”，不得写成仍然有效的当前事实。禁止 `[^id]` 等脚注扩展语法。

## Analysis frontmatter

```yaml
---
type: Weekly Analysis
title: 2026-W31 周分析
description: 基于 2026-W31 周事实记录形成的工作复盘
tags: [report, weekly, analysis]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-08-01T10:00:00+08:00
sources:
  - id: period-facts
    resource: facts.md
    title: 2026-W31 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-27
  end: 2026-08-01
  coverage: complete
  profile: periodic-review/v2
---
```

Analysis 的每项重要判断都通过 `[事实](facts.md)` 链接到同目录事实记录。对应周期 report profile 只定义分析目标和应回答的问题，不规定标题、顺序、栏目数量或逐项字段；正文可以按当前内容自由组织。

`finalize_period.py` 会把 analysis 渲染为同一周期目录中的 `visual.html`，与 `facts.md`、`analysis.md` 放在一起。每份日报、周报、月报和年报分别生成自己的页面，不生成混合多个周期的 HTML 总目录。渲染器只依赖 Markdown 本身：有二级标题时生成分区和目录，无二级标题时显示完整正文，因此可视化不构成新的正文格式约束。
