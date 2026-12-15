---
type: Research Record
title: "蓝藻场景增强：按论文证据重新选方法"
description: "研究记录：蓝藻场景增强：按论文证据重新选方法；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/EVIDENCE_REVIEW_20261004.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# 蓝藻场景增强：按论文证据重新选方法

核查日期：2026-10-04。目标是为V1 RGB航拍蓝藻分割选择可迁移的增强方法，服务多个专家与路由的主线。本轮为文献和公开实现的只读研究，未改配方、未换模型、未启动训练。

## 当前需要纠正的判断

现有三场景能产生视觉差异和模型池互补，但没有证据证明暗化、全图灰化及程序亮纹分别代表真实湖面的三个困难域。已有[实际图像对照](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md)支持检查反光纹理的真实性；这不证明其导致了现有成绩。文献应分别回答：增强是否用于训练、是否有增强本身的对照、是否在真实下游数据评估，以及任务/视角/标签是否与我们相符。

当前暗光、低对比和反光是工程假设，不是必须保留的论文分类。已有实验仍可作为合成扰动对照。新配方应先有现实场景与方法依据，再生成数据；不能为了让三位专家看起来不同而提高强度。

## 蓝藻与内陆水库的直接证据

### 真实藻斑合成：有分割收益，但不回答三个光照场景

