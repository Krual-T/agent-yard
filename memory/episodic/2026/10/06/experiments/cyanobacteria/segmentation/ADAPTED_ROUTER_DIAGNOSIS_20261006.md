---
type: Research Record
title: "路由仍不理想的实证排查"
description: "研究记录：路由仍不理想的实证排查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ADAPTED_ROUTER_DIAGNOSIS_20261006.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# 路由仍不理想的实证排查

2026-10-06。复算现有性能矩阵和三路预测，重放SigLIP及MiT六个外折checkpoint，对比同一checkpoint在五训练日期／一留出日期的表现；另做冻结SigLIP特征的分组对照，独立审查选模代码。没有改动专家、最终test或已有部署权重。

## 判断

当前最明确的问题是训练域到未见日期的泛化落差，而非大模型没有能力拟合winner标签。日期分布变化解释了一部分损失；除此之外，单标签监督没有完整表达三专家的错选代价，损失也集中在少量图像。发现并修复了一个真实选模缺陷：第二阶段不允许保留更好的第一阶段权重。该缺陷的完整折外影响尚未重跑，不能把所有损失归给它。

## 1. 训练能学会，留出日期明显下降

同一份已训练SigLIP外折权重，分别推理训练日期和留出日期：

| 留出日期 | 训练日期winner准确率 | 留出日期winner准确率 | 训练逐图平均regret | 留出逐图平均regret |
| --- | ---: | ---: | ---: | ---: |
| 20250420 | 63.09% | 40.74% | 1.85点 | 8.61点 |
| 20250507 | 90.20% | 36.44% | 0.32点 | 2.98点 |
| 20250514 | 70.39% | 45.14% | 1.16点 | 5.25点 |
| 20250811 | 83.26% | 43.75% | 0.68点 | 4.60点 |
| 20250828 | 99.49% | 46.30% | 0.01点 | 3.13点 |
| 20250910 | 88.07% | 48.44% | 0.27点 | 4.26点 |

训练准确率中位数85.67%，折外拼接44.74%。MiT也有落差，但训练准确率中位数只有61.93%，所以不能把所有骨干统一描述为同样程度的过拟合。SigLIP在训练日期几乎完全正确地预测出部分矩阵中的winner，在未见日期丢失该能力，支持优先处理泛化。

1,674视图只有186源图，按日期分别9、25、16、32、54、50源图。各日期裁剪内人工前景比例中位数约7.0%、6.4%、5.2%、15.1%、83.2%、32.2%，存在明显数据分布变化；这不是只有曝光／反光强度的区别。图像级增强增加扰动，不能等价替代新的独立拍摄内容。

原折外预测重放：SigLIP和MiT均0个选择不一致。因此未发现保存预测或样本对齐故障；此项不等于排除了所有可能的预处理问题。

## 2. 控制对照确认日期差异有影响，但不是全部

固定同一SigLIP预训练特征、768→128→3头、课程、收益权重、两阶段上限和内选模协议。只将整日期分组替换为随机原图分组，保持六折各自原图数量9/25/16/32/54/50与增强视图数量不变。原图的九个视图始终在同一组，未跨train/held泄漏。同一日期的不同源图可分到不同组。

| 划分 | 前景IoU | 背景IoU | mIoU | winner准确率 | 平均regret |
| --- | ---: | ---: | ---: | ---: | ---: |
| 整日期留出 | 75.37% | 84.96% | 80.17% | 45.58% | 4.20点 |
| 混合日期、原图分组 | 76.64% | 85.81% | 81.23% | 48.81% | 3.49点 |

前景相差1.27点，说明日期分布变化是实际因素。混合日期仍没有超过pooled77.91/86.77/82.34%，不能把日期差异当作唯一原因。此单seed对照使用修复前协议，供定位原因；混合日期结果不能替代正式未见日期评估，同航次邻近图片仍可能相关。

## 3. 不是只有近似并列样本难分

全部1,674图中，前两专家差小于1点的526张；前两专家差至少5点的592张。SigLIP在后者仍选错249张（42.06%），这些错误有实际代价，不能以“专家效果太接近”解释掉。

SigLIP有388张相对最佳专家损失超过5点。其中只有35张的top2 gap小于1点；另外353张不能归为前两名几乎并列。131张高代价错选的最大softmax输出至少0.8，因此不能简单用“只在高置信时切换”解决。

