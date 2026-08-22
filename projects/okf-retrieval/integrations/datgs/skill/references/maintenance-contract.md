# DATGS Wiki maintenance contract

## Cursor

`maintenance/merge-cursor.yaml` uses:

```yaml
schema_version: 1
target_ref: origin/develop
last_reviewed_merge: <full SHA>
reviewed_at: <ISO 8601 timestamp or null>
```

`last_reviewed_merge` may initially be a non-merge commit at the initialized
`origin/develop` HEAD. It must remain an ancestor of `target_ref`.

## Evidence for each merge

- Actual integrated change: `git diff <merge>^1 <merge>`.
- Topic-branch context: commits reachable from the second parent but not the first.
- Current truth: files and tests at the current target ref.
- Existing explanatory source: related `docs/` content in the selected diff.

Do not infer runtime behavior from the merge message alone.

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
