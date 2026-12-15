---
type: ResearchReport
title: 蓝藻分类的专家路由、数据增强与架构论文调研
description: 按完整模型选择、专家互补、水面RGB与显微蓝藻分类筛选论文；优先阅读MDCS、RIDE、Expert Gate及形态判别和风格增强方法
status: draft
tags: [cyanobacteria, classification, literature, expert-routing, augmentation, long-tail, fine-grained]
generated:
  by: agent:jarvis
  at: '2026-11-12T11:37:14+08:00'
sources:
  - resource: conversation://lifekernel/2026-11-12-cyanobacteria-classification-literature
    title: 汤少坤要求寻找分类MAE类比论文、蓝藻分类、增强与架构改进论文
    author: human:tang-shaokun
  - resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
    title: 当前专家共同误判、堆积类覆盖与路由损失的实测诊断
  - resource: /episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md
    title: 上次裂缝分割性能监督路由的原文核查
  - resource: /semantic/concepts/computer-vision/bloom-vision-literature.md
    title: 既有蓝藻论文库、合成数据及专家文献
  - resource: https://dy8q0bnq8y.feishu.cn/wiki/Co5awLsRiiuYAlkqHhCcwGBanub
    title: Research Starter Kit 如何找论文
  - resource: https://dy8q0bnq8y.feishu.cn/wiki/Ow8fw2HtEiixDgkWlkbckdvHnef
    title: Research Starter Kit 如何读论文
  - resource: https://openaccess.thecvf.com/content_cvpr_2017/html/Aljundi_Expert_Gate_Lifelong_CVPR_2017_paper.html
    title: Expert Gate，CVPR 2017
  - resource: https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/
    title: RIDE，ICLR 2021，作者论文与代码入口
  - resource: https://openaccess.thecvf.com/content/ICCV2023/html/Zhao_MDCS_More_Diverse_Experts_with_Consistency_Self-distillation_for_Long-tailed_Recognition_ICCV_2023_paper.html
    title: MDCS，ICCV 2023
  - resource: https://link.springer.com/article/10.1007/s10452-025-10227-5
    title: 显微蓝藻图像与文字融合分类，Aquatic Ecology 2025
---

# 蓝藻分类的专家路由、数据增强与架构论文调研

截至 2026-11-12，分类任务中已有与项目 MAE 相近的完整专家选择方法，也有专门训练互补分类专家的成熟路线。**Expert Gate 最接近“输入图像后选择一个完整分类专家”；MDCS、RIDE 更贴近当前专家共同误判和少数类覆盖不足的问题。** 蓝藻领域另有水面 RGB 识别、生成式增强、显微属种分类等论文，需按输入和标签分别使用。

本文的 MAE 沿用项目名称 **Model Adaptive Engine**。当前约束为：RGB 输入，先路由，再执行暗光、弱对比、反光三个完整专家中的一个；五类标签为颗粒状、带状、片状、片状堆积、无蓝藻水华。Masked Autoencoder 出现在部分骨干论文中，指自监督预训练方法。

## 1. 先读哪些论文

| 阅读顺序 | 论文 | 要带着什么问题读 |
| --- | --- | --- |
| 1 | **MDCS，ICCV 2023** | 如何通过不同类别分布目标让专家分工；怎样用弱／强增强一致性而保留专家差异 |
| 2 | **RIDE，ICLR 2021** | 怎样同时照顾少数类和专家多样性；它的动态多专家推理增加了哪些计算 |
| 3 | **Expert Gate，CVPR 2017** | 完整模型级选择怎么做；任务／域识别与逐图“谁能答对”之间有哪些差别 |
| 4 | **Learning to Defer to Multiple Experts，AISTATS 2023** | 怎样估计各专家答对概率；OvA 与归一化竞争的校准差异 |
| 5 | **TransFG，AAAI 2022** | 判别区域选择与对比损失能否帮助片状／堆积混淆；局部选择是否丢失全局形态 |
| 6 | **AugMix，ICLR 2020；MixStyle，ICLR 2021** | 怎样增加外观多样性，同时保留形态和有效颜色信息 |
| 7 | **Tan 等水面 RGB 三阶段识别，2023** | 真实水面光照、岸线和水草干扰如何影响识别；领域基线怎样组织 |

