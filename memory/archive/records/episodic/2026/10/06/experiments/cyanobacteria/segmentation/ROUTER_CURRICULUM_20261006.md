---
type: Research Record
title: "V1两阶段课程学习与收益感知路由"
description: "研究记录：V1两阶段课程学习与收益感知路由；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_CURRICULUM_20261006.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:02:24+08:00"
---

# V1两阶段课程学习与收益感知路由

2026-10-06，按本人“go”执行恢复原方案。仅从dark_shadow、low_contrast、glare_wave三个固定专家中Top-1选择，pooled仅作比较。V1纯增强数据、专家权重、RGB预处理及冻结ImageNet ResNet-18保持与上一版一致，训练512→128→3分类头。

## 具体训练

- 性能监督：三专家逐图前景IoU；最大者为winner，第一名减第二名为Gain_Delta。完全并列按固定专家顺序确定winner。
- 简单样本：在当次训练集合中，每个winner类别分别按正Gain_Delta降序取前50%，向上取整。零差样本不进入第一阶段，但进入第二阶段。这是“赢家优势明确”的可执行代理，不声称已测得视觉难度。
- 收益权重：`w = 1 + 4 * clip(Gain_Delta / P95_train(Gain_Delta), 0, 1)`，范围1～5；分位数仅从当次训练集合计算。训练使用winner交叉熵乘w，再除以该阶段训练样本的平均权重。不是按mini-batch重新归一化。
- 第一阶段：仅简单样本，最多15轮，AdamW lr1e-3、wd1e-4、batch64；cosine衰减到1e-4。
- 第二阶段：继承第一阶段所选权重，在全部训练样本上最多35轮；重置优化器，lr1e-4，cosine衰减到1e-5。类别数、特征和头结构不变。
- 每阶段内部验证以实际路由汇总的前景IoU选轮次，完全同分时以未加权CE破平局，patience8；阶段一恢复其最佳权重再进入阶段二。最终使用阶段二最佳点。
- 固定seed42；每阶段重新设定随机种子42/43，使内部训练与选定轮次重拟合的调度一致。

上述比例、轮次、学习率、beta和分位数是本次事先固定的实现选择，原文没有规定这些数值。不是超参数搜索；本轮也未同时更换骨干或解冻编码器。

## 数据与选模

复用上一版1,674增强视图、186源图、六日期及冻结特征缓存。外层六折每折留出一个日期。在其余五个日期中，按循环顺序取下一个日期作内层验证，用另外四个日期的样本训练。两个阶段分别在内部选择轮数，再重新初始化，用全部五日期按选中的两个轮数重拟合，输出外日期预测。最终部署头的阶段轮数取六折各阶段轮数中位数，四舍五入后在全部开发数据重新训练。

简单样本阈值和收益归一化分别在四日期内部训练、五日期重拟合和最终全量拟合中重新计算，绝不从对应留出日期拟合这些量。所有样本恰好生成一次外折预测；按选中专家已有TN/FP/FN/TP重新汇总前景、背景和两类mIoU。

这是固定专家条件下的路由开发CV。专家选模曾使用这一validation，且此前外折结果已用于改进训练方法，所以不是独立最终测试或expert OOF。机制增强test本轮不读取。此次整体改动包含课程、监督和选模三部分，前后差值不单独归因于其中某一项。

## 代码与运行

- 本地代码：[train_curriculum_router.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_curriculum_router.py?versionId=05659ccf-9125-4617-a985-f9cfb7d85fde)，复用[train_rgb_router.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_rgb_router.py?versionId=3b0e63b3-5a7d-4133-aa08-4826108c7455)的模型、矩阵、指标和部署入口。
- 服务器：`hhu-lab-3090-tsk`，项目根`/home/tsk/projects/cyanobacteria_mae`。
- 本轮代码：`experiments/router-curriculum-code-20261006/`。
- 运行产物：`experiments/router-curriculum-20261006/`，日志为同前缀`.log`。
- 输入矩阵／ImageNet权重：`experiments/router-resnet18-code-20261006/`；特征和旧预测：`experiments/router-resnet18-kl-20261006/`。
- `router.pt`与既有predict入口兼容；六外折头、逐图预测、训练历史、选中轮次和协议一起保存。本轮新目录不覆盖上一版。

## 完成结果

六折和最终头已完成，protocol为success。各折第一／第二阶段选中轮次为9/4、3/1、9/10、6/1、2/15、11/2；最终头为8/3轮。最终全开发集合第一阶段815视图（暗光winner360、弱分离252、反光203），第二阶段1,674视图。三者都来自186源图；这些winner数量不是原增强场景数量。各外折训练样本数与阈值见summary.json，未把全量815视图用于每折。

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| 原KL路由 | 75.11% | 85.00% | 80.05% |
| 两阶段收益路由 | 75.31% | 85.02% | 80.17% |
| pooled独立基线 | 77.91% | 86.77% | 82.34% |
| 逐图fgIoU最佳专家oracle | 80.13% | 88.02% | 84.08% |
| 全局fgIoU最佳三专家oracle | 80.77% | 88.62% | 84.70% |

暗光、弱分离、反光的新路由前景／背景／mIoU分别为77.14/86.66/81.90、74.08/83.63/78.85、74.82/84.75/79.79%。相对旧KL前景变化为+1.46、−0.05、−0.75个百分点。六日期仅两个日期前景改善，不能将总体+0.20点称为稳定提升。

固定平局口径winner准确率从43.67%升至45.28%；平均逐图前景regret由4.31降至3.98个百分点，损失超过5点的图从382减少到356。新路由选择暗光766、弱分离588、反光320张。收益方向有小幅改善，但仍未学会充分兑现专家互补；本轮并不能单独证明骨干或某一训练模块是唯一瓶颈。

下一步建议是在相同课程与监督下微调ResNet-18后层，让特征适应专家选择任务；该建议尚未执行，本轮没有继续扫阈值、换骨干或打开test。当前单次实验同时改变课程、监督及选模，不据此报告单模块因果结论。

完整[结果表](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/report.md?versionId=2a6c2e17-fd7c-4d5d-a14b-2aca5e7e4be0)、[逐折训练与指标](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/summary.json?versionId=714f3f97-fc62-420f-81f3-552c716311a3)、[配置](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-curriculum-20261006/protocol.json?versionId=c7a9df5a-d31a-4c88-94a7-5c550256c83e)已保存。

## 验证

代码语法检查通过；训练时核对缓存图像顺序、512维有限特征、每视图仅一次外折覆盖。三专家和pooled指标从既有混淆计数重算并重现上一版基准。最终router.pt通过既有单图predict入口实际加载，选择暗光专家并生成896²可见区域与掩膜，记录executed_segmentation_experts=1。未改变专家权重，也未执行其他两个分割专家。
