---
type: Note
title: 2026-11-12 复盘准备：分类低收益的原因与运行优化的边界
description: 蓝藻分类 v2 相比固定暗光专家净多答对一张，1,152 个错误中有 804 个三专家全错。Langfuse 合成长历史导出量大幅下降，少坤又要求归档失败时让 Agent 继续执行，相关修复当日已合入、尚未部署。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/days/review.md
  title: 2026-11-12 复盘准备：分类低收益的原因与运行优化的边界（重写前全文）
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/2026/11/10/days/review.md"
  title: "2026-11-10 复盘准备：人的介入位置与方法的实际收益"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md"
  title: "蓝藻旧形态分类 MAE v2：协议与历史结果"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md"
  title: "蓝藻分类 MAE v2 上限与低收益诊断"
- resource: "/semantic/entities/projects/datgs/writing-agent-prompts.md"
  title: "DATGS 写作 Assistant 统一 Agent Runtime 重构"
- resource: "/semantic/entities/projects/zhuanbao-writing-agent-team.md"
  title: "专报系列撰写智能体 Team"
- resource: "/semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "专报分类、皮书差异与写作资料调研"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md"
  title: "蓝藻项目背景与阶段记录（2026年8—11月）"
- resource: "conversation://codex/01a1d061-bce0-7ca3-8bee-d705bd43c154"
  title: "2026-11-12 复盘准备：分类低收益的原因与运行优化的边界 · preparation-conversation"
- resource: "git://lifekernel/6a81fac4/wiki/research/cyanobacteria-classification-mae-v2-diagnosis/调研报告.md"
  title: "11月12日11:00已提交的专家覆盖与同输入回归诊断"
- resource: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri33.htm"
  title: "按比较、筛选或优化目标选择实验设计"
---

# 2026-11-12 复盘准备：分类低收益的原因与运行优化的边界

### 路由能挽回多少错误

08:38，蓝藻分类 seed 42 v2 完成一次最终测试。三场景并集 Macro-F1 为 69.98%，验证选定的固定暗光专家为 69.85%，未舍入差值约 0.12 个百分点。路由救回 137 张，又选错 136 张原本答对的图，净多答对一张。

1,152 个错误里，348 个有专家答对却选错，804 个三专家全错。固定专家池的离线选择上限为 77.62%。在完全相同的 medium 验证图上，旧路由与 v2 分别为 77.73%、77.36%，专家池上限却从 89.32% 降至 83.89%，堆积类共同错误贡献了约 82% 的降幅。堆积类训练只有 43 个原图来源，验证只有 7 个。三个来源的错例中，E0 把堆积判成片状，微调后仍错。我更想先查独立形态和日期覆盖，再看路由能否利用专家间的互补。

匹配对照中，TCP 系数 0.1 和 0 的验证 F1 为 76.79% 和 76.80%。反光原头 77.89%，高于 cRT 的 76.72% 和 Balanced Softmax 的 75.43%，故保留原头。少坤选择先跑全套，有效果再消融，并要求加强增强和正则化。23:13 新 SigLIP2 图文 E0 原图验证最佳 81.51%，此前为 83.92%，专家尚在训练。蓝藻第二工作点仍缺独立贡献的具体表述。

### 减少采集量时，归档失败怎么办

Langfuse 多层节点反复携带完整状态，内部摘要进一步放大载荷。修复后，225 条合成长历史的完整 OTLP 导出在 develop 从 108.56 MB 降至 4.62 MB，南网从 96.50 MB 降至 4.62 MB。少坤追问执行影响，我补上目录冲突或磁盘满时的处理，保留完整消息和摘要、记录 WARNING、继续模型调用。四个 PR 均已合入，生产磁盘增速待部署后测量。

少坤还取消了三个专报意图字段和旧 `neican_brief`，数据库不动，修订直接依据审读或用户反馈。比较分析改指科研设计和项目申报，现有提示词仍偏经验迁移，相关 PR 当晚待审。工作台逐条确认写入法雨开发机和 Fayu Service Hub 项目。专利 V0.6 补入两等级规则及 #284 工具交互，三级设计和参考图待发明人确认。

延伸阅读　[Fayu Service Hub](/semantic/entities/projects/company-dashboard.md) · [南网培训 Langfuse 磁盘增长排查与最佳实践](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) · [蓝藻标注转换专利V0.6交底要素与授权案例](/semantic/entities/projects/cyanobacteria/patent/20261112-%E4%BA%A4%E5%BA%95%E8%A6%81%E7%B4%A0%E4%B8%8E%E6%8E%88%E6%9D%83%E6%A1%88%E4%BE%8B.md)

[《2026-11-12 复盘准备：分类低收益的原因与运行优化的边界》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/12/days/review.md)
