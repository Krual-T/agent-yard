Use $generate-periodic-report to compile the daily LifeKernel report described by the runtime context JSON appended below.

Read the skill and `references/okf-profile.md` completely. The evidence was already collected outside Codex; do not recollect it and do not access Feishu directly. Read the manifest and every relevant draft source, then write exactly the reported `facts_output` and `analysis_output` paths.

Keep facts and analysis separate. Include only sources actually read, cite material claims with matching source footnotes, preserve explicit data gaps, and use `status: draft` plus `coverage: partial` if the manifest is partial. Otherwise use stable/complete. The analysis must cite only the facts concept.

Run `finalize_period.py` with both outputs and then `validate_bundle.py`. Do not finish until validation passes. Do not modify legacy `周报/` files.
