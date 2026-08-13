# Codex model catalog compatibility overrides

`codex-0.147.0-alpha.6.6-jarvis.json` is copied from the OpenAI Codex
`rust-v0.147.0-alpha.6.6` model catalog. It changes exactly one field:

```diff
-      "use_responses_lite": true,
+      "use_responses_lite": false,
```

The change applies only to `gpt-5.6-sol`. Codex 0.147 Responses Lite sends a
project `model_instructions_file` as a developer input item. The model service
places its default Codex identity above that item. Disabling Responses Lite
restores the project instructions to the Responses API top-level `instructions`
field, so the Jarvis base instructions replace the default identity as intended.

This file pins the full model catalog because `model_catalog_json` does not
support partial overrides and is loaded only when Codex starts. After a Codex
upgrade, compare the bundled catalog and retest both identity and tool calls.
Remove `model_catalog_json` from `../config.toml` when upstream preserves custom
base-instruction priority in Responses Lite.

Source: <https://github.com/openai/codex/tree/rust-v0.147.0-alpha.6.6>
