---
type: ExperimentReport
title: NIMA水华路由：按退化场景直连专家
description: 冻结 SigLIP2 特征识别退化场景后直连同名专家，在6,390个开发变体上取得79.49% Macro-F1、93.83%重度召回。场景全认对也只多约0.22个百分点 F1，更大的改进空间在于识别哪些图值得换专家。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md
  title: NIMA水华路由：按退化场景直连专家（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-scene-route-20261122-zgNtC3/scene_probe_route_results.json"
  title: "训练日期拟合的场景探针、正式路由、已知场景27种查表、按日期重抽与独有正确样本分解"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-scene-route-20261122-zgNtC3/expert_scene_table.csv"
  title: "三位专家在三个训练与验证场景的五级F1、重度支持数、EMD胜数与均值"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-scene-route-20261122-zgNtC3/expert_scene_glare.json"
  title: "反光场景逐图与固定对手EMD差、胜率和日期重抽区间"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-calibration-20261122-68v7yI/confidence_margin_results.json"
  title: "暗光客场胜票交集、三专家校准、384张可救图的置信度与尝试换专家的净收益；脚本在同目录"
- resource: "https://proceedings.mlr.press/v70/guo17a.html"
  title: "Guo等关于现代神经网络的置信度校准与单参数温度缩放"
---

# NIMA水华路由：按退化场景直连专家

### 每张图只运行一位专家时，场景直连是强基线

在 NIMA v1.1.1 的37个训练日上，用冻结 SigLIP2 的768维特征拟合三类岭回归探针。预测暗光、反光或低对比后，直接调用同名专家。25个开发日的6,390个合成变体中，场景识别正确6,050个，准确率94.68%。

| 选法 | Macro-F1 | Macro-MAE | 重度命中 |
|---|---:|---:|---:|
| pooled 单模型 | 77.79% | 0.22505 | 125/162 |
| 正式默认路由 | 77.63% | 0.21097 | 139/162 |
| 探针直连 | 79.49% | 0.18941 | 152/162 |
| 已知合成场景直连 | 79.70% | 0.18464 | 153/162 |
| 借助真值逐图选最低 EMD | 85.97% | 0.12648 | 155/162 |

探针比默认路由净多答对88个变体。按日期配对重抽，包含全部五级的样本中 F1 增益95%区间为+0.68至+5.23个百分点。重度只有两天18张原图，按来源计7张改善、10张持平、1张退步。自然混合退化尚未验证。

### 哪些图值得换专家

340张场景误判图即使全部改回真实场景，也只净多答对9张。另有384个变体是同名专家错、至少一位其他专家对，其中重度仅2个。正式默认路由漏掉186个只有反光专家答对的变体，125个来自暗光或低对比场景。

反光图上，反光专家的 F1 在训练集落后暗光专家0.68个百分点，验证集却领先2.43个百分点。暗光专家在验证反光图上仍拿到52.03%的最低 EMD 胜票，但其中86.22%同时满足三位都答对、前两名分差小于0.01。看胜票容易忽略真正拉开差距的难图。

384个可救变体里，同名专家有209次错误预测的置信度仍达0.90。试着在同名专家低于0.80时换给置信度至少0.90的最自信替代者，救回81张又改错76张，还要运行多位专家。后续衡量改选价值，应固定单专家推理预算，同时看救回、新增错误和重度召回。

[现场记录《暗光客场胜票交集、三专家校准、384张可救图的置信度与尝试换专家的净收益；脚本在同目录》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-router-calibration-20261122-68v7yI/confidence_margin_results.json) · [现场记录《三位专家在三个训练与验证场景的五级F1、重度支持数、EMD胜数与均值》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/nima-scene-route-20261122-zgNtC3/expert_scene_table.csv)

延伸阅读　[采用相同特征和训练日期的原始场景探针，以及损失与采样三种子对照](/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md) · [正式专家权重、数据划分、标签版本与验证导出](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)

[《NIMA水华路由：按退化场景直连专家》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md)
