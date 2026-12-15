---
type: ResearchReport
title: 分类专家路由相关工作与改进方案
description: 蓝藻分类路由的三种子配对实验中，相对代价监督比效用 MSE 均有小幅收益。多数错误仍由三个专家共同造成，加入 pooled 通用模型能提高理论上限，实际路由收益尚待验证。
tags:
- cyanobacteria
- classification
- routing
- mixture-of-experts
- literature-review
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/expert-routing.md
  title: 分类专家路由相关工作与改进方案（重写前全文）
- resource: "https://arxiv.org/html/1703.08119"
  title: "Dodge与Karam，Quality Resilient Deep Neural Networks，2017；分退化专家、分组权重监督与hard／soft mixture原文"
- resource: "https://doi.org/10.1109/TIP.2018.2855966"
  title: "Dodge与Karam，Quality Robust Mixtures of Deep Neural Networks，IEEE TIP 2018，MixQualNet"
- resource: "https://arxiv.org/html/1811.00217"
  title: "Cruz等，META-DES.Oracle，Information Fusion 2017；2018年上传的公开全文"
- resource: "https://cs.nyu.edu/~mohri/pub/tdef.pdf"
  title: "Mao等，Two-Stage Learning to Defer with Multiple Experts，NeurIPS 2023"
- resource: "https://arxiv.org/html/2604.27723"
  title: "Cortes等，Optimized Deferral for Imbalanced Settings，ICML 2026；MILD正文及图像专家构造附录"
- resource: "https://proceedings.mlr.press/v306/cortes26b.html"
  title: "MILD的ICML 2026正式出版记录"
- resource: "https://proceedings.mlr.press/v206/verma23a.html"
  title: "Verma等，Learning to Defer to Multiple Experts，AISTATS 2023；一致损失、置信校准和图像分类实验"
- resource: "https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/"
  title: "Wang等，RIDE，ICLR 2021；作者项目页与官方代码入口"
- resource: "https://deslib.readthedocs.io/en/latest/modules/des/meta_des.html"
  title: "DESlib官方META-DES实现文档；该实现对应META-DES系列，不等同完整META-DES.Oracle"
- resource: "https://github.com/rajevv/Multi_L2D"
  title: "AISTATS 2023官方Multi_L2D"
- resource: "https://github.com/frank-xwang/RIDE-LongTailRecognition"
  title: "RIDE官方实现"
---

# 分类专家路由相关工作与改进方案

蓝藻五级分类的旧训练矩阵中，79.17% 的图片上三个专家错级代价相同。这些图能帮助学习绝对表现，却没有提供专家排序信息。原路由器全量训练时 MSE 持续下降，验证表现很早就达到最佳。少坤因此选了相对代价监督做对照。

### 把监督集中到选错专家有代价的图片上

对专家 `j`，令 `C_j = |预测等级 − 真值| / 4`，`r_j = max_k C_k − C_j`。路由器输出 `q = softmax(gate(x))`，损失为 `−α_y Σ_j r_j log q_j`，沿用类别权重 `α_y`。全体同分时损失为零，较好的专家按相对优势获得权重，并列者都能保留。若把 `r` 归一化为软标签，还要把样本损失乘回 `Σr_j`。各专家减去的共同项相同，因此最大化期望相对收益与最小化期望加权错级代价的排序一致。Macro-F1 仍需单独评估。

这是我为项目设计的简化目标。MILD 原式采用 `r_j = Σ_{k≠j} C_k` 和专家相关的 margin，适合检查少数专长专家被系统性忽略的情况。用 v1.1.2 标签重建训练、验证代价矩阵后，固定专家、384 特征、路由头结构和预算，三个种子的相对代价方案都比重新训练的 MSE 基线略好。

### 哪些改动值得继续比较

按已知场景选同名专家，重计分后的 F1 接近旧路由，Macro-MAE 更低。MixQualNet 发现同一退化条件下逐图最优权重波动大，因而按退化类型和强度共享权重。可在外层训练集内部留出校准样本求组权重，检验这种监督能否泛化到混合退化。

pooled 答对了部分三专家全错的图，三模型和四模型等权融合却都弱于 pooled。值得把它单独加入第四候选，仍由 RGB 路由器选一个模型执行。场景组监督和四候选路由均待实验。比较时看 Macro-MAE、Macro-F1、跨至少两级的错误、选错专家多付出的代价及推理开销。九个变体按来源和日期成组处理，最终方案另用未参与开发的测试集确认。NIMA 采用分布预测和 EMD，需要重算专家上限。

延伸阅读　[v1.1.2标签下冻结特征路由的相对代价对照](/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md) · [20号冻结权重的失效分析、v1.1.2重计分、概率融合与四候选上限](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md)

[《分类专家路由相关工作与改进方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/expert-routing.md)
