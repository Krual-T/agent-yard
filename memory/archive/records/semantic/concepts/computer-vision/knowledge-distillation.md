---
type: Research Note
title: 视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作
description: 梳理视觉蒸馏的知识目标，核对四项直接用CLIP指导Mamba类学生的工作，并分析其与当前RGB行人重识别实验的关系
tags: [person-reid, knowledge-distillation, CLIP, Mamba, literature-review]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: owner-request
    resource: conversation://codex/01a1c0ee-a46b-7cb2-9b09-7244c576158a
    author: human:tang-shaokun
    title: 本人要求了解视觉蒸馏方式及CLIP到Mamba的相关研究
  - id: existing-research
    resource: /semantic/entities/projects/person-reid/ideas.md
    author: agent:jarvis
  - id: kd
    resource: https://arxiv.org/abs/1503.02531
  - id: fitnets
    resource: https://arxiv.org/abs/1412.6550
  - id: attention-transfer
    resource: https://arxiv.org/abs/1612.03928
  - id: rkd
    resource: https://arxiv.org/abs/1904.05068
  - id: crd
    resource: https://arxiv.org/abs/1910.10699
  - id: dkd
    resource: https://arxiv.org/abs/2203.08679
  - id: mgd
    resource: https://arxiv.org/abs/2205.01529
  - id: tinyclip
    resource: https://arxiv.org/abs/2309.12314
  - id: clip-kd
    resource: https://arxiv.org/abs/2307.12732
  - id: vit-linearizer
    resource: https://arxiv.org/html/2504.00037v2
  - id: tiny-vgamba
    resource: https://openaccess.thecvf.com/content/ICCV2025W/ECLR/html/Haruna_Tiny-vGamba_Distilling_Large_Vision-Language_Knowledge_from_CLIP_into_a_Lightweight_ICCVW_2025_paper.html
  - id: tiny-vgamba-code
    resource: https://github.com/newralab-ai/tiny_vGamba/blob/main/model.py
  - id: dm-clip
    resource: https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12036330
  - id: dm-clip-code
    resource: https://github.com/deepdaiv-multimodal/24su-DM-CLIP
  - id: videomamba
    resource: https://arxiv.org/html/2403.06977v2
  - id: cab
    resource: https://arxiv.org/html/2510.19266v4
  - id: transmamba
    resource: https://arxiv.org/html/2502.15130v2
  - id: aladin
    resource: https://arxiv.org/html/2603.21482v2
  - id: climb-reid
    resource: https://ojs.aaai.org/index.php/AAAI/article/view/33039
  - id: clip-mamba-pretraining
    resource: https://arxiv.org/abs/2404.19394
---

# 视觉知识蒸馏与CLIP→Mamba

检索日期：2026年11月10日。用途是理解方法、确定精读文献和后续比较对象。当前实验的真实配置与进展见[项目页](/semantic/entities/projects/person-reid.md)，本文的阅读次序和研究取舍为Jarvis建议。

**本轮核到四项直接使用CLIP指导Mamba类视觉学生的工作：VideoMamba、DM-CLIP、ViT-Linearizer、Tiny-vGamba。** 它们涉及视频预训练、图文模型压缩、图像分类和语义分割，采用的学生路线包括纯SSM路线、Mamba-2路线及CNN与Mamba混合路线。当前单图RGB ReID需要按身份检索任务检验迁移效果。研究问题可以进一步落到：教师提供哪类知识、异构结构如何对齐，以及学生独立推理时能保留多少身份判别能力。

## 视觉蒸馏主要学什么

从基本机制看，教师给学生提供额外训练目标。选择方法先看监督对象：预测、表示和表示之间的关系；再看怎样计算损失、怎样组织教师。下表是可组合的方法地图，对比学习、掩码恢复和图文监督可作用在相同的特征或关系上。

