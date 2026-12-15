---
type: Experiment Record
title: 双头分割的详细训练配置、Loss、源码与v1.6六类评测
description: 实际800步双头的监督与半监督Loss、数据准备、训练和评测代码，附新旧标签6×6混淆矩阵；固定Student第200步的权重，在v1.6上的六类mIoU为65.33%
status: stable
tags: [cyanobacteria, segmentation, foreground, loss, reproducibility, source-code]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:45:58+08:00"
sources:
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-dual-head-config-code
    author: agent:jarvis
    title: 从实际源码、resolved配置、训练清单与复评结果整理，校验源码哈希、Python语法、矩阵总数和IoU
---

# 双头分割的详细训练配置、Loss、源码与v1.6六类评测

本文对应R740已经完成的**正确800步双头训练**，以及随后对v1.6标签的固定权重复评。源码提交为`53f163ba801845b7c0455995ccee4ba8cca47e65`。

**当前结果：双头Student第200步，四向翻转TTA，在v1.6同一43张验证图上六类mIoU为65.33%。** 六类包含水面0—4级与背景5。同一权重按旧v1.5标签为60.54%，本次提高4.80个百分点。

训练使用v1.5的217张训练人标、43张验证人标及919张未标图。v1.6是本次新冻结的标注版本，尚未用于重新训练。第200步时未标Loss权重仍为0，因此65.33%对应监督预热阶段保存的Student；从第201步起，未标KL才参与后续优化。

正文先说明实际配置和Loss，再列成绩与混淆矩阵；后半部分贴出模型、训练、数据准备和评测代码。标为“全文”的脚本完整保留，辅助代码按原文件提取完整函数或类，未用省略号替代函数体。执行依赖原仓库及锁定环境，模块间import仍由仓库提供。

