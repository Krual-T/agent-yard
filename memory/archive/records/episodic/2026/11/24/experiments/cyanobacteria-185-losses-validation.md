---
type: Experiment Record
title: 185张五级分割的三组损失与日期留出验证
description: 合并29份新增可信人标，统一v1.2；129张训练与56张验证日期隔离，batch32比较CE、SORD和EMD加Dice
status: stable
tags: [cyanobacteria, segmentation, ordinal-regression, validation]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - resource: conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7
    author: human:tang-shaokun
    title: 要求统计新增标注像素、7∶3划分、三组对照，确认合并185张并将qirz进度任务转到tangshaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-24-segmentation-185-losses
    author: agent:jarvis
    title: v1.2标注合并、账号任务转移、原尺寸像素统计、日期分组与CPU门禁
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-24-segmentation-185-losses
    author: agent:jarvis
    title: ec754eb源码快照、A100 GPU1的三组40轮训练与同一56张验证集评估
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-24-severe-recall-audit
    author: agent:jarvis
    title: 重度召回的混淆方向、逐日期分布与40轮冻结裁剪回放
  - resource: https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.loss.CrossEntropyLoss.html
    title: 类别加权交叉熵的官方定义
  - resource: https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data
  - resource: https://lightning.ai/docs/pytorch/stable/api/lightning.pytorch.callbacks.ModelCheckpoint.html
---

# 185张五级分割的三组损失与日期留出验证

11月24日晚，本人新增人工标注并要求按7∶3留出验证，运行CE＋Dice、SORD（KL）＋Dice、EMD²＋Dice三组。实时核对后，新增共29张：v1.2后补14份、v1.3新标15份，加原156份得到185份；本人确认使用合并后的185张。训练状态和最终分数见下文。

## 标签来源与统计

