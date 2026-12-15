---
type: Research Ideas
title: person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生
description: 保存本人在 3090 开展教师—学生 ReID 研究的设想、论文方法、视觉蒸馏候选、基线差距与扫描机制判断
tags: [person-reid, persona-reid, research, ideas, CLIP, SigLIP, Mamba, knowledge-distillation]
aliases: [persona-reid, persona-reid ideas]
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-10T10:41:25+08:00'
sources:
  - id: openclip-teacher-candidates-20261110
    resource: https://github.com/mlfoundations/open_clip
  - id: dfn-l14-39b
    resource: https://huggingface.co/apple/DFN2B-CLIP-ViT-L-14-39B
  - id: eva-clip
    resource: https://github.com/baaivision/EVA/blob/master/EVA-CLIP/README.md
  - id: clip-scgi
    resource: https://arxiv.org/html/2410.09382v1
  - id: owner-idea
    resource: conversation://codex/01a1ba67-426c-7a50-be1f-c39a3a1237a2
    author: human:tang-shaokun
  - id: visual-distillation-literature
    resource: /semantic/concepts/computer-vision/knowledge-distillation.md
    author: agent:jarvis
  - id: clip-reid
    resource: https://arxiv.org/abs/2211.13977
  - id: clip-reid-config
    resource: https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_clipreid.yml
  - id: clip-reid-model
    resource: https://github.com/Syliz517/CLIP-ReID/blob/master/model/make_model_clipreid.py
  - id: pose2id
    resource: https://openaccess.thecvf.com/content/CVPR2025/papers/Yuan_From_Poses_to_Identity_Training-Free_Person_Re-Identification_via_Feature_Centralization_CVPR_2025_paper.pdf
  - id: baseline-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-baseline-and-scan-audit
    author: agent:jarvis
  - id: pcl-clip
    resource: https://arxiv.org/html/2310.17218v3
  - id: climb-reid
    resource: https://ojs.aaai.org/index.php/AAAI/article/view/33039
  - id: climb-author-paper
    resource: https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf
  - id: reidmamba
    resource: https://arxiv.org/html/2511.07948v1
  - id: reidmamba-official
    resource: https://github.com/GuHY777/ReIDMamba
  - id: clip-cross-domain-kd
    resource: https://openreview.net/pdf/569f81221770a0f7112be0d03151f4c650bdae9d.pdf
  - id: aladin
    resource: https://arxiv.org/html/2603.21482v2
  - id: clip3dreid
    resource: https://openaccess.thecvf.com/content/CVPR2024/html/Liu_Distilling_CLIP_with_Dual_Guidance_for_Learning_Discriminative_Human_Body_CVPR_2024_paper.html
  - id: profd
    resource: https://arxiv.org/abs/2409.20081
  - id: distilled-reid
    resource: https://openaccess.thecvf.com/content_CVPR_2019/papers/Wu_Distilled_Person_Re-Identification_Towards_a_More_Scalable_System_CVPR_2019_paper.pdf
  - id: rkd
    resource: https://openaccess.thecvf.com/content_CVPR_2019/html/Park_Relational_Knowledge_Distillation_CVPR_2019_paper.html
  - id: tinyclip
    resource: https://arxiv.org/abs/2309.12314
  - id: clip
    resource: https://arxiv.org/abs/2103.00020
  - id: siglip
    resource: https://openaccess.thecvf.com/content/ICCV2023/html/Zhai_Sigmoid_Loss_for_Language_Image_Pre-Training_ICCV_2023_paper.html
  - id: siglip2
    resource: https://arxiv.org/abs/2502.14786
  - id: vim
    resource: https://arxiv.org/abs/2401.09417
  - id: vmamba
    resource: https://arxiv.org/abs/2401.10166
  - id: mamba
    resource: https://arxiv.org/abs/2312.00752
  - id: mambaout
    resource: https://openaccess.thecvf.com/content/CVPR2025/html/Yu_MambaOut_Do_We_Really_Need_Mamba_for_Vision_CVPR_2025_paper.html
  - id: mambapro
    resource: https://arxiv.org/abs/2412.10707
  - id: siglip-person-retrieval
    resource: https://link.springer.com/article/10.1007/s11042-026-21882-7
  - id: mamba-r
    resource: https://arxiv.org/abs/2405.14858
  - id: hinton-kd
    resource: https://arxiv.org/abs/1503.02531
  - id: fitnets
    resource: https://arxiv.org/abs/1412.6550
  - id: dkd
    resource: https://openaccess.thecvf.com/content/CVPR2022/html/Zhao_Decoupled_Knowledge_Distillation_CVPR_2022_paper.html
  - id: attention-transfer
    resource: https://arxiv.org/abs/1612.03928
  - id: crd
    resource: https://arxiv.org/abs/1910.10699
  - id: mgd
    resource: https://www.ecva.net/papers/eccv_2022/papers_ECCV/html/140_ECCV_2022_paper.php
  - id: pdrd
    resource: https://www.sciencedirect.com/science/article/abs/pii/S0031320324002061
  - id: cab
    resource: https://arxiv.org/html/2510.19266v4
  - id: cab-code
    resource: https://github.com/wph6/CAB
  - id: transmamba
    resource: https://arxiv.org/html/2502.15130v2
  - id: mldr-kd
    resource: https://arxiv.org/html/2502.06189v1
  - id: mean-teacher
    resource: https://arxiv.org/abs/1703.01780
  - id: deep-mutual-learning
    resource: https://arxiv.org/abs/1706.00384
  - id: reid-paradigm-comparison
    resource: https://arxiv.org/html/2601.20598v1
---

# person-reid 研究 ideas

## 本人提出并确认的路线

