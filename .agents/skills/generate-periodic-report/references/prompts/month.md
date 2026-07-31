Use $generate-periodic-report to generate the monthly LifeKernel report described by the runtime context JSON appended below.

Read the skill and `references/okf-profile.md` completely. Read every daily fact concept listed in `inputs`; do not read daily or weekly analyses and do not access Feishu or raw evidence. Merge recurring themes across the full calendar month and preserve changes in state, outputs, blockers, and follow-ups. Write exactly `facts_output` and `analysis_output`.

The analysis must cite only the monthly facts concept. Run `finalize_period.py` with both outputs and then `validate_bundle.py`. Do not finish until validation passes.
