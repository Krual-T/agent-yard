---
type: Continuity Handoff
title: LifeKernel 记忆质量与语义腐败
description: 恢复 LifeKernel 当前记忆是否失真、过期或过载的诊断，以及尚待批准的最小治理方向
tags: [continuity, lifekernel, memory, quality]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-13T19:20:43+08:00
sources:
  - id: memory-corruption-question
    resource: conversation://lifekernel/2026-08-13-memory-corruption
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: continuity-check
    resource: ../../../../.agents/skills/maintain-continuity/scripts/continuity.py
    author: process:codex
    last_modified: 2026-08-13
  - id: assistant-handoff
    resource: lifekernel-jarvis-assistant.md
    author: process:codex
    last_modified: 2026-08-13
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: process:codex
    last_modified: 2026-08-13
x-lifekernel-continuity:
  thread_key: lifekernel-memory-quality
  state: active
  protected: false
  last_engaged_at: 2026-08-13T19:20:43+08:00
  value:
    continuity: high
    durable: medium
    rationale: 当前诊断会直接影响下一轮记忆整理与 Codex 对话信源接入；长期治理原则仍需通过修复结果验证。
  card:
    current: LifeKernel 记忆结构和来源链仍可用，但已出现轻到中度语义腐败：部分当前状态落后于权威运行记录，Jarvis 主题过载，历史、现状和下一步之间的注意力边界变弱。
    decision: 当前不把记忆判定为整体不可信，也不建立独立的每日记忆整理任务；优先修复权威状态冲突、压缩过载 handoff，并把语义新鲜度审计接入现有维护流程。
    next: 等待汤少坤决定是否授权一次不改变正式长期知识的记忆整顿：清理已过期当前状态和下一步，拆分或归档 Jarvis 技术历史，并为维护检查补充语义新鲜度核对。
---

# Handoff

## 前因

汤少坤在讨论把 Codex 聊天作为复盘与记忆信源后，进一步询问当前 LifeKernel 记忆是否已经出现腐败。这里的“腐败”不只指文件损坏，还包括过期状态继续主导判断、同一事实在不同层冲突、主题过载导致重要信息被淹没，以及历史记录被误当作当前行动。

## 用户意图

判断当前记忆是否仍值得信任，以及是否需要在继续增加 Codex 对话信源前先整顿现有记忆。重点是实际判断风险，不是仅验证 Markdown、YAML 或索引结构是否可解析。

## 关键演进

1. `continuity.py check` 通过，说明 frontmatter、索引、active 容量和主题唯一性等结构没有损坏。
2. 根 `AGENTS.md` 仍保持 88 行，五张近期卡片可扫描，正式 Wiki 中身份、项目和基础设施页面来源清楚；核心事实没有发现系统性伪造或错误覆盖。
3. `lifekernel-jarvis-assistant.md` 已增长到约 338 行、56 KiB，同时承载 Jarvis 目标、十一版 prompt 演进、Codex 兼容缺陷、Fayu 数据源、个人理解和价值收敛，已经超出单一近期主题的合理注意力范围。
4. 该 handoff 的“当前状态”和“下一步”仍写着 systemd 定时生成、总控 user systemd timer 已启用、能力探索 timer 待安装；权威 `AUTOMATIONS.md` 已明确主调度器改为 Codex App、旧 systemd timers 停用、能力探索 App automation 为 ACTIVE。这是可直接误导后续 Agent 的状态冲突。
5. 周期复盘 handoff 保留了多轮设计被否定、修正和落地的完整时间线，来源可追溯，但正文较长，部分已经解决的中间状态仍与当前结论同屏；这是注意力噪声，不等于事实损坏。
6. 大量已确认的个人背景仍位于 continuity，而正式 Wiki 个人知识很少。其原因是人工批准边界，不是记忆丢失；但长期持续下去会让 active handoff 同时承担近期状态与长期知识，增加膨胀和淘汰风险。

## 已确认决定

- 当前记忆不是整体失真或不可用；结构、来源链和核心事实仍可靠。
- 当前已存在轻到中度语义腐败，主要表现为状态陈旧、主题过载、重复和注意力污染，而不是原始证据损坏。
- 结构校验不能替代语义新鲜度检查；`continuity.py check` 通过不代表“当前状态”和“下一步”仍然正确。
- 不建议因此建立每日独立记忆整理任务。应先修复一次存量，再把语义新鲜度检查并入现有任务结束检查点或每周能力扫描。
- 在现有语义冲突清理前，不宜把 Codex 聊天全文或大量摘要直接追加到 handoff；新信源必须先规范化和分流。

## 当前状态

记忆仍可使用，但不能无条件信任每份 handoff 的“当前状态”和“下一步”。读取近期主题时应优先核对对应权威运行资料；例如自动化状态以 `AUTOMATIONS.md` 和实时 Scheduled 为准，不以 Jarvis 总 handoff 中遗留的 systemd 描述为准。

当前最严重的问题集中在 `lifekernel-jarvis-assistant`：其卡片是新的，但正文状态区混有旧架构，说明更新过程偏向追加历史和刷新卡片，没有同步重写现状。这会让不同读取深度的 Agent 得到不同答案。

## 未决事项

- 是否授权一次存量记忆整顿，只修改 continuity、索引和必要路由，不改正式长期 Wiki 事实。
- Jarvis 总 handoff 应压缩保留上位目标和能力闭环，还是将 Codex 兼容技术线拆为单独可归档主题。
- 哪些已经确认的个人背景应由汤少坤批准晋升到正式 Wiki，减少 active handoff 长期承载。
- 语义新鲜度检查应加入每次任务结束检查点，还是加入每周能力扫描；目前倾向前者负责即时更新，后者只做审计兜底。

## 下一步

1. 若获批准，先以 `AUTOMATIONS.md`、当前 skill、正式配置和最新用户说明为权威，修正 active handoff 的当前状态、未决事项和下一步。
2. 压缩 `lifekernel-jarvis-assistant` 的已完成 prompt 历史，只保留决策、当前版本、回滚和仍存活问题；详细历史保留在 Git、release records 或归档 handoff。
3. 清理 active 集中的 completed 主题，让出近期容量；不因内容长而删除可追溯来源。
4. 在现有 continuity 维护中增加少量语义核对：权威来源冲突、已完成事项仍列为 next、临时状态过期、同一主题膨胀；不以固定行数自动判腐败。
5. 完成整顿后再做 Codex 对话 7 天只读回放，观察新信源是否带来增量而没有重新制造膨胀。

## 深入资料

- [`AGENTS.md`](../../../../AGENTS.md)
- [`AUTOMATIONS.md`](../../../../AUTOMATIONS.md)
- [`LifeKernel Jarvis 个人助手演进`](lifekernel-jarvis-assistant.md)
- [`LifeKernel 周期复盘 v2 改造`](lifekernel-periodic-review-v2.md)
- [`maintain-continuity` skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
