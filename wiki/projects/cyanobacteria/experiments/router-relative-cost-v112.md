---
type: ExperimentReport
title: v1.1.2标签下冻结特征路由的相对代价对照
description: 三组配对种子均改善：F1由70.33%到70.91%，Macro-MAE由0.20743到0.20566；六次40轮CPU训练合计4分19秒
status: draft
tags: [cyanobacteria, classification, routing, relative-cost, experiment]
generated:
  by: agent:jarvis
  at: '2026-11-22T02:16:16+08:00'
sources:
  - resource: conversation://codex/01a1ff1e-1dd5-7561-a6eb-64303290f802
    title: 本人要求先试相对代价监督，并询问路由训练耗时
    author: human:tang-shaokun
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/formal/run_manifest.json
    title: 正式运行配方、来源版本、标签分布、开始结束时间及成功状态
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/formal/comparison.json
    title: 六次冻结头训练的双best、逐场景指标和三种子汇总
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/independent_audit.json
    title: 独立重读76680条预测，复算F1、Macro-MAE和误选数；核对配对初始化及完整轮checkpoint
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/scripts/compare_frozen_router_losses.py
    title: R740提交be7f8b85cf106eb043f47193535cf8cf5ca0ea66；冻结特征对照入口
  - resource: ../../../research/cyanobacteria/classification/routing/related-work-and-remedies.md
    title: 相对代价目标的推导与相关论文
  - resource: ../../../research/cyanobacteria/classification/routing/version-and-gain-analysis.md
    title: 20号原路由、pooled与固定三专家选择上限的冻结预测诊断
---

# v1.1.2标签下冻结特征路由的相对代价对照

**相对代价监督带来小幅、方向一致的收益：按验证Macro-MAE选模，三组种子的平均F1从70.3318%提高到70.9141%，增加0.5822个百分点；Macro-MAE从0.207433降到0.205657，下降约0.86%。六次40轮训练合计258.74秒，每轮约1.08秒，全程使用CPU。**

2026年11月22日本人要求先试[调研方案](../../../research/cyanobacteria/classification/routing/related-work-and-remedies.md)中的相对代价监督。本轮冻结20号的三个专家及SigLIP2特征，只训练小路由头；重新训练同条件MSE作为配对参照。未增加专家候选。

## 配方与数据

- 专家权重沿用v1.1；训练与验证标签统一替换为冻结v1.1.2。训练2128来源／19152变体、验证710来源／6390变体，来源与日期继续隔离，每来源九变体。相对20号标签，训练更新299来源，验证更新128来源。
- 直接复用20号保存的`siglip_features.pt`，形状`25542×768`，逐图ID顺序与专家矩阵一致。路由输入为原预训练SigLIP2的384整图特征。本轮没有图像特征提取或专家推理。
- 头结构为`768→128→3`，ReLU、Dropout0.2，共98819个参数。种子42复用20号保存的初始头；43、44重新初始化头。同一种子的两种损失具有完全相同的初始参数和逐轮数据顺序。
- 两种损失均训练40完整轮，全量训练变体，每batch64；AdamW，学习率1e-3余弦降至1e-4，weight decay1e-4，梯度裁剪1。骨干始终冻结，没有分阶段预热或早停。每种损失、每个种子均从新优化器开始。
- 类别权重由训练集唯一来源计算，再归一至训练行平均权重1。五级训练来源为`[393,343,927,406,59]`，验证来源为`[122,138,313,117,20]`。
- 主选模指标为验证Macro-MAE最小；另外独立保存Macro-F1最大权重。测试集未读取。

对第j位专家，`C_j=abs(pred_j-y)/4`，`U_j=1-C_j`。MSE沿用现有实现；新目标为：

```text
r_j = U_j − min_k U_k = max_k C_k − C_j
L_relative = mean_i [−α_y Σ_j r_j log softmax(logits)_j]
```

并列较好专家保留权重，所有代价相同的样本没有相对排序梯度。v1.1.2训练标签下有3915张变体的专家代价存在差异，占20.44%；其余变体仍进入两种方法相同的训练顺序。

## 主结果：统一按Macro-MAE选模

