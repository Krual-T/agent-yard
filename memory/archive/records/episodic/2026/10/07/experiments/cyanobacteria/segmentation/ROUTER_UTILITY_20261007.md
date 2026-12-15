---
type: Research Record
title: "路由像素收益监督对照"
description: "研究记录：路由像素收益监督对照；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_UTILITY_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:06:47+08:00"
---

# 路由像素收益监督对照

本轮由用户“go”授权，检验改变监督定义能否提高实际路由的汇总前景IoU。仅改变第二阶段监督，不同时更换骨干、增强数据或训练划分。

## 实验协议

- V1纯增强train 7,389张、validation 1,674张、test 1,737张；原图不入本轮训练评测，不做K折。
- 三个专家固定，pooled仅作为混合通用模型基线。路由从公共阶段一第5轮checkpoint开始，和已完成的low_lr对照一致。
- 第二阶段pairwise的质量由逐图前景IoU改成`(TP−λ×FP)/802816`。λ=0.940567313775123，取旧low_lr由validation选中第12轮在完整train上的汇总前景IoU，训练期间固定，不从test定参。
- 对同一图，GT前景数固定，汇总IoU可写成`sum(TP)/(sum(GT)+sum(FP))`，因此这种收益能表达误报对汇总IoU的影响。固定λ只是近似对齐，不能将真值选择的收益当作路由已学会的收益。
- SigLIP末端学习率1e-6、头1e-4，AdamW wd1e-4，seed43，有效batch64／microbatch8，12轮无早停，保留原35轮cosine日程。
- 每轮完整train与validation监控。用validation汇总前景IoU选模，原fg-winner CE只用于精确同分时破并列，epoch0可保留。
- 完成后用RGB重新评测validation并核对cached逐图选择，再评测test；test不用于选epoch。test此前已用于探索性失败分析，不能称完全未参与开发。
- 同时报告前景IoU、背景IoU、mIoU、前景召回／精度、稀疏图（GT覆盖>0且≤10%）召回、空前景FP、面积占比MAE与偏差。面积指标是896² ROI像素占比，不是地理物理面积。

## 验证与产物

已有pairwise／cost CE／课程／fit回归通过。新目标GPU小试已通过：与旧对照相同batch下epoch0逐logit完全一致，单轮真实反传与末端参数更新正常。首次小试最后一个batch为1张，BF16 logit与对照batch8微差，已用validation前16张保持batch形状一致；正式验证未放宽。

新增CPU检查通过负utility／空前景FP梯度、实际fit的监督override和train-only归一化、原fg CE及破同分、稀疏召回与面积误差。2026-10-07 23:05正式启动，PID3950453；完整validation的epoch0逐logit核对通过，起点前景IoU77.34130%。

远端项目：`/home/tsk/projects/cyanobacteria_mae`。

- 代码快照：`experiments/router-utility-code-20261007/`。
- 公共起点：`experiments/router-diagnostic-full-20261007/common/common.pt`。
- 旧对照：`experiments/router-diagnostic-full-20261007/low_lr/`。
- 正式输出：`experiments/router-utility-20261007/`，外层日志同名加`-pipeline.log`。
- GPU小试：`experiments/router-utility-smoke-20261007-batch8/`。

## 结果

12轮训练、完整RGB validation复评及cached逐图选择核对、完整test评测全部完成，pipeline success。validation选择stage2 epoch0，因此本轮最终模型就是公共阶段一模型，不能把其成绩归因于新监督学到了收益。旧low_lr仍保留，不替换。

| 数据 | 模型 | 前景IoU | 背景IoU | mIoU |
| --- | --- | ---: | ---: | ---: |
| validation | 本轮选模（5+0） | 77.34130% | 86.42635% | 81.88383% |
| validation | 旧low_lr（5+12） | 77.54412% | 86.54758% | 82.04585% |
| test | 本轮选模（5+0） | 75.32296% | 84.49241% | 79.90768% |
| test | 旧low_lr（5+12） | 75.71949% | 84.76899% | 80.24424% |
| test | pooled混合通用模型 | 73.07493% | 82.56044% | 77.81769% |
| test | 全局前景oracle | 80.96183% | 88.52829% | 84.74506% |

