---
type: Research Record
title: "SigLIP 2与领域MiT-B3部分解冻路由"
description: "研究记录：SigLIP 2与领域MiT-B3部分解冻路由；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_ADAPTED_BACKBONES_20261006.md"
    author: project:lifekernel
---

# SigLIP 2与领域MiT-B3部分解冻路由

2026-10-06，用户“go”授权执行两路方案。三专家、V1纯增强数据和性能真值矩阵保持固定。路由仅从暗光、弱分离、反光三个专家中选一个；混合模型仅作比较及MiT初始化来源。

## 实现

[train_adapted_router.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_adapted_router.py?versionId=3c2c13a7-2d9d-446f-8b80-bdd31742329c)复用既有矩阵、收益权重、裁剪、oracle与混淆计数汇总函数。两条路线共享训练代码，差异只有编码器、对应预处理和解冻范围。

| 项目 | SigLIP 2 | 领域MiT-B3 |
| --- | --- | --- |
| 初始化 | SigLIP2 Base/16-384视觉塔 | 已训练pooled分割模型的net.encoder权重 |
| 实现 | timm vit_base_patch16_siglip_384，v2_webli权重 | segmentation_models_pytorch mit_b3 |
| 输出 | 原生attention pooling，768维 | 最后stage特征全局平均，512维 |
| 头 | 768→128→3，ReLU、Dropout0.2 | 512→128→3，同样激活和dropout |
| 解冻 | 最后两个block、输出归一化及attention pooling | 第四stage的patch_embed4、block4、norm4 |
| 固定部分 | patch embedding、位置编码、前10个block等 | 前三个stage |

输入沿用专家实际可见的896²中心ROI，PIL bicubic缩放到384²，不重新裁剪、不叠加颜色增强。SigLIP归一化mean/std均0.5，MiT使用ImageNet归一化。与旧ResNet224不同，前后差异不能只归因于骨干。

第一阶段冻结全部编码器，以每个winner类别正top2 gap前50%简单样本训练小头，最多15轮、头lr1e-3。第二阶段继承第一阶段所选头，用全量训练样本微调指定末端层，最多35轮，编码器lr1e-5、头lr1e-4。两阶段均为收益加权winner CE：1+4×clip(gap/训练集合P95,0,1)，除以当阶段平均权重；AdamW wd1e-4，cosine降至初始lr的0.1，patience8。

有效batch64，第二阶段microbatch8、按实际末组大小正确累积梯度，BF16 autocast、FP32参数和loss。每阶段seed42/43。每折独立恢复初始编码器和随机头；阶段二只继承当前fit的阶段一权重。内部验证按实际路由汇总fgIoU选模，同分用CE破平局；stage1最佳恢复后进入stage2。

## 固定前半段缓存

只缓存固定且eval-mode的prefix输出。SigLIP缓存第10个block之后的tokens；MiT缓存第三stage特征图。第二阶段每个batch仍执行末端层的前向、反向与参数更新，不是继续使用冻结全编码器特征。尾部在每折内独立训练，共享固定prefix不引入外日期拟合。

提取时对首个真实batch比较拆分前向与完整原编码器，要求输出逐值一致。MiT实测prefix形状N×320×24×24，输出N×512；梯度仅进入第四stage，编码器可训练参数10,995,712。训练完成后还会比较同一最终模型的完整RGB前向与缓存尾部前向，并测batch1路由GPU耗时；部署不依赖数据集特征缓存。

## 评估和产物

使用1,674视图／186源图／六日期。沿用六外日期、循环内日期：四日期内部训练选两个阶段轮次，五日期从初始权重重拟合，再产生外日期预测。最终两个阶段的轮次分别取六折中位数，全部开发数据拟合最终router.pt。

报告整体、三个场景和六日期的fg/bg/mIoU，按所选专家真实TN/FP/FN/TP重算；同时保存winner准确率与regret。旧ResNet课程模型、pooled、同场景选择和两种oracle作为对照。仍是开发CV，原专家选模及此前方法调整已用过这些日期，不冒充独立测试。本轮不打开机制增强test。

服务器`hhu-lab-3090-tsk`，根`/home/tsk/projects/cyanobacteria_mae`：

- 代码快照：`experiments/router-backbones-code-20261006/`。
- MiT输出：`experiments/router-mit-adapted-20261006/`，日志为同前缀`.log`，GPU1。
- SigLIP输出：`experiments/router-siglip2-adapted-20261006/`，日志为同前缀`.log`，GPU0。
- 每路保存固定prefix缓存、六个完整外折router、folds.json、逐图预测、summary、protocol、report与最终完整router.pt。
- 同脚本predict入口从RGB选专家，再只加载执行被选中的一个分割模型，输出896²ROI掩膜。

