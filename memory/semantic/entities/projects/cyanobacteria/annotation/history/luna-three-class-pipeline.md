---
type: Note
title: 蓝藻三类标注：旧范围映射与双 Luna 流程历史
description: V1 全图 SLIC 双 Luna 流程在暂停时已审核391张，其中383张存疑。少坤随后提出只在旧二值藻区内聚成三组，让两个 Luna 先后给出完整方案，再由人工逐图选择。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-three-class-pipeline.md
  title: 蓝藻三类标注：旧范围映射与双 Luna 流程历史（重写前全文）
- resource: "git://lifekernel/b0ee6b84/wiki/research/cyanobacteria-scene-augmentation/LUNA_ANNOTATION_PREPARATION_20261102.md"
  title: "整理前的完整记录与原始来源"
---

# 蓝藻三类标注：旧范围映射与双 Luna 流程历史

## 为什么收窄候选范围

V1 有1200张原图，按拍摄日期隔离的训练、验证、测试集分别为821、186、193张。早期全图 SLIC 流程让两个 `gpt-6-luna` 先标后审。首图38个编号中有31个被留待复核。岸线、设施、阴影和反光常混在同一区内，均匀泛绿的水面又缺乏清楚的藻体形态。最早7张审核通过图全部判成背景。少坤要求暂停时，391张完成审核，8张通过、383张存疑，另有1张尚在处理、808张未开始。

少坤看过疑点后，提出直接沿用旧标注范围。新版保留原尺寸，旧二值掩膜外固定为0，空范围直接给全背景提案。范围内逐图用 Lab `a*b*` 聚三组，种子 `20261103`，最多采样60000个前景像素，按平均归一化 ExG 排为 A/B/C。每组可判背景0、轻度1或重度2，允许多组同级。这减少了操作量，也继承了旧范围的遗漏和偏差，同组里分散的轻重斑块只能共用一个等级。

## 两份方案怎样进入人工复核

标注员看原图、旧范围、分组总览和原色卡片，返回组别映射。审核员在独立上下文中另看原稿及叠加图，通过或存疑都交完整第二方案。通过要求两份映射及反光列表一致、没有遗留疑点。存疑要用中文指出具体组别和视觉依据。人工可选任一方案或暂留重评，采纳时保存快照，原尺寸掩膜另行批量导出。

选取10张此前存疑图对照，首轮3张通过、7张存疑。复用原稿重新审核后4张通过、6张存疑，5张改了类别映射。两轮都通过的 `DJI_20250408140742_0072_V.jpeg` 却把 C 判为反光背景。少坤指出那里是重度藻体，只有少量反光。带着答案重跑得到1/2/2，独立识别仍需另测。由此确定通用规则先看藻体是否可辨，再看局部浓重感，反光多少和区域大小都不能直接决定轻重。试跑图已用于调规则，后续独立评测需另选样本。

延伸阅读　[蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）](/episodic/2026/11/02/cyanobacteria-luna-workbench-20261102-10.md)

[《蓝藻三类标注：旧范围映射与双 Luna 流程历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-three-class-pipeline.md)
