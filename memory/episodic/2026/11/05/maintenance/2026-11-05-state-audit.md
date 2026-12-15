---
type: Research Report
title: LifeKernel 现状盘点与整理顺序（2026-11-05）
description: 11月5日盘点发现，LifeKernel 当时的 Wiki 可以正常检索，但版本说明、页面引用、复盘调度和交付现场已有积压。我建议先处理会误导判断或影响运行的内容，再核查工作树、备份和大体积试验材料。
tags:
- lifekernel
- maintenance
- wiki
- audit
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/11/05/maintenance/2026-11-05-state-audit.md
  title: LifeKernel 现状盘点与整理顺序（2026-11-05）（重写前全文）
- resource: "/semantic/entities/projects/lifekernel.md"
  title: "LifeKernel"
- resource: "/semantic/methods/decisions/lifekernel-memory-model.md"
  title: "LifeKernel 记忆存储与索引"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
  title: "MAE 在 V2 原图测试集上的表现"
- resource: "/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md"
  title: "MAE 在 V2 原图上的分割效果与标注复核"
- resource: "/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md"
  title: "DARPA PR 功能与设计覆盖复核"
- resource: "/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md"
  title: "三段真实对话的内容组织与表达审阅"
- resource: "/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "Codex 跨对话与子智能体工具全景及调用契约"
- resource: "/semantic/entities/projects/lifekernel-pre-question-judgments.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/datgs/ai4ss-development-plan.md"
  title: "AI4SS 开发进展与历史入口"
- resource: "/semantic/entities/projects/lifekernel/skills-map.md"
  title: "LifeKernel 方法论与技能使用地图"
- resource: "/semantic/entities/projects/lifekernel/evolution-effectiveness.md"
  title: "LifeKernel 演进 Skill 效果评估与退役"
---

# LifeKernel 现状盘点与整理顺序（2026-11-05）

我在少坤的 ThinkPad 上盘点 LifeKernel 时，主工作区仍有其他任务写入。旧 Wiki 有530篇 OKF 正文，其中314篇 stable、216篇 draft，另有190份导航。索引和检索校验均通过，RustFS 健康入口返回 HTTP 200。真正影响接续的问题出现在读到的结论和实际现场之间。

### 能搜到的内容已经有些过时

Jarvis 演进页仍将 v23 写成活动版本，实际激活链接已指向 v24，发布提交为 `3b55a90d`。另外4篇研究页有26处相对引用失效，蓝藻原图测试和视觉复核分别占1处、18处，DARPA 两篇占5处、2处。前24处出现路径拼接错误，余下两处是旧站内路由。修复后需要直接打开目标检查。

少坤此前已暂停补旧日报，并反馈复盘耗时、消耗大。盘点时日事实和分析到10月20日，本人补充到21日，周报到 W39，月报到9月。旧流程依赖完整下级报告，W40 起已有阻塞。本机四项自动任务仍标为 `ACTIVE`，日、周、月最后运行却分别停在10月29日、24日和1日，多条记录为 `PENDING_REVIEW`。我建议分开核对材料准备、少坤收尾、报告发布和宿主实际调度，继续尊重暂停补旧的决定。

### 哪些现场值得先保留

16个任务工作树中，14个 HEAD 已进入本地 main，其中11个 Git 干净，仍需核对运行占用、忽略文件和配置。另3个保留草稿、源码或项目记录，剩余2个各有10个、2个独有提交。

仓库所在目录约31 GB，`projects/` 占27 GB。旧 `agents-workbench` 约20 GB，其中单个试验工作区约18 GB。开发入口虽已迁至 Yard，运行数据和 Chrome 配置仍留在旧目录。`tmp/` 约1.9 GB，也混有活跃研究和未完成复盘材料。独立设备备份尚缺目标、成功记录和恢复验证。

我建议先收束复盘、修正旧结论和断链，再核查工作树与备份，最后归并 LifeKernel、Fayu 主题并筛选可重建快照。5日只做了盘点。6日少坤授权四项整理，后续核实两处 DARPA 原站点已不可达，改接既有答复与引用快照并保留文档 ID。当时的 Wiki 已由 Mneme 接续维护长期记忆。

延伸阅读　[LifeKernel Jarvis 个人助手演进](/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [LifeKernel 四项整理回执（2026-11-06）](/episodic/2026/11/06/maintenance/2026-11-06-maintenance-closeout.md) · [LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md) · [LifeKernel 周期复盘](/semantic/entities/projects/lifekernel-periodic-review-v2.md)

[《LifeKernel 现状盘点与整理顺序（2026-11-05）》的完整记录与原始材料](/archive/records/episodic/2026/11/05/maintenance/2026-11-05-state-audit.md)
