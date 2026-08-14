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
7. Produce priorities in importance order. Give each a reason, a concrete next action, and a completion signal. The count follows the day's real needs — no fixed cap, and never pad a sparse day to fill a quota.
8. Surface schedule conflicts, due or stale commitments, waiting items, and suggested actions. Suggested actions must be independent of the priorities; do not repeat a judgment already made in another section.
9. Record potential capability gaps through `$evolve-life-kernel` only when evidence is material; do not turn every inconvenience into a skill request.
10. Follow [briefing contract](references/briefing-contract.md): write the full audit briefing and derive the short delivery body. Only the delivery body is sent to the owner.

## Automation

Codex App 的定时任务应在当前 Agent 中直接执行本节流程，不得调用 `run_command_center.sh` 或 `codex exec`：

1. 用系统时间确定 `Asia/Shanghai` 当天日期，读取本 skill、`feishu-lark-hub` 及其日历、任务、消息子技能，并读取 `references/briefing-contract.md` 和 `references/prompts/briefing.md`。
2. 用 `scripts/resolve_account.py` 从 `feishu/身份/accounts.yaml` 解析 `defaults.command_center`；未显式配置时失败，不沿用 lark-cli 当前账号。
3. 将实时日程和本人未完成任务写入 `.lifekernel/runs/command-center/<date>/agenda.json` 与 `tasks.json`。单项查询失败时写入明确的失败 JSON，继续生成 partial 简报。
4. 运行 `scripts/prepare_briefing.py --date <date> --agenda <agenda> --tasks <tasks>`，在当前 Agent 中根据 runtime JSON 生成 `.lifekernel/briefings/<date>.md`（完整审计简报）和 `<date>.delivery.md`（投递正文）。
5. 运行 `scripts/validate_briefing.py <date>.md --delivery <date>.delivery.md`。通过后，用已解析账号的 bot 身份向该账号对应的本人 `open_id` 投递 delivery 正文（`--delivery <date>.delivery.md --print-body` 输出），固定使用 `lifekernel-briefing-YYYYMMDD` 幂等键。这个固定本人简报已获持续授权；不得投递给第三方。

同一天重复触发时可以更新本地简报；投递必须继续使用同一幂等键，避免重复消息。早晨简报不补发过期日期，只处理触发当天。

systemd 回退入口仍为：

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
- repeats the same judgment across sections, or pads a sparse day to fill fixed sections;
- lets the delivery body carry audit-only content (capability observations, data-coverage details, system status, internal paths) that does not change today's judgment;
- lists an action without a concrete next step;
- hides missing coverage;
- treats a message, task assignment, PR, or claimed fix as a completed outcome without verification;
- sends to an inferred account;
- changes external state while producing the briefing.
