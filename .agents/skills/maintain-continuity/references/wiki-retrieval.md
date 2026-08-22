# LifeKernel Wiki 检索运行层

LifeKernel 使用独立 uv tool `okf-retrieval` 检索 OKF Markdown。`wiki/` 与 Git 始终是唯一权威事实源；`wiki/.okf/` 中的 SQLite 只负责确定性路由、召回、排序和解释，可以随时删除重建。

工具源码位于 `projects/okf-retrieval/`，通过以下方式安装：

```bash
uv tool install --editable /home/Shaokun.Tang/Projects/LifeKernel/projects/okf-retrieval
```

## 覆盖与配置

索引包括 `wiki/` 中除 `index.md`、`log.md` 外的 Markdown，排除隐藏目录和符号链接；不索引 `feishu/logs/`、证据层、附件或 Wiki 外文件。索引不保存查询日志，不调用模型，也不使用 embedding。

LifeKernel 专属的 handoff `card.current/decision/next` 通过 `wiki/.okf-retrieval.yaml` 配置为额外 searchable/L1 字段。工具本身不理解 continuity、个人知识目录或任何 taxonomy。

## 使用方式

查询：

```bash
okf-retrieval query "<需要回想的问题>" --wiki-root wiki \
  --limit 5 --trace summary
```

按层读取：

```bash
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l0
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l1
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l2
```

维护与诊断：

```bash
okf-retrieval validate --wiki-root wiki
okf-retrieval sync --wiki-root wiki
okf-retrieval status --wiki-root wiki
```

`query` 会在源文件变化时自动增量同步；`get` 直接从权威 Markdown 派生当前层；`status` 只检查，不重建。

## 检索原则

1. 问题涉及个人背景、项目、决定、经验、基础设施或近期主题，而准确文件尚未确定时，先运行 `query`。
2. 如果 `AGENTS.md` 的“最近”已经给出唯一对应 handoff，直接读取完整 handoff，不重复查询。
3. L0 是核心 metadata 和治理状态；L1 是配置摘要字段、标题树及 H1/H2 首段；L2 是未经改写的原始 Markdown。L0/L1 只用于选文件，重要事实必须回到 L2 和其中的来源。
4. 已知准确文件或符号时直接使用 `rg` 或读取源码，不为形式重复查询。
5. 当前用户说明优先。Wiki 不能替代在线状态、服务健康、价格或其他实时外部事实。
6. 查询失败时回退到 `wiki/index.md`、`rg` 和直接读取，不得把旧索引当成成功结果。

## 治理与排序

- `deprecated`、`draft` 默认排除，只有显式参数才返回并警告。
- 超过 `stale_after` 的结果降权并警告；其他项目自定义状态保持原值，不由工具解释。
- 标题或 alias 精确匹配优先；中文使用二元/三元字符词组，英文使用小写词元。
- 不使用目录语义加权、项目级同义词硬编码、模型摘要或 embedding。
- 只有单个偶然正文词命中的候选不返回；多个正文词形成足够证据时允许召回。

## 输出契约与故障

JSON 的 `schema_version` 为数字 `1`，查询级和结果级均保留 `semantic: null` 扩展位。结果包含路径、标题、type、description、abstract、alias、L0、L1、治理状态、匹配字段、词法分数、警告和 trace。

索引更新使用排他锁，在临时数据库中完成；通过 SQLite 完整性检查后原子替换。源 Wiki 校验失败时保留上一个数据库并将状态标为不新鲜；数据库损坏或 schema/config 变化时自动重建。

停止使用时只需切回其他检索入口。完整移除时卸载 uv tool、删除 `wiki/.okf/` 并撤销调用说明；不会迁移或改写 Wiki 原文。
