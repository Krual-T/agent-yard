# LifeKernel Model Instructions

This directory contains the project-scoped Jarvis instructions used by LifeKernel.

## Layout

- Current prompt: `Jarvis.md`, loaded directly by `../config.toml`
- Project configuration: `../config.toml`, which does not change for ordinary prompt releases
- Human-readable history: `CHANGELOG.md`
- Latest stable upstream comparison point: `baseline/gpt-6-astra.instructions.md`
- Retained previous comparison point: `baseline/gpt-5.6-sol.instructions.md`

The prompt keeps the fixed filename `Jarvis.md`. Git preserves earlier contents and exact diffs; the changelog summarizes user-visible changes. Wiki records preserve the feedback and decisions that motivated material changes.

## Edit workflow

1. Read [the prompt writing standard](../../.agents/skills/writing-pack/ai-writing-rules/references/prompt-writing.md) and obtain explicit approval before changing `Jarvis.md`. Keep positive mechanisms crisp and avoid defensive disclaimers.
2. Edit `Jarvis.md` directly and prepend a dated summary to `CHANGELOG.md`. Keep the filename and configuration path stable.
3. Keep the prompt, related configuration and changelog changes in one focused Git commit.
4. To restore historical content, apply it to `Jarvis.md` and record its source Git revision in the changelog.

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

LifeKernel's `.codex/config.toml` loads `model-instructions/Jarvis.md` directly for this trusted project. User-level Codex configuration must not set `model_instructions_file`.

See `THIRD_PARTY_NOTICES.md` for attribution of adapted writing principles.