快速定位：[训练配置](#1-实际训练配置) · [Loss公式](#2-loss到底怎么算) · [六类混淆矩阵](#6-六类混淆矩阵) · [模型与Loss代码](#9-模型和loss关键代码) · [训练代码](#10-训练代码) · [数据准备代码](#11-数据准备代码) · [评测代码](#12-本次评测代码全文)。

## 1. 实际训练配置

| 配置项 | 实际设置 |
| --- | --- |
| 机器／设备 | R740，RTX3090物理GPU1，单卡 |
| 骨干 | vit_base_patch14_reg4_dinov2.lvd142m，ViT-B/14，带4个register token |
| 骨干训练方式 | 全量微调，12个Transformer Block均参与，freeze_epochs=0 |
| 预训练与共同初值 | 官方dinov2_vitb14_reg4_pretrain.pth；加载dual-initialization.pth后重建EMA Teacher |
| 特征层 | 索引[2,5,8,11]，对应第3／6／9／12层输出 |
| 解码器 | 4层特征投影及逐级融合，decoder_channels=128，GroupNorm分8组，GELU |
| 双头 | 五级条件等级头5通道＋水面二值头1通道，两个头的Dropout2d均为0.1 |
| 整图输入 | 宽1024×高768，无裁剪；右／下replicate pad到1036×770，输出裁回原输入范围 |
| 标签 | 0无水华、1无明显水华、2轻度、3中度、4重度、5背景；255忽略；0级属于水面 |
| 人标划分 | v1.5冻结260张，217训练／43验证，按采集日期隔离 |
| 验证日期 | 2025-04-16：4张；2025-04-20：6张；2025-08-24：33张 |
| 未标训练图 | 全库1200−人标260=940；再去除验证日期21张，剩919张 |
| 训练batch | 每流物理16：16张人标＋16张未标，分支顺序执行；梯度累积1；尾批两流均为7 |
| 验证batch | 1，原图与四向TTA均逐图评估 |
| 总预算 | 800次成功优化器更新；每40次成功更新验证一次，共20个验证节点 |
| 优化器 | AdamW，betas=(0.9,0.999)，eps=1e-8，weight_decay=0.01 |
| 骨干峰值LR | 配置encoder_lr=5e-5乘unfrozen_encoder_lr_factor=0.2，实际1e-5 |
| 解码器及双头峰值LR | 5e-4 |
| LR调度 | 前60次成功更新线性Warmup，随后Cosine，完成800次更新后调度到0 |
| 梯度裁剪 | gradient_clip_val=0.0，本轮未启用 |
| EMA | alpha=min(1−1/(step+1),0.99)，step为此前成功更新数 |
| 监督Loss | 1.0×二值水面BCE＋1.0×加权SORD KL＋0.5×Batch Dice |
| 未标Loss | lambda_u×soft KL；Teacher温度0.8；固定水面ROI内保留最低熵55% |
| 未标权重 | 第1—200步为0；第201—400步余弦升至0.2；第401—800步固定0.2 |
| 人标增强 | 整图水平／垂直翻转，各自概率0.5 |
| 未标弱增强 | 整图水平／垂直翻转，各自概率0.5 |
| 未标强增强 | ColorJitter(0.25,0.25,0.20,hue=0)，20%概率5×5 GaussianBlur(sigma=0.5)，对齐CutMix |
| 本轮未启用的Loss | 区域KL、CSNP／相邻跨级损失、无标图的水面二值一致性Loss |
| 精度与算子 | 16-mixed，FlashAttention，训练时骨干梯度检查点 |
| 随机种子 | 42；模型和数据使用同一seed |
| 选模依据 | 完整图0—4级mIoU；Student／Teacher各保存原图和TTA best，六类mIoU另报 |

| 实际运行核对 | 结果 |
| --- | --- |
| 训练起止（北京时间） | 2026-11-27 04:57:32—06:19:56 |
| 成功更新／尝试更新／AMP跳步 | 800／801／1 |
| 训练耗时 | 82.39分钟 |
| 人标／未标累计曝光 | 12,699／12,699张次 |
| 峰值PyTorch分配／预留 | 11.21／11.70GiB |
| 模型参数量 | 87,567,878 |
| 验证次数 | 20，每40次成功更新一次 |
| 日志last_epoch | 21；epoch为验证区段编号，数据采样跨区段连续推进 |

训练采用按成功更新计数的手动优化。AMP溢出的1次尝试消耗了配对图片，但未推进LR、EMA或800步预算，最终补足800次成功更新。日志的21个epoch包含补足跳步的区段；采样器持续遍历919张未标图，每完整遍历为58个批次，验证后接续原位置。

`trainer.max_epochs=1600`是区段保护上限，实际停止条件是`successful_updates==800`。`SSLSordModule`基类中`epochs=40`的默认值没有作为这轮停止条件。`FullFramePixels`传给父类的`crop_size=512`也未触发裁剪：它把父类`training`设为False，再自行执行整图翻转。

## 2. Loss到底怎么算

设五级logit为 $g_0,\ldots,g_4$，水面logit为 $a$：

$$
s_k=\operatorname{softmax}(g)_k,\qquad w=\sigma(a)
$$

六类联合概率为：

$$
P(y=k)=w\,s_k\quad(k=0,\ldots,4),\qquad P(y=5)=1-w
$$

背景5参与水面／背景判断。SORD（让相邻等级共享概率的有序软标签）和Dice（区域重叠损失）使用水面0—4级。总Loss为：

$$
L=L_{\mathrm{BCE}}+L_{\mathrm{SORD}}+0.5L_{\mathrm{Dice}}
+\lambda_u(t)L_{\mathrm{U\text{-}KL}}
$$

BCE是二值交叉熵；KL衡量两组概率分布的差异。四项分别在自身有效像素或类别上归一化后相加。

### 2.1 有标注水面／背景BCE

目标为 $\mathbf{1}[y<5]$，所有非255像素参与，系数1.0，不采用类别权重。代码从六类联合logit计算：

$$
a'=\operatorname{logsumexp}(z_0,\ldots,z_4)-z_5
$$

双头结构中 $z_k=\log s_k+\log w$、$z_5=\log(1-w)$，因此 $a'=a$，直接监督水面头。0级清水的二值目标同样为水面1。

### 2.2 SORD：五级软标签KL

真实水面等级为 $y$ 时，软目标为：

$$
q_y(k)=\frac{\exp(-(k-y)^2/T)}{\sum_{j=0}^{4}\exp(-(j-y)^2/T)},\qquad T=1
$$

逐像素损失为 $\operatorname{KL}(q_y\|s)$。背景5和忽略255均被屏蔽；类别标量权重只改变像素贡献，不改变软目标分布。按有效水面像素的权重和归一化。

训练水面像素数及实际权重为：

| 等级 | 训练水面像素数 | 实际SORD类别权重 |
| --- | --- | --- |
| 0 | 37,494,706 | 0.91384768 |
| 1 | 40,456,509 | 0.89664227 |
| 2 | 39,175,836 | 0.90388197 |
| 3 | 21,790,222 | 1.04664862 |
| 4 | 12,464,219 | 1.20351100 |

生成顺序是：先算逆频率平方根并截断，再按均值归一化，再开根号平滑并限制最大3.0：

```python
counts = torch.tensor(train_water_counts, dtype=torch.float32)
water = (counts.sum() / (5 * counts)).sqrt().clamp(0.3, 5)
water = (water / water.mean()).pow(0.5).clamp_max(3.0)
weights = torch.cat((water, torch.ones(1)))
```

因此这轮仍有温和类别加权。第六个权重1.0保留六类接口，背景不进入SORD。以上权重由v1.5的217张训练标签计算；本轮v1.6仅复评，没有重算训练权重或重新优化模型。

### 2.3 0.5×Batch Dice

Dice按整个batch及空间维度 $(N,H,W)$ 聚合，随后对该batch真值中出现的水面类别平均：

$$
L_{\mathrm{Dice}}=\operatorname{mean}_{k:\operatorname{support}(k)>0}
\left[1-\frac{2\sum p_k t_k+\epsilon}{\sum p_k+\sum t_k+\epsilon}\right],
\qquad\epsilon=10^{-6}
$$

这是Batch级Dice。缺失等级不加入类别平均；背景与255不加入五级Dice；不逐图算Dice再平均。

### 2.4 未标图：固定水面ROI、低熵筛选、soft KL

Teacher采用EMA（模型参数滑动平均），只做前向推理。在未标弱增强图上，用温度0.8锐化Teacher的条件五级分布：

$$
q=\operatorname{softmax}(z^{teacher}_{0:5}/0.8)
$$

水面ROI来自冻结的上游v1.2基线区域ID大于0的位置；这里的“区域ID0”与“严重程度0级”属于不同编码。ROI不读取验证日的人标等级，也不随当前Teacher水面头改变。

在一个batch的全部ROI像素中，按熵 $-\sum q_k\log q_k$ 排序，保留最低的55%，数量取ceil。强增强图、软伪标签、ROI和低熵掩码同步CutMix，保持对应。学生的五级logit不除以0.8：

$$
L_{\mathrm{U\text{-}KL}}
=\frac{\sum_{i\in ROI\cap LowEntropy}\operatorname{KL}(q_i\|s_i^{student})}
{|ROI\cap LowEntropy|}
$$

没有额外的温度平方系数，也没有无监督类别标量权重。本轮未标Loss约束五级条件分布；水面二值头由有标注BCE直接监督。

| 成功更新步数t | 未标Loss系数 |
| --- | --- |
| 1—200 | 0 |
| 201—400 | 0.2×[1−cos(π×(t−200)/200)]/2 |
| 401—800 | 0.2 |

第200步最佳Student保存于监督预热结束时。从第201步起，未标soft KL才产生梯度；权重为0时仍生成Teacher伪标签、强增强及诊断统计。

EMA传入的`step`为此前成功更新数：第1次系数0、第2次0.5、第3次约0.6667，第100次达到0.99。Teacher浮点参数与buffer做滑动平均，非浮点buffer直接复制，始终保持eval模式。

## 3. 实际调用关系

`DinoV2ForegroundNet`输出六类联合logit；`ForegroundSSLModule.supervised_loss`调用`foreground_ordinal_loss`，其中水面BCE与`ordinal_loss(..., "sord", dice_weight=0.5)`相加。`SSLSordModule.training_step`负责两路反向传播、AdamW、EMA和调度；子类管理800次成功更新与配对采样计数。

基类为兼容六类存储会设置通用`semantic_objective`字段；实际Loss由子类`supervised_loss`覆盖，以上调用才是训练路径。区域KL函数虽在仓库中，本轮双头路径未调用。

双头解码先判断水面概率≥0.5，再取五级argmax；它与flat模型直接六通道argmax的规则不同，本次复评沿用双头原规则。

## 4. 数据准备与v1.6快照

| 原图尺寸（宽×高） | 全库1200张 | v1.6已标注260张 |
| --- | --- | --- |
| 4032×3024 | 1180 | 246 |
| 4000×3000 | 20 | 14 |

两种原尺寸均为4∶3，每边相差0.8%，像素数相差约1.61%。标注原件保留原尺寸分区PNG和区域等级，冻结时映射为0—5级语义PNG，未赋级位置为255；本批260张的忽略像素为0。

v1.6按2026-11-27 15:26:44（北京时间）的在线v1.5一致性备份生成，线上仍在v1.5编辑。相对v1.5发布快照，47张有新保存、46张等级像素改变：原43张重标队列内34张、队列外12张。全260张均逐图比对。

快照保留原尺寸数据库和260张原尺寸语义PNG；另有1024×768训练派生数据，RGB双线性缩放、掩码最近邻缩放，无裁剪。2048×1536附加导出未执行，训练分辨率未随快照升级改变。

按最新save或import事件核对实际作者，可信账号为qirz／kongxingyu／tangshaokun；任务归属单独记录。本批260张全部complete，杜实际保存来源0。旧v1.5训练快照、权重和成绩保留原口径。

原Fold0验证图ID完整列为：

```python
validation_ids = [38, 39, 41, 42, 84, 86, 87, 89, 90, 92, 251, 252, 253, 254, 255, 257, 258, 259, 260, 261, 263, 264, 265, 266, 269, 272, 274, 275, 276, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 290, 293, 296, 299]
```

## 5. 固定双头权重的六类评测

使用`dual/best_student_fold0.pth`，第200步，按旧v1.5完整图五级mIoU选定。43张输入RGB文件哈希逐张相同，同一组模型预测分别对照v1.5与v1.6标签。

四向TTA对原图、水平翻转、垂直翻转、双向翻转的六类联合概率还原并求平均，再进行双头门控解码。16-mixed、inference_mode、eval模式、逐图batch1均沿用原验证流程；本次没有优化器更新。

| 标签 | 解码 | 六类mIoU（含背景） | 完整图五级mIoU | 水面内等级mIoU |
| --- | --- | --- | --- | --- |
| v1.5 | 原图 | 57.94% | 50.85% | 51.29% |
| v1.5 | 四向TTA | 60.54% | 53.97% | 54.44% |
| v1.6 | 原图 | 63.24% | 57.15% | 57.64% |
| v1.6 | 四向TTA | 65.33% | 59.66% | 60.19% |

六类mIoU先合并全43张的6×6混淆矩阵，再对六类IoU平均：

$$
IoU_k=\frac{C_{kk}}{\sum_jC_{kj}+\sum_iC_{ik}-C_{kk}},
\qquad mIoU_6=\frac16\sum_{k=0}^{5}IoU_k
$$

本批六类union均非零。背景5参与，255忽略。完整图五级mIoU取同一6×6矩阵中0—4级IoU平均，仍计入背景误报与水面漏检。水面内等级mIoU仅在真值水面上评价五级argmax，屏蔽前景门控影响。

TTA六类mIoU增加4.80个百分点，原图增加5.30个百分点。权重固定，分数变化来自标签更新。该验证集曾用于选优和看预测后复核，本轮是固定权重重评分，后续泛化继续按独立日期评价。

| 等级 | 旧IoU | 新IoU | IoU变化（百分点） | 旧Precision | 新Precision | 新Recall |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 61.03% | 56.18% | -4.86 | 66.07% | 62.04% | 85.60% |
| 1 | 70.84% | 74.32% | +3.48 | 87.55% | 94.36% | 77.77% |
| 2 | 65.37% | 69.08% | +3.71 | 86.69% | 80.57% | 82.89% |
| 3 | 24.86% | 47.87% | +23.01 | 27.49% | 60.48% | 69.66% |
| 4 | 47.75% | 50.85% | +3.10 | 87.87% | 74.27% | 61.72% |
| 背景5 | 93.38% | 93.71% | +0.34 | 96.83% | 97.19% | 96.32% |

3级IoU从24.86%升至47.87%，Precision从27.49%升至60.48%。两版评分的3级预测量同为7,933,050像素，真阳性从2,180,948变为4,797,858。

旧标签的原图与TTA混淆矩阵均逐像素复现原训练第200步记录，误差0。另从86张保存的预测PNG独立用NumPy重算新标签矩阵，六类mIoU逐值一致。复评耗时14.34秒。

## 6. 六类混淆矩阵

以下为**Student第200步、四向TTA**结果。行是真值，列是预测；单位为1024×768评估网格像素，43张合计33,816,576个有效像素。原图解码矩阵也保存在评测JSON中。

### v1.5：原始像素数

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 | 真实像素合计 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 964,894 | 52,339 | 42,448 | 3,959 | 22 | 21,622 | 1,085,284 |
| 1 | 488,490 | 4,243,326 | 613,640 | 10,247 | 407 | 30,675 | 5,386,785 |
| 2 | 1,225 | 535,825 | 10,109,516 | 3,109,360 | 127,932 | 27,551 | 13,911,409 |
| 3 | 6 | 1,900 | 596,752 | 2,180,948 | 225,704 | 15,524 | 3,020,834 |
| 4 | 0 | 0 | 268,597 | 2,577,021 | 3,024,865 | 46,514 | 5,916,997 |
| 背景5 | 5,899 | 13,254 | 31,050 | 51,515 | 63,517 | 4,330,032 | 4,495,267 |
| 预测像素合计 | 1,460,514 | 4,846,644 | 11,662,003 | 7,933,050 | 3,442,447 | 4,471,918 | 33,816,576 |

### v1.5：按行归一化（%）

每行表示某个真实等级被预测成哪些等级；对角线为该等级Recall。

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 88.91 | 4.82 | 3.91 | 0.36 | 0.00 | 1.99 |
| 1 | 9.07 | 78.77 | 11.39 | 0.19 | 0.01 | 0.57 |
| 2 | 0.01 | 3.85 | 72.67 | 22.35 | 0.92 | 0.20 |
| 3 | 0.00 | 0.06 | 19.75 | 72.20 | 7.47 | 0.51 |
| 4 | 0.00 | 0.00 | 4.54 | 43.55 | 51.12 | 0.79 |
| 背景5 | 0.13 | 0.29 | 0.69 | 1.15 | 1.41 | 96.32 |

### v1.5：按列归一化（%）

每列表示某个预测等级由哪些真实等级组成；对角线为该等级Precision。

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 66.07 | 1.08 | 0.36 | 0.05 | 0.00 | 0.48 |
| 1 | 33.45 | 87.55 | 5.26 | 0.13 | 0.01 | 0.69 |
| 2 | 0.08 | 11.06 | 86.69 | 39.20 | 3.72 | 0.62 |
| 3 | 0.00 | 0.04 | 5.12 | 27.49 | 6.56 | 0.35 |
| 4 | 0.00 | 0.00 | 2.30 | 32.48 | 87.87 | 1.04 |
| 背景5 | 0.40 | 0.27 | 0.27 | 0.65 | 1.85 | 96.83 |

### v1.6：原始像素数

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 | 真实像素合计 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 906,146 | 26,075 | 78,650 | 26,187 | 37 | 21,492 | 1,058,587 |
| 1 | 528,632 | 4,573,463 | 739,268 | 9,549 | 338 | 29,490 | 5,880,740 |
| 2 | 19,331 | 230,137 | 9,395,941 | 1,630,178 | 38,714 | 20,939 | 11,335,240 |
| 3 | 506 | 3,715 | 1,261,768 | 4,797,858 | 784,705 | 39,073 | 6,887,625 |
| 4 | 0 | 0 | 155,563 | 1,415,238 | 2,556,607 | 14,590 | 4,141,998 |
| 背景5 | 5,899 | 13,254 | 30,813 | 54,040 | 62,046 | 4,346,334 | 4,512,386 |
| 预测像素合计 | 1,460,514 | 4,846,644 | 11,662,003 | 7,933,050 | 3,442,447 | 4,471,918 | 33,816,576 |

### v1.6：按行归一化（%）

每行表示某个真实等级被预测成哪些等级；对角线为该等级Recall。

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 85.60 | 2.46 | 7.43 | 2.47 | 0.00 | 2.03 |
| 1 | 8.99 | 77.77 | 12.57 | 0.16 | 0.01 | 0.50 |
| 2 | 0.17 | 2.03 | 82.89 | 14.38 | 0.34 | 0.18 |
| 3 | 0.01 | 0.05 | 18.32 | 69.66 | 11.39 | 0.57 |
| 4 | 0.00 | 0.00 | 3.76 | 34.17 | 61.72 | 0.35 |
| 背景5 | 0.13 | 0.29 | 0.68 | 1.20 | 1.38 | 96.32 |

### v1.6：按列归一化（%）

每列表示某个预测等级由哪些真实等级组成；对角线为该等级Precision。

| 真实 / 预测 | 0 | 1 | 2 | 3 | 4 | 背景5 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 62.04 | 0.54 | 0.67 | 0.33 | 0.00 | 0.48 |
| 1 | 36.19 | 94.36 | 6.34 | 0.12 | 0.01 | 0.66 |
| 2 | 1.32 | 4.75 | 80.57 | 20.55 | 1.12 | 0.47 |
| 3 | 0.03 | 0.08 | 10.82 | 60.48 | 22.79 | 0.87 |
| 4 | 0.00 | 0.00 | 1.33 | 17.84 | 74.27 | 0.33 |
| 背景5 | 0.40 | 0.27 | 0.26 | 0.68 | 1.80 | 97.19 |

## 7. 复现命令、环境与产物

### 7.1 相同v1.5数据上的双头重训命令

使用新输出目录保留既有运行。命令复用原v1.5数据及共同初值，仅训练双头模型；v1.6尚未重训。

```bash
cd /home/tsk/projects/cyanobacteria_mae
export CUDA_VISIBLE_DEVICES='1'
export PYTHONPATH='/home/tsk/projects/cyanobacteria_mae/src'
export UV_PROJECT_ENVIRONMENT='/home/tsk/projects/cyanobacteria_mae/.venv'
export CYANO_FOREGROUND_DATASET='/data1/tsk/cyanobacteria_mae/segmentation-v15-20261126/snapshot-20261126T080606/dataset'
export CYANO_FOREGROUND_UNLABELLED='/data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-ssl-20261126/unlabeled'
export CYANO_FOREGROUND_PLAN='/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/plan.json'
export CYANO_DINOV2_WEIGHTS='/data1/tsk/cyanobacteria_mae/auto-annotation-pilot-20261120/cached-dino/dinov2_vitb14_reg4_pretrain.pth'
export OMP_NUM_THREADS='4'
export MKL_NUM_THREADS='4'
DUAL_REPRO_OUT=$(mktemp -d /data1/tsk/cyanobacteria_mae/dual-800-repro-XXXXXXXX)
/home/tsk/.local/bin/uv run --no-sync --group dev cyanobacteria-train \
  experiment=foreground_ssl model.net.mode=dual \
  init_weights=/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/dual-initialization.pth \
  model.steps=800 model.validation_every=40 model.lr_warmup_steps=60 \
  model.ssl_warmup_steps=200 model.ssl_rampup_steps=200 \
  hydra.run.dir="$DUAL_REPRO_OUT"
```

### 7.2 固定第200步权重的v1.6评测命令

```bash
cd /home/tsk/projects/cyanobacteria_mae
DUAL_EVAL_OUT=$(mktemp -d /data1/tsk/cyanobacteria_mae/dual-v16-eval-repro-XXXXXXXX)
cp /data1/tsk/cyanobacteria_mae/segmentation-v16-dual-reeval-20261127/evaluate.py "$DUAL_EVAL_OUT/evaluate.py"
CUDA_VISIBLE_DEVICES=1 \
PYTHONPATH=/home/tsk/projects/cyanobacteria_mae/src \
OMP_NUM_THREADS=4 MKL_NUM_THREADS=4 \
CUBLAS_WORKSPACE_CONFIG=:4096:8 \
/home/tsk/projects/cyanobacteria_mae/.venv/bin/python -u "$DUAL_EVAL_OUT/evaluate.py"
```

### 7.3 实际依赖版本

| 依赖 | 版本 |
| --- | --- |
| Pillow | 11.3.0 |
| hydra-core | 1.3.2 |
| lightning | 2.5.6 |
| numpy | 1.26.4 |
| omegaconf | 2.3.1 |
| timm | 1.0.28 |
| torch | 2.5.1+cu121 |
| torchvision | 0.20.1+cu121 |

### 7.4 权重、数据及结果位置

| 对象 | R740路径 |
| --- | --- |
| 源码 | `/home/tsk/projects/cyanobacteria_mae` |
| 双头训练 | `/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-800-v15-20261127/dual/` |
| 评测权重 | `/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-800-v15-20261127/dual/best_student_fold0.pth` |
| 权重SHA256 | `7a217f09ff42a9b92960492d68d096fe041105ab67b23bda9cba130f27ebd3cd` |
| 共同初值 | `/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/dual-initialization.pth` |
| 固定划分 | `/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/plan.json` |
| 原训练标签 | `/data1/tsk/cyanobacteria_mae/segmentation-v15-20261126/snapshot-20261126T080606/dataset` |
| 未标图与ROI | `/data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-ssl-20261126/unlabeled` |
| v1.6快照 | `/data1/tsk/cyanobacteria_mae/segmentation-v16-20261127/snapshot-20261127T072644` |
| 原尺寸标签 | `/data1/tsk/cyanobacteria_mae/segmentation-v16-20261127/snapshot-20261127T072644/native-masks` |
| 固定双头复评 | `/data1/tsk/cyanobacteria_mae/segmentation-v16-dual-reeval-20261127` |

训练目录的`run_manifest.json`、`metrics.csv`、`validation.jsonl`保留计数与20次验证；四份`best_*_fold0.pth`用于推理，`checkpoints/last.ckpt`保留续训状态。评测目录`results.json`含全部指标、原图／TTA矩阵与日期拆分，`verification.json`含独立核验，`predictions/raw/`与`predictions/tta/`各43张。

快照`annotation-changes.json`记录全260张差异；`reference_model_predictions/`保留此前五级DINOv2第240步的43张预测及当时对比图，与这次双头预测分别保留模型来源。

## 8. 实际resolved配置全文

### 8.1 双头训练最终配置

来源：`/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-800-v15-20261127/dual-resolved-config.yaml`。

全文：

```yaml
task_name: segmentation_foreground_ssl
seed: 42
monitor: selection/miou
early_stop_patience: 15
scene: null
ckpt_path: null
init_weights: /data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/dual-initialization.pth
allow_batch_size_change_on_resume: false
data:
  _target_: cyanobacteria_mae.data.foreground_ssl_annotation.ForegroundSSLDataModule
  dataset_root: /data1/tsk/cyanobacteria_mae/segmentation-v15-20261126/snapshot-20261126T080606/dataset
  unlabelled_root: /data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-ssl-20261126/unlabeled
  plan_path: /data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/plan.json
  batch_size: 16
  num_workers: 4
  seed: 42
  weight_power: 0.5
  weight_cap: 3.0
  total_steps: 800
  validation_every: 40
  accumulation: 1
model:
  _target_: cyanobacteria_mae.models.foreground_ssl_module.ForegroundSSLModule
  net:
    _target_: cyanobacteria_mae.models.components.dinov2_segmentation.DinoV2ForegroundNet
    mode: dual
    pretrained_path: /data1/tsk/cyanobacteria_mae/auto-annotation-pilot-20261120/cached-dino/dinov2_vitb14_reg4_pretrain.pth
    pretrained: true
    model_name: vit_base_patch14_reg4_dinov2.lvd142m
    decoder_channels: 128
    feature_indices:
    - 2
    - 5
    - 8
    - 11
    checkpointing: true
  semi_supervised: true
  steps: 800
  validation_every: 40
  lr_warmup_steps: 60
  accumulation: 1
  lambda_u_max: 0.2
  keep_ratio: 0.55
  temp: 0.8
  ema_decay: 0.99
  ssl_warmup_steps: 200
  ssl_rampup_steps: 200
  tta: true
  output_dir: null
  fold: 0
  encoder_lr: 5.0e-05
  head_lr: 0.0005
  weight_decay: 0.01
  unfrozen_encoder_lr_factor: 0.2
  freeze_epochs: 0
callbacks:
  model_checkpoint:
    _target_: lightning.pytorch.callbacks.ModelCheckpoint
    dirpath: None/checkpoints
    save_top_k: 0
    save_last: true
    save_weights_only: false
    enable_version_counter: false
    save_on_train_epoch_end: true
logger:
  csv:
    _target_: lightning.pytorch.loggers.CSVLogger
    save_dir: null
    name: csv
  tensorboard:
    _target_: lightning.pytorch.loggers.TensorBoardLogger
    save_dir: null
    name: tensorboard
    default_hp_metric: false
trainer:
  _target_: lightning.pytorch.Trainer
  default_root_dir: null
  accelerator: gpu
  devices: 1
  precision: 16-mixed
  max_epochs: 1600
  accumulate_grad_batches: 1
  gradient_clip_val: 0.0
  gradient_clip_algorithm: norm
  check_val_every_n_epoch: 1
  val_check_interval: 1.0
  num_sanity_val_steps: 0
  deterministic: warn
  benchmark: false
  use_distributed_sampler: false
  log_every_n_steps: 20
  enable_progress_bar: false
  enable_model_summary: false
  reload_dataloaders_every_n_epochs: 1
paths:
  root_dir: /home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-foreground-ssl
  asset_dir: /home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-foreground-ssl
  data_dir: /home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-foreground-ssl/data
  log_dir: /home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-foreground-ssl/logs
  output_dir: null
```

## 9. 模型和Loss关键代码

### 9.1 DINOv2骨干、多尺度解码器与双头联合分布

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/components/dinov2_segmentation.py`。

全文：

```python
# DINOv2 dense features with a learned four-scale convolutional decoder.
from __future__ import annotations

from pathlib import Path

import timm
import torch
from timm.models.vision_transformer import checkpoint_filter_fn
from torch import nn
from torch.nn import functional as F


class DinoV2SegmentationNet(nn.Module):
    def __init__(
        self,
        pretrained_path="",
        pretrained=True,
        classes=5,
        decoder_channels=128,
        feature_indices=(2, 5, 8, 11),
        checkpointing=True,
        encoder=None,
        model_name="vit_base_patch14_dinov2.lvd142m",
    ):
        super().__init__()
        if classes not in (5, 6) or decoder_channels < 8 or decoder_channels % 8:
            raise ValueError("Expected five or six classes and decoder channels divisible by eight")
        if len(feature_indices) != 4 or len(set(feature_indices)) != 4:
            raise ValueError("The decoder requires four distinct backbone layers")
        self.encoder = (
            encoder
            if encoder is not None
            else timm.create_model(
                model_name,
                pretrained=False,
                num_classes=0,
                dynamic_img_size=True,
            )
        )
        self.feature_indices = tuple(feature_indices)
        self.patch_size = tuple(self.encoder.patch_embed.patch_size)
        if min(feature_indices) < 0 or max(feature_indices) >= len(self.encoder.blocks):
            raise ValueError("Feature indices exceed encoder depth")
        if pretrained:
            path = Path(pretrained_path).expanduser()
            if not path.is_file():
                raise FileNotFoundError("Provide a local official DINOv2 backbone checkpoint")
            state = torch.load(path, map_location="cpu", weights_only=True)
            self.encoder.load_state_dict(checkpoint_filter_fn(state, self.encoder), strict=True)
        self.encoder.set_grad_checkpointing(checkpointing)
        channels = self.encoder.num_features

        def block(inputs, kernel):
            return nn.Sequential(
                nn.Conv2d(inputs, decoder_channels, kernel, padding=kernel // 2, bias=False),
                nn.GroupNorm(8, decoder_channels),
                nn.GELU(),
            )

        self.projections = nn.ModuleList(block(channels, 1) for _ in range(4))
        self.refinements = nn.ModuleList(block(decoder_channels, 3) for _ in range(4))
        self.head = nn.Sequential(nn.Dropout2d(0.1), nn.Conv2d(decoder_channels, classes, 1))

    def forward_features(self, images):
        if images.ndim != 4 or images.shape[1] != 3:
            raise ValueError("Expected normalized RGB images [N,3,H,W]")
        height, width = images.shape[-2:]
        py, px = self.patch_size
        padded = F.pad(images, (0, (-width) % px, 0, (-height) % py), mode="replicate")
        features = self.encoder.forward_intermediates(
            padded,
            indices=list(self.feature_indices),
            norm=True,
            intermediates_only=True,
            output_fmt="NCHW",
        )
        levels = []
        for index, (feature, projection) in enumerate(zip(features, self.projections)):
            value = projection(feature)
            if index < 2:
                value = F.interpolate(
                    value, scale_factor=4 // (index + 1), mode="bilinear", align_corners=False
                )
            elif index == 3:
                value = F.avg_pool2d(value, 2, ceil_mode=True, count_include_pad=False)
            levels.append(value)
        fused = None
        for index in range(3, -1, -1):
            value = levels[index]
            if fused is not None:
                value = value + F.interpolate(
                    fused, size=value.shape[-2:], mode="bilinear", align_corners=False
                )
            fused = self.refinements[index](value)
        return fused, padded.shape[-2:], (height, width)

    def forward(self, images):
        fused, padded_size, (height, width) = self.forward_features(images)
        logits = F.interpolate(self.head(fused), size=padded_size, mode="bilinear", align_corners=False)
        return logits[..., :height, :width]


class DinoV2ForegroundNet(DinoV2SegmentationNet):
    """Six nominal logits, or a binary water head plus five conditional grade logits.

    Both modes return six joint logits in order grades0..4, background5.
    Background is never included in the ordered grade axis.
    """

    def __init__(self, mode="flat", **kwargs):
        if mode not in ("flat", "dual"):
            raise ValueError("Expected flat or dual foreground prediction")
        super().__init__(classes=6 if mode == "flat" else 5, **kwargs)
        self.mode = mode
        if mode == "dual":
            channels = self.head[-1].in_channels
            self.water_head = nn.Sequential(nn.Dropout2d(0.1), nn.Conv2d(channels, 1, 1))

    def forward(self, images):
        fused, padded_size, (height, width) = self.forward_features(images)

        def restore(head):
            value = F.interpolate(head(fused), size=padded_size, mode="bilinear", align_corners=False)
            return value[..., :height, :width]

        grades = restore(self.head)
        if self.mode == "flat":
            return grades
        water = restore(self.water_head).float()
        joint_water = grades.float().log_softmax(1) + F.logsigmoid(water)
        return torch.cat((joint_water, F.logsigmoid(-water)), dim=1)
```

### 9.2 Batch Dice与SORD KL

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/components/ordinal_segmentation.py`。

present_class_dice，原文件第61—72行，完整函数／类：

```python
def present_class_dice(probabilities, masks):
    classes = probabilities.shape[1]
    valid = masks < classes
    if not valid.any():
        return probabilities.sum() * 0
    safe = masks.masked_fill(~valid, 0)
    target = F.one_hot(safe, classes).permute(0, 3, 1, 2).float() * valid[:, None]
    probabilities = probabilities * valid[:, None]
    dims = (0, 2, 3)
    support = target.sum(dims)
    dice = 1 - (2 * (probabilities * target).sum(dims) + 1e-6) / (probabilities.sum(dims) + support + 1e-6)
    return dice[support > 0].mean()
```

sord_pixel_loss，原文件第75—93行，完整函数／类：

```python
def sord_pixel_loss(logits, masks, weights, temperature=1.0):
    """Weighted KL(q_y || p), q_y(k) proportional to exp(-(k-y)^2 / T).

    SORD: Diaz and Marathe, CVPR2019, Eq1. True-class scalar weights preserve
    the soft target distribution. CE(q,p) has the same gradient, offset by H(q).
    Only the five water grades participate; stored background5 and ignore255 do not.
    """
    if logits.shape[1] != 5 or temperature <= 0:
        raise ValueError("SORD requires five water logits and a positive temperature")
    valid = masks < 5
    if not valid.any():
        return logits.sum() * 0
    safe = masks.masked_fill(~valid, 0)
    ranks = torch.arange(5, device=logits.device, dtype=torch.float32)
    targets = (-(ranks[:, None] - ranks[None]).square() / temperature).softmax(1)
    soft_targets = targets[safe].permute(0, 3, 1, 2)
    loss = F.kl_div(logits.float().log_softmax(1), soft_targets, reduction="none").sum(1)
    weight = weights[safe] * valid
    return (loss * weight).sum() / weight.sum()
```

### 9.3 有序Loss分发及六类指标

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/semantic_segmentation_module.py`。

ordinal_loss，原文件第54—76行，完整函数／类：

```python
def ordinal_loss(logits, masks, weights, objective, dice_weight=0.5, cdf_weight=1.0, contact_weight=0.1, sord_temperature=1.0):
    if objective == "corn":
        probabilities = semantic_probabilities(logits, objective)
        return corn_pixel_loss(logits, masks, weights) + dice_weight * present_class_dice(
            probabilities, masks
        )
    if objective in {"sord", "emd"}:
        if logits.shape[1] != 5:
            raise ValueError("SORD/EMD require five water logits; mask background5 to ignore255")
        probabilities = logits.float().softmax(1)
        primary = (sord_pixel_loss(logits, masks, weights, sord_temperature) if objective == "sord"
                   else squared_cdf_loss(probabilities, masks, weights))
        return primary + dice_weight * present_class_dice(probabilities, masks)
    # Keep the established six-class CE+Dice baseline exactly unchanged.
    loss = semantic_loss(logits, masks, weights, dice_weight)
    water = logits[:, :5].float().softmax(1)
    if objective == "cdf":
        loss = loss + cdf_weight * squared_cdf_loss(water, masks, weights)
    elif objective == "contact":
        loss = loss + contact_weight * contact_surface_loss(water, masks)
    elif objective != "ce_dice":
        raise ValueError("Unknown semantic objective")
    return loss
```

semantic_metrics，原文件第40—51行，完整函数／类：

```python
def semantic_metrics(matrix):
    m = matrix.double()
    union = m.sum(0) + m.sum(1) - m.diag()
    present = union > 0
    iou = m.diag() / union.clamp_min(1)
    values = {
        f"miou_{len(iou)}": iou[present].mean().item(),
        "miou_water_0_4": iou[:5][present[:5]].mean().item(),
        "pixel_accuracy": (m.diag().sum() / m.sum().clamp_min(1)).item(),
    }
    values.update({f"iou_{k}": value.item() for k, value in enumerate(iou)})
    return values
```

`ordinal_loss`在双头路径使用`sord`分支；背景在调用前屏蔽为255。其余分支是通用函数的兼容路径，本次未执行。

## 10. 训练代码

### 10.1 双头模块全文：监督Loss、800步预算、验证与best保存

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/foreground_ssl_module.py`。

全文：

```python
"""Nominal foreground and five ordered water grades share the established SSL loop."""
from __future__ import annotations

import copy
import math

import torch
from torch.nn import functional as F

from cyanobacteria_mae.models.segmentation_module import SegmentationModule
from cyanobacteria_mae.models.semantic_segmentation_module import ordinal_loss, semantic_metrics
from cyanobacteria_mae.models.ssl_sord_module import SSLSordModule, masked_soft_kl, water_metrics


def foreground_ordinal_loss(logits, masks, weights):
    """Background is a binary target, never ordinal rank5. Grade0 is water."""
    valid = masks != 255
    if ((masks[valid] < 0) | (masks[valid] > 5)).any() or logits.shape[1] != 6:
        raise ValueError("Expected six nominal logits and labels0..5 or255")
    if not valid.any():
        return logits.sum() * 0
    water = masks < 5
    water_logit = logits[:, :5].float().logsumexp(1) - logits[:, 5].float()
    binary = F.binary_cross_entropy_with_logits(water_logit, water.float(), reduction="none")
    ordered = ordinal_loss(
        logits[:, :5], masks.masked_fill(~water, 255), weights[:5], "sord", dice_weight=0.5
    )
    return binary[valid].mean() + ordered


def decode_foreground(probabilities, mode):
    if mode == "flat":
        return probabilities.argmax(1)
    if mode != "dual":
        raise ValueError("Unknown foreground decoder")
    grade = probabilities[:, :5].argmax(1)
    return grade.masked_fill(probabilities[:, :5].sum(1) < 0.5, 5)


def foreground_metrics(matrix, conditional_matrix):
    """End-to-end grade IoU counts background false positives and missed water."""
    cm = matrix.double()
    nominal = semantic_metrics(cm)
    conditional = water_metrics(conditional_matrix)
    tp = cm[:5, :5].sum()
    fp, fn = cm[5, :5].sum(), cm[:5, 5].sum()
    values = {
        "miou": nominal["miou_water_0_4"], "miou_6": nominal["miou_6"],
        "foreground_iou": float(tp / (tp + fp + fn).clamp_min(1)),
        "foreground_precision": float(tp / (tp + fp).clamp_min(1)),
        "foreground_recall": float(tp / (tp + fn).clamp_min(1)),
        "background_iou": nominal["iou_5"], "conditional_miou": conditional["miou"],
        "conditional_macro_mae": conditional["macro_mae"], "conditional_qwk": conditional["qwk"],
        "conditional_smr": conditional["smr"],
    }
    for k in range(5):
        values.update({
            f"iou_{k}": nominal[f"iou_{k}"],
            f"precision_{k}": float(cm[k, k] / cm[:, k].sum().clamp_min(1)),
            f"recall_{k}": float(cm[k, k] / cm[k].sum().clamp_min(1)),
            f"conditional_iou_{k}": conditional[f"iou_{k}"],
        })
    return values


class ForegroundSSLModule(SSLSordModule):
    def __init__(
        self, net, tta=True, steps=800, validation_every=40, lr_warmup_steps=60,
        ssl_warmup_steps=200, ssl_rampup_steps=200, **kwargs,
    ):
        super().__init__(net=net, classes=6, **kwargs)
        if min(steps, validation_every) < 1 or not 0 <= lr_warmup_steps < steps:
            raise ValueError("Invalid successful-update budget, validation interval or LR warmup")
        if min(ssl_warmup_steps, ssl_rampup_steps) < 0 or ssl_warmup_steps >= steps:
            raise ValueError("SSL warmup must leave updates for unlabelled training")
        self.tta, self.steps, self.validation_every = tta, steps, validation_every
        self.lr_warmup_steps = lr_warmup_steps
        self.ssl_warmup_steps, self.ssl_rampup_steps = ssl_warmup_steps, ssl_rampup_steps
        self.register_buffer("paired_batches_seen", torch.tensor(0, dtype=torch.int64))
        self.register_buffer("skipped_updates", torch.tensor(0, dtype=torch.int64))
        self.register_buffer("labelled_exposures", torch.tensor(0, dtype=torch.int64))
        self.register_buffer("unlabelled_exposures", torch.tensor(0, dtype=torch.int64))
        self.best_models = {}
        self.save_hyperparameters({
            "tta": tta, "steps": steps, "validation_every": validation_every,
            "lr_warmup_steps": lr_warmup_steps, "ssl_warmup_steps": ssl_warmup_steps,
            "ssl_rampup_steps": ssl_rampup_steps,
        }, logger=False)

    def unsupervised_scale(self):
        # The next update uses this weight; AMP skips advance neither schedule.
        progress = min(1.0, max(0.0, (
            int(self.successful_updates) + 1 - self.ssl_warmup_steps
        ) / max(1, self.ssl_rampup_steps)))
        return self.lambda_u_max * (1 - math.cos(math.pi * progress)) / 2

    def training_step(self, batch, batch_idx):
        before = int(self.successful_updates)
        loss = super().training_step(batch, batch_idx)
        self.paired_batches_seen += 1
        self.labelled_exposures += len(batch["labelled"]["image"])
        self.unlabelled_exposures += len(batch["unlabelled"]["image"])
        attempted = ((batch_idx + 1) % self.accumulation == 0
                     or batch_idx + 1 == int(self.trainer.num_training_batches))
        if attempted and int(self.successful_updates) == before:
            self.skipped_updates += 1
        if int(self.successful_updates) >= self.steps:
            self.trainer.should_stop = True
        return loss

    def validation_due(self):
        done = int(self.successful_updates)
        return done > 0 and (done % self.validation_every == 0 or done == self.steps)

    def on_train_epoch_end(self):
        if self.validation_due():
            super().on_train_epoch_end()
        else:
            # A skipped AMP update needs another loader slice before validation.
            SegmentationModule.on_train_epoch_end(self)

    def reset_ema(self):
        self.teacher = copy.deepcopy(self.network).requires_grad_(False).eval()

    def supervised_loss(self, logits, masks):
        return foreground_ordinal_loss(logits, masks, self.class_weights)

    def teacher_probabilities(self, logits):
        # Preserve the historical five-grade entropy selection inside the fixed water ROI.
        return (logits[:, :5].float() / self.temp).softmax(1)

    def consistency_loss(self, logits, probabilities, water, entropy_mask):
        return masked_soft_kl(logits[:, :5], probabilities, water, entropy_mask)

    def _record(self, phase, logits, masks, loss):
        probability = logits.detach().float().softmax(1)
        prediction = decode_foreground(probability, self.network.mode)
        valid, water = masks < 6, masks < 5
        cm = torch.bincount(masks[valid] * 6 + prediction[valid], minlength=36).reshape(6, 6)
        severity = probability[:, :5].argmax(1)
        ordinal = torch.bincount(masks[water] * 5 + severity[water], minlength=25).reshape(5, 5)
        getattr(self, f"_{phase}_matrix").add_(cm)
        getattr(self, f"_{phase}_ordinal_matrix").add_(ordinal)
        count = valid.sum()
        aggregate = getattr(self, f"_{phase}_loss_count")
        aggregate[0] += loss.detach().double() * count
        aggregate[1] += count

    def on_validation_epoch_start(self):
        variants = ["student", "teacher"]
        if self.tta:
            variants += ["student_raw", "teacher_raw"]
        self.val_matrices = {name: torch.zeros(6, 6, dtype=torch.int64, device=self.device) for name in variants}
        self.conditional_matrices = {
            name: torch.zeros(5, 5, dtype=torch.int64, device=self.device) for name in variants
        }

    def validation_step(self, batch, batch_idx):
        if not self.validation_due():
            return
        masks = batch["mask"]
        valid, water = masks < 6, masks < 5
        for owner, network in (("student", self.network), ("teacher", self.teacher)):
            raw = network(batch["image"]).float().softmax(1)
            variants = {f"{owner}_raw": raw} if self.tta else {}
            if self.tta:
                total = raw.clone()
                for dims in ((-1,), (-2,), (-2, -1)):
                    total += network(batch["image"].flip(dims)).float().softmax(1).flip(dims)
                variants[owner] = total / 4
            else:
                variants[owner] = raw
            for name, probability in variants.items():
                prediction = decode_foreground(probability, network.mode)
                grade = probability[:, :5].argmax(1)
                self.val_matrices[name] += torch.bincount(
                    masks[valid] * 6 + prediction[valid], minlength=36
                ).reshape(6, 6)
                self.conditional_matrices[name] += torch.bincount(
                    masks[water] * 5 + grade[water], minlength=25
                ).reshape(5, 5)

    def on_validation_epoch_end(self):
        self._epoch_complete = self._train_batches == int(self.trainer.num_training_batches)
        if self._epoch_complete:
            self.completed_epoch = self.current_epoch
        if self.trainer.sanity_checking or not self.validation_due():
            return
        self.validation_results = {}
        for name, matrix in self.val_matrices.items():
            metrics = foreground_metrics(matrix.cpu(), self.conditional_matrices[name].cpu())
            self.validation_results[name] = {"confusion": matrix.cpu().tolist(), **metrics}
            self.log_dict({f"{name}/{key}": value for key, value in metrics.items()})
            self.latest_metrics.update({f"{name}/{key}": value for key, value in metrics.items()})
            previous = self.best_models.get(name, {}).get("metrics", {}).get("miou", -1)
            if metrics["miou"] > previous:
                self.best_models[name] = {
                    "epoch": self.current_epoch + 1, "step": int(self.successful_updates), "metrics": metrics,
                }
                if self.output_dir:
                    self.output_dir.mkdir(parents=True, exist_ok=True)
                    torch.save({
                        "model": {k: v.detach().cpu() for k, v in (
                            self.teacher if name.startswith("teacher") else self.network
                        ).state_dict().items()},
                        **self.best_models[name], "classes": 6, "mode": self.network.mode,
                        "objective": "binary_foreground_plus_water_sord_dice",
                        "selection": "end_to_end_water_grade_miou",
                    }, self.output_dir / f"best_{name}_fold{self.fold}.pth")
        selected = self.validation_results["teacher"]
        if selected["miou"] > self.best_miou:
            self.best_miou, self.best_epoch, self.best_metrics = (
                selected["miou"], self.current_epoch + 1, selected
            )
        self.log("selection/miou", selected["miou"])
        self._epoch_complete = self._train_batches == int(self.trainer.num_training_batches)
        if self._epoch_complete:
            self.completed_epoch = self.current_epoch

    def on_save_checkpoint(self, checkpoint):
        super().on_save_checkpoint(checkpoint)
        checkpoint["foreground_best_models"] = self.best_models

    def on_load_checkpoint(self, checkpoint):
        super().on_load_checkpoint(checkpoint)
        self.best_models = checkpoint["foreground_best_models"]

    def run_metadata(self):
        return {
            "foreground_mode": self.network.mode, "best_models": self.best_models,
            "successful_optimizer_updates": int(self.successful_updates),
            "step_budget": self.steps, "validation_every": self.validation_every,
            "lr_warmup_steps": self.lr_warmup_steps,
            "ssl_warmup_steps": self.ssl_warmup_steps, "ssl_rampup_steps": self.ssl_rampup_steps,
            "paired_batches_seen": int(self.paired_batches_seen),
            "skipped_updates": int(self.skipped_updates),
            "labelled_exposures": int(self.labelled_exposures),
            "unlabelled_exposures": int(self.unlabelled_exposures),
            "peak_allocated_mib": torch.cuda.max_memory_allocated() / 2**20 if torch.cuda.is_available() else None,
            "peak_reserved_mib": torch.cuda.max_memory_reserved() / 2**20 if torch.cuda.is_available() else None,
        }
```

### 10.2 半监督基类全文：伪标签、增强、KL、EMA与优化器更新

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/ssl_sord_module.py`。

全文：

```python
"""Full-frame SORD supervision and aligned EMA-teacher soft KL consistency."""

from __future__ import annotations

import copy
import csv
import json
import math
from pathlib import Path

import torch
from PIL import Image, ImageDraw
from torchvision.transforms import ColorJitter
from torchvision.transforms.functional import gaussian_blur

from cyanobacteria_mae.models.components.ordinal_segmentation import ordinal_metrics
from cyanobacteria_mae.models.segmentation_module import WarmupCosineLR
from cyanobacteria_mae.models.semantic_segmentation_module import (
    SemanticSegmentationModule,
    ordinal_loss,
    semantic_metrics,
)


def unsupervised_weight(epoch, maximum=0.2, warmup=10, rampup=10):
    """Epoch is one-based: 1..10 zero, 11 zero, 20 maximum."""
    if epoch <= warmup:
        return 0.0
    progress = 1.0 if rampup <= 1 else min(1.0, (epoch - warmup - 1) / (rampup - 1))
    return maximum * (1 - math.cos(math.pi * max(0.0, progress))) / 2


@torch.no_grad()
def ema_update(teacher, student, step, decay=0.996):
    momentum = min(1 - 1 / (step + 1), decay)
    source = student.state_dict()
    for key, value in teacher.state_dict().items():
        if value.is_floating_point():
            value.mul_(momentum).add_(source[key], alpha=1 - momentum)
        else:
            value.copy_(source[key])
    teacher.eval()
    return momentum


@torch.no_grad()
def lowest_entropy_mask(probabilities, water, keep_ratio):
    if not 0 < keep_ratio <= 1:
        raise ValueError("keep_ratio must be in (0, 1]")
    entropy = -(probabilities * probabilities.clamp_min(1e-8).log()).sum(1)
    assert torch.isfinite(entropy).all(), "Nonfinite teacher entropy"
    indices = water.flatten().nonzero().flatten()
    selected = torch.zeros_like(water).flatten()
    if not len(indices):
        return selected.reshape_as(water), 0.0
    count = max(1, math.ceil(len(indices) * keep_ratio))
    values, at = torch.topk(entropy.flatten()[indices], count, largest=False, sorted=False)
    selected[indices[at]] = True
    return selected.reshape_as(water), float(values.max())


@torch.no_grad()
def apply_cutmix(image, probabilities, water, entropy_mask, permutation=None, rectangle=None):
    """Apply exactly one donor and rectangle to all aligned tensors."""
    batch, _, height, width = image.shape
    if batch < 2:
        raise ValueError("CutMix training requires at least two samples")
    if permutation is None:
        shift = int(torch.randint(1, batch, ()).item())
        permutation = torch.arange(batch, device=image.device).roll(shift)
    if rectangle is None:
        ratio = math.sqrt(float(torch.rand(())))
        h, w = max(1, int(height * ratio)), max(1, int(width * ratio))
        y = int(torch.randint(0, height - h + 1, ()).item())
        x = int(torch.randint(0, width - w + 1, ()).item())
        rectangle = (y, x, y + h, x + w)
    y0, x0, y1, x1 = rectangle
    output = []
    for value in (image, probabilities, water, entropy_mask):
        result = value.clone()
        result[..., y0:y1, x0:x1] = value[permutation, ..., y0:y1, x0:x1]
        output.append(result)
    return (*output, {"rectangle": list(rectangle), "donor_indices": permutation.tolist()})


def masked_soft_kl(logits, probabilities, water, entropy_mask):
    pixel_kl = torch.nn.functional.kl_div(
        logits.float().log_softmax(1), probabilities.detach(), reduction="none"
    ).sum(1)
    active = water & entropy_mask
    return (pixel_kl * active).sum() / active.sum().clamp_min(1)


def water_metrics(matrix):
    area, ordinal = semantic_metrics(matrix), ordinal_metrics(matrix)
    cm = matrix.double()
    result = {
        "miou": area["miou_water_0_4"],
        "macro_mae": ordinal["severity_roi_macro_mae"],
        "qwk": ordinal["severity_roi_qwk"],
        "smr": ordinal["severity_roi_large_error"],
    }
    for k in range(5):
        result[f"iou_{k}"] = area[f"iou_{k}"]
        result[f"recall_{k}"] = float(cm[k, k] / cm[k].sum()) if cm[k].sum() else 0.0
    return result


def debug_montage(path, weak, strong, probabilities, water, entropy_mask, provenance):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    mean = weak.new_tensor([0.485, 0.456, 0.406])[:, None, None]
    std = weak.new_tensor([0.229, 0.224, 0.225])[:, None, None]

    def rgb(x):
        return (
            x.detach()
            .float()
            .cpu()
            .mul(std.cpu())
            .add(mean.cpu())
            .clamp(0, 1)
            .permute(1, 2, 0)
            .mul(255)
            .byte()
            .numpy()
        )

    import numpy as np

    palette = np.array(
        [[57, 128, 217], [104, 178, 220], [79, 170, 77], [241, 185, 50], [201, 50, 44]], dtype=np.uint8
    )
    pred = probabilities[0].argmax(0).cpu().numpy()
    valid = water[0].cpu().numpy()
    colours = palette[pred].copy()
    colours[~valid] = 40
    active = (water & entropy_mask)[0].cpu().numpy().astype(np.uint8) * 255
    panels = [
        Image.fromarray(rgb(weak[0])),
        Image.fromarray(rgb(strong[0])),
        Image.fromarray(colours),
        Image.fromarray(active).convert("RGB"),
    ]
    width, height = panels[0].size
    canvas = Image.new("RGB", (width * 4, height + 26), "white")
    draw = ImageDraw.Draw(canvas)
    for k, (panel, title) in enumerate(
        zip(
            panels,
            [
                "Weak full frame",
                "Strong + CutMix",
                "Mixed teacher argmax (water only)",
                "Final active water + lowest entropy",
            ],
        )
    ):
        canvas.paste(panel, (k * width, 26))
        draw.text((k * width + 5, 7), title, fill="black")
    canvas.save(path)
    path.with_suffix(".json").write_text(json.dumps(provenance, indent=2) + "\n")


@torch.no_grad()
def strong_rgb(weak):
    mean = weak.new_tensor([0.485, 0.456, 0.406])[None, :, None, None]
    std = weak.new_tensor([0.229, 0.224, 0.225])[None, :, None, None]
    rgb = (weak * std + mean).clamp(0, 1)
    jitter = ColorJitter(brightness=0.25, contrast=0.25, saturation=0.2, hue=0.0)
    strong = torch.stack([jitter(x) for x in rgb])
    if bool(torch.rand(()) < 0.2):
        strong = gaussian_blur(strong, [5, 5], [0.5, 0.5])
    return (strong - mean) / std


class SSLSordModule(SemanticSegmentationModule):
    """Keep Lightning and existing SORD/metrics; split backwards bound full-frame memory."""

    def __init__(
        self,
        net,
        semi_supervised=True,
        epochs=40,
        accumulation=4,
        lambda_u_max=0.2,
        keep_ratio=0.55,
        temp=0.8,
        ema_decay=0.996,
        warmup_epochs_ssl=10,
        rampup_epochs=10,
        output_dir=None,
        fold=0,
        classes=5,
        **kwargs,
    ):
        super().__init__(
            net=net, classes=classes, semantic_objective="sord" if classes == 5 else "ce_dice",
            dice_weight=0.5, **kwargs
        )
        if accumulation < 1 or temp <= 0 or not 0 <= ema_decay < 1 or not 0 < keep_ratio <= 1:
            raise ValueError("Invalid SSL parameters")
        if lambda_u_max < 0 or min(warmup_epochs_ssl, rampup_epochs) < 0:
            raise ValueError("Invalid SSL schedule")
        self.automatic_optimization = False
        self.semi_supervised = semi_supervised
        self.teacher = copy.deepcopy(net).requires_grad_(False).eval() if semi_supervised else None
        self.epochs, self.accumulation = epochs, accumulation
        self.lambda_u_max, self.keep_ratio, self.temp = lambda_u_max, keep_ratio, temp
        self.ema_decay, self.ssl_warmup, self.rampup = ema_decay, warmup_epochs_ssl, rampup_epochs
        self.output_dir = Path(output_dir) if output_dir else None
        self.fold = fold
        self.register_buffer("successful_updates", torch.tensor(0, dtype=torch.int64))
        self.best_miou, self.best_epoch, self.best_metrics = -1.0, None, None
        self.validation_results = {}
        self._debug_written = False

    def train(self, mode=True):
        super().train(mode)
        if getattr(self, "teacher", None) is not None:
            self.teacher.eval()
        return self

    def configure_optimizers(self):
        configured = super().configure_optimizers()
        if hasattr(self, "steps"):
            scheduler = WarmupCosineLR(
                configured["optimizer"], 1, self.steps, self.lr_warmup_steps
            )
        else:
            scheduler = WarmupCosineLR(
                configured["optimizer"],
                self.trainer.datamodule.update_count(self.accumulation),
                self.epochs,
                1,
            )
        return [configured["optimizer"]], [{"scheduler": scheduler, "interval": "step"}]

    def on_train_epoch_start(self):
        super().on_train_epoch_start()
        self.trainer.datamodule.set_epoch(self.current_epoch)
        self.stats = {
            "loss_sup": 0.0,
            "lambda_u": 0.0,
            "loss_unsup": 0.0,
            "batches": 0,
            "labelled_exposures": 0,
            "unlabelled_exposures": 0,
            "passed": 0,
            "water": 0,
            "entropy_cutoff_sum": 0.0,
            "pseudo_counts": torch.zeros(5, dtype=torch.int64, device=self.device),
        }
        self.lr_used = [g["lr"] for g in self.optimizers().param_groups]

    def _strong(self, weak):
        return strong_rgb(weak)

    def supervised_loss(self, logits, masks):
        return ordinal_loss(logits, masks, self.class_weights, "sord", dice_weight=0.5)

    def teacher_probabilities(self, logits):
        return (logits.float() / self.temp).softmax(1)

    def consistency_loss(self, logits, probabilities, water, entropy_mask):
        return masked_soft_kl(logits, probabilities, water, entropy_mask)

    def unsupervised_scale(self):
        return unsupervised_weight(
            self.current_epoch + 1, self.lambda_u_max, self.ssl_warmup, self.rampup
        )

    def training_step(self, batch, batch_idx):
        optimizer = self.optimizers()
        n_batches = int(self.trainer.num_training_batches)
        window = min(self.accumulation, n_batches - (batch_idx // self.accumulation) * self.accumulation)
        if batch_idx % self.accumulation == 0:
            optimizer.zero_grad(set_to_none=True)
        labelled = batch["labelled"] if self.semi_supervised else batch
        logits = self(labelled["image"])
        loss_sup = self.supervised_loss(logits, labelled["mask"])
        if not torch.isfinite(loss_sup):
            raise FloatingPointError("Nonfinite supervised loss")
        self._record("train", logits, labelled["mask"], loss_sup)
        self.manual_backward(loss_sup / window)
        del logits
        self.stats["labelled_exposures"] += len(labelled["image"])
        weight = self.unsupervised_scale()
        loss_unsup = loss_sup.detach() * 0
        if self.semi_supervised:
            unlabelled = batch["unlabelled"]
            assert len(labelled["image"]) == len(unlabelled["image"]), "Sampling ratio must be 1:1"
            weak = unlabelled["image"]
            with torch.no_grad():
                self.teacher.eval()
                probabilities = self.teacher_probabilities(self.teacher(weak))
                entropy_mask, cutoff = lowest_entropy_mask(
                    probabilities, unlabelled["water"], self.keep_ratio
                )
                strong, probabilities, water, entropy_mask, provenance = apply_cutmix(
                    self._strong(weak), probabilities, unlabelled["water"], entropy_mask
                )
                active = water & entropy_mask
                counts = torch.bincount(probabilities.argmax(1)[active], minlength=5)
                self.stats["pseudo_counts"] += counts
                self.stats["passed"] += int(active.sum())
                self.stats["water"] += int(water.sum())
                self.stats["entropy_cutoff_sum"] += cutoff
                self.stats["unlabelled_exposures"] += len(weak)
                if self.output_dir and not self._debug_written:
                    debug_montage(
                        self.output_dir / "debug/ssl_v14_fold0_check.png",
                        weak,
                        strong,
                        probabilities,
                        water,
                        entropy_mask,
                        {
                            **provenance,
                            "entropy_cutoff": cutoff,
                            "labelled_ids": labelled["image_id"].tolist(),
                            "unlabelled_ids": unlabelled["image_id"].tolist(),
                        },
                    )
                    self._debug_written = True
            with torch.set_grad_enabled(weight > 0):
                student_unlabelled = self(strong)
                loss_unsup = self.consistency_loss(student_unlabelled, probabilities, water, entropy_mask)
            if not torch.isfinite(loss_unsup):
                raise FloatingPointError("Nonfinite unsupervised loss")
            if weight > 0:
                self.manual_backward(weight * loss_unsup / window)
            del student_unlabelled
        self.stats["lambda_u"] = weight
        self.stats["loss_sup"] += float(loss_sup.detach())
        self.stats["loss_unsup"] += float(loss_unsup.detach())
        self.stats["batches"] += 1
        self._train_batches += 1
        if (batch_idx + 1) % self.accumulation == 0 or batch_idx + 1 == n_batches:
            scaler = getattr(self.trainer.precision_plugin, "scaler", None)
            before = scaler.get_scale() if scaler else None
            self.lr_used = [g["lr"] for g in optimizer.param_groups]
            optimizer.step()
            did_step = scaler is None or scaler.get_scale() >= before
            if did_step:
                if self.teacher is not None:
                    ema_update(self.teacher, self.network, int(self.successful_updates), self.ema_decay)
                self.successful_updates += 1
                self.lr_schedulers().step()
                if int(self.successful_updates) % 10 == 0:
                    print(
                        json.dumps(
                            {
                                "epoch": self.current_epoch + 1,
                                "optimizer_updates": int(self.successful_updates),
                                "loss_sup": float(loss_sup.detach()),
                                "loss_unsup": float(loss_unsup.detach()),
                                "lambda_u": weight if self.semi_supervised else 0.0,
                            }
                        ),
                        flush=True,
                    )
            optimizer.zero_grad(set_to_none=True)
        return loss_sup.detach() + weight * loss_unsup.detach()

    def on_validation_epoch_start(self):
        self.val_matrices = {"student": torch.zeros(5, 5, dtype=torch.int64, device=self.device)}
        if self.teacher is not None:
            self.val_matrices["teacher"] = torch.zeros_like(self.val_matrices["student"])

    def validation_step(self, batch, batch_idx):
        masks = batch["mask"]
        valid = masks < 5
        for name, model in (("student", self.network), ("teacher", self.teacher)):
            if model is not None:
                prediction = model(batch["image"]).argmax(1)
                self.val_matrices[name] += torch.bincount(
                    masks[valid] * 5 + prediction[valid], minlength=25
                ).reshape(5, 5)

    def on_validation_epoch_end(self):
        if self.trainer.sanity_checking:
            return
        self.validation_results = {
            name: {"confusion": cm.cpu().tolist(), **water_metrics(cm.cpu())}
            for name, cm in self.val_matrices.items()
        }
        for name, result in self.validation_results.items():
            self.log_dict({f"{name}/{key}": value for key, value in result.items() if key != "confusion"})
        selected = self.validation_results["teacher" if self.teacher is not None else "student"]
        if selected["miou"] > self.best_miou:
            self.best_miou, self.best_epoch, self.best_metrics = (
                selected["miou"],
                self.current_epoch + 1,
                selected,
            )
            if self.output_dir:
                network = self.teacher if self.teacher is not None else self.network
                name = "best_teacher" if self.teacher is not None else "best_sup"
                torch.save(
                    {
                        "model": {key: value.detach().cpu() for key, value in network.state_dict().items()},
                        "epoch": self.best_epoch,
                        "metrics": selected,
                        "fold": self.fold,
                        "classes": 5,
                        "objective": "sord",
                    },
                    self.output_dir / f"{name}_fold{self.fold}.pth",
                )
        self._epoch_complete = self._train_batches == int(self.trainer.num_training_batches)
        if self._epoch_complete:
            self.completed_epoch = self.current_epoch

    def on_train_epoch_end(self):
        super().on_train_epoch_end()
        n = max(1, self.stats["batches"])
        counts = self.stats["pseudo_counts"].cpu().tolist()
        total = max(1, sum(counts))
        row = {
            "epoch": self.current_epoch + 1,
            "optimizer_updates": int(self.successful_updates),
            "loss_sup": self.stats["loss_sup"] / n,
            "loss_unsup": self.stats["loss_unsup"] / n,
            "lambda_u": self.stats["lambda_u"] if self.semi_supervised else 0.0,
            "lr": self.lr_used[-1],
            "encoder_lr": self.lr_used[0],
            "labelled_exposures": self.stats["labelled_exposures"],
            "unlabelled_exposures": self.stats["unlabelled_exposures"],
            "pseudo_water_pass_ratio": self.stats["passed"] / max(1, self.stats["water"]),
            "entropy_cutoff": self.stats["entropy_cutoff_sum"] / n,
            **{f"pseudo_class_dist_{k}": counts[k] / total for k in range(5)},
            **{
                f"{name}_{key}": value
                for name, result in self.validation_results.items()
                for key, value in result.items()
                if key != "confusion"
            },
        }
        print(json.dumps(row), flush=True)
        if self.output_dir:
            path = self.output_dir / "metrics.csv"
            with path.open("a", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=list(row))
                if stream.tell() == 0:
                    writer.writeheader()
                writer.writerow(row)
            with (self.output_dir / "validation.jsonl").open("a") as stream:
                stream.write(
                    json.dumps({"epoch": self.current_epoch + 1, "step": int(self.successful_updates),
                                "models": self.validation_results}) + "\n"
                )

    def on_save_checkpoint(self, checkpoint):
        super().on_save_checkpoint(checkpoint)
        checkpoint["ssl_best"] = {
            "miou": self.best_miou,
            "epoch": self.best_epoch,
            "metrics": self.best_metrics,
        }

    def on_load_checkpoint(self, checkpoint):
        super().on_load_checkpoint(checkpoint)
        best = checkpoint["ssl_best"]
        self.best_miou, self.best_epoch, self.best_metrics = best["miou"], best["epoch"], best["metrics"]
```

基类按轮权重和五级验证由双头子类覆盖，实际采用子类按成功更新计数的爬坡、六类验证与800步停止条件。`ema_update`的默认0.996由实际配置0.99覆盖。

### 10.3 差分AdamW与Warmup-Cosine

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/models/segmentation_module.py`。

WarmupCosineLR，原文件第37—57行，完整函数／类：

```python
class WarmupCosineLR(torch.optim.lr_scheduler.LRScheduler):
    """Persist successful updates within a phase; reset explicitly at the unfreeze epoch."""

    def __init__(self, optimizer, steps_per_epoch: int, epochs: int, warmup_epochs: int):
        self.optimizer = optimizer
        self.steps_per_epoch = steps_per_epoch
        self.restart(epochs, warmup_epochs)

    def restart(self, epochs: int, warmup_epochs: int) -> None:
        self.total_steps = max(1, self.steps_per_epoch * epochs)
        self.warmup_steps = min(self.total_steps - 1, max(0, self.steps_per_epoch * warmup_epochs))
        super().__init__(self.optimizer, last_epoch=-1)

    def get_lr(self):
        step = self.last_epoch
        if self.warmup_steps and step < self.warmup_steps:
            factor = max(1e-8, step / self.warmup_steps)
        else:
            progress = (step - self.warmup_steps) / max(1, self.total_steps - self.warmup_steps)
            factor = 0.5 * (1 + math.cos(math.pi * min(1.0, progress)))
        return [lr * factor for lr in self.base_lrs]
```

SegmentationModule.configure_optimizers，原文件第220—251行，完整函数／类：

```python
def configure_optimizers(self):
    h = self.hparams
    encoder = self._encoder()
    encoder_parameters = list(encoder.parameters()) if encoder is not None else []
    encoder_ids = {id(p) for p in encoder_parameters}
    head_parameters = [p for p in self.network.parameters() if id(p) not in encoder_ids]
    groups = []
    if encoder_parameters:
        groups.append(
            {
                "params": encoder_parameters,
                "lr": h.encoder_lr * h.unfrozen_encoder_lr_factor,
                "name": "encoder",
            }
        )
    if head_parameters:
        groups.append({"params": head_parameters, "lr": h.head_lr, "name": "head"})
    optimizer = torch.optim.AdamW(groups, weight_decay=h.weight_decay, betas=(0.9, 0.999), eps=1e-8)
    # This public property loads the data before configure_optimizers needs its length.
    _ = self.trainer.estimated_stepping_batches
    steps = math.ceil(self.trainer.num_training_batches / self.trainer.accumulate_grad_batches)
    if not math.isfinite(steps) or steps < 1:
        raise ValueError("Training requires a finite nonempty epoch")
    total_epochs = self.trainer.max_epochs

    scheduler = WarmupCosineLR(
        optimizer,
        steps,
        total_epochs,
        h.warmup_epochs if h.freeze_epochs else min(h.warmup_epochs, 2),
    )
    return {"optimizer": optimizer, "lr_scheduler": {"scheduler": scheduler, "interval": "step"}}
```

`configure_optimizers`为原类完整方法。双头父类随后以`WarmupCosineLR(optimizer,1,800,60)`覆盖通用调度。骨干组LR乘0.2，头部组5e-4，LR与EMA均在成功更新后推进。

### 10.4 正式Hydra／Lightning训练入口全文

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/train.py`。

全文：

```python
"""Training entry adapted from ashleve/lightning-hydra-template (see THIRD_PARTY.md)."""

from __future__ import annotations

import logging
from copy import deepcopy
from pathlib import Path

import hydra
import lightning as L
import torch
from hydra.utils import instantiate
from omegaconf import DictConfig, OmegaConf

from cyanobacteria_mae.models.components.segmentation import load_model_state
from cyanobacteria_mae.utils.run import RunLock, begin_run, file_logging, now, preflight, write_json

OmegaConf.register_new_resolver(
    "project_root", lambda: str(Path(__file__).resolve().parents[2]), replace=True
)


def _train(cfg: DictConfig, data, output: Path):
    contract, old = preflight(cfg, data, output)
    manifest = begin_run(cfg, data, output, contract, old)
    handler = file_logging(output)
    trainer = None
    try:
        model_config = deepcopy(cfg.model)
        if (cfg.init_weights or cfg.ckpt_path) and "encoder_weights" in model_config.net:
            model_config.net.encoder_weights = None
        if (cfg.init_weights or cfg.ckpt_path) and "pretrained_path" in model_config.net:
            model_config.net.pretrained_path = ""
            model_config.net.pretrained = False
        model = instantiate(model_config)
        model.run_contract = contract
        model.allow_batch_size_change_on_resume = cfg.get("allow_batch_size_change_on_resume", False)
        model.set_class_weights(data.class_weights())
        if hasattr(model, "set_presence_pos_weight"):
            model.set_presence_pos_weight(data.presence_pos_weight())
        manifest["class_weights"] = {
            "values": model.class_weights.tolist(),
            "source": contract["data"]["class_weight_source"],
        }
        write_json(output / "class_weights.json", manifest["class_weights"])
        if cfg.init_weights:
            model.network.load_state_dict(
                load_model_state(Path(cfg.init_weights), torch.device("cpu")), strict=True
            )
        if hasattr(model, "reset_ema"):
            model.reset_ema()
        callbacks = [instantiate(item) for item in cfg.callbacks.values() if item is not None]
        loggers = [instantiate(item) for item in cfg.logger.values() if item is not None]
        trainer = instantiate(cfg.trainer, callbacks=callbacks, logger=loggers or False)
        if trainer.num_devices != 1:
            raise ValueError("Use one device per run; run independent experiments on separate GPUs")
        for logger in loggers:
            logger.log_hyperparams(OmegaConf.to_container(cfg, resolve=True))
        trainer.fit(model=model, datamodule=data, ckpt_path=cfg.ckpt_path)
        if trainer.interrupted:
            raise KeyboardInterrupt("Training interrupted")
        if (hasattr(model, "successful_updates") and hasattr(model, "steps")
                and int(model.successful_updates) != model.steps):
            raise RuntimeError("Training ended before the configured successful-update budget")
        checkpoint = trainer.checkpoint_callback
        selections = {}
        for callback in trainer.checkpoint_callbacks:
            if callback.best_model_path:
                epoch = torch.load(callback.best_model_path, map_location="cpu", weights_only=False,
                                   mmap=True)["epoch"] + 1
                selections[callback.monitor] = {"path": callback.best_model_path, "epoch": epoch,
                                               "score": float(callback.best_model_score), "mode": callback.mode}
        primary = selections.get(checkpoint.monitor, {})
        best_epoch = primary.get("epoch")
        manifest.update(
            status="success",
            end_time=now(),
            last_epoch=model.completed_epoch + 1,
            best_epoch=best_epoch,
            metrics=model.latest_metrics,
            best_checkpoint=checkpoint.best_model_path,
            best_score=(
                float(checkpoint.best_model_score) if checkpoint.best_model_score is not None else None
            ),
            last_checkpoint=next((item.last_model_path for item in trainer.checkpoint_callbacks
                                  if item.last_model_path), ""),
            best_checkpoints=selections,
        )
        if hasattr(model, "run_metadata"):
            manifest.update(model.run_metadata())
        write_json(output / "metrics.json", model.latest_metrics)
        write_json(output / "run_manifest.json", manifest)
        return model.latest_metrics, {"trainer": trainer, "model": model, "datamodule": data}
    except BaseException as exc:
        interrupted = isinstance(exc, KeyboardInterrupt) or isinstance(exc.__context__, KeyboardInterrupt)
        manifest.update(status="interrupted" if interrupted else "failed", error=repr(exc), end_time=now())
        write_json(output / "run_manifest.json", manifest)
        raise
    finally:
        logging.getLogger().removeHandler(handler)
        handler.close()


def train(cfg: DictConfig):
    if cfg.seed != cfg.data.seed:
        raise ValueError("Use the same seed for model and data")
    if cfg.trainer.check_val_every_n_epoch != 1 or cfg.trainer.val_check_interval != 1.0:
        raise ValueError(
            "Selection and epoch-boundary resume require one validation at the end of each epoch"
        )
    L.seed_everything(cfg.seed, workers=True)
    data = instantiate(cfg.data)
    data.setup("fit")
    output = Path(cfg.paths.output_dir).expanduser().resolve()
    with RunLock(output):
        return _train(cfg, data, output)


@hydra.main(
    version_base="1.3",
    config_path=str(Path(__file__).resolve().parents[2] / "configs"),
    config_name="train",
)
def main(cfg: DictConfig) -> None:
    train(cfg)


if __name__ == "__main__":
    main()
```

## 11. 数据准备代码

在线库通过SQLite backup接口生成一致性备份。下面是本次冻结采用的核心API，来源以只读连接打开，备份写入新目录；后续准备读取备份。

```python
with sqlite3.connect(live_source.as_uri() + "?mode=ro", uri=True) as source:
    with sqlite3.connect(frozen_database) as target:
        source.backup(target)
        assert target.execute("PRAGMA quick_check").fetchone()[0] == "ok"
```

### 11.1 v1.6实际准备脚本全文：全量差异、作者、原尺寸标签及核验

来源：`/data1/tsk/cyanobacteria_mae/segmentation-v16-20261127/export_snapshot.py`。

全文：

```python
"""Export v1.6 from a consistent v1.5 online backup; audit all saved images."""
from collections import Counter
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
import csv
import hashlib
import io
import json
import shutil
import sqlite3
import subprocess
import sys

import numpy as np
from PIL import Image

RUN = Path(__file__).resolve().parent
PLAN = json.loads((RUN / "preparation.json").read_text())
ROOT = Path(PLAN["snapshot_root"])
DATA = Path("/data1/tsk/cyanobacteria_mae/datasets/segmentation")
REPO = Path("/home/tsk/projects/cyanobacteria_mae")
OLD = Path(PLAN["previous_snapshot"])
TRUSTED = {1: "qirz", 3: "kongxingyu", 4: "tangshaokun"}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def read_db(path):
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    db.execute("pragma query_only=on")
    return db


def sha256(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(4 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def grade_map(row):
    with Image.open(io.BytesIO(row["mask"])) as image:
        ids = np.asarray(image, dtype=np.uint16)
    lookup = np.full(65536, 255, dtype=np.uint8)
    for region in json.loads(row["regions"]):
        if region["state"] == "graded":
            assert region["grade"] in range(6)
            lookup[region["id"]] = region["grade"]
    return lookup[ids]


def main():
    source = Path(PLAN["frozen_source_database"])
    old_source = OLD / "source-dataset/annotations/v1.5/review.sqlite3"
    assert not (ROOT / "dataset").exists(), "Never overwrite an existing snapshot export"
    catalog = {r["image_id"]: r for r in map(json.loads, (ROOT / "source-catalog.jsonl").read_text().splitlines())}
    previous_manifest = json.loads((OLD / "dataset/dataset.json").read_text())
    old_ids = {r["image_id"] for r in previous_manifest["samples"]}
    validation_ids = {r["image_id"] for r in previous_manifest["samples"] if r["date"] in {"20250416", "20250420", "20250824"}}
    assert len(validation_ids) == 43
    with closing(read_db(source)) as db, closing(read_db(old_source)) as old_db:
        current_ids = {r[0] for r in db.execute("select job_id from samples")}
        complete_ids = {r[0] for r in db.execute("select job_id from samples where status='complete'")}
        assert current_ids == complete_ids, "Unfinished relabels must not be exported"
        assert current_ids == old_ids, "Unexpected additions/removals require explicit auditing"
        old_max_event = old_db.execute("select max(id) from work_events").fetchone()[0]
        old_freeze_time = json.loads((OLD / "summary.json").read_text())["started_at"]
        for version, item in PLAN["older_versions_audit"].items():
            assert item["latest_sample_update"] <= old_freeze_time, (version, item)
        selected, changes = [], []
        transitions = np.zeros((6, 6), dtype=np.int64)
        native_totals = np.zeros(256, dtype=np.int64)
        native_dir = ROOT / "native-masks"
        native_dir.mkdir()
        for index, image_id in enumerate(sorted(current_ids)):
            row = db.execute("select * from samples where job_id=?", (image_id,)).fetchone()
            old = old_db.execute("select * from samples where job_id=?", (image_id,)).fetchone()
            event = dict(db.execute("select id,actor_id,kind,revision,details,created_at from work_events where sample_id=? and kind in ('save','import') order by id desc limit 1", (image_id,)).fetchone())
            event["details"] = json.loads(event["details"])
            imported = event["kind"] == "import"
            author = event["details"].get("source_actor_id", event["actor_id"]) if imported else event["actor_id"]
            assert author in TRUSTED, (image_id, author)
            owner = db.execute("select user_id from work_assignments where sample_id=?", (image_id,)).fetchone()[0]
            assert owner in TRUSTED, (image_id, owner)
            new_saves = db.execute("select count(*) from work_events where sample_id=? and kind='save' and id>?", (image_id, old_max_event)).fetchone()[0]
            human_time = event["details"].get("source_updated_at") if imported else datetime.fromtimestamp(event["created_at"], timezone.utc).isoformat()
            assert human_time is not None
            mask = grade_map(row)
            old_mask = grade_map(old)
            assert mask.shape == old_mask.shape
            assert (mask < 6).any(), image_id
            native_totals += np.bincount(mask.ravel(), minlength=256)
            changed = mask != old_mask
            n_changed = int(np.count_nonzero(changed))
            if n_changed:
                valid = changed & (mask < 6) & (old_mask < 6)
                transitions += np.bincount(old_mask[valid].astype(np.int16) * 6 + mask[valid], minlength=36).reshape(6, 6)
            Image.fromarray(mask).save(native_dir / f"{image_id:06d}.png")
            resized = np.asarray(Image.fromarray(mask).resize((1024, 768), Image.Resampling.NEAREST))
            old_export_mask = np.asarray(Image.open(OLD / f"dataset/masks/{image_id:06d}.png"))
            export_changed = int(np.count_nonzero(resized != old_export_mask))
            date = next(r["date"] for r in previous_manifest["samples"] if r["image_id"] == image_id)
            item = {
                "image_id": image_id, "image": catalog[image_id]["image"], "date": date,
                "source_version": "v1.5", "source_revision": row["revision"],
                "source_event": event, "actual_saver_id": author, "actual_saver": TRUSTED[author],
                "owner_id": owner, "status": row["status"], "updated_at": row["updated_at"],
                "human_saved_at": human_time, "new_save_events_since_v15": new_saves,
                "row_updated_since_v15": row["revision"] != old["revision"] or row["updated_at"] != old["updated_at"],
                "mask_or_regions_changed": row["mask"] != old["mask"] or row["regions"] != old["regions"],
                "native_changed_grade_pixels": n_changed, "native_total_pixels": int(mask.size),
                "changed_grade_pixels_1024x768": export_changed,
                "was_fold0_validation": image_id in validation_ids,
                "native_size_wh": [mask.shape[1], mask.shape[0]],
                "native_grade_sha256": hashlib.sha256(mask.tobytes()).hexdigest(),
            }
            selected.append(item)
            if item["row_updated_since_v15"] or n_changed:
                changes.append(item)
            if (index + 1) % 40 == 0:
                print(json.dumps({"phase": "compare_all_images", "checked": index + 1, "total": len(current_ids),
                    "actual_label_changes_so_far": sum(r["native_changed_grade_pixels"] > 0 for r in selected)}, ensure_ascii=False), flush=True)
    change_ids = {r["image_id"] for r in selected if r["native_changed_grade_pixels"] > 0}
    saved_ids = {r["image_id"] for r in selected if r["new_save_events_since_v15"] > 0}
    audit = {
        "previous_annotation_version": "v1.5", "annotation_version": "v1.6",
        "previous_count": len(old_ids), "current_count": len(selected), "added_images": [], "removed_images": [],
        "images_with_new_human_save": len(saved_ids), "new_human_save_ids": sorted(saved_ids),
        "images_with_row_updates": sum(r["row_updated_since_v15"] for r in selected),
        "images_with_mask_or_regions_changes": sum(r["mask_or_regions_changed"] for r in selected),
        "images_with_actual_grade_changes": len(change_ids), "actual_grade_changed_ids": sorted(change_ids),
        "actual_grade_changes_in_previous_relabel_queue": len(change_ids & validation_ids),
        "actual_grade_changes_outside_previous_relabel_queue": len(change_ids - validation_ids),
        "changed_ids_outside_previous_relabel_queue": sorted(change_ids - validation_ids),
        "queue_images_with_new_human_save": len(saved_ids & validation_ids),
        "queue_images_confirmed_complete": len(validation_ids & current_ids),
        "native_changed_grade_pixels": sum(r["native_changed_grade_pixels"] for r in selected),
        "changed_grade_pixels_1024x768": sum(r["changed_grade_pixels_1024x768"] for r in selected),
        "changed_by_date": dict(sorted(Counter(r["date"] for r in selected if r["native_changed_grade_pixels"] > 0).items())),
        "old_grade_to_new_grade_pixel_transitions": transitions.tolist(),
        "by_actual_saver": dict(Counter(r["actual_saver"] for r in selected)),
        "by_owner": dict(Counter(str(r["owner_id"]) for r in selected)),
        "latest_human_save_at": max(r["human_saved_at"] for r in selected),
        "latest_row_update_at": max(r["updated_at"] for r in selected),
        "all_samples": selected,
    }
    write_json(ROOT / "annotation-changes.json", audit)
    write_json(ROOT / "selection.json", {"annotation_version": "v1.6", "source_version": "v1.5",
        "freeze_started_at": PLAN["freeze_started_at"],
        "selection_policy": "Completed trusted human saves; actual save/import author, not task ownership; no unfinished relabels or Du-authored masks.",
        "samples": selected})
    fields = ["image_id", "image", "date", "source_version", "source_revision", "actual_saver", "owner_id",
        "status", "updated_at", "human_saved_at", "new_save_events_since_v15", "row_updated_since_v15",
        "mask_or_regions_changed", "native_changed_grade_pixels", "changed_grade_pixels_1024x768", "was_fold0_validation"]
    with (ROOT / "annotations.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(selected)
    dataset_source = ROOT / "source-dataset"
    raw = dataset_source / "raw"
    raw.mkdir(parents=True)
    shutil.copy2(ROOT / "source-catalog.jsonl", raw / "catalog.jsonl")
    (raw / "images").symlink_to(DATA / "raw/images", target_is_directory=True)
    candidate = dataset_source / "annotations/v1.6/review.sqlite3"
    candidate.parent.mkdir(parents=True)
    with closing(read_db(source)) as src, closing(sqlite3.connect(candidate)) as dst:
        src.backup(dst)
        metadata = {
            "annotation_version": "v1.6", "annotation_name": "v1.6 人工重标冻结快照", "parent_version": "v1.5",
            "description": f"从v1.5在线库冻结{len(selected)}张已完成人标；相对v1.5发布快照{len(change_ids)}张像素等级有变化。",
            "snapshot_only": "true", "snapshot_frozen_at": PLAN["freeze_started_at"], "snapshot_source_version": "v1.5",
            "snapshot_source_database": PLAN["live_source_database"],
            "round": "cyanobacteria-segmentation-1200/v1.6/" + PLAN["freeze_started_at"],
        }
        dst.execute("delete from metadata where key='grade_pixel_snapshot'")
        dst.executemany("insert or replace into metadata values(?,?)", metadata.items())
        dst.commit()
        assert dst.execute("pragma quick_check").fetchone()[0] == "ok"
        for image_id in sorted(current_ids):
            assert tuple(dst.execute("select * from samples where job_id=?", (image_id,)).fetchone()) == tuple(src.execute("select * from samples where job_id=?", (image_id,)).fetchone())
    code = ROOT / "source-code"
    code.mkdir()
    exporter = code / "prepare_deeplab_annotations.py"
    shutil.copy2(REPO / "scripts/prepare_deeplab_annotations.py", exporter)
    assert sha256(exporter) == PLAN["exporter_sha256"]
    print(json.dumps({k: v for k, v in audit.items() if k != "all_samples"}, ensure_ascii=False), flush=True)
    command = [sys.executable, str(exporter), "--dataset", str(dataset_source), "--output", str(ROOT / "dataset"), "--version", "v1.6"]
    write_json(ROOT / "export-command.json", {"argv": command, "cwd": str(REPO), "code_commit": PLAN["code_commit"]})
    print(json.dumps({"phase": "export_1024x768", "count": len(selected)}, ensure_ascii=False), flush=True)
    with (ROOT / "export.log").open("w") as log:
        subprocess.run(command, cwd=REPO, stdout=log, stderr=subprocess.STDOUT, check=True)
    manifest_path = ROOT / "dataset/dataset.json"
    manifest = json.loads(manifest_path.read_text())
    samples = {r["image_id"]: r for r in manifest["samples"]}
    assert set(samples) == current_ids
    assert manifest["native_class_pixel_counts"] == native_totals[:6].tolist()
    assert manifest["native_ignore_pixels"] == int(native_totals[255])
    exported_counts = np.zeros(6, dtype=np.int64)
    ignore_count = 0
    for row in selected:
        image_id = row["image_id"]
        record = samples[image_id]
        assert record["status"] == "complete"
        assert record["revision"] == row["source_revision"]
        assert record["owner_id"] == row["owner_id"]
        with Image.open(ROOT / "dataset" / record["image_path"]) as image:
            image.load()
            assert image.size == (1024, 768) and image.mode == "RGB"
        with Image.open(ROOT / "dataset" / record["mask_path"]) as image:
            image.load()
            assert image.size == (1024, 768)
            mask = np.asarray(image)
        assert set(np.unique(mask)).issubset({0, 1, 2, 3, 4, 5, 255})
        with Image.open(ROOT / "native-masks" / f"{image_id:06d}.png") as image:
            native = np.asarray(image)
            assert hashlib.sha256(native.tobytes()).hexdigest() == row["native_grade_sha256"]
            expected = np.asarray(image.resize((1024, 768), Image.Resampling.NEAREST))
        assert np.array_equal(mask, expected), image_id
        counts = np.bincount(mask.ravel(), minlength=256)
        assert record["counts"] == counts[:6].tolist()
        exported_counts += counts[:6]
        ignore_count += int(counts[255])
        record.update(actual_saver=row["actual_saver"], human_saved_at=row["human_saved_at"],
            native_mask_path=str(ROOT / "native-masks" / f"{image_id:06d}.png"))
    assert len(list((ROOT / "dataset/images").glob("*.jpg"))) == len(selected)
    assert len(list((ROOT / "dataset/masks").glob("*.png"))) == len(selected)
    prediction_hashes = {}
    for path in sorted((ROOT / "reference_model_predictions").rglob("*")):
        if path.is_file():
            original = DATA / "annotations/v1.5/model_predictions" / path.relative_to(ROOT / "reference_model_predictions")
            assert sha256(path) == sha256(original)
            prediction_hashes[str(path.relative_to(ROOT))] = sha256(path)
    write_json(ROOT / "reference-model-prediction-checksums.json", prediction_hashes)
    manifest.update(source=str(candidate), online_source_database=PLAN["live_source_database"],
        source_annotation_version="v1.5", previous_snapshot=str(OLD), freeze_started_at=PLAN["freeze_started_at"],
        annotation_change_audit=str(ROOT / "annotation-changes.json"),
        native_mask_directory=str(ROOT / "native-masks"), reference_model_predictions=str(ROOT / "reference_model_predictions"),
        exported_class_pixel_counts=exported_counts.tolist(), exported_ignore_pixels=ignore_count,
        export_resize={"rgb": "bilinear", "mask": "nearest", "size_wh": [1024, 768], "crop": False})
    write_json(manifest_path, manifest)
    summary = {**PLAN, "status": "complete", "completed_at": datetime.now(timezone.utc).isoformat(),
        "human_saved": len(selected), "pending": PLAN["all_images"] - len(selected), "relabel": 0,
        "new_images_since_v15": 0, "images_with_new_human_save": len(saved_ids),
        "images_with_actual_grade_changes": len(change_ids),
        "actual_grade_changes_in_previous_relabel_queue": len(change_ids & validation_ids),
        "actual_grade_changes_outside_previous_relabel_queue": len(change_ids - validation_ids),
        "native_changed_grade_pixels": audit["native_changed_grade_pixels"],
        "exported_changed_grade_pixels": audit["changed_grade_pixels_1024x768"],
        "by_actual_saver": audit["by_actual_saver"], "latest_human_save_at": audit["latest_human_save_at"],
        "latest_row_update_at": audit["latest_row_update_at"], "dates": manifest["dates"],
        "native_class_pixel_counts": native_totals[:6].tolist(), "native_ignore_pixels": int(native_totals[255]),
        "exported_class_pixel_counts": exported_counts.tolist(), "exported_ignore_pixels": ignore_count,
        "export_manifest": str(manifest_path), "candidate_database": str(candidate),
        "native_mask_directory": str(ROOT / "native-masks"), "export_size": [1024, 768],
        "checks": {"sqlite_quick_check": "ok", "all_v15_image_ids_retained": True,
            "all_260_images_compared": True, "actual_saver_trusted": True, "du_authored_labels": 0,
            "all_43_previous_relabel_images_complete": True, "native_source_rows_copied_exactly": True,
            "all_exported_images_decode": True, "all_exported_masks_decode": True,
            "rgb_mask_pairs_and_dimensions_match": True, "all_masks_match_native_nearest_neighbor": True,
            "all_labels_in_0_to_5_or_255": True, "reference_model_predictions_preserved": True,
            "older_versions_have_no_new_saves_since_v15_freeze": True,
            "online_database_written": False, "existing_training_snapshot_written": False}}
    write_json(ROOT / "summary.json", summary)
    write_json(RUN / "preparation.json", summary)
    (ROOT / "README.md").write_text(
        "# 分割标注 v1.6 冻结快照\n\n"
        f"冻结时点：{PLAN['freeze_started_at']}（UTC）。线上来源为 v1.5，本目录版本名为 v1.6。\n"
        f"包含 {len(selected)} 张完成人标；{len(change_ids)} 张相对 v1.5 发布快照有像素等级修改，"
        f"其中队列内 {len(change_ids & validation_ids)} 张、队列外 {len(change_ids - validation_ids)} 张。\n\n"
        "dataset/ 为整图 1024×768 JPG/PNG 成对训练导出；图像双线性缩放，标签最近邻缩放，不裁剪。\n"
        "native-masks/ 为原始分辨率的 0–5／255 语义标签。sources/v1.5/ 为在线库一致性备份；"
        "source-dataset/annotations/v1.6/ 为仅在快照内改版本元数据的副本，逐图原始行保持一致。\n"
        "source-dataset/raw/images 为不可变原始图像目录引用，dataset/images 为本快照独立导出的图片。\n"
        "reference_model_predictions/ 保留此前模型的原始预测及当时的对比图；其中对比图真值为当时 v1.5 标签。\n"
        "annotation-changes.json 和 annotations.csv 记录全部图片的保存来源与语义差异。\n"
        "本次仅导出快照，不切换在线版本，不重训，不覆盖历史 v1.5 训练数据或成绩。\n")
    checksums = {}
    for path in sorted(ROOT.rglob("*")):
        if path.is_file() and not path.is_symlink() and path.name != "checksums.sha256.json":
            checksums[str(path.relative_to(ROOT))] = sha256(path)
    write_json(ROOT / "checksums.sha256.json", checksums)
    print(json.dumps({k: v for k, v in summary.items() if k not in {"dates", "older_versions_audit"}}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
```

脚本读取同一运行根的`preparation.json`，其中记录已冻结的数据库与catalog；来源备份已保存在快照。脚本拒绝覆盖已存在`dataset/`，重做准备需用新目录。哈希遍历不进入原图目录符号链接。

### 11.2 仓库图像／语义掩码导出脚本全文

来源：`/home/tsk/projects/cyanobacteria_mae/scripts/prepare_deeplab_annotations.py`。

全文：

```python
"""Snapshot saved trusted human semantic masks without writing to live databases."""

from __future__ import annotations

import argparse
import io
import json
import re
import sqlite3
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--dataset", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--version", default="v1.2", help="Saved manual annotation version")
    a = p.parse_args()
    if a.output.exists():
        raise SystemExit("Use a new immutable export directory")
    catalog = {
        r["image_id"]: r for r in map(json.loads, (a.dataset / "raw/catalog.jsonl").read_text().splitlines())
    }
    source = a.dataset / "annotations" / a.version / "review.sqlite3"
    with sqlite3.connect(source.as_uri() + "?mode=ro", uri=True) as db:
        db.execute("BEGIN")
        rows = db.execute(
            "SELECT s.job_id,s.revision,s.status,s.mask,s.regions,s.updated_at,a.user_id FROM samples s LEFT JOIN work_assignments a ON a.sample_id=s.job_id WHERE a.user_id IN (1,3,4) ORDER BY s.job_id"
        ).fetchall()
    (a.output / "images").mkdir(parents=True)
    (a.output / "masks").mkdir()
    samples = []
    for i, revision, status, blob, regions, updated, owner in rows:
        ids = np.asarray(Image.open(io.BytesIO(blob))).astype(np.uint16)
        mask = np.full(ids.shape, 255, np.uint8)
        for r in json.loads(regions):
            if r["state"] == "graded":
                if r["grade"] not in range(6):
                    raise ValueError("Invalid saved grade")
                mask[ids == r["id"]] = r["grade"]
        if not (mask < 6).any():
            continue
        native_counts = np.bincount(mask.ravel(), minlength=256)
        rgb = Image.open(a.dataset / "raw" / catalog[i]["path"]).convert("RGB")
        if ids.shape != (rgb.height, rgb.width):
            raise ValueError("Image/label dimensions differ")
        rgb = rgb.resize((1024, 768), Image.Resampling.BILINEAR)
        resized = Image.fromarray(mask).resize((1024, 768), Image.Resampling.NEAREST)
        image_path = f"images/{i:06d}.jpg"
        mask_path = f"masks/{i:06d}.png"
        rgb.save(a.output / image_path, quality=95)
        resized.save(a.output / mask_path)
        counts = np.bincount(np.asarray(resized).ravel(), minlength=256)[:6].tolist()
        samples.append(
            {
                "image_id": i,
                "revision": revision,
                "status": status,
                "owner_id": owner,
                "updated_at": updated,
                "date": re.search(r"DJI_(\d{8})", catalog[i]["image"]).group(1),
                "source_image": catalog[i]["image"],
                "source_path": catalog[i]["path"],
                "image_path": image_path,
                "mask_path": mask_path,
                "counts": counts,
                "native_counts": native_counts[:6].tolist(),
                "native_ignore_pixels": int(native_counts[255]),
            }
        )
    manifest = {
        "source": str(source),
        "annotation_version": a.version,
        "snapshot_at": datetime.now(timezone.utc).isoformat(),
        "class_names": ["无水华", "无明显水华", "轻度水华", "中度水华", "重度水华", "背景"],
        "ignore_index": 255,
        "image_size": [1024, 768],
        "samples": samples,
        "by_owner": dict(Counter(str(r["owner_id"]) for r in samples)),
        "dates": dict(Counter(r["date"] for r in samples)),
        "native_class_pixel_counts": np.sum([r["native_counts"] for r in samples], axis=0).tolist(),
        "native_ignore_pixels": sum(r["native_ignore_pixels"] for r in samples),
    }
    (a.output / "dataset.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({k: v for k, v in manifest.items() if k != "samples"}, ensure_ascii=False))


if __name__ == "__main__":
    main()
```

原导出器负责图像与语义掩码配对。外层准备脚本先核实全部complete及实际作者，再调用它，并检查ID、修订号及原尺寸最近邻结果。

### 11.3 双头数据模块全文：日期隔离、未标池、类别权重及连续采样

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/foreground_ssl_annotation.py`。

全文：

```python
"""Frozen human foreground masks and date-isolated paired unlabelled frames."""
from __future__ import annotations

import json
import math
from itertools import islice
from pathlib import Path

import torch
from torch.utils.data import DataLoader, Sampler

from cyanobacteria_mae.data.annotation_segmentation_datamodule import AnnotationSegmentationDataModule
from cyanobacteria_mae.data.regional_annotation import make_regional_plan
from cyanobacteria_mae.data.ssl_annotation import (
    FullFramePixels,
    PairedBatchSampler,
    PairedFrames,
    UnlabelledFrames,
    unlabelled_rows,
)


def make_foreground_ssl_plan(labelled, unlabelled, validation_dates):
    plan = make_regional_plan(labelled, validation_dates)
    manual = labelled["samples"]
    ids = {r["image_id"] for r in manual}
    names = {r["source_image"] for r in manual}
    source = unlabelled_rows(unlabelled)
    if len({r["image_id"] for r in source}) != len(source):
        raise ValueError("Duplicate unlabelled IDs")
    if not set(unlabelled["training_ids"]).issubset(ids):
        raise ValueError("Prior unlabelled export belongs to a different manual snapshot")
    pool = [r for r in source if r["image_id"] not in ids]
    if names & {r["source_image"] for r in pool}:
        raise ValueError("Manual and unlabelled filenames overlap")
    train = [r for r in pool if r["date"] not in set(validation_dates)]
    if not train:
        raise ValueError("Empty date-isolated unlabelled training pool")
    plan.update(
        background_policy="nominal background5; ordered water0-4; only255 ignored",
        unlabelled_pool_ids=sorted(r["image_id"] for r in pool),
        unlabelled_source_dates={str(r["image_id"]): r["date"] for r in pool},
        unlabelled_train_ids=sorted(r["image_id"] for r in train),
        water_mask_source=unlabelled["water_mask_source"],
        water_mask_policy=unlabelled["water_mask_policy"],
    )
    return plan


class PairedStepBatchSampler(Sampler):
    """Slice the existing complete-U-pass sampler without resetting at validation."""

    def __init__(self, labelled_count, unlabelled_count, batch_size, seed, start_batch, batches):
        if min(labelled_count, unlabelled_count, batch_size, batches) < 1 or start_batch < 0:
            raise ValueError("Expected positive paired sizes and a nonnegative batch offset")
        self.source = PairedBatchSampler(labelled_count, unlabelled_count, batch_size, seed)
        self.start_batch, self.batches = start_batch, batches

    def __len__(self):
        return self.batches

    def __iter__(self):
        epoch, offset = divmod(self.start_batch, len(self.source))
        remaining = self.batches
        while remaining:
            self.source.set_epoch(epoch)
            take = min(remaining, len(self.source) - offset)
            yield from islice(iter(self.source), offset, offset + take)
            remaining -= take
            epoch, offset = epoch + 1, 0


class ForegroundSSLDataModule(AnnotationSegmentationDataModule):
    def __init__(
        self, dataset_root, unlabelled_root, plan_path, batch_size=16,
        num_workers=4, seed=42, weight_power=0.5, weight_cap=3.0,
        total_steps=800, validation_every=40, accumulation=1,
    ):
        self.frozen_plan = json.loads(Path(plan_path).read_text())
        self.unlabelled_root = Path(unlabelled_root)
        self.unlabelled_manifest = json.loads((self.unlabelled_root / "inference.json").read_text())
        self.weight_power, self.weight_cap = weight_power, weight_cap
        if min(total_steps, validation_every, accumulation) < 1:
            raise ValueError("Expected positive step budget, validation interval and accumulation")
        self.total_steps = total_steps
        self.validation_every, self.accumulation = validation_every, accumulation
        if batch_size < 2 or not 0 <= weight_power <= 1 or weight_cap <= 0:
            raise ValueError("Invalid foreground SSL batching or weights")
        super().__init__(
            dataset_root, validation_date=None,
            validation_dates=self.frozen_plan["folds"][0]["val"]["dates"],
            batch_size=batch_size, num_workers=num_workers, seed=seed, mask_background=False,
        )
        self.save_hyperparameters({
            "unlabelled_root": str(unlabelled_root), "plan_path": str(plan_path),
            "weight_power": weight_power, "weight_cap": weight_cap,
            "total_steps": total_steps, "validation_every": validation_every,
            "accumulation": accumulation,
        }, logger=False)

    def setup(self, stage=None):
        super().setup(stage)
        expected = make_foreground_ssl_plan(
            self.manifest, self.unlabelled_manifest, self.hparams.validation_dates
        )
        if expected != self.frozen_plan:
            raise ValueError("Frozen human revisions, dates, masks or unlabelled pool changed")
        selected = set(self.frozen_plan["unlabelled_train_ids"])
        self.unlabelled_rows = [
            r for r in unlabelled_rows(self.unlabelled_manifest) if r["image_id"] in selected
        ]
        self.protocol["class_weights"]["source"] = "train_water_only_inverse_sqrt_smoothed"
        train = FullFramePixels(self.root, self.train_rows, self.hparams.seed, True, mask_background=False)
        self.val_set = FullFramePixels(self.root, self.val_rows, self.hparams.seed, False, mask_background=False)
        self.train_set = PairedFrames(
            train, UnlabelledFrames(self.unlabelled_root, self.unlabelled_rows, self.hparams.seed + 100)
        )
        self.train_sampler = PairedBatchSampler(
            len(train), len(self.unlabelled_rows), self.hparams.batch_size, self.hparams.seed
        )

    def class_weights(self):
        counts = torch.tensor(
            [sum(r["counts"][k] for r in self.train_rows) for k in range(5)], dtype=torch.float32
        )
        water = (counts.sum() / (5 * counts)).sqrt().clamp(0.3, 5)
        water = (water / water.mean()).pow(self.weight_power).clamp_max(self.weight_cap)
        return torch.cat((water, torch.ones(1)))

    def set_epoch(self, epoch):
        # Sampling advances by consumed batches, independently of validation slices.
        pass

    def train_dataloader(self):
        model = self.trainer.lightning_module
        if (model.steps, model.validation_every, model.accumulation) != (
            self.total_steps, self.validation_every, self.accumulation
        ):
            raise ValueError("Foreground model/data step budgets must match")
        done = int(model.successful_updates)
        needed = min(self.total_steps - done, self.validation_every - done % self.validation_every)
        sampler = PairedStepBatchSampler(
            len(self.train_rows), len(self.unlabelled_rows), self.hparams.batch_size,
            self.hparams.seed, int(model.paired_batches_seen), max(1, needed) * self.accumulation,
        )
        return DataLoader(
            self.train_set, batch_sampler=sampler, num_workers=self.hparams.num_workers,
            pin_memory=True, generator=torch.Generator().manual_seed(self.hparams.seed),
        )

    def update_count(self, accumulation):
        return math.ceil(len(self.train_sampler) / accumulation)

    def contract_data(self):
        contract = super().contract_data()
        contract.update(
            crop=False, crop_size=None, augmentation="whole-frame horizontal/vertical flips; unlabelled ColorJitter+Blur+CutMix",
            frozen_plan=self.frozen_plan,
            total_steps=self.total_steps, validation_every=self.validation_every,
            accumulation=self.accumulation, sampling="continuous full-U-pass paired batches",
            unlabelled_root=str(self.unlabelled_root), weight_power=self.weight_power,
            weight_cap=self.weight_cap, unlabelled_supervision="conditional water grades only; fixed ROI",
        )
        return contract

    def run_metadata(self):
        metadata = super().run_metadata()
        metadata["augmentation"] = {"profile": "full_frame_flips; unlabelled ColorJitter+Blur+CutMix", "crop": False}
        metadata["unlabelled_train_count"] = len(self.unlabelled_rows)
        return metadata
```

### 11.4 固定日期Fold0计划

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/regional_annotation.py`。

make_regional_plan，原文件第15—38行，完整函数／类：

```python
def make_regional_plan(manifest, validation_dates):
    rows = manifest["samples"]
    dates = sorted(set(validation_dates))
    if not dates or len({row["image_id"] for row in rows}) != len(rows):
        raise ValueError("Need nonempty validation dates and unique manual image IDs")
    if len({row["source_image"] for row in rows}) != len(rows):
        raise ValueError("Duplicate original images in the manual snapshot")
    if set(dates) - {row["date"] for row in rows}:
        raise ValueError("Validation dates are absent from the manual snapshot")
    train = [row for row in rows if row["date"] not in dates]
    val = [row for row in rows if row["date"] in dates]
    if not train or not val or min(summarize(train)["counts"]) <= 0 or min(summarize(val)["counts"]) <= 0:
        raise ValueError("Both date-disjoint splits require all five grades")
    return {
        "status": "frozen_before_training",
        "policy": "whole dates; manual labels only",
        "snapshot_at": manifest["snapshot_at"],
        "source_revisions": {str(row["image_id"]): row["revision"] for row in rows},
        "source_counts": {str(row["image_id"]): row["counts"] for row in rows},
        "source_dates": {str(row["image_id"]): row["date"] for row in rows},
        "folds": [{"fold": 0, "train": summarize(train), "val": summarize(val)}],
        "image_size": manifest["image_size"],
        "background_policy": "GT5/255 ignored; water0-4 valid",
    }
```

通用计划函数最初记录水面分割的背景说明；双头`make_foreground_ssl_plan`将`background_policy`覆盖为背景5参与、仅255忽略，读取亦使用`mask_background=False`。

### 11.5 整图样本、未标ROI、配对及完整遍历采样

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/ssl_annotation.py`。

FullFramePixels，原文件第150—168行，完整函数／类：

```python
class FullFramePixels(AnnotationPixels):
    """Reuse human mask decoding/normalization; apply only whole-frame geometry."""

    def __init__(self, root, rows, seed, training, mask_background=True):
        super().__init__(Path(root), rows, 512, seed, False, mask_background=mask_background)
        self.full_training = training

    def __getitem__(self, key):
        epoch, index = key if isinstance(key, tuple) else (0, key)
        item = super().__getitem__(index)
        if self.full_training:
            rng = np.random.default_rng((self.seed + epoch * 1000003 + item["image_id"] * 97409) % 2**32)
            for dim in (-1, -2):
                if rng.random() < 0.5:
                    item["image"] = item["image"].flip(dim)
                    item["mask"] = item["mask"].flip(dim)
        classes = 5 if self.mask_background else 6
        assert ((item["mask"] < classes) | (item["mask"] == 255)).all(), "Invalid segmentation target"
        return item
```

UnlabelledFrames，原文件第171—195行，完整函数／类：

```python
class UnlabelledFrames(Dataset):
    def __init__(self, root, rows, seed):
        self.root, self.rows, self.seed = Path(root), rows, seed

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, key):
        from PIL import Image

        epoch, index = key
        row = self.rows[index]
        rgb = np.asarray(Image.open(self.root / row["image_path"]).convert("RGB"))
        roi = np.asarray(Image.open(self.root / row["roi_path"])) > 0
        assert roi.shape == rgb.shape[:2], "Water ROI/image shape differs"
        rng = np.random.default_rng((self.seed + epoch * 1000003 + row["image_id"] * 97409) % 2**32)
        if rng.random() < 0.5:
            rgb, roi = rgb[:, ::-1], roi[:, ::-1]
        if rng.random() < 0.5:
            rgb, roi = rgb[::-1], roi[::-1]
        x = torch.from_numpy(rgb.copy()).permute(2, 0, 1).float() / 255
        x = (x - x.new_tensor([0.485, 0.456, 0.406])[:, None, None]) / x.new_tensor([0.229, 0.224, 0.225])[
            :, None, None
        ]
        return {"image": x, "water": torch.from_numpy(roi.copy()), "image_id": row["image_id"]}
```

PairedFrames，原文件第198—210行，完整函数／类：

```python
class PairedFrames(Dataset):
    def __init__(self, labelled, unlabelled):
        self.labelled, self.unlabelled = labelled, unlabelled

    def __len__(self):
        return len(self.unlabelled)

    def __getitem__(self, key):
        epoch, labelled_index, unlabelled_index, cycle = key
        return {
            "labelled": self.labelled[(epoch * 10000 + cycle, labelled_index)],
            "unlabelled": self.unlabelled[(epoch, unlabelled_index)],
        }
```

PairedBatchSampler，原文件第213—237行，完整函数／类：

```python
class PairedBatchSampler(Sampler):
    """One complete unlabelled pass; cycle fresh, shuffled labelled samples 1:1."""

    def __init__(self, labelled_count, unlabelled_count, batch_size, seed):
        self.labelled_count, self.seed = labelled_count, seed
        self.sampler = EpochSampler(unlabelled_count, seed + 1000)
        self.batches = FullEpochBatches(self.sampler, batch_size)

    def set_epoch(self, epoch):
        self.sampler.set_epoch(epoch)

    def __len__(self):
        return len(self.batches)

    def __iter__(self):
        rng = np.random.default_rng(self.seed + self.sampler.epoch)
        order, position, cycle = rng.permutation(self.labelled_count), 0, 0
        for batch in self.batches:
            paired = []
            for epoch, unlabelled_index in batch:
                if position == len(order):
                    order, position, cycle = rng.permutation(self.labelled_count), 0, cycle + 1
                paired.append((epoch, int(order[position]), unlabelled_index, cycle))
                position += 1
            yield paired
```

### 11.6 底层读取及归一化

来源：`/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/data/annotation_segmentation_datamodule.py`。

AnnotationPixels.__getitem__，原文件第140—191行，完整函数／类：

```python
def __getitem__(self, key):
    epoch, idx = key if isinstance(key, tuple) else (0, key)
    row = self.rows[idx]
    rgb = np.asarray(Image.open(self.root / row["image_path"]).convert("RGB"))
    mask = np.asarray(Image.open(self.root / row["mask_path"]))
    if self.mask_background:
        mask = np.where(mask == 5, 255, mask).astype(np.uint8)
    if self.training:
        rng = np.random.default_rng((self.seed + epoch * 1000003 + row["image_id"] * 97409) % 2**32)
        h, w = mask.shape
        n = self.crop_size
        if min(h, w) < n:
            raise ValueError("Exported image must be at least crop_size")
        if rng.random() < 0.5 and (mask < 6).any():
            available = np.unique(mask[mask < 6])
            k = rng.choice(available)
            yy, xx = np.where(mask == k)
            at = rng.integers(len(yy))
            y = np.clip(yy[at] - rng.integers(n), 0, h - n)
            x = np.clip(xx[at] - rng.integers(n), 0, w - n)
        else:
            y, x = rng.integers(h - n + 1), rng.integers(w - n + 1)
        rgb, mask = rgb[y : y + n, x : x + n], mask[y : y + n, x : x + n]
        if rng.random() < 0.5:
            rgb, mask = rgb[:, ::-1], mask[:, ::-1]
        if rng.random() < 0.5:
            rgb, mask = rgb[::-1], mask[::-1]
        rotation = int(rng.integers(4))
        rgb, mask = np.rot90(rgb, rotation), np.rot90(mask, rotation)
    copy_info = {}
    if self.copy_paste_probability:
        copy_rng = np.random.default_rng(
            (self.seed + epoch * 1000003 + row["image_id"] * 97409 + 342651731) % 2**32
        )
        copy_info = {
            "copy_paste_donor": -1,
            "copy_paste_pixels": 0,
            "copy_paste_ignored": 0,
            "copy_paste_angle": 0.0,
        }
        if copy_rng.random() < self.copy_paste_probability:
            rgb, mask, copy_info = self._paste_severe(rgb, mask, row, copy_rng)
    tensor = torch.from_numpy(rgb.copy()).permute(2, 0, 1).float() / 255
    tensor = (tensor - tensor.new_tensor([0.485, 0.456, 0.406])[:, None, None]) / tensor.new_tensor(
        [0.229, 0.224, 0.225]
    )[:, None, None]
    return {
        "image": tensor,
        "mask": torch.from_numpy(mask.copy().astype(np.int64)),
        "image_id": row["image_id"],
        **copy_info,
    }
```

这是原类完整读取方法。双头`FullFramePixels`设置父类`training=False`、`copy_paste_probability=0`，其中裁剪、90度旋转和Copy-Paste不执行；整图翻转由`FullFramePixels.__getitem__`在读取后执行。

## 12. 本次评测代码全文

### 12.1 新旧标签同预测重评分、原图与TTA、预测保存及旧矩阵复现

来源：`/data1/tsk/cyanobacteria_mae/segmentation-v16-dual-reeval-20261127/evaluate.py`。

全文：

```python
"""Re-evaluate the fixed v1.5 dual-head best Student on v1.6 Fold0 labels."""
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import os
import subprocess
import time

import numpy as np
from PIL import Image
import torch
from torch.utils.data import DataLoader

from cyanobacteria_mae.data.ssl_annotation import FullFramePixels
from cyanobacteria_mae.models.components.dinov2_segmentation import DinoV2ForegroundNet
from cyanobacteria_mae.models.foreground_ssl_module import decode_foreground, foreground_metrics

BASE = Path("/data1/tsk/cyanobacteria_mae")
RUN = Path(__file__).resolve().parent
REPO = Path("/home/tsk/projects/cyanobacteria_mae")
TRAIN = BASE / "segmentation-foreground-ssl-800-v15-20261127"
SNAPSHOT = Path(json.loads((BASE / "segmentation-v16-20261127/preparation.json").read_text())["snapshot_root"])


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for part in iter(lambda: stream.read(4194304), b""):
            h.update(part)
    return h.hexdigest()


def cm6(truth, prediction):
    valid = truth < 6
    return torch.bincount(truth[valid] * 6 + prediction[valid], minlength=36).reshape(6, 6).cpu()


def cm5(truth, grade):
    water = truth < 5
    return torch.bincount(truth[water] * 5 + grade[water], minlength=25).reshape(5, 5).cpu()


def summarize(matrix, conditional):
    result = foreground_metrics(matrix, conditional)
    for k in range(6):
        result[f"precision_{k}"] = float(matrix[k, k] / matrix[:, k].sum().clamp_min(1))
        result[f"recall_{k}"] = float(matrix[k, k] / matrix[k].sum().clamp_min(1))
    result["iou_5"] = result["background_iou"]
    result.update(confusion=matrix.tolist(), conditional_confusion=conditional.tolist())
    present = (matrix.sum(0) + matrix.sum(1) - matrix.diag()) > 0
    assert abs(result["miou_6"] - sum(result[f"iou_{k}"] for k in range(6) if present[k]) / int(present.sum())) < 1e-12
    return result


def main():
    started = datetime.now(timezone.utc).isoformat()
    timer = time.monotonic()
    torch.set_num_threads(4)
    torch.manual_seed(42)
    np.random.seed(42)
    torch.backends.cudnn.benchmark = False
    torch.backends.cudnn.deterministic = True
    torch.use_deterministic_algorithms(True, warn_only=True)
    plan_path = BASE / "segmentation-foreground-ssl-v15-20261127/plan.json"
    plan = json.loads(plan_path.read_text())
    ids = plan["folds"][0]["val"]["ids"]
    old_root = Path(json.loads((TRAIN / "commands.json").read_text())["environment"]["CYANO_FOREGROUND_DATASET"])
    new_root = SNAPSHOT / "dataset"
    old_manifest = json.loads((old_root / "dataset.json").read_text())
    new_manifest = json.loads((new_root / "dataset.json").read_text())
    old_rows = {r["image_id"]: r for r in old_manifest["samples"]}
    new_rows = {r["image_id"]: r for r in new_manifest["samples"]}
    assert len(ids) == 43 and set(ids).issubset(new_rows)
    assert {new_rows[i]["date"] for i in ids} == {"20250416", "20250420", "20250824"}
    image_hashes = {}
    for image_id in ids:
        before = old_root / old_rows[image_id]["image_path"]
        after = new_root / new_rows[image_id]["image_path"]
        assert sha(before) == sha(after), ("Input RGB changed", image_id)
        image_hashes[str(image_id)] = sha(after)
    checkpoint_path = TRAIN / "dual/best_student_fold0.pth"
    checkpoint_sha = sha(checkpoint_path)
    checkpoint = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
    assert checkpoint["mode"] == "dual" and checkpoint["classes"] == 6 and checkpoint["step"] == 200
    module_files = [
        "src/cyanobacteria_mae/data/ssl_annotation.py",
        "src/cyanobacteria_mae/data/annotation_segmentation_datamodule.py",
        "src/cyanobacteria_mae/models/components/dinov2_segmentation.py",
        "src/cyanobacteria_mae/models/foreground_ssl_module.py",
        "src/cyanobacteria_mae/models/semantic_segmentation_module.py",
    ]
    subprocess.run(["git", "-C", str(REPO), "diff", "--quiet", "HEAD", "--", *module_files], check=True)
    protocol = {
        "status": "running", "started_at": started, "checkpoint": str(checkpoint_path), "checkpoint_sha256": checkpoint_sha,
        "checkpoint_step": checkpoint["step"], "training_labels": "v1.5", "evaluation_labels": ["v1.5", "v1.6"],
        "checkpoint_selection": checkpoint["selection"], "selection_frozen_before_v16": True,
        "network": "vit_base_patch14_reg4_dinov2.lvd142m + shared decoder + five-grade and binary-water heads",
        "dataset": str(new_root), "old_dataset": str(old_root), "snapshot_root": str(SNAPSHOT),
        "validation_ids": ids, "validation_dates": plan["folds"][0]["val"]["dates"], "samples": len(ids),
        "input_wh": [1024, 768], "pad_wh": [1036, 770], "crop": False,
        "precision": "16-mixed inference", "device": "RTX3090 physical GPU1",
        "inference_batch_size": 1, "inference_batch_reason": "Match original training validation protocol exactly",
        "decoder": "water_probability>=0.5 then five-grade argmax, otherwise background5",
        "tta": "identity + horizontal + vertical + both; average restored six-class joint probabilities",
        "metric": "global six-class confusion matrix, mean IoU for grades0..4 and background5; ignore255",
        "same_predictions_scored_against_both_label_versions": True, "input_rgb_identical": True,
        "source_commit": subprocess.check_output(["git", "-C", str(REPO), "rev-parse", "HEAD"], text=True).strip(),
        "source_file_hashes": {name: sha(REPO / name) for name in module_files},
        "rgb_hashes": image_hashes, "training_updates": 0,
    }
    dump(RUN / "protocol.json", protocol)
    data = FullFramePixels(new_root, [new_rows[i] for i in ids], seed=42, training=False, mask_background=False)
    loader = DataLoader(data, batch_size=1, shuffle=False, num_workers=4, pin_memory=True,
        generator=torch.Generator().manual_seed(10042))
    net = DinoV2ForegroundNet(mode="dual", pretrained=False, model_name="vit_base_patch14_reg4_dinov2.lvd142m",
        decoder_channels=128, feature_indices=(2, 5, 8, 11), checkpointing=True)
    net.load_state_dict(checkpoint["model"], strict=True)
    net = net.to("cuda").eval()
    matrices = {(version, variant): torch.zeros(6, 6, dtype=torch.int64)
        for version in ("v1.5", "v1.6") for variant in ("raw", "tta")}
    conditional = {key: torch.zeros(5, 5, dtype=torch.int64) for key in matrices}
    per_date = defaultdict(lambda: torch.zeros(6, 6, dtype=torch.int64))
    per_date_conditional = defaultdict(lambda: torch.zeros(5, 5, dtype=torch.int64))
    per_image = []
    for variant in ("raw", "tta"):
        (RUN / "predictions" / variant).mkdir(parents=True)
    torch.cuda.reset_peak_memory_stats()
    with torch.inference_mode():
        for index, batch in enumerate(loader):
            image_id = int(batch["image_id"][0])
            x = batch["image"].to("cuda", non_blocking=True)
            assert x.shape == (1, 3, 768, 1024)
            masks = {"v1.6": batch["mask"].to("cuda", non_blocking=True)}
            old_mask = np.asarray(Image.open(old_root / old_rows[image_id]["mask_path"])).copy()
            masks["v1.5"] = torch.from_numpy(old_mask).long().unsqueeze(0).to("cuda")
            with torch.autocast("cuda", dtype=torch.float16):
                raw = net(x).float().softmax(1)
                total = raw.clone()
                for dims in ((-1,), (-2,), (-2, -1)):
                    total += net(x.flip(dims)).float().softmax(1).flip(dims)
                variants = {"raw": raw, "tta": total / 4}
            item = {"image_id": image_id, "date": new_rows[image_id]["date"], "models": {}}
            for variant, probability in variants.items():
                prediction = decode_foreground(probability, "dual")
                grade = probability[:, :5].argmax(1)
                Image.fromarray(prediction[0].cpu().numpy().astype(np.uint8)).save(RUN / "predictions" / variant / f"{image_id:06d}.png")
                for version, truth in masks.items():
                    key = (version, variant)
                    matrix = cm6(truth, prediction)
                    con = cm5(truth, grade)
                    matrices[key] += matrix
                    conditional[key] += con
                    date_key = (version, variant, item["date"])
                    per_date[date_key] += matrix
                    per_date_conditional[date_key] += con
                    item["models"][version + "/" + variant] = {"confusion": matrix.tolist()}
            per_image.append(item)
            if (index + 1) % 10 == 0 or index + 1 == len(data):
                print(json.dumps({"phase": "evaluate", "done": index + 1, "total": len(data),
                    "elapsed_seconds": time.monotonic() - timer}), flush=True)
    results = {version: {variant: summarize(matrices[(version, variant)], conditional[(version, variant)])
        for variant in ("raw", "tta")} for version in ("v1.5", "v1.6")}
    original_record = next(r for r in map(json.loads, (TRAIN / "dual/validation.jsonl").read_text().splitlines()) if r["step"] == checkpoint["step"])
    baseline_checks = {}
    for variant, name in [("raw", "student_raw"), ("tta", "student")]:
        expected = original_record["models"][name]
        error = abs(results["v1.5"][variant]["miou_6"] - expected["miou_6"])
        baseline_checks[variant] = {"expected_miou_6": expected["miou_6"], "reproduced_miou_6": results["v1.5"][variant]["miou_6"],
            "absolute_error": error, "confusion_identical": results["v1.5"][variant]["confusion"] == expected["confusion"]}
        assert error < 0.0001, ("Original evaluation not reproduced", variant, baseline_checks[variant])
    assert sha(checkpoint_path) == checkpoint_sha
    date_results = {version: {variant: {date: {
        "samples": sum(new_rows[i]["date"] == date for i in ids),
        **summarize(per_date[(version, variant, date)], per_date_conditional[(version, variant, date)])
        } for date in plan["folds"][0]["val"]["dates"]} for variant in ("raw", "tta")} for version in ("v1.5", "v1.6")}
    report = {"status": "complete", "protocol": protocol, "results": results, "by_date": date_results,
        "baseline_reproduction": baseline_checks, "elapsed_seconds": time.monotonic() - timer,
        "peak_allocated_MiB": torch.cuda.max_memory_allocated() / 2**20,
        "completed_at": datetime.now(timezone.utc).isoformat()}
    dump(RUN / "results.json", report)
    dump(RUN / "per-image.json", per_image)
    protocol.update(status="complete", completed_at=report["completed_at"])
    dump(RUN / "protocol.json", protocol)
    lines = ["# 固定双头权重的 v1.5 / v1.6 标签重评分", "",
        "权重：原800步双头训练保存的Student最佳，第200步；43张Fold0验证图；整图1024×768，六类含背景。", "",
        "| 标签 | 解码 | 六类mIoU | 完整五级mIoU | 水面内等级mIoU |", "|---|---|---:|---:|---:|"]
    for version in ("v1.5", "v1.6"):
        for variant in ("raw", "tta"):
            m = results[version][variant]
            lines.append(f"| {version} | {variant} | {m['miou_6']*100:.2f}% | {m['miou']*100:.2f}% | {m['conditional_miou']*100:.2f}% |")
    lines += ["", "| 等级 | v1.5 TTA IoU | v1.6 TTA IoU | v1.6 Precision | v1.6 Recall |", "|---|---:|---:|---:|---:|"]
    for k in range(6):
        before, after = results["v1.5"]["tta"], results["v1.6"]["tta"]
        lines.append(f"| {k} | {before[f'iou_{k}']*100:.2f}% | {after[f'iou_{k}']*100:.2f}% | {after[f'precision_{k}']*100:.2f}% | {after[f'recall_{k}']*100:.2f}% |")
    lines += ["", "同一模型预测分别对照新旧人工标签；标签复核曾参考模型预测，复评分数用于本轮数据与模型诊断。"]
    (RUN / "report.md").write_text("\n".join(lines) + "\n")
    print(json.dumps({"status": "complete", "results": {v: {kind: {k: m[k] for k in ["miou_6", "miou", "conditional_miou"]}
        for kind, m in variants.items()} for v, variants in results.items()}, "baseline_reproduction": baseline_checks,
        "elapsed_seconds": report["elapsed_seconds"], "output_dir": str(RUN)}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
```

`foreground_metrics`、`decode_foreground`已在第10.1节完整贴出，`semantic_metrics`在第9.3节；评测脚本直接import原函数。独立核验从保存预测PNG及v1.6掩码重建6×6矩阵，再由对角线和行列和直接算mIoU，未重新调用模型。

## 13. 源码与文档核验

| 代码来源 | 文件SHA256 |
| --- | --- |
| actual-dual-resolved-config.yaml | `05190c9de8771086e14a229ae482d43aa9ac8d89a889f5c9988249335edf2f14` |
| actual-v16-evaluate.py | `b508150b7806243b95c406c3d10bf6b95acafe076736a46b95db912fa3384993` |
| actual-v16-export-snapshot.py | `02a15170e0387652d50feee6bc8f50d6deebc91e832b3bbd62c01ef64c05cc46` |
| scripts/prepare_deeplab_annotations.py | `e3a0675d7c83f462f298b0d92d2ee27879670dc0c4d183856e3fc8b90f58a38d` |
| src/cyanobacteria_mae/data/annotation_segmentation_datamodule.py | `6a002c9fcaeb7deef89607a14c8025cfa0f1a348377d441552d0bb9e14f7e39f` |
| src/cyanobacteria_mae/data/foreground_ssl_annotation.py | `dc3c7ae5376d37590fe29e8ac7ff00a961e27c87150ad2ff6be1b1d3b3b8469b` |
| src/cyanobacteria_mae/data/regional_annotation.py | `54d9a8c5ddd112eecf80214028c6f733b408221e347806ba3e87a31ad817e80f` |
| src/cyanobacteria_mae/data/ssl_annotation.py | `d90a12be36819db7445a70fba6a97b2ad1ceb2560ce6318938728c1b4ef8a493` |
| src/cyanobacteria_mae/models/components/dinov2_segmentation.py | `6bc91658e9c1e31a4a1d155327c369145e78a108b3d207877092d4331a5d04ef` |
| src/cyanobacteria_mae/models/components/ordinal_segmentation.py | `785c2be32c3f5336d4e58a03d2118b0a687b99bac2aef5d79dfcaf5495d43b64` |
| src/cyanobacteria_mae/models/foreground_ssl_module.py | `45cbd928dbb56c1b48c8ac57e8bd1188b60fdbb98621eeb89d9b00c79094da2b` |
| src/cyanobacteria_mae/models/segmentation_module.py | `d58211dab2a54aaf5ff6479de9cf99275a10fc6576b26fad7f63316d946f6b20` |
| src/cyanobacteria_mae/models/semantic_segmentation_module.py | `8526d240235a3cd972ea259ffeaa35a363982d6203611bef2ebb4437ff65f30e` |
| src/cyanobacteria_mae/models/ssl_sord_module.py | `e353509ba221bd440955e15f9401d9b34d238795ae51378ae8e911f4e5590edd` |
| src/cyanobacteria_mae/train.py | `46a95889e8b3a5144710d7877d08736915fa387e83f28dcaa431844786a9ae40` |

本文共收录21个原文件代码块／完整函数类，按上表源码哈希核对，所有Python块通过语法解析。两版原始六类矩阵各33,816,576像素，列总数一致，符合固定同一预测的复评条件。

核验事实以对应目录`run_manifest.json`、`results.json`、`verification.json`及快照`summary.json`为准。本文整理配置与源码，本次没有启动额外训练。
