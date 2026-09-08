---
name: evolve-life-kernel
description: "Improve LifeKernel from concrete user feedback, task failures, repeated friction, or regressions in deployed behavior. Use when defining a measurable improvement, establishing a baseline, reviewing a three-day or seven-day observation window, deciding whether to retain, revise, or revert a change, or designing and iterating persistent LifeKernel agent prompts from observed behavior."
---

# Evolve LifeKernel

Develop assistant capabilities through user-led, evidence-assisted iteration. The user's perception identifies the problem and guides the direction; quantitative evidence establishes scale and change without automatically deciding what to modify.

## Authority

Automatically:

- inspect authorized LifeKernel evidence and operational outcomes;
- establish a reproducible quantitative baseline from authorized local evidence;
- create and update auditable improvement items under the project `improvements/` directory;
- compare matching observation windows and render a local dashboard;
- research or run a reversible experiment when it directly serves an agreed improvement.

Require explicit approval before:

- installing or promoting a new skill or external integration;
- modifying persistent project behavior outside an already approved implementation task;
- adding credentials, scopes, data sources, recurring external delivery, or broader autonomy;
- sending content to third parties or changing external state.

Never automatically execute high-risk actions, upload private evidence to external services, train on raw private data, or treat novelty as value.

Read [Improvement items and quantitative observation](references/improvement-item.md) before creating or reviewing an improvement item. Before designing or revising a persistent agent prompt, also read [Agent prompt design experience](references/prompt-design.md). Before changing LifeKernel project-level model instructions, read `.codex/model-instructions/AGENTS.md`, `README.md`, and `CHANGELOG.md`; in another project, follow its local prompt-governance files.

## Improvement Loop

1. **Perceive**: start from a concrete user perception, task failure, repeated workaround, or deployed regression. Do not create speculative improvement items.
2. **Define**: state the target behavior, owning Prompt, Skill, script, data contract, or integration, and the smallest quantitative indicators that could show movement.
3. **Baseline**: fix the population, cleaning, deduplication, denominator, date range, phase, and exclusions. Store aggregates and evidence references, not raw conversations.
4. **Change**: obtain approval for persistent behavior changes, then publish an auditable, reversible change. Avoid unrelated changes during its observation window.
5. **Observe**: use matching three-day and seven-day windows when activity volume permits. Three days show direction; seven days inform the decision. Do not schedule self-evolution.
6. **Discuss**: compare the user's current perception with the measurements. A metric can support or challenge perception but cannot overrule it or prove causation.
7. **Decide**: retain, revise, revert, or abandon the change. Record the result in the improvement item and the owning artifact's normal history.

For model-instructions changes, show the proposed wording or exact affected sections, the user-visible behavior change, the important behavior deliberately left unchanged, and any authority or data-boundary change before requesting approval. Do not modify the active prompt before approval. A Codex baseline comparison is required only for an upstream baseline migration or when the proposal depends on a claimed baseline difference. Do not require a fixed synthetic benchmark, repeated sampling, aggregate score, or proof that the change is globally better. Use targeted checks only when their result could change implementation or rollback, then measure the behavior through attributable real-task feedback.

## Improvement Items

Store one JSON object per agreed, deployed improvement under `improvements/items/`. Keep matching aggregate snapshots under `improvements/snapshots/<item-id>/`; both are small, reviewable records and enter the private Git repository. Generate the ignored `improvements/dashboard.html` from those objects. Raw experiment evidence stays under ignored `improvements/evidence/` and raw conversations remain in their original data source.

Validate or render the items with:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/improvement_tracker.py validate
uv run .agents/skills/evolve-life-kernel/scripts/improvement_tracker.py render
```

Do not create a scheduled task for measurement. Recalculate when the agreed review date arrives and the user returns to discuss the result.

## Writing-style history experiment

Analyze local Codex user-thread output for a selected project and date range:

```bash
python3 .agents/skills/evolve-life-kernel/scripts/analyze_codex_writing_style.py \
  --start 2026-08-01 \
  --end 2026-08-25 \
  --change-date '2026-08-13=首次明确纠正' \
  --exclude-meta-discussion
```

The command writes aggregate `metrics.json` and a standalone `report.html` under
ignored `improvements/evidence/defensive-writing-history/`. Use
`--phase final` to inspect only final answers. Raw conversations must remain in
the Codex data directory and must not be copied into Git-tracked artifacts.
