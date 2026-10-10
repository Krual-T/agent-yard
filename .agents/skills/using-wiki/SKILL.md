---
name: using-wiki
description: "使用 OKF Wiki 保存和检索长期、短期记忆，维护 AGENTS.md 的近期索引。用于记住、回忆、纠正或忘记信息，以及整理 Wiki 文件和目录。"
---

# Using Wiki

## 记忆机制

`wiki/` 是记忆数据库，保存长期和短期记忆；`AGENTS.md` 提供记忆索引，“最近”通常指向近期相关的短期记忆，也可以索引常用的长期记忆。入口只保存主题提示和路径。索引之外的记忆仍在 Wiki，可以检索；移除入口不删除原文。

保存的依据是以后是否需要回想。经历、感受、灵感和临时状态都可以记录，不要求有待办或成为长期结论。同一主题优先更新原页，只有需要独立回看时才新增页面，实际需要分组时才新增目录。目录按内容组织，长短期记忆不需要分别放置或相互迁移。

存储遵循标准 [OKF 0.2](references/okf-0.2.md)，编辑页面时按需查阅。目录、类型和正文结构按内容选择，普通记忆不必套用任务交接模板。项目权限和版本管理规则见根 `AGENTS.md` 与 `GIT_DATA_POLICY.md`。

## 查

有明确路径（包括 AGENTS 近期入口）就直接读原文；没有路径时，默认用已有的 **`okf-retrieval`** 找页面：

```bash
okf-retrieval query "需要回想的主题" --wiki-root wiki --include-draft --limit 3 --format text
```

根据上下文选择候选，读取问题所需的原文。以下命令可取得完整页面：

```bash
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l2 --format text
```

工具做本地词法检索，查询时自动同步派生索引；`--include-draft` 让未整理完的记忆也能被找到，追查废弃记录时另加 `--include-deprecated`。示例中的结果数量可按问题调整；候选用于定位，结论回到原文及其状态、日期和来源。必要时调整关键词、沿 `wiki/index.md` 浏览或用 `rg` 补查。

## 增删改与整理

| 操作 | 文件与目录如何处理 |
| --- | --- |
| 增 | 先查已有主题；能补入原页就补，否则新建普通 OKF 页面。放到合适目录，没有合适位置可放 Wiki 根目录，或按实际分组需要建目录。记录内容及理解它所需的背景、来源和时间信息。 |
| 改 | 更新原页。原本记错的内容直接纠正，后来改变的状态按日期区分；同一事实只保留一份权威记录，其他页面用链接引用。 |
| 拆分、合并、移动 | 按是否便于独立回看和维护决定。检查目标及引用，保留必要来源；目录移动需覆盖其中页面的引用。长短期变化或话题暂停本身不要求移动文件。 |
| 删 | 按目标范围删除内容或整页；删除目录时保留其中仍需使用的内容。未访问、退出近期索引和“先放着”都不表示忘记。当前文件删除后，Git 历史仍可能保留旧内容。 |

移动、合并或删除时，用 `rg` 按旧路径和文件名查引用，修正入链及页面自身的相对链接、来源路径；清理无用目录及其生成导航。涉及 AGENTS 入口时用下面的 `--drop` 移除旧入口，仍需近期索引则用 `--touch` 加入新路径。

## 索引维护

以下命令在项目根运行。`--touch` 将页面加入或移到近期索引前部；`--drop` 仅移除入口，也可清理已失效的入口，可重复传入。路径相对 `wiki/`：

```bash
uv run .agents/skills/using-wiki/scripts/memory_index.py maintain --touch projects/lifekernel.md
uv run .agents/skills/using-wiki/scripts/memory_index.py maintain --drop projects/lifekernel.md
```

按近期相关性选择入口；实际使用且仍有近期复用价值时更新顺序，不再相关时移除。容量与固定规则沿用 AGENTS.md，`--touch` 超出容量时只淘汰最冷的非固定入口，不删除 Wiki 正文。索引会过时，不代表记忆失效；当前不设固定天数的自动过期。脚本不替助手判断哪些记忆重要，也不编辑、移动或删除记忆正文。当前工具需要入口对应页面有单行 `title` 和 `description`，用于生成导航。

完成一批内容修改后，同步导航、日志与检索索引：

```bash
uv run .agents/skills/using-wiki/scripts/memory_index.py maintain --note "本次实质变更"
uv run .agents/skills/using-wiki/scripts/memory_index.py check
okf-retrieval sync --wiki-root wiki
```

`check` 检查导航和近期入口，`sync` 校验 OKF 并更新检索索引。生成的 `index.md`、AGENTS 的 `memory-recent` 区域和 `wiki/.okf/` 派生索引由工具维护；失败时按错误修正，不能将尚未同步的索引当作最新结果。