一个具体案例：`DJI_20250828093513_0051_V__low_contrast_strong.jpg`，三专家前景IoU暗光12.05%、弱分离74.79%、反光16.77%，路由却以约99.8%的softmax输出选择暗光。它不是无关紧要的winner翻转。

## 4. 监督缺口存在，但不应夸大为唯一主因

当前winner加权CE用top1−top2决定整张图的权重。同一图上，只要p(winner)相同，CE无法区分剩余概率落在表现接近的第二名还是很差的第三名。

真实例子`DJI_20250910093146_0013_V__glare_wave_strong.jpg`：暗光97.87%、反光96.83%、弱分离38.97%。top2 gap只有1.04点，整图训练权重较低，但错选弱分离会损失58.90点。全矩阵有105张“top2差不足1点、第三名落后超过5点”的图。

候选修法是监督三专家完整相对代价，例如`sum_k p_k * (max(q)-q_k)`，或收益加权的两两排序，而不是再将绝对IoU归一化为近均匀软标签。该方向尚未训练，不能承诺单靠换loss解决泛化；它优化逐图代价，也不自动等价于全局聚合IoU。

## 5. 已修复的跨阶段选模缺陷

旧代码第二阶段best从负无穷开始，不评估epoch0，且最终轮数强制至少1。于是精调后全部checkpoint都不如阶段一时，仍会交付一个退化版本。原历史中SigLIP3/6、MiT4/6、ResNet课程4/6折，第二阶段最佳内部fg低于第一阶段。SigLIP阶段一／二推理精度路径不同，因此修复时将epoch0放到与第二阶段相同BF16路径上比较，而不是直接混用旧指标。

本轮修改train_adapted_router.py和train_curriculum_router.py：第二阶段继承点作为epoch0参加同一指标选择，支持选中0轮、重拟合跳过第二阶段、最终轮数中位数为0。这里保留的是路由器阶段一checkpoint，始终只选三个专家，不是引入pooled回退。

真实回归：SigLIP outer20250514／inner20250811，修复后选8+0轮；验证epoch0优于后续精调。按8+0轮重新拟合相同训练子集后，头和编码器state_dict与恢复的checkpoint逐值完全一致。未重训完整六外折或替换既有正式router.pt，因此75.78%仍是修复前成绩。

## 错误集中位置与行动顺序

使用全局fg最优三专家oracle的`TP-rho*Union`差做精确非负贡献分解。SigLIP损失最大的100视图（5.97%）占总oracle差额61.09%；前10源图占38.18%。如果事后将这100图改为对应oracle选择，整体变为78.78/87.27/83.02%，说明排查高代价病例有明确价值。这是带真值的反事实定位，绝不是已经学会的可部署规则。

建议顺序：先用修复后的相同SigLIP协议完整重跑，量化选模缺陷代价；后续停止扩骨干，优先改善独立源图覆盖与高代价选择监督。可先利用现有V1 train的821源图／7389三场景视图做路由场景表征预训练，再用186源图的矩阵学习专家选择；这属于待试的泛化改进，不将场景类别当最终winner。若进一步把V1 train扩为性能监督矩阵，需要按源图／日期生成未见样本的专家评价，不能直接把专家在自己训练图上的分数当作可靠未见分布监督；严格交叉生成时，初始化模型也不能预先见过相应留出源图。

证据：[矩阵与错误分解](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/diagnosis.json?versionId=1d7ddfc6-a90b-450f-b32f-148cd35c2e78)、[SigLIP重放](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/siglip-replay.json?versionId=f1f56e0e-db5f-4afa-b66d-28360288d72f)、[MiT重放](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/mit-replay.json?versionId=965dd091-6c40-458a-a431-39c5093bc922)、[分组对照](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/split_probe.json?versionId=e534dfca-1183-4121-a0b3-63c59ee8b5ea)、[epoch0真实回归](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-adapted-diagnosis-20261006/epoch0_regression.json?versionId=0aa5a498-085f-45c1-b911-70468ec65418)。诊断代码为diagnose_adapted_router.py；只读重放与分组probe产物在服务器experiments/router-{siglip2,mit}-diagnosis-20261006、router-split-probe-20261006；修复验证在router-selection-fix-code-20261006，原训练快照和权重保留。