本轮选模比旧low_lr test前景低0.39653点，mIoU低0.33656点。每张图都选前景 IoU 最高的专家，并在并列时采用最优选择，汇总前景 IoU 为78.22305%；全局前景最优为80.96183%。表中oracle的背景／mIoU是相同选择下的结果，不是这两项指标的独立最优。

测试集每场景579张，以下各格为前景／背景／mIoU：

| 场景 | 本轮选模 | 旧low_lr | pooled |
| --- | --- | --- | --- |
| 暗光 | 77.46／86.26／81.86% | 77.68／86.40／82.04% | 74.64／83.74／79.19% |
| 弱对比 | 72.65／82.20／77.43% | 72.97／82.41／77.69% | 71.28／81.11／76.20% |
| 反光 | 76.02／85.01／80.52% | 76.68／85.50／81.09% | 73.36／82.84／78.10% |

没有发现误报下降但漏检增加的隐藏交换；本轮选模整体误报和漏检均多于旧low_lr：

| test辅助指标 | 本轮选模 | 旧low_lr |
| --- | ---: | ---: |
| 总FP像素 | 78,667,857 | 76,940,898 |
| 总FN像素 | 68,108,273 | 67,057,393 |
| 前景精度 | 85.06% | 85.37% |
| 前景召回 | 86.80% | 87.01% |
| 稀疏图召回（495图） | 65.44% | 65.51% |
| 稀疏图FP像素 | 58,950,589 | 57,243,286 |
| 空前景FP像素（396图） | 2,561,263 | 2,435,309 |
| 像素面积占比MAE | 9.5783点 | 9.3565点 |
| 像素面积占比偏差 | +0.7572点 | +0.7088点 |

同一utility目标的完整train评估loss从0.15570降至0.08163（−47.57%），validation从0.60896升至0.78487（+28.89%）；validation前景IoU从起点77.34130%降至末轮77.20377%，12个新epoch全部未超过起点。这支持本次设置下的泛化失败，不能推导成像素收益监督在其他数据或训练方法下必然无效。

精确JSON在本地`results-router-utility-20261007/`，曲线在`tmp/router-utility-20261007/learning_curves.png`；远端保留所有epoch逐图结果、起点／最佳／末轮checkpoint。代码阶段提交`5cea69f`。

## 监督差异诊断

读取既有train／validation性能矩阵，以相同固定λ计算真值utility排序：

| 项目 | train | validation |
| --- | ---: | ---: |
| 图像数 | 7,389 | 1,674 |
| 相对固定argmax前景IoU改变赢家 | 398（5.39%） | 225（13.44%） |
| utility赢家严格不是前景IoU最高者 | 197（2.67%） | 200（11.95%） |
| 有前景图 | 6,084 | 1,638 |
| 同名场景专家属于utility最优（有前景） | 4,596（75.54%） | 799（48.78%） |
| 同名场景专家属于fgIoU最优（有前景） | 4,670（76.76%） | 870（53.11%） |

赢家按专家顺序dark_shadow／low_contrast／glare_wave破并列；严格冲突容差1e-12；同场景最优允许并列。新监督同时改变pairwise权重，因此不能把赢家改变比例等同于梯度改变比例。这里支持的判断是：目标修改后，训练数据仍然更强地把场景和最佳专家绑定，验证数据上的这种对应明显更弱；仅改损失没有消除这一差异。未据此唯一归因于日期变化、训练内专家拟合或图像特征不足。

下一步建议转向训练监督覆盖：固定三专家，使用既有V1 train源图和三场景配方重新采样增强，先统计同场景内部是否产生足够的不同赢家及高代价错选样本，再决定补充路由训练。新视图不等于新独立源图，不能保证消除日期变化；不动val/test，不恢复K折，不同时换骨干。此后续尚未生成数据或启动训练。
