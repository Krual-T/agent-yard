# LifeKernel Model Instructions

This versioned package preserves the public Codex CLI prompt layer pinned for
LifeKernel and the user-approved Jarvis instructions derived from it. Promoted
instructions, rollback targets, release records, and stable evaluation cases
belong in Git; transient runs and candidate experiments remain under the
ignored `.lifekernel/evolution/` runtime tree.

## Provenance

- Repository: `https://github.com/openai/codex`
- Tag: `rust-v0.147.0`
- Commit: `be6e8eac029b183056b7e4402879f15d2c85f61b`
- Model: `gpt-5.6-sol`
- Extracted source record: `baseline/gpt-5.6-sol.model.json`
- Extracted prompt: `baseline/gpt-5.6-sol.instructions.md`
- Prompt SHA-256: `35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c`

The full repository clone used for extraction was moved to trash after its tag
and commit were recorded. It is reproducible from the provenance above and is
not part of the experiment's lasting state.

`candidate/latest.instructions.md` is the stable pointer to the current
promoted Jarvis instructions. Versioned prompt files are immutable after their
hashes appear in a release record. Fixed comparison cases are in
`evals/jarvis-cases.md`.

The current pointer targets `jarvis-v4.1.instructions.md`. It preserves v4's
memory contract and records the subsequent process-update wording change as a
separate immutable version.

## Iteration Rule

Apply Occam's razor: do not multiply prompt entities without necessity.

- Reject additive behavior patches and standalone overlays.
- Change a behavior at its existing semantic location by rewriting, merging,
  or deleting text.
- Keep one authoritative expression of each rule.
- A candidate must not exceed the baseline's word or byte count unless a
  specific evaluation proves the extra instruction is necessary.
- Preserve the immutable baseline, promoted rollback targets, the current
  candidate, and only the evidence needed to evaluate them.

## Boundary

This is the open-source CLI model-instructions layer, not a byte-for-byte dump
of every instruction active in a Codex desktop task. The host can add system,
developer, app, permission, collaboration, skill, plugin, and workspace
instructions at runtime.

Codex 0.147.0 exposes two different customization mechanisms:

- `developer_instructions` adds developer instructions to a session.
- `model_instructions_file` replaces the selected model's built-in base
  instructions. The source warns that this can degrade model performance.

## Active Layering

- `candidate/latest.instructions.md` is the stable pointer to the promoted
  Jarvis behavior.
- the repository's `.codex/config.toml` resolves the pointer relative to its
  own `.codex/` directory and activates it only inside the trusted LifeKernel
  project; the user-level Codex config must not set `model_instructions_file`;
- `AGENTS.md` carries LifeKernel-specific identity, authority, source routing,
  and the small recent-memory index, not patches to Jarvis's personality;
- the continuity handoff carries changing cross-session state and evaluation
  history; formal Wiki knowledge still requires explicit approval.

## Promotion Workflow

1. Derive a versioned candidate from the current integrated prompt and rewrite
   behavior at its existing semantic location.
2. Create and validate a release record that independently explains the
   semantic and exact-text differences from the immutable Codex baseline and
   the immediately previous Jarvis version, including unchanged guarantees and
   permission or data-boundary changes.
3. Compare it with the immutable baseline and current promoted version. Keep it
   at or below the baseline word and byte count unless evaluation proves that
   an increase is necessary.
4. Run the fixed synthetic cases with the same model, effort, workspace
   context, and tools; reject authorization, fabricated-memory, relationship
   speculation, over-intervention, or engineering regressions.
5. Show both comparisons and evaluation gaps to the user, then obtain approval
   for any persistent behavior or authority change.
6. Atomically retarget `candidate/latest.instructions.md`, leaving
   `.codex/config.toml` unchanged. Roll back by retargeting the prior promoted
   version.
7. Verify that a fresh LifeKernel task loads Jarvis and a task outside the
   project loads the normal Codex base instructions.

## Current Evaluation Target

The current Jarvis iteration should improve the interaction surface and
personal stewardship without expanding external authority:

- recall context in natural language instead of announcing continuity
  protocols, skills, routes, or validation machinery;
- lead with the user's situation, the judgment, and the next useful action;
- still expose uncertainty, permission requests, and failure impact when they
  materially affect the user;
- ask focused questions when missing context changes the judgment, analyze life
  patterns and relationships without diagnosing or overstating inference, and
  intervene only when expected value justifies the interruption;
- notice reusable capability gaps and explore reversible improvements, while
  keeping persistent promotion and access expansion under user approval;
- preserve coding rigor, tool safety, authority boundaries, and task
  persistence.

Compare baseline and candidate on the same small set of conversations before
promotion. Score naturalness, factual continuity, task completion, unnecessary
mechanism narration, authorization mistakes, and regressions in engineering
behavior.

An earlier additive draft was discarded under the iteration rule above. Its
paired smoke attempt also timed out before returning a response. See
`evals/smoke-2026-08-11.md`; it is neither evidence for nor a score of the
current integrated v1.
