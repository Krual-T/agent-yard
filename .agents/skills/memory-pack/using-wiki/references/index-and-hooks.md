# 索引配置、命令与 Hook 运行说明

本页保存 `wiki-index` 与 `wiki_sync_hook.py` 的实现与运维细节。日常记忆流转请优先阅读上层 [SKILL.md](../SKILL.md)。

## 近期索引配置

- 默认容量为 `5`，最多固定 `2` 个入口。
- 如需调整，将 Skill 目录下的 [config.example.toml](../config.example.toml) 复制为同目录 `config.toml`，设置 `[recent]` 的 `capacity`（正整数）和 `max_fixed`（`0` 到 `capacity` 之间的整数）。
- 私人实例可将该 `config.toml` 纳入私有 Git；公共上游只维护样板。
- 调低上限前先用 `wiki-index remove` 或取消固定标记使现有条目符合新上限，否则同步校验会拒绝执行。
- 写入近期索引的页面需包含单行 `title` 与 `description`，用于生成导航文本。

## `wiki-index` 命令与产物

```bash
wiki-index ensure --project-root <目标工作树绝对路径> --timeout 20
```

- 在目标工作树根目录执行时可省略 `--project-root`。
- 不带 `--if-changed` 的 `ensure` 始终执行导航生成、OKF 校验与检索索引同步；退出码为 `0` 且输出 `ok=true`、`fresh=true` 表示成功。
- 可重建产物为 `wiki/index.md`、`AGENTS.md` 中的 `memory-recent` 区域、`wiki/.okf/navigation-state.json` 及 SQLite 检索库。
- 成功状态只在全部阶段完成后更新到 `navigation-state.json`；若检索同步已发布但后续失败，需按报错修正后重新执行 `ensure`。
- 默认超时预算为 `20` 秒（锁等待与子进程共用），可用 `--timeout` 调整；并发输入变化时最多自动补做一次。
- 未全局安装命令时，可用 `uv run --script .agents/skills/memory-pack/using-wiki/scripts/wiki_index.py <操作>`；初始化后将实例 `.venv/bin` 加入 `PATH`。`wiki-retrieval` 安装方式见 [okf-retrieval README](../../../../../projects/okf-retrieval/README.md)。

## Hook 适配与恢复

- 适配器为 `scripts/wiki_sync_hook.py`，监听 Codex `PostToolUse` 中的 `apply_patch` 和 `Bash` 工具完成事件。
- Hook 内部调用 `ensure --if-changed`：若上次同步后 Wiki、`AGENTS.md`、配置、实现及检索库均未变化，静默跳过；并发调用在锁内复用最近一次成功结果。
- 运行依赖 `PATH` 中的 `python3`、`git`、`uv`、`wiki-retrieval`，并以离线 `uv run --script` 执行（首次启用前需在离线缓存准备好 `PyYAML`）；总超时 `30` 秒。
- Hook 只向模型上下文返回状态与错误报告，不会中止工具执行；使用 Codex `/hooks` 信任确切配置后生效（启用方法见 [项目 README](../../../../../README.md#初始化)）。
- 关闭自动同步时从项目配置移除对应 Hook 项，并改回在提交前显式执行 `wiki-index ensure`（不要关闭整个宿主的 Hook 信任机制）。
