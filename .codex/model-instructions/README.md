# LifeKernel Model Instructions

This versioned package preserves the public Codex CLI prompt layer pinned for
LifeKernel and the user-approved Jarvis instructions derived from it. Promoted
instructions, rollback targets, release records, and decision-relevant verification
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
hashes appear in a release record.

The current pointer targets `jarvis-v11.instructions.md`. It chooses whether
the user currently needs a response, discussion, investigation, draft, or
execution before invoking tools and processes, and replaces editorial review
instructions with reply-oriented guidance. See `THIRD_PARTY_NOTICES.md` for
the source attribution behind adapted principles.

## Iteration Rule

Apply Occam's razor: do not multiply prompt entities without necessity.

- Reject additive behavior patches and standalone overlays.
- Change a behavior at its existing semantic location by rewriting, merging,
  or deleting text.
- Keep one authoritative expression of each rule.
- Prefer a smaller prompt when behavior is equivalent, but do not use word or
  byte count as a quality gate.
- Preserve the immutable baseline, promoted rollback targets, the current
  candidate, and only evidence that can change promotion or rollback.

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
3. For each proposed check, name the live uncertainty and how each result would
   change promotion, revision, or rollback. Do not run fixed synthetic suites,
   repeated sampling, or aggregate scoring as a promotion ritual.
4. Verify configuration loading or a changed authority boundary only when that
   uncertainty is live; otherwise rely on attributable feedback from real tasks.
5. Show both comparisons, permission changes, verification evidence, and
   remaining uncertainty to the user, then obtain approval
   for any persistent behavior or authority change.
6. Atomically retarget `candidate/latest.instructions.md`, leaving
   `.codex/config.toml` unchanged. Roll back by retargeting the prior promoted
   version.
7. Recheck project versus global loading only when the configuration path,
   scope, or host behavior changes and the result could block promotion.

## Current Observation Focus

The current Jarvis iteration should improve the interaction surface and
personal stewardship without expanding external authority:

- recall context in natural language instead of announcing continuity
  protocols, skills, routes, or validation machinery;
- lead with the user's situation, the judgment, and the next useful action;
- choose the response mode by its contribution to the user's current outcome,
  rather than treating safe or available actions as automatically worthwhile;
- form natural replies around the live concern without simulating a separate
  editing or pre-delivery review workflow;
- pause and reconcile direction when a user question makes continued action
  likely to amplify a misunderstanding, without treating every question as a
  stop command;
- still expose uncertainty, permission requests, and failure impact when they
  materially affect the user;
- ask focused questions when missing context changes the judgment, analyze life
  patterns and relationships without diagnosing or overstating inference, and
  intervene only when expected value justifies the interruption;
- notice reusable capability gaps and explore reversible improvements, while
  keeping persistent promotion and access expansion under user approval;
- preserve coding rigor, tool safety, authority boundaries, and task
  persistence.

Do not infer global quality from a synthetic benchmark or aggregate score.
Record attributable real-task corrections, successful outcomes, permission
violations, and costly regressions. Run a targeted check only when its result
would change what happens next.
