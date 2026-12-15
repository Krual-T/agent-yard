---
type: Research Record
title: 三场景专家差异、混合优势与下一步
description: 旧版 V1 完整 epoch 实验中，混合模型覆盖更多外观变化，三位专家仍各有逐图贡献。低对比专家继续训练时拟合改善、验证表现停滞，优先值得检验的是收益路由和泛化问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/diagnosis.md
  title: 三场景专家差异、混合优势与下一步（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/results-epoch-20261004/diagnosis.md"
  title: "三场景专家差异、混合优势与下一步 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/pool_ablation.md?versionId=2b5808fe-c3c7-4435-bdb8-91cd56fb2955"
  title: "候选池删除对照"
---

# 三场景专家差异、混合优势与下一步

## 混合模型强在哪里

旧版纯增强实验的四个模型都来自821张训练照片。每位专家看每图三档，共2,463张；混合模型看全部九种组合，共7,389张。它多见了外观变化，拍摄内容和语义标注量相同。保留这个完整并集，才能回答专家加路由是否值得。

到最佳权重为止，混合模型累计输入51,723张，暗光、反光各64,038张，低对比2,463张。训练量没有严格配平。暗光用 −0.5／−1／−1.5 EV 加平滑阴影，未加传感器噪声；低对比按0.8／0.6／0.4压缩相对均值的偏差。两者保留相同结构，混合训练可能共享这些线索。反光波纹额外破坏局部纹理和边界，可能更容易形成专长。

## 专家还有多少独立价值

三专家全局前景 IoU 的 oracle 为80.42%。依次单独删除暗光、低对比、反光，降至78.89%、78.93%、78.21%。加入混合模型后，删去前两者仍分别损失0.43、0.61个百分点。暗光与低对比逐图 IoU 相关性高达0.938，但相对混合的收益相关性只有0.410，低于暗光与反光的0.440。共同难图会抬高原始分数的相关性，像素错误位置还没比较。

低对比第1至13轮训练损失从0.8031降至0.5492，验证损失从0.3487升至0.4349。前景 IoU 第1轮76.5197%，第12轮仍有76.5174%，第13轮降至76.1730%。继续加轮数的理由很弱，更值得检查微调强度和过拟合。

我建议先学逐图错选代价，按源图和日期分组，比较实际路由、oracle 与混合基线。混合加反光两模型的 oracle 已达80.23%，可作简化对照。若要把互补归因于场景分工，还需同架构不同种子的普通模型池。这次只分析既有预测和训练历史，未重训或推理 test。

[《三场景专家差异、混合优势与下一步》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/diagnosis.md)
