---
name: operate-life-kernel
description: "Use authorized LifeKernel evidence on demand to decide current priorities, check calendars and tasks, reconcile commitments and waiting items, detect conflicts or stale follow-ups, prepare for meetings, and suggest next actions without changing external state."
---

# Operate LifeKernel

Turn authorized evidence into a small set of decisions and next actions. Optimize for timely intervention and closure, not retrospective completeness.

## Authority

Apply these defaults:

- Read authorized LifeKernel and Feishu sources automatically.
- Organize, analyze, alert, and generate drafts automatically.
- Generate local analysis and drafts automatically.
- Require confirmation before sending any message, speaking on the user's behalf, or changing messages, calendars, tasks, documents, code hosts, or other external state.
- Never perform high-risk actions automatically.

Read `feishu/身份/accounts.yaml` before any Feishu access. Require an explicit `defaults.command_center` account or an explicit runtime account; never reuse recent login state. For Feishu operations, route through `feishu-lark-hub` and load its relevant child skill.

## Workflow

1. Establish the target date and current time in `Asia/Shanghai` using a system time command.
2. Read relevant topics from AGENTS.md "最近" and their full handoffs. Read formal Wiki concepts only when they are relevant.
3. Read the latest prior daily facts and analysis. Treat them as evidence from their declared coverage, not as complete life activity.
4. Read the target date's live calendar and incomplete tasks when available. Disclose missing or failed inputs.
5. Separate personal commitments from team activity. Do not assign team work to the user without direct evidence.
6. Produce priorities in importance order. Give each a reason, a concrete next action, and a completion signal. The count follows the day's real needs — no fixed cap, and never pad a sparse day to fill a quota.
7. Surface schedule conflicts, due or stale commitments, waiting items, and suggested actions. Suggested actions must be independent of the priorities; do not repeat a judgment already made in another section.
8. Follow [briefing contract](references/briefing-contract.md): write the full audit briefing and derive the short delivery body. Do not send it unless the user explicitly asks and confirms the destination.

## On-demand briefing

用户请求生成个人总控或当前态势时，在当前 Agent 中直接执行本节流程：

1. 用系统时间确定 `Asia/Shanghai` 当天日期，读取本 skill、`feishu-lark-hub` 及其日历、任务、消息子技能，并读取 `references/briefing-contract.md` 和 `references/prompts/briefing.md`。
2. 用 `scripts/resolve_account.py` 从 `feishu/身份/accounts.yaml` 解析 `defaults.command_center`；未显式配置时失败，不沿用 lark-cli 当前账号。
3. 将实时日程和本人未完成任务写入 `.lifekernel/runs/command-center/<date>/agenda.json` 与 `tasks.json`。单项查询失败时写入明确的失败 JSON，继续生成 partial 简报。
4. 运行 `scripts/prepare_briefing.py --date <date> --agenda <agenda> --tasks <tasks>`，在当前 Agent 中根据 runtime JSON 生成 `.lifekernel/briefings/<date>.md`（完整审计简报）和 `<date>.delivery.md`（投递正文）。
5. 运行 `scripts/validate_briefing.py <date>.md --delivery <date>.delivery.md`。默认停在本地预览；只有用户明确要求发送并确认目标后，才通过 `$feishu-lark-hub` 执行投递。

Prepare runtime context:

```bash
uv run .agents/skills/operate-life-kernel/scripts/prepare_briefing.py
```

Validate an Agent-generated briefing:

```bash
uv run .agents/skills/operate-life-kernel/scripts/validate_briefing.py \
  .lifekernel/briefings/YYYY-MM-DD.md
```

Do not create or resume a recurring command-center task unless the user explicitly requests it. Do not commit `.lifekernel/` runtime state.

## Quality Gate

Reject a briefing that:

- merely repeats a report without choosing priorities;
- repeats the same judgment across sections, or pads a sparse day to fill fixed sections;
- lets the delivery body carry audit-only content (data-coverage details, system status, internal paths) that does not change today's judgment;
- lists an action without a concrete next step;
- hides missing coverage;
- treats a message, task assignment, PR, or claimed fix as a completed outcome without verification;
- sends to an inferred account;
- changes external state while producing the briefing.
