---
type: Experiment
title: SAM 3 蓝藻重标注试验
description: SAM 3 在28张蓝藻诊断图上的文字预标对提示词和阈值很敏感，人工点框在B02上能圈出靠岸候选，在A01上却会违背点选约束。我建议先统一前景定义，再逐图审核模型候选。
tags:
- cyanobacteria
- segmentation
- annotation
- sam3
- v1
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md
  title: SAM 3 蓝藻重标注试验（重写前全文）
- resource: "conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720"
  title: "质疑A01与B02标注口径后，要求下载SAM3权重并实际试效果"
- resource: "https://github.com/facebookresearch/sam3"
  title: "SAM3官方实现、图片文字与交互式提示接口"
- resource: "https://modelscope.cn/models/facebook/sam3"
  title: "本次实际下载SAM3检查点的公开镜像"
---

# SAM 3 蓝藻重标注试验

少坤在看 MBAUNet V1 对照时，对 A01 和 B02 的蓝藻标注口径提出疑问，希望试试自动重标。我在 R740 的独立环境中运行了 Meta 官方 SAM 3，权重从 ModelScope 的 `facebook/sam3` 公开镜像下载并校验。试验保留了原 V1 标签、工作台人工采纳结果和正式模型成绩。

## 文字提示能找出多少候选

我用了此前的24张诊断图，另加两张大面积前景和两张旧标签为空的对照图。每张分别跑整图和原评测 ROI。后者先将短边缩到896，再中心裁剪896×896，RGB 和标签均与原评测流程逐像素一致。

固定像素概率阈值0.5，对保留实例取并集。下表统计整图产生非空掩膜的图数，每组共28张。

| 提示词 | 概念置信度0.5 | 概念置信度0.2 |
|---|---:|---:|
| `algal bloom` | 0 | 0 |
| `algae` | 1 | 7 |
| `cyanobacterial bloom` | 0 | 0 |
| `green algae` | 5 | 13 |
| `floating algae` | 7 | 14 |
| `green scum` | 0 | 0 |

后三个提示词是在看到首轮失败后补试的。`green algae` 降低置信度门槛后，与旧标签的累积像素 IoU 在整图上从13.88%升至34.61%，在 ROI 上从18.73%升至36.08%。旧标签本身仍有争议，这组特选样本衡量的是候选覆盖和标签一致度，全 V1 重标准确率仍未知。

## 人工提示也要检查模型是否照做

点和框都根据 RGB 选取。A01 的 ROI 旧标签覆盖50.97%，`floating algae` 却圈出了几处露出水面的植物。点选候选的模型质量分高达0.9375，覆盖98.33%的水面，连标为背景的反光点也收了进去。加框后覆盖降至17.41%，又漏掉一个前景点。

B02 的旧标签覆盖8.09%。点选和点框分别覆盖4.90%和6.42%，都满足正负点约束，点框与旧标签 IoU 为55.96%。靠岸区域已有可用候选，薄绿水是否算前景仍需人判断。批量采纳前，最要紧的是统一稀薄藻、均匀绿水、反光和岸边植物的标注规则。

[对话《质疑A01与B02标注口径后，要求下载SAM3权重并实际试效果》](conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720) · [本次实际下载SAM3检查点的公开镜像](https://modelscope.cn/models/facebook/sam3)

延伸阅读　[MBAUNet 的 V1 RGB 迁移实验](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md)

[《SAM 3 蓝藻重标注试验》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md)
