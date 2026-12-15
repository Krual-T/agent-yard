---
type: Note
title: 2026-11-09 复盘准备：追查结果的依据与实际使用条件
description: ReID 首轮组合蒸馏提高了 3.19 个百分点，少坤追问论文条件后要求按官方方法重跑。蓝藻整组纠正工具上线，知识库三项缺陷修复合入，生产 ClickHouse 实际回收约 28.0 GiB。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/09/days/review.md
  title: 2026-11-09 复盘准备：追查结果的依据与实际使用条件（重写前全文）
- resource: "/episodic/2026/11/08/days/review.md"
  title: "2026-11-08 复盘准备：让设想接受实验与使用反馈"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/semantic/entities/projects/person-reid.md"
  title: "person-reid 行人重识别项目"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/episodic/2026/11/02/cyanobacteria-luna-workbench-20261102-10.md"
  title: "蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/episodic/2026/11/09/cyanobacteria-sample-inventory-20261109.md"
  title: "2026-11-09 蓝藻原图样本导入与盘点"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md"
  title: "蓝藻旧形态分类 MAE 首轮与监督探索"
- resource: "/semantic/entities/projects/cyanobacteria/history/classification-recovery.md"
  title: "蓝藻分类源码恢复与数据盘点"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md"
  title: "DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）"
- resource: "/episodic/2026/11/06/datgs-delivery.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障"
- resource: "/semantic/concepts/ideas/ai-backend-design-explanation.md"
  title: "AI 如何讲清后端开发方案"
- resource: "/semantic/entities/life/daily-moments.md"
  title: "日常生活片段"
- resource: "/semantic/methods/review.md"
  title: "周期复盘体验与分析反馈"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "conversation://codex/01a1c0ee-a46b-7cb2-9b09-7244c576158a"
  title: "本人续聊审核工具使用情况、ReID认识及下一步文献需求"
- resource: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm"
  title: "2026-11-09 复盘准备：追查结果的依据与实际使用条件 · NIST/SEMATECH e-Handbook，Randomized block designs"
---

# 2026-11-09 复盘准备：追查结果的依据与实际使用条件

### ReID 的成绩该和谁比

首轮七阶段在凌晨 02:22 跑完。同一留出验证协议、单种子和学生预算下，Mamba 基线测试 mAP 为 78.05%，CLIP 特征、关系、组合蒸馏依次为 80.84%、78.22%、81.24%，SigLIP 组合为 81.11%。两种组合只差 0.13 个百分点，稳定性还需重复实验。

少坤追问论文成绩、差距和 Mamba 扫描顺序。我为先比较监督方式，采用了视觉监督适配教师和 Mamba-Reg 全局基线。训练身份、输入尺寸、特征头、优化器、轮数及增强都与完整论文方法有差异。少坤要求用全部训练身份，重跑官方纯视觉和完整两阶段 CLIP-ReID 教师，各比较三种蒸馏。新套件 11:59 启动，Mamba 官方 160 轮强基线另待推进。多项条件一起改变后，分数差异要按整套方案解释。

11 月 10 日续聊时，少坤说路线认识“暂时没有”变化，想了解视觉蒸馏方法及 CLIP 到 Mamba 的研究。我随后核对了四项直接用 CLIP 指导 Mamba 类视觉学生的工作，联系现有实验整理了方法和文献。

### 蓝藻审核怎样算省时

23:22 我把整组 A 转 T、重新聚类 A/B 的按钮、审核工具和提示词部署到 7860，保留原标注范围，T 最终也分轻重。351 条既有采纳一致。整组操作到显示约 6.6 秒，指定调用工具的一次模型审核约 268.5 秒，另两张自然审核均未调用。10 日少坤说“还没用过”，实际收益仍按每图操作、等待、返工合计。另有 2,946 张无标签原图导入 R740，采集间隔近，划分需考虑批次。

### 运行版本和实际占用

DATGS 5006 晚间更新到含 PR1001 的版本。搜索、生成引用和跨页链接修复随后合入，未再部署。我还按少坤的反馈，用共用名称的包含图和时序图分别说明后端职责与调用。

生产 Langfuse 轨迹已逻辑删除，ClickHouse 十月数据仍受删除掩码和后台合并影响。获授权后我按掩码回收分区，持续写入期间卷净减约 28.0 GiB，健康接口正常。MinIO 同期变化另计。

[对话《少坤续聊审核工具使用情况、ReID认识及下一步文献需求》](conversation://codex/01a1c0ee-a46b-7cb2-9b09-7244c576158a)

延伸阅读　[person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md) · [CLIP→Mamba ReID：模型、训练与基线讨论整理](/semantic/entities/projects/person-reid/model-and-training-discussion-20261109.md) · [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) · [视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作](/semantic/concepts/computer-vision/knowledge-distillation.md)

[《2026-11-09 复盘准备：追查结果的依据与实际使用条件》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/09/days/review.md)
