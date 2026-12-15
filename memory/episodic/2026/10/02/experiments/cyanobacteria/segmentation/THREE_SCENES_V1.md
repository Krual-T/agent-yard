---
type: Research Record
title: 三场景完整训练数据集与专家训练
description: 少坤决定直接用完整 V1 数据训练三位蓝藻分割专家，并指定全场景混合模型为主要对照。三位专家在原图验证集上的全局前景 IoU 都低于混合模型，逐图表现则有互补空间。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md
  title: 三场景完整训练数据集与专家训练（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/THREE_SCENES_V1.md"
  title: "三场景完整训练数据集与专家训练 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-heldout-20261003/report.md?versionId=8513cbd2-8f6f-4fe0-a195-87bed3784dd4"
  title: "完整矩阵"
---

# 三场景完整训练数据集与专家训练

10月2日，少坤要求从成像困难出发选三个场景，直接做完整数据集、训练专家。此前的8轮小试停下，已有权重保留。样图逼真程度和小试增益不再决定是否开训。

### 三种成像困难怎么模拟

- `dark_shadow` 在线性 RGB 上降低曝光，弱、中、强分别为 −0.5、−1.0、−1.5 EV，平滑阴影幅度为0.15、0.30、0.45。
- `low_contrast` 将线性 RGB 相对通道均值的差异缩至0.8、0.6、0.4倍。
- `glare_wave` 在椭圆区域叠加随机反射纹理，白光混合系数上限为0.12、0.25、0.40。位置独立于真值，像素不移位，模拟的是局部遮扰，未做水面反射标定。

V1 的1,200张原图按拍摄日期整组划分，训练、验证、测试各占17、6、6个日期，共821、186、193张。验证和测试日期预先指定。每位专家用821张原图和本场景2,463张增强图。增强图最长边1,996像素，JPEG质量95，掩膜仅做最近邻缩放。三位专家都从 E0 权重和新优化器起步，用 MiT-B3 DeepLabV3+，只做896裁剪和翻转，按原图验证集前景 IoU 选模，最多60轮，连续12轮无改善早停。

### 为什么补训混合模型

当晚三位专家训练完成。相对 E0，三者精确率提高、召回率下降，漏检增多。少坤提出，评价专家系统应与学过全部场景的通用模型比较。于是只用 V1，将原图去重后与7,389张增强图合并，23:07启动补训。混合模型每轮8,210张，约为单专家的2.5倍，原图占10%，专家为25%。

10月3日混合模型完成45轮，最佳第33轮。原图验证集全局前景 IoU 为混合78.4293%、暗光77.6239%、低对比77.5013%、反光77.5991%、E0 78.4658%。按逐图等权均值，混合最高，为0.619595。借助真值从五模型逐图挑选可达0.657439，差3.78个百分点，实际 MAE 路由能取得多少仍未知。

这186张验证原图全来自 V 相机，且没有整图纯负样本，难以判断 W 相机泛化和纯净水面误报。测试图在次日另做固定场景交叉评测时已使用。

延伸阅读　[V1 四模型 × 三场景评测](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md)

[《三场景完整训练数据集与专家训练》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md)
