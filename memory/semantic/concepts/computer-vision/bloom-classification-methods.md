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
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/bloom-classification-methods.md
  title: 蓝藻分类论文深读与方法适配（重写前全文）
- resource: "/semantic/concepts/computer-vision/bloom-classification-literature.md"
  title: "蓝藻分类的专家路由、数据增强与架构论文调研"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/concepts/computer-vision/bloom-vision-literature.md"
  title: "蓝藻视觉识别论文库与研究脉络"
- resource: "https://arxiv.org/abs/2308.00692"
  title: "LISA，核对SEG token与embedding-as-mask机制的来源"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/components/segmentation.py"
  title: "11月13日只读实查当前主分支分割损失，已有加权OHEM交叉熵、Focal和Dice"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/segmentation_datamodule.py"
  title: "11月13日只读实查训练像素频率类别权重与协议权重加载"
- resource: "https://arxiv.org/html/2510.18751v2"
  title: "Seg the HAB，2025年11月5日v2，方法、实验表与附录"
- resource: "https://patterson0128.github.io/hab.github.io/"
  title: "ALGOS作者项目页，2026年11月13日读取，代码和数据仍标注Coming Soon"
- resource: "https://elib.dlr.de/219745/1/Harmful_Cyanobacterial_Bloom_Detection_using_Deep_Learning_and_Sentinel-2_Imagery.pdf"
  title: "Harmful Cyanobacterial Bloom Detection using Deep Learning and Sentinel-2 Imagery，JSTARS 2025，全文及表I"
- resource: "https://github.com/cschloer/hab_detection_s2"
  title: "Sentinel-2水华检测作者代码仓库"
- resource: "https://github.com/cschloer/hab_detection_s2/blob/main/code/functions.py"
  title: "实读作者模型加载和预处理，确认DeepLabV3、ResNet18、12通道及Sentinel-2反射率归一化"
- resource: "conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2"
  title: "11月12日用户要求改用SigLIP并引入图文监督，随后明确完整方案先跑、消融后置"
- resource: "https://arxiv.org/abs/1710.09412"
  title: "mixup，ICLR 2018，图像与标签的凸组合"
- resource: "https://arxiv.org/abs/1909.13719"
  title: "RandAugment，2019，操作数与强度控制"
- resource: "https://arxiv.org/abs/2202.10054"
  title: "蓝藻分类论文深读与方法适配 · Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution，ICLR 2022"
- resource: "https://arxiv.org/pdf/2303.15343"
  title: "Sigmoid Loss for Language Image Pre-Training，ICCV 2023，算法1与第3节"
- resource: "https://arxiv.org/html/2502.14786v1"
  title: "SigLIP 2，2025，第2节训练配方"
- resource: "https://arxiv.org/html/2404.02285v1"
  title: "LP++，CVPR 2024，第2节图文分类器与第13节文本模板"
- resource: "https://arxiv.org/html/2410.05270v4"
  title: "ProLIP，WACV 2026，第3节、RLA与表7的SigLIP对照"
- resource: "https://arxiv.org/html/2312.12730v2"
  title: "CLAP，CVPR 2024，第4节文本原型约束与第6节限制"
- resource: "https://arxiv.org/html/2210.07183v2"
  title: "Visual Classification via Description from Large Language Models，第2节"
- resource: "https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli"
  title: "当前SigLIP2图像权重的模型卡及配套完整图文模型"
- resource: "https://raw.githubusercontent.com/mlfoundations/open_clip/main/src/open_clip/model_configs/ViT-B-16-SigLIP2-384.json"
  title: "配套OpenCLIP模型配置，MAP池化、无额外视觉投影与64-token多语文本"
- resource: "conversation://lifekernel/2026-11-12-cyanobacteria-classification-deep-reading"
  title: "汤少坤要求深度阅读并整理可用于当前项目的方法"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111/"
  title: "R740项目只读代码核查，提交ca2b7a13a53ceef00d863f376d3890b327b09543"
- resource: "https://arxiv.org/pdf/1910.09217"
  title: "蓝藻分类论文深读与方法适配 · Decoupling Representation and Classifier for Long-Tailed Recognition，ICLR 2020"
- resource: "https://proceedings.neurips.cc/paper/2020/file/2ba61cc3a8f44143e1f2f13b2b729ab3-Paper.pdf"
  title: "蓝藻分类论文深读与方法适配 · Balanced Meta-Softmax for Long-Tailed Visual Recognition，NeurIPS 2020"
- resource: "https://arxiv.org/html/2308.09922v2"
  title: "MDCS，ICCV 2023，方法与消融"
- resource: "https://github.com/fistyee/MDCS/blob/main/model/loss.py"
  title: "MDCS作者的损失实现"
- resource: "https://people.eecs.berkeley.edu/~xdwang/papers/RIDE.pdf"
  title: "蓝藻分类论文深读与方法适配 · RIDE，ICLR 2021"
- resource: "https://github.com/frank-xwang/RIDE-LongTailRecognition/blob/main/model/loss.py"
  title: "RIDE作者的损失实现"
- resource: "https://arxiv.org/pdf/1912.02781"
  title: "蓝藻分类论文深读与方法适配 · AugMix，ICLR 2020"
- resource: "https://github.com/google-research/augmix"
  title: "AugMix作者的算子与ImageNet训练实现"
- resource: "https://arxiv.org/pdf/2104.02008"
  title: "蓝藻分类论文深读与方法适配 · Domain Generalization with MixStyle，ICLR 2021"
- resource: "https://github.com/KaiyangZhou/mixstyle-release/blob/master/reid/models/mixstyle.py"
  title: "MixStyle作者的特征统计混合实现"
- resource: "https://cdn.aaai.org/ojs/19967/19967-13-23980-1-2-20220628.pdf"
  title: "蓝藻分类论文深读与方法适配 · TransFG，AAAI 2022"
- resource: "https://github.com/TACJu/TransFG/blob/master/models/modeling.py"
  title: "TransFG作者的区域选择和对比损失实现"
- resource: "https://proceedings.mlr.press/v206/verma23a/verma23a.pdf"
  title: "蓝藻分类论文深读与方法适配 · Learning to Defer to Multiple Experts，AISTATS 2023"
- resource: "https://proceedings.neurips.cc/paper/2016/file/20d135f0f28185b84a4cf7aa51f29500-Paper.pdf"
  title: "蓝藻分类论文深读与方法适配 · Stochastic Multiple Choice Learning，NeurIPS 2016"
- resource: "https://cs288.hsites.harvard.edu/sites/g/files/omnuum6166/files/cs288/files/algal_bloom_detection.pdf"
  title: "Tan等水面RGB三阶段水华识别，2023"
- resource: "https://github.com/facebookresearch/classifier-balancing#classifier-learning"
  title: "作者训练说明"
- resource: "https://github.com/fistyee/MDCS/blob/main/trainer/trainer.py"
  title: "蓝藻分类论文深读与方法适配 · `Trainer`"
- resource: "https://github.com/google-research/augmix/blob/master/augmentations.py"
  title: "作者实现"
- resource: "https://github.com/google-research/augmix/blob/master/imagenet.py"
  title: "训练代码"
- resource: "https://huggingface.co/timm/ViT-B-16-SigLIP2-384"
  title: "蓝藻分类论文深读与方法适配 · `timm/ViT-B-16-SigLIP2-384`"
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

[《蓝藻分类论文深读与方法适配》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/bloom-classification-methods.md)
