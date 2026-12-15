---
type: Research Report
title: 蓝藻论文Introduction精读与开题第一章重写
description: 少坤希望开题第一章从太湖监测需求引出复杂成像下的专家选择和水华程度有序分级，把文献比较留给第二章。我据五篇论文的引言写过九段候选稿，后来少坤另给五段修订稿，作为继续写作的叙事参考。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/thesis/introduction-reading.md
  title: 蓝藻论文Introduction精读与开题第一章重写（重写前全文）
---

# 蓝藻论文Introduction精读与开题第一章重写

## 第一章要让读者明白监测中缺什么

我精读了五篇蓝藻论文的 Introduction。Wang 等从巢湖43组岸基相机讲到覆盖度，Tao 等从太湖无人机和固定相机的942张影像讲到弱边界与多尺度分割。另三篇提醒我把分级依据说清楚。Nasios 用现场密度回归后划级，Schloer 与 Hänsch 用 CyAN 监督三级风险，Hsieh 等的 ALGOS 将五级程度与二值掩膜结合。少坤课题的输入是无人机 RGB，整图判断表观严重程度，像素描述局部覆盖程度，两套等级需各自定义。

少坤认为原稿像研究现状。我把第一章改成约1700字、九个自然段的选题依据，去掉论文引文、方法罗列和题目用词解释，从太湖监测需要掌握水华位置、范围和程度引出两类困难。

反光遮住纹理，暗光削弱细节，低对比使藻水难分，都会影响整图判读和区域定位。场景专家能否互补、选择器能否选对，要与全场景联合训练的单模型比较。分类实验里混合基线曾略占优势。轻量选择还要核算模型存储、切换开销和实际时延。

程度判断中，相邻级分歧与跨多级误判的后果不同。参考标签偏差也会改变 F1，因此要交代判级依据、复核办法和等级误差，少坤不希望展开 Kappa。当时缺少重复标注统计，软目标能缓解多少分歧仍待检验。

结尾落到监测、预警研判和治理调度。实际面积换算还需结合分割像素与航拍参数。少坤随后提供另一份五段修订稿，希望沿用其叙事方向和我此前的文风写第二章。拟题《基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究》当时尚未敲定。

[对话《少坤对开题整体叙事不满意，要求实际下载蓝藻论文精读Introduction，先重写第一章并提出两类挑战的叙事》](conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739) · [如何写论文-Introduction，飞书文档revision 15](https://dy8q0bnq8y.feishu.cn/wiki/ULATwBu2MiLqqRkXxV6c2S7AnPd)

延伸阅读　[蓝藻开题报告的研究脉络与文献核验](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [蓝藻项目交付与导师汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) · [河海硕士学业与蓝藻项目规划](/semantic/entities/projects/hhu-masters-research-planning.md)

[《蓝藻论文Introduction精读与开题第一章重写》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/thesis/introduction-reading.md)
