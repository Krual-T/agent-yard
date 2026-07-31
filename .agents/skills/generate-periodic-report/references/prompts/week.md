Use $generate-periodic-report to generate the weekly LifeKernel report described by the runtime context JSON appended below.

Read the skill and `references/okf-profile.md` completely. Read every daily fact concept listed in `inputs`; do not read daily analyses and do not access Feishu or raw evidence. Merge the same topic across days into one chronological thread. Write exactly `facts_output` and `analysis_output`, with bundle-root source paths from the runtime context.

The weekly facts cover Monday through Friday. The analysis must cite only the weekly facts concept. Run `finalize_period.py` with both outputs and then `validate_bundle.py`. Do not finish until validation passes.
