---
type: Continuity Handoff
title: DATGS 测试环境停止脚本误报修复
description: 恢复 shutdown_all.sh 进程组残留误报的根因、develop 修复提交和测试机待部署状态
tags: [continuity, work, datgs, deployment, shutdown]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T15:21:53+08:00
sources:
  - id: datgs-shutdown-fix-commit
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=3402294d02bafabfb97e4d58d12e943e1a68e69f
    author: project:datgs-backend
  - id: datgs-test-runtime-after-fix-push
    resource: command://ssh/datgs-backend-test/2026-08-27T15:21:00+08:00
    author: system:remote
---

# DATGS 测试环境停止脚本误报修复

## 当前状态

- 2026-08-27，DATGS 测试环境部署在执行 `shutdown_all.sh --force` 时，即使服务最终能够正常退出，也可能在 5 秒后报告“DATGS App 进程组仍未退出”，导致 `auto_deploy.sh` 返回失败并终止部署。
- 根因有两项：强杀后的确认窗口只有 5 秒，约 50 个 Gunicorn/Celery 进程同时退出时少数 prefork 子进程可能超过该窗口；`process_is_running` 在 `kill -0` 与 `ps` 之间存在进程消失竞态，空进程状态会被误判为仍存活。
- 修复已于 2026-08-27 推送到 `develop`，提交为 `3402294d02bafabfb97e4d58d12e943e1a68e69f`（`fix: 修复停止脚本误判进程组残留`）。开发机 `/home/tsk/projects/datgs-backend` 的 `HEAD` 与 `origin/develop` 均为该提交，工作区干净。
- 测试机 `/root/datgs-backend` 截至 2026-08-27 15:21 仍在旧提交 `e6cd1489`，自动部署尚未触发；PID `917198` 仍运行，6007 正常监听，`/internal/deployment` 返回 `true`。仓库中既有未跟踪文件 `pandoc-3.8.2-1-amd64.deb` 未处理。

## 已完成改动与验证

- 强杀后的进程组和受管成员等待窗口统一改为 30 秒；正常优雅停止窗口仍为 60 秒。
- `process_is_running` 先要求 `kill -0` 成功，再要求 `ps` 返回非空、非 zombie 状态。
- 确认超时后打印进程组成员的 PID、PPID、PGID、SID、STAT、WCHAN 和命令，便于定位真实残留。
- 新增两个系统回归测试：延迟 7 秒退出的进程组应等待成功；进程在存活检查期间消失、`ps` 返回空状态时应视为已退出。
- `bash -n shutdown_all.sh`、`git diff --check` 和两条针对性测试通过；`tests/system/test_shutdown_all_script.py` 全部 7 条测试通过。新增测试没有触发测试审计告警；全仓审计仍有大量与本次无关的既有告警。

## 下一步

1. 等测试环境部署流水线拉取 `3402294d`。
2. 核对真实部署的停止阶段不再出现“进程组仍未退出”，并确认部署完成后测试机 `HEAD`、PID、6007 监听和 `/internal/deployment` 健康接口均正常。
3. 如果流水线没有自动触发，先确认发布平台的触发规则；不要仅为验证补丁而绕过既有发布路径直接覆盖测试机仓库。
