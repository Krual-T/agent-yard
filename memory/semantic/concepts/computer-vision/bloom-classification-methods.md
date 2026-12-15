---
type: ResearchReport
title: 蓝藻分类论文深读与方法适配
description: 旧版蓝藻形态分类的主要困难是片状堆积样本少、日期集中，三个场景专家又继承了共同误判。改用五级视觉严重程度后，两篇卫星水华论文的输入或标签都与项目有差异，较值得保留的尝试是给RGB分割增加文本语义监督。
tags:
- cyanobacteria
- classification
- long-tail
- augmentation
- expert-routing
- method-adaptation
- siglip
- vision-language
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/computer-vision/bloom-classification-methods.md
  title: 蓝藻分类论文深读与方法适配（重写前全文）
- resource: "/semantic/concepts/computer-vision/bloom-classification-literature.md"
  title: "蓝藻分类的专家路由、数据增强与架构论文调研"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
---

# 蓝藻分类论文深读与方法适配

### 先查专家共同错在哪里

旧版按颗粒状、带状、片状、片状堆积、无蓝藻水华分类，RGB路由从暗光、弱对比、反光三个专家中选一个执行，另输出水华存在性。三位专家在共同初始化模型E0阶段就容易把堆积认成片状。这些图即使选对专家也难挽回。

我先在退步最大的反光专家上启动对照。冻结五视图融合特征，用同一缓存比较普通线性头、类别均衡采样重训头（cRT）和Balanced Softmax。后者按训练集唯一来源计数，训练用`CE(z+log n,y)`，推理用原始`z`。同时比较在线外观增强、共享几何变换的弱强双分支监督，以及只让预测正确的弱分支向强分支蒸馏。判断收益要一起看堆积精确率、召回率和至少一位专家答对的来源数。更换专家后须重算路由正确性和真类概率目标。

### SigLIP2的过拟合集中在少数来源

少坤要求先跑完整图文方案。统一写“蓝藻”无法区分形态，我为每类用3条英文描述合成固定原型，在全局视图原生MAP输出上加权重0.1的图文Sigmoid损失，五视图融合头继续做分类和存在性判断。图文项的独立收益尚未消融。

2118张训练原图中堆积仅43张，33张集中在两天。362张跨日期验证图中堆积仅7张。E0第28到33轮训练F1从98.08%升至98.81%，验证Macro-F1从83.92%跌至69.73%，降幅的94.88%来自堆积。第28与35轮逐图复算，堆积从答对6张降到1张。两图小批按目标权重和归一化，累积6次也偏离12图整批目标。重跑改按样本数平均，并加入温和RandAugment、MixUp、EMA，标签平滑升至0.1，E0冻结5轮后低学习率微调。

### 五级视觉严重程度任务的迁移选择

ALGOS按细胞浓度分五级，分割只区分藻与非藻，调研时未取得权重。另一篇Sentinel-2模型虽有权重，却依赖12波段预测三级CyAN风险，RGB缺少关键红边观测。两者均未做迁移实验。当时的MiT-B3＋DeepLabV3+已有加权OHEM交叉熵、Focal和Dice。可单独试验让分割特征与背景、轻度、重度三组固定文本对齐，比较各类IoU和推理成本。

[现场记录《11月13日只读实查当前主分支分割损失，已有加权OHEM交叉熵、Focal和Dice》](ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/components/segmentation.py) · [实读作者模型加载和预处理，确认DeepLabV3、ResNet18、12通道及Sentinel-2反射率归一化](https://github.com/cschloer/hab_detection_s2/blob/main/code/functions.py)

延伸阅读　[采用的五级视觉严重程度标签及标注版本](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [当前专家覆盖退步、共同初始化错误与固定池上限](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md) · [用户要求执行三个方案，已启动反光专家方法对照](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [蓝藻分类 E0 失败场景与过拟合分析](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md)

[《蓝藻分类论文深读与方法适配》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/bloom-classification-methods.md)
