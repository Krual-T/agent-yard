---
type: Research Record
title: MAE 在 V2 原图测试集上的表现
description: 固定最终 MAE 后，V2 全部 502 张原图和排除 V1 日期的 324 张子集上，MAE 均落后于混合训练基线。178 张共享图保持预测不变、只替换标注，前景 IoU 相差 29.16 个百分点。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md
  title: MAE 在 V2 原图测试集上的表现（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MAE_V2_ORIGINAL_TEST_20261015.md"
  title: "MAE 在 V2 原图测试集上的表现 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/annotation_comparison.png?versionId=5f6ce1b3-d32a-4c10-9842-d753fd99f295"
  title: "标注对照图"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/fixed_prediction_label_comparison.json?versionId=44273079-2457-4c31-8ee8-e318b9b7715e"
  title: "MAE 在 V2 原图测试集上的表现 · fixed_prediction_label_comparison.json"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/failure_examples.png?versionId=95b7e683-3a97-4e6e-80bc-019f3ca4968c"
  title: "失败样例"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95"
  title: "精确结果与运行代码归档"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/01-example.png?versionId=349429be-2c17-4f8c-876f-b658c70f221b"
  title: "前景 IoU 89.23%"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/02-example.png?versionId=2af65fbf-4a54-4371-9279-d93aea9462c8"
  title: "前景 IoU 65.34%"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/03-example.png?versionId=fa3cefb9-ed60-4fbf-a700-70b3db6a0785"
  title: "前景 IoU 34.74%"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/visual_examples/04-example.png?versionId=90e08124-7d61-4170-9758-78e1839e08d3"
  title: "前景 IoU 0%"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/01-overlay-4panel.png?versionId=561c61fe-cbd3-4d4e-8ad7-4636c5eb3bad"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/02-overlay-4panel.png?versionId=111b09c0-5397-402b-ac33-f9c60ece2893"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/03-overlay-4panel.png?versionId=7a0862f5-c244-4afb-8a77-f1bfb55ca41c"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/04-overlay-4panel.png?versionId=8325b065-1b23-490d-8836-d97d00512cfe"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/01-five-panel.png?versionId=9edefae1-0f7d-489d-9e8c-995933b394df"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/02-five-panel.png?versionId=68d3d20d-386d-49d9-8d73-dcfa86e1645e"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/03-five-panel.png?versionId=802492d0-4855-4a68-be5a-09562fb9c949"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/mae-v2-original-test-20261015/overlay_examples/04-five-panel.png?versionId=6c204e5b-8574-4478-bdf2-7417fb5b80c5"
  title: "查看"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/overlay_examples_manifest.json?versionId=4e406ebb-4dfe-4ca8-94ce-36aa75e22c06"
  title: "MAE 在 V2 原图测试集上的表现 · overlay_examples_manifest.json"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-v2-original-20261015/visualize_overlays.py?versionId=430ad2f7-5b93-4103-991b-39640fac0388"
  title: "MAE 在 V2 原图测试集上的表现 · visualize_overlays.py"
---

# MAE 在 V2 原图测试集上的表现

少坤要求先在 V2 既有测试集上看已训练模型的效果。这次固定 SigLIP2 路由器（5+12 轮，前景 IoU 并列时补背景监督），从暗光、弱对比、反光三个专家中逐图选择，pooled 单模型独立作对照。没有重训或改权重。原图不做场景增强，短边缩放到 896 后取 896 中心裁剪。分数由累计像素混淆计数计算，mIoU 为前景和背景 IoU 的平均值。

| 测试范围 | MAE 前景 IoU / mIoU | pooled 前景 IoU / mIoU |
|---|---|---|
| 502 张，19 个日期 | 56.02% / 65.98% | 56.74% / 66.53% |
| 排除 V1 训练、验证日期，329 张 | 53.79% / 66.39% | 54.45% / 66.96% |
| 排除全部 V1 日期，324 张 | 53.48% / 66.52% | 54.76% / 67.50% |

324 张更适合看向新日期迁移的表现。MAE 前景精确率 91.43%、召回率 56.30%，主要损失来自漏检。三位专家分别入选 49、226、49 张，弱对比占 69.75%。暗光专家事后得分最高，前景 IoU 55.97%，全局前景 oracle 达 62.03%。两者可帮助分析路由空间，部署选模还需要独立数据。

### 同一预测为什么差了 29.16 点

按源图名和 DJI 日期核对，V2 测试集含 V1 训练图 141 张、验证图 32 张、旧测试图 5 张。178 张中有 169 张掩膜变化，累计 20.49% 像素不一致，前景占比由 30.01% 升至 49.99%。固定 V2 RGB、专家选择和预测，按 V1、V2 标注评分分别为 88.27% 和 59.11%。这组重叠图适合量化改标影响，无法估算新日期上的独立成绩。

少坤随后要看实际分割。我按高、中、低、零分选了四张不同日期的图，补做旧 V2 MiT-B3、真值和误差叠加。旧模型训练与测试有重叠，只重跑了这四张。此次测试集已用于排查标注差异，若据此调整方案，后续应将它视作开发数据。

延伸阅读　[MAE 在 V2 原图上的分割效果与标注复核](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_VISUAL_REVIEW_20261015.md)

[《MAE 在 V2 原图测试集上的表现》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md)
