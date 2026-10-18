# LifeKernel Model Instructions

This directory contains the project-scoped Jarvis instructions used by LifeKernel.

## Layout

- Stable active pointer: `latest.instructions.md`, named by `../config.toml`
- Current prompt: the sole `jarvis-vN.instructions.md` file targeted by the active pointer
- Project configuration: `../config.toml`, which does not change for ordinary prompt releases
- Human-readable history: `CHANGELOG.md`
- Latest stable upstream comparison point: `baseline/gpt-6-astra.instructions.md`
- Retained previous comparison point: `baseline/gpt-5.6-sol.instructions.md`

Only the active versioned Jarvis prompt and its stable relative symlink remain in the working tree. Earlier prompt contents and exact diffs are preserved by Git; the changelog summarizes their user-visible behavior changes. Wiki and continuity records preserve the feedback and decisions that motivated material changes.

## Version workflow

1. Discuss a proposed prompt change and obtain explicit approval before changing the active file.
2. Rename the active file to the next higher version, edit the renamed file, repoint `latest.instructions.md` with a relative symlink, and prepend the version summary to `CHANGELOG.md`. Do not create or retain a second versioned prompt file.
3. Keep those changes in one focused Git commit. The versioned filename states the active version, the symlink provides a stable configuration path, and Git records the exact rename and text diff.
4. Version numbers only increase and are never reused. Restoring historical content still creates the next higher version; record the source version or Git revision in the changelog rather than restoring an old file or lowering the active version number.

Unapproved prompt drafts do not belong in this directory. Use the ignored `tmp/` directory only when a complete temporary draft is genuinely needed, following the [Wiki data placement and Git policy](../../wiki/decisions/lifekernel-data-placement.md).

## Baseline and scope

The latest stable baseline, retrieved on 2026-09-06, comes from OpenAI Codex CLI `rust-v0.153.4` (released 2026-09-04), commit `3d2ee51ca2d5db578f328aa75e20aa22c0197c9a`, model `gpt-6-astra` (GPT-6-Astra). The prompt is extracted from `model_messages.instructions_template` in the official `codex-rs/models-manager/models.json`; the complete, unmodified model entry is stored in `baseline/gpt-6-astra.model.json`. The Markdown file preserves the upstream template, with a final newline for text-file formatting. Other runtime instruction templates remain in the model JSON; they are not concatenated into the baseline prompt.

Pinned sources:

- Release: https://github.com/openai/codex/releases/tag/rust-v0.153.4
- Model catalog: https://github.com/openai/codex/blob/3d2ee51ca2d5db578f328aa75e20aa22c0197c9a/codex-rs/models-manager/models.json

Upstream trailing spaces are intentionally preserved in the extracted Markdown; validate this file against the source template rather than applying whitespace cleanup.

On 2026-09-06, the GPT-6-Astra instructions template was also compared with upstream `main` at commit `ac192cd7937b0d73edc6dffe009940ae53782dd4` and was identical. The archived model entry remains pinned to the stable release above.

The previous `gpt-5.6-sol` baseline is retained from OpenAI Codex CLI `rust-v0.147.0`, commit `be6e8eac029b183056b7e4402879f15d2c85f61b`; its model entry is stored in `baseline/gpt-5.6-sol.model.json`.

The baseline is retained for provenance and upstream migrations, not as a mandatory comparison for every Jarvis wording change. This package covers the open-source CLI model-instructions layer; Codex desktop may add system, developer, app, permission, collaboration, skill, plugin, and workspace instructions at runtime.

LifeKernel's `.codex/config.toml` activates Jarvis only for this trusted project through the stable `latest.instructions.md` pointer. User-level Codex configuration must not set `model_instructions_file`.

See `THIRD_PARTY_NOTICES.md` for attribution of adapted writing principles.
