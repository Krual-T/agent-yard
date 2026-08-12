---
name: operate-life-kernel
description: "Operate LifeKernel as a proactive personal command center. Use when preparing a morning briefing, deciding current priorities, checking calendars and tasks, reconciling commitments and waiting items, detecting conflicts or stale follow-ups, preparing for meetings, suggesting next actions, or producing an approved self-notification without changing external state."
---

# Operate LifeKernel

Turn authorized evidence into a small set of decisions and next actions. Optimize for timely intervention and closure, not retrospective completeness.

## Authority

Apply these defaults:

- Read authorized LifeKernel and Feishu sources automatically.
- Organize, analyze, alert, and generate drafts automatically.
- Send the fixed command-center briefing only to the explicitly configured owner account; this recurring self-notification is within the confirmed default authority.
- Require confirmation before sending to anyone else, speaking on the user's behalf, or changing messages, calendars, tasks, documents, code hosts, or other external state.
- Never perform high-risk actions automatically.

Read `feishu/身份/accounts.yaml` before any Feishu access. Require an explicit `defaults.command_center` account or an explicit runtime account; never reuse recent login state. For Feishu operations, route through `feishu-lark-hub` and load its relevant child skill.

## Workflow

1. Establish the target date and current time in `Asia/Shanghai` using a system time command.
2. Read relevant topics from AGENTS.md "最近" and their full handoffs. Read formal Wiki concepts only when they are relevant.
3. Read the latest prior daily facts and analysis. Treat them as evidence from their declared coverage, not as complete life activity.
4. Read the target date's live calendar and incomplete tasks when available. Disclose missing or failed inputs.
5. Read the latest capability exploration review and unresolved high-value observations when available.
6. Separate personal commitments from team activity. Do not assign team work to the user without direct evidence.
7. Produce at most three priorities. Give each a reason, a concrete next action, and a completion signal.
8. Surface schedule conflicts, due or stale commitments, waiting items, and no more than three suggested actions.
9. Record potential capability gaps through `$evolve-life-kernel` only when evidence is material; do not turn every inconvenience into a skill request.
10. Follow [briefing contract](references/briefing-contract.md) for a persisted briefing.

## Automation

Prepare runtime context:

```bash
uv run .agents/skills/operate-life-kernel/scripts/prepare_briefing.py
```

Validate an Agent-generated briefing:

```bash
uv run .agents/skills/operate-life-kernel/scripts/validate_briefing.py \
  .lifekernel/briefings/YYYY-MM-DD.md
```

Run the unattended preview pipeline:

```bash
.agents/skills/operate-life-kernel/scripts/run_command_center.sh
```

The pipeline defaults to preview-only. Set runtime delivery after the user explicitly selects the owner account and the first live preview passes the quality gate. Do not commit `.lifekernel/` runtime state.

## Quality Gate

Reject a briefing that:

- merely repeats a report without choosing priorities;
- contains more than three priorities or more than three proposed actions;
- hides missing coverage;
- treats a message, task assignment, PR, or claimed fix as a completed outcome without verification;
- sends to an inferred account;
- changes external state while producing the briefing.
