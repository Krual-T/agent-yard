Use $operate-life-kernel to create the command-center briefing described by the runtime context JSON appended below.

Read the skill and `references/briefing-contract.md` completely. Read every source path named in the runtime context that is relevant and available. The Feishu agenda and task exports were collected outside Codex; do not access Feishu directly.

Produce two files:

1. Write the audit briefing to exactly the reported `briefing_output` path, following the audit contract: all seven sections once, in order, with full traceability. Priorities and suggested actions have no fixed count — list what the day really requires in importance order, and do not pad a sparse day.
2. Derive the delivery body to exactly the reported `briefing_delivery_output` path, following the delivery-body contract: one compact `今日态势` paragraph, an ordered `今天要做的` list sized by the day, and `需要注意` only when a real risk or blind spot changes judgment. Remove repetitions and anything that does not change today's actions; keep audit-only detail out of the delivery body.

Do not modify any other file. Distinguish the user's commitments from team activity, preserve uncertainty, and disclose coverage gaps in the audit briefing. External writes must be proposals marked `需确认`; do not execute them. Set `coverage: partial` if any live source failed or if evidence is insufficient for a reliable current view. Keep `delivery: preview` even when a wrapper may later deliver the validated body.
