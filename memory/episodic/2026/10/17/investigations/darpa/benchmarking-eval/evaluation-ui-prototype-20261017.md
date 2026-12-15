---
type: Research Record
title: DARPA 评测管理界面原型
description: DARPA 评测管理原型把默认入口改为评测结果，让使用者从具体成绩追到回答、评分依据和逐题变化。少坤认可改造方向后要求开始实施，正式界面随后合入开发机 develop。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md
  title: DARPA 评测管理界面原型（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md"
  title: "DARPA 评测管理界面原型 · original-research-record"
---

# DARPA 评测管理界面原型

少坤要求我先站在不了解业务的使用者一边，想清楚打开评测管理时最需要知道什么。助手能完成哪些需求，哪些错误值得先修，改完有没有进步，这些问题决定了页面顺序。少坤还提醒我，设计意图要让人从内容里看出来，栏目直接叫“评测结果”“评分记录”“待改进”就好。

### 从成绩找到具体问题

原型默认按试卷展示结果，另设“评测记录”和“题目与试卷”。首页先告诉读者“2 个需求完整完成，4 个仍有遗漏”。主场景 6 题按完成、部分完成、未完成统计，专项检查 18 题按通过、未通过统计，待核实单列。事实错误和来源标注各自呈现，严重到足以改变核心建议的错误必须单独处理。缺少引用意味着读者核查起来更费力，事实是否有误还要另查。

从“待改进”可以直接筛到相关题目，对照用户需求、回答段落和评分依据。人工复核要填写理由和资料依据，保存后更新有效结论及汇总，同时保留原 AI 评分和历次复核。影响核心结论的事实错误与通过结论互斥。

### 怎样判断一次改动是否有效

同卷比较演示里，完整完成从 2 题增至 3 题，逐题看却有 2 题改善、1 题退步、3 题不变。这样就能发现运输路线题的退步。比较固定使用原始 AI 评分，真实比较还需核对题目、评分及执行条件。运行中断或取消单列原因。

创建记录后仍需独立评测 Agent 执行，所以按钮写成“准备评测并查看指令”。新对话须与参考答案隔离，执行时确认实际版本。已发布题目修改后另存草稿，避免影响已有试卷。

我在 Codex 内置浏览器中试过筛选、复核、冲突校验、准备与取消评测、逐题比较及草稿编辑，也检查了 1024 和 390 像素宽度的布局。初始数量取自已有成绩，S01、B07 节选和改进后成绩用于演示，操作没有写入 DARPA。正式界面随后合入开发机 `develop`，登录后的完整操作验收另待进行。

延伸阅读　[DARPA 评测管理界面实施记录](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md) · [Benchmarking 正式题集发布与验收](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md) · [路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)

[《DARPA 评测管理界面原型》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md)
