# Prompt Release Contract

Use this contract for every versioned change to LifeKernel project-level model instructions. Its purpose is to make prompt evolution understandable without requiring the user to reconstruct Git history or trust behavioral benchmark scores.

## Required Comparisons

Before requesting promotion approval, create one versioned release record under the prompt experiment's `releases/` directory. The record must compare the candidate independently against:

1. the immutable upstream Codex prompt pinned to an exact source version and hash;
2. the immediately previous Jarvis version, even when that version was only a controlled trial.

For the first Jarvis version, the previous version is the pinned Codex baseline, and the record must say that the two comparison targets are identical.

## Required Record

The release record must contain YAML frontmatter with:

- `type: Prompt Release Record`;
- the candidate `version` and lifecycle `status`;
- relative paths for `baseline`, `previous`, and `candidate` prompt files;
- SHA-256 values for all three files.

The body must contain these sections exactly once and in this order:

1. `## 结论`
2. `## 相对 Codex Baseline`
3. `## 相对上一版本`
4. `## 权限与数据边界`
5. `## 精确差异`
6. `## 评测与不确定性`
7. `## 晋升与回滚`

Each comparison must state:

- the user-visible behavior added, changed, and removed;
- important behavior deliberately left unchanged;
- whether initiative, external authority, data access, persistence, or third-party communication changed;
- word, byte, and line-diff statistics;
- a reproducible exact diff command that names the two immutable files.

Separate behavioral initiative from permission. A prompt may ask Jarvis to notice or investigate more while still granting no new authority to send, persist, install, or access data.

## Validation And Presentation

Validate the record before requesting approval or retargeting `latest.instructions.md`:

```bash
uv run .agents/skills/evolve-life-kernel/scripts/validate_prompt_release.py \
  PATH/TO/releases/jarvis-vN.md
```

Show the user both comparison summaries, the permission delta, decision-relevant verification or real-task evidence, remaining uncertainty, and rollback target. The two comparisons are provenance and audit records, not behavioral benchmarks. Do not require fixed synthetic cases, repeated sampling, aggregate scores, or proof that the candidate is globally better. Keep exact prompt files immutable after their hashes are recorded.

Run a check only when it targets a live uncertainty and its possible results would change promotion, revision, or rollback. Configuration loading and changed authority boundaries usually justify targeted checks; settled wording does not need ritual re-verification. After promotion, prefer attributable feedback from real tasks and revise or roll back when it shows a material regression.

If the upstream Codex baseline changes, create a separate baseline-migration record. Do not silently compare a new Jarvis candidate against a different upstream version.
