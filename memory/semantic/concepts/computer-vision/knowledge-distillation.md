---
type: Research Note
title: 视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作
description: VideoMamba、DM-CLIP、ViT-Linearizer 和 Tiny-vGamba 都有用 CLIP 指导 Mamba 类视觉学生的先例。单图 RGB 行人重识别仍需验证教师退出后，Mamba 学生能否独立保留跨相机身份判别能力。
tags:
- person-reid
- knowledge-distillation
- CLIP
- Mamba
- literature-review
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/knowledge-distillation.md
  title: 视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作（重写前全文）
- resource: "conversation://codex/01a1c0ee-a46b-7cb2-9b09-7244c576158a"
  title: "本人要求了解视觉蒸馏方式及CLIP到Mamba的相关研究"
- resource: "https://arxiv.org/abs/1503.02531"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · kd"
- resource: "https://arxiv.org/abs/1412.6550"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · fitnets"
- resource: "https://arxiv.org/abs/1612.03928"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · attention-transfer"
- resource: "https://arxiv.org/abs/1904.05068"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · rkd"
- resource: "https://arxiv.org/abs/1910.10699"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · crd"
- resource: "https://arxiv.org/abs/2203.08679"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · dkd"
- resource: "https://arxiv.org/abs/2205.01529"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · mgd"
- resource: "https://arxiv.org/abs/2309.12314"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · tinyclip"
- resource: "https://arxiv.org/abs/2307.12732"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · clip-kd"
- resource: "https://arxiv.org/html/2504.00037v2"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · vit-linearizer"
- resource: "https://openaccess.thecvf.com/content/ICCV2025W/ECLR/html/Haruna_Tiny-vGamba_Distilling_Large_Vision-Language_Knowledge_from_CLIP_into_a_Lightweight_ICCVW_2025_paper.html"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · tiny-vgamba"
- resource: "https://github.com/newralab-ai/tiny_vGamba/blob/main/model.py"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · tiny-vgamba-code"
- resource: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12036330"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · dm-clip"
- resource: "https://github.com/deepdaiv-multimodal/24su-DM-CLIP"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · dm-clip-code"
- resource: "https://arxiv.org/html/2403.06977v2"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · videomamba"
- resource: "https://arxiv.org/html/2510.19266v4"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · cab"
- resource: "https://arxiv.org/html/2502.15130v2"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · transmamba"
- resource: "https://arxiv.org/html/2603.21482v2"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · aladin"
- resource: "https://ojs.aaai.org/index.php/AAAI/article/view/33039"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · climb-reid"
- resource: "https://arxiv.org/abs/2404.19394"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · clip-mamba-pretraining"
- resource: "https://arxiv.org/abs/1703.01780"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · Mean Teacher"
- resource: "https://arxiv.org/abs/1706.00384"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · Deep Mutual Learning"
- resource: "https://openaccess.thecvf.com/content/ICCV2025/papers/Wei_ViT-Linearizer_Distilling_Quadratic_Knowledge_into_Linear-Time_Vision_Models_ICCV_2025_paper.pdf"
  title: "视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作 · ViT-Linearizer: Distilling Quadratic Knowledge into Linear-Time Vision Models"
- resource: "https://github.com/OpenGVLab/VideoMamba"
  title: "作者代码"
- resource: "https://github.com/newralab-ai/tiny_vGamba"
  title: "作者仓库"
- resource: "https://github.com/winycg/CLIP-KD"
  title: "作者实现"
- resource: "https://github.com/wph6/CAB"
  title: "作者实现"
- resource: "https://github.com/chen-xw/TransMamba-main"
  title: "作者实现"
- resource: "https://github.com/AsuradaYuci/CLIMB-ReID"
  title: "作者代码与PDF"
- resource: "https://github.com/raytrun/mamba-clip"
  title: "作者代码"
- resource: "https://dy8q0bnq8y.feishu.cn/wiki/Co5awLsRiiuYAlkqHhCcwGBanub"
  title: "找论文手册"
- resource: "https://dy8q0bnq8y.feishu.cn/wiki/Ow8fw2HtEiixDgkWlkbckdvHnef"
  title: "读论文手册"
---

# 视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作

为少坤梳理视觉蒸馏时，我把问题拆成两层。先确定教师要传递什么，再决定异构网络怎样对齐。训练时每批都运行冻结的 CLIP 教师，教师参数仍保持不变。行人重识别最终要看学生独立检索未见身份的表现和实测成本。

### 从检索错误选择蒸馏目标

类别软概率能传递训练身份之间的判断，整图特征可以投影后用 MSE 或余弦距离对齐。CLIP-KD 的简单特征 MSE 表现较强，适合作基线。已有实验还用 KL 对齐批内样本相似度，关注同一身份跨相机能否聚在一起。它与 RKD 同属关系蒸馏，具体损失不同。

若错误集中在遮挡和部位错位，可进一步比较图内 patch 关系、局部显著区域和掩码恢复。师生的裁剪、翻转、网格坐标要对应，Mamba-Reg 还要处理寄存 token 和扫描顺序。使用 CLIP-ReID 身份文本原型可以引入图文关系，属性描述则需要另外确认数据质量。

### 四项直接先例各能借鉴什么

- **ViT-Linearizer** 用 CLIP ViT-B/16 等教师指导采用 Mamba-2 的 Adventurer，在学生可见 token 上匹配中间层两两余弦相似度，再做掩码预测。Adventurer-B 的 84.3% 是 224 分辨率微调后的 ImageNet Top-1。调研时未确认完整复现代码。
- **VideoMamba** 用 CLIP-ViT-B 指导 VideoMamba-M 视频掩码预训练。其消融中只对齐最后一层优于追加多层，提示应单独验证监督层数。
- **Tiny-vGamba** 用冻结的 CLIP ViT-B/32 指导 ResNet-18 与 Gamba-Cell 混合学生，结合 logit 和特征均值、方差监督。公开仓库当时只见 `model.py`，缺完整训练过程。
- **DM-CLIP** 将 ViT 知识迁移给 Mamba 图像编码器以保留图文能力。出版摘要和作者仓库给出了 DataComp 训练入口，具体损失、学生变体与计时协议仍待核清。

最接近身份检索的两项工作各有差异。ALADIN 蒸馏全局、属性和局部语义，学生为 ResNet-IBN 或 ViT。CLIMB-ReID 在推理时仍运行 CLIP 视觉编码器。这轮调研尚未找到完整匹配单图 RGB、教师退出、Mamba 独立检索的研究，也未复现上述论文。

[对话《少坤要求了解视觉蒸馏方式及CLIP到Mamba的相关研究》](conversation://codex/01a1c0ee-a46b-7cb2-9b09-7244c576158a)

延伸阅读　[person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md) · [person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md) · [Hinton 等（2015）：Distilling the Knowledge in a Neural Network](/semantic/entities/sources/papers/hinton-2015-distilling.md)

[《视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/knowledge-distillation.md)