Barrientos-Espillco等，*Semantic segmentation based on Deep learning for the detection of Cyanobacterial Harmful Algal Blooms (CyanoHABs) using synthetic images*，Applied Soft Computing，2023。真实藻斑经几何变换，以0.8–0.9权重混合进真实水面背景；另有生成藻斑组。真实斑块组的1200张也都是合成图，不能叫原生真实数据。表10中该组加入组合常规增强后，Blooms IoU从40.54%到82.94%，但独立真实测试仅18张，且为近水面视角。这支持组合增强有潜力，未隔离亮度、反光或某个算子的贡献。合成图用Labelme人工标注，不能据此假定任意合成都能原样沿用旧mask。数据按请求提供，本轮未核实完整合成代码。[DOI](https://doi.org/10.1016/j.asoc.2023.110315)；[作者全文](https://www.researchgate.net/publication/370107657_Semantic_segmentation_based_on_Deep_learning_for_the_detection_of_Cyanobacterial_Harmful_Algal_Blooms_CyanoHABs_using_synthetic_images)。

我们已做过[斑块合成小试](/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md#2026-10-02-真实水华斑块合成小试)，跨水色和波纹背景会出现贴纸感，强颜色匹配又削弱藻斑可见性。因此保留其扩充形态、位置和背景组合的用途，不把它重新包装成尚未尝试的三场景解决方案。

### SDXL蓝藻生成：需要重新标注

*Customization of the text-to-image diffusion model by fine-tuning for the generation of synthetic images of cyanobacterial blooms in lentic water bodies*，Expert Systems with Applications，2025。10张真实藻斑用于DreamBooth微调，生成1400张后人工选600张，经GroundingDINO、SAM及人工修正重新标注。表8 PSPNet的Blooms IoU为前作数据90.10%、生成数据92.80%、混合92.84%。测试200张来自前作留出数据，无法确认全部为原生现场照片；混合组数量翻倍。没有核实到完整权重与训练数据，生成视角也不同于我们的航拍。适合作为后续扩充途径，当前不优先承担保留既有像素标签的增强任务。[DOI](https://doi.org/10.1016/j.eswa.2025.128169)；[作者全文](https://www.researchgate.net/publication/391792531_Customization_of_the_text-to-image_diffusion_model_by_fine-tuning_for_the_generation_of_synthetic_images_of_cyanobacterial_blooms_in_lentic_water_bodies)。

### SWIRIS：ControlNet有内陆水库下游证据，复现链条不完整

*SWIRIS: a stereo vision dataset for instance segmentation in inland water reservoirs*，Journal of Real-Time Image Processing，2026。3011张真实水库RGB图像，含Algae等五类，按视频/序列划分；只在训练侧加入SD img2img、Canny ControlNet生成图。作者报告ControlNet组下游提升，但不能将摘要中的相对提升当成IoU百分点。方法含25%–50%的裁剪放大、padding与生成后裁切，并人工剔除失真及语义异常；正文未明确合成标签如何同步几何或重新标注。当前作者仓库可见说明与预测图，没有完整生成、标签转换和训练脚本。原配方负面提示明确排除航拍，不能直接迁移到我们的视角。结论：保留为二阶段生成候选，不声称Canny约束保证mask不变，也不据此直接批量生成。[原文](https://link.springer.com/article/10.1007/s11554-026-01888-y)；[作者仓库](https://github.com/Ljmn30/SWIRIS-Dataset)。

## 低照度与外观迁移的可复用方法

### MAET：比单纯压暗更有成像依据

*Multitask AET With Orthogonal Tangent Regularity for Dark Object Detection*，ICCV 2021。将RGB近似逆转相机处理后，模拟曝光衰减、信号相关噪声与量化，再经过成像处理。作者代码接受普通RGB，不要求我们已有RAW；但它不能准确反演无人机相机ISP，也不是我们设备的实测标定。补充表5简单乘法暗化与作者方法在ExDark/DarkFace的mAP分别为0.698/0.511和0.716/0.540，实验包含真实目标标注微调，不能说这是纯合成零样本效果。它是替换现有暗化配方的优先候选，效果仍须由本项目比较决定。[原文与补充表5](https://arxiv.org/html/2205.03346v1)；[ICCV作者实现](https://github.com/cuiziteng/ICCV_MAET)。

实现应参考实际训练调用的[模型内函数](https://github.com/cuiziteng/ICCV_MAET/blob/master/mmdet/models/detectors/MAET_YOLO/MAET_YOLO.py#L111)：该处曝光采用截断正态，仓库另一个pipeline版本使用均匀分布，不能只按文件名拷贝。参数范围需要对照V1真实训练外观；几何不变也不意味着任意强度下目标仍可辨。

**必要反例：** *Boosting Object Detection with Zero-Shot Day-Night Domain Adaptation*（DAI-Net，CVPR 2024）表4中，WIDER FACE→DARK FACE的DSFD基线mAP15.2，仅加Dark ISP为11.6。完整模型还依赖反射率辅助任务和一致性训练。因此“物理上更合理”不等于单独加入训练必然更好。[原文§4.4、表4](https://arxiv.org/html/2312.01220v2)；[代码](https://github.com/ZPDu/DAI-Net)。

### FDA：可用真实目标外观约束，不能直接等同低对比

*FDA: Fourier Domain Adaptation for Semantic Segmentation*，CVPR 2020。保留源图相位，用真实目标域图像的低频幅度替换源图的低频幅度；普通RGB、非配对图像即可使用，并有公开demo。其分割证据来自道路跨域，完整方法还包含其他训练策略，不能把整体收益全归给幅度替换。对我们可用于真实训练参考驱动的外观变换，避免凭空设灰化参数；但FDA不保证降低对比，也可能改动绿色等蓝藻判别线索。应先找到确实代表目标困难的train参考图，再判断是否使用；demo中的beta=0.01不是我们任务的已验证值。[CVPR原文](https://openaccess.thecvf.com/content_CVPR_2020/html/Yang_FDA_Fourier_Domain_Adaptation_for_Semantic_Segmentation_CVPR_2020_paper.html)；[作者代码](https://github.com/YanchaoYang/FDA)。

## 已核查的水面相邻证据

### MODS／MaSTr1325：用真实参考图做颜色迁移，有正反结果

*MODS — A USV-oriented object detection and obstacle segmentation benchmark*，IEEE T-ITS；本文数值依据arXiv v2表IV。方法从目标相机域选7张真实参考图，结合几何增强比较不迁移颜色、分别迁移颜色、平均参考颜色三种方案。DeepLab3+的全局F1依次为85.9、80.7、87.0，说明颜色迁移并非总有利。这是船载水面障碍任务的F1，不是蓝藻IoU。作者公开数据、增强协议与评测代码；本次未确认完整颜色增强脚本。对我们可借鉴真实参考外观的选择方式，但应仅使用训练侧参考图；颜色也是蓝藻判别线索，不能任意跨域替换。[原文§IV-C、表IV](https://arxiv.org/pdf/2105.02359)；[作者数据与协议](https://github.com/bborja/modd)；[评测代码](https://github.com/bborja/mods_evaluation)。

### FlOoD：水体渲染有真实测试，不能直接作为蓝藻增强器

*A Synthetic Dataset for Semantic Segmentation of Waterbodies in Out-of-Distribution Situations*，Scientific Data，2024。Unity水体渲染改变反射、光照、水色等；表3在真实ATLANTIS测试上，9模型平均Water IoU由0.824到0.835，但DeepLabV3由0.853降至0.847。标签为水/非水，没有反光算子的独立训练消融。公开仓库可见配置、说明及辅助脚本，不能仅凭README断言完整Unity工程可直接运行。对我们主要提供水面与反射机制参考，不建议为本轮先搭整套渲染器。[原文](https://www.nature.com/articles/s41597-024-03929-2)；[表3开放原文](https://eprints.whiterose.ac.uk/id/eprint/218393/1/s41597-024-03929-2.pdf)；[作者仓库](https://github.com/FujitsuResearch/SyntheticWaterBodies)。

### 无人机太阳耀斑：区分训练增强、去反光与恢复评估

Qin等，*Revolutionize the Oceanic Drone RGB Imagery With Pioneering Sun Glint Detection and Removal Techniques*，WACV 2024。用真实标注训练耀斑分割，通过序列光流传播恢复被遮蔽区域；人工饱和反光是用来评估恢复效果，不能作为“反光增强提高蓝藻分割”的证据。同作者的ISPRS 2024后续工作提供代码；仓库数据说明提供样例和目录约定，未核实完整训练数据下载。本任务可以借鉴真实耀斑形态与遮蔽处理，不能把多帧恢复直接移植成单图增强。[WACV原文§3.2](https://openaccess.thecvf.com/content/WACV2024/papers/Qin_Revolutionize_the_Oceanic_Drone_RGB_Imagery_With_Pioneering_Sun_Glint_WACV_2024_paper.pdf)；[后续论文作者仓库](https://github.com/jyqinnn/Sun-glint-correction)；[数据说明](https://raw.githubusercontent.com/jyqinnn/Sun-glint-correction/main/Sun_glint_detection/dataset/sun_glint/README.md)。

*Glare-Aware Resi-YOLO: Tiny-Vessel Detection with Dual-Brain Edge Deployment for Maritime UAVs*，Drones，2026，§5.2确实在训练中使用合成饱和斑和对比调整，但所有模型统一使用这些增强。已核查段落没有隔离其收益，网络整体提升不能归因于增强；目标为船只检测而非藻斑分割。仅列作相关候选，不作为采用依据。[出版原文§5.2](https://www.mdpi.com/2504-446X/10/3/226)。

### 水面扩散生成：有下游实验，但优于常规增强的证据不足

*Quality-Driven and Diversity-Aware Sample Expansion for Robust Marine Obstacle Segmentation*，WACV Workshops 2026。使用掩膜条件ControlNet++、类别风格提示与自适应采样。§4.2明确先做领域微调，“无需重训”只指附加采样策略。所读arXiv v1表1的All列，DeepLabV3+常规增强/作者生成F1为92.7/92.1，Mask2Former为87.0/86.2，SAM-Adapter为95.7/95.6；不能据摘要声称稳定超过常规增强。测试用MODS障碍检测代理指标，非像素mIoU。本次未找到作者完整实现。它可提供生成多样性思路，现阶段不优先于简单可控候选，也不保证藻斑mask逐像素保真。[会议身份](https://openaccess.thecvf.com/content/WACV2026W/WVAQ/html/Zhang_Quality-Driven_and_Diversity-Aware_Sample_Expansion_for_Robust_Marine_Obstacle_Segmentation_WACVW_2026_paper.html)；[已读原文§4.2、表1](https://arxiv.org/html/2512.13970v1)。

## 本轮取舍与下一步

以下是Jarvis依据文献和现有图像提出的建议，不是已经冻结或实施的新配方。

| 方向 | 下一版优先候选 | 当前取舍 |
| --- | --- | --- |
| 暗光 | MAET式曝光与噪声退化 | 有代码、有成像依据；优先于只压暗，不能承诺增益 |
| 低对比 | V1真实train参考驱动的颜色迁移；FDA作备选 | 先确定真实目标外观；若它与暗光并非独立困难，不为凑三个专家硬拆 |
| 反光 | 真实训练图的耀斑形态、区域及饱和特征约束 | 本轮未找到直接验证现有程序波纹训练收益的证据；不继续盲目放大 |
| 藻斑多样性 | 真实斑块合成 | 有直接蓝藻证据，但已发现贴纸问题，不能替代光照场景建模 |
| 生成式扩充 | 有条件的ControlNet，需处理标签 | 二阶段候选，暂不投入领域微调与批量重标 |

推进顺序：从现有V1 train挑出真实困难实例，形成场景定义与论文方法映射；按候选方法生成一版同图对照，集中决定取舍与范围；随后一次性构建完整数据集，再训练专家和混合基线。对照用于发现明显的场景或标签错误，不建立反复打磨样图的长期门槛。若train中找不到某类现实困难，应承认该类目前只是合成压力条件，或提出重新定义，不能冒充已识别的真实域。

先固定现有模型结构比较数据方法，避免同时换增强和架构而无法判断效果变化的来源。当前实验保留为工程扰动对照，不需因为新调研就删除或自动重训。

## 实验含义

论文上的增强收益、我们项目上的增强收益、专家系统的互补收益，需要各自的证据。合成训练和同配方合成测试可以回答受控扰动下的表现，但不足以独立支撑真实湖面泛化。既有V1纯增强train/validation/test协议保持原样；如论文要声称真实暗光或真实反光能力，应另设真实场景检验，这是建议，尚未执行或改变现有测试协议。

参考图、斑块、风格统计等只从train取。按源照片/日期隔离，不能将同一原图的不同增强版本分到不同集合。原图可用于确定目标外观及生成增强，不因此混回现有训练名单。相同图片的增强参数应有现实或文献依据；目标被彻底遮蔽时，不能默认旧mask仍是可用于可靠监督的可见区域标签。

选择新增强时固定现有模型结构，先区分数据方法的作用；异构专家继续作为后续候选。最终仍比较完整专家＋路由与同数据并集训练的混合通用模型，并列报告前景IoU、背景IoU和两类mIoU。
