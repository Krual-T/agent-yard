---
type: Experiment
title: v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照
description: 少坤要求沿用此前最高分单模型的过曝训练方法，加测Swin-Base和ConvNeXt-Base。两者严格五级mIoU分别为57.44%和48.71%，Swin超过此前的YOLO26m-sem，仍低于DINOv2 B的60.61%。
tags:
- cyanobacteria
- segmentation
- architecture-comparison
- fold0
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md
  title: v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/pipeline.json"
  title: "两架构串行训练与独立重载复评队列"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/preflight/"
  title: "配置等价、日期隔离、参数与10步GPU试跑"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/complete-results.json"
  title: "八份最佳权重独立复评、逐图矩阵与日期成绩"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/completion-audit.json"
  title: "CPU独立IoU复算、日期和曝光核验、代码集成与工作树回收"
- resource: "https://huggingface.co/timm/convnext_base.fb_in1k"
  title: "v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照 · convnext_base.fb_in1k"
- resource: "https://huggingface.co/timm/swin_base_patch4_window7_224.ms_in1k"
  title: "v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照 · swin_base_patch4_window7_224.ms_in1k"
---

# v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照

少坤希望保持训练方法不变，看换用两个Base规模的骨干能否超过DINOv2 B。参照模型是第200步Teacher，四向翻转TTA后在43张原图上取得严格五级60.61%、六类66.15%。

ConvNeXt-Base和Swin-Base都用ImageNet-1k预训练，四层空间特征接相同的128通道投影、逐级融合与水岸／五级双头。DINOv2沿用自监督预训练。其余训练条件保持一致，v1.6 Fold0的217张人标、1024×768整图、实际batch 16、水平和垂直翻转各0.5、水面过曝0.5，全量微调400步，未使用未标图。每20步验证一次，按包含水岸误判的严格五级mIoU选模。

R740串行训练和八份权重重载复评共用69分25秒。两组最佳版本都是Student四向TTA。

| 模型 | 最佳步数 | 五级／六类mIoU | 第400步五级 | 8月24日五级 |
|---|---:|---:|---:|---:|
| Swin-Base | 240 | 57.44%／63.49% | 51.94% | 30.46% |
| ConvNeXt-Base | 200 | 48.71%／55.97% | 41.46% | 28.98% |

Swin比ConvNeXt高8.73点，比此前YOLO26m-sem高2.33点，按未取整成绩仍落后DINOv2 3.16点。8月24日两者也都低于DINOv2的36.07%。两个新模型都在训练中段达到峰值，继续到400步已有明显回落。这轮没有单独调参或追加训练。八份权重重载后逐图像素计数一致，抽看的强光图275也保留了空间分割。

[现场记录《两架构串行训练与独立重载复评队列》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/pipeline.json)

延伸阅读　[固定沿用的DINOv2过曝B组训练配方](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md) · [v1.6固定过曝配方的四架构纯监督对照](/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md)

[《v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md)
