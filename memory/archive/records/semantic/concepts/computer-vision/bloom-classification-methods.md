---
type: ResearchReport
title: 蓝藻分类论文深读与方法适配
description: 整理长尾、增强、SigLIP图文适配与过拟合诊断；区分两篇HAB模型迁移条件、可复用改进及现有代码已覆盖的手段
status: draft
tags: [cyanobacteria, classification, long-tail, augmentation, expert-routing, method-adaptation, siglip, vision-language]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:42:34+08:00"
sources:
  - resource: https://arxiv.org/abs/2308.00692
    title: LISA，核对SEG token与embedding-as-mask机制的来源
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/components/segmentation.py
    title: 11月13日只读实查当前主分支分割损失，已有加权OHEM交叉熵、Focal和Dice
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/segmentation_datamodule.py
    title: 11月13日只读实查训练像素频率类别权重与协议权重加载
  - resource: https://arxiv.org/html/2510.18751v2
    title: Seg the HAB，2025年11月5日v2，方法、实验表与附录
  - resource: https://patterson0128.github.io/hab.github.io/
    title: ALGOS作者项目页，2026年11月13日读取，代码和数据仍标注Coming Soon
  - resource: https://elib.dlr.de/219745/1/Harmful_Cyanobacterial_Bloom_Detection_using_Deep_Learning_and_Sentinel-2_Imagery.pdf
    title: Harmful Cyanobacterial Bloom Detection using Deep Learning and Sentinel-2 Imagery，JSTARS 2025，全文及表I
  - resource: https://github.com/cschloer/hab_detection_s2
    title: Sentinel-2水华检测作者代码仓库
  - resource: https://github.com/cschloer/hab_detection_s2/blob/main/code/functions.py
    title: 实读作者模型加载和预处理，确认DeepLabV3、ResNet18、12通道及Sentinel-2反射率归一化
  - resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    title: 11月13日采用的五级视觉严重程度标签及标注版本
  - resource: conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2
    title: 本人要求分析过拟合，并参考截图中的数据增强和正则化方法实施
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-regularized
    title: E0逐轮曲线、逐图复算、类别与日期统计、损失归一化核查及5e9e912完整配方
    author: agent:jarvis
  - resource: https://arxiv.org/abs/1710.09412
    title: mixup，ICLR 2018，图像与标签的凸组合
  - resource: https://arxiv.org/abs/1909.13719
    title: RandAugment，2019，操作数与强度控制
  - resource: https://arxiv.org/abs/2202.10054
    title: Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution，ICLR 2022
  - resource: conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2
    title: 11月12日用户要求改用SigLIP并引入图文监督，随后明确完整方案先跑、消融后置
    author: human:tang-shaokun
  - resource: https://arxiv.org/pdf/2303.15343
    title: Sigmoid Loss for Language Image Pre-Training，ICCV 2023，算法1与第3节
  - resource: https://arxiv.org/html/2502.14786v1
    title: SigLIP 2，2025，第2节训练配方
  - resource: https://arxiv.org/html/2404.02285v1
    title: LP++，CVPR 2024，第2节图文分类器与第13节文本模板
  - resource: https://arxiv.org/html/2410.05270v4
    title: ProLIP，WACV 2026，第3节、RLA与表7的SigLIP对照
  - resource: https://arxiv.org/html/2312.12730v2
    title: CLAP，CVPR 2024，第4节文本原型约束与第6节限制
  - resource: https://arxiv.org/html/2210.07183v2
    title: Visual Classification via Description from Large Language Models，第2节
  - resource: https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli
    title: 当前SigLIP2图像权重的模型卡及配套完整图文模型
  - resource: https://raw.githubusercontent.com/mlfoundations/open_clip/main/src/open_clip/model_configs/ViT-B-16-SigLIP2-384.json
    title: 配套OpenCLIP模型配置，MAP池化、无额外视觉投影与64-token多语文本
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-text-full
    title: 完整图文方案eeada32、离线文本缓存、真实GPU更新与17:14训练启动
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip
    title: SigLIP2提交3629b41、GPU预检、训练集五类样例及正式视觉对照
  - resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    title: 11月12日用户要求执行三个方案，已启动反光专家方法对照
  - resource: conversation://lifekernel/2026-11-12-cyanobacteria-classification-deep-reading
    title: 汤少坤要求深度阅读并整理可用于当前项目的方法
    author: human:tang-shaokun
  - resource: /semantic/concepts/computer-vision/bloom-classification-literature.md
    title: 分类MAE、蓝藻分类、增强及架构论文目录
  - resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
    title: 当前专家覆盖退步、共同初始化错误与固定池上限
  - resource: ssh://hhu-lab-3090-tsk/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111/
    title: R740项目只读代码核查，提交ca2b7a13a53ceef00d863f376d3890b327b09543
  - resource: https://arxiv.org/pdf/1910.09217
    title: Decoupling Representation and Classifier for Long-Tailed Recognition，ICLR 2020
  - resource: https://proceedings.neurips.cc/paper/2020/file/2ba61cc3a8f44143e1f2f13b2b729ab3-Paper.pdf
    title: Balanced Meta-Softmax for Long-Tailed Visual Recognition，NeurIPS 2020
  - resource: https://arxiv.org/html/2308.09922v2
    title: MDCS，ICCV 2023，方法与消融
  - resource: https://github.com/fistyee/MDCS/blob/main/model/loss.py
    title: MDCS作者的损失实现
  - resource: https://people.eecs.berkeley.edu/~xdwang/papers/RIDE.pdf
    title: RIDE，ICLR 2021
  - resource: https://github.com/frank-xwang/RIDE-LongTailRecognition/blob/main/model/loss.py
    title: RIDE作者的损失实现
  - resource: https://arxiv.org/pdf/1912.02781
    title: AugMix，ICLR 2020
  - resource: https://github.com/google-research/augmix
    title: AugMix作者的算子与ImageNet训练实现
  - resource: https://arxiv.org/pdf/2104.02008
    title: Domain Generalization with MixStyle，ICLR 2021
  - resource: https://github.com/KaiyangZhou/mixstyle-release/blob/master/reid/models/mixstyle.py
    title: MixStyle作者的特征统计混合实现
  - resource: https://cdn.aaai.org/ojs/19967/19967-13-23980-1-2-20220628.pdf
    title: TransFG，AAAI 2022
  - resource: https://github.com/TACJu/TransFG/blob/master/models/modeling.py
    title: TransFG作者的区域选择和对比损失实现
  - resource: https://proceedings.mlr.press/v206/verma23a/verma23a.pdf
    title: Learning to Defer to Multiple Experts，AISTATS 2023
  - resource: https://proceedings.neurips.cc/paper/2016/file/20d135f0f28185b84a4cf7aa51f29500-Paper.pdf
    title: Stochastic Multiple Choice Learning，NeurIPS 2016
  - resource: https://cs288.hsites.harvard.edu/sites/g/files/omnuum6166/files/cs288/files/algal_bloom_detection.pdf
    title: Tan等水面RGB三阶段水华识别，2023
---

# 蓝藻分类论文深读与方法适配

