---
type: Continuity Handoff
title: LifeKernel 项目路径迁移
description: 恢复 LifeKernel 从小写 projects 迁移到大写 Projects 后的配置、验证状态和待观察事项
tags: [continuity, lifekernel, operations]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-01T20:05:00+08:00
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
  state: waiting
  protected: true
  last_engaged_at: 2026-08-01T20:05:00+08:00
  value:
    continuity: high
    durable: low
    rationale: 明日 03:00 首次自动任务仍需验证新路径；长期事实已由仓库位置和自动化配置直接表达，容易重建。
  card:
    current: 仓库已迁移到 /home/Shaokun.Tang/Projects/LifeKernel，systemd 已加载新路径，等待首次定时运行验证。
    decision: 只保留大写 Projects 下的规范路径，不创建 projects 兼容软链接。
    next: 2026-08-02 03:00 后检查 lifekernel-report@day.service 结果和日志路径；成功后将本主题标记 completed。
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

仓库已移动到新路径，旧项目路径已不存在。用户级 systemd service 已更新并重新加载，四个周期 timer 仍处于已加载状态。迁移相关的仓库改动尚未在本次 handoff 写入时完成最终测试或提交。

## 未决事项

- 2026-08-02 03:00 的日报是迁移后第一次真实定时运行，尚未验证其运行结果与日志是否全部来自新路径。
- 当前 Codex 任务最初从旧路径打开；若桌面应用仍显示旧工作区，需要从新路径重新打开项目，不应因此恢复旧路径软链接。

## 下一步

1. 完成本次迁移相关测试、OKF 校验和 Git diff 检查。
2. 2026-08-02 03:00 后检查 `systemctl --user status lifekernel-report@day.service` 和对应 journal。
3. 若自动任务成功且日志使用新路径，将本 handoff 状态改为 `completed`、取消 protected，并运行 continuity maintain/check。

## 深入资料

- [`AUTOMATIONS.md`](../../../../AUTOMATIONS.md)
- [`systemd service template`](../../../../.agents/skills/generate-periodic-report/assets/systemd/lifekernel-report@.service)
- [`periodic report tests`](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
