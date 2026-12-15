---
type: Research Report
title: NIMA场景专家的效果、过拟合与标签影响
description: 暗光和低对比专家在各自的退化场景中明显改善了水华判级，代价是原图能力下降。低对比专家后期大量把重度判成中度，单独换回早期特征融合层就能恢复相当一部分重度识别能力。
tags:
- cyanobacteria
- nima
- fine-tuning
- generalization
- ordinal-classification
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md
  title: NIMA场景专家的效果、过拟合与标签影响（重写前全文）
- resource: "conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91"
  title: "本人指出诊断停在过拟合等中间现象，要求继续追查形成机制与实现原因"
- resource: "https://arxiv.org/abs/2202.10054"
  title: "NIMA场景专家的效果、过拟合与标签影响 · Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution，ICLR 2022"
- resource: "https://arxiv.org/abs/2109.01903"
  title: "NIMA场景专家的效果、过拟合与标签影响 · Robust fine-tuning of zero-shot models，CVPR 2022"
- resource: "https://research.google/pubs/nima-neural-image-assessment/"
  title: "NIMA原始工作，以人类评分分布作为监督"
- resource: "https://arxiv.org/abs/1710.09412"
  title: "MixUp原始工作，对输入与标签作凸组合"
- resource: "https://www.st.cs.uni-saarland.de/dd/"
  title: "Delta Debugging，通过改变可疑部分检验故障因果链"
---

# NIMA场景专家的效果、过拟合与标签影响

少坤问三个NIMA专家为什么表现偏弱。我先把共同起点，也就是v1.1.1原图NIMA第13轮EMA，放到专家各自面对的退化图上比较。每个场景有710张原图的弱、中、强三档变体，共2130张。

按v1.1.1五级标签评分，暗光专家把Macro-F1从68.05%提高到80.52%，低对比从69.51%提高到78.79%。强退化下两者分别从49.84%、56.43%升到79.23%、77.99%。按Macro-MAE分别选最佳轮，暗光和低对比的平均错级误差下降51.26%、44.43%，但回到原图，F1分别比起点低3.08、7.75个百分点。合成反光本来只使起点F1下降约一个百分点，当时测到的首轮专家F1从81.53%降到81.05%，错级误差略有改善。

### 低对比专家为什么越练越容易低估重度

少坤指出，过拟合和样本少还没有解释错误怎样形成。低对比第3至15轮训练F1持续上升，验证中其余四类F1也都提高，重度却从52/54张认对跌到30/54张，余下24张全部判成中度。这54张实际来自两个拍摄日的18张原图。

我固定验证图、标签和推理条件，交叉替换两轮EMA的骨干和头部，两部分回退都能改善结果。再拆开头部做八种组合，只把第15轮的`fusion_head`换回第3轮，重度就恢复到44/54，Macro-MAE从0.254719降到0.212429。单换局部注意力或分类层分别只恢复到31、34张。

融合层把全图和两路局部特征合在一起。它已有预训练权重，却从首轮起按骨干20倍的学习率更新，早停时仍有峰值的约91%。我建议单独试降学习率或冻结。另一个疑点是点标签EMD加反频率权重后，90%轻度、10%重度的MixUp目标反而让纯重度预测损失最低，需另做关闭MixUp的对照。

后来少坤复核了四张中度偏重的原图。低对比早晚轮的F1排名会随判级变化，早期错级误差较低、回退融合层有效这两点在两种新评分口径下都保留了。

[对话《少坤指出诊断停在过拟合等中间现象，要求继续追查形成机制与实现原因》](conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91) · [MixUp原始工作，对输入与标签作凸组合](https://arxiv.org/abs/1710.09412)

延伸阅读　[v1.1.1 NIMA专家配置、逐轮曲线、双best验证及v1.1.2标签修订背景](/semantic/entities/projects/cyanobacteria/classification/overview.md) · [NIMA专家的少数类数据与重度标签复核](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)

[《NIMA场景专家的效果、过拟合与标签影响》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md)
