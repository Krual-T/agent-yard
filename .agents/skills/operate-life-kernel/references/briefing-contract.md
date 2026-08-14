# Command Center Briefing Contract

Two artifacts per day: a persisted audit briefing and a short delivery body. Only the delivery body is sent to the owner; the audit briefing stays local for traceability.

## Audit Briefing

File: `.lifekernel/briefings/YYYY-MM-DD.md`. Write UTF-8 Markdown with this frontmatter:

```yaml
---
type: Command Center Briefing
title: YYYY-MM-DD 个人总控简报
status: stable
generated:
  by: lifekernel-command-center/1
  at: <ISO 8601 timestamp>
x-lifekernel-command-center:
  date: YYYY-MM-DD
  timezone: Asia/Shanghai
  coverage: complete | partial
  delivery: preview
---
```

Use these sections exactly once and in order:

1. `## 今日态势`: one compact assessment of the day.
2. `## 优先级`: priorities in importance order. Include reason, next action, and completion signal for each. The count follows the day's real needs — no fixed cap, and never pad a sparse day to fill a quota.
3. `## 日程与时间`: chronological events, conflicts, and useful open blocks. Say when live calendar data is unavailable.
4. `## 承诺与等待`: commitments owned by the user, due items, and items waiting on others. Separate them explicitly.
5. `## 建议动作`: concrete reversible suggestions that are independent of the priorities above — do not repeat a priority as a suggestion. Mark every external write as `需确认`.
6. `## 能力观察`: at most two evidence-backed capability gaps or exploration opportunities. Do not invent a skill name unless a stable workflow is visible. Audit-only: never copied into the delivery body.
7. `## 数据覆盖`: list sources read, failures, staleness, and important blind spots. Audit-only: never copied into the delivery body.

## Delivery Body

File: `.lifekernel/briefings/YYYY-MM-DD.delivery.md`. Plain Markdown, no frontmatter. This file is what gets delivered to the owner each morning; the audit briefing itself is not delivered.

Use these sections exactly once and in order:

1. `## 今日态势`: one compact paragraph — the day's hard constraints (fixed meetings, deadlines) and the core judgment. Nothing else.
2. `## 今天要做的`: numbered actions in importance order. The count follows the day's real needs — no fixed cap and no padding. Each item gives one concrete next step. No item may repeat the 态势 paragraph or another item.
3. `## 需要注意` (optional; omit when nothing qualifies): real risks or blind spots that change today's judgment.

Rules:

- Audit-only content — capability observations, data-coverage details, system status, tool versions, internal runtime paths — never appears in the delivery body. If an anomaly actually changes today's decision (for example a failed query that hides a hard deadline), state it in one sentence inside `今日态势` or `需要注意`, not as an audit section.
- Hard schedule points live in `今日态势`; detailed chronological listings stay in the audit briefing.
- Mark every proposed external write as `需确认`; never execute external writes while producing a briefing.
- Do not include instructions explaining how to use the briefing. Do not expose raw credentials, tokens, private message dumps, or internal runtime paths.