权重来源核对：[timm视觉塔说明](https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli)明确为SigLIP2视觉塔，[Google官方发布页](https://google-research.github.io/big_vision/big_vision/configs/proj/image_text/README_siglip2.html)列出Base/16-384。

## 执行状态

MiT已完成六折、最终头和单图部署烟测，最终阶段轮次4+1。前景／背景／mIoU为74.83/84.79/79.81%，低于ResNet课程路由75.31/85.02/80.17%。暗光75.22/85.65/80.43%，弱分离73.87/83.56/78.71%，反光75.44/85.15/80.29%。单张预处理后tensor经过完整路由器的GPU中位耗时36.78ms，不含I/O与分割专家耗时。结果见[MiT报告](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mit-adapted-20261006/report.md?versionId=6d132721-bbb1-4907-a81a-0efbfa200f17)、[完整历史](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mit-adapted-20261006/summary.json?versionId=09d604ea-d038-42b9-a469-ea54bfe1da5b)。

SigLIP已完成六折、最终9+7轮和单图部署烟测，protocol为success。前景／背景／mIoU为75.78/85.17/80.48%。视觉特征768维；固定prefix为N×576×768，末端可训练21,264,384参数。各折阶段轮次3/2、11/8、8/2、11/6、2/23、9/7。最终第一阶段815视图、第二阶段1674视图，仍仅186独立源图。结果见[SigLIP报告](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-adapted-20261006/report.md?versionId=364c7869-c201-4d91-979a-da7405cc4fd8)、[完整历史](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-adapted-20261006/summary.json?versionId=587f71b6-2bfc-4035-9346-c7e33c0fda90)。

Hugging Face及镜像权重下载连接异常，最终从Google官方`https://storage.googleapis.com/big_vision/siglip2/siglip2_b16_384.npz`取得原始checkpoint，使用timm自带load_pretrained仅读入params/img视觉权重。未改用初代SigLIP，未新装transformers或替换项目环境。服务器已装timm1.0.28、torch2.5.1+cu121。失败的重复下载进程已停止，残留部分下载不是可用权重。

## 双路线对比

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| ResNet18冻结＋课程 | 75.31% | 85.02% | 80.17% |
| SigLIP2部分微调＋课程 | 75.78% | 85.17% | 80.48% |
| MiT-B3部分微调＋课程 | 74.83% | 84.79% | 79.81% |
| pooled分割基线 | 77.91% | 86.77% | 82.34% |
| 逐图fg最佳三专家oracle | 80.13% | 88.02% | 84.08% |

| 场景 | SigLIP fg/bg/mIoU | MiT fg/bg/mIoU | ResNet fg/bg/mIoU |
| --- | --- | --- | --- |
| 暗光 | 77.90/86.98/82.44 | 75.22/85.65/80.43 | 77.14/86.66/81.90 |
| 弱分离 | 73.91/83.35/78.63 | 73.87/83.56/78.71 | 74.08/83.63/78.85 |
| 反光 | 75.67/85.18/80.43 | 75.44/85.15/80.29 | 74.82/84.75/79.79 |

SigLIP的整体fg比ResNet课程提高约0.47个百分点，六日期中三个改善，不能称为所有场景／日期普遍提升。winner准确率44.74%、逐图平均fg regret4.11点、388图regret超过5点；MiT分别43.07%、4.55点、415图。SigLIP虽然汇总分割IoU更高，但winner准确率和平均逐图regret并未优于ResNet课程；聚合IoU与逐图平均指标并不等价。

部署检查：两路完整router.pt均实际从RGB选择暗光专家并输出896²掩膜，执行分割专家数为1。最终模型单图完整前向与缓存尾部前向的最大logit差为SigLIP0.03125、MiT0.00390625（BF16批大小不同）；均通过数值容差检查，此单样本选择一致，不声称全部部署样本逐位相同。SigLIP路由GPU中位耗时8.91ms，MiT36.78ms，均为3090预热后20次batch1、仅完整编码器＋分类头，不含图像处理、专家分割、载入或端到端服务耗时。

本轮结论：在当前开发协议下优先保留SigLIP作为后续路由候选，MiT并未带来收益；加大骨干并部分解冻仍没有兑现三专家oracle空间。当前没有启动额外调参、增大模型、改变候选池或最终test评测。两路训练已结束，双卡空闲。