**第1—13节保留11月12日旧形态分类的论文适配与实验方案；11月13日的现行分类标签为五级视觉严重程度。** 标签版本由[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)维护，第14节按新任务定义评估HAB模型迁移。旧形态实验当时按本人要求先跑完整图文方案、再做消融，随后加入增强与正则化重跑E0→三专家→路由。固定文本与论文适配见[第12节](#12-siglip2引入固定类别文本和图文损失2026-11-12)，当时的过拟合证据与配方见[第13节](#13-siglip过拟合诊断与正则化配方2026-11-12)。分类头重训、类别先验校正及正确性筛选蒸馏按原实验版本保留。

本报告把论文机制对应到训练代码，给出损失、配对方式、计算量和取舍依据。11月12日，用户要求尝试前三条方法，当日已实施并启动反光专家对照，进度与结果统一保存在[项目推进记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)。当时的任务为五类水面形态分类、三个完整场景专家、RGB先路由后执行一个专家，保留独立存在性输出，`pooled`作为独立基线；对应固定文本与旧成绩继续按该标签版本理解。

## 1. 先看我们已经有什么

只读核查位置：R740，`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111`，提交`ca2b7a1`。以下位置均相对此目录。

| 当前实现 | 核对结果 | 对方法选择的影响 |
| --- | --- | --- |
| `models/components/classification.py:78`，`_build_views` | 1024画布；一张全局图、四张640局部图，统一缩放至512；局部起点为0或384 | 四个局部图完整覆盖画布，并有重叠。新加中心crop需要对照额外信息收益与计算开销 |
| 同文件`:106`，`_aggregate` | 全局特征＋四局部特征的学习注意力加权＋局部逐通道最大值，拼接后经融合头分类 | 当前已有局部注意力和全局信息；普通注意力模块的优先级降低 |
| `models/classification_module.py:70`，`_step` | 逆频率加权CE，label smoothing=0.03；存在性BCE权重0.05 | 已有类别平衡。Balanced Softmax应与现有分类损失比较，首次对照单独使用 |
| `data/classification_datamodule.py:23` | `geometry`、`notebook`、`gamma`三种策略；已有亮度／对比度／色相／饱和度增强 | 恢复在线外观变化可以复用现有算子，改动很小 |
| `classification_mae.py:160,304,366` | 三专家独立正确性BCE＋0.1 TCP；按router_train原始来源统计类别权重，第二阶段使用全部路由训练样本 | 当前已具有多专家L2D的核心监督方向，后续重点是固定专家池后的公平比较 |

表中`models/`和`data/`前缀为`src/cyanobacteria_mae/`。具体运行参数以训练契约为准，配置文件默认值与运行覆盖值分别核对。

当前[回归诊断](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)已查到：同图比较时专家互补覆盖下降，堆积类的共同错误在E0初始化阶段已存在；初始化、学习率、增强和冻结策略同时改变。这里据此安排实验，不给各因素预先分配因果贡献。

## 2. 采用顺序与成本

| 顺序 | 方法来源 | 当前用途 | 训练开销 | 部署影响 |
| --- | --- | --- | --- | --- |
| 1 | **cRT，ICLR 2020** | 检查固定特征中的堆积类能否由新分类头识别 | 提取特征一次，随后只训小线性层 | 替换原分类头，仍执行一个专家 |
| 2 | **Balanced Softmax，NeurIPS 2020** | 与已有逆频率CE比较类别先验校正 | 头部试验很低；全网训练约原流程 | 使用原始logits，维持五类输出 |
| 3 | **水面RGB论文＋现有增强** | 恢复在线外观变化，检验几何增强之外的收益 | 单分支，约原前向数量 | 无额外模块 |
| 4 | **MDCS的弱强增强＋正确性筛选蒸馏** | 提高同一形态对外观变化的稳定性，减少对教师错误预测的蒸馏 | 两个图像分支，约两倍骨干前向／来源 | 无额外模块 |
| 5 | **MixStyle** | 若真实原图／跨日期仍存在风格偏移，试浅层特征增强 | 不增加骨干前向，有统计与混合开销 | eval时关闭 |
| 6 | **TransFG的形态表征思路** | 若重训头仍分不开片状／堆积，试融合特征的类别对比监督 | 不增加骨干前向，增加批内特征配对 | 训练用损失，输出接口保持原样 |
| 7 | **RIDE／sMCL** | 若强单专家已恢复而池覆盖仍低，再研究显式互补目标 | 需多专家同图训练，明显增加训练成本 | 适配后可保持Top-1，原论文推理收益需重测 |
| 8 | **多专家L2D** | 专家池固定后比较BCE、TCP的实际收益 | 可先复用冻结路由特征 | 保持RGB路由＋单专家执行 |

这里的倍数按同一来源、相同更新次数的骨干前向数量估算。显存、反向和数据解码会影响实测卡时；多卡并行也会改变墙钟时间。

## 3. 第一项：用cRT判断分类边界还能修多少

### 原论文解决了什么

[Kang等，ICLR 2020](https://arxiv.org/pdf/1910.09217)将表征学习与分类器学习分开：冻结表征，随机重置线性分类器，用类别均衡采样重训。其ImageNet-LT、ResNeXt-50对照中，仅重训分类器的Accuracy为49.5%，全网微调为46.3%，降低全网学习率后为48.8%（表1）。这是选择小改动诊断的依据；我们已有加权训练，迁移结果需要实测。[作者训练说明](https://github.com/facebookresearch/classifier-balancing#classifier-learning)

### 在我们这里怎么用

从反光专家开始，冻结`backbone`、`local_attn`、`fusion_head`、`presence_head`，只重训`classifier`。反光是本次原生场景退步最大的专家，先做它可以控制成本。其余两个专家暂用原权重，计算替换反光专家后的验证池覆盖。

固定表征应取**融合头输出**`h(x)`，即`_aggregate`返回的`fused`。对现有Base配置，分类器是1024→5，含偏置仅5125个参数。提取时整个特征部分设为`eval()`，关闭Dropout和DropPath；训练新头时也保持特征部分冻结。缓存按来源、场景、强度对应，保存在项目运行数据目录，权重与特征均留在Git之外。

在同一份缓存、相同新头初始化和更新预算上比较三个小实验：

| 小实验 | 来源采样 | 分类损失 | 回答的问题 |
| --- | --- | --- | --- |
| H0：普通新头 | 每个原始来源等概率 | 普通CE | 重置并重训边界本身带来多少变化 |
| H1：cRT | 五类等概率，类内选原始来源，再选其场景强度 | 普通CE | 类别均衡采样是否帮助少数类 |
| H2：先验校正头 | 与H0相同 | Balanced Softmax | 校正logits是否优于H0和H1 |

三个头先统一label smoothing=0，保留当前完整模型作为第四个参照；选中的头再做与原0.03设置的兼容性比较。这样H0/H1/H2之间的差别明确。自然来源采样中的“自然”指当前训练来源分布。cRT与现有逆频率CE都包含类别平衡思想，当前新增的关键操作是冻结特征并重置分类边界。

首轮只使用`expert_train`拟合新头，`val`选轮次，沿用原图、三场景三档的验证范围。每个来源的派生版本按相同规则贡献，避免某些来源因派生图更多而被重复放大。头部训练可从10轮起步，按验证曲线判断是否已收敛；时间由首次实测给出。

**怎样解释结果：** 若相同固定特征在新头下恢复堆积召回，说明这些特征仍保留了可用于分类的信息，应先修边界。若新头仍反复混淆，后续沿表征、标签一致性、线性可分性和优化是否充分继续定位。

还应检查新头的堆积Precision：把大量片状误报为堆积，会抬高召回并损害分类价值。保存每个原始来源的真类、预测和置信度，结合五类Macro-F1判断。

## 4. 第二项：用Balanced Softmax替换一种平衡方式

[Balanced Meta-Softmax，NeurIPS 2020](https://proceedings.neurips.cc/paper/2020/file/2ba61cc3a8f44143e1f2f13b2b729ab3-Paper.pdf)包含Balanced Softmax与Meta Sampler两个部分。先迁移前者即可：

$$
L_{BS}(z,y)=CE(z+\log n,y),\qquad \hat y=\arg\max_c z_c.
$$

`n_c`为训练类计数。推导考虑类条件分布相同、类别先验不同的情形；当前还存在日期与场景偏移，Macro-F1也包含Precision，因此实际收益要由本项目验证。

训练时给多数类更大的正偏置后，模型需要学到更强的少数类原始logit才能正确分类；评估使用原始`z`。把偏置同时留在推理softmax里会改变这项方法的目标。

适配要点：

1. `n_c`从`expert_train`的唯一`source_id`统计。同一来源均匀产生三档时，用派生图计数与原始来源计数只差公共倍数，softmax会抵消它；使用来源计数更直接。
2. H2使用自然来源采样，分类CE的`weight=None`。H1的均衡采样与H2的先验校正各自单独比较，避免一次叠加多种校正。
3. 独立存在性BCE及其正例权重保持原定义。H2通过后，才进入全网训练对照。
4. 普通BS对照无需Meta Sampler；后者增加内层优化和额外数据使用约束。

现有加权CE已经照顾了少数类。这里检验的是**另一种类别平衡目标能否改善泛化**，收益幅度没有预设。

## 5. 第三项：迁移MDCS的配对增强与筛选蒸馏

### 深读后的取舍

[MDCS，ICCV 2023](https://arxiv.org/html/2308.09922v2)有两个核心部分：用`CE(z+λ log n,y)`形成类别分布不同的专家；用弱增强向强增强自蒸馏，并按弱分支是否预测正确筛选样本。表10的CIFAR100-LT、IF=100消融依次为：基础47.8、分布损失50.7、再加弱强增强54.1、再加一致性56.1，指标是Accuracy%。这支持将增强与一致性分别对照。

核对[作者`MDCSLoss`](https://github.com/fistyee/MDCS/blob/main/model/loss.py)及[`Trainer`](https://github.com/fistyee/MDCS/blob/main/trainer/trainer.py)：两个分支都参与分类CE；KL教师分布`detach`，每位教师独立按正确性筛选；代码T=1，蒸馏系数随20轮预热升到0.6。代码中的教师正确性是在分布校正后的logits上判断。源码含硬编码三专家和CUDA设备写法，迁移时复用机制、沿用项目现有训练入口。

我们的三位专家按场景命名，MDCS按类别频率形成专长。首次试验优先取其配对增强与蒸馏机制，三场景专家继续各自覆盖五类。若以后调整各场景的`λ`，需要同时证明场景能力和少数类覆盖的收益。

### 图像怎样配对

对同一条`expert_train`记录，固定`source_id`、场景、强度和标签：

1. 解码一次RGB，做一次共享的几何变换，保证两分支看到相同空间内容。
2. 弱分支使用几何变换后的图；强分支额外施加在线外观变换，先复用现有`notebook`中的亮度／对比度、色相／饱和度范围。
3. 两分支分别归一化，再各自走现有五视图构建。几何随机数共享，外观分支种子区分，并由既有`seed+epoch+index`规则派生。
4. 对高强度场景图单独抽查变换后的颗粒、带状连接和堆积纹理。已丢失判别线索的强图应降低扰动或排除相应算子。

这是一种适合当前输入的弱强配对。原MDCS使用RandAug等强增强；本文外观算子受现有场景协议约束，属于方法适配。

### 建议损失与最小实现

第一轮保留当前类别加权CE、0.03 label smoothing及存在性损失，只增加配对机制；Balanced Softmax放在独立实验中。

$$
\begin{aligned}
L_{sup}(v)&=CE_w(z_v,y)+0.05\,BCE_{pos}(a_v,b),\\
m_i&=\mathbf1[\arg\max z_i^w=y_i],\\
L_{CS}&=\frac{T^2\sum_i m_i\,KL(\mathrm{sg}[p_i^w]\|p_i^s)}{\max(1,\sum_i m_i)},\\
L&=\tfrac12\big(L_{sup}(w)+L_{sup}(s)\big)+\beta_tL_{CS},
\quad p^v=softmax(z^v/T).
\end{aligned}
$$

`a`为存在性logit，`b`为存在性真值；`sg`表示停止梯度。首轮T=1。`β_max=0.3`、前10%计划更新数线性预热可作为工程起点，是本文提出的候选参数；作者代码的0.6另作后续对照。存在性分支继续接受真值BCE，暂不增加其一致性项。

```python
# 两个分支都接受监督；教师只在KL路径停止梯度。
z_w, a_w = network(image_weak)
z_s, a_s = network(image_strong)
supervised = 0.5 * (supervised_loss(z_w, a_w, y, presence)
                  + supervised_loss(z_s, a_s, y, presence))
teacher = z_w.float().softmax(-1).detach()  # T=1
correct = z_w.detach().argmax(-1).eq(y)
kl = F.kl_div(z_s.float().log_softmax(-1), teacher,
              reduction="none").sum(-1)
consistency = (kl * correct).sum() / correct.sum().clamp_min(1)
loss = supervised + beta * consistency
```

正确样本为零时，KL项为零，两个分支仍由真值监督。原始来源的数量保持不变；一次来源更新从5次crop前向变成10次。显存不足时可串行处理分支并正确缩放梯度，保持每次优化更新的来源数一致。

### 这项方法在当前项目的真实限制

**当前专家在训练集上已接近全对，CIS可能接受几乎全部训练样本。** 筛选使用训练真值，验证集的共同误判不直接参与筛选。因此，这项方法应主要检验外观泛化；恢复验证堆积覆盖还依赖分类边界、初始化与表征学习。

每轮记录各类CIS接受率、弱／强分支F1和KL值。若堆积训练样本接受率从开始就接近100%，应按配对增强一致性解释结果；只有筛选确实改变训练信号时，再增加“全样本蒸馏”对照评估筛选价值。高置信度阈值不足以代替正确性筛选：此前E0的验证误判中已有高置信片状预测。

## 6. 增强路线：先复用在线算子，再考虑AugMix和MixStyle

### 在线外观增强有直接领域依据

[Tan等水面RGB论文，2023](https://cs288.hsites.harvard.edu/sites/g/files/omnuum6166/files/cs288/files/algal_bloom_detection.pdf)在CNN训练中动态裁剪至512，并随机改变亮度、对比度、饱和度、色相。其输入与当前水面照片接近，任务包含场景识别和水华检测。可迁移的是外观增强与干扰分析；五类形态标签仍按本项目复核。

我们已有相同类型的在线增强，旧版使用过，v2改为几何增强。先在相同初始化、学习率、数据和更新预算下比较`geometry`与`notebook`，可以直接检验这项配方变化。它比引入新生成器更容易形成可解释的结果。

### AugMix：适合作为增强对照，完整三分支留到后面

[AugMix，ICLR 2020](https://arxiv.org/pdf/1912.02781)将多条随机增强链凸混合，再与原图混合；完整训练对原图和两个增强图施加三分布JSD。表4中，CIFAR-10-C错误率从基础26.9%降到无JSD混合的13.1%，完整方法为11.2%。增强本身值得单列对照。

[作者实现](https://github.com/google-research/augmix/blob/master/augmentations.py)默认还包含旋转、剪切、平移、posterize、solarize等算子；亮度、颜色等位于扩展算子表。[训练代码](https://github.com/google-research/augmix/blob/master/imagenet.py)对clean图计算CE，再加系数12的JSD。我们应先审核算子是否保留形态，删减后的实现标为“受AugMix启发的增强混合”。

当前每个图像分支已含五个crop，完整AugMix将增加到15次crop前向／来源。先试单分支混合增强，再与MDCS双分支路线比较；首次组合实验只保留一种一致性损失，便于判断各项贡献。

### MixStyle：保持五视图之间的来源关系

[MixStyle，ICLR 2021](https://arxiv.org/pdf/2104.02008)混合两个样本逐通道的空间均值和标准差，统计量停止梯度，eval时关闭。[作者代码](https://github.com/KaiyangZhou/mixstyle-release/blob/master/reid/models/mixstyle.py)默认激活概率0.5、Beta参数0.1。表3显示位置很关键：PACS中res123为82.8%，加入最后一层res1234降到75.6%，基础为79.5%。

适配ConvNeXtV2时，先在第一个stage之后试一处。四维特征应从`[B*5,C,H,W]`恢复来源与视图维度，在来源维度配对：同一来源的五个视图共享配对来源和混合系数，视图索引相互对应；避免把同一张原图的不同crop当作五个独立来源。物理batch只有一个有效来源时跳过混合。

原方法的Layer位置结论来自ResNet；ConvNeXtV2的LayerNorm、GRN与风格统计的交互仍需验证。藻色和纹理也参与形态识别，故首次只试浅层，记录原图F1、堆积F1与跨日期切片。若像素增强已经改善这些切片，MixStyle暂缓。

### 合成图怎样接入

蓝藻SDXL、StyleGAN2-ADA等领域证据继续以[原文核查](/semantic/concepts/computer-vision/bloom-vision-literature.md)和[分类文献表](/semantic/concepts/computer-vision/bloom-classification-literature.md)为准。本轮先解决现有来源下的训练配方；后续若扩充堆积形态，优先新增真实日期、视角和堆积程度的来源，再比较合成补充。

五类形态合成必须重新检查类别语义。建议分别比较“真实训练来源”“相同来源的常规增强”“真实＋人工复核合成”，统一优化更新数与真实来源曝光量。由训练来源拟合生成器，评估来源不参与生成或提示词定向调优；报告人工筛选比例与各类新增原始形态数。

## 7. 形态建模：TransFG中先借哪一部分

[TransFG，AAAI 2022](https://cdn.aaai.org/ojs/19967/19967-13-23980-1-2-20220628.pdf)利用ViT各层注意力选择局部token，保留CLS，再加类别对比损失。[作者实现](https://github.com/TACJu/TransFG/blob/master/models/modeling.py)在归一化特征上拉近同类、惩罚余弦相似度超过0.4的异类。CUB消融中PSM使90.3→91.0，对比损失再到91.5；重叠patch仅增加0.2个百分点，表5同时报告更长的训练时间。

当前ConvNeXtV2已有五视图融合，直接移植PSM需要换骨干。更小的候选是在已有融合特征`h(x)`上增加类别对比监督：同类的不同来源为正对，片状／堆积为重点异类负对。先保持五类CE与存在性BCE，单独增加对比项；它是受TransFG启发的适配，当前没有ViT token选择模块。

可先令`u_i=normalize(h_i)`，正对集合`P`为同类且不同来源，负对集合`N`限定为片状／堆积且不同来源，使用：

$$
L_{morph}=\operatorname{mean}_{(i,j)\in P}(1-u_i^\top u_j)
+\operatorname{mean}_{(i,j)\in N}\max(u_i^\top u_j-0.4,0).
$$

空集合对应项取零，新增项以单独系数加到原监督损失上。0.4沿用作者余弦间隔作为起点；限定负对、按有效对归一化是本文提出的适配，收益由固定预算对照判断。

物理batch必须有足够的不同来源和类别。梯度累积会扩大优化batch，批内对比可见的样本仍由实际特征张量决定。每批应记录不同来源数、堆积正对数和片状／堆积负对数；若数据不能提供稳定配对，先解决采样，首轮不增加历史特征队列。

**先核实诊断工具的含义：** `forward_debug`的`per_view_logits`把原始单视图特征直接送入`classifier`；该分类头实际是在融合头输出上训练，二者的特征分布不同。因此，单视图输出分数适合作为线索，判断“某个crop已经能分类”需要独立训练的单视图线性探针或在训练阶段加入明确监督。注意力权重也应结合局部遮挡／替换后的最终预测一起看。

若固定融合特征的新头能解决混淆，先保留现有架构。若不同来源的堆积与片状仍强烈混淆，再比较这项特征监督；新增通道注意力、双线性池化和ViT骨干暂不并行堆入。

## 8. 专家互补：RIDE、MDCS分布目标、sMCL怎样取舍

### 用“新增正确覆盖”评价分工

对每个专家保存正确集合`S_j`，按类统计`|∪S_j|`、共同错集合、唯一正确集合以及移除某专家后的覆盖变化。预测一致率降低时，再检查新增分歧中有多少变成正确；这些统计能区分有用互补与共同性能下降。

覆盖增加后，还要在独立`router_train`来源上学习选择，并检查实际Top-1收益。新增互补若难以从RGB稳定识别，会扩大oracle与部署结果的距离；最终按固定池上的实际路由结果评价。

### RIDE：先保持各专家独立监督，显式分歧稍后试

[RIDE，ICLR 2021](https://people.eecs.berkeley.edu/~xdwang/papers/RIDE.pdf)使用共享浅层、独立后段专家，每个专家单独接受分类损失，再以分布感知的负KL项鼓励差异；路由可为困难样本追加专家并平均logits。[作者代码](https://github.com/frank-xwang/RIDE-LongTailRecognition/blob/main/model/loss.py)用停止梯度的平均分布作KL参照，负系数扩大专家与平均分布的距离，类别温度参与调节。

原表4的四专家CIFAR100-LT对照中，独立分类损失使Accuracy从46.3%到47.8%，再加多样性项到48.7%。因此，完整RIDE相对单模型的提升包含架构和监督方式的贡献，迁移时应分别计量。

复现时还需注意：作者`RIDELoss`把多样性系数设为0时，会把分类CE切到平均logits上。我们的“仅关掉多样性项”对照应固定逐专家CE，再改变KL系数，保证比较中只改变一个因素。

我们当前已经逐专家独立训练，应先恢复这一路径下的基本性能。显式负KL需要同一输入下多个专家的训练预测，并约束每个专家仍学对五类。建议在单专家表现恢复、池覆盖仍不足时再做；同时记录原生场景F1、逐类唯一正确覆盖和Top-1路由结果。原版的共享计算与追加专家推理需要在当前完整模型预算下重新计量。

MDCS的不同`λ`也能形成类别分工，但把暗光、弱对比、反光直接指定成头部、均衡、尾部角色，会同时改变两种专长。当前可先在一个场景上比较`λ=0`与`λ=1`的类别目标，效果明确后再决定各场景配方；保留三专家名单。

### sMCL：最接近直接优化专家池覆盖的训练目标

[sMCL，NeurIPS 2016](https://proceedings.neurips.cc/paper/2016/file/20d135f0f28185b84a4cf7aa51f29500-Paper.pdf)对每个训练样本计算所有专家损失，梯度只更新最低损失专家：

$$
L_{oracle}=\sum_i\min_j CE(E_j(x_i),y_i).
$$

它直接促使专家形成互补输出，原实验仍使用事后oracle评价。迁移到部署需另训可用路由；交叉熵oracle与本项目精确Macro-F1 oracle的目标也有差别。

当前最需要留意的是训练饱和：三专家在训练来源上都接近全对，最低CE分配可能依赖微小置信差异。若使用这条路线，先在能保留原生场景监督的训练起点上做研究，并逐专家记录得到的来源／类别数量及验证覆盖。加入原生监督或软分配属于新适配，需要另设对照。因此它排在分类头、增强与少数类恢复之后。

Expert Gate的完整模型Top-1结构可作为论文相关工作引用，机制及边界见[文献报告](/semantic/concepts/computer-vision/bloom-classification-literature.md)。当前三场景重叠、五类标签相同，实际正确性监督与我们的决策目标联系更直接。

## 9. 路由：保留独立BCE，专家更换后重新生成监督

[Verma等，AISTATS 2023](https://proceedings.mlr.press/v206/verma23a/verma23a.pdf)分析多专家L2D的正确性概率和OvA校准。原模型包含自身分类器与多个专家，其一致性结论针对相应0–1风险与函数类假设。当前三列正确性BCE是取其专家能力估计方向的适配，Macro-F1仍通过验证选择。

原文CIFAR-10模拟中OvA校准误差更低，但20专家设置的最高Accuracy来自softmax。这进一步支持同时检查概率校准与实际分类收益，按本项目三专家的固定池结果选方法。

建议的最小对照是在**同一专家池、同一RGB编码器、同一来源划分**下，比较BCE与BCE＋0.1 TCP。专家权重或分类头改变后，重新产生`router_train`正确性标签与TCP目标。专家训练来源继续与路由训练来源隔离。

当前代码用真实类别的权重对三列BCE的整行加权。理论上其最优分数为：

$$
q_j^w(x)=\frac{\mathbb E[w(Y)\mathbf1(E_j(x)=Y)\mid x]}{\mathbb E[w(Y)\mid x]}.
$$

这是从当前加权BCE推得的加权正确性目标。比较路由时报告其Macro-F1、可挽回错选数和各类错选数；若要把sigmoid解释成自然分布正确概率，还需相应校准评价。TCP则是专家给真类的概率，先验校正或分类头重训会改变它，故不能复用旧目标。

部署继续由RGB路由选一位专家，报告中计入路由编码器与选中专家的总时间。依赖全部专家预测、真类概率或中间特征的选择规则，放在离线诊断中列明信息来源。

## 10. 最小实验顺序与继续条件

### 第一阶段：一次缓存，三种分类头

执行H0/H1/H2，先对反光专家检查边界，其他专家固定。若新头的原图及原生场景Macro-F1、堆积Precision／Recall与池覆盖共同改善，再推广到其他两位专家。若只出现堆积误报增加，回到特征和标签分析。

### 第二阶段：一次只改变一个训练机制

| 对照 | 固定什么 | 改变什么 | 需要看什么 |
| --- | --- | --- | --- |
| A：在线外观 | 初始化、学习率、冻结、三档来源、更新预算 | `geometry`→`notebook` | 原图与各强度的F1、堆积混淆、共同错数量 |
| B：双分支监督 | 同一E0、微调参数与`notebook`外观算子 | 增加配对弱／强分支，蒸馏系数为0 | 相同来源更新数下，配对监督带来什么变化 |
| C：正确性蒸馏 | 与B完全相同，包括两个分支和更新数 | 加入第5节的masked KL | 一致性独立收益、逐类接受率、堆积覆盖 |

本次按用户要求同时尝试三个方案：H0/H1/H2、A和C并行，B在A训练与验证结束后自动接续。B/C预先固定为同一E0、微调参数和现有`notebook`算子范围。共同E0初始化和低学习率继续留作后续单项对照；组合配方的提升按组合结果报告。本轮结果用于决定是否扩展到另外两位专家。

B/C各约为单分支两倍骨干前向；二者之间的结果差异可以直接归因于蒸馏项。与A比较时同时报告来源曝光量、优化更新数及卡时，另按固定卡时检查是否仍有使用价值。当前只优先研究一位退步最大的专家，通过后扩展专家池，避免直接展开三场景乘多损失的训练网格。

### 第三阶段：按错误类型选择后续项

- 头部和外观增强后，片状／堆积仍混淆：试融合特征对比监督；核对不同来源的标签一致性与有效纹理。
- 原图良好而跨日期／外观变化掉分：试浅层MixStyle，或经保形态审核的单分支增强混合。
- 每位专家已恢复、池覆盖仍低：再比较MDCS分布目标、RIDE显式分歧或sMCL中的一条路线。
- 池覆盖上升但路由收益偏低：固定该池比较BCE与TCP，检查可挽回错选和反光分配。

### 每次结果最少保留哪些信息

统一报告原图、三个场景各三档及并集的五类Macro-F1；堆积Precision、Recall、F1和原始TP/FN；逐类至少一位专家正确的覆盖；精确Macro-F1 oracle；实际路由F1及错选数量；存在性假阴性率；完整训练卡时与推理时间。

每个原始来源的九张派生图作为相关的一组列出。当前验证堆积类只有7个来源，须说明改善落在哪几个来源，优先候选再做其他seed与日期切片核验。已经查看过的最终测试继续保留为本轮历史结果，新方法选择使用训练／验证数据，后续最终结论需要预留新的独立评估来源。

## 11. 具体改动位置与阅读边界

| 位置 | 最小改动 | 首次验证重点 |
| --- | --- | --- |
| `src/cyanobacteria_mae/models/components/classification.py` | 暴露已有融合特征供缓存；保留`forward`和导出接口 | 缓存与原模型的特征对应、冻结时Dropout关闭 |
| `src/cyanobacteria_mae/data/classification_datamodule.py` | 两分支共享几何变换、独立外观种子；来源级计数与采样 | 标签和来源完全配对，跨split隔离继续成立 |
| `src/cyanobacteria_mae/models/classification_module.py` | 保留原加权CE，加入配对监督和可选masked KL；头部CE／BS在独立试验脚本比较 | FP32算损失、空mask有定义、梯度缩放与完整epoch一致 |
| `src/cyanobacteria_mae/classification_mae.py` | 沿用正确性矩阵和报告，专家更新后重新生成目标 | 同池比较路由，单专家实际执行与存在性输出保持可查 |

H0/H1/H2已实现于`src/cyanobacteria_mae/classification_trials.py`，全网配对训练继续使用既有Lightning／Hydra入口，提交为`0ef4987`。该脚本缓存冻结融合特征，保存分类头覆盖权重、原图与九档场景指标、逐图预测和替换反光专家后的覆盖；有收益再扩展专家池与路由。

本轮重点阅读了cRT、Balanced Softmax、MDCS、RIDE、AugMix、MixStyle、TransFG、多专家L2D、sMCL的方法与相关消融，并补读水面RGB论文的增强和实验协议；核对MDCS、RIDE、AugMix、MixStyle、TransFG作者实现，以及cRT作者训练说明。论文收益均保留原数据集和指标，当前数据上的效果等待上述对照。显微属种分类、GAN和扩散论文的访问范围继续在[文献目录](/semantic/concepts/computer-vision/bloom-classification-literature.md)中逐项注明。

## 12. SigLIP2：引入固定类别文本和图文损失（2026-11-12）

用户要求将模型改成SigLIP，随后询问能否引入其训练损失、文本是否可以固定为“蓝藻”，以及可借鉴的其他论文。这里按**小样本图文预训练模型适配**处理：现有2118张专家训练原图中，五类来源数分别为715、629、229、43、502；目标是改善跨日期的形态识别，尤其是片状堆积类。

### 12.1 文本固定到类别，保留形态差异

固定文本可以使用，每类预先写好描述、编码并缓存即可，推理时也可把这五个向量放进权重文件。其新增价值来自预训练模型已有的语言与视觉语义；这些文本是类别标签的展开，每张图获得的人工标注数量保持原样。

“蓝藻水华”和“无可见蓝藻水华”适合存在性任务。五类分类则使用包含形态差异的描述。以下为候选文案，最终措辞应对照训练集内的多个样例及标注定义核对：

| 类别 | 需要表达的视觉线索 | 首轮固定英文候选 |
| --- | --- | --- |
| 颗粒状 | 水面细碎、分散的藻体颗粒 | An aerial photo of water with cyanobacterial bloom appearing as scattered small granules and specks. |
| 带状 | 细长、延伸的条带或流纹 | An aerial photo of water with cyanobacterial bloom forming elongated streaks and ribbon-like bands. |
| 片状 | 连片、相对平展的覆盖 | An aerial photo of water with cyanobacterial bloom forming broad flat patches of surface scum. |
| 片状堆积 | 片状藻体密集聚集，具有不均匀团块纹理 | An aerial photo of water with cyanobacterial bloom accumulated into dense mats with irregular clumped texture. |
| 无蓝藻水华 | 水面无可见藻华 | An aerial photo of a water surface without visible cyanobacterial bloom. |

SigLIP2使用多语文本编码器，中文也可作为候选。本轮统一英文，每类固定3条同义描述，分别编码归一化后平均再归一化；后续消融再比较语言与模板。每次改动文本都保存具体版本，不利用测试图片修改措辞。

本次抽查每类1张`expert_train_original`图：`颗粒状/DJI_20250409145831.jpg`、`带状/DJI_20250417152655_0007_V.jpeg`、`片状/DJI_20250415164356.jpg`、`片状堆积/DJI_20250415164626.jpg`及`无蓝藻水华/DJI_20250409145711.jpg`。颗粒样例中的细碎藻体主要在岸边，主体水面较平滑；片状和堆积样例均有黄色连片区域，密集程度与纹理差异值得继续核对。因此描述应强调形态、纹理和空间分布，颜色与岸边建筑不作为类别定义。这5张样例用于发现文案和裁剪风险，候选描述仍需训练集多例核对。

### 12.2 SigLIP损失怎样迁移

[SigLIP原论文](https://arxiv.org/pdf/2303.15343)算法1将图像／文本向量归一化，计算带可学习温度与偏置的相似度，对每对图文做二元匹配监督。其批内标签为对角线正例、非对角线负例；第3节明确说明这依赖于其他图片的文本通常不匹配当前图片的假设。

若一个批次B张图全部使用相同文本，该文本对某张图的B个相似度完全相同，标签却为1个正例、B−1个负例。记共同logit为s，这张图对应的损失为：

$$
\ell(s)=softplus(-s)+(B-1)softplus(s),\qquad \sigma(s^*)=1/B.
$$

它会学习批次正例比例，五类形态在这个目标中没有区别。使用类别文本时，按类别建立正例关系；相同类别的文本复用时，所有同类配对都标为正例。

当前任务只有5类，最简单的工程适配是每个小批次中的每张图都与**5个固定类别原型**计算相似度。记图像向量v、文本原型t、类别权重w：

$$
\begin{aligned}
s_{ik}&=\exp(a)\,\hat v_i^\top\hat t_k+b,\\
Y_{ik}&=2\mathbf1[y_i=k]-1,\\
L_{text}&=\frac{\sum_i w_{y_i}\sum_{k=1}^{5}softplus(-Y_{ik}s_{ik})}{5\sum_i w_{y_i}},\\
L&=CE_w(z,y;\,\epsilon=0.03)+0.05\,BCE_{presence}+\lambda L_{text}.
\end{aligned}
$$

这是本文提出的**类别原型版SigLIP辅助损失**，保留原论文的逐对Sigmoid机制，正负关系与归一化按当前分类任务调整。`λ=0.1`已用于首轮完整方案，其E0结果见第13节；用户要求先评估整套效果，再做`λ=0`等消融，图文项的独立收益尚待对照。权重w继续使用唯一训练来源的类别计数。温度和偏置应在训练集拟合或按当前1正4负的任务重新初始化，并检查图文项与CE的数值和梯度幅度；预训练中的大量负例偏置需要重新适配。

本项目micro-batch=2、梯度累积6。上述每图对5个固定文本的目标在每个micro-batch中已经包含全部类别。普通梯度累积会累积各微批次损失的梯度，批内图文匹配关系仍由各次前向决定。

### 12.3 接在哪一层、需要哪些权重

当前已加载的`timm/vit_base_patch16_siglip_384.v2_webli`是[图像编码器权重](https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli)，配套完整图文模型为[`timm/ViT-B-16-SigLIP2-384`](https://huggingface.co/timm/ViT-B-16-SigLIP2-384)。文本编码器、tokenizer及图文输出空间必须使用这一配套版本。文本准备已在独立环境实施：使用固定revision `369333c629e1ab4eb90806c8e13df3054c3c1e63`的完整模型与本地tokenizer，逐项确认162个图像塔权重一致后缓存5×768原型；共享训练环境保持原样。

官方OpenCLIP配置为768维、MAP视觉池化、`timm_proj=none`；本地timm的`num_classes=0`与该配置一致。用于对齐的图像表示应取**骨干原生MAP输出**，并保留其训练归一化。当前新建的五视图融合头在独立随机初始化后，需要通过训练形成自己的特征空间，因此首次图文辅助项接全局视图的原生输出；分类CE和存在性BCE继续接原五视图融合头。这样共享一次视觉前向，文本向量离线计算。

整图类别可能由小片藻体决定。首轮使用全局视图图文监督，局部裁剪继续由现有聚合头学习。逐局部视图添加类别文字监督，需要先检查对应区域是否保留该类别证据。若以后用多视图平均向量，需单独比较聚合方式，避免把所有裁剪都赋予相同存在性语义。

[SigLIP2第2节](https://arxiv.org/html/2502.14786v1)还包括captioning／定位decoder、局部到全局自蒸馏、masked prediction和数据筛选；decoder未随模型发布。当前优先复用已完成这些预训练的权重，先验证一项类别图文目标。完整预训练配方所需的区域描述、定位目标和计算预算要另行准备。

### 12.4 更适合先做的论文对照

| 论文 | 阅读后确认的核心机制 | 当前采用方式与条件 |
| --- | --- | --- |
| [LP++，CVPR 2024](https://arxiv.org/html/2404.02285v1) | 分类logit为`fᵀ(w_k+α_k t_k)`，每类学习图像分类权重与文本知识的混合；另有完整的MM优化和初始化推导 | 首选低成本语义诊断：在同一冻结原生视觉特征上比较普通线性头与图文混合头。若只借用混合公式并使用现有优化器，记录为LP++思路适配；原文few-shot实验与我们不均衡全量训练的设置分别说明 |
| [ProLIP／RLA，WACV 2026](https://arxiv.org/html/2410.05270v4) | ProLIP只训视觉投影，使用`CE+λ‖W−W₀‖²_F`；RLA在输出上加单位矩阵初始化的线性适配器，并约束其接近单位阵；两者固定文本原型 | 优先参考RLA，便于复用当前MAP输出与缓存。ProLIP表7直接验证了SigLIP ViT-B/16，在11个few-shot分类数据集上得到收益；我们需要另测水华形态、类别不均衡和跨日期变化 |
| [描述式分类，Menon与Vondrick](https://arxiv.org/html/2210.07183v2) | 把类别展开为可见属性，聚合图像与属性描述的相似度，并保留类别语境 | 用于设计“颗粒、条带、平展覆盖、密集团块”的描述；先用已有标签定义和训练图核对，保持文案可追溯 |
| [CLAP，CVPR 2024](https://arxiv.org/html/2312.12730v2) | 以文本原型初始化线性分类器，约束更新后原型的偏离，并自适应类别约束强度 | 作为原型微调备选。论文第6节指出样本增多时收益减弱；本项目2118个来源、最少类43个，采用前要与简单头部对照 |

这些论文支持“固定类别文本＋受约束的小规模适配”这条路线。论文数据集上的Accuracy变化保留原适用范围，本项目以验证Macro-F1、片状堆积Precision／Recall以及替换反光专家后的池覆盖判断效果。

### 12.5 具体实验顺序与实施状态

用户最终明确要求“先跑个全套的，以后有效果再尝试消融吧”。现按**完整图文方案优先**执行：SigLIP2五视图、五类固定文本、0.1类别图文Sigmoid辅助损失、原分类／存在性头，完成自己的E0→三专家→新监督矩阵→路由与完整验证。17:14已启动，实际配置、提交、检查结果与实时状态入口统一见[推进记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#siglip2完整图文方案2026-11-12)。此前纯视觉对照已停下并保留checkpoint。

本轮文本用于辅助训练。推理只接收图片，原分类头直接输出五类分数；不需要事先知道形态。若以后启用图文分类头，五类文本也会作为固定候选同时参与匹配，训练真值只负责提供监督。

完整方案有效后，再在匹配训练预算下消融图文项、文本模板和分类头。冻结特征上的普通线性头、LP++式混合头与RLA作为后续低成本候选，本轮尚未实施。上述论文是可复用方法来源，效果仍由本项目验证集确认。

继续逐来源报告验证变化；堆积类验证仅7个原图来源，候选应进一步核对其他seed及独立日期。三个专家更换后重建路由目标，当前队列没有打开最终测试。

## 13. SigLIP过拟合诊断与正则化配方（2026-11-12）

### 13.1 已确认的现象

原图E0存在明显的训练／验证差距，同时Macro-F1的骤降受到少数类放大。第28轮训练F1为98.08%、原图验证83.92%；第33轮训练98.81%、验证69.73%。这次验证下降14.19个百分点，其中13.46个百分点来自片状堆积，占94.88%；Accuracy同期下降1.66个百分点。旧ConvNeXtV2 E0也在第24轮达到训练F1 100%，最佳验证81.95%出现在第18轮，说明该泛化问题早已存在。

实际加载第28轮best和第35轮last，对362张验证图重新推理，每个模型重复前向的logit最大差值均为0。堆积类best为6/7正确、无假阳性，F1为92.31%；last为1/7正确，其余6张全部误判成片状，F1为25%。共有5张堆积图从正确转错，部分错误的片状概率约0.97。文本相似度支路也出现同方向变化，提示共享视觉表征或边界变化值得关注。配套权重匹配和预处理的数值检查均通过，验证图使用确定性变换。

专家训练原图2118张、47个日期，五类数量为715／629／229／43／502；验证362张、10个独立日期，数量为124／105／43／7／83。堆积训练图分布于8个日期，25张来自8月26日，另8张来自9月15日，两天合占76.74%；7张验证图来自4个未参与训练的日期。五视图和派生场景重复利用这些来源，新增独立日期信息仍需补采。

原配方只冻结2轮后微调93,520,128个骨干参数，分类头在第2轮的训练F1约44.82%。小样本与跨日期变化下，全量微调存在预训练特征偏移风险；[Kumar等的LP-FT研究](https://arxiv.org/abs/2202.10054)支持先适配头部、再缓和微调的方向。这里将其作为机制解释与实施依据，特征偏移的因果贡献仍需后续冻结骨干对照。

### 13.2 已有增强与损失细节

此前E0已使用水平／垂直翻转、±15°旋转和Gamma(0.8—1.2)，专家使用离线三强度场景与在线几何增强；Dropout0.2、DropPath0.1、标签平滑0.03、AdamW权重衰减0.05、骨干／头部分层学习率、余弦衰减与梯度累积均已存在。

发现加权损失与小批次的交互：原`CrossEntropyLoss(weight=..., reduction="mean")`按每个两图批次的目标权重和归一化，累积6次与一次12图批次不等价。按实际采样顺序统计，第1／28／33轮堆积类在未平滑目标项的权重系数占比约3.7%；这是目标系数统计，实际梯度还受特征、平滑和梯度裁剪影响。固定12个样本的数值复算也得到整批CE 2.13250、六个小批均值2.09056。新配方改为固定按样本数取均值，保留明确的全局类别加权目标。

第33轮文本项加权后约占总损失1.9%，训练／验证同时沿用类别标签。固定描述提供预训练语义，当前实现没有额外约束视觉权重保持接近初值；后续可用RLA或冻结骨干对照分析这一点。

逐图证据保存在R740旧运行根目录`classification-siglip-text-20261112/diagnostics/overfit-20261112/`，包含`report.json`及best／last验证预测JSONL。上述best和last对照分别固定为第28／35轮，后续训练的last另行保留。

### 13.3 本轮采用的组合

| 手段 | 本次设置与目的 |
| --- | --- |
| 温和RandAugment | E0每图2个操作、强度5/30，仅亮度、对比度、色彩与锐度；已有翻转／旋转继续使用。专家保留自身离线场景，避免再次扰动掩盖专长 |
| MixUp | α=0.2、50%概率，整张画布混合后生成五视图；分类、存在性及图文Sigmoid监督使用同一混合系数。参考[原论文](https://arxiv.org/abs/1710.09412)的图像与标签凸组合 |
| EMA | decay0.999，初期用`min(decay,(1+更新数)/(10+更新数))`；按成功的优化器更新计数，验证、最佳选择、专家初始化和部署使用EMA |
| 标签平滑 | 0.03→0.1，抑制过于集中的分类概率 |
| 缓和微调 | E0骨干／头部学习率5e-6／1e-4，冻结5轮；专家1e-6／2e-5、不冻结；各自预热3轮后余弦衰减 |
| 固定样本均值 | 权重为`N/(5*n_class)`；CE和图文项按批次样本数平均，保持梯度累积目标一致，软标签损失对应原始两组加权损失的凸组合 |

这里采用[RandAugment](https://arxiv.org/abs/1909.13719)的操作数／强度控制，操作集合按航拍形态任务缩小。截图中“稳定涨若干点”的说法不作为本项目收益预测。

SigLIP保留其预训练要求的mean／std=0.5／0.5；当前数据管道先按ImageNet归一化，网络内再做精确变换，已有数值测试覆盖。用本数据统计量直接替换会改变预训练输入分布，本轮保持配套预处理。CutMix可能移除决定整图类别的局部藻体，其面积标签需要另行核验；Focal会进一步强调难例，43张堆积图及可能的边界歧义需要先观察。模型已经使用GELU和Transformer注意力，本轮保持结构。

实现为R740提交`5e9e912`，已集成本地main；65项CPU回归通过，涵盖完整epoch恢复后原始权重、EMA、调度器和RNG逐项一致。真实3090完成batch2×累积6的五视图AMP更新，全部可训练参数梯度有限，峰值分配2.872GB；初始AMP缩放溢出的跳步被正确处理，EMA仅在实际更新后推进，EMA保存重载输出最大差值0。MixUp训练F1按混合标签计算，后续与旧版硬标签训练F1比较时注明这一差异。正式队列的启动、进度与输出路径统一见[推进记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#siglip2增强与正则化完整方案2026-11-12)。

该配方的E0完成后，已另做[失败场景与过拟合分析](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md)，包含同口径原图训练／验证复算、标注复核候选及类别权重与标签平滑交互。后续诊断与调整优先级以该报告为准；上表保留本次实际实施配置。

## 14. 两篇HAB模型迁移到现有任务的价值（2026-11-13）

本节评估《Seg the HAB: Language-Guided Geospatial Algae Bloom Reasoning and Segmentation》和《Harmful Cyanobacterial Bloom Detection using Deep Learning and Sentinel-2 Imagery》的模型能否迁入现有任务。本人随后明确范围：只看把模型拿来直接推理或用现有数据训练的价值，保持当前任务。当前分类目标按[11月13日的新标签](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)理解为五级视觉严重程度，分割采用背景及水华轻重标签；此前形态分类实验保留原标签版本。以下判断来自论文、公开代码和现有项目记录，尚未执行迁移实验。

### 14.1 Seg the HAB：有迁移可能，现成权重和输出定义尚不满足直接替换

这是NeurIPS 2025气候变化机器学习Workshop工作，提出ALGOS：输入卫星图像和自然语言问题，用RemoteCLIP视觉编码器、Vicuna-7B及SAM分割分支处理水华定位和严重程度判断。分割标签通过GeoSAM候选、正负点／区域框提示、交互修正与人工审核构建；严重程度标签来自CAML细胞浓度，作者参考WHO指导阈值细分为五档，边界为2×10⁴、10⁵、10⁶、10⁷ cells/mL。[论文](https://arxiv.org/html/2510.18751v2)

论文报告分割cIoU 0.6493、gIoU 0.5969；五级严重程度的平均绝对误差为1.365级。分割对照为LISA-7B和LISAT，严重程度对照为LLaVA-7B，正文未提供同数据下与常规纯视觉分割／有序分类模型的比较。正文也未明确列出HAB分割集规模及划分细节。作者报告使用8张80GB A100训练约6小时；截至本次读取，[项目页](https://patterson0128.github.io/hab.github.io/)仍把代码和数据标为“Coming Soon”。这些条件使完整复现的当前优先级较低。

直接迁移时，分类的五级细胞浓度与本项目五级视觉标签有不同定义，需要用现有标签重新适配；原论文的分割评测为藻／非藻二值输出，覆盖水华范围的能力可作为迁移候选，轻重分割还需额外适配训练。论文称RemoteCLIP处理Sentinel-2多光谱输入，但未明确交代输入通道适配与预处理，实际接入RGB还要核对实现。截至本次检索，作者项目页仍标注代码和数据Coming Soon，未找到可直接下载的HAB模型权重。因此判断为：保留拿到权重后的同任务对照候选，现阶段完整复现优先级低。是否改善本项目结果，需在现有数据、标签和划分下实测。

### 14.2 Sentinel-2检测论文：有现成权重，12通道输入阻止直接接入RGB

这是2025年IEEE JSTARS论文。核心流程是把Sentinel-3／CyAN的300米水华指数与Sentinel-2影像进行时空匹配，将输入与参考标签统一到20米网格，生成938,607对64×64图块、约18.6亿有效标注像素；用12通道DeepLabv3＋ResNet-18输出低、中、高三级逐像素风险图。三级对应CyAN数字指数0—99、100—199、200—253，并非本项目的五级视觉标签。[原文](https://elib.dlr.de/219745/1/Harmful_Cyanobacterial_Bloom_Detection_using_Deep_Learning_and_Sentinel-2_Imagery.pdf)；[作者代码](https://github.com/cschloer/hab_detection_s2)。

表I的类别平均Accuracy／Recall为86.27%，宏平均F1为71.22%，高风险Precision为46.13%。其中86.27%是表中三个类别指标的算术平均；引用时保留该口径。高风险Specificity为99.54%，与Precision有不同含义，工程评估应直接检查误报与漏报。参考标签由300米CyAN结果双线性插值生成；作者在结论中明确指出高分辨率可靠性仍需现场测量验证。该数据应按遥感算法生成的参考标签理解。

实读作者仓库后确认，`code/model.pt`已经提供；[functions.py](https://github.com/cschloer/hab_detection_s2/blob/main/code/functions.py)使用`smp.DeepLabV3(encoder_name="resnet18", encoder_weights=None, in_channels=12, classes=3)`加载，输入除以10000后按Sentinel-2波段统计量归一化；`run_model.py`显式断言12通道。论文中红光665nm和红边705nm最敏感。本项目RGB图像缺少红边及近红外等测量值，填零或重复RGB无法恢复这些观测。改成3通道并用本项目标签训练后可以作为普通DeepLabV3对照，但这需要改输入层、预处理和标签定义，迁移收益尚未测定。结合现有项目已经使用DeepLab系列分割架构的情况，本次判断为迁入优先级低。

### 14.3 现有任务上的判断

第二篇已有权重却存在12波段输入与风险标签的明确不匹配，现阶段不建议投入资源迁入。第一篇有潜在的水华表征和二值分割迁移价值，但权重尚未取得，RGB接入细节、视觉等级及轻重输出仍需适配，保留为低优先级对照候选。若取得可用权重，评估时直接使用现有验证集和标签，与当前模型比较分类Macro-F1、轻重分割IoU及推理成本。当前任务和数据范围保持本人已经确认的定义。

### 14.4 提取改进点接入现有模型

本人进一步询问能否利用论文的改进点。本次把原文机制、现有实现和本项目适配建议分开核对，范围保持现有RGB分类与分割任务。

| 原文机制 | 现有条件 | 本次判断 |
| --- | --- | --- |
| ALGOS用语言隐藏特征驱动SAM生成掩膜，沿用LISA／LISAT的SEG token与embedding-as-mask路线 | 分类已有固定类别文本与SigLIP图文辅助监督；分割主网络为MiT-B3＋DeepLabV3+，尚无该文本条件分支 | 分割中的文本语义监督有新增尝试空间；分类上的通用图文监督思路已覆盖。两种图文机制有不同的输出位置和训练目标 |
| ALGOS使用文本生成CE与BCE＋Dice的组合目标 | 实查当前分割代码及默认配置已有类别加权OHEM CE＋Focal＋Dice，三项默认系数均为1 | 现有实现已覆盖Dice、像素监督与难例处理，保持原有损失作为对照 |
| Sentinel-2论文按每个CyAN指数值的频率加权像素CE，权重为D(0)/D(v) | 当前标注提供离散类别，缺少原文使用的每像素连续指数；现有分割已支持按训练像素频率生成类别权重或加载冻结协议权重 | 原文比按类别加权更细，需要相应连续标签。按现有离散标签适配后，对应的通用类别重加权已经存在 |
| Sentinel-2论文使用12波段与DeepLabv3空间上下文 | 本项目为RGB，已有DeepLabV3+ | 空间上下文建模已覆盖，多光谱观测条件不适用于当前输入 |

可保留的低优先级候选是把第一篇的文本语义作用于现有分割特征：固定提供背景、轻度和重度水华的全部候选描述，将区域或像素特征与对应文本表征对齐，仍由图像预测原有类别，推理无需提前知道正确等级。这是本次从原文机制提出的轻量适配设想；原文实际使用7B语言模型与SAM，尚未验证该轻量替代的收益，也尚未实施。

第一篇的五级预测使用普通自回归文本CE，未提出专门的有序回归损失；第二篇的像素加权也需与其连续指数标签一起理解。后续若评估上述候选，保持原有数据、标签、模型主体及MAE路由，用单一辅助项消融观察分类或分割收益和推理成本，避免把通用技术或本次适配设想归为这两篇独有的创新。