按本人后续指令，将15份v1.3新标补回v1.2，另14份已经在v1.2；新增29份的原人工保存者均为qirz。随后将qirz全部已完成进度和待标任务转到tangshaokun。185份标签的原归属为qirz84份、孔星宇101份，迁移后训练快照的任务负责人为tangshaokun84份、孔星宇101份；保存历史继续记录实际操作者。[账号转移、网页核验与恢复](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md#qirz进度与任务转到tangshaokun2026-11-24)

仅使用这185份已保存人标。按合并前各自来源库核对原归属、最后保存者与保存历史，排除杜星宇来源，所用源标签中杜的保存事件为0。15份导入标签与v1.3源记录的mask、regions逐字节一致；其余原标签保留。冻结文件为R740运行根的`source-dataset/annotations/v1.2/review.sqlite3`，来源核验在`annotation-audit.json`。之后的在线修改不进入本轮冻结快照。

下表为**185张原尺寸人工掩膜**的面积统计，比例分母是水面0—4级像素合计1,969,681,226。右两列为导出1024×768后、按固定划分用于训练或验证的像素量。

| 等级 | 原尺寸像素 | 占有效水面 | 训练像素，129张 | 验证像素，56张 |
| --- | ---: | ---: | ---: | ---: |
| 0级 | 402,454,366 | 20.4325% | 16,786,335 | 9,185,121 |
| 1级 | 688,095,027 | 34.9343% | 31,576,844 | 12,896,759 |
| 2级 | 605,983,426 | 30.7656% | 27,650,536 | 11,458,510 |
| 3级 | 145,107,608 | 7.3671% | 6,483,270 | 2,879,035 |
| 4级 | 128,040,799 | 6.5006% | 5,992,844 | 2,266,833 |

背景原尺寸283,282,102像素，占整图有效与背景合计的12.5738%；背景单列，不进入五级比例。训练读取将背景5映射到255忽略，水面0级正常训练。原尺寸统计与训练导出统计分别保留，导出后0—4级比例为20.4217%／34.9701%／30.7519%／7.3617%／6.4947%。

## 固定划分与共同配方

共16个采集日期，按整个日期分组为129张训练、56张验证，占69.7297%／30.2703%，两侧日期与图片均无交叉，测试清单为空。采用[同组不跨两侧的分组留出原则](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data)；实际实现枚举日期子集，先取图片数占比最接近30%的候选，再最小化五个等级各自验证像素占比偏离30%的平均绝对值，并以日期字典序处理并列。该规则与最终名单均在运行任何模型前固定，详见`freeze-split.py`与`split.json`。

验证日期为20250417、20250420、20250423、20250425、20250915，共5日；训练为其余11日。两侧均有五级像素。训练集的类别权重仅按129张训练标签的像素量计算，采用逆平方根、裁剪0.3—5后归一化。

共同网络为DeepLabV3+／MiT-B3，全网络微调，同一ImageNet初始化文件；seed42、batch32、crop512、4个数据worker、16-mixed、A100物理GPU1。1024×768导出，每图每轮一次裁剪，翻转与90度旋转，50%等级中心采样；AdamW head学习率5e-4、encoder实际2e-5，warmup一轮、余弦调度。三组均训练40轮，早停关闭，每轮验证；按验证集全图汇总的MAP解码五级mIoU最高值保留`best.ckpt`，另保留`last.ckpt`。[检查点选模接口](https://lightning.ai/docs/pytorch/stable/api/lightning.pytorch.callbacks.ModelCheckpoint.html)

三组分别为CE＋0.5 Dice、SORD（KL）＋0.5 Dice、EMD²＋0.5 Dice。SORD软目标为平方等级距离、T=1；EMD²为四个有效CDF阈值平方差之和，系数1。共同Dice对硬标签one-hot，按批中有真实支持的类别平均；主项按真实类别标量权重归一化。具体公式和损失测试见[前一轮记录](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md#损失与共同条件)。

## 验证结果

三组均完成40轮，22:32:48完成统一复评与协议核对。主表使用各自按验证mIoU选出的最佳权重，统一MAP解码；只统计真实水面0—4级，汇总56张、38,686,258个有效像素的5×5混淆矩阵后计算指标。背景5与忽略255不评分，未叠加上游水域裁剪。

| 方法 | Macro-MAE↓ | Cumulative mIoU↑ | QWK↑ | SMR↓ | mIoU↑ | 中度Recall↑ | 重度Recall↑ | 最佳轮次 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| CE＋0.5 Dice | 0.557926 | 55.4697% | 0.745329 | 4.3240% | 35.0807% | 76.2521% | 33.5981% | 12 / 40 |
| SORD(KL)＋0.5 Dice | 0.484823 | 59.1943% | 0.774320 | 3.4932% | 38.7882% | 85.3942% | 35.7295% | 39 / 40 |
| EMD²＋0.5 Dice | 0.502359 | 60.0480% | 0.763018 | 3.1620% | 36.4971% | 76.8783% | 55.4768% | 13 / 40 |

SORD本轮的mIoU、Macro-MAE、QWK和中度Recall领先；与CE相比，mIoU提高3.7075个百分点，Macro-MAE下降0.073103。EMD²的Cumulative mIoU、SMR和重度Recall较好，重度Recall为55.4768%，高于SORD的35.7295%。以区域平均质量选模型时优先SORD；重度漏检的代价较高时保留EMD²作为对照，之后用新日期与人工修订耗时验证取舍。

Macro-MAE按真实等级等权，单位是等级步数；QWK为二次加权κ。SMR取所有有效像素中绝对等级误差≥2的比例。Cumulative mIoU在本轮明确为“≥1、≥2、≥3、≥4”四个累计正类IoU的平均值，各阈值数值保存在`requested_metrics.cumulative_iou_by_threshold`。中度、重度Recall分别为精确命中3、4级的召回。定义统一维护在[评价指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md#185张实验使用的七项汇报口径2026-11-24)。

三组固定权重另作统一有序中位数解码，mIoU分别为CE33.5533%、SORD36.1965%、EMD²36.3106%，仅作解码敏感性分析。主表始终使用MAP。推理导出的网络权重相同，`deeplab-water.pt`默认解码元数据为有序中位数；复现主表时需显式采用MAP。

独立复评与训练验证使用相同的CPU float32输入归一化，再传至GPU做16-mixed前向；MAP mIoU与训练日志中最佳值相差均小于1e-6。CE首次复评曾在GPU归一化，产生约3.4×10⁻⁶的浮点差，已另存`evaluation-ce_dice-gpu-normalization/`，正式汇总使用CPU归一化重算结果。三个QWK均与scikit-learn加权Cohen κ交叉核对至1e-12以内；累计阈值IoU与SMR另用合成真值／预测逐像素核对。

这是单seed、一次按日期分组的留出对照，56张验证图同时用于选模，尚无独立测试集。原156张训练集评分与本轮留出分数的用途和样本不同，分别保留在各自实验记录。


## 重度Recall排查（2026-11-24）

本人追问为何中度Recall较高、重度较低，以及训练是否考虑不平衡。复核冻结配置、真实训练损失实现、验证混淆矩阵和每图／日期统计，确认本轮使用了三项处理：训练集像素逆平方根类别权重、按有真实支持的等级平均的Multi-class Dice、50%按当前图已有类别引导裁剪。0—4级权重为0.8634、0.6295、0.6727、1.3893、1.4450；重度单像素主损失权重约为1级的2.30倍、为中度的1.04倍。三组相同。加权CE的作用与[PyTorch定义](https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.loss.CrossEntropyLoss.html)一致，SORD和EMD的自定义主项也按真实等级标量加权。

按原seed42与确定性种子策略，逐图逐轮回放129×40=5,160次512裁剪；背景先转255，翻转和90度旋转不改变像素计数。得到：

| 项目 | 中度3级 | 重度4级 |
| --- | ---: | ---: |
| 训练原图中的有效像素占比 | 7.3266% | 6.7724% |
| 裁剪后有效像素占比 | 7.3943% | 7.2705% |
| 出现该级的训练图 | 81 / 129 | 36 / 129 |
| 出现该级的训练裁剪 | 2,744 / 5,160 | 1,280 / 5,160 |
| 该级占比最多的训练日期 | 20250826，52.5021% | 20250824，88.4170% |

原图比例的分母为129张训练图0—4级像素合计，区别于上文全185张统计。裁剪将3、4级的像素份额拉得接近；每张图每轮一次的策略仍让重度的图像／裁剪覆盖较少。类别引导在当前图已有类别中选择，未额外重复抽取含重度图片。训练集重度像素中88.4170%来自20250824，验证集重度像素中85.1575%来自20250915；以整日期留出，检测的是跨日期表现。不同日期外观和标注边界对误差的贡献，适合结合难例复核及采样对照继续区分。

统一MAP的混淆结果：

| 方法 | 中度Recall | 中度Precision | 重度Recall | 重度Precision | 真实重度→中度 | 真实重度→轻度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CE＋Dice | 76.2521% | 31.2604% | 33.5981% | 77.6371% | 28.5946% | 37.7989% |
| SORD＋Dice | 85.3942% | 35.6555% | 35.7295% | 85.5104% | 39.4884% | 24.7821% |
| EMD²＋Dice | 76.8783% | 27.9622% | 55.4768% | 77.2737% | 21.4917% | 23.0305% |

SORD将17.8235%的有效水面预测为中度，真实中度占7.4420%；预测为重度的面积占2.4483%，真实重度占5.8595%。中度Recall85.3942%伴随Precision35.6555%，体现中度区域过度预测；真实重度39.4884%落到中度、24.7821%落到轻度。重度Precision85.5104%则反映其重度判定较保守。

重度表现随日期变化：SORD在20250417、20250420、20250423、20250915的Recall4分别为7.3758%、70.4316%、28.6729%、37.8999%；20250425没有真实4级，记N/A。EMD²在上述四日分别为2.3759%、82.3381%、42.6901%、61.0642%。整体重度Recall对20250915这一天有较强依赖。各日期混淆矩阵先核对汇总等于正式全验证矩阵，再计算分日结果。

训练权重和Dice针对类别不平衡，当前采样针对图内已有类别，选模目标为五级平均IoU；三者均未单独设定重度漏检成本。像素占比接近后重度场景覆盖仍集中，以及验证中偏向中度的预测分布，是本次确认的具体问题。建议下一步优先增加不同日期的重度样例，并在固定验证划分上对照含重度图片／裁剪的采样策略，同时跟踪3、4级Precision、Recall与IoU；EMD²保留作重度识别候选。采样改变的实际收益需通过该对照确认。

本次只读分析未重训或更换模型。脚本`analyze-severe-recall.py`与完整`severe-recall-analysis.json`保存在R740原运行根；统计包含类别权重、原图覆盖、精确裁剪回放、两种解码的混淆方向及逐日期结果。

## 实现与产物

R740独立分支`user/tangshaokun/segmentation-losses-holdout`的`ec754eb3cd2b2d684a8abbe07fb773f7772dcf05`已合入本地main，新增多日期验证配置、可指定标注版本的导出和原尺寸像素统计，训练导出支持迁移后的tangshaokun归属。5项定向检查通过，覆盖日期无交叉、权重仅来自训练集、无效日期拒绝、0级与背景区分及原尺寸面积；完整CPU门禁201项通过、6项GPU检查按项目约定排除。

R740运行根为`/data1/tsk/cyanobacteria_mae/segmentation-185-losses-20261124/`，包含来源库快照、导出数据、统计与划分、来源核验、三组启动与评估脚本、账号转移与备份核验、源码bundle及CPU日志。A100运行根为`/home/zhoujunyu/tsk-segmentation-185-losses-20261124/`，使用ec754eb独立源码快照；`holdout-<method>/`保存每组Hydra配置、CSV、best／last检查点，`evaluation-<method>/`保存验证结果、逐图预测及可加载的五级推理权重。三组推理权重、Hydra配置、训练CSV、逐图评估、七项指标汇总与运行清单已同步到R740运行根的`a100-results/`；原best／last训练检查点继续保存在A100。`comparison.json`包含协议一致性核对、完整混淆矩阵、两种解码与七项指标；`summary.csv`为对照表，`completion.json`记录成功状态。三组实际训练分别耗时7分50秒、7分59秒、7分53秒，总训练与复评约25分钟。本轮完成验证实验并保存候选权重，网站v1.3现有预标快照继续见[156张发布记录](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)。
