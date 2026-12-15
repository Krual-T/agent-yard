---
type: Research Record
title: 蓝藻分类源码恢复与数据盘点
description: 少坤提供的 notebook 成功恢复了旧 ConvNeXtV2 分类模型。旧权重在当时全部 4161 张图片上复测准确率为 78.83%，历史训练名单缺失，后续独立实验改用 3547 张拍摄日期可追溯的原图。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-recovery.md
  title: 蓝藻分类源码恢复与数据盘点（重写前全文）
- resource: "conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3"
  title: "蓝藻分类源码恢复与数据盘点 · user-request-and-notebook"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3"
  title: "蓝藻分类源码恢复与数据盘点 · supplied-notebook"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/summary.json?versionId=c70c65ab-1493-43f1-ab00-23f5e1acc355"
  title: "蓝藻分类源码恢复与数据盘点 · recovery-audit"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/inventory.jsonl?versionId=8b531bb7-e2d0-4ea6-94be-420094ee9eeb"
  title: "蓝藻分类源码恢复与数据盘点 · current-inventory"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/audit_classification.py?versionId=051464cf-c6ef-432a-80cb-00e51bfb1c3d"
  title: "蓝藻分类源码恢复与数据盘点 · audit-code"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/summary.json?versionId=70427bcc-7fec-447f-a64e-94b5213d8b8d"
  title: "蓝藻分类源码恢复与数据盘点 · full-retest"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/predictions.jsonl?versionId=bdca3ea2-bf8a-4286-8cf0-989e94502237"
  title: "蓝藻分类源码恢复与数据盘点 · full-retest-predictions"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/confusion_matrix.png?versionId=725c5107-98f5-4c39-adcd-8b5df7b6d45b"
  title: "混淆矩阵"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/prediction_examples.png?versionId=cd6d05c0-9c75-4eb7-8b6c-017bfdb13ae7"
  title: "十张原图预测对照"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/manifest.json?versionId=a901dedb-8bad-4ba7-9ed2-80bed482994e"
  title: "运行配置"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/run.log?versionId=8e936dfd-821e-4e0d-a2ad-4ffa40c6bcaa"
  title: "运行日志"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/run_evaluation.py?versionId=77e3061c-c40f-4a53-994d-1a34d6b497dd"
  title: "复测脚本"
- resource: "s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/render_results.py?versionId=4ea4d73b-ff5d-4118-8a87-24756563c9a4"
  title: "图表脚本"
---

# 蓝藻分类源码恢复与数据盘点

## 找回了模型，旧验证集仍缺逐图名单

少坤提供的 `train_cls_convnextv2_crop.ipynb` 与 R740 上第 50 轮的 `best.pt` 有 42 项默认配置吻合，388 项模型参数全部严格加载成功。我用其中的模型和验证预处理恢复了 PyTorch 推理，未重新训练。ONNX 数值一致性当时还没验证。

模型将原图长边缩至 1024，反射补齐正方形，从四角各取 640×640 局部图，与全图一起缩至 512×512。ConvNeXtV2 Base 提取特征后，拼接全局特征、局部注意力加权特征和局部最大值特征，分别输出五类形态和蓝藻存在性。

notebook 日志有 3933 张图，其中验证 784 张。旧权重记载验证 846 张，准确率 76.48%、Macro-F1 75.54%。盘点时目录有 4161 张，与实施方案的 4241 张也有出入。代码支持显式目录和随机划分，旧权重没保存名单。对这批图重跑默认分层随机划分得到 3331 张训练图、830 张验证图，两组重叠 76 个拍摄日期。

## 全量复测暴露了哪些混淆

我在 RTX 3090 上跑完全部 4161 张图，按当时标签计分，五分类答对 3280 张，准确率 78.83%、Macro-F1 78.85%。旧训练集可能包含其中部分图片，这组成绩适合诊断误分，无法衡量相对旧验证成绩的提升。

模型判为片状的 744 张中，标注为片状的有 368 张，召回率 93.64%，精确率 49.46%。带状被判成片状达 265 张，颗粒状被判成带状有 200 张。独立存在性头按 0.5 阈值判断，准确率 96.59%，漏检 112 张，误报 30 张。

## 后续实验怎样隔离来源

3140 张能从 DJI 文件名取日期，407 张从 EXIF 拍摄字段恢复，合计覆盖 84 天。余下 614 张均为十六进制文件名、1920×1280，缺拍摄日期和相机信息。片状堆积共 92 张，能定位日期的 72 张分布在 17 天，其中一天就有 25 张。后续正式实验按日期冻结划分，从可追溯的外部预训练权重初始化。跨类别有 103 组同名文件，逐图清单用类别目录和文件名共同标识，内容是否重复尚未比对。

延伸阅读　[蓝藻旧形态分类 MAE 首轮与监督探索](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md) · [蓝藻旧形态分类 MAE v2：协议与历史结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)

[《蓝藻分类源码恢复与数据盘点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/history/classification-recovery.md)
