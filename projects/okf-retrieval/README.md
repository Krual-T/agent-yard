# wiki-retrieval

`wiki-retrieval` is a profile-independent, deterministic CLI for validating,
indexing, querying, and reading OKF Markdown Wikis. Markdown and YAML
frontmatter remain authoritative. The SQLite index under `.okf/` is derived and
can be deleted after stopping services that use the bundle.

For bundles declaring 0.2 or omitting the version, validation follows the canonical OKF v0.2 conformance contract: every concept
must have a non-empty string `type`, and OKF-defined timestamp fields must use
ISO 8601 datetimes with an explicit UTC offset (for example,
`2026-08-26T12:00:00+08:00` or `2026-08-26T04:00:00Z`). Unknown types and
extension fields remain valid, and the Markdown body may use standard footnotes.
When present, `generated`, `verified`, and `sources` must follow their OKF
container and required-entry contracts; `Attested Computation` concepts must
declare `runtime`. Reserved `index.md` and `log.md` files receive their basic
structural checks, without treating broken links as validation errors.
The canonical specification is maintained in the
[GoogleCloudPlatform/open-knowledge-format repository](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md).

```bash
uv tool install --editable /path/to/okf-retrieval
wiki-retrieval query "reading plan" --wiki-root /path/to/wiki
wiki-retrieval get notes/reading-plan.md --level l2 \
  --wiki-root /path/to/wiki
```