| 方式 | 学生具体学什么 | 常见实现与代表论文 | 当前ReID中的用途 |
| --- | --- | --- | --- |
| 输出／logit蒸馏 | 教师对类别的软判断 | 温度softmax＋KL；[KD](https://arxiv.org/abs/1503.02531)、[DKD](https://arxiv.org/abs/2203.08679) | 可迁移训练ID分类知识，最终检验未见ID的检索表现 |
| 全局／中间层特征蒸馏 | 每张图或各层的表示 | 投影后MSE、余弦距离；[FitNets](https://arxiv.org/abs/1412.6550)、[CLIP-KD](https://arxiv.org/abs/2307.12732) | 对应当前整图特征对齐；多层监督需确定层与维度的对应 |
| 空间／局部／显著图蒸馏 | 哪些图像区域重要、各部位如何表达 | patch或部位特征、从激活构造的空间图；[Attention Transfer](https://arxiv.org/abs/1612.03928) | 可研究遮挡、部位错位；师生裁剪、翻转和网格坐标要一致 |
| 关系蒸馏 | 样本、token或原型间的几何结构 | 距离、角度、相似度分布；[RKD](https://arxiv.org/abs/1904.05068) | 对应检索中的正负样本关系；当前batch相似度KL属于这一类，具体损失与RKD分别命名 |
| 对比蒸馏 | 区分相互匹配的师生表示与其他表示 | 对比目标；[CRD](https://arxiv.org/abs/1910.10699) | 用ID标签识别同身份多图，明确哪些样本应作正对或负对 |
| 掩码／恢复蒸馏 | 从部分信息恢复教师表示 | 遮蔽学生特征并重建教师特征；[MGD](https://arxiv.org/abs/2205.01529) | 可检查缺失局部信息时的表示恢复；遮图片、遮特征和保留哪些token分别定义 |
| 图文语义／跨模态蒸馏 | 图片与文本、属性或语义原型的对应 | 双向图文相似度分布；[TinyCLIP](https://arxiv.org/abs/2309.12314) | 可使用CLIP-ReID身份文本原型；属性描述则需要额外的数据与可靠性处理 |
| 结构相关的内部蒸馏 | Transformer与SSM内部可对应的信号 | 中间token关系或Q/K与B/C投影桥；[ViT-Linearizer](https://arxiv.org/html/2504.00037v2)、[CAB](https://arxiv.org/html/2510.19266v4) | 用于研究异构知识迁移，需要提取内部张量并处理扫描顺序 |

教师组织方式另有冻结教师、在线互学、EMA教师、多教师和分阶段训练。例如[Mean Teacher](https://arxiv.org/abs/1703.01780)用参数EMA产生一致性目标，[Deep Mutual Learning](https://arxiv.org/abs/1706.00384)让网络互相教学。这一维度可以与表中目标组合。当前在线执行冻结教师前向属于冻结教师蒸馏；教师是否更新要单独说明。

## 四项直接的CLIP→Mamba相关工作

### ViT-Linearizer：中间关系与掩码预测

[ViT-Linearizer: Distilling Quadratic Knowledge into Linear-Time Vision Models](https://openaccess.thecvf.com/content/ICCV2025/papers/Wei_ViT-Linearizer_Distilling_Quadratic_Knowledge_into_Linear-Time_Vision_Models_ICCV_2025_paper.pdf)，ICCV 2025；本轮主要核读[2026年2月arXiv v2](https://arxiv.org/html/2504.00037v2)的§3及实验表。

教师包括CLIP ViT-B/16，主学生为采用Mamba-2的Adventurer。其activation matching计算中间层token特征两两余弦相似度，迁移token之间的关系；再用掩码预测学习教师表示。中间关系对齐限定在学生可见token。论文报告ImageNet分类及ADE20K、Cityscapes分割；Adventurer-B在224分辨率微调后ImageNet top-1为84.3%。这是任务适配后的成绩，复现时保留预训练与微调阶段。

对当前学生可优先理解“patch关系怎样从教师传给学生”。Adventurer与现用Mamba-Reg的结构、寄存token及扫描方式分别核对。本文未确认可完整复现该论文的作者代码入口，方法分析据论文。

### VideoMamba：CLIP指导的视频掩码预训练

[VideoMamba: State Space Model for Efficient Video Understanding](https://arxiv.org/html/2403.06977v2)，ECCV 2024；[作者代码](https://github.com/OpenGVLab/VideoMamba)。核读§3.4、§4.2及Table 5。

论文采用CLIP-ViT-B指导VideoMamba-M的自监督视频预训练，使用掩码输入并对齐保留token；其消融比较了掩码方式、比例与对齐层。该设置中最后一层对齐优于加入更多层，适合作为多层监督可能带来过约束的具体案例。论文还包含Mamba模型间的自蒸馏，两种训练分别理解。

这项工作说明CLIP→Mamba的直接监督已经出现在早期视频研究中。当前单图ReID可借鉴监督对象与掩码设置；视频时空输入和文本检索分支按对应任务解释。

### Tiny-vGamba：冻结CLIP视觉教师与混合学生

[Tiny-vGamba: Distilling Large Vision-(Language) Knowledge from CLIP into a Lightweight vGamba Network](https://openaccess.thecvf.com/content/ICCV2025W/ECLR/html/Haruna_Tiny-vGamba_Distilling_Large_Vision-Language_Knowledge_from_CLIP_into_a_Lightweight_ICCVW_2025_paper.html)，ICCV 2025 ECLR Workshop。核读出版页及原PDF的§4.2—4.3.1；[作者仓库](https://github.com/newralab-ai/tiny_vGamba)。

教师为冻结CLIP ViT-B/32视觉编码器。学生在ResNet-18末段加入Mamba Gamba-Cell，论文描述logit监督、特征均值与方差对齐以及轻量通道注意力，评测分类、检测和分割。它为CNN与Mamba混合学生提供直接参考。

本轮公开仓库仅见`model.py`，教师logit构造及完整训练链路需补核。原文用test accuracy选模，当前实验沿既定评测隔离处理。

### DM-CLIP：面向高效CLIP图像编码器的早期工作

[DM-CLIP: Knowledge Distillation Transformer to Mamba for efficient CLIP](https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12036330)，韩国电子工程学会2024年11月秋季会议，691—695页；作者仓库注明本科生论文竞赛海报场次。[作者代码与README](https://github.com/deepdaiv-multimodal/24su-DM-CLIP)与出版页相互链接。

作者明确将Transformer ViT知识迁移到Mamba图像编码器，以保留图文模型能力并降低推理成本。README提供MambaVision依赖、DataComp训练入口和多数据集评测线索。本轮核读出版摘要、作者README及仓库文件入口，未逐项核清损失、学生具体变体与计时协议。

该论文是直接相关先例，可继续从作者PDF和训练源码精读。其学术场次、任务与验证范围单独保留；本文不把摘要中的加速数字外推到现用Mamba-Reg。

## 异构迁移与ReID还要接着读什么

| 工作 | 与当前问题的关系 | 阅读重点 |
| --- | --- | --- |
| [CLIP-KD，CVPR 2024](https://arxiv.org/abs/2307.12732) | 系统比较CLIP模型蒸馏，包含关系、特征、梯度与交互对比目标 | 简单特征MSE在其设置中表现强，先建立可靠基线，再检查更复杂目标的增益；[作者实现](https://github.com/winycg/CLIP-KD) |
| [TinyCLIP，ICCV 2023](https://arxiv.org/abs/2309.12314) | 图文affinity监督与权重继承 | affinity目标可作为异构迁移线索；权重继承需核对具体结构对应 |
| [CAB，2026年9月v4预印本](https://arxiv.org/html/2510.19266v4) | DeiT→Vim视觉实验，训练期桥接学生B/C与教师K/Q | 对齐内部投影及跨层映射；全数据实验中对齐停止时机影响结果；[作者实现](https://github.com/wph6/CAB) |
| [TransMamba，2025年10月v2预印本](https://arxiv.org/html/2502.15130v2) | Transformer→多种视觉Mamba的通用迁移 | 参数选择性继承、分层初始化及多方向自适应特征对齐；[作者实现](https://github.com/chen-xw/TransMamba-main)。本文将其作为异构方法参考，当前直接CLIP实验另依原文具体设置核清 |
| [ALADIN，2026年3月v2预印本](https://arxiv.org/html/2603.21482v2) | CLIP→轻量ReID学生，学生为ResNet-IBN或ViT | 全局、属性、局部语义蒸馏，推理保留学生；文本到patch的定位构造需进一步核清 |
| [CLIMB-ReID，AAAI 2025](https://ojs.aaai.org/index.php/AAAI/article/view/33039) | 单图／视频ReID的CLIP与Mamba混合建模 | MMC、重要性重排和时序Mamba；CLIP视觉编码器保留在推理路径，按完整混合模型比较；[作者代码与PDF](https://github.com/AsuradaYuci/CLIMB-ReID) |
| [CLIP-Mamba，2024年技术报告](https://arxiv.org/abs/2404.19394) | 以CLIP图文对比预训练学习Mamba模型 | 阅读时按图文预训练路线定位，比较其零样本及域外评测；[作者代码](https://github.com/raytrun/mamba-clip) |

本轮核读的直接CLIP→Mamba实例以分类、视频及分割为主；当前“单图RGB ReID、教师在推理时退出、Mamba学生独立检索”的完整设定仍保留为定点检索缺口。四项直接工作、ALADIN的ReID蒸馏和CLIMB-ReID的混合建模，已构成需要正面比较的方法背景。

## 当前路线怎样组织下一步阅读

**Jarvis的建议是先建立方法对应，再选择研究变量。** 现有特征、关系与组合实验，已经覆盖整图表示和batch样本关系；ViT-Linearizer增加了图内patch关系，VideoMamba提供了掩码及层数选择的对照，ALADIN则把知识进一步落实到属性和局部身份细节。先看这些差异对应哪些真实错检，能帮助解释追加哪种监督。

建议精读顺序为：CLIP-KD → ViT-Linearizer → VideoMamba → ALADIN；Tiny-vGamba与DM-CLIP用于补齐直接先例，CAB和TransMamba用于深入结构对齐。每篇记录教师、学生、传递对象、损失、训练数据、推理保留模块及关键消融，沿作者代码补核实现。

在当前项目中，进一步实验可围绕三种具体问题组织：跨相机同身份的关系是否更稳定；遮挡与部位错位是否改善；仅保留Mamba学生时的检索质量与实测成本如何变化。它们属于研究候选，收益由相同训练条件和评测协议下的实验决定。当前学生对齐位置、文本原型条件、显存与既有候选优先级仍见[项目ideas](/semantic/entities/projects/person-reid/ideas.md#视觉蒸馏候选与-clipsiglipmamba-的选择2026-11-09)。

## 检索与核读范围

从既有ReID文献及上述种子论文出发，交叉检索`CLIP Mamba distillation`、`CLIP Mamba knowledge distillation ReID`、`Transformer to Mamba distillation`及直接论文名，核对作者／出版方原文与可访问代码入口。经典KD、FitNets、RKD、CRD、DKD、MGD、TinyCLIP和CLIP-KD用于方法地图；直接与异构工作按上述章节核读。检索按[找论文手册](https://dy8q0bnq8y.feishu.cn/wiki/Co5awLsRiiuYAlkqHhCcwGBanub)和[读论文手册](https://dy8q0bnq8y.feishu.cn/wiki/Ow8fw2HtEiixDgkWlkbckdvHnef)采用种子扩展与问题—方法—实验核对，未把二手摘要作为技术事实来源。

本轮为代表性文献梳理，没有覆盖全部视觉任务、所有2026年投稿或每项工作的完整实现。部分CVF直接抓取受403限制，使用其官方检索正文与arXiv可读版本核读对应部分。DM-CLIP全文损失、ViT-Linearizer可复现代码、Tiny-vGamba完整训练代码，以及当前RGB ReID完整设定的文献覆盖继续保留具体缺口。未复现实验或启动新训练，作者成绩均按其原任务与协议解释。

2015年基础蒸馏论文的温度、梯度缩放与专家部分精读，见[来源摘要及原件](/semantic/entities/sources/papers/hinton-2015-distilling.md)；后续阅读接续该页。
