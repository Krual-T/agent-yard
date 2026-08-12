# Command Center Briefing Contract

Write UTF-8 Markdown with this frontmatter:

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
2. `## 三项优先级`: zero to three numbered priorities. Include reason, next action, and completion signal for each.
3. `## 日程与时间`: chronological events, conflicts, and useful open blocks. Say when live calendar data is unavailable.
4. `## 承诺与等待`: commitments owned by the user, due items, and items waiting on others. Separate them explicitly.
5. `## 建议动作`: zero to three reversible suggestions. Mark every external write as `需确认`.
6. `## 能力观察`: at most two evidence-backed capability gaps or exploration opportunities. Do not invent a skill name unless a stable workflow is visible.
7. `## 数据覆盖`: list sources read, failures, staleness, and important blind spots.

Keep the body suitable for direct delivery to the owner. Do not include instructions explaining how to use the briefing. Do not expose raw credentials, tokens, private message dumps, or internal runtime paths that do not help the owner decide.
