---
type: Continuity Handoff
title: LifeKernel Codex App 自动化迁移
description: 恢复 LifeKernel 从用户级 systemd 迁移到 Linux Codex App Scheduled 后的配置、补偿策略和首次正式运行验收状态
tags: [continuity, lifekernel, automation, codex-app]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-14T03:13:13+08:00
sources:
  - id: migration-conversation
    resource: conversation://lifekernel/2026-08-13-codex-app-automation-migration
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: process:codex
    last_modified: 2026-08-13
  - id: command-center-period-path-fix
    resource: ../../../../.agents/skills/operate-life-kernel/scripts/prepare_briefing.py
    author: process:codex
    last_modified: 2026-08-13
  - id: scheduled-task-documentation
    resource: https://learn.chatgpt.com/docs/automations
    author: organization:openai
    last_modified: 2026-08-13
x-lifekernel-continuity:
  thread_key: lifekernel-codex-app-automations
  state: waiting
  protected: true
  last_engaged_at: 2026-08-14T03:13:13+08:00
  value:
    continuity: high
    durable: medium
    rationale: 日报已通过正式负载验证，但总控首次计划投递仍待验收；调度配置、幂等边界和 systemd 回退方式仍有近期运维价值。
  card:
    current: Codex App 日报首次正式负载运行已成功：采集 08-13 飞书证据，生成并校验报告，提交 e6bd397，范围恢复干净。总控此前已完成直跑与目录兼容修复，但 08-14 08:31 首次计划投递仍待验收。
    decision: Codex App Scheduled 作为主调度器，当前 Agent 直接执行 skill，不嵌套 codex exec；旧 unit 和 runner 只作为回退保留。
    next: 2026-08-14 08:31 后核对本人总控的显式账号解析、实时查询、幂等投递和本人收件；成功后将本主题标记 completed。
---

# Handoff

## 前因

LifeKernel 原有日报、工作周报、月报、年报和个人总控由用户级 systemd timers 调用 shell runner，再由 runner 启动 `codex exec`。Linux Codex/ChatGPT 桌面 App 已进入 Preview，并支持绑定本地项目的 Scheduled 任务。汤少坤会让桌面 App 常驻后台，因此授权将现有调度完整迁移到 App。

## 用户意图

让桌面 App 统一管理 LifeKernel 的定时 Agent 工作，能够在 Scheduled 中查看任务和每次独立线程，同时避免 App Agent 再嵌套启动另一个 Codex。systemd 不再作为同时运行的第二套调度，但应保留可恢复的 unit 和 runner。

## 关键演进

1. 核对本机为受支持的 Ubuntu 24.04 x86_64，Linux 桌面 App 正在运行，LifeKernel 已登记为本地项目。
2. 核对五个已启用 systemd timers 及其最近成功状态；能力探索只有仓库 unit 模板，尚未安装。
3. 为周期复盘增加 `list_due_periods.py`：日报从最近稳定事实后逐日追平；周、月、年只处理下级事实完整的周期，遇到中间缺口停止；自动化启用前的首段残缺历史只披露，不阻塞后续第一个完整周期。
4. 六个 App 任务入口保存于 `.agents/automations/`。App prompt 显式点名对应 skill；任务在当前 Agent 中完成采集、生成、校验、提交或本人投递，不运行旧 runner 和 `codex exec`。
5. 创建并真实触发一分钟一次的只读冒烟任务。运行生成独立线程，状态为 `PENDING_REVIEW`，摘要确认项目目录和调度器验收通过；临时任务随后删除。
6. App 的日、周快捷规则按本地时间解释并带约一分钟分散延迟；Linux Preview 的自定义月、年规则按 UTC 解释。月、年内部规则分别使用 03:00 和 04:00，数据库显示的下次本地时间为 11:00 和 12:00。
7. 六个正式任务均为 ACTIVE，绑定 LifeKernel 本地项目，显式使用 `gpt-5.6-sol` 和 `xhigh`。桌面 App 已加入图形会话自启动。
8. 五个旧 systemd timers 已执行 `disable --now`；旧 unit、环境文件和 runner 未删除。
9. 仓库改动通过 30 项周期报告测试、OKF 全库校验和真实 bundle 空跑检查，已提交为 `5e6a06a`。
10. 2026-08-13 11:03 手动触发正式日报入口，App Agent 完整加载报告 skill 和补偿逻辑，正确判断当天没有到期目标并保持仓库无写入；这验证了空周期直跑，尚未覆盖实际飞书采集和报告提交。
11. 同时手动触发 App 总控任务后，当前 Agent 按新流程直接解析 `work-report`，成功读取当天飞书日程与本人到期未完成任务，并生成、校验部分覆盖简报。运行发现 `prepare_briefing.py` 仍只识别迁移前的扁平日报文件名，导致 08:30 旧简报误报前一日报缺失；现已兼容周期目录并保留旧格式，5 项测试通过，修复提交为 `49c6b02`。因当天 08:34 已有旧调度成功投递，且幂等窗口已过，本次没有再次发送。
12. 2026-08-14 03:02 启动的正式日报按到期列表处理 2026-08-13：使用 `work-report` 明确账号采集飞书证据，生成 facts、analysis 和 visual.html，`validate_bundle.py` 以 0 错误、0 警告通过；暂存范围仅含本日报事务，提交为 `e6bd397`，随后仓库恢复干净。

## 已确认决定

- 主调度器改为 Linux Codex App Scheduled，本地项目模式。
- 日报每天 03:00、总控每天 08:30、工作周报周六 10:00；App 可能约延迟一分钟。
- 月报改到每月 1 日 11:00，年报改到 1 月 2 日 12:00，避免报告任务正常重叠。
- 能力探索正式启用为每周日 20:00，只生成本机探索报告，不自动安装或晋升能力。
- 报告允许补偿缺跑；总控不补发过期简报，只处理触发当天。
- 启用 systemd 回退前必须先暂停 App 对应任务，禁止双重调度。

## 当前状态

截至 2026-08-14 03:13，旧 systemd timers 仍为 disabled。App 日报已完成首次正式负载运行，飞书采集、报告写入、可视化、全库校验、范围受控提交和工作区清理均成功，因此日报迁移已经通过端到端验证。

总控此前已完成当前 Agent 直跑、显式账号解析、飞书网络查询、本地简报生成和目录兼容修复，但当次因已有旧投递而抑制重复发送。2026-08-14 08:31 的首次 App 计划投递仍未发生，因此整个自动化迁移主题继续保持 waiting，不提前标记完成。

## 未决事项

- 08-14 总控是否成功读取显式账号、获取实时日程与任务，并用固定幂等键投递本人。
- App 后续升级是否修复自定义月、年规则的 UTC 解释；升级后需重新核对下次本地时间，避免现有补偿造成偏移。

## 下一步

1. 2026-08-14 08:31 后查看 `lifekernel-command-center` 运行，并确认本人收到且没有重复收到简报。
2. 总控成功后，将本 handoff 标记 completed；若失败，保持 systemd disabled，先按线程日志修复 App 直跑流程，确需回退时再暂停 App 对应任务并恢复 systemd。

## 深入资料

- [`AUTOMATIONS.md`](../../../../AUTOMATIONS.md)
- [App task prompts](../../../../.agents/automations/)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`operate-life-kernel` skill](../../../../.agents/skills/operate-life-kernel/SKILL.md)
- [`evolve-life-kernel` skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
