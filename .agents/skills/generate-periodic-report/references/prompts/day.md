Use $generate-periodic-report to compile the daily LifeKernel report described by the runtime context JSON appended below.

Read the skill and `references/okf-profile.md` completely. The evidence was already collected outside Codex; do not recollect it and do not access Feishu directly. Read the manifest and every relevant draft source, then write exactly the reported `facts_output` and `analysis_output` paths.

Keep facts and analysis separate. Include only sources actually read, cite material claims with matching source footnotes, preserve explicit data gaps, and use `status: draft` plus `coverage: partial` if the manifest is partial. Otherwise use stable/complete. The analysis must cite only the facts concept.

Run `finalize_period.py` with both outputs and then `validate_bundle.py`. Do not continue unless validation passes. Do not modify legacy `周报/` files.

After validation passes, create one local Git commit for this report transaction. The wrapper verified that `feishu/logs/` was clean before this run. Inspect `git status --short`, stage only the current report outputs and generated metadata with `git add -- feishu/logs`, then inspect `git diff --cached --name-only` and run `git diff --cached --check`. The staged set may contain this day's facts, analysis, generated indexes and log, and this day's `manifest.json` and `latest.json`; it must not contain raw, drafts, automation logs, code, configuration, legacy reports, or unrelated paths. If the staged set is unexpected, do not commit and fail clearly. Otherwise commit with `report(day): add <date> activity log`, using `date` from the runtime context. Do not push, amend, rebase, or modify unrelated files. Finish only after `git status --short --untracked-files=all -- feishu/logs` is empty.
