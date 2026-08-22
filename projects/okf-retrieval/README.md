# okf-retrieval

`okf-retrieval` is a profile-independent, deterministic CLI for validating,
indexing, querying, and reading OKF Markdown Wikis. Markdown and YAML
frontmatter remain authoritative; the SQLite index under `.okf/` is derived and
can be deleted at any time.

```bash
uv tool install --editable /path/to/okf-retrieval
okf-retrieval query "AssistantDefinition Bundle" --wiki-root /path/to/wiki
okf-retrieval get concepts/assistant-definition-and-bundle.md --level l2 \
  --wiki-root /path/to/wiki
```

An optional `.okf-retrieval.yaml` can add frontmatter dot paths to the search
corpus or L1 overview:

```yaml
searchable_frontmatter:
  - x-example.card.current
l1_frontmatter:
  - x-example.card.current
```
