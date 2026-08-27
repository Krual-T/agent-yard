---
type: Continuity Handoff
title: DATGS 测试环境部署阻塞排查
description: 恢复停止脚本误报修复、数据库版本超前兼容策略和测试机待部署状态
tags: [continuity, work, datgs, deployment, shutdown, alembic]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T15:49:25+08:00
sources:
  - id: datgs-shutdown-fix-commit
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=3402294d02bafabfb97e4d58d12e943e1a68e69f
    author: project:datgs-backend
  - id: datgs-test-runtime-after-fix-push
    resource: command://ssh/datgs-backend-test/2026-08-27T15:49:00+08:00
    author: system:remote
  - id: datgs-database-ahead-deploy-fix
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=54c78e0542f9791547f48b32b5c11e4f5b81f16a
    author: project:datgs-backend
---

# DATGS 测试环境部署阻塞排查

## 当前状态

- 2026-08-27，DATGS 测试环境部署在执行 `shutdown_all.sh --force` 时，即使服务最终能够正常退出，也可能在 5 秒后报告“DATGS App 进程组仍未退出”，导致 `auto_deploy.sh` 返回失败并终止部署。
- 根因有两项：强杀后的确认窗口只有 5 秒，约 50 个 Gunicorn/Celery 进程同时退出时少数 prefork 子进程可能超过该窗口；`process_is_running` 在 `kill -0` 与 `ps` 之间存在进程消失竞态，空进程状态会被误判为仍存活。
- 修复已于 2026-08-27 推送到 `develop`，提交为 `3402294d02bafabfb97e4d58d12e943e1a68e69f`（`fix: 修复停止脚本误判进程组残留`）。开发机 `/home/tsk/projects/datgs-backend` 的 `HEAD` 与 `origin/develop` 均为该提交，工作区干净。
- 15:24 的真实部署已拉取 `3402294d`，停止阶段成功，不再误报进程组残留；随后数据库迁移因缺少 revision `20260826_0004` 终止。
- 部署失败后已直接运行现有 `start.sh` 恢复服务，没有执行或修改数据库迁移。截至 15:49，测试机 `HEAD` 仍为 `3402294d`，PID `921386`，6007 正常监听，`/internal/deployment` 返回 `true`。仓库中既有未跟踪文件 `pandoc-3.8.2-1-amd64.deb` 未处理。
- 数据库超前兼容修复已推送到 `develop`，提交为 `54c78e0542f9791547f48b32b5c11e4f5b81f16a`（`fix: 数据库版本超前时跳过迁移`）；测试机尚未触发包含该提交的新一轮部署。

## 已完成改动与验证

- 强杀后的进程组和受管成员等待窗口统一改为 30 秒；正常优雅停止窗口仍为 60 秒。
- `process_is_running` 先要求 `kill -0` 成功，再要求 `ps` 返回非空、非 zombie 状态。
- 确认超时后打印进程组成员的 PID、PPID、PGID、SID、STAT、WCHAN 和命令，便于定位真实残留。
- 新增两个系统回归测试：延迟 7 秒退出的进程组应等待成功；进程在存活检查期间消失、`ps` 返回空状态时应视为已退出。
- `bash -n shutdown_all.sh`、`git diff --check` 和两条针对性测试通过；`tests/system/test_shutdown_all_script.py` 全部 7 条测试通过。新增测试没有触发测试审计告警；全仓审计仍有大量与本次无关的既有告警。

## Alembic 版本漂移

- 测试库 `datgs_test.public.alembic_version` 当前为 `20260826_0004`，而 `develop@3402294d` 的主迁移 head 仅为 `20260825_0002`。Alembic 无法在当前迁移图中定位数据库版本，因此在执行任何 DDL 前失败。
- `20260826_0004` 及其祖先 `20260826_0001`、`0002`、`0003` 只存在于远端分支 `origin/user/chenze/cz_0814`，尚未合入 `develop`。`0004` 是合并迁移，同时依赖 develop 的 `20260825_0002` 和 review 分支的 `20260826_0003`。
- 测试机 14:38 的标准部署迁移成功，当时仓库迁移图与当前一致；此后本机标准流水线没有成功执行这些 review 迁移的记录。现有证据说明测试库曾被标准测试机流水线之外的工作副本、流水线或人工操作迁移到该分支版本，但不能仅凭现有日志确定操作者。
- 不能直接修改 `alembic_version`、盲目 `stamp` 回 `20260825_0002`，也不能只复制 `0004` 文件。必须先核对测试库实际结构，再决定把完整不可变迁移链合入 `develop`，或在确认只是错误 stamp 后修正版本登记。

## 自动部署兼容策略

- `auto_deploy.sh` 在停止服务前调用 `scripts/check_database_revision.py`，通过 Alembic API 读取代码迁移图，通过 SQLAlchemy `MigrationContext` 直接读取数据库 heads，不再解析 Alembic 英文错误文案。
- 数据库和代码均为单 head，数据库 revision 不在当前代码迁移图中，且双方都符合仓库 `YYYYMMDD_NNNN` 命名约定、数据库序号严格更高时，本次部署跳过 `alembic upgrade head`，继续同步依赖和启动服务。
- 数据库为空或 revision 已被当前代码识别时正常执行迁移；数据库连接或迁移图读取失败、未知旧版本、非法 revision、多数据库 head 或多代码 head 时在停服前阻断部署。
- 开发机真实只读探针连接当前测试库，正确识别 `20260826_0004 > 20260825_0002` 并返回专用退出码 `10`。相关部署、版本判断和停止脚本测试共 27 条通过，新增测试没有触发测试审计告警。
- 该策略遵循当前仓库的时间序号约定；时间序号更大本身不是 Alembic DAG 祖先关系证明。当前 `20260826_0004` 已单独确认是合并 revision，包含 `20260825_0002` 分支，因此本次兼容成立。

## 下一步

1. 触发测试环境标准部署，确认日志显示数据库版本高于代码并跳过迁移，随后服务启动成功。
2. 核对部署后的测试机 `HEAD`、PID、6007 监听和 `/internal/deployment` 健康接口。
3. 后续 `origin/user/chenze/cz_0814` 合入 `develop` 后，代码迁移图将重新识别 `20260826_0004`，自动部署恢复正常执行后续迁移。
