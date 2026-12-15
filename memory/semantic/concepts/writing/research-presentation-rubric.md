---
type: Research Record
title: Benchmarking 内容组织与表达评审
description: Benchmarking 评审需要独立判断事实质量和表达质量。少坤尤其关注标题的专业程度、结构是否服务当前问题，以及改写有没有真正落实反馈。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/writing/research-presentation-rubric.md
  title: Benchmarking 内容组织与表达评审（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/presentation-rubric.md"
  title: "Benchmarking 内容组织与表达评审 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c"
  title: "Benchmarking 内容组织与表达评审 · presentation-cases.json"
---

# Benchmarking 内容组织与表达评审

我根据少坤对三段真实业务对话的反馈拟了 `presentation-v0.1`，适用于普通问答、局部分析和完整报告。评审时要连同原问题、仍有效的格式要求、历次纠正和完整答复一起读。遇到改写，还要对照上一版，看标题、首句、列表、表格、加粗小节和结尾如何变化。

- **P1 标题与语气。** 标题直接点明项目、技术对象、比较维度或有依据的判断。“先抠软件功耗”“同一场仗”这类说法容易让专业分析变成口语讲解。少坤要求通俗解释时应相应调整。
- **P2 组织方式。** 要求“项目名＋描述”时，直接按项目逐项写。比较任务则围绕可比维度展开。
- **P3 信息推进。** 并列项保持同一层次，摘要帮助定位，正文增加依据。表格、展开和结尾重复同一排序，会让读者更难找信息。
- **P4 证据呈现。** 目标、适用条件和不确定性紧邻主张，标题和摘要也要保留。关键事实给出完整出处及定位。把目标写成成果还要转入事实审查。

各项判 `pass`、`revise` 或 `needs_review`。有明确问题就列出位置、原句、影响和改写目标，整体判 `revise`。其余情况有缺失语境则待审，全部通过才算通过。同一问题跨项只计一次。事实另评，两项不合成总分，也不改写 S01 v1.1 的历史判定。

四份答复由我试评，P03、P04 属于同一对话。这批公开开发样本未做独立评审一致性校准。复评应移除 `review` 字段，保留完整上下文。草案尚未接入应用，效果仍需用真实会话及同事实、不同表达的对照样本检验。

[《Benchmarking 内容组织与表达评审》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/writing/research-presentation-rubric.md)
