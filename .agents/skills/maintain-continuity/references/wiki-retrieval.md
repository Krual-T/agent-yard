# LifeKernel Wiki 检索运行层

Wiki 检索运行层是 OKF Markdown 之上的只读派生索引。`wiki/` 与 Git 始终是唯一权威事实源；SQLite 只负责路由、召回、排序和解释，可以随时删除重建。

## 覆盖范围

索引包括 `wiki/` 中除 `index.md`、`log.md` 外的 Markdown 概念，包括 active handoff。不索引 `feishu/logs/`、证据层、密钥、附件或 Wiki 外的项目文件。

运行态位于 `.lifekernel/wiki-retrieval/`，不进入 Git。索引不保存查询日志，不调用模型，也不使用 embedding。

## 使用方式

查询：

```bash
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py query \
  "<需要回想的问题>" --limit 5 --trace summary
```

按层读取：

```bash
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py get \
  wiki/projects/lifekernel.md --level l0
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py get \
  wiki/projects/lifekernel.md --level l1
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py get \
  wiki/projects/lifekernel.md --level l2
```

维护与诊断：

```bash
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py sync
uv run .agents/skills/maintain-continuity/scripts/wiki_retrieval.py status
```

`query` 和 `get` 会在源文件变化时自动增量同步。`status` 只检查，不重建。

## 检索原则

1. 当问题涉及个人背景、项目、决定、经验、基础设施或近期主题，而准确文件尚未确定时，先运行 `query`。
2. 如果 `AGENTS.md` 的“最近”已经给出唯一对应 handoff，直接读取该完整 handoff，不重复查询。
3. L0 是 metadata 定位摘要；L1 是确定性结构概览；L2 是原始 Markdown。L0/L1 只用于选择文件，重要事实必须回到 L2 和其中的来源。
4. 当前用户说明优先。Wiki 不能替代在线状态、服务健康、价格或其他实时外部事实。
5. 查询失败时明确回退到 `wiki/index.md`、`rg` 和直接读取，不得将旧索引当成成功结果。

## 治理语义

- `deprecated` 默认排除；只有显式增加 `--include-deprecated` 才返回。
- `draft` 默认排除；只有显式增加 `--include-draft` 才返回，并携带警告。
- 超过 `stale_after` 的结果降权并携带警告。
- 正式概念中的 `verified` 只作为可信度决胜条件，不能替代主题相关性。
- 查询当前状态时 active handoff 获得时效加权；查询稳定身份、项目定位和长期知识时正式概念优先。
- 没有分支路由、标题或元数据支撑，且只命中单个正文词的候选视为证据不足，不返回结果；CLI 会明确提示没有足够相关的 Wiki 文档。
- 少量稳定的领域同义词可以做确定性查询展开，例如“提示词”同时查询 `prompt` 和 `prompts`；这不是语义模型，也不自动学习或持久化用户查询。

## 输出契约

默认输出 JSON，`schema_version` 当前为 `1`。每项结果包含：

- `path`、`title`、`type`、`branch`；
- `recommended_level` 与 L1 `preview`；
- `governance`；
- `match_reasons`；
- `scores.route / lexical / governance / semantic / total`；
- 结果级与查询级 `warnings`；
- 查询级 `trace`。

`semantic` 在 v1 固定为 `null`。只有出现一次高影响漏召回，或同义表达漏召回在至少两个日期累计三次，才进入独立语义检索实验；不得因此自动安装模型、外发 Wiki 或接入 OpenViking。

## 故障与回滚

索引更新在临时数据库中完成，通过完整性检查后原子替换。源 Wiki 校验失败时保留上一个数据库，但将其标为不新鲜并拒绝查询；数据库损坏或 schema 变化时自动全量重建。

停止使用时只需恢复原检索说明。完整移除时再删除检索脚本和 `.lifekernel/wiki-retrieval/`；不会迁移或改写 Wiki。