2026-11-08，汤少坤协助推进实验室 **3090** 上的行人重识别研究，最初设想是用 **CLIP，或者 SigLIP，作为教师模型，指导 Mamba 学生训练**；先调研相关论文及其方法，再推进实验。项目归属及11月10日本人补充的协助目标统一见[项目页](/semantic/entities/projects/person-reid.md#项目归属与协助目标)。

同日，汤少坤确认首轮路线：**先用 ReID 适配后的 CLIP 教师指导 Mamba 学生，分别验证特征蒸馏、关系蒸馏及两者组合，再比较 SigLIP。** 原始设想和本次选择均来自本人陈述。下文具体配置、候选假设及实验细节为 Jarvis 的调研建议，尚待实验检验。

本页按已有工程名 `person-reid` 归档，同时保留本次使用的 `persona-reid` 别名。工程、环境及数据入口见[项目页](/semantic/entities/projects/person-reid.md)。

### 实施进展

同日，汤少坤要求开始实施，并明确授权自行查找官方代码、优先使用现有 CLIP 官方权重。已下载 OpenAI CLIP ViT-B/16、Mamba-Reg Small 与 Google SigLIP 官方资源，完成教师适配、Mamba 基线、三种蒸馏的实现及 GPU 短训验证。首轮 Market-1501 正式套件已于 2026-11-09 02:22 全部完成，覆盖 CLIP 路线及 SigLIP 比较。实际模型配置、评测协议、完整结果与恢复入口统一记录在[项目页](/semantic/entities/projects/person-reid.md#首轮正式实验2026-11-08)。本页继续维护研究问题和论文依据。

2026-11-09，汤少坤追加要求：参照官方纯视觉方案与完整两阶段 CLIP-ReID 方案，各自用完整训练集重新训练，训练身份不再抽出验证，并追加两类教师下的 Mamba 蒸馏。正式套件已于当日 11:59 启动，执行共同学生基线＋每类教师的特征／关系／组合三组对照；学生训练设置保持相同，按最后一轮报告。详细方案及运行状态见[官方复现与双教师蒸馏](/semantic/entities/projects/person-reid.md#官方-clip-reid-复现与双教师蒸馏2026-11-09)。

## 当前判断与调研范围

**当前优先完成官方纯视觉 CLIP 与完整两阶段 CLIP-ReID 的复现，并在完整训练集上比较两类教师指导 Mamba 的蒸馏效果。** 首轮已完成 CLIP／SigLIP 与特征、关系、组合的筛选；本轮先补齐教师方法和训练条件，固定学生配置检验教师适配方法对蒸馏收益的影响。局部语义、扫描变化及 SigLIP 2 保留为后续候选。

已有工作覆盖了 CLIP 与 Mamba 混合建模、CLIP 到视觉学生的蒸馏、属性与局部对齐、关系蒸馏。研究贡献需要落实到具体失败现象、相应机制和有区分力的实验上。单独替换骨干或教师可作为实验变量，论文贡献还需要进一步形成。

2026-11-08 首批纳入 22 篇论文／投稿稿，2026-11-09 补入 P23 Pose2ID，并核对 CLIP-ReID 官方基线、配置及实际扫描路径。重点核读 CLIMB-ReID 作者 PDF 的方法、推理与实验设置，ReIDMamba、PCL-CLIP、ALADIN 的方法和实验章节；其余按原论文摘要、官方论文页或相关章节整理。论文成绩均为作者报告；调研阶段未复现论文成绩，后续工程实施见项目页。OpenReview 的一篇投稿稿受原站访问限制，单独标注阅读与发表状态。

当前以 **有 ID 标签、单图 RGB → RGB 检索**为首轮工作假设，依据是现有 Market-1501、MSMT17 等工程数据。视频、多光谱、换衣、文本搜人分别涉及额外输入或评测协议，以下相关论文用于借鉴机制，实验结果按各自任务解读。

## 最相关的论文与方法

| 编号／论文 | 发表或版本 | 关键方法 | 对本项目的用途 |
| --- | --- | --- | --- |
| P01 [CLIP-ReID: Exploiting Vision-Language Model for Image Re-Identification without Concrete Text Labels](https://arxiv.org/abs/2211.13977) | AAAI 2023 | 两阶段学习 ID 专属文本 tokens，再用冻结文本特征指导视觉编码器 | 教师适配方案；理解无自然语言标注的 ReID 如何使用 CLIP |
| P02 [Prototypical Contrastive Learning-based CLIP Fine-tuning for Object Re-identification](https://arxiv.org/html/2310.17218v3) | 2023 首稿；本次读 2026-01 v3 | 用身份视觉原型及动量 memory bank，直接以 PCL 微调 CLIP | 较简洁的教师适配对照；检查文本提示带来的增益 |
| P03 [CLIMB-ReID: A Hybrid CLIP-Mamba Framework for Person Re-Identification](https://ojs.aaai.org/index.php/AAAI/article/view/33039) | AAAI 2025 | 多记忆协作 MMC、重要性重排 IRM、多时间尺度 Mamba | 最直接的 CLIP＋Mamba 相关工作；须核清混合网络与学生独立推理的差异 |
| P04 [ReIDMamba: Learning Discriminative Features with Visual State Space Model for Person Re-Identification](https://arxiv.org/html/2511.07948v1) | TMM 2026，28:5936–5947；2025 arXiv 初稿 | Mamba-R 骨干、多 class tokens、MGFE、多分支排名正则 RATR | 纯 Mamba 学生基线及初始化来源 |
| P05 [Distilling Cross-Domain Knowledge for Person Re-ID by Aligning Any Pretrained Encoder with CLIP Textual Features](https://openreview.net/pdf/569f81221770a0f7112be0d03151f4c650bdae9d.pdf) | OpenReview／ICLR 2025 投稿稿；发表状态未完成原站核验 | adapter／PCA 对齐维度，蒸馏图像与 ID 文本特征的相似度分布 | CLIP-ReID → 异构视觉学生的直接方法线索 |
| P06 [ALADIN: Attribute-Language Distillation Network for Person Re-Identification](https://arxiv.org/html/2603.21482v2) | arXiv，2026-03 v2 | 冻结 CLIP、MLLM 属性描述、动态提示、全局／属性／局部蒸馏 | 与“CLIP 教师、轻量学生、推理仅学生”高度接近 |
| P07 [Distilling CLIP with Dual Guidance for Learning Discriminative Human Body Shape Representation](https://openaccess.thecvf.com/content/CVPR2024/html/Liu_Distilling_CLIP_with_Dual_Guidance_for_Learning_Discriminative_Human_Body_CVPR_2024_paper.html) | CVPR 2024；CLIP3DReID | CLIP 生成体形描述，最优传输对齐局部特征与形状文本，结合全局视觉和 SMPL 身份空间 | 局部语义与跨外观鲁棒性；引入 3D 先验前需算清成本 |
| P08 [ProFD: Prompt-Guided Feature Disentangling for Occluded Person Re-Identification](https://arxiv.org/abs/2409.20081) | ACM MM 2024 | 部位提示、带噪分割先验、混合注意力解码、自蒸馏保留 CLIP 知识 | 遮挡与部位错配；研究预训练知识在适配中的遗忘 |
| P09 [Distilled Person Re-Identification: Towards a More Scalable System](https://openaccess.thecvf.com/content_CVPR_2019/papers/Wu_Distilled_Person_Re-Identification_Towards_a_More_Scalable_System_CVPR_2019_paper.pdf) | CVPR 2019 | 多教师、自适应知识聚合、Log-Euclidean 相似度蒸馏 | ReID 蒸馏的早期直接先例；训练／测试 ID 不重合时的关系迁移 |

### CLIMB-ReID：最需要划清的重合范围

论文使用 **CLIP ViT-B/16 视觉编码器**提取帧级 class／patch tokens。MMC 为每个身份维护多个代理，通过 Mean、Hard 等样本策略动量更新；IRM 按 class 与 patch token 的相似性双向重排，再交给 Mamba。视频设置进一步融合不同时间尺度。单图设置使用 S=1 的 IRM，推理时拼接原帧级特征与 IRM 特征。因此，CLIP 视觉编码器仍在推理路径中。[论文及作者 PDF](https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf)

可借鉴的是原型更新和前景语义排序。我们的候选方向应明确教师退出后的学生结构、传递的知识以及对学生检索的作用。若后续选择“CLIP 特征后接 Mamba”，应将 CLIMB-ReID 列为直接结构基线。

[官方代码](https://github.com/AsuradaYuci/CLIMB-ReID)已公开。README 示例的脚本名与仓库文件名有出入，且给出 PyTorch 1.8／CUDA 10.2 环境说明；复现前需按实际入口核对依赖。

### ReIDMamba：学生端优先参考

论文以 ImageNet 预训练 **Mamba-R-S/16**为骨干，沿序列插入多个 class tokens，用 BNNeck、ID loss 和 triplet loss 建立基线；MGFE 提取多粒度分支，RATR 通过可微排名相关约束促进分支差异。最终拼接各分支特征。[方法](https://arxiv.org/html/2511.07948v1#S3)

首轮可先采用其 Mamba strong baseline，再增加蒸馏。若每个分支都对齐同一教师向量，可能削弱多分支的差异性；应分别测试只约束全局输出、约束主干、约束各分支的效果。这里的冲突是待验证假设。

[官方代码](https://github.com/GuHY777/ReIDMamba)提供 Mamba-R-Small 权重入口；它与普通 Vim-S 的初始化应分别标识。2026-11-08 查阅官方仓库时，其引用信息已更新为 TMM 2026，28:5936–5947，DOI [10.1109/TMM.2026.3668499](https://doi.org/10.1109/TMM.2026.3668499)；本页方法分析仍依据上述 arXiv v1。

### CLIP-ReID 与 PCL-CLIP：先形成可用教师

CLIP-ReID 第一阶段冻结图像／文本编码器，为训练 ID 学习提示 tokens；第二阶段固定文本侧，用身份、triplet 和图文约束微调图像编码器。检索由视觉特征完成。[论文](https://arxiv.org/abs/2211.13977)；[代码](https://github.com/Syliz517/CLIP-ReID)

PCL-CLIP 改用动态更新的视觉身份原型直接适配 CLIP，给出了无需提示学习的较简单路径。[方法 §4](https://arxiv.org/html/2310.17218v3#S4)；[代码](https://github.com/RikoLi/PCL-CLIP)

教师对照应至少覆盖原生冻结 CLIP 与一种 ReID 适配后的 CLIP。若采用文本语义监督，再增加 CLIP-ReID 文本原型分支。每个教师先单独评估检索和困难样本，再比较学生获得的增益。

### ALADIN：属性与局部蒸馏的直接先例

论文让 MLLM 产生上衣、下装、鞋、携带物和配饰描述，以冻结 CLIP 提供监督；学生全局特征还生成场景相关 soft prompts。损失包含全局余弦对齐、属性对比和局部区域对齐，逐步启用，推理只保留学生。[方法 §3、设置 §4.1](https://arxiv.org/html/2603.21482v2)

本次读取的摘要页和正文未提供官方实现入口。复现时需补清文本 token 到图像 patch 的热图计算、跨维度投影以及属性可靠性权重；CLIP 双编码器的跨模态热图需要明确构造。其属性生成、局部蒸馏和学生独立推理均应列入已有方法。

### P05：异构学生与 CLIP 文本特征对齐

可读的原始索引摘要描述了：用学生侧 adapter 和离线 PCA 匹配维度，再用 KL 约束学生图像与 ID 文本特征的相似度分布，并可结合关系蒸馏。[原投稿 PDF](https://openreview.net/pdf/569f81221770a0f7112be0d03151f4c650bdae9d.pdf)

全文和论坛当前触发 OpenReview 访问验证；本条按投稿方法线索收录，未将其标为 ICLR 正式录用。后续复现前回查[论坛](https://openreview.net/forum?id=CXS3cIb5Dc)及完整实验。

## 支撑方法与相邻任务

| 编号／论文 | 年份／场所 | 方法与可迁移内容 |
| --- | --- | --- |
| P10 [Relational Knowledge Distillation](https://openaccess.thecvf.com/content_CVPR_2019/html/Park_Relational_Knowledge_Distillation_CVPR_2019_paper.html) | CVPR 2019 | 距离与角度关系蒸馏；师生维度可以不同，适合检索嵌入空间 |
| P11 [TinyCLIP: CLIP Distillation via Affinity Mimicking and Weight Inheritance](https://arxiv.org/abs/2309.12314) | ICCV 2023 | 跨模态 affinity mimicking、权重继承及渐进压缩；异构 Mamba 优先借鉴相似度分布目标，权重继承需检查结构对应 |
| P12 [Learning Transferable Visual Models From Natural Language Supervision](https://arxiv.org/abs/2103.00020) | ICML 2021；CLIP | 图文双编码器与对比学习；通用语义预训练来源 |
| P13 [Sigmoid Loss for Language Image Pre-Training](https://openaccess.thecvf.com/content/ICCV2023/html/Zhai_Sigmoid_Loss_for_Language_Image_Pre-Training_ICCV_2023_paper.html) | ICCV 2023；SigLIP | 对图文匹配逐对使用 sigmoid loss，减少对全局 softmax 归一化的依赖；其小 batch 结论对应图文预训练阶段 |
| P14 [SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features](https://arxiv.org/abs/2502.14786) | 2025-02 技术报告 | 图文学习结合 captioning、自蒸馏、masked prediction 和数据筛选；多尺度及保留宽高比变体值得测试局部特征 |
| P15 [Vision Mamba: Efficient Visual Representation Learning with Bidirectional State Space Model](https://arxiv.org/abs/2401.09417) | ICML 2024；Vim | 双向 Mamba 处理图像 token 序列；纯视觉学生的基本构件 |
| P16 [VMamba: Visual State Space Model](https://arxiv.org/abs/2401.10166) | NeurIPS 2024 | SS2D 四方向扫描及分层骨干；适合另一类学生结构，需观察下采样后的局部细节 |
| P17 [Mamba: Linear-Time Sequence Modeling with Selective State Spaces](https://arxiv.org/abs/2312.00752) | 2023 首稿／2024 修订 | 输入相关选择性状态空间和硬件感知扫描；理解计算机制与实现依赖 |
| P18 [MambaOut: Do We Really Need Mamba for Vision?](https://openaccess.thecvf.com/content/CVPR2025/html/Yu_MambaOut_Do_We_Really_Need_Mamba_for_Vision_CVPR_2025_paper.html) | CVPR 2025 | 去除 SSM 的 gated CNN 对照；提示在给定任务和序列长度下实测 SSM 的收益 |
| P19 [MambaPro: Multi-Modal Object Re-Identification with Mamba Aggregation and Synergistic Prompt](https://arxiv.org/abs/2412.10707) | AAAI 2025 | CLIP adapter、协同残差提示、Mamba 模态聚合；包含多模态行人／车辆任务，与单 RGB 学生设定分开比较 |
| P20 [A scalable and semantic pipeline for efficient video indexing and person retrieval](https://link.springer.com/article/10.1007/s11042-026-21882-7) | Multimedia Tools and Applications，2026-09 | 在人像图文混合数据上微调 SigLIP2-SO400M，评估 RSTPReid；可借鉴人像语义适配，文本搜人的成绩单独解读 |
| P21 [Mamba-R: Vision Mamba ALSO Needs Registers](https://arxiv.org/abs/2405.14858) | CVPR 2025 | 均匀插入并复用 register tokens，缓解背景高范数 token；ReIDMamba 的直接骨干来源 |
| P22 [Person Re-ID in 2025: Supervised, Self-Supervised, and Language-Aligned—What Works?](https://arxiv.org/html/2601.20598v1) | 2026-01 arXiv 预印本 | 比较 11 个模型、9 个数据集，包含 SigLIP2 与跨域评测；支持设置域内／跨域教师对照，结果需结合其评测代码复核 |
| P23 [From Poses to Identity: Training-Free Person Re-Identification via Feature Centralization](https://openaccess.thecvf.com/content/CVPR2025/html/Yuan_From_Poses_to_Identity_Training-Free_Person_Re-Identification_via_Feature_Centralization_CVPR_2025_paper.html) | CVPR 2025；Pose2ID | 生成同身份不同姿态图像并聚合特征，结合无标签互近邻特征聚合；强参考成绩含额外生成与测试时特征处理 |

P09 的相似度矩阵蒸馏与 P10 的距离／角度蒸馏提供了成熟起点。它们也说明，训练 ID 分类器之外，还可以迁移样本间的结构。P11 的图文 affinity 蒸馏适合在保留文本分支的实验中进一步测试。

## CLIP、SigLIP 和学生结构怎么选

| 决策 | 首轮建议 | 依据与改判条件 |
| --- | --- | --- |
| 教师家族 | CLIP ViT-B/16 起步；SigLIP 和 SigLIP 2 分别命名、单独对照 | CLIP-ReID、PCL-CLIP 的 ReID 适配路径已有实现；SigLIP 系列按实际检查点的身份检索及蒸馏收益判断 |
| 教师状态 | 比较原生冻结与经过 ReID 适配后冻结 | 通用语义和目标域身份判别各有用途；若适配伤害跨域表现，保留原生教师作为独立条件 |
| 学生 | 优先 Mamba-R 系 strong baseline；再选择性比较 Vim／VMamba | 可复用 ReIDMamba 的初始化与训练设置；固定容量与预训练来源后观察结构差异 |
| 蒸馏目标 | 先全局特征与关系，再局部／文本语义 | 基础对照易定位收益；局部监督依赖坐标、可见性及教师区域质量 |
| 研究目标 | 同时记录检索质量和实际推理成本 | 单图序列较短，SSM 的渐近复杂度收益需要结合 kernel、分辨率与 batch 实测 |

SigLIP 的 sigmoid 预训练损失、SigLIP 2 的 dense features、具体教师在 ReID 中的表现是不同的实验变量。固定教师后，学生所需显存主要由学生反向传播、教师前向和监督张量决定。SigLIP 2 的原生宽高比变体可以作为后续长宽比实验；首轮用明确检查点及其规定的预处理，记录是否进行了位置编码插值或分辨率适配。

## 首轮可实现的蒸馏基线

以下是本项目的实验建议，组合与公式未经过本项目验证。其组成项已有 P06、P09、P10、P11 等先例，作为建立对照和诊断的方法。

### 固定师生，分开检验监督信号

教师完成适配后冻结参数并固定评估行为。学生使用预训练视觉 Mamba、BNNeck、ID 分类损失与 batch-hard triplet，训练／测试 ID 按标准划分。设学生原始特征为 $h_i$，训练用投影头为 $p$，教师特征为 $f_T(x_i)$：

$$
z_i^S=\operatorname{normalize}(p(h_i)),\qquad
z_i^T=\operatorname{normalize}(f_T(x_i)).
$$

全局对齐用余弦损失建立最小对照：

$$
L_{\mathrm{feat}}=\frac{1}{B}\sum_i(1-(z_i^S)^\top z_i^T).
$$

关系蒸馏可以直接在师生各自归一化的原始嵌入中计算，无须同维投影。令 $u_i^S=\operatorname{normalize}(h_i)$、$u_i^T=z_i^T$，对 $j\ne i$ 定义：

$$
q_{ij}^{a}=\frac{\exp((u_i^{a})^\top u_j^{a}/\tau)}
{\sum_{k\ne i}\exp((u_i^{a})^\top u_k^{a}/\tau)},\qquad a\in\{T,S\},
$$

$$
L_{\mathrm{rel}}=\frac{\tau^2}{B}\sum_i\operatorname{KL}(q_i^T\Vert q_i^S).
$$

排除对角自相似项，教师侧停止梯度。先固定一个温度；其绝对值结合相似度分布选择。比较单独特征、单独关系和两者联合：

$$
L=L_{\mathrm{ID}}+L_{\mathrm{triplet}}+
\lambda_f L_{\mathrm{feat}}+\lambda_r L_{\mathrm{rel}}.
$$

投影头先作为训练辅助，检索使用固定的学生嵌入；如果选择投影后的嵌入推理，所有对应条件一致使用，并计入维度和计算开销。ID 分类器蒸馏可加入后续对照，测试仍按未见 ID 的嵌入检索进行。

### 局部语义的增量实验

基础关系蒸馏稳定后，再用少量空间区域建立局部对照。先测试规则水平区域；出现明显错位时，再评估人体解析、部位提示或文本引导区域。师生需要共享裁剪和翻转的几何映射；可见区域质量、区域维度投影和缓存版本都要明确。

带 MLLM 属性的版本另外统计生成成本、属性噪声、教师前向与存储。可先用训练集的一小部分检查区域质量，确定收益后再考虑全量生成。

## 视觉蒸馏候选与 CLIP／SigLIP→Mamba 的选择（2026-11-09）

汤少坤进一步询问视觉领域有哪些蒸馏方式，以及 CLIP／SigLIP 指导 Mamba 的可选方法。以下是 Jarvis 基于原论文的调研与建议；候选方法在本项目的收益待实验检验。当前实验及实际采用的损失以[项目页](/semantic/entities/projects/person-reid.md)为准。

### 按传递的知识选择

经典方法按输出、表示及其关系理解，对比、掩码、局部和图文目标可以组合。2026年11月10日进一步核读后，将通用方法地图和直接CLIP→Mamba论文整理到[独立文献报告](/semantic/concepts/computer-vision/knowledge-distillation.md)。报告新增核对VideoMamba、DM-CLIP、ViT-Linearizer和Tiny-vGamba；本页保留当前学生的适配条件与项目候选，不重复维护通用分类表。

当前全局特征、batch相似度关系及二者组合已有实验。后续具体选择仍可沿以下线索检验：少量中间层按相对深度配对；[PDRD](https://www.sciencedirect.com/science/article/abs/pii/S0031320324002061)的相似度差值与PCL-CLIP的身份原型；规则水平区域或部位特征；固定身份文本原型。归一化特征MSE等于两倍余弦距离，比较时注意损失尺度。局部监督需共享几何映射，对比目标需识别同身份多图。以上属于本项目候选，研究定位继续沿[报告的阅读建议](/semantic/concepts/computer-vision/knowledge-distillation.md#当前路线怎样组织下一步阅读)接续。

训练 ID 与测试 ID 不重合，输出蒸馏可作为训练期辅助监督，最终仍评测未见身份的嵌入检索。原生 CLIP／SigLIP 先要有相应 ID 头或共同的文本／视觉原型，才能提供对应的 ID 软目标；分类器蒸馏还需固定分类分支、身份顺序及 BNNeck。当前官方教师导出仅保存视觉编码器，新增 logit 蒸馏需从原生 checkpoint 恢复所选分类分支。PDRD 本轮按出版方摘要纳入；其完整实现细节留待复现前核读。

### CLIP 与 SigLIP 的共用方法和文本条件

特征、关系、排序、局部、对比、掩码蒸馏均可分别用于两类教师；使用何种蒸馏损失由传递的知识决定。[SigLIP 原论文](https://arxiv.org/abs/2303.15343) 的 sigmoid 是图文预训练目标。若迁移其原始图文逐对预测，可用 sigmoid 软目标与 BCE，并记录 logit scale／bias；若迁移归一化图像表示或样本关系，余弦、MSE 或 KL 仍是独立可比较的选择。

完整 CLIP-ReID 学到的训练 ID 文本原型可作为现成的语义锚点。学生经训练用投影后，与同一组原型计算相似度，学习教师给出的分布。该方案使用固定的身份向量，不需要为每张图片额外生成自然语言描述；这些学习到的 ID 向量与可解释衣着属性分别命名。

使用文本时，CLIP-ReID 应选择与文本空间对应的投影后视觉分支；拼接后的 1280 维检索表示需要另外定义跨模态映射。SigLIP 同样要使用其视觉—文本共同空间。仅做视觉 ReID 微调可能改变图文对应，使用原文本编码器前先检查微调后图文匹配。CLIP／SigLIP 各自的文本空间分别建立目标，多教师实验可融合关系分布；不同模型的特征向量需经明确对齐后再融合。

属性／部位监督可以从固定属性词表和水平区域开始，再检查是否值得引入 MLLM 标注或人体解析。原生 CLIP 双编码器的图像—文本相似度可以用于构造区域监督；属性到 patch 的软掩码需要明确生成方法。ALADIN 所述 token-to-patch 映射的实现仍需独立核清。

### 专门面向异构 Mamba 的三篇工作

| 工作与核读版本 | 已有方法／实验范围 | 对本项目的判断 |
| --- | --- | --- |
| [CAB](https://arxiv.org/html/2510.19266v4)，2026-09 v4，预印本；[官方代码](https://github.com/wph6/CAB)含 vision_CAB | 训练期 MLP 把学生 B、C 投影到教师 K、Q 空间，配合跨层映射；视觉实验使用 DeiT→Vim，重点是有限标注 ImageNet | 与当前 Transformer→Mamba 设定贴近。先核对双向支路、patch 坐标、register 排除及快速扫描路径如何暴露 B/C；作者从随机初始化训练学生，我们使用预训练 Mamba，初始化与对齐时长需单独对照 |
| [TransMamba](https://arxiv.org/html/2502.15130v2)，2025-10 v2，预印本 | 选择性参数继承、不同深度处理、自适应多方向特征蒸馏；包含视觉及多模态任务 | 可借鉴方向对齐和层权重。完整参数继承会改变当前学生初始化与部分结构，应单列实验条件 |
| [MLDR-KD](https://arxiv.org/html/2502.06189v1)，2025-02 预印本 | 在 logit 和多层输出中解耦类别／样本关系并动态融合；CIFAR-100 和 Tiny-ImageNet，包含 ViT／Swin→ViM-T | 可作为异构关系蒸馏对照。涉及训练类别关系，迁移到 ReID 后仍需检验未见 ID 的检索收益 |

三篇工作已在各自任务上报告结果；CLIP／SigLIP→当前 Mamba-Reg 的 ReID 收益由本项目另行验证。CAB v4 还报告全数据 ImageNet 下持续整程对齐可能过约束，早停对齐更合适；若选该路线，应比较前期对齐与全程对齐。

### 当前学生的对齐位置和单卡成本

当前 Mamba 有 128 个图像 patch 与 12 个 register；register 用于汇总信息，未预设身体部位。局部监督先移除寄存 token、还原 16×8 图像网格；反向支路先恢复原空间顺序。官方 CLIP-ReID 同为 16×8 patch，便于在共享裁剪／翻转下建立区域对应；其他教师分辨率需明确网格重采样和坐标关系。

按监督张量与需要保留的激活判断，logit、全局特征、batch 关系及身份原型是单卡 3090 上较容易增加的对照。少量局部池化随后加入；多层 dense 特征、掩码生成与状态投影桥需要更多激活和模型改动，实际峰值显存与吞吐在短训中测量。固定文本原型可以缓存。逐图片缓存视觉教师特征时，缓存对应的裁剪和增强决定监督目标，需与在线教师条件分别记录。

训练组织还可选择冻结离线教师、EMA 自蒸馏、在线互学、多教师与分阶段训练。[Mean Teacher](https://arxiv.org/abs/1703.01780) 使用权重 EMA 产生一致性目标；[Deep Mutual Learning](https://arxiv.org/abs/1706.00384) 用网络间互教，并报告 Market-1501 实验；P09 则已有多教师 ReID 蒸馏。这些属于教师更新／协作方式，可与表中监督目标组合。CLIP 与 SigLIP 的双教师可先顺序前向、融合共同关系分布，再评估联合保留两教师的成本。

### 建议的后续优先级

以下为 Jarvis 的候选建议，用户尚未确认追加执行：

1. 在当前教师与学生对照上补 KD／DKD，作为低改动的输出监督参照；保留特征、关系、组合三组现有基线。
2. 研究候选优先做排序间隔／身份原型蒸馏：强调跨相机正样本和难负样本，利用训练 ID 标签筛查教师错排或给出可靠性权重。这直接对应 ReID 检索目标，且无需增加学生推理分支。
3. 根据遮挡与错位样本的诊断，选择局部特征／显著图蒸馏；先试少量水平区域，再引入属性、可见性或掩码恢复。
4. 完整 CLIP-ReID 文本原型用于语义分布蒸馏，再在相同监督定义下比较适配 SigLIP。语义收益与教师视觉强弱分别记录。
5. 若主问题收敛为 Transformer 与 Mamba 的结构差异，再以 CAB 为专门机制对照，并加入 TransMamba 的方向对齐参考。

每次只增加一种知识目标或一种教师组织方式，固定学生初始化、训练数据、预算与推理表示。新增目标各自相对无蒸馏基线、全局特征与当前关系基线比较，再测试组合与多种子；候选筛选沿既定评测协议，测试 query/gallery 不参与损失、原型构建和教师权重学习。

## 值得验证的三个研究问题

以下均是 **Jarvis 提出的候选假设**。机制具有前述论文先例，当前尚未形成经过充分检索和实验确认的独立创新结论。

| 候选问题 | 观察对象与可能机制 | 最小实验及继续条件 |
| --- | --- | --- |
| 1. 教师语义相似性何时干扰身份区分？ | 相似衣着的不同 ID、同 ID 跨摄像头、遮挡／低清样本；教师可能偏重共同属性 | 比较原生／适配教师的正负对排序；做均匀关系蒸馏、按训练标签与教师间隔筛选的关系蒸馏。若错误减少且学生增益稳定，再研究权重机制 |
| 2. 教师局部关系能否改善 Mamba 的扫描敏感性？ | 相同人物在正向／反向、不同扫描路径下，部位对应和检索是否波动 | 在固定学生容量下比较普通扫描、已有重排及训练期局部关系约束。将 CLIMB 的重排列为已有对照；新增模块若用于推理，计入成本 |
| 3. 高分教师是否也最适合教学？ | 教师域内 mAP、跨域 mAP 与学生增益之间的关系 | 对固定学生比较 CLIP 原生、CLIP 适配、SigLIP／SigLIP 2 教师，固定监督形式。若反复出现教师排序与学生收益排序不同，再分析困难样本和知识类型 |

建议先做问题 1 的诊断，它直接决定要保留或抑制哪些教师关系。问题 2 需要额外证明 Mamba 扫描机制的影响。问题 3 可随教师消融积累，但换教师本身先作为对照变量。

## 3090 上的训练可行性

设备记录为 R740 上 **2×RTX 3090、每张 24GB**，当前卡占用和可用时段需运行实验时查询，硬件入口见[设备页](/semantic/entities/infrastructure/devices-and-access.md)。本页按单张 24GB 制定首轮建议。

| 论文证据 | 作者运行条件 | 对本项目的意义 |
| --- | --- | --- |
| [ReIDMamba §IV-A](https://arxiv.org/html/2511.07948v1#S4.SS1) | 单张 RTX 4090，FP16；默认 256×128、P=16、K=4、batch=64；Market 训练约 2.67 小时 | 24GB 消费卡训练学生已有先例；3090 的实际时间和峰值显存待测 |
| [CLIMB 作者论文 Experiment Settings](https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf) | 单张 A100 80GB；单图 batch=128，256×128 | 复现时需调整 batch 和训练条件，并记录差异 |
| [ALADIN §4.1](https://arxiv.org/html/2603.21482v2#S4.SS1) | 冻结 CLIP ViT-B/16、224×224、batch=64，多级蒸馏 | 教师＋学生＋属性监督的完整显存需另测 |

建议从 256×128 学生、P=8／K=4 的 batch=32 开始做短运行，再按峰值显存试 batch=64；这是启动配置建议。教师独立遵循自己的图像归一化与尺寸配置。先检查前向、反向、损失有限值、单轮评测，再开展完整训练。

首轮实测 batch=64 的在线全局监督能够运行，当前采用师生共享几何增强的在线教师，配置与显存证据见项目页。固定视图的离线全局特征仍可作为后续提速对照；局部 patch／属性监督留待全局对照形成结果后推进。若学生采用随机裁剪或擦除而缓存仍对应原图，要把这种设置明确作为跨视图蒸馏，并与相同视图对照。局部缓存需要同步几何变换，整图热图不能直接对应任意裁剪。

存储规模可先按张量计算估算：假设 **10 万张训练图、FP16、512 维**，单视图全局特征约 $10^5\times512\times2$ 字节，即 **102.4 MB**；若每图缓存 **128 个 768 维 patch tokens**，约 **19.7 GB**。以上为指定张量的十进制容量估算，实际随样本数、视图数、维度与文件格式变化。关系矩阵按采样 batch 构造，避免缓存全训练集的平方规模矩阵。

梯度累积可以扩大优化器更新所覆盖的样本量；batch-hard triplet 和 batch 内关系蒸馏所见的关系仍由各 microbatch 决定。需要更多跨样本关系时，显式比较真实 batch、队列或原型方案。

Mamba 的 `selective_scan`、`causal-conv1d` 等扩展已在项目锁定的 PyTorch／CUDA 组合下完成编译与 GPU 训练验证，继续沿用项目 **uv** 环境；具体版本、依赖、权重和训练产物入口见项目页。

## 建议的首轮实验顺序

先在 Market-1501 建立链路，再用 MSMT17 检查更复杂场景；当前工程保存的是 MSMT17 V1，比较论文结果前核对其版本和清单。超参数选择在训练集划分的验证数据上完成，最终测试集用于固定配置评测。

| 阶段 | 对照 | 要回答的问题 |
| --- | --- | --- |
| A. 学生基线 | Mamba strong baseline，无蒸馏 | 学生训练及检索链路是否可靠，质量和成本基准是什么 |
| B. 教师诊断 | 冻结原生 CLIP；ReID 适配 CLIP | 适配怎样改变身份正负关系、域内和跨域检索 |
| C. 蒸馏目标 | A；A＋特征；A＋关系；A＋二者 | 增益来自哪类监督，是否有明显冲突 |
| D. 教师选择 | 固定 C 的配置，替换 SigLIP／SigLIP 2；原生与适配分组 | 哪个具体检查点更适合指导同一学生 |
| E. 机制消融 | 仅对已观察到的失败现象加入筛选或局部约束 | 新机制能否改善对应错误，收益是否值得成本 |

有稳定信号的配置再跑至少 3 个随机种子，并扩展数据集。报告 mAP、Rank-1、均值及波动；性能指标增加参数量、输出维度、训练峰值显存、教师／学生各自耗时、离线生成耗时，以及 3090 上 batch=1 延迟和固定 batch 吞吐。

比较时统一 query／gallery 清单、同 ID 同摄像头过滤、测试翻转、重排序、分辨率与预训练来源。图文语义预训练本身也作为实验条件记录。效率测试固定精度和计时范围，GPU 计时做预热与同步；区分特征提取与完整图库排序耗时。

### 更强 CLIP 教师候选（2026-11-10）

当前教师底座为 OpenAI CLIP ViT-B/16。更强底座的公开候选包括下表；通用 ImageNet 零样本分类成绩用于核对预训练能力，ReID 精度在身份适配后另行评测。

| 底座候选 | 已核对的公开证据 | 本项目中的用途 |
| --- | --- | --- |
| OpenAI CLIP ViT-L/14、ViT-L/14@336px | [官方代码](https://github.com/openai/CLIP/blob/main/clip/clip.py)提供权重；OpenCLIP 汇总中原版 L/14 的 ImageNet 零样本准确率为 75.5% | 比较同一 CLIP 系列中增大骨干的效果 |
| DFN2B-CLIP ViT-L/14-39B | [Apple 官方权重](https://huggingface.co/apple/DFN2B-CLIP-ViT-L-14-39B)报告 ImageNet 零样本准确率 82.19%；OpenCLIP 加载项为 `ViT-L-14`／`dfn2b_s39b` | Jarvis 优先建议的 L 级更强预训练教师候选 |
| EVA02-CLIP-L/14 | [作者公开代码与权重](https://github.com/baaivision/EVA/blob/master/EVA-CLIP/README.md)报告 224／336 输入下 ImageNet 零样本准确率为 79.8%／80.4% | 比较另一种视觉预训练配方 |
| DFN5B-CLIP ViT-H/14 | [OpenCLIP 汇总](https://github.com/mlfoundations/open_clip)报告 224／378 输入下 ImageNet 零样本准确率为 83.4%／84.4%，并提供加载入口 | 更大教师候选，先实测显存与耗时 |

当前 3090 24GB 条件下，Jarvis 建议优先检查 L/14 级教师的 ReID 适配与蒸馏短训成本；DFN L/14 是候选首选，实际 mAP 与收益由受控实验确定。已有高分 ReID 方法方面，CLIMB-ReID 作者仓库列出 Market-1501／MSMT17 模型下载入口，适合作为复用候选；其 CLIP＋Mamba 混合结构按完整模型记账。下表新增的 CLIP-SCGI 在训练时用 LLaVA 合成描述，论文报告高分，本轮未确认可直接复用的作者代码与权重。以上为候选建议，尚未追加模型或训练。

### 论文成绩的参考尺度

以下均为作者报告的 mAP／Rank-1，无 re-ranking；结构、训练数据和测试处理各按来源标注。2026-11-09 核对原文，11 月 10 日补查 CLIMB-ReID 并新增 CLIP-SCGI，采用以下参照比较当前 Market-1501 结果。

| 方法及论文位置 | Market-1501 mAP／Rank-1 | MSMT17 mAP／Rank-1 | 关键条件 |
| --- | --- | --- | --- |
| CLIP 视觉微调 baseline，CLIP-ReID Table 2 | 86.4／93.3 | 66.1／84.4 | ViT-B/16；仅视觉适配；最接近当前教师的方法类型 |
| CLIP-ReID，Table 2 | 89.6／95.5 | 73.4／88.7 | ViT-B/16；两阶段身份提示适配 |
| CLIP-ReID＋SIE＋OLP，Table 2 | 90.5／95.4 | 75.8／89.7 | 相机侧信息及重叠 patch；原论文增强设置 |
| CLIMB-ReID，Table 2 | 92.6／96.8 | 77.8／90.5 | CLIP ViT-B/16＋IRM；256×128；混合模型 |
| ReIDMamba，Table I 默认项 | 89.1／95.3 | 66.4／83.9 | Mamba-R 系；256×128；测试翻转；160 轮；MGFE＋RATR |
| CLIP-ReID＋Pose2ID，Table 1 | 94.9／97.3 | — | CNN CLIP-ReID；姿态生成与邻居特征聚合；ViT 对应项为 94.0／96.4 |
| CLIP-SCGI，Table I／III | 96.0／97.6 | 88.2／92.9 | ViT-B/16；LLaVA 合成训练描述＋caption-guided inversion＋跨模态融合；本轮未确认作者代码／权重 |

CLIP-ReID 来自[原论文 Table 2、Table 11](https://arxiv.org/pdf/2211.13977)，CLIMB 来自[作者论文 Table 2](https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf)，ReIDMamba 来自[Table I 与 §IV-A](https://arxiv.org/html/2511.07948v1)，Pose2ID 来自[论文 Table 1 与 §3–4](https://arxiv.org/html/2503.00938v1)，CLIP-SCGI 来自[Table I／III 及 §III–IV](https://arxiv.org/html/2410.09382v1)。Pose2ID 的成绩包含额外生成模型和测试时邻居处理；CLIP-SCGI 使用合成训练描述，比较编码器质量与推理成本时分别记录这些资源。

### 基线差距审查（2026-11-09）

本次针对汤少坤提出的“CLIP-ReID 的 SOTA、当前差距及扫描顺序”核对论文、官方配置、实际训练配置和模型实例。**当前优先补齐官方教师和学生基线对照，再继续选择教师或增加扫描机制。** 首轮采用简化配置筛选蒸馏目标；论文对齐还需要补齐。完整当前成绩保存在[项目页](/semantic/entities/projects/person-reid.md#首轮完整结果2026-11-09-核对)，此处记录差距判断。

教师方面，当前结果与论文纯视觉基线相差 1.50 个百分点 mAP，与完整 CLIP-ReID 相差 4.70 个百分点，与增强项相差 5.60 个百分点。已确认的差异如下：

- 方法：当前监督为 ID CE＋triplet；CLIP-ReID 先学习身份文本提示，再用冻结文本特征约束视觉适配。
- 图像与特征：当前 CLIP 输入 224×224，只用投影后 512 维；官方采用 256×128，并拼接投影前 768 维与投影后 512 维。原论文 Table 11 中，完整方法的 512 维与 1280 维在 Market 的 mAP 分别为 89.0 与 89.6，提供了该方法下特征选择的对照。
- 训练：当前教师 30 轮、AdamW、backbone LR=1e-5、5 轮 warmup＋cosine；官方视觉训练为 60 轮、Adam、LR=5e-6、10 轮 warmup，30／50 轮衰减。两阶段完整方法还包含提示学习阶段。
- 数据与增强：当前保留 676 个身份、11582 张训练图像供优化，75 个身份作验证；官方使用完整训练身份。当前增强未包含官方的随机擦除。正式比较应在固定方法后用完整训练集重训。

官方训练依据：[纯视觉基线配置](https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_base.yml)、[两阶段配置](https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_clipreid.yml)、[多层特征与拼接实现](https://github.com/Syliz517/CLIP-ReID/blob/master/model/make_model_clipreid.py)。这些是已确认的配置差异；对当前模型的影响大小由逐项对照测量。

学生方面，当前使用 Mamba-Reg 全局输出和通用 BNNeck，骨干为 12 registers、每个降维倍数 2；完整 ReIDMamba 采用不同的 ReID 特征头、MGFE 多分支与 RATR。其训练为 **SGD、LR=0.008、160 轮、随机擦除、测试翻转**，当前为 **AdamW、backbone LR=1e-4、60 轮、无随机擦除、无测试翻转**。因此优先补一个按官方配置训练的全局 strong baseline，再按资源预算比较完整模型。各差异的独立贡献仍需实验测量。

实际扫描已通过 CPU 构造与官方源码复核，详见[项目页的 Mamba 扫描顺序](/semantic/entities/projects/person-reid.md#mamba-实际扫描顺序2026-11-09-核对)。当前采用按行序列的正反双向扫描。忽略 register 时，纵向相邻 patch 在序列中相差 8 个位置；这个路径距离可作为后续扫描消融的机制依据。基线对齐后，在相同预算下比较横向双向、纵向双向及四方向，并记录精度、吞吐和延迟。扫描路径对当前差距的贡献作为待测假设保留。

建议实施顺序：先用官方 CLIP-ReID 已发布的 Market 权重复核本地评测链路，再补同协议教师适配；学生先对齐官方全局 strong baseline 的配置；固定强基线后重跑特征／关系／组合蒸馏。后续将多种子验证、全训练集报告和 MSMT17 V1 扩展接在这组对照之后。

## 阅读与后续更新入口

建议阅读顺序：**P03 CLIMB-ReID → P04 ReIDMamba → P01／P02 教师适配 → P09／P10 关系蒸馏 → P06 ALADIN → P07／P08 局部语义**。选 SigLIP 教师时补读 P13／P14／P22；选骨干时补读 P15／P16／P21，并用 P18 检查效率主张。

已选资源、环境、算子验证及固定评测配置见项目页。2026-11-09 核验时，首轮 7 个条件全部完成，数值、协议和成本统一从[完整结果](/semantic/entities/projects/person-reid.md#首轮完整结果2026-11-09-核对)读取。当前单种子下，特征蒸馏和组合均改善学生检索，关系蒸馏单独使用的增益较小；CLIP 组合与 SigLIP 组合结果接近。Mamba 当前实现的单图推理耗时较高，后续需分析实际算子与执行方式。

下一次更新补入本轮两类官方教师及其 Mamba 蒸馏结果，再补多种子稳定性、首批错误样本和效率分析，据此收敛研究问题并扩展到 MSMT17 V1。本页保留为研究 ideas 草稿。
