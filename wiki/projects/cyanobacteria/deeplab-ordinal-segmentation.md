---
type: Experiment Record
title: DeepLab水面五级有序分割与v1.2.1
description: A100四组训练完成，背景mask且0级保留；均衡指标与统一解码已补算，v1.2.1修订预览通过，正式切换等待标注结束
status: stable
tags: [cyanobacteria, segmentation, deeplab, ordinal-regression, annotation]
generated:
  by: agent:jarvis
  at: '2026-11-20T23:04:30+08:00'
sources:
  - resource: conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251
    author: human:tang-shaokun
    title: 直接用人工标注训练DeepLab、允许kongxingyu数据、v1.2.1命名、四组有序损失比较与背景mask要求
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-20-deeplab-water-ordinal
    author: agent:jarvis
    title: 四组独立训练、最佳权重验证及统一解码和RPS补算
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-20-deeplab-annotation-v121
    author: agent:jarvis
    title: 只读标签导出、新版本fork、区域重构与真实画布修订验收
---

# DeepLab水面五级有序分割与v1.2.1

2026-11-20，本人要求直接用现有人工标注训练DeepLab并展示实际分割，允许加入kongxingyu数据，仍优先qirz；编辑版本命名v1.2.1。随后指定CE基线、CORN／CORAL、Squared-CDF和空间有序正则共四组对照，明确“背景是要mask的，水面可以有无水华”。

## 当前训练口径

标注库继续以5表示背景、255表示忽略；水面严重程度训练读取时，将背景5映射成255排除，**水面0级无水华正常参与监督、损失和全部指标**。推理用冻结上游OV3水域mask限制输出范围，水域内分0—4，区域编辑器中0级使用正区域ID，背景区域ID0对应类别5。

21:15只读快照导出70张保存标签：qirz23、kongxingyu47。43张训练、2025-04-17的27张验证，按日期隔离。1024×768导出，训练512裁剪，几何增强保持颜色。正式v1.2后来仍有人修订，训练始终使用该冻结快照；新版本发布时需要继承届时最新人标。

SMP DeepLabV3+／MiT-B3，ImageNet初始化，全网络微调。四组分别为加权CE＋0.5 Dice、条件风险集CORN＋0.5 Dice、基线＋1.0 Squared-CDF、基线＋0.1 CSNP。背景与255均不参与；CORN四条件通道，其余五类Softmax。相同公共参数初值、seed42、batch4、最大40轮、patience10，统一按验证水面mIoU保存best。

实际训练在A100 GPU1复用现有环境，训练来源422d360。四组均成功完成，分别运行19／27／21／21轮，best为第9／17／11／11轮。torch2.5.1+cu121、SMP0.5.0、Lightning2.5.6，16-mixed与deterministic=warn；双线性CUDA反传存在非确定核。

## 效果与选模判断

[评价指标调研及四组完整结果](../../research/cyanobacteria-ordinal-metrics/调研报告.md)保存AMAE、mIoU、Macro-Dice、QWK、均衡大跨度错误、逐等级召回、空间CS，以及统一解码和RPS的结果。基线的区域精度与CORN的等级偏差存在取舍，0级与稀有4级需要单独检查；当前没有确定综合优胜组。

已对全部27张验证图及一张未标注新场景#932生成真实预测。独立HTML可逐图切换，展示原图、人工参考／上游水域mask、四组预测、逐级混淆矩阵和解码对照。#60是留出验证图，原人工标签保持；#932是[DINOv2覆盖分析](auto-annotation-pilot.md#dinov2覆盖分析)中全账号空白簇C09的代表，没有人工等级，不参与训练和选模。

最初六类CE＋Dice诊断保存在独立目录，随后按本人背景mask要求重新训练了上述四组。旧六类staging已标记SUPERSEDED，不作为v1.2.1发布源。

## v1.2.1修订流程

新库从v1.2在线只读备份建立，保留fork时的全部70份人工保存与分工；仅向未保存的#932导入模型预标，分配qirz，保持pending，人工保存后才计完成。编辑试用稿使用CE＋Dice及原始MAP解码，目的是检验人工修订流程。

模型类别图按8连通区域转成画布分区。恢复原图尺寸时先对8位类别图做最近邻缩放，再生成区域ID，实图重构逐像素一致。没有自动平滑或删除细区域。

画布实测整块改级、局部套索／多边形覆盖已有预测、撤销重做、自动保存及刷新。修复了原圈选逻辑排除已有区域、导致无法直接覆盖模型预标的问题，仅v1.2.1赋级操作允许覆盖。真实隔离副本的局部改级改变177344个像素，圈外改变0；原v1.2保持独立，390px无页面横向溢出。

验证：合并最新main后的116项CPU测试通过，6项GPU测试按约定未运行；53项网页后端、28项JS测试通过。指标通过手算不平衡矩阵、缺失类别以及全部PNG重构核对；原图非整数缩放回归检查通过。集成CPU日志为integration-cpu-tests.log。

正式7860发布号仍为`20261120-classification-review`。22:55检查时，kongxingyu仍在v1.2保存#164，服务仍在响应分割任务轮询，未重启。按[开发协作规则](../../../.agents/development.md#按需集成与服务更新)，待编辑停止后再从最新v1.2重新fork、注册v1.2.1并切换；预览副本的人工演示修订不得写入正式库。独立预览运行18762，使用实验目录中的runtime代码副本，不占用开发工作树。

## 源码与产物

R740源码：`/home/tsk/projects/cyanobacteria_mae`；任务分支`user/tangshaokun/deeplab-annotation-pilot`。工作实现与评价提交9b907a2，编辑器提交706fc72；完整成果已进入本地main，交付提交a1b00cc。任务工作树已回收，分支与实验产物保留。源码说明位于`docs/annotation_deeplab_ordinal.md`。

R740产物：`/data1/tsk/cyanobacteria_mae/deeplab-annotation-pilot-20261120`。四组预测为`water-evaluation-*`，统一解码和概率重算JSON在`four-group-comparison/probability-*.json`；效果页为`four-group-comparison/comparison.html`，新水面编辑试用源为`staged-v1.2.1-water-native/`。运行数据、数据库、图像和权重均在Git外。

A100产物：`/home/zhoujunyu/tsk-deeplab-annotation-pilot-20261120`，`water-<method>/`保留完整checkpoint、配置、CSV和run_manifest；`water-probability-*`保留补算结果。本机效果副本位于`tmp/deeplab-annotation-pilot-20261120/`，包含JPG、离线HTML、画布截图及浏览器验收JSON。

当前最有价值的本人介入是补不同日期的0级、4级与强反光场景局部参照，并测一次真人修订耗时。下一轮统一保留AMAE与mIoU两套best，再判断预标效果。
