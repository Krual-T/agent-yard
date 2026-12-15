---
type: Research Report
title: "蓝藻第二模块：20个任务的Benchmark、数据与已有解法"
description: "逐项明确输入输出、公开基准状态、蓝藻直接先例和外领域方法；区分现成评测与需构造的历史回放环境"
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:29:01+08:00"
sources:
  - resource: conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11
    author: human:tang-shaokun
  - resource: https://www.drivendata.org/competitions/143/tick-tick-bloom/page/650/
  - resource: https://zenodo.org/records/14230064
  - resource: https://zenodo.org/records/22084841
  - resource: https://www.mdpi.com/2227-7390/14/15/2725
  - resource: https://arxiv.org/abs/2601.13401v2
  - resource: https://arxiv.org/abs/2510.18751
  - resource: https://doi.org/10.1016/j.scitotenv.2023.161784
  - resource: https://doi.org/10.1016/j.hal.2025.103041
  - resource: https://doi.org/10.1109/jstars.2026.3656470
  - resource: https://doi.org/10.25678/000C8P
  - resource: https://www.mdpi.com/2072-4292/18/1/139
  - resource: https://arxiv.org/abs/2109.09949
  - resource: https://doi.org/10.1016/j.ecolind.2021.107822
  - resource: https://doi.org/10.1073/pnas.2214343119
  - resource: https://doi.org/10.1111/jpy.70215
  - resource: https://github.com/pommevilla/one_week_ahead
  - resource: https://github.com/marmotlab/CAtNIPP
  - resource: https://github.com/microsoft/EDDI
  - resource: https://github.com/rhoowd/sched_net
  - resource: https://doi.org/10.1073/pnas.1612424114
  - resource: https://doi.org/10.3390/math14111821
  - resource: https://zenodo.org/records/4429828
---

# 20个任务的Benchmark、数据与已有解法

2026-11-03。承接[20个迁移选题](/semantic/entities/projects/cyanobacteria/research-directions/20%E4%B8%AA%E8%BF%81%E7%A7%BB%E9%80%89%E9%A2%98.md)，回答本人追问：“具体是哪些任务？有哪些benchmark？有哪些数据集？之前有哪些方法解决？”用户的学业目标与约束以[学业规划](/semantic/entities/projects/hhu-masters-research-planning.md)为准。

**最完整的直接蓝藻竞赛基准是Tick Tick Bloom；S2-CyAN有发布的配对集、地理划分和模型代码。** 本轮还实读一份涵盖1,905个湖泊的跨湖风险研究数据包，包含派生数据、验证协议和基线。其余候选的成熟程度不同：ABCD有论文定义的基准，但完整数据需申请；SQuID有公开的通用遥感问答评测；9—20主要有蓝藻观测数据和相关先例，所拟定任务的协议或决策环境仍需构造。

本页把benchmark理解为明确的任务、数据/环境、划分或评测协议、指标与对照方法。本文所说“需构造”表示本轮未查到与该任务定义匹配的完整公开蓝藻benchmark，不表示该领域没有相关论文。下文建议的指标和验证方式会明确标注为建议，不能视为原作者已发布的协议。

## 可直接查看的基准与复现实验包