| 种子 | MSE F1↑ | 相对代价 F1↑ | F1变化（百分点） | MSE Macro-MAE↓ | 相对代价 Macro-MAE↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 70.3503% | 71.0395% | +0.6892 | 0.208187 | 0.207261 |
| 43 | 70.1593% | 70.6732% | +0.5139 | 0.207526 | 0.204754 |
| 44 | 70.4859% | 71.0294% | +0.5435 | 0.206587 | 0.204955 |
| 均值 | 70.3318% | 70.9141% | +0.5822 | 0.207433 | 0.205657 |
| 种子间标准差 | 0.1641个百分点 | 0.2087个百分点 | — | 0.000804 | 0.001393 |

MSE三组最优轮次为9／13／13，相对代价为14／5／12。平均准确率由74.5123%到74.8357%；普通平均路由regret由0.071674到0.069431级。regret为所选专家的绝对错级距离减去该图可选专家的最小距离。

分场景汇总显示：相对代价的平均F1在三个场景均提高；Macro-MAE的主要改善在反光，低对比略有改善，暗光略升。

| 场景 | MSE F1 | 相对代价 F1 | MSE Macro-MAE | 相对代价 Macro-MAE |
| --- | ---: | ---: | ---: | ---: |
| 暗光 | 70.6139% | 70.9360% | 0.188390 | 0.190173 |
| 低对比 | 71.6296% | 72.2542% | 0.222623 | 0.221365 |
| 反光浪纹 | 69.6568% | 70.4688% | 0.211287 | 0.205432 |

## 独立按F1选模的补充结果

| 冻结头目标 | 三种子平均F1↑ | 对应平均Macro-MAE↓ |
| --- | ---: | ---: |
| MSE | 70.5356% | 0.212982 |
| 相对代价 | 71.4495% | 0.209576 |

这些指标来自各自的F1最佳权重，选中轮次分别为MSE的10／5／13和相对代价的27／22／19。与主表分别比较，保留选模目标对应的取舍。

## 判断与适用范围

三组配对对照均改善F1和Macro-MAE，支持保留相对代价作为后续路由目标候选。本轮收益约半个百分点；同批冻结预测中的pooled参照为F1 71.0120%、Macro-MAE0.193678，继续保留作为整体性能参照，原数据见[诊断报告](../../../research/cyanobacteria/classification/routing/version-and-gain-analysis.md#33-同一批旧预测按v112冻结标签重计分)。

本轮MSE与相对代价只改变损失。此前20号原路由包含末两块解冻且使用旧标签训练，和本轮之间还存在监督标签、冻结方式及预算变化。损失贡献以本页的配对对照判断。NIMA专家使用另一套预测与代价，需要另行验证该目标。

三个种子反映头初始化及训练随机性的波动，验证集仍是同一批开发数据；每来源九变体有关联。此处记录开发验证收益，后续最终方案再用独立测试确认。

## 执行与验证

代码在R740独立工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-router-relative-cost`开发，分支`user/tangshaokun/classification-router-relative-cost`，提交`be7f8b85cf106eb043f47193535cf8cf5ca0ea66`已快进合入R740本地main，原标注工作区改动保留。运行启动时源码干净；PyTorch为2.5.1+cu121，CPU四线程，GPU保持原有任务。

180项CPU回归通过，6项可选GPU测试未选；修改文件Ruff及diff检查通过。真实缓存两轮短测成功后，正式任务于02:09:18开始、02:13:42结束。两种损失、三个种子共240轮，训练、逐轮验证与保存合计258.74秒；含加载与最终导出约263.45秒。

正式训练对每份双best新建头并严格重载，指标复现。随后独立读取十二份逐图预测，共76680条，核对v1.1.2标签、来源、日期、所选专家输出，使用独立混淆矩阵复算F1、Macro-MAE与误选数；所有结果一致。六份last均为完整第40轮，三组配对初始化逐参数一致，种子42与原始保存头一致。

运行根为`/data1/tsk/cyanobacteria_mae/classification-router-relative-cost-v112-20261122/`。`inputs/`保存复用缓存，`smoke/`与`formal/`分离；正式逐轮CSV、双best、last及预测位于`formal/<seed>/<objective>/`，汇总为`formal/comparison.json`。完整轮状态有保存，本入口不提供续训功能；需要重复时使用新的输出目录。

训练进程已结束，工作树干净且无进程以其为当前目录；Docker daemon权限限制使容器挂载核验未完成，因此保留该工作树和分支，未强制删除。
