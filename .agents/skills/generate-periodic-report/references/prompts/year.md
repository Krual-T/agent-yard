Use $generate-periodic-report to generate the yearly LifeKernel report described by the runtime context JSON appended below.

Read the skill and `references/okf-profile.md` completely. Read every monthly fact concept listed in `inputs`; do not read lower-period analyses and do not access Feishu or raw evidence. Consolidate themes across months while preserving major state transitions, outcomes, unresolved risks, and source lineage. Write exactly `facts_output` and `analysis_output`.

The analysis must cite only the yearly facts concept. Run `finalize_period.py` with both outputs and then `validate_bundle.py`. Do not finish until validation passes.
