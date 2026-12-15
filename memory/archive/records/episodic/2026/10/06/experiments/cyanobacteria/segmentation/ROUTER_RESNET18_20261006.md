---
type: Research Record
title: "V1 ResNet-18 路由试运行"
description: "研究记录：V1 ResNet-18 路由试运行；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_RESNET18_20261006.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:54:51+08:00"
---

# V1 ResNet-18 路由试运行

2026-10-06，用户选择先用ResNet-18＋小型分类头试运行。范围为蓝藻合作项目的MAE路由；不以论文创新模块作为前置，不重训专家、不使用V2。

## 方法与数据

- torchvision ResNet-18 `IMAGENET1K_V1`，官方权重来自 https://download.pytorch.org/models/resnet18-f37072fd.pth 。整个编码器冻结，包括BatchNorm运行统计。
- 与专家相同的RGB可见区域：`SmallestMaxSize(896) → CenterCrop(896)`，再以area插值缩至224²，ImageNet归一化。当前输出掩膜也仅对应896²中心区域，不等同于原图全幅面积测算。
- 头为`512 → 128 → ReLU → Dropout(0.2) → 3`，输出顺序暗光、弱分离、反光。推理仅以RGB输入选择一个专家。
- 使用已有1,674×4性能矩阵，三专家为候选，pooled仅对照。1,674个增强视图来自186张源图、6个日期。
- 监督为每图三专家前景IoU直接除以其总和，KL训练；三者皆零时采用均匀目标。没有额外图像增强，以免改变已有性能标签的含义。
- AdamW，学习率1e-3、weight decay 1e-4、batch64、最多50完整轮次，cosine调度T_max50，seed42。此学习率和头宽度是本地实现选择，不称为完整复现裂缝论文。

## 六日期开发评估

每次留出一个日期产生路由折外预测；在余下五个日期中，按日期排序循环选择下一个日期作为内部验证，用其余四个日期的样本训练。内部验证KL早停patience7确定轮次，再从相同随机初始化使用全部五日期训练该轮数，最后预测外折。外折图像、标签和指标不参与该折选轮次。

全部图像特征可以一次提取，因为编码器固定且无数据驱动归一化拟合；没有用外折特征训练表征。六个内部最佳轮次的中位数取四舍五入，作为最终头使用全部开发数据拟合的轮次。最终头的训练集成绩不用于报告，主表来自六个外折拼接预测。

原validation已用于专家checkpoint选择，因此是固定专家条件下的router开发CV，不是专家OOF或最终测试。此次不打开机制增强test；其源图旧增强版本历史上已经评测过。

分割指标由所选专家已存的真实逐图TN/FP/FN/TP相加后计算，报告前景IoU、背景IoU和两类mIoU；全局前景最优oracle与单图前景IoU最优oracle分别列出。全局oracle按整体集合优化，分场景展示其同一选择策略，不另行优化子集。

## 执行与产物

代码：[train_rgb_router.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/train_rgb_router.py?versionId=3b0e63b3-5a7d-4133-aa08-4826108c7455)。服务器项目根`/home/tsk/projects/cyanobacteria_mae`，执行目录为该项目根。

- 代码与输入快照：`experiments/router-resnet18-code-20261006/`。
- 训练产物：`experiments/router-resnet18-kl-20261006/`。
- 日志：`experiments/router-resnet18-kl-20261006.log`。
- GPU0单卡，既有分割专家权重保持冻结。

```bash
NO_ALBUMENTATIONS_UPDATE=1 CUDA_VISIBLE_DEVICES=0 .venv/bin/python -B -u \
  experiments/router-resnet18-code-20261006/train_rgb_router.py train \
  --matrix experiments/router-resnet18-code-20261006/performance_matrix.jsonl \
  --images experiments/v1-mechanism-scenes-20261004/dataset/images \
  --weights experiments/router-resnet18-code-20261006/resnet18-f37072fd.pth \
  --output experiments/router-resnet18-kl-20261006
```

输出目录必须不存在，避免覆盖既有运行。训练保存`router.pt`完整编码器与最终头、六份外折头、`features.pt`、`protocol.json`、`summary.json`、`report.md`及`cv_predictions.csv`。

单图入口为同脚本`predict --router <router.pt> --project <项目绝对路径> --image <图片> --output <新目录>`。实际运行gate后只加载并执行被选中的一个专家，保存可见裁剪、分割掩膜和选择记录；冷启动加载不作为线上热态时延。

## 已完成的实现检查

正式训练前已在服务器确认1,674个图像路径、六日期和源图归属；真实样本得到512维特征和三维头输出；编码器参数冻结。汇总已有pooled混淆计数重现前景IoU77.913451%；五个真实样本上以穷举全部243种选择独立核对全局oracle算法一致。

单图实际选中暗光专家并输出掩膜。推理入口对齐原项目的seed及cuDNN确定性设置后，与原评测脚本batch1的TN/FP/FN/TP完全一致，RGB中心裁剪也逐像素一致。与历史batch2混合精度记录有少量边界像素计数差异，报告仍按既有统一batch2性能矩阵汇总，不将单图烟测混入成绩。

## 本轮结果

六折与最终头训练已完成，protocol为success。内部选中轮次依次11、4、5、25、5、1；最终全部开发数据训练5轮，完整权重为服务器产物目录下`router.pt`。

实际路由整体前景／背景／mIoU为75.11%／85.00%／80.05%，混合模型为77.91%／86.77%／82.34%，前景下降2.81个百分点。按已知场景选同名专家为77.96%／86.79%／82.37%。各场景路由相对混合的前景差为暗光−2.55、弱分离−3.15、反光−2.67个百分点。完整[评估报告](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-20261006/report.md?versionId=a63745a7-f319-4df3-bb6c-2aec146b3a4d)、[逐日期与训练历史](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-20261006/summary.json?versionId=5260a0af-b76b-40c8-b919-478f0269cf82)已归档。

路由选择暗光683张、弱分离552张、反光439张，未塌缩为单一专家；与固定平局顺序的逐图最佳专家一致率43.67%，逐图前景平均regret为4.31个百分点，382张损失超过5个百分点。六个日期的前景均低于pooled，不能把总体下降解释成单一日期偶发。弱分离558张中仅240张选同名专家，反光558张中仅227张选同名专家；场景同名标签不是最优真值，这些数量只解释路由行为。

目前只能判断冻结ResNet-18特征＋IoU软监督小头这套配置未兑现互补收益，尚不能单独归因于特征提取器、软监督或日期泛化。后续若改进，先在现有专家上调整路由训练，不以该试运行直接推翻专家池。
