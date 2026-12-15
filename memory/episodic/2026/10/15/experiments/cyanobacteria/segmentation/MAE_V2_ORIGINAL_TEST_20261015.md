---
type: Research Record
title: "MAE 在 V2 原图测试集上的表现"
description: "研究记录：MAE 在 V2 原图测试集上的表现；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
    author: project:lifekernel
---

# MAE 在 V2 原图测试集上的表现

2026-10-15，按本人要求固定现有最终 MAE，评测 V2 既有测试集 502 张原图。按 V2 当前标注计算，MAE 没有超过混合训练单模型；同时发现 V1/V2 标注明显不同，因此不能把相对既往 V1 成绩的下降全部解释成模型泛化下降。

随后按本人对样本 1、4 的疑问补做了 [10 张完整原图与标注复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md)：保留原 4 张并新增 6 张，记录本人判断和逐图分析。复核支持部分主体识别良好、部分标注语义与边界需要澄清，也保留了强反光区域疑似模型误检的反例；没有改动原标注或本报告正式成绩。

## 结果

所有分数均由像素混淆计数累计计算，单位为百分比；mIoU 是前景与背景 IoU 的平均值。

| 评测范围 | 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | --- | ---: | ---: | ---: |
| 完整 V2 test，502 张 / 19 日期 | MAE | 56.02 | 75.93 | 65.98 |
| 同上 | 混合基线 pooled | 56.74 | 76.33 | 66.53 |
| 排除 V1 训练、验证日期，329 张 / 15 日期 | MAE | 53.79 | 79.00 | 66.39 |
| 同上 | 混合基线 pooled | 54.45 | 79.46 | 66.96 |
| 排除全部 V1 日期，324 张 / 14 日期 | MAE | 53.48 | 79.56 | 66.52 |
| 同上 | 混合基线 pooled | 54.76 | 80.24 | 67.50 |
| 同上 | 暗光专家 | 55.97 | 80.64 | 68.31 |
| 同上 | 弱对比专家 | 53.43 | 79.39 | 66.41 |
| 同上 | 反光专家 | 52.64 | 79.49 | 66.06 |
| 同上 | 逐图前景优先、背景破并列 oracle | 61.87 | 82.91 | 72.39 |
| 同上 | 全局前景 IoU oracle | 62.03 | 83.03 | 72.53 |

完整 502 张上，MAE 比混合基线低 0.72 个前景 IoU 百分点、0.56 个 mIoU 百分点。更严格的 324 张上分别低 1.28 和 0.98 点；该子集事后表现最好的固定专家为暗光专家，不能据本次测试再选它作为新部署模型。

324 张上 MAE 的前景 Precision 为 91.43%，Recall 为 56.30%，对当前 V2 标注主要表现为漏检。MAE 选择暗光／弱对比／反光专家分别为 49／226／49 张，弱对比占 69.75%。这说明选择偏向弱对比，但仅凭频次不能判定其原因。全局前景 oracle 的背景与 mIoU 是同一次选择的附带分数，不是这两个指标的独立上限。

## 为什么要单列 329 和 324 张

V2 的固定 test 与 V1 的划分并不相互独立：502 张中有 141 张源图属于 V1 train、32 张属于 V1 validation、5 张属于 V1 test。按源图 stem 和 DJI 拍摄日期交叉核对，排除训练、选模日期后剩下 329 张；再排除此前参与过评测与错误分析的 V1 test 日期，剩下 324 张。没有因本次成绩修改这些集合。

同名与日期隔离是本次去重口径，没有进行全数据集逐字节或近重复检索。完整 502 张只作为数据集描述成绩；324 张更适合观察对新日期的迁移表现，但仍受 V1/V2 标注定义是否一致的限制。

## 标注差异

对全部 178 张共享源图的原始分辨率掩膜进行了比较：

| 项目 | 数量或比例 |
| --- | ---: |
| 掩膜存在任意差异 | 169 / 178 张 |
| 改标面积超过图像 1% | 90 张 |
| 改标面积超过图像 10% | 67 张 |
| 全部共享图累计像素不一致 | 20.49% |
| V1 标为前景的面积占比 | 30.01% |
| V2 标为前景的面积占比 | 49.99% |
| 从背景改为前景的面积占比 | 20.23% |
| 从前景改为背景的面积占比 | 0.25% |

抽查同名原图 `DJI_20250901110821_0101_V.jpeg`，V1/V2 解码 RGB 完全相同，90.89% 的整图像素标注不同；当前评测中心区域 V2 几乎全为前景。另取改标比例最大的三张生成[标注对照图](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/annotation_comparison.png?versionId=5f6ce1b3-d32a-4c10-9842-d753fd99f295)，也逐一确认了解码 RGB 相同。可见部分绿色水面在 V1 只标少量可见聚集区域，在 V2 被大范围标为前景；这属于可见的标注范围差异，尚未裁定哪版符合项目应识别的目标。

随后对全部 178 张共享图做定向复核：始终读取同一 V2 RGB，固定既有 MAE 专家选择，每张只产生一次预测，同时用两版标注评分。