The commands above are for a standalone installation; replace the example paths
with your own. For a LifeKit instance, follow the repository
[initialization instructions](../../README.md#初始化) to install into that
instance's virtual environment instead of replacing a user-level command.

The command and distribution are named `wiki-retrieval`; the source directory,
Python module `okf_retrieval`, and existing configuration name are unchanged.

An optional `.okf-retrieval.yaml` can set the default query scope and add
frontmatter dot paths to the search corpus or L1 overview:

```yaml
searchable_frontmatter:
  - x-example.card.current
l1_frontmatter:
  - x-example.card.current
default_path_prefixes:
  - projects
  - topics
```

Without `default_path_prefixes`, queries search all indexed concepts.
`--include-journal` adds `journal/` to a configured scope; `--path-prefix journal/weeks`
replaces it with an explicit directory or exact file. All concepts remain indexed
and readable with `get`. Reserved logs and indexes are never search results.

## Mneme on OKF 0.3

Use a new private sample directory. Its root `index.md` must start with the
following frontmatter. Put current concept pages under `semantic/` or
`episodic/` and withdrawn material under `archive/`. Each Mneme page needs
a type, title and description. The reader follows the
[OKF 0.3 path and lifecycle rules](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md).
Unversioned and 0.2 roots retain the original CLI contract.

```yaml
---
okf_version: "0.3"
---
```

From this project directory, use the canonical absolute path of a directory the
client can read **in full**. The server speaks MCP over stdio. Run it through
an MCP host, using this project directory as the working directory.

```bash
uv sync --frozen --extra mcp
uv run --frozen --extra mcp mneme-mcp --root "${BUNDLE:?set the sample path}"
```

An isolated Codex profile can also launch the installed executable directly.
Replace the two sample paths with real absolute paths.

```toml
[mcp_servers.mneme]
command = "/path/to/okf-retrieval/.venv/bin/mneme-mcp"
args = ["--root", "/path/to/memory"]
```

- `mneme_search(query, limit=3, scope="current", include_draft=false)` returns summaries
  of fresh stable concepts in both spaces. Use a single space as scope or
  choose `archive` for historical results. Include drafts for duplicate checks.
- `mneme_read_page(path, level="l2")` returns the original concept and its SHA-256
  revision. Call with the encoded path returned by `mneme_search`, including the
  leading slash. Read old paths explicitly to inspect replacement notices.
- `mneme_backlinks(path)` reports incoming references from concept bodies and OKF path
  fields. Body line numbers start after the frontmatter and identify the block.
  Index pages, logs, external links and literal examples aren't graph edges.
- Append `--writable` to enable `mneme_save_pages(edits)` only in a trusted local sample.
  Each edit contains a bundle-absolute `path`, full Markdown `content`, and
  `expected` equal to the last read revision or null for creation. After a
  conflict, read the affected pages again. Retrying identical content is safe.
  Supply all revised incoming links and a deprecated stub when moving a page.
  Pause other writers before planning structural changes. Verify links and
  headings before releasing the bundle.

All cooperating readers and writers use a local file lock. A sync failure
during a batch triggers rollback. After an interrupted batch, restart the
writable service for recovery. A third version stops recovery for manual
review. Keep the private `.mneme-pending.json` and all `.mneme-*` files out of
Git, along with `.okf/`. Stop services before removing index files. The
recovery manifest contains original page text and must survive cache cleanup.

Run the tests including real MCP clients, or inspect a sample with the CLI.

```bash
uv run --frozen --extra mcp --with pytest python -m pytest -q
uv run --frozen --extra mcp wiki-retrieval validate --wiki-root "${BUNDLE:?set the sample path}"
uv run --frozen --extra mcp wiki-retrieval backlinks /semantic/project.md --wiki-root "${BUNDLE:?set the sample path}"
```

### Mneme 隔离试用

从 LifeKernel 根目录运行。先安装含 MCP 依赖的环境。影子脚本只读取当前提交的 Wiki 和试用包，未提交的修改留在原处。每次预演使用新目录。

```bash
uv sync --project projects/okf-retrieval --frozen --extra mcp
PY="$PWD/projects/okf-retrieval/.venv/bin/python"
mkdir -p tmp
export OUT="$(mktemp -d "$PWD/tmp/mneme.XXXXXXXX")"
"$PY" scripts/mneme_shadow.py "$OUT/shadow"
"$PY" scripts/mneme_compare.py "$OUT/shadow" > "$OUT/results.json"
"$PY" scripts/probe_mneme_host.py
```

A 保存原页。B 合并试用包和改过路径的原页。蓝藻分类试用页已占用入口，原综述放在 classification/overview.md。manifest.json 的 issues 记录尚待核对的引用，页面结构合格后仍要逐项复查。C 留给中文审校副本。对照脚本按包列出前三条来源和热查询耗时，含糊的客户问法留给行为验收判断。脚本不切换入口。

宿主实验需要 Python 3.14 和本机 Codex。脚本在 OUT 内创建独立 HOME 与 CODEX_HOME，使用本机模拟模型，向两个线程发送合成消息。检查 probe-*/call-result.json 中的启动标记、改期标记和 MCP 返回值。真实全局配置保持原样。

试用时只在获准读取整个包的独立配置中，将 SessionStart 和 UserPromptSubmit 的命令设为 `mneme-context --root <包的绝对路径> --workspace <工作目录绝对路径>`。只有工作目录完全相同才注入。新线程加载 self、you、collaboration 和 recent。每次输入重新读取 semantic/recent.md，另取前三个现用候选中词法得分至少 0.75 的来源。此阈值用于试验。人审有效的页面附标题和摘要，其他页面只提供路径和版本。只对可信包启用，核验标记由包维护者负责。删除或撤回后已进入历史的内容仍可见，敏感场合换独立配置和新线程。

#### 复验中文稿与历史

在同一预演目录将 B 复制为 C，跳过派生的 .okf。每次通读后在 reviews.json 中以原 Wiki 相对路径为键，记录 source_hash、before、after 三个文件的 SHA-256，以及 decision 和 note。decision 选“保留”“已改”或“待核实”，note 说明原意、关键改动和需要保留的限定。diff 按顺序保存每一对原文和改文，例如 `[["这一项的结果", "测试结果"]]`。每处原文在当步只能匹配一次。保留和待核实的页面填空数组，正文和元数据保持原样。验证时逐项重放，单独检查生成记录。用下面的命令检查已登记的审校稿和原始版本。脚本使用临时 Git 索引复原原文，当前工作树和暂存区不变。

```bash
"$PY" scripts/mneme_verify.py "$OUT/shadow" --repo "$PWD" > "$OUT/review-check.json"
```

有待审页面、引用疑点或来源变化时退出码为 1。原链接缺少历史依据时先保留，不用现有目录猜测。正式切换还需核对试用页、现用入口、调度和增量写入。

#### 向量召回对照

只在隔离环境安装 numpy、tokenizers 和 onnxruntime。使用本地模型目录中的 tokenizer.json 和 model.onnx。2026 年 12 月 15 日试用 Xenova/bge-small-zh-v1.5 的 75c43b069aac4d136ba6bc1122f995fedcfd2781 版，model.onnx 取自 onnx/model_quantized.onnx。脚本在本机编码 256 个 token 以内的页面摘要，CPU 使用 3 个线程。输出的 ranks 按关键词、向量、两组排名倒数求和、弱匹配时补充候选的顺序列出名次。没有明确答案的两题另看返回的页面。测试结果只用于比较检索方式。

```bash
PYTHONPATH="$PWD/projects/okf-retrieval/src" "$VECTOR_PY" scripts/probe_mneme_vectors.py "$OUT/shadow/B" "$MODEL_DIR" > "$OUT/vectors.json"
```

### 在副本中演练切换和回退

在仓库根目录使用检索项目的 Python 环境。选择一篇已审、没有引用疑点且原文未变化的页面。下例的 `SHADOW` 指向含 A、B、C 和两份清单的目录。

```bash
python scripts/mneme_rehearse.py "${SHADOW:?}" --repo . \
  --source ideas/ai-backend-design-explanation.md --query 'AI 如何讲清后端开发方案'
```

脚本在临时目录复制 A 和 C，以本地文件模拟唯一写入入口。它先查询原文，切换后复查新页，再通过保存接口写入一行测试内容。回退检查应拦住尚未处理的改动。脚本按版本撤销自己追加的测试行，确认候选包与切换时一致，再恢复旧入口，复查检索排名与所有旧文件的摘要值。演练不改变实际宿主、定时任务或 Wiki。实际回退前应暂停两端写入，核对切换后的增量，逐条合并到旧库，遇到冲突先保留两版。

### 核对分批迁移范围

```bash
"$PY" scripts/mneme_scope.py "$OUT/shadow" --repo "$PWD" > "$OUT/scope.json"
```

默认从单页检查通过的候选开始。可重复传入 `--source projects/xxx.md` 选择原 Wiki 相对路径。脚本复验审校稿，列出排除项和跨批次链接。它从候选中依次去掉直接或间接依赖批外文件的页面，保留相互引用且没有批外依赖的页面。结果写在 `closed`，引用这些页面的批外原文件列在 `incoming_to_closed`。这个范围只考虑迁移清单中 Markdown、图片与 OKF 元数据的包内链接。现有试用文件假定继续保留。正式切换前另查历史引用、外部使用方、当前版本及写入入口。脚本不发布页面。

### 演练一批旧页指引与回退

在仓库根目录运行。重复传入 `--source` 可以组合多页，脚本会重新检查整批依赖。

```bash
"$PY" scripts/mneme_batch_rehearse.py "$OUT/shadow" --repo "$PWD" \
  --source projects/datgs/test-shutdown-fix.md
```

脚本在临时目录使用旧 Wiki 快照和当前试用包的副本。它在旧页放入相对链接，复查入链、标题首位命中和跳转目标，再给每个新页追加一行测试文字并带回原稿。最后重新检索旧页，逐字确认原文与追加行，核对其他文件摘要。回退只演练纯文本追加。正文改动、旧页指引变化或跨包链接需要单独核对。正式环境里仍需暂停写入，保留两版并审查差异。
