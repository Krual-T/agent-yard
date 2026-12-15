---
type: ExperimentReport
title: NIMA水华路由：期望遗憾、采样和软融合的配对实验
description: NIMA 路由的18组冻结头对照中，单换期望遗憾损失几乎打平，偏向高分差图抽样后重度召回有所提升。两份正式权重直接做三专家软融合都降低了 F1，这轮保留单专家 Top-1。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md
  title: NIMA水华路由：期望遗憾、采样和软融合的配对实验（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/audit.json"
  title: "NumPy独立重放18个选中头，核对正式评分，补充v1.1.3、反光专家独有正确和重度来源差异"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/fusion.json"
  title: "两个正式checkpoint的软融合、等权、场景内置乱与硬选择"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/diagnostics.json"
  title: "骨干合成场景线性探针、固定状态逐样本logit梯度与采样权重"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/geometry.json"
  title: "90个不同训练来源镜像与旋转后的冻结专家概率、排序与路由代价"
- resource: "https://arxiv.org/abs/2502.14786"
  title: "SigLIP 2原论文的预训练配方及迁移范围"
---

# NIMA水华路由：期望遗憾、采样和软融合的配对实验

### 路由训练该把精力放在哪些图上

v1.1.1 的19,152个训练变体中，13,037个的专家分差小于0.01，506个完全同分。正式默认路由在开发集上未按类别加权的 EMD 遗憾，有89.64%集中在分差最高的四分之一。这里的遗憾是选中专家比逐图最佳专家多付出的代价，和最终五级 F1 衡量的结果不同。

我固定三位专家和 SigLIP2 的768维特征，用同一 `FrozenGate` 比较六种损失与采样组合。每组用42／43／44三个种子训练12轮，同种子初始化相同，按验证 Macro-MAE 选模。训练、验证各有2,128和710个独立原图来源。实验只训练路由头，未加入几何增强或正式配方的末端解冻。

自然抽样下，从 MSE 换成 Expected Regret，平均 Macro-F1 从78.31%到78.29%，Macro-MAE 从0.20365到0.20387。把最高分差四分之一的期望抽取比例提高到65%，配合 Expected Regret 后，重度召回从自然 MSE 的88.68%升到90.53%，Macro-MAE 降至0.20064，F1 为78.20%。加抽样概率校正后分别为90.33%、0.20072、78.34%。按 v1.1.3 标签重算沿用同一批预测，未重新选模。

### 为什么保留硬选择

默认权重用 Top-1 时 F1 为77.63%，将路由 logits 按温度1做 softmax 后平均三位专家的等级概率，F1 降至77.28%，重度召回从85.80%降至80.86%。等权融合只有75.47%。另一份 F1 最佳权重也从77.97%降至77.70%。融合还要每图运行三位专家。专门训练并校准融合权重的效果尚未测过。

冻结特征上的线性探针能认出94.68%的合成退化场景，但正式路由在203张只有反光专家答对的图里只选中17张。评价新特征时，值得直接数救回多少、又改错多少。另抽90图做镜像和旋转，最低 EMD 专家分别改变6次和8次，个别图沿用原赢家的额外 EMD 达0.118和0.084。几何增强若沿用原监督，需要检查这些高代价样本。

[现场记录《骨干合成场景线性探针、固定状态逐样本logit梯度与采样权重》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/diagnostics.json) · [现场记录《NumPy独立重放18个选中头，核对正式评分，补充v1.1.3、反光专家独有正确和重度来源差异》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-regret-diagnostic-20261122-7VXOxG/audit.json)

延伸阅读　[NIMA水华路由：按退化场景直连专家](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) · [正式NIMA路由数据分割、权重、监督、专家分差与开发验证基线](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)

[《NIMA水华路由：期望遗憾、采样和软融合的配对实验》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md)
