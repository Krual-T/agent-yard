# LifeKernel Wiki 检索运行层

LifeKernel 使用独立 uv tool `okf-retrieval` 检索 OKF Markdown。`wiki/` 与 Git 保存的 Wiki 文件是唯一持久事实源；`AGENTS.md` 的“最近”只是容量 5 的热缓存，`wiki/.okf/` 中的 SQLite 只是可以随时重建的派生索引。

工具源码位于 `projects/okf-retrieval/`，通过以下方式安装：

```bash
uv tool install --editable /home/Shaokun.Tang/Projects/LifeKernel/projects/okf-retrieval
```

## OKF 格式边界

索引包括 `wiki/` 中除 `index.md`、`log.md` 外的 Markdown，排除隐藏目录和符号链接；不索引 `feishu/logs/`、证据层、附件或 Wiki 外文件。索引不保存查询日志，不调用模型，也不使用 embedding。

OKF v0.2 的 canonical 规范是 [GoogleCloudPlatform/open-knowledge-format 的官方英文 `SPEC.md`](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md)。[awesome-okf 中文页](https://github.com/yzfly/awesome-okf/blob/main/docs/okf-spec-zh.md) 仅作为翻译／译注阅读辅助；出现差异时以官方英文为准。

被索引页面必须有 YAML frontmatter mapping 和非空 `type`。`title`、`description`、`abstract`、`aliases`、`tags`、`keywords`、`status`、`verified`、`stale_after`、`generated`、`sources` 是按需使用的常见字段；工具只消费其中一部分。目录名、`type` 取值和 taxonomy 均保持开放，工具不理解 continuity、个人知识目录或 LifeKernel 写入政策。

`.okf-retrieval.yaml` 只应用于确有机器消费需求的额外 searchable/L1 frontmatter dot path。不要为了表现普通日期、缓存状态或文档结构而创建 extension；没有消费者的扩展应留在正文或删除。

## 使用方式

日常路由查询只返回足够选页的信息，避免把多个候选的 L0/L1 和 trace 全部装入上下文：

```bash
okf-retrieval query "<需要回想的问题>" --wiki-root wiki \
  --limit 3 --format text
```

候选不明确、需要查看完整 L0/L1 和匹配字段，或下游程序需要结构化结果时，再使用 JSON；排查完整排序过程时额外添加 `--trace full`：

```bash
okf-retrieval query "<需要诊断的问题>" --wiki-root wiki \
  --limit 5 --format json
```

按层读取：

```bash
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l0 --format text
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l1 --format text
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l2 --format text
```

维护与诊断：

```bash
okf-retrieval validate --wiki-root wiki
okf-retrieval sync --wiki-root wiki
okf-retrieval status --wiki-root wiki
```

`query` 会在源文件变化时自动增量同步；`get` 直接从权威 Markdown 派生当前层；`status` 只检查，不重建。
`sync` 会先执行完整 OKF 校验，再更新派生索引，并在返回值中包含 `status` 的 freshness 和文档计数。因此，Wiki 更新后的标准收尾只需 `maintain`、`check`、`sync`；单独的 `validate` 和 `status` 留给只读诊断。

## 热缓存与检索流程

1. `AGENTS.md` 的“最近”保存最多 5 张主题卡，每张卡只提供主题提示和 Wiki 路径。
2. 请求命中缓存卡时直接读取路径对应的 L2；不得把卡片当成事实摘要使用。
3. 缓存未命中时运行文本格式的 `query` 选择候选，再读取 L2；只有路由异常或需要机器处理时才请求包含 L0/L1 和 trace 的 JSON。
4. 读取后判断该页面近期仍可能复用时，可以运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain \
  --touch <wiki-relative-path>
```

5. 缓存超过 5 张时只删除最久未使用的卡片；不得移动、删除或降级对应 Wiki 页面。

## 检索原则

1. 问题涉及个人背景、项目、决定、经验、基础设施或近期任务，而准确路径尚未确定时，先运行 `query --limit 3 --format text`。
2. 文本候选只用于选文件；候选不明确时再查看 JSON 中的 L0/L1。L0 是核心 metadata 和治理状态；L1 是配置摘要字段、标题树及 H1/H2 首段；L2 是未经改写的原始 Markdown。重要事实必须回到 L2 和其中的正文与来源。
3. 已知准确文件或符号时直接使用 `rg` 或读取源码，不为形式重复查询。
4. 当前用户说明优先。Wiki 不能替代在线状态、服务健康、价格或其他实时外部事实。
5. 查询失败时回退到 `wiki/index.md`、`rg` 和直接读取，不得把旧索引当成成功结果。

## 治理与排序

- `deprecated`、`draft` 默认排除，只有显式参数才返回并警告；缺少 `status` 时工具按 `stable` 处理。
- 超过 `stale_after` 的结果降权并警告；其他项目自定义状态保持原值，不由工具解释。
- `verified` 会影响治理提示和轻量排序，但不会替代来源核验；`sources` 不用于可信度排序。
- 标题或 alias 精确匹配优先；中文使用二元/三元字符词组，英文使用小写词元。
- 不使用目录语义加权、项目级同义词硬编码、模型摘要或 embedding。
- 只有单个偶然正文词命中的候选不返回；多个正文词形成足够证据时允许召回。

## 输出契约与故障

文本查询输出只包含候选序号、标题、路径、description、status、词法分数和警告，用于日常选页。JSON 的 `schema_version` 为数字 `1`，查询级和结果级均保留 `semantic: null` 扩展位；结构化结果包含路径、标题、type、description、abstract、alias、L0、L1、治理状态、匹配字段、词法分数、警告和 trace，用于诊断或机器消费。

索引更新使用排他锁，在临时数据库中完成；通过 SQLite 完整性检查后原子替换。源 Wiki 校验失败时保留上一个数据库并将状态标为不新鲜；数据库损坏或 schema/config 变化时自动重建。

停止使用时只需切回其他检索入口。完整移除时卸载 uv tool、删除 `wiki/.okf/` 并撤销调用说明；不会迁移或改写 Wiki 原文。
