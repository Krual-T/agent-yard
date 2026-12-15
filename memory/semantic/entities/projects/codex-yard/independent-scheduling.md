---
type: Note
title: Codex Yard 独立定时任务
description: Yard 的定时任务由常驻 Node 服务独立调度，浏览器和 Codex App 都关闭时仍可执行。新版前端曾漏掉 Scheduled 入口，项目 ID 迁移又使四次复盘启动失败，修复后四项任务和 19 条历史完整保留。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/independent-scheduling.md
  title: Codex Yard 独立定时任务（重写前全文）
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/deployment/live-verification.json"
  title: "正式版本、四项项目引用迁移、原时间表和19条历史保留的线上验收"
- resource: "git://lifekernel/b2ecf4e1/projects/codex-yard/src/native/automations.ts"
  title: "恢复Scheduled入口、旧项目引用与供应商模型路由"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/validation.json"
  title: "合并后436项测试、新版页面及无App的实际CLI调度验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/scheduled-tasks-repair-20261121/diagnosis.json"
  title: "正式任务数据库与后端项目旧ID映射的只读核查"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md"
  title: "Codex Yard 独立定时任务 · original-record-1"
---

# Codex Yard 独立定时任务

## 独立调度的运行条件

少坤要求关闭 Codex App 后仍能运行复盘。Yard 由常驻 Node 服务检查时间，通过 Codex CLI 创建会话，机器和 Yard 服务需要持续运行。任务及历史保存在 `projects/agents-workbench/.local/automations.sqlite`，调度器不读取或自动导入 App 的任务。首次切换时，旧 App 的四项复盘已暂停，Yard 按约定启用日、周、月、年四项任务，并立即启动一次每日准备。

Scheduled 支持本机、SSH 和无项目会话。服务恢复时，同一任务漏掉的多次执行合并为一次。已发出的轮次用持久记录和用户消息 ID 找回，写入结果不明时留给用户核查，避免重复发送。需要审批的任务会等待用户进入会话处理。

## 任务消失和执行失败要分开查

换新版 React 前端后，少坤发现定时任务像是消失了。当时调度器仍在运行，四项均为 `ACTIVE`，侧栏漏了 Scheduled 入口。另一个问题发生在创建会话之前。LifeKernel 项目 ID 已从目录路径改成 UUID，调度器没有读取 `yard.legacyProjectIds`，导致 11 月 18 至 20 日每天 23:30 的准备和 21 日 10:00 的周报都报“项目已移除，未启动会话”。

修复后，四项任务通过已有映射迁到 UUID，真正缺少映射的项目仍报告失败。`yard-model:` 选择复用供应商路由，普通模型名继续继承后端配置。CLI `0.169.1` 在无 App 环境通过到期触发、重启去重、审批恢复等验收，436 项测试通过。

正式 8765 的 `369c3a46` 已将日程、设置、插件和技能迁入 React 工作区，切换和前进后退都保留聊天草稿。上线回读确认四项任务的 ID、启用状态、原时间表、提示词、模型和 19 条历史均保留，过去失败的任务没有手动补跑。

[仓库记录《恢复Scheduled入口、旧项目引用与供应商模型路由》](git://lifekernel/b2ecf4e1/projects/codex-yard/src/native/automations.ts)

延伸阅读　[Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md) · [周期复盘体验与分析反馈](/semantic/methods/review.md)

[《Codex Yard 独立定时任务》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/independent-scheduling.md)
