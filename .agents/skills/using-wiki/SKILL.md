---
name: using-wiki
description: "使用 OKF Wiki 保存和检索长期、短期记忆，维护 AGENTS.md 的近期索引。用于记住、回忆、纠正或忘记信息，以及整理 Wiki 文件和目录。"
---

# Using Wiki

## 记忆机制

`wiki/` 是记忆数据库，保存长期和短期记忆；`AGENTS.md` 的“最近”是短期记忆索引，只保存页面提示和路径。索引之外的记忆仍在 Wiki，可以检索；移除入口不删除原文。

保存的依据是以后是否需要回想。经历、感受、灵感和临时状态都可以记录，不要求有待办或成为长期结论。同一主题优先更新原页，只有需要独立回看时才新增页面，实际需要分组时才新增目录。

存储遵循标准 [OKF 0.2](references/okf-0.2.md)，编辑页面时按需查阅。目录、类型和正文结构按内容选择，普通记忆不必套用任务交接模板。写入权限、来源与隐私边界遵守根 `AGENTS.md` 和 `GIT_DATA_POLICY.md`。

## 查

有明确路径（包括 AGENTS 近期入口）就直接读原文；没有路径时，默认用已有的 **`okf-retrieval`** 找页面：

```bash
okf-retrieval query "需要回想的主题" --wiki-root wiki --include-draft --limit 3 --format text
```

根据上下文选择候选，再读完整页面，例如：

```bash
okf-retrieval get projects/lifekernel.md --wiki-root wiki --level l2 --format text
```

工具做本地词法检索，查询时自动同步派生索引；`--include-draft` 让未整理完的记忆也能被找到，追查废弃记录时另加 `--include-deprecated`。候选不能代替原文，草稿不能当作已验证结论。只有检索失败或没有合适结果时，才调整关键词、沿 `wiki/index.md` 浏览或用 `rg` 补查；不默认把第一条结果当成答案。

## 增删改与整理

| 操作 | 文件与目录如何处理 |
| --- | --- |
| 增 | 先查已有主题；能补入原页就补，否则新建普通 OKF 页面。放到合适目录，没有合适位置可放 Wiki 根目录，或按实际分组需要建目录。记录内容、必要背景、来源和日期。 |
| 改 | 更新原页。原本记错的内容直接纠正，后来改变的状态按日期区分；同一事实只保留一份权威记录，其他页面用链接引用。 |
| 拆分、合并、移动 | 按是否便于独立回看和维护决定。先检查目标及引用，保留必要来源；移动目录逐页处理。长短期变化或话题暂停本身不要求移动文件。 |
| 删 | 按明确范围删除内容或整页；删除目录前确认其中仍需保留的内容。未访问、退出近期索引和“先放着”都不是删除依据。当前文件删除后 Git 历史仍可能保留，彻底清除历史另行确认。 |

移动、合并或删除时，用 `rg` 按旧路径和文件名查引用，修正入链及页面自身的相对链接、来源路径；清理无用目录及其生成导航。涉及 AGENTS 入口时用下面的 `--drop` 移除旧入口，仍需近期索引则用 `--touch` 加入新路径。

## 索引维护

以下命令在项目根运行。`--touch` 将页面加入或移到近期索引前部；`--drop` 仅移除入口，也可清理已失效的入口，可重复传入。路径相对 `wiki/`：

```bash
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --touch projects/lifekernel.md
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --drop projects/lifekernel.md
```

两条命令按需要选择，不顺次执行。近期索引容量与固定规则沿用 AGENTS.md；维护脚本只维护入口和导航，不替助手编辑、移动或删除记忆正文。

完成一批内容修改后，同步导航、日志与检索索引：

```bash
uv run .agents/skills/using-wiki/scripts/continuity.py maintain --note "本次实质变更"
uv run .agents/skills/using-wiki/scripts/continuity.py check
okf-retrieval sync --wiki-root wiki
```

`check` 检查导航和近期入口，`sync` 校验 OKF 并更新检索索引。生成的 `index.md`、AGENTS 的 `memory-recent` 区域和 `wiki/.okf/` 派生索引由工具维护。校验失败保留现场，不提交；无实质变化不为留痕而写。
