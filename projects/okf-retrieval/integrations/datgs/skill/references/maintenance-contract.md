# DATGS Wiki maintenance contract

## Cursor

`maintenance/merge-cursor.yaml` uses:

```yaml
schema_version: 2
target_ref: origin/develop
last_reviewed_commit: <full SHA>
reviewed_at: <ISO 8601 timestamp or null>
```

Schema v1 `last_reviewed_merge` is accepted only as an input migration path.
The next candidate must write schema v2. `last_reviewed_commit` must remain an
ancestor of `target_ref`; every first-parent commit after it must be reviewed.

## Evidence for each commit

- Actual integrated change: `git diff <commit>^1 <commit>`.
- Merge topic-branch context: commits reachable from the second parent but not the first.
- Current truth: files and tests at the current target ref.
- Existing explanatory source: related `docs/` content in the selected diff.

Do not infer runtime behavior from the commit message alone. Review renames and
deletions explicitly so stale `sources` and `x-datgs.code_refs` are updated or
removed before advancing the cursor.

## Candidate page frontmatter

Every DATGS knowledge page contains:

```yaml
type: <project-defined value>
title: <title>
description: <routing description>
abstract: <stable summary>
tags: []
aliases: []
status: stable
generated:
  by: maintain-datgs-wiki
  at: <ISO 8601 timestamp>
verified:
  by: <developer or evidence rule>
  at: <ISO 8601 timestamp>
sources: []
x-datgs:
  code_refs:
    - path: server/...
      symbol: module.QualifiedName
```

Use project-defined `type` values freely. Record tests and merge SHA in
`sources` when they materially support the page.

## Confirmation boundary

The candidate patch must include the cursor update and all page/index/log
changes. No confirmation means zero writes to the real Wiki. A cursor-only
change follows the same confirmation and commit process.
