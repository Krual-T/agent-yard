# 检索与索引维护

以下命令在 LifeKernel 项目根目录执行。Wiki Markdown 是记忆原文；`wiki/.okf/` 中的 SQLite 是可重建的检索索引，不直接编辑。`index.md` 是目录导航；AGENTS 的“最近”是短期记忆索引，二者用途不同。

## 查找与读取

没有明确路径时，回忆查询包含草稿，避免遗漏尚未整理完的想法和短期记录：

```bash
okf-retrieval query "工业 Agent" --wiki-root wiki --include-draft --limit 3 --format text
```

工具自身默认排除 `draft` 和 `deprecated`；`--include-draft` 是本 skill 的回忆用法，没有更改通用工具默认值。追查已经废弃的历史说法时另加 `--include-deprecated`。读到草稿或过期内容时保留相应不确定性，不把召回当成事实验证。

候选只用于选页，随后读原文：

```bash
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l2 --format text
```

这里 `l0` 是元信息，`l1` 是摘要和标题提要，`l2` 是完整 Markdown；这是本地工具的读取方式。只有候选不明确或排查排序时才用 `--format json`，需要时加 `--trace full`。

检索是本地词法匹配，没有 embedding；口语改写可能漏召回。无合适候选时调整主题词，或用 `rg` 和目录导航回查。`query` 会自动同步索引，失败时回退直接读取，不使用失效索引冒充成功。

## 更新导航和近期入口

页面内容变更后执行：

```bash
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --note "本次实质变更"
uv run .agents/skills/using-wiki/scripts/continuity.py check
okf-retrieval sync --wiki-root wiki
```

`maintain` 生成目录导航、更新日志，并根据页面标题和描述同步 AGENTS 入口；`check` 检查这些生成内容；`sync` 校验 OKF 并更新检索索引，返回 freshness。校验失败保留现场，不提交未通过的变更。

将近期可能再用的页面加入或移到索引前部：

```bash
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --touch projects/lifekernel.md
```

仅移除某个近期入口，保留 Wiki 页面：

```bash
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --drop projects/lifekernel.md
```

`--touch` 和 `--drop` 都使用相对 `wiki/` 的页面路径。容量仍为 5，最多固定 2 页；超量仅淘汰未固定入口。手动 `--drop` 可以移除指定入口，包括固定入口，不删除任何记忆文件。

## 移动、合并和删除后的处理

1. 用 `rg -n -F '旧路径' AGENTS.md wiki` 查引用；相对链接可能写法不同，再按旧文件名搜索。移动整个目录时逐页检查，也检查移出页面自身的相对链接和来源路径。
2. 移动或删除已索引页面前先 `maintain --drop 旧路径`；如果页面已经移动或删除，也可用 `--drop` 清理该失效入口。目录操作对其中的近期入口分别处理。
3. 用文件编辑和移动工具修改内容与路径，修正入链及页面内部相对链接。合并时保留唯一主页面；删除目录前确认剩余文件，旧的生成导航不当作记忆保留。
4. 仍需近期索引时用 `--touch 新路径` 加回。
5. 执行 `maintain`、`check`、`sync`。维护脚本不自动移动页面、改写正文链接或删除空目录，这些由助手完成。

近期入口变化不改变 Wiki 事实。缓存淘汰不触发文件移动、删除或降级。版本提交和删除权限遵守项目规则。