这些是阅读优先级和待验证的迁移判断，尚未采用新训练配方。随后完成的方法、消融与作者代码深读见[可用方法与实验顺序](/semantic/concepts/computer-vision/bloom-classification-methods.md)，包含分类头重训、先验校正、弱强增强和筛选蒸馏的具体适配。当前退步证据见[诊断报告](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)，本页不重复保存实验明细。

## 2. 分类里有没有类似上次分割 MAE 的方法

### 上次分割的准确对应

**Adaptive Expert Selection for Crack Segmentation Using a Top-K Mixture-of-Experts Framework with Out-of-Fold Supervision**，*Electronics* 2026，15(2):407。[原文／DOI](https://doi.org/10.3390/electronics15020407)。

四个异构完整专家先产生逐图 IoU，再用 OOF 性能监督 RGB gate，选择或融合专家。原文 RCFD 的 Hard Top-1 IoU 为 65.48%，Top-2 为 67.82%；其最佳配置执行两个专家并融合。与当前一次执行一个专家的预算相符的是 Top-1 对照。详细公式与资源状态继续以[上次核查](/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md)为准。

### 完整模型选择、性能监督与专家构造

| 论文与正式出处 | 已核对的机制 | 与当前项目的关系／适用边界 | 作者资源 |
| --- | --- | --- | --- |
| **Expert Gate: Lifelong Learning With a Network of Experts**，Aljundi 等，**CVPR 2017**。[会议页](https://openaccess.thecvf.com/content_cvpr_2017/html/Aljundi_Expert_Gate_Lifelong_CVPR_2017_paper.html)／[作者预印本全文](https://arxiv.org/pdf/1611.06194) | 以预训练 AlexNet 特征为输入，每个任务训练小型自编码器；比较重建误差，把样本交给对应完整专家 | **模型级 Top-1 的直接先例。** 原实验包含场景、鸟类、花卉等不同任务；我们三个专家输出相同五类，场景分布也会重叠。重建适配度需要与实际分类正确性分别检验；gate 的特征提取也有成本 | [官方 MATLAB 示例](https://github.com/rahafaljundi/Expert-Gate)；第三方 PyTorch 版不等同作者原实现 |
| **Learning to Defer to Multiple Experts: Consistent Surrogate Losses, Confidence Calibration, and Conformal Ensembles**，Verma 等，**AISTATS 2023**。[原文](https://proceedings.mlr.press/v206/verma23a.html) | 学习各专家正确概率，分析 softmax 与 one-vs-all 校准；在星系、皮肤病变等分类上实验 | **正确性监督的直接相关工作。** 原系统还可自行分类，conformal 扩展可查询多个专家。当前已经使用独立正确性 BCE；其定理适用条件要逐项核对，不能自动覆盖当前加权 BCE＋TCP | [官方代码](https://github.com/rajevv/Multi_L2D) |
| **Mastering Multiple-Expert Routing: Realizable H-Consistency and Strong Guarantees for Learning to Defer**，Mao 等，**ICML 2025**。[原文](https://proceedings.mlr.press/v267/mao25c.html) | 固定专家条件下，把路由视为有样本相关代价的学习问题，研究一致性与可实现性保证 | 支持用错选代价组织监督。移植损失时需保持原假设；该理论也不直接给当前 Macro-F1 的保证 | 会议页有公开论文；本轮未核实官方可运行训练仓库 |
| **Long-Tailed Recognition by Routing Diverse Distribution-Aware Experts（RIDE）**，Wang 等，**ICLR 2021**。[作者论文页](https://people.eecs.berkeley.edu/~xdwang/projects/RIDE/) | 共享骨干、多专家分支、分布感知多样性损失；对含糊样本追加专家并组合预测 | **优先借鉴专家训练。** 原版推理允许追加第二、第三专家；迁移到独立场景模型＋Top-1 后需要重新验证 | [官方代码](https://github.com/frank-xwang/RIDE-LongTailRecognition) |
| **MDCS: More Diverse Experts with Consistency Self-distillation for Long-tailed Recognition**，Zhao 等，**ICCV 2023**。[原文](https://openaccess.thecvf.com/content/ICCV2023/html/Zhao_MDCS_More_Diverse_Experts_with_Consistency_Self-distillation_for_Long-tailed_Recognition_ICCV_2023_paper.html)／[方法全文](https://arxiv.org/html/2308.09922v2) | 不同类别分布偏置训练多个专家；弱增强预测蒸馏给强增强，只对预测正确的样本做一致性蒸馏 | **与共同偏差、少数类覆盖最相关。** 原模型共享骨干并使用多专家组合。可研究其训练机制对独立专家池的作用；类别专长与场景专长需协调 | [官方代码](https://github.com/fistyee/MDCS) |
| **Enhancing Mixture-of-Experts Specialization via Cluster-Aware Upcycling**，Chu 等，**CVPR 2026**，作者预印本注明接收。[论文](https://arxiv.org/abs/2604.13508)／[作者项目](https://sanghyeokchu.github.io/cluster-aware-upcycling/) | 聚类中间激活，以聚类子空间初始化专家、中心初始化路由，再做专家集成自蒸馏，缓解复制初始化后的专家相似 | **共同初始化问题的机制参考。** 原方法替换 CLIP ViT 的内部 FFN，属于 token 级 MoE；完整 ConvNeXt 场景模型需要另做适配 | 作者项目公开论文与方法；本轮未验收其代码可运行性 |
| **Stochastic Multiple Choice Learning for Training Diverse Deep Ensembles（sMCL）**，Lee 等，**NeurIPS 2016**。[会议原文](https://proceedings.neurips.cc/paper_files/paper/2016/hash/20d135f0f28185b84a4cf7aa51f29500-Abstract.html) | 直接优化多个模型中最优预测的 oracle loss，在分类、分割、描述生成中形成自发专长 | 很适合理解“先构造有覆盖的专家池”。部署仍需要可用的选择机制；其最小样本损失目标与本项目精确 Macro-F1 oracle 也有区别 | 公开论文；本轮未核实作者完整训练仓库 |

### 两篇较新的分类路由候选

这两篇有独立专家和监督路由，但原文推理使用多专家聚合，阅读优先级排在上表核心方法之后。

| 论文 | 方法与适用边界 |
| --- | --- |
| **Decoupling Mixture-of-experts Routing from Gradient Noise: A Framework for Structured Specialization and Soft Generalization Toward Robust and Efficient Inference（SEAS-GMoE）**，Badjie 等，*Expert Systems with Applications*，2026，131128。[原文](https://doi.org/10.1016/j.eswa.2026.131128)／[作者代码](https://github.com/badjie90/Decoupling-Mixture-of-experts-Routing-from-Gradient-Noise) | 特征聚类与伪标签建立专家分区，再监督 managing network；GTSRB、MNIST、CIFAR-10 分类。原文 §3.3 与作者仓库说明 soft inference 聚合专家输出，需单独计量全部计算；不能按论文标题推定为完整模型 Top-1 |
| **Task-adaptive vision experts routing via competency learning guided by predictive uncertainty（TAVER）**，Han 等，*ICT Express*，12(3):701–706，2026。[原文](https://doi.org/10.1016/j.icte.2026.04.007)／[作者机构全文](https://ksp.etri.re.kr/ksp/article/file/72595.pdf) | 冻结 CLIP、DINOv2、SAM，任务文字引导特征路由，跨专家交互，以不确定性变化监督聚合。依赖专家特征和多模型融合，适合作为异构表征路线参考 |

**本轮检索尚未找到与“蓝藻水面五类形态＋三个固定场景专家＋RGB 性能监督＋仅执行一个完整模型”全部条件相同的已核实论文。** 分类领域的组成机制已有明确先例；后续论文应准确引用，并把项目贡献落实到可验证的问题和改进上。

## 3. 蓝藻和藻类分类相关论文

### 水面 RGB：与当前采集方式更接近

| 论文 | 原任务与主要方法 | 对当前项目的用途与证据范围 |
| --- | --- | --- |
| **A three-step machine learning approach for algal bloom detection using stationary RGB camera images**，Tan 等，*International Journal of Applied Earth Observation and Geoinformation*，122:103421，**2023**。[DOI](https://doi.org/10.1016/j.jag.2023.103421)／[公开全文](https://cs288.hsites.harvard.edu/sites/g/files/omnuum6166/files/cs288/files/algal_bloom_detection.pdf) | 巢湖监控 RGB：先分无藻／不确定／有藻，再提取水面，最后识别水华；比较 MobileNetV3、InceptionV3、LR-ASPP、XGB 等 | **领域阅读优先。** 有真实光照、阴影、水草、岸线与视角干扰；其三分类阶段和像素检测指标分别报告。本项目需要额外解决四种水华形态区分。已核对正文方法与结果 |
| **Customization of the text-to-image diffusion model by fine-tuning for the generation of synthetic images of cyanobacterial blooms in lentic water bodies**，Barrientos-Espillco 等，*Expert Systems with Applications*，287:128169，**2025**。[原文](https://doi.org/10.1016/j.eswa.2025.128169)／[作者介绍](https://fbarrientos.github.io/) | DreamBooth 微调 SDXL，配合 LLaMA 2 提示词生成水面水华及障碍图，供 ASV 视觉使用 | **水面生成增强的直接领域先例。** 既有原文核查记录包含下游分割验证和人工筛选／重标成本，见[增强证据](/semantic/concepts/computer-vision/bloom-vision-literature.md#扩散模型有下游证据但标签成本不同)。当前五类形态标签需重新验证；本轮重新核实出版身份与作者方法介绍 |

另外找到标签很接近的公开资料：[CN113537405A《一种采用人工智能技术的蓝藻图像分类识别工具》](https://patents.google.com/patent/CN113537405A/zh)，2021-10-22 公开，列出无蓝藻、颗粒状、片状、带状四类。它是专利公开文献，可作为形态分类应用背景和继续追溯的线索；其中缺少可供比较的模型、公开数据和严谨评测细节。本项目另有片状堆积类。

### 显微蓝藻／藻类：借鉴分类方法与增强经验

| 论文与出处 | 方法、对象 | 对当前项目的用途与限制 | 阅读范围 |
| --- | --- | --- | --- |
| **Multimodal deep learning for cyanobacteria classification: a fusion of CNN and transformer architectures**，Blanco 等，*Aquatic Ecology* 59:1319–1339，**2025**。[原文](https://doi.org/10.1007/s10452-025-10227-5) | 1,660 张显微图、9 个蓝藻属；CNN 图像特征＋双向 Transformer 文字嵌入拼接；使用 StyleGAN2-ADA 数据 | 可看形态知识与图像结合。Transformer 在这里主要编码文字；最终描述逐例人工生成并由领域专家验证，完整系统需要文字输入。正文还将随机裁剪和翻转用于 validation，复现时应另定稳定评估协议 | 已读开放正文的材料、输入、增强与方法部分 |
| **Automated identification of toxigenic cyanobacterial genera for water quality control purposes**，Kianian 等，*Journal of Environmental Management* 362:121274，**2024**。[原文](https://doi.org/10.1016/j.jenvman.2024.121274) | 10 个潜在产毒蓝藻属，比较迁移 CNN，MobileNet 特征＋FCNN；报告 weighted F1 94.91% | 可做领域传统迁移学习基线；weighted F1 与当前五类 Macro-F1 应分别表述 | 出版社摘要、亮点与方法预览；未完成全文实验协议复核 |
| **MobileYOLO-Cyano: An enhanced deep learning approach for precise classification of cyanobacterial genera in water quality monitoring**，Tao 等，*Water Research* 285:124081，**2025**。[原文](https://doi.org/10.1016/j.watres.2025.124081) | 九属检测／分类，YOLOv8＋MobileNetV4＋AdaptiveChannelHead；报告 F1 96.95%、mAP50 98.17% | 可借鉴轻量骨干和自适应通道头。原任务识别图中的属级目标，移植整图形态分类需适配输出头和训练协议 | 出版社摘要与方法预览；完整划分、消融及作者代码尚未验收 |
| **Freshwater Microscopic Algae Detection Based on Deep Neural Network with GAN-Based Augmentation for Imbalanced Algal Data**，*ACS ES&T Water* 4(3):982–990，**2024**，2023 年在线发表。[原文](https://doi.org/10.1021/acsestwater.3c00150) | StyleGAN2-ADA 生成显微藻类图，解决数据稀缺和不平衡，服务目标检测／实例分割 | **少数类合成的领域先例。** 可研究真实／合成配比，但水面堆积形态需要单独的真实性与标签验证 | 出版社摘要和出版记录；本轮未取得全文 |
| **Phytoplankton identification with prototypical networks: A few-shot learning approach**，Bueno 等，*Results in Engineering* 28:106984，**2025**。[原文](https://doi.org/10.1016/j.rineng.2025.106984) | 显微蓝藻和硅藻，深度生成增强／平衡＋Prototypical Networks，支持少样本新增属 | 可了解标注稀缺下的原型分类；当前是固定五类，少数类失误需先在固定标签协议内验证。数据声明为按请求提供 | 出版社摘要、数据声明及作者实验室题录 |
| **Convolutional neural network - Support vector machine based approach for classification of cyanobacteria and chlorophyta microalgae groups**，Sonmez 等，*Algal Research* 61:102568，**2022**。[原文](https://doi.org/10.1016/j.algal.2021.102568) | 倒置显微镜图，常规增强、七种 CNN 比较，AlexNet 特征＋SVM | 可以作为低复杂度特征／分类头基线。识别蓝藻与绿藻组，视觉层级和难度与五类水华形态有明显差异 | 出版社摘要与方法预览 |

沿多模态论文的引用链还定位到 **Microscopic image quality in few-shot GAN-generated cyanobacteria images and its impact on classification networks**，Bueno 等，SPIE 12998:1299807，**2024**，DOI [10.1117/12.3017262](https://doi.org/10.1117/12.3017262)。[作者实验室题录](https://visilab.etsii.uclm.es/?page_id=966)与 2025 论文确认了这条生成数据来源；本轮未取得原论文全文，保留为继续阅读入口，不引用其未核实的提升数字。

这些显微研究报告的高分依赖各自的输入、类别、采样及划分方式。用于当前项目时，应从方法和实验协议出发，再在日期隔离的五类形态数据上评价。

## 4. 数据增强与少数类学习：通用原始论文

| 论文与出处 | 核心做法 | 对当前问题的判断 | 作者实现 |
| --- | --- | --- | --- |
| **AugMix: A Simple Data Processing Method to Improve Robustness and Uncertainty**，Hendrycks 等，**ICLR 2020**。[论文](https://arxiv.org/abs/1912.02781) | 混合随机增强链，加原图及增强图预测之间的 JSD 一致性 | **优先候选。** 针对外观变化与鲁棒性；原方法有多视图训练成本。本项目已经五视图，比较时要计入额外前向。算子和强度需保留颗粒、边缘及堆积纹理 | [官方代码](https://github.com/google-research/augmix) |
| **Domain Generalization with MixStyle**，Zhou 等，**ICLR 2021**。[论文](https://arxiv.org/abs/2104.02008) | 在浅层混合样本特征的均值／方差，隐式生成新风格 | **优先候选。** 可检验对颜色、对比、设备风格偏移的作用；ConvNeXt 的放置位置和归一化结构需适配，藻色也可能是有效信息 | [官方代码](https://github.com/KaiyangZhou/mixstyle-release) |
| **mixup: Beyond Empirical Risk Minimization**，Zhang 等，**ICLR 2018**。[作者论文页](https://ai.meta.com/research/publications/mixup-beyond-empirical-risk-minimization/) | 图像和类别标签线性混合 | 常规正则化对照，代价较低；形态混合和真实类别比例是否匹配需抽查。实验沿用原始来源隔离 | 作者论文页；本轮未验收代码运行 |
| **CutMix: Regularization Strategy to Train Strong Classifiers With Localizable Features**，Yun 等，**ICCV 2019**。[原文](https://openaccess.thecvf.com/content_ICCV_2019/html/Yun_CutMix_Regularization_Strategy_to_Train_Strong_Classifiers_With_Localizable_Features_ICCV_2019_paper.html) | 剪贴图块，按图块面积混合标签，鼓励利用更多局部信息 | **有条件候选。** 拼接会改变带状连通性、堆积形态和水华占比；图块面积不一定对应形态语义权重，宜先做保形态审核 | [官方代码](https://github.com/clovaai/CutMix-PyTorch) |
| **Balanced Meta-Softmax for Long-Tailed Visual Recognition**，Ren 等，**NeurIPS 2020**。[原文](https://proceedings.neurips.cc/paper/2020/hash/2ba61cc3a8f44143e1f2f13b2b729ab3-Abstract.html) | Balanced Softmax 校正类别先验偏移，另提出 meta sampler | 它是类别平衡方法。当前已有类别权重，适合增加一个简单的先验校正对照；普通 Balanced Softmax 与完整 meta 学习方案分别计量 | [官方代码](https://github.com/jiawei-ren/BalancedMetaSoftmax-Classification) |

前两篇已核对原始论文的方法说明。其余以作者／会议原文核对核心机制，尚未复现。论文在其他数据集上的收益不作为蓝藻预期提升幅度。

**增强的验证单位应回到原始来源。** 同一张稀有堆积原图产生许多增强图，仍共享同一份形态信息；先按原始图／拍摄日期划分，再只用训练来源拟合生成器和增强规则，所有派生图跟随来源。对分类任务还要检查变换后形态标签是否仍成立。

## 5. 常见分类架构改进：哪些值得看

| 论文与出处 | 改进点 | 与当前形态分类的关系 | 作者资源 |
| --- | --- | --- | --- |
| **TransFG: A Transformer Architecture for Fine-Grained Recognition**，He 等，**AAAI 2022**。[原文](https://ojs.aaai.org/index.php/AAAI/article/view/19967) | 利用注意力选择判别 patch，建模关系，并用对比损失分离相似类别 | **形态判别优先读。** 可研究片状／堆积的关键区域与关系；完整替换 ViT 成本较高，可先明确当前五视图聚合丢失了哪些信息。迁移判断尚待实验 | [官方 PyTorch](https://github.com/TACJu/TransFG) |
| **Bilinear CNN Models for Fine-Grained Visual Recognition**，Lin 等，**ICCV 2015**。[原文](https://openaccess.thecvf.com/content_iccv_2015/papers/Lin_Bilinear_CNN_Models_ICCV_2015_paper.pdf) | 特征外积与池化，刻画局部二阶交互和纹理 | **纹理候选。** 可帮助考察颗粒、团聚纹理；无序池化可能弱化带状布局，原始高维外积也有开销 | [作者代码](https://github.com/cvl-umass/bilinear-cnn)，为历史实现，未验收当前环境兼容性 |
| **CBAM: Convolutional Block Attention Module**，Woo 等，**ECCV 2018**。[原文](https://www.ecva.net/papers/eccv_2018/papers_ECCV/html/Sanghyun_Woo_Convolutional_Block_Attention_ECCV_2018_paper.php) | 顺序通道注意力＋空间注意力 | 适合做低成本注意力对照；是否放在多尺度特征或五视图聚合之前，需要按错误样本确定。添加模块的价值由固定训练预算下的消融判断 | [官方代码](https://github.com/Jongchan/attention-module) |
| **Swin Transformer: Hierarchical Vision Transformer Using Shifted Windows**，Liu 等，**ICCV 2021**。[论文](https://arxiv.org/abs/2103.14030) | 层次化多尺度特征、移位窗口注意力 | 提供与 ConvNeXt 不同的建模路线，可作为异构专家候选；先比较单模型效果、互补覆盖和延迟，保留统一输入预算 | [官方代码](https://github.com/microsoft/Swin-Transformer) |
| **ConvNeXt V2: Co-Designing and Scaling ConvNets With Masked Autoencoders**，Woo 等，**CVPR 2023**。[原文](https://openaccess.thecvf.com/content/CVPR2023/html/Woo_ConvNeXt_V2_Co-Designing_and_Scaling_ConvNets_With_Masked_Autoencoders_CVPR_2023_paper.html) | Fully Convolutional Masked Autoencoder 预训练与 Global Response Normalization 协同设计 | **当前专家已采用 ConvNeXtV2 Base。** 阅读用途是核对预训练来源、微调及特征聚合；本轮重点应放在其上层训练和判别信息利用 | [官方代码／预训练](https://github.com/facebookresearch/ConvNeXt-V2) |

## 6. 如何把论文转成下一轮研究

根据当前诊断，优先顺序建议为 **恢复少数类与专家互补覆盖 → 检查形态判别和外观泛化 → 固定专家池比较路由监督**。

| 已观察到的问题 | 值得读的论文 | 后续实验要回答的问题 |
| --- | --- | --- |
| 三专家保留共同堆积误判、预测趋同 | MDCS、RIDE、Cluster-Aware Upcycling、sMCL | 在原始来源和预算固定时，专家原生表现、堆积召回、至少一个专家正确的覆盖以及 oracle 是否一起改善 |
| 片状／堆积容易混淆 | TransFG、Bilinear CNN | 当前局部 crop 和聚合是否丢掉关键纹理或全局组织；收益来自区域建模还是仅增加计算 |
| 光照、对比和反光变化 | AugMix、MixStyle、水面 RGB 论文 | 相同来源下的各场景改善能否维持原图表现；增强强度是否保留类别语义 |
| 稀有类原始形态不足 | 蓝藻 GAN／SDXL、Balanced Softmax、MDCS | 新增原始来源、常规增强和生成图分别带来什么收益；生成图人工筛选和标签复核成本是多少 |
| 存在正确专家却选错 | Verma 2023、Mao 2025、Expert Gate | 固定同一个专家池，正确性监督、代价监督与域适配 gate 谁更有效；总推理成本包含哪些前向 |

MDCS 的分布偏置、TransFG 的区域选择、MixStyle 的特征统计混合都已有明确先例。毕业论文的后续贡献需要围绕蓝藻任务中真实障碍提出具体方法，并用对照说明独立价值。当前检索形成候选与引用关系，尚未完成新颖性穷尽检索或复现实验。

## 7. 检索与核验范围

从[裂缝路由](/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md)、[现有蓝藻论文库](/semantic/concepts/computer-vision/bloom-vision-literature.md)出发，检索完整分类专家选择、正确性／代价监督、长尾多专家、蓝藻分类、GAN／扩散增强及细粒度架构，并沿 2025 多模态论文追溯 2024 GAN 数据来源。查阅出版社、CVF／ECVA、PMLR、NeurIPS、作者机构、作者项目与官方仓库。综述和搜索摘要用于定位，表中结论回到原始论文或作者材料。

典型查询包括 `Expert Gate classification`、`image classification expert selection performance supervision`、`routing diverse experts long-tailed recognition`、`cyanobacteria classification data augmentation CNN transformer`、`cyanobacterial bloom water surface RGB morphology classification`、`蓝藻 水华 形态 分类 图像 颗粒 片状`。截至本次日期，未以完整数据库导出和去重流程实施系统综述。

部分出版社全文访问受限，已在对应条目标出摘要／预览范围。已打开作者仓库可确认身份和公开入口，代码可运行性、数据下载和许可证适配仍需复现阶段检查。原始 PDF、附件及代码未写入 Wiki；论文细节均为提要与项目迁移分析。
