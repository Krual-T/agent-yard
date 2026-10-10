## Developer Wiki

- For work involving `server/agent_runtime/` or `server/agent_sessions/` when the relevant path is unclear, start with `wiki-retrieval query "<question>" --wiki-root wiki`.
- Treat L0 and L1 as routing aids only. Read the selected page at L2, then verify important claims against current source and tests.
- When a file or qualified symbol is already known, use `rg` directly; a Wiki query is not mandatory.
- `$maintain-datgs-wiki` is manual-only and must not be invoked unless the user explicitly requests it.
- `repo_map/` is optional background material, not a required entry point.
