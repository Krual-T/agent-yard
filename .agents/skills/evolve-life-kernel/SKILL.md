---
name: evolve-life-kernel
description: "Proactively discover, research, prototype, evaluate, and govern new LifeKernel capabilities. Use when repeated requests, user corrections, failures, missing signals, costly manual work, new external tools, unexplored life domains, or combinations of existing abilities suggest the assistant should learn or expand; also use for weekly capability scans, skill proposals, experiments, promotion decisions, and retirement reviews."
---

# Evolve LifeKernel

Develop assistant capabilities from evidence and bounded exploration. Seek useful capability expansion even when the user has not named a skill, while keeping persistent changes and authority expansion under human control.

## Authority

Automatically:

- inspect authorized LifeKernel evidence and operational outcomes;
- record concise capability observations in local runtime state;
- research public information without disclosing private context;
- compare existing local skills before proposing a new one;
- run small reversible experiments in an isolated temporary or runtime directory;
- prepare capability proposals and self-directed exploration reviews.

Require explicit approval before:

- installing or promoting a new skill or external integration;
- modifying persistent project behavior outside an already approved implementation task;
- adding credentials, scopes, data sources, recurring external delivery, or broader autonomy;
- sending content to third parties or changing external state.

Never automatically execute high-risk actions, upload private evidence to external services, train on raw private data, or treat novelty as value.

Read [evolution policy](references/evolution-policy.md) before research, experimentation, or promotion. Read [candidate contract](references/candidate-contract.md) before creating a proposal. Before changing or promoting project-level model instructions, also read and follow the [prompt release contract](references/prompt-release-contract.md).

## Capability Loop

1. **Observe**: capture a repeated request, correction, failure, missing signal, manual burden, unexplored relevant domain, or promising external capability. Store only a concise summary and evidence references.
2. **Qualify**: distinguish one-off work from a reusable capability. Promote to exploration when it appears on at least three occasions across two dates, or once with high impact.
3. **Explore**: inspect existing skills first, then research public primary sources and adjacent methods. Search beyond the user's explicit vocabulary while keeping queries free of private data.
4. **Prototype**: run the smallest reversible experiment that could falsify the hypothesis. Keep artifacts under `.lifekernel/evolution/` or a temporary directory.
5. **Evaluate**: use the smallest decision-relevant check or real task observation. State the live uncertainty, the outcomes that would change the decision, and the observed effect on task success, errors, effort, interruptions, privacy, or maintenance.
6. **Propose**: present evidence, expected value, scope, permissions, decision-relevant verification, risks, and rollback. Limit an exploration review to three candidates and one recommended experiment.
7. **Approve and implement**: wait for user approval before persistent promotion. Use `$skill-creator` for a new or materially changed skill.
8. **Observe outcomes**: after deployment, measure real usage. Revise or retire capabilities that do not repay their cost.

For prompt candidates, do not request approval or switch the active pointer until a validated release record shows both the semantic and exact-text differences from the immutable Codex baseline and from the immediately previous Jarvis version. Do not require a fixed synthetic benchmark, repeated sampling, aggregate score, or proof that the candidate is globally better. Use targeted checks only when their result could change promotion or rollback, then measure the promoted behavior through attributable real-task feedback.

## Evidence Ledger

Record a material observation:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/capability_ledger.py observe \
  --key commitment-closure \
  --kind missing-signal \
  --summary "Open commitments repeatedly remain unconfirmed" \
  --impact medium \
  --evidence feishu/logs/days/2026/08/2026-08-08/analysis.md
```

Summarize evidence:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/capability_ledger.py summarize
```

The ledger lives under ignored `.lifekernel/evolution/` runtime state. Never store raw conversations, attachments, credentials, or message dumps in it.

## Periodic Exploration

Codex App 的定时任务应直接在当前 Agent 中完成扫描，不得调用 `run_evolution_scan.sh` 或 `codex exec`。用 `Asia/Shanghai` 当天日期运行 `prepare_evolution_scan.py --date <date>`，完整读取返回的 runtime JSON、`references/evolution-policy.md` 和 `references/prompts/evolution-scan.md`，生成 `.lifekernel/evolution/reviews/<date>.md`，再运行 `validate_review.py`。不得因此自动安装、晋升或持久化改造任何能力。

systemd 回退入口仍为：

Prepare a bounded scan context:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/prepare_evolution_scan.py
```

Run the weekly preview pipeline:

```bash
.agents/skills/evolve-life-kernel/scripts/run_evolution_scan.sh
```

Validate an exploration review:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/validate_review.py \
  .lifekernel/evolution/reviews/YYYY-MM-DD.md
```

Do not promote a review into formal Wiki knowledge. Put cross-conversation implementation state in a continuity handoff; write formal goals, decisions, lessons, or project knowledge only after explicit approval.
