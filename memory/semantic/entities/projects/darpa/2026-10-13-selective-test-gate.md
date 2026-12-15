---
type: Research Record
title: "DARPA 提交选测与测试环境复用"
description: "研究记录：DARPA 提交选测与测试环境复用；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-selective-test-gate.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:39:33+08:00"
---

# DARPA 提交选测与测试环境复用

2026-10-13，汤少坤要求提交时执行变更对应测试及受影响消费者测试，并授权一起处理此前发现的门禁耗时问题。

## 实施状态

- 开发机 `fayu-dev-tsk`，后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`。
- 独立分支 `codex/selective-test-gate` 完成实现；提交 `10f1f0c` 已 fast-forward 合入默认工作区。合入后工作区干净。
- 已通过现有 `manage_hooks.py install` 启用 `.githooks`，`git commit` 自动执行提交选测；Hooks 使用项目内 `.test-impact/tmp`。
- 已安装的 `write-darpa-tests` Skill 及 quality-gates、test-selection 说明同步更新。该安装目录未被 Git 跟踪；版本化规则保存在后端 `docs/experience/selective-test-gate.md`。
- 未推送、部署或重启服务。

## 提交规则

提交依据暂存清单，通过修改前后的绝对／相对 import、包导出、测试辅助模块、行为锚点和显式资源关系选择测试。删除和移动纳入分析，当前选择粒度为文件。普通说明文档仅执行差异检查；Prompt、Skill 和业务资源仍需测试。

行为目录 `dependencies` 支持 `path:<仓库相对模式>` 和 `behavior:<行为ID>`，后者继续传播到行为消费者。数据库、协议等普通说明标签不会自动关联同一服务的全部测试。`fnmatch` 的 `*` 可以跨目录。

修改 conftest 会选择目录使用方和显式外部消费者。缺少直接关联时，业务模块资源扩大到所属模块；全局配置和迁移扩大到全部测试。无法确定测试范围时失败，要求补充关联或测试。暂存验证遇到未暂存或未跟踪运行文件时拒绝执行，避免验证工作树版本与提交版本不同。

提交选中的业务测试在同一次 pytest 中运行。相关 slow 测试继续执行；万附件规模测试增加 slow 标记，显式诊断 `--group fast` 才排除 slow。push／ci 保留完整层级回归，external 仍按已有真实服务前提排除。

Agent 与 Knowledge 的公共 PostgreSQL fixture 统一注册于 `tests/integration/conftest.py`。容器与迁移模板按 session 复用，每个测试继续克隆和清理独立数据库。没有新增跨进程容器或结果缓存。

## 验证与耗时

正式提交门禁：治理测试 **28 passed**，业务测试 **545 passed、24 deselected**。覆盖真实 Git 暂存、删除、相对导入、辅助模块、资源路径、行为消费者、覆盖缺口及工作树一致性；CLI 验证使用真实 subprocess 与 pytest。

| 步骤 | 实际耗时 |
| --- | ---: |
| staged diff check | 0.03 秒 |
| 行为追溯校验 | 1.74 秒 |
| 治理测试步骤 | 5.39 秒 |
| 测试规则检查 | 1.15 秒 |
| 545 项相关业务测试步骤 | 657.31 秒 |

业务 pytest 自身报告 644.03 秒。此次修改公共 fixture，包含广泛集成测试，不能与此前约 181–183 秒的固定 unit／contract 门禁直接计算加速比例。

最慢阶段包括：chunk reindex 测试准备 41.93 秒、Agent persona API 首项准备 34.45 秒、万附件执行 31.84 秒及清理 15.51 秒、独立 worker 队列流程 21.72 秒。pytest 的 setup 数字包含整段准备，不能把它全部归因为单个容器启动。

另通过真实 pytest collection 检查 Agent 与 Knowledge 各一个测试文件，确认 `knowledge_postgres_containers` 和 `migrated_knowledge_database` 各解析为同一个 FixtureDef；26 项收集通过。这次检查确认了统一注册，未单独统计容器的启动次数和耗时。

实际选测案例：

- 共享语言 Prompt `harness/prompts/shared/zh/process_language.md`：仅选 `tests/integration/agent/test_prompt_resources.py`。
- `citation_hydration.py`：约 36 个相关消费者测试文件，不包含万附件测试。
- `knowledge/ingestion/package.py`：11 个测试文件，包含万附件规模测试。

Hooks 临时目录改动后完成 shell 语法检查和治理回归；合入后真实调用 pre-commit，无变更时仅检查暂存差异，退出 0；Hooks status 返回 `.githooks`。

证据保存在独立 worktree 的 `.test-impact/commit-gate.log`、`governance-tests.log`、`fixture-registration.log`、`hook-gate.log`。独立 worktree 为后端 `.test-impact/worktrees/selective-test-gate`。

## 维护边界

依赖分析保守选择文件，不能自动证明动态调用或隐式共享状态完整。新增运行资源和隐式行为消费者需要登记关系。共享底层、fixture 或全局配置变化仍可能合理地触发大范围测试；此次优化不保证所有提交都变快。

新克隆需单独安装 Hooks。既有独立 worktree 验证使用 `UV_NO_SYNC=1`，避免 `uv run` 改写共享虚拟环境的 editable 安装位置；默认工作区的 editable 安装已恢复。
