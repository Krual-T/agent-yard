---
type: Continuity Handoff
title: LifeKernel 项目路径迁移
description: 恢复 LifeKernel 从小写 projects 迁移到大写 Projects 后的配置、验证状态和待观察事项
tags:
- continuity
- lifekernel
- operations
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-01 20:05:00+08:00
sources:
- id: migration-conversation
  resource: conversation://lifekernel/2026-08-01-project-path-migration
  author: human:tang-shaokun
  last_modified: 2026-08-01
- id: automation-ledger
  resource: ../../../../AUTOMATIONS.md
  author: human:tang-shaokun
  last_modified: 2026-08-01
x-lifekernel-continuity:
  thread_key: lifekernel-project-path-migration
  state: archived
  protected: false
  last_engaged_at: 2026-08-13 10:28:24+08:00
  value:
    continuity: low
    durable: low
    rationale: 迁移后的日报、周报和个人总控均已由新路径多次成功运行；长期事实已由仓库位置和自动化配置直接表达，容易重建。
  card:
    current: 仓库已迁移到 /home/Shaokun.Tang/Projects/LifeKernel；迁移后的日报、周报和个人总控均已成功运行，新路径已完成真实验证。
    decision: 只保留大写 Projects 下的规范路径，不创建 projects 兼容软链接。
    next: 无需继续跟进；只有再次修改项目路径或自动化运行目录时才回顾本记录。
  archived_at: '2026-08-13T11:27:32.668225+08:00'
  eviction_reason: working-set-capacity
---

# Handoff

## 前因

LifeKernel 原位于 `/home/Shaokun.Tang/projects/LifeKernel`，但主目录中其他项目统一存放在 `/home/Shaokun.Tang/Projects/`。Linux 将 `projects` 与 `Projects` 视为两个独立目录；迁移前，大写目录已有 16 个项目目录，小写目录只有 LifeKernel。

## 用户意图

汤少坤希望确认是否应迁移，并授权直接迁移或采用目录别名。最终目标是让 LifeKernel 使用正确且唯一的规范路径，同时不破坏现有周期汇报自动化。

## 关键演进

1. 确认两个目录 inode 不同，不是软链接或同一目录的不同显示形式。
2. 选择直接迁移，不创建 `projects -> Projects` 软链接，避免编辑器、Git 和自动化继续混用两种路径。
3. 迁移前确认仓库工作区干净、没有周期汇报任务正在运行；下一次日报 timer 为 2026-08-02 03:00。
4. 将仓库内自动化总账、systemd service 模板和路径契约测试改为大写 `Projects`。
5. 同步修改已安装的用户级 systemd service，移动仓库后执行 `daemon-reload`；systemd 已显示新的 WorkingDirectory 和 ExecStart。
6. 移动后的 `uv run` 已识别 `/home/Shaokun.Tang/Projects/LifeKernel/.venv`，无需手工删除虚拟环境。

## 已确认决定

- 唯一规范项目路径为 `/home/Shaokun.Tang/Projects/LifeKernel`。
- 不创建旧路径兼容软链接。
- 历史 evidence 中记录失败命令的旧绝对路径保持不变，因为它属于当时事实证据。
- 生效配置、测试和运维文档必须使用大写 `Projects`。

## 当前状态

仓库已移动到新路径，旧项目路径已不存在。用户级 systemd service 已更新并重新加载，四个周期 timer 和个人总控 timer 均已启用。

截至 2026-08-13，迁移后的真实自动运行已反复成功：日报在 08-13 03:11 完成，个人总控在 08-13 08:34 完成，最近一次周报在 08-08 10:10 完成，三项服务的 `Result=success`、`ExecMainStatus=0`。日报也已持续生成至 2026-08-12 的活动记录。这些结果已经覆盖了原先等待验证的新路径、定时触发和产物写入。

## 未决事项

无。

## 下一步

无需继续跟进。若以后迁移调度器或再次修改项目路径，继续以 `/home/Shaokun.Tang/Projects/LifeKernel` 为唯一规范路径，不恢复旧路径软链接。

## 深入资料

- [`AUTOMATIONS.md`](../../../../AUTOMATIONS.md)
- [`systemd service template`](../../../../.agents/skills/generate-periodic-report/assets/systemd/lifekernel-report@.service)
- [`periodic report tests`](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
