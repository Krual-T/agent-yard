---
type: Research Record
title: DARPA PR 功能与设计覆盖复核
description: 少坤要求复核已发布的 DARPA PR 是否讲清功能与设计。两份正文的一级主题齐全，主要遗漏是知识任务操作，以及组件扩展、调研分工、评测主持和业务判分背后的规则。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md
  title: DARPA PR 功能与设计覆盖复核（重写前全文）
- resource: "/semantic/entities/projects/darpa/knowledge/import-status.md"
  title: "DARPA 交付材料导入与验收"
---

# DARPA PR 功能与设计覆盖复核

17 日晚，少坤把复核重点放在审阅者能否读懂这批工作，暂不讨论迁移。我用当时的 DARPA Wiki 查找近期主题，再对照前端 #11 的 `4f8bd86c`、后端 #32 的 `6d55497d` 和各自相对 `main` 的差异。现行记忆由 Mneme 维护。

## 从用户能做什么写到系统怎样判断

**知识处理。** 原文写了状态和进度，漏了用户能按状态、材料名和导入批次筛选，分页查看、自动刷新、重提失败文档及恢复暂停的队列。单文档超时或临时失败时，其余任务继续。鉴权、配置、额度或索引禁写等全局故障才会暂停领取新任务。

**会话扩展。** 应用可以替换消息列表和输入组件，也可单独定制工具的 React View，沿用 presenter 对动作的解释。公共摘要按资源去重，搜索命中与实际阅读分开计算，部分成功时只汇总已确认成果。

**调研分工。** 事实查证直接答复，系统调研先初查，再按问题依赖决定是否分方向，最终形成报告。`research` 维护方法，`orchestrate-subagents` 负责编排，研究与综合角色各自维护中间材料和报告大纲，写作者按文种加载技能。

**评测设计。** S01–S06 从模糊需求出发，考察发现候选、核验和辅助决策，接受原文支持的替代答案。B01–B18 单独诊断局部能力。两套各有评分规则。公开首问、主持可披露的事实和私有评分依据分开，执行端看不到参考答案，主持按事实 ID 回应，复核另用独立上下文。

**业务判分。** 有依据的条件化建议可算完成。有多个可行方向却只介绍一个，判部分完成。非关键事实错误扣事实质量，缺引用扣可核查性，足以误导核心推荐的错误判整题失败。普通模型建议与正式复核分存，人工裁决优先。

少坤确认简化后的文案，22:54 我更新前端 5 条、后端 3 条，另增“评分规则”和“评审与裁决”。两份 PR 仍待合并。这轮只改说明，动态菜单和 `general` 改名当时尚未进入这两个版本。

延伸阅读　[DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [DARPA 后台任务与 Taskiq 切换](/semantic/entities/projects/darpa/task-queue.md) · [DARPA 调研与写作协作](/semantic/entities/projects/darpa/agent/research-and-writing.md) · [DARPA 全域实体与字段来源](/semantic/entities/projects/darpa/entity-model.md)

[《DARPA PR 功能与设计覆盖复核》的完整记录与原始材料](/archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md)