| 固定同一套预测，仅替换标注 | 前景 IoU | mIoU |
| --- | ---: | ---: |
| V1 标注 | 88.27% | 91.28% |
| V2 标注 | 59.11% | 63.60% |

前景 IoU 相差 29.16 点，直接量化了这一重叠子集的标注版本影响。这 178 张包含 141 张 V1 训练、32 张验证和 5 张旧测试图，所以 V1 标注下的 88.27% 不是独立泛化成绩，也不能据此推算其余 324 张使用另一版标注会有多高。精确对照见 [fixed_prediction_label_comparison.json](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/fixed_prediction_label_comparison.json?versionId=44273079-2457-4c31-8ee8-e318b9b7715e)。

当前证据支持“现有 MAE 对当前 V2 标注的成绩偏低且没有优于 pooled”，不足以把全部下降归因于路由或图像域变化。下一步应先确认两版对绿色水面、可见漂浮水华的标注标准，再决定训练或模型调整。

## 评测与产物

- 实际主机：`hhu-lab-3090-tsk` / `R740`；项目 `/home/tsk/projects/cyanobacteria_mae`，不是 Git 仓库，没有分支。本轮没有新训练或修改既有权重。
- 最终 MAE：`experiments/router-ties-20261007/router/router.pt`，SigLIP2、阶段轮数 5+12、前景 IoU 并列时补背景监督。
- 专家及混合基线：`checkpoints/exp-20261004-v1-mechanism-{dark_shadow,low_contrast,glare_wave,pooled}/best.pt`。四者由同一 V1 日期隔离 Gamma E0 初始化；已核对 E0 从 ImageNet 初始化及其训练、验证划分。
- 数据：`data/蓝藻-分割/v2/dataset/images` 和 `masks_v2`；列表 `splits/v2-group-s42/test.txt`。原图不做场景增强，沿用 `SmallestMaxSize(896) + CenterCrop(896)`；本报告只评价这一中心区域，不是原始整幅像素的预测效果。
- 三专家及 pooled 使用原 `scripts/evaluate_segmentation.py`，batch 2、FP16、固定列表；MAE 使用最终编码器和头读取 RGB，batch 8、BF16。离线将每图所选专家的混淆计数汇总为 MAE，候选只含三个专家，pooled 仅为对照。
- 已验证完整 502 张覆盖、四模型标注像素计数一致、路由／分割预处理区域一致、权重严格加载、训练来源一致。四个分割运行 manifest 及路由 protocol 均成功。
- 抽查四张大漏检样本的原图、GT 和预测；单张重推理与正式 batch 2 的混淆计数最大差 36 像素，符合不同 batch 的数值差异，本报告主成绩始终使用正式全量矩阵。图见[失败样例](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/failure_examples.png?versionId=95b7e683-3a97-4e6e-80bc-019f3ca4968c)。
- 远端本轮目录：`experiments/mae-v2-original-test-20261015/`；本地[精确结果与运行代码归档](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95)（对应包内 `results-v2-original-20261015/` 及本地 `projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/场景增强与路由归档-202610/results-v2-original-20261015/`）保留 summary、逐图矩阵、路由选择、数据审计、标注审计和四组原评测结果。可重建图片保留在忽略的 `tmp/mae-v2-original-test-20261015/`。

## 实际效果样图

本人随后要求看实际效果，选取四张与 V1 日期完全不重叠的图，分别展示较高、中等、较低和零前景 IoU。选图规则为标注前景占比 5%—85%，逐次取最接近 90%、65%、35%、0% 前景 IoU 的样本，且不重复拍摄日期；这是按效果分层的示例，不是随机抽样。

每张从左到右为 896 中心区域原图、V2 标注、MAE 预测；白色表示前景，黑色表示背景。

- [前景 IoU 89.23%](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/01-example.png?versionId=349429be-2c17-4f8c-876f-b658c70f221b)：大部分前景覆盖正确，左下边界仍有漏检。
- [前景 IoU 65.34%](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/02-example.png?versionId=2af65fbf-4a54-4371-9279-d93aea9462c8)：识别出右侧水华，局部范围不一致。
- [前景 IoU 34.74%](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/03-example.png?versionId=fa3cefb9-ed60-4fbf-a700-70b3db6a0785)：识别出靠岸细带，但漏掉 V2 标注的大块水面。
- [前景 IoU 0%](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/04-example.png?versionId=90e08124-7d61-4170-9758-78e1839e08d3)：V2 将大部分水面标为前景，MAE 全部预测为背景。

图片由固定专家和原评测 batch 配对复现；单图计数与正式矩阵最大差 34 像素、前景 IoU 最大差约 0.0061 个百分点，图内分数取这次复现值，主报告仍使用正式矩阵。选择、逐图复现记录与生成代码保存在 `results-v2-original-20261015/visual_examples_manifest.json` 和 `visualize_examples.py`。

## 原图叠加与旧 V2 模型对照

