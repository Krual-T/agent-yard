---
type: Code Review
title: DATGS 后端 PR1098：Wiki 内核对齐意图复审
description: DATGS后端PR1098按少坤要求补齐六项Wiki维护缺口，11月17日已合入develop。与陈泽PR1101的关键分歧在于如何保存来源、维护人工改过的旧正文，以及何时撤回旧主题。
tags:
- datgs
- ai4ss
- wiki
- weknora
- code-review
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md
  title: DATGS 后端 PR1098：Wiki 内核对齐意图复审（重写前全文）
---

# DATGS 后端 PR1098：Wiki 内核对齐意图复审

## 从一次补链追到整页维护

少坤要求按WeKnora实际行为复审PR1098，范围包括主题形成、目录与互链、持续维护、并发及失败恢复。11月16日复审确认，同一主题已经能复用身份，融合完整旧正文和多份资料，版本冲突时重读重做。

几个反例说明了还缺什么。表格里的`Beta`补成双链后，竖线被解析为分列符，42从解析结果中消失，再补一次还会嵌套。关闭自动Wiki后，索引失败6次进入死信，资料仍停在`finalizing`。显式重建显示完成，实际没补链也没生成索引。模型连续重复同一段40次，生成器仍接受草稿。

少坤授权修齐六项。新表格统一生成HTML并兼容旧Markdown，链接操作可重复执行。负责完成资料的索引任务失败后会保存错误并结束处理，显式重建意图传到收尾，Wiki总开关仍生效。保存前拒绝循环与异常膨胀，三档提取策略覆盖首轮、补漏和回退。已完成资料停用分块会撤回相关证据，保留其他依据和独立人工引用，恢复时重新生成，关闭自动维护时登记过时问题。

后端296项、前端相关35项及类型检查通过。扩展前端回归另有一项未改动的ResearchLauncher用例失败。DeepSeek Pro用合成资料回放6轮、52次，最终仅复跑focused，得到3个核心主题，表格数值与历史行保留，事实在各页间的分配仍有波动。

## 为什么同样对照WeKnora还会冲突

11月17日PR1098已合入`develop@db2e9d52`，陈泽PR1101仍有10个文件冲突。两份参考源码`main@ad9149dd`和`v0.9.0@f17ee8a8`都会让人工改过的完整旧文继续参与融合。PR1101沿用了AI4SS原有的人工改页后冻结正文、按来源保存贡献的规则，重生成遗漏主题时还会撤掉贡献。PR1098保留遗漏主题，撤回另行处理。

混用时，PR1101读取来源的`content`可能触发`KeyError`，自动合并的文件也出现重复图谱路由、同名方法覆盖和版本约束丢失。我建议沿PR1098统一维护逻辑，再逐项吸收PR1101的独立改动。合并预演做了静态检查，未运行组合版本或核实部署。

[陈泽的Wiki跟随WeKnora0.9.0升级PR](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1101) · [对齐WeKnora的AI4SS Wiki增量生成与维护内核](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098)

延伸阅读　[AI4SS 与 WeKnora：同一输入下的 Wiki 内核机制对照](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DATGS 后端 PR1098：Wiki 内核对齐意图复审》的完整记录与原始材料](/archive/records/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md)