| 名称与获取状态 | 具体任务、数据和协议 | 之前怎样做 |
| --- | --- | --- |
| [Tick Tick Bloom，2022—2023](https://www.drivendata.org/competitions/143/tick-tick-bloom/page/650/)：竞赛基准 | 采样地点、日期与可用卫星/环境数据→1—5级蓝藻密度严重度。竞赛原划分为17,060训练、6,510隐藏测试；按地点隔离，四区域RMSE平均。实测标签来自CAML；影像需按坐标日期获取。[赛后开放页](https://www.drivendata.org/competitions/143/tick-tick-bloom/page/879/)明确完整竞赛观测数据已归档SeaBASS并允许署名后继续使用；本轮未核对归档样本与原测试ID的逐项映射。当前是否继续接受评测提交未核实。 | 官方[LightGBM基线](https://drivendata.co/blog/tick-tick-bloom-benchmark)、[前三名代码](https://github.com/drivendataorg/tick-tick-bloom)；[CyFi，2024](https://doi.org/10.25080/pdhk7238)为后续可用系统。严重度等级是该竞赛的任务定义，使用时保留其来源。 |
| [S2-CyAN数据发布](https://zenodo.org/records/14230064)：配对集＋论文评测 | Sentinel-2多光谱图块→像素级CyAN低/中/高三档。公开原始包训练338,459对、测试65,991对，地理隔离；64×64图块。论文938,607对属增强版本，和公开原始数量分开使用。标签为遥感算法参考值，非现场细胞或毒素实测。 | [DeepLabv3＋ResNet-18作者实现](https://github.com/cschloer/hab_detection_s2)，[原论文](https://elib.dlr.de/219745/)。标签插值到20米网格，信息尺度仍受原约300米产品限制。发布页对features/labels的描述顺序与建模方向易混淆，模型输入以作者推理代码中的Sentinel-2波段为准。 |
| [ABCD／HBI-Net，2026](https://www.mdpi.com/2227-7390/14/15/2725)：论文基准，获取受限 | 两期配准Sentinel-2→不变/出现/消退三类图；太湖、巢湖5,038对。论文定义划分及比较，主指标mIoU。完整数据需向作者申请，论文给出的预览GitHub地址实查404；本轮未获取全量集与切分文件。 | HBI-Net，并对比FC-Siam、SNUNet、BIT、ChangeFormer、ChangeMamba等。普通变化检测的直接迁移已有先例。 |
| [SQuID，2026-10修订版](https://arxiv.org/abs/2601.13401v2)：通用遥感定量问答基准 | 图像＋问题→计数、面积、距离、比例等答案；2,000题、587图、三档难度；另有75,687条训练QA，图像与评测集分离。数值按容差评价，提供参考掩膜。[数据](https://huggingface.co/datasets/PeterAM4/SQuID)及[代码](https://github.com/PeterAMassih/SQuID)可访问。 | QASR让LLM生成程序调用分割与几何算子，另比较端到端VLM及微调。它提供蓝藻量化Agent的方法和协议依据，蓝藻专用QA仍需生成。 |
| [跨湖水华风险研究包，2026](https://zenodo.org/records/22084841)：公开数据＋验证代码＋模型 | 湖泊环境与历史信息→湖年蓝藻强度、超阈与发生频率。有效研究范围1,905湖、2016—2024；含湖年表、日表、四类验证代码及固定留出湖名单。目标来自CyAN，非实测毒素。 | Ridge、RF、GBM、HistGradientBoosting、ExtraTrees；验证包括随机、留湖、逐年向未来验证和空间分块。它可支持跨湖风险与多湖事件任务，不自带主动排查的动作/成本环境。 |

**获取核查：** 前轮已读S2-CyAN的Zenodo元数据及作者代码，未下载23.4GB全量包。本轮通过GitHub API确认SQuID仓库存在、默认分支main，并以2026-10-27版的QASR为准。跨湖风险包本轮已完整下载59,516,996字节压缩包，读取README、models.py、validation.py及湖年表；表实际17,298行、113列，作者标记排除17湖后研究范围为1,905湖。尚未安装依赖、训练模型或复现论文分数。README明确原始产品与部分制图依赖未打包，派生分析表和模型代码已包含。

### 原领域已有公开数据或环境

| 对应方向 | 可借鉴的benchmark或实验实例 | 可复用的内容 |
| --- | --- | --- |
| 1 有序估计 | [CORAL代码](https://github.com/Raschka-research-group/coral-cnn)中的MORPH-II、AFAD年龄估计 | 有序输出与误差处理；蓝藻可直接沿用Tick Tick Bloom任务，而非使用人像作蓝藻标签。 |
| 2 MIL | [CAMELYON16](https://camelyon16.grand-challenge.org/)、[CLAM](https://github.com/mahmoodlab/CLAM) | 病理切片包监督、局部实例聚合与基线。 |
| 3 变化检测 | [LEVIR-CD](https://justchenhao.github.io/LEVIR/)、[ChangeFormer代码](https://github.com/wgcban/ChangeFormer) | 双时相输入、变化图评测。建筑二类变化与蓝藻出现/消退三类标签需区分。 |
| 4 去云重建 | [SEN12MS-CR-TS](https://patricktum.github.io/cloud_removal/sen12mscrts/)、[UnCRtainTS](https://github.com/PatrickTUM/UnCRtainTS) | S1/S2时序去云及不确定性；有地理划分与模型代码。覆盖一般地表，不是蓝藻云下真值。 |
| 5 光谱重建 | NTIRE 2022 Spectral Recovery／ARAD1K，[MST++](https://github.com/caiyuanhao1998/MST-plus-plus) | RGB→高光谱、MRAE/RMSE/PSNR、既有切分与模型。自然场景的光谱分布需与水体的光谱分布区分。 |
| 6 跨视角检索 | CVUSA、CVACT、VIGOR，[TransGeo](https://github.com/Jeff-Zilence/TransGeo2022) | 图像检索、Recall@K和模型；地面—卫星视角与水面近远景不同。 |
| 7 空间预报 | [SEVIR](https://github.com/MIT-AI-Accelerator/eie-sevir)气象时空任务；[NowcastNet](https://www.nature.com/articles/s41586-023-06184-4)为方法先例 | 时空生成、运动和强度变化；SEVIR与NowcastNet原论文的数据协议不是同一套，不能混称。 |
| 9 剖面 | [PGDL湖温数据](https://doi.org/10.5066/P9AQPIVD)、[作者软件](https://doi.org/10.5281/zenodo.3497495) | 稀疏深度、过程模型预训练和数据模型对照。需重新判断温度能量约束是否适用于藻蓝蛋白。 |
| 10 持续时间 | [DeepHit](https://github.com/chl8856/DeepHit)的METABRIC和Synthetic | 生存分布、删失处理；蓝藻事件定义与切分仍需构造。 |
| 11 探测偏差 | [unmarked crossbill示例](https://ecoverser.r-universe.dev/unmarked/doc/colext.html) | 多次重复调查的潜在状态/探测分离实例；不是蓝藻固定基准。 |
| 12 联合极值 | [texmex数据和示例](https://github.com/harrysouthworth/texmex) | 条件极值模型；原始Heffernan–Tawn论文实例为空气污染，洪水是该方法家族的其他应用。 |
| 13 布点 | [GP互信息选址论文](https://jmlr.org/papers/v9/krause08a.html) | 室内温度、区域降水实验中的互信息/熵/最优设计比较；蓝藻点位回放需另建。 |
| 14 主动补测 | [EDDI](https://github.com/microsoft/EDDI)的Boston Housing演示；[SM-DDPO](https://github.com/Zheng321/Deep-Reinforcement-Learning-for-Cost-Effective-Medical-Diagnosis) | EDDI代码含RAND、SING对照，但样例表不是实数据；SM-DDPO核心代码公开，医疗原数据因隐私不公开。可以借方法，不承诺其原实验开箱复现。 |
| 15 采样时机 | [POMCP](https://dspace.mit.edu/entities/publication/5210cdcc-e73d-46f1-be33-d7887e6978f4)原论文的RockSample、Battleship、PacMan | 部分可观测策略搜索方法；蓝藻时间采样环境要自己提供。 |
| 16 主动排查 | [ENS](https://github.com/shalijiang/efficient_nonmyopic_active_search)、[active virtual screening](https://github.com/rmgarnett/active_virtual_screening) | 有限候选池中逐次查询、BindingDB活性发现等原域实例；以预算内阳性发现数评价。 |
| 17 路线 | [CAtNIPP](https://github.com/marmotlab/CAtNIPP) | 合成Gaussian2D隐场、PRM路网、GP信念、航程预算和评测脚本，是较接近的可改造环境。 |
| 18 报警时机 | [tslearn早分类示例](https://github.com/tslearn-team/tslearn/blob/main/docs/examples/classification/plot_early_classification.py)使用UCR ECG200 | 分类错误与等待成本对照；未来事件报警的目标和奖励需重定义。 |
| 19 通信 | [SchedNet](https://github.com/rhoowd/sched_net) | Predator and Prey环境，限制广播数，有round-robin等对照；没有蓝藻浮标网络环境。 |
| 20 实验设计 | [DAD](https://github.com/ae-foster/dad) | Location Finding、Temporal Discounting、Death Process生成实验与信息增益评测；蓝藻响应模型不在仓库中。 |

## 20个任务逐项说明

### 1. 丰度与有序等级估计

**输入→输出：** 采样日期、地点的多光谱影像和可选环境量→细胞丰度或严重度等级。**现成协议：** 可直接采用Tick Tick Bloom的1—5级、地理隔离及区域平均RMSE；实测连续丰度回归是另外的任务设置。

**已有方法：** 官方LightGBM、竞赛前三名系统及CyFi；CORAL提供有序建模方式。CAML标签已存在，影像需匹配；S2-CyAN则提供另一套像素产品等级任务，不能把两套标签当成相同真值。关键数据和代码见上表。

### 2. 毒素风险的时空包学习

**输入→输出：** 水样周边多个图块和此前影像组成的包→该采样点实测MICX浓度或超阈概率。**数据：** [EPA NLA](https://www.epa.gov/national-aquatic-resource-surveys/data-national-aquatic-resource-surveys)已有毒素标签；2017/2022分别1,186/1,225条MICX记录，含重复访问。影像配对损失和有效包数量尚未统计。

**已有直接先例：** [Handler等2023](https://doi.org/10.1016/j.scitotenv.2023.161784)将CyAN夏季水华强度与NLA检测结果连接，建立湖级蓝藻/毒素风险模型；[模型数据发布](https://catalog.data.gov/dataset/data-for-satellites-predict-lakes-at-risk-from-cyanobacteria-and-microcystin-toxins)实际ModelData仅271行。MIL为拟借鉴的聚合方法，本轮未查到相同定义的公开蓝藻MIL基准。**建议自定协议：** 留湖/留年，AUPRC、Brier或浓度误差，并显式处理检出限。

### 3. 有方向的出现/消退变化检测

**输入→输出：** 配准双时相影像→不变/新出现/消退的像素图。**已有直接方法：** HBI-Net；ABCD论文同时比较ChangeFormer等多种方法，见上表。ABCD获取问题尚未解决；两期CyAN共同有效区域可生成替代参考标签。

**协议状态：** 使用ABCD须取得完整数据与切分；自行派生CyAN标签则需要另建按湖/时段划分。可用三类mIoU及出现/消退各自召回，后者是本任务的建议指标。该任务的输出反映时间变化，独立于单时刻场景分类。

### 4. 云下分布重建

**输入→输出：** 带空间/时间缺口的历史或前后期栅格→缺口内CI及不确定性。**数据：** 用程序遮挡CyAN有效栅格，无需人工画云下目标。**已有紧邻先例：** [Si等2025太湖Chl-a重建比较](https://doi.org/10.3390/rs17233843)，比较Kriging、SG、DINEOF、DINCAE及不同人工云遮场景。目标为Chl-a，不能写成已发布蓝藻CI云下基准。

**需构造：** 持续缺口/连片遮挡协议、按年份留出和可复用掩膜；建议RMSE及区间覆盖率。真实云下没有完整实测图，人工遮挡评测的适用范围须保留。实时恢复只用当时信息，前后期重建允许未来帧。

### 5. 蓝藻敏感波段/全谱恢复

**输入→输出：** 少波段水体反射率→620nm等敏感波段或完整光谱。**已有直接方法：** [DOABLE-Net，2023](https://iris.unitn.it/retrieve/0db06eb5-857e-443a-af82-bb4e04043cd6/Deep-Learning-Based_Retrieval_of_an_Orange_Band_Sensitive_to_Cyanobacteria_for_Landsat-8_9_and_Sentinel-2.pdf)，用Landsat/Sentinel-2波段恢复620nm虚拟橙波段，使用辐射传输模拟训练并由湖泊实测光谱验证。因此补这一波段已有直接研究。

**数据与协议：** PACE完整光谱可按传感器响应合成少波段输入，原谱作目标；[PACE蓝藻仓库](https://github.com/Chintan2108/Extending-Cyan_CI-to-PACE_OCI)提供处理案例，未提供完整配对影像训练包。蓝藻固定基准需构造；可借NTIRE协议，另评价敏感波段与CI偏差。合成退化、真实跨传感器差异及空间尺度都要明确。

### 6. 巡查近远景检索

**输入→输出：** 远景查询照片和图像库→同次报告近景照片的排序。**数据：** [bloomWatch](https://www.epa.gov/habs/bloomwatch)的报告ID作关系标签；前轮实查公开服务有1,417条公众报告，限量附件查询中333组至少3张。尚未批量检查照片视角与有效配对，也未核实训练复用条款。

**已有紧邻先例：** [CyanoTRACKER，2020](https://doi.org/10.1016/j.hal.2020.101828)融合公众报告、光谱、卫星与图像分析；本轮未查到同定义蓝藻跨视角检索基准。TransGeo在CVUSA/CVACT/VIGOR上提供可借解法。**需构造：** 按水体/报告隔离的图像检索集，建议Recall@K；重复报告同一水华的情况影响正负例定义。公众疑似报告不自动提供蓝藻确诊标签。

### 7. 未来空间分布预测

**输入→输出：** 历史CI图与当时可用的气象/水文→未来像元CI、蓝藻主导Chl-a或等级概率。**已有直接先例：** [Beal、Schaeffer，2025](https://doi.org/10.1016/j.hal.2025.103041)，佛州134湖、44,435个300米像元，预测1/2/4周，比较模型中RF表现较好。本轮未确认其完整处理后数据与切分文件公开，原始CyAN可以获取。

**邻近可参考协议：** [香普兰湖Transformer-BiLSTM，2026](https://doi.org/10.1109/jstars.2026.3656470)，过去15天特征→未来14天、五类强度各自是否出现，按2016—2021训练、2022验证、2023—2024测试，含RF、XGBoost、SVM、持续性与序列模型对照。该研究按湖区聚合，每日输出结果，不能当成未来完整空间图基准。作者声明处理集与权重公开，但本轮检查正式PDF链接、作者主页和公开仓库后仍未定位独立下载入口，因此暂列“协议可读、发布包待定位”。

**需构造：** 1—3天空间图任务的有效配对、云掩膜和独立测试期；建议有效像元误差、空间热点召回和概率校准，不以插补值当作完整实测真值。

### 8. 多源量化视觉Agent

**输入→输出：** 一幅/多期图像、栅格或监测表＋组合问题→数值/区域结果、执行程序和来源。**可用benchmark：** SQuID可直接训练/评测通用遥感定量推理；蓝藻多期、跨表查询题仍需通过GIS/SQL生成。

**已有直接蓝藻先例：** [Seg the HAB／ALGOS，2025](https://arxiv.org/abs/2510.18751)，语言引导分割和严重度预测，使用RemoteCLIP/SAM与LLaVA等；本轮未查到完整可下载的数据与固定划分，不能当作已拿到的Agent问答集。**需构造：** 蓝藻组合查询生成器、图像/湖泊隔离的QA划分和程序可计算参考答案；建议最终答案容差、工具执行成功率及证据正确性。普通RGB掩膜可提供比例，真实面积/距离需地理标定。

### 9. 亚表层藻峰与完整PC剖面

**输入→输出：** 少数深度处的PC、温度和历史数据→同一时刻完整PC剖面、峰深及区间。**数据：** [Greifen](https://doi.org/10.25678/000C8P)1—17米、0.1米间隔、通常3小时/冬季6小时；PC仅使用2020年7月更换仪器后至2023年6月的有效段，此前是藻红蛋白。[说明论文](https://www.nature.com/articles/s41597-025-04988-9)

**已有直接先例：** [2026垂向监测论文](https://www.mdpi.com/2072-4292/18/1/139)用三个采样深度处的PC与Sentinel-3建立分层RF反演。完整连续剖面重建的统一基准本轮未查到。**需构造：** 真实剖面遮挡深度、留年、剖面RMSE/峰深误差/区间覆盖。PC信号为代理指标，不含毒素真值。

### 10. 剩余持续时间与复发

**输入→输出：** 水华发生后的历史、当前持续时长与环境量→回落时间分布、短期回落和复发概率。**数据：** [NOAA WE02](https://www.ncei.noaa.gov/archive/accession/0190201)/[WE08](https://www.ncei.noaa.gov/archive/accession/0194301)或CyAN，事件标签可程序派生。浮标档案首尾时段不等于PC全程有效，需要按字段和QC读实际有效季节。

**已有直接先例：** [Rojas-Salazar等2021 HSMM](https://arxiv.org/abs/2109.09949)，对Mendota PC建立协变量依赖贝叶斯隐半马尔可夫模型，显式描述状态停留时间。DeepHit属于可借方法。**需构造：** 阈值、持续条件、短暂回落容忍和复发间隔，处理右/区间删失；建议生存概率评价、回落时间误差与校准。本轮未查到同定义的完整公开蓝藻基准。

### 11. 发生频率中的漏检偏差

**输入→输出：** 检出/未检出、有效观测掩膜、重复观测及环境条件→发生概率、探测概率与频率区间。**已有直接基线：** [Coffer等2021](https://doi.org/10.1016/j.ecolind.2021.107822)按检出周数/有效周数计算频率，处理云冰掩膜；[配套包](https://doi.org/10.23719/1520731)可查。

**重要数据缺口：** 潜在真实发生状态无完整标签；动态占据模型需要状态近似不变期间的重复探测。合并后的CyAN日图不自动提供独立重复观测，尚需确认分传感器/过境产品。此方向当前应保留为条件性探索；可做遮挡恢复与敏感性分析，尚不具备开展完整“真实频率校正”评测的条件。

### 12. 多湖联合极端事件

**输入→输出：** 多湖同期CI和可选环境量→条件超阈概率、同时受影响湖数及区间。**数据：** CyAN，或上文已发布的多湖日表；需共同有效日期与独立事件去簇。

**已有直接邻近先例：** [Carpenter等2022 PNAS](https://doi.org/10.1073/pnas.2214343119)用POT/GPD、长程相关和事件聚集分析Mendota的蓝藻极端。多湖联合尾部是拟扩展部分，可借Heffernan–Tawn方法。**需构造：** 同期事件定义、季节标准化、留年评价；建议超阈概率校准和联合事件召回。短序列不支持任意长重现期外推。

### 13. 固定监测布点

**输入→输出：** 历史CI图、候选点及K点预算→整个测试季节保持固定的坐标集合。**已有直接邻近先例：** [Birschbach等2026](https://doi.org/10.1111/jpy.70215)，在淡水St. Louis River Estuary用RF、约束排序、NMDS及冗余分析提出站点优先级与频率建议。GP互信息/次模贪心提供另一种优化依据。

**需构造：** 用训练期选点，只揭示这些点的测试期观测，用其他有效CyAN像元评价热点捕获和重建；固定候选集、K、季节与对照布局。300米产品和现实布点尺度需匹配，真实施工/供电/维护条件另需数据。本轮未查到该K点回放任务的公开统一基准。

### 14. 按需补测

**状态→动作→目标：** 已知水质、缺失掩膜与不确定性→选下一检测面板/停止→预算内保持毒素风险识别能力。**数据：** [Iowa作者仓库](https://github.com/pommevilla/one_week_ahead)及[NOAA现场多指标](https://doi.org/10.25921/11da-3x54)。自然缺失值不能作为随动作可揭示的真值。

**已有直接邻近先例：** [Rogalus、Watzin 2008](https://doi.org/10.1016/j.hal.2007.11.002)评估Lake Champlain的分级筛查/毒素复核；原Iowa研究的固定特征预报提供预测基础。EDDI/SM-DDPO提供序贯信息获取方法。**需构造：** 检测面板、项目数/相对成本、停止策略和划分；建议风险AUPRC—检测数曲线。无真实报价、时延及逐项开单轨迹，不能直接算现场金额收益。本轮未查到蓝藻主动补测基准。

### 15. 下一次何时采样

**状态→动作→目标：** 已见高频观测前缀→选择下次采样间隔→控制采样次数并减少漏峰/迟发现。**数据：** WE02/WE08实测序列回放，原始约15分钟粒度；只能在有有效目标的时间段评价。

**已有水质先例：** [DDASA，Sensors2017](https://doi.org/10.3390/s17112551)以DO/浊度调节频率，对照固定频率和ASA，能耗由模型评估。POMCP是可借策略方法。**需构造：** 间隔集合、预算、采样噪声和代价；建议采样数—漏峰/事件延迟曲线。没有自适应动作或真实唤醒能耗日志，蓝藻协议需建立。

### 16. 有限预算跨湖排查

**状态→动作→目标：** 湖泊特征、已检测毒素标签→选下一湖→固定次数内发现更多实测高毒素湖。**数据：** NLA可隐藏MICX后逐湖揭示；跨湖风险包可支持以CyAN指标为目标的另一个版本，两个目标需分开。

**已有邻近先例：** [Catherine等2008](https://doi.org/10.1016/j.watres.2008.09.028)区域分层采样分析蓝藻分布，目标为代表性估计；ENS原域研究预算内阳性发现。**需构造：** 候选池、初始已知集、跨湖/区域划分和发现曲线。静态调查回放不提供真实交通或实时动态效果。本轮未查到完整蓝藻主动排查环境。

### 17. 船载巡测路线

**状态→动作→目标：** 已见场、船位与剩余航程→下一航点→热点发现/地图重建。**已有直接先例：** [Smart Exploration…2026](https://doi.org/10.3390/math14111821)，蓝藻三维模型＋ASV＋NSGA-II/III，代码未公开、场景需索取；[AUV与卫星联合藻华采样2023](https://arxiv.org/abs/2305.00774)为海洋邻近实地研究。

**数据/可借环境：** CyAN作隐藏表层指数场，CAtNIPP提供可改造的合成IPP环境。**需构造：** 航程、岸线障碍、速度、场演化与测量模型；建议航程—RMSE/热点召回。遥感300米代理值与船载探头真值存在尺度差异；本轮未查到公开完整的蓝藻巡测benchmark。

### 18. 何时报警

**状态→动作→目标：** 固定频率到来的观测前缀→继续等/报警→权衡漏报、误报与提前量。保持观测频率固定，可与15区分。**数据：** 用程序从浮标或CyAN数据中派生阈值事件。

**已有强直接先例：** [Pace等PNAS2017](https://doi.org/10.1073/pnas.1612424114)，整湖实验以高频PC/DO的方差、自相关和Quickest Detection报警后停止营养盐输入，观察水华响应。它有真实行动结果，仍缺少所有候选报警策略的反事实收益。**需构造：** 事件定义与错误/等待代价；建议预警提前量、误报和延迟曲线。ECG200早分类可借评价形式，蓝藻最优停止基准本轮未查到。

### 19. 有限带宽上传调度

**状态→动作→目标：** 本地读数、中心最后值、信息年龄→选哪些站点上传→在发送次数有限的条件下保持中心估计与事件发现能力。**数据：** WE02/WE08少节点序列可回放，尚无真实同步大规模网络日志。

**已有水环境邻近先例：** [Wei等WRR2026](https://doi.org/10.1029/2025WR040149)，供水管网流量/压力的云预测、边缘调度与上传节约；SchedNet原域为捕食环境。**需构造：** 字节预算、信道、队列、能耗及多节点目标；建议发送数—误差/AoI/事件召回。公开PC序列没有通信动作、丢包或能耗真值，本候选的场景假设较多。

### 20. 营养盐实验设计

**状态→动作→目标：** 已做处理及响应→选下一N/P/稀释试验→以更少试验辨别限制或估计响应参数。**已有直接实验：** [Barnard等Toxins2021](https://www.mdpi.com/2072-6651/13/1/47)，[CSV/代码](https://zenodo.org/records/4429828)已有真实固定处理与生长/毒素响应。前轮实读为含标准差的宽表，独立批次有限。

**可借方法与缺口：** DAD、贝叶斯实验设计；现有数据可在已测试处理集合中隐藏—揭示。连续新剂量、未测组合需模型外推，参数化响应模拟器、成本和泛化环境均需另建。建议信息增益/参数误差—试验数曲线；不能把同批重复瓶当成独立湖泊环境。完整蓝藻自适应实验benchmark本轮未查到。

## 对选题的当前影响

**想尽快获得固定任务、对照方法与可用监督，优先阅读Tick Tick Bloom和S2-CyAN。** 前者支持现场丰度等级，后者支持遥感产品像素等级；两者都比自己从原始大档案建时空配对更省准备步骤，具体影像下载仍有工作。

**想做CV与大模型Agent，SQuID是目前最清楚的原领域起点。** 它有数据、参考掩膜、训练集、评分和程序基线；蓝藻多期/多源题需要程序生成，适合研究组合查询与执行核验。Seg the HAB提供蓝藻视觉语言先例，当前公开复现材料不足，尚不作为现成数据依赖。

**9和13的水利问题仍清楚，但需要自行规定任务协议；14—20则普遍需要构造决策环境。** 其中17有公开的可改造IPP环境；14有实际水质/毒素表格，但原域医疗数据本身不公开。11缺重复探测与潜在状态真值，19缺通信场景与网络数据，20独立环境批次少，当前优先级宜降低。这里的排序依据为任务与数据准备条件，尚未完成各拟定创新点的新颖性判定，也不替用户或导师作最终选择。
