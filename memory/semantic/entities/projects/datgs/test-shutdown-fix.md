---
type: Note
title: DATGS 测试环境部署阻塞排查
description: DATGS 测试部署先因停止脚本误判进程残留而中断，修复后又遇到测试库迁移版本超前。服务已恢复，数据库兼容修复已推送，当次尚未在测试机完成部署验证。
tags:
- work
- datgs
- deployment
- shutdown
- alembic
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/test-shutdown-fix.md
  title: DATGS 测试环境部署阻塞排查（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=3402294d02bafabfb97e4d58d12e943e1a68e69f"
  title: "DATGS 测试环境部署阻塞排查 · datgs-shutdown-fix-commit"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=54c78e05716b66c0354e34f228dd95f8ba19e9a1"
  title: "DATGS 测试环境部署阻塞排查 · datgs-database-ahead-deploy-fix"
---

# DATGS 测试环境部署阻塞排查

## 服务已经退出，部署为什么仍失败

测试机约 50 个 Gunicorn、Celery 进程同时退出时，少数 prefork 子进程可能超过强杀后 5 秒的确认窗口。另一个误报来自存活检查，进程在 `kill -0` 成功后、`ps` 读取前消失，空状态也被算作存活。

`3402294d` 将强杀后的等待延长到 30 秒，优雅停止仍等 60 秒。存活须同时满足 `kill -0` 成功、`ps` 状态非空且非僵尸，超时打印进程组详情。新增回归覆盖延迟 7 秒退出和检查中途消失，停服文件 7 项全部通过。真实部署顺利停服，随后 Alembic 在执行 DDL 前中止。用原有 `start.sh` 恢复后，测试机运行 `3402294d`，PID `921386`，6007 监听正常，`/internal/deployment` 返回 `true`。

## 数据库超前时怎样处理

测试库登记 `20260826_0004`，当时 develop 的 head 为 `20260825_0002`。前者是 `origin/user/chenze/cz_0814` 上的合并迁移，同时包含 develop 和审验分支 `20260826_0003`，具体由谁执行尚不清楚。修正版本登记前要核实真实表结构，避免直接回退 stamp 或只复制合并文件。

`54c78e05` 把版本检查提前到停服前。双方均为单 head、代码不认识数据库版本、两者符合 `YYYYMMDD_NNNN` 且库版本严格更高时，跳过升级并继续启动。空库或已识别版本正常迁移，读取失败、未知旧版本、非法编号或多 head 提前阻断。编号大小无法判定迁移祖先关系，这次另行核实了合并关系。

只读探针返回预期退出码 `10`，相关测试 27 项通过。兼容修复已推送 develop，当次尚待标准部署验证跳过迁移、服务启动和健康检查。

[《DATGS 测试环境部署阻塞排查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/test-shutdown-fix.md)
