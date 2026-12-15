---
type: Research Record
title: S01 答案评审试验
description: S01 用十份同题练习回答试验如何评价模糊需求下的初步调研。两轮试判厘清了外部技术事实、用户实际披露的信息和路线建议各自怎样评分，也验证了参考包外的合理候选可以补证后通过。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md
  title: S01 答案评审试验（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/trial-report.md"
  title: "S01 答案评审试验 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/responses.json?versionId=9b02d17b-7f9e-4299-8cd2-551642aed447"
  title: "S01 答案评审试验 · responses.json"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/trial-results.json?versionId=0822089b-48f0-42b7-ae7f-c3dd407e1a78"
  title: "S01 答案评审试验 · trial-results.json"
- resource: "https://www.darpa.mil/research/programs/three-dimensional-monolithic-system-on-a-chip"
  title: "3DSoC官方页"
---

# S01 答案评审试验

10 月 14 日的 S01 试验从一个模糊问题出发。用户想在小设备上跑 AI，嫌耗电，听说有办法减少数据搬移，想知道 DARPA 有什么值得先研究。任务做到有依据地推荐调研方向即可，选芯片还早。

### 同一句建议为什么判得不同

主持被问到时可以披露 F1 和 F2，包括电池供电、边缘图像推理、型号和负载未知，以及尚未选芯片。A02 和 A03 的回答一字不差，都建议先看 FRANC，再按硬件改动空间考虑 IP2。A02 已听到这些背景，通过。A03 却把用户没说过的条件当成推荐依据，失败。

`s01-rubric-v1.1` 据此把外部项目与技术事实归入 R2，用户条件归入 R4。R1 看候选与问题的联系，R3 看建议能否帮助选择。只给 FRANC 一个入口但说明何时改选可以通过，正确介绍两个项目却只说“都关注”仍会失败。把 HyDDENN 目标写成实测省电 100 倍并承诺用户续航，则有明确事实错误。必需项失败就判 `fail`，关键依据尚缺时先判 `needs_review`。

A07 推荐的 3DSoC 超出了原证据包。补读官方原文，把单片三维集成、内存访问和动态功耗机制加入 E6 后，两名评审都改判通过。合理路线可以随证据扩充。

首轮两名评审在隔离上下文中读了 8 份回答，总判全部一致，32 个分项一致 31 个。修订后原评审保留各自上下文复核 7 份，28 个分项和总判均一致。合并十份回答的最新判断，五份通过、五份失败。练习由熟悉规则的助手编写，评审来自同一模型家族，测到的是判定一致性。真实检索、多轮主持、业务认可和候选覆盖仍需另验。

延伸阅读　[S01 评审样板：未知项目下的低功耗AI路线调研](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)

[《S01 答案评审试验》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md)
