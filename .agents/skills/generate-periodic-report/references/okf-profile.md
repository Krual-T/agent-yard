# LifeKernel OKF 输出契约

`feishu/logs/` 是 OKF v0.2 bundle 根；`evidence/` 是来源存储，不参与概念发现。

## 类型与来源层级

| Period | Facts type | Analysis type | Facts primary inputs |
|---|---|---|---|
| day | `Daily Fact Record` | `Daily Analysis` | 当日 draft/raw |
| week | `Weekly Fact Record` | `Weekly Analysis` | 周六至周五的 7 份日报 facts |
| month | `Monthly Fact Record` | `Monthly Analysis` | 月初边界之间的全部日报 facts |
| year | `Yearly Fact Record` | `Yearly Analysis` | 年初边界之间的 12 份月报 facts |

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
  - id: day-0725
    resource: ../../../days/2026/07/2026-07-25/facts.md
  - id: period-baseline
    resource: ../2026-W30/facts.md
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-25T08:05:00+08:00
  end: 2026-08-01T08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
---
```

仅在必需输入成功读取时使用 `status: stable` 和 `coverage: complete`。输入部分失败时使用 `status: draft` 和 `coverage: partial`。只有汤少坤明确人工复核后才可增加 `verified`。

### 日事实的证据 run 绑定

日报 facts 必须在 `x-lifekernel` 中增加 `evidence_run`，值为最终 sealed runtime 的 `run_id` 原值：

```yaml
x-lifekernel:
  period: day
  # 其他既有字段照常保留
  evidence_run: "<runtime.run_id>"
```

此字段标识本份日事实实际编译的证据 run，供欠账检查定位对应 manifest；complete、partial、续跑和手动历史补写均须填写。不要根据 latest 指针猜测，不沿用上一版 facts 的值；使用 `--reuse-feishu-manifest PATH` 时，也应填新 seal 返回的 run_id，而非被复用的历史飞书 run_id。runtime 缺少 run_id 时停止编译。旧日报缺少该字段时不能凭最新 run 补写，须核对实际编译证据后再处理。

该字段只要求写入日报 facts；analysis 仍只引用本周期 facts，周、月、年仍按下级 facts 聚合，不虚构单一采集 run。

## Facts body

```markdown
# <周期>事实记录

> 时间范围: YYYY-MM-DD HH:MM ~ YYYY-MM-DD HH:MM（不含结束时刻，Asia/Shanghai）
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

重要事实必须用 CommonMark 内联链接指向对应 `sources[].resource`，链接目标与 frontmatter 使用同一个相对路径。引用基线时明确说明该状态来自上期；需要引用且本期无新证据的旧状态注明当前待确认，不得写成仍然有效的当前事实。日报的“遗留事项状态”是可选节，仅承载尚未在当日主题中说明的、有新证据的状态变化；省略无变化条目不表示事项已完成。周、月、年继续按各自 profile 核对跨周期遗留事项。禁止 `[^id]` 等脚注扩展语法。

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
  start: 2026-07-25T08:05:00+08:00
  end: 2026-08-01T08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
---
```

Analysis 的每项重要判断都通过 `[事实](facts.md)` 链接到同目录事实记录。对应周期 report profile 只定义分析目标和应回答的问题，不规定标题、顺序、栏目数量或逐项字段；正文可以按当前内容自由组织。

`x-lifekernel.start` 和 `x-lifekernel.end` 必须保留带时区的 ISO 8601 时间戳，采用左闭右开区间 `[start, end)`。Scheduled 的实际启动时间只负责触发，不得替代或平移运行时上下文给出的覆盖窗口。

`finalize_period.py` 会把 analysis 渲染为同一周期目录中的 `visual.html`，与 `facts.md`、`analysis.md` 放在一起。每份日报、周报、月报和年报分别生成自己的页面，不生成混合多个周期的 HTML 总目录。渲染器只依赖 Markdown 本身：有二级标题时生成分区和目录，无二级标题时显示完整正文，因此可视化不构成新的正文格式约束。