本人要求把实际分割区域标回原图，并补充此前在 V2 上表现较好的模型。沿用上述四张样本，固定 896 中心区域和 V2 标注，以粉色 32% 透明填充加轮廓分别显示真值、MAE 和旧模型的分割区域；同时输出原图／真值／MAE 三列版、加入旧模型的四列版，以及各个独立图片。

旧模型为 `checkpoints/refine-v2/best.pt`，MiT-B3、epoch 47。核对 checkpoint 配置确认使用 V2 `masks_v2`、896 输入。其历史 502 张结果为前景 IoU 90.62%、mIoU 92.19%，记录位于 `docs/analysis/v2-group-s42-legacy-exploration/test/`；该模型使用旧随机图像级划分，与本轮 test 存在训练日期／图像重叠。因此这里只作可视化参照，不能将其与 V1-only MAE 的差距解释为公平的独立日期泛化优势。

本次只重推理同四张样本及原 batch 配对，没有重跑旧模型完整 502 张。两模型逐图前景 IoU 与各自保存值相差均小于 0.1 个百分点。以下使用本次实际生成叠加图的预测分数：

| 图像 | MAE 前景 IoU | 旧 V2 前景 IoU | 四列叠加图 |
| --- | ---: | ---: | --- |
| DJI_20250531110324.jpg | 89.23% | 96.06% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/01-overlay-4panel.png?versionId=561c61fe-cbd3-4d4e-8ad7-4636c5eb3bad) |
| DJI_20250723093254.jpg | 65.33% | 67.80% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/02-overlay-4panel.png?versionId=111b09c0-5397-402b-ac33-f9c60ece2893) |
| DJI_20251016113147.jpg | 34.75% | 24.02% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/03-overlay-4panel.png?versionId=7a0862f5-c244-4afb-8a77-f1bfb55ca41c) |
| DJI_20250409145731.jpg | 0.00% | 99.01% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/04-overlay-4panel.png?versionId=8325b065-1b23-490d-8836-d97d00512cfe) |

最后一张旧模型覆盖了 V2 标注的水面，MAE 全部预测背景；靠岸一张两模型均漏掉了大块 V2 标注区域，旧模型在该图更低。生成代码与精确记录为 `results-v2-original-20261015/visualize_overlays.py`、`overlay_examples_manifest.json`；图片位于远端本轮目录 `overlay_examples/` 和本地忽略目录 `tmp/mae-v2-original-test-20261015/overlay_examples/`。

### 原图叠加与旧 V2 模型对照

本人进一步要求把分割结果直接标在原图上，并确认沿用上面四张样本，每个样本五联图：原图、真值叠加、MAE 叠加、旧 V2 模型叠加、MAE 对真值的误差。已完成，未按旧模型结果重新挑图。

叠加图以半透明青色填充前景并画细边界，保留原图纹理；误差图中的青色为正确检出、橙色为漏检、紫红色为误检，正确背景保留原图。五幅图使用同一 896 中心区域和同一 V2 标注，误差区域的像素数量已与混淆计数核对。

| 样本 | MAE 前景 IoU | 旧 V2 模型前景 IoU | 五联图 |
| --- | ---: | ---: | --- |
| 20250531，110324 | 89.23% | 96.06% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/01-five-panel.png?versionId=9edefae1-0f7d-489d-9e8c-995933b394df) |
| 20250723，093254 | 65.34% | 67.80% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/02-five-panel.png?versionId=68d3d20d-386d-49d9-8d73-dcfa86e1645e) |
| 20251016，113147 | 34.74% | 24.02% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/03-five-panel.png?versionId=802492d0-4855-4a68-be5a-09562fb9c949) |
| 20250409，145731 | 0.00% | 99.01% | [查看](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/04-five-panel.png?versionId=6c204e5b-8574-4478-bdf2-7417fb5b80c5) |

旧模型为 `checkpoints/refine-v2/best.pt`，checkpoint epoch 47、MiT-B3、V2 `masks_v2` 训练配置；严格加载后实际推理了四张图。与其旧 502 张探索性评测中对应逐图前景 IoU 的最大差约 0.0062 个百分点。该模型采用旧图像级随机划分，在 V2 上训练过，因此上述表仅比较固定样本的实际分割，不能作为日期隔离的泛化优劣证据。第三张两模型都漏掉大块标注区域，旧模型反而更低；第四张差异最大，MAE 未检出而旧模型接近当前标注。

完整复现记录与脚本为 [overlay_examples_manifest.json](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/overlay_examples_manifest.json?versionId=4e406ebb-4dfe-4ca8-94ce-36aa75e22c06) 和 [visualize_overlays.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/visualize_overlays.py?versionId=430ad2f7-5b93-4103-991b-39640fac0388)。远端 `overlay_examples/` 同时保留单幅叠加图、二值掩膜和横排五联图；本地 `tmp/mae-v2-original-test-20261015/overlay_examples/` 保留聊天可读的两行五联图及 `*-horizontal.png` 横排版。

此次 V2 测试已被用于标注差异排查。后续如果据此修改方案，应把它视为已打开的开发证据。
