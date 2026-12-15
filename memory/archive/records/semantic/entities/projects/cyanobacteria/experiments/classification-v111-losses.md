---
type: ExperimentReport
title: "蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断"
description: "同一710张原图验证的损失筛选、CORAL解码纠正和阈值学习率对照"
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-23T12:39:46+08:00
sources:
  - resource: s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/inventory-manifest.json?versionId=48422f85-4021-4e9f-accb-29b4ad85f880
    title: 11月23日两机正式验证报告与逐轮CSV轮数
  - resource: git://lifekernel/b0ee6b84/wiki/projects/cyanobacteria/classification-severity-training.md
    title: 整理前的完整记录与原始来源
---

# v1.1.1八项有序损失对照（2026-11-21）

## 最终结果（11月23日整理时核对）

两机正式报告均已落盘：八项方法都完成了训练及Macro-MAE／Macro-F1双best独立验证。原生CORAL完成60轮，CE＋期望分数MSE完成27轮；原R740旧CORAL错误解码任务的队列仍记interrupted，正确重跑位于独立运行根。阈值学习率1e-3追加任务按本人要求暂停于5轮，另列诊断对照。

以下最低Macro-MAE与最高Macro-F1分别取各自选择的权重，括号为训练轮次。对象为同一710张v1.1.1原图验证集、seed42，报告均标记test_opened=false。

| 方法 | 完整训练轮数 | 最低Macro-MAE（轮次） | 最高Macro-F1（轮次） |
| --- | ---: | ---: | ---: |
| E0参考 | 28 | 0.175158（16） | 80.6302%（17） |
| CE＋RPS | 28 | 0.169200（16） | 81.5415%（16） |
| CORN | 26 | 0.157393（14） | 81.8059%（16） |
| SORD | 25 | 0.165398（13） | 81.5251%（22） |
| NIMA式EMD | 25 | 0.158479（13） | 82.6054%（13） |
| SugarViT三项KL | 40 | 0.193625（28） | 74.7199%（40） |
| SLACE | 24 | 0.168053（12） | 80.1027%（17） |
| CE＋期望分数MSE | 27 | 0.182049（15） | 80.8101%（15） |
| CORAL原生解码 | 60 | 0.467914（60） | 39.5023%（46） |

NIMA的最高F1与CORN的最低Macro-MAE继续领先本轮固定配方筛选。八项结果包含各自输出头、损失及必要解码差异；旧15轮CORAL错误解码结果退出方法排名，输出头拟合诊断和阈值提速追加任务独立报告。

本次只读取已经生成的validation_report.json与逐轮CSV。两机报告路径、选中checkpoint、指标与轮数的冻结摘要见[本次只读清单](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/inventory-manifest.json?versionId=48422f85-4021-4e9f-accb-29b4ad85f880)。后续NIMA专家与路由见[独立实验](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)。

## 启动与11月21日进度记录


本人要求把此前提到的未试候选都安排训练，与E0对照，随后明确选择“先完成八项损失对照”。本轮范围为SORD、CE＋CDF/RPS、NIMA式EMD、CORAL、CORN、SugarViT式三项KL、SLACE、CE＋期望分数MSE；完整DeQA-Score、Q-Scorer、ArtiMuse另留后续。原“先讨论、不训练”的限制据本轮授权结束；范围确认见[事前判断与回答](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-21--未试分类候选的实验范围)。

**北京时间14:11核查：六项完成双best独立验证，两项训练中。** CE＋RPS、CORN、SORD、NIMA式EMD、Sugar KL、SLACE已完成；KL共40轮，SLACE共24轮，两者均已严格重载双best，独立验证与CSV所选成绩一致。CE＋期望分数MSE已自动接续，尚未完成首轮验证。原生CORAL完成37轮，当前Macro-F1 37.5032%、Macro-MAE0.492258；阈值学习率追加对照仍按本人要求暂停于第5轮，单独报告。本轮为固定超参、种子42的首轮筛选，全部在相同710张v1.1.1验证图片上计分，测试集保持封存。

以下两列分别取各自选模指标的best，CORN、SORD及E0的两列对应不同checkpoint；均已重新加载EMA权重独立验证：

| 方法 | 完整训练轮数 | 最佳Macro-MAE ↓（轮次） | 最佳Macro-F1 ↑（轮次） |
| --- | ---: | ---: | ---: |
| E0参考 | 28 | 0.175158（16） | 80.6302%（17） |
| CE＋RPS | 28 | 0.169200（16） | 81.5415%（16） |
| CORN | 26 | 0.157393（14） | 81.8059%（16） |
| SORD | 25 | 0.165398（13） | 81.5251%（22） |
| NIMA式EMD | 25 | 0.158479（13） | 82.6054%（13） |
| SugarViT三项KL | 40 | 0.193625（28） | 74.7199%（40） |
| SLACE | 24 | 0.168053（12） | 80.1027%（17） |

当前CORN的最佳Macro-MAE最低，相对E0降低约10.1%；NIMA的最佳Macro-F1最高，比E0提高1.9752个百分点。SLACE的最佳Macro-MAE优于E0，最佳F1略低；KL两项最佳均落后于E0。本人已明确后续专家／pooled及路由只选NIMA，见[专家实验](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md)。

按主指标Macro-MAE选中的同一份模型比较其他指标：

| 方法／轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | QWK ↑ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| E0／16 | 0.175158 | 80.3065% | 0.205634 | 0.902408 | 1.2676% |
| CE＋RPS／16 | 0.169200 | 81.5415% | 0.198592 | 0.906183 | 1.1268% |
| CORN／14 | 0.157393 | 81.5890% | 0.208451 | 0.903755 | 0.8451% |
| SORD／13 | 0.165398 | 80.7658% | 0.214085 | 0.901706 | 0.8451% |
| NIMA式EMD／13 | 0.158479 | 82.6054% | 0.200000 | 0.903446 | 1.2676% |
| SugarViT三项KL／28 | 0.193625 | 72.8225% | 0.245070 | 0.894400 | 1.4085% |
| SLACE／12 | 0.168053 | 78.9904% | 0.236620 | 0.892968 | 0.9859% |

### 各方法同期曲线（10:41快照）

本人要求按轮次比较各方法并画折线图。从两机正式CSV采集E0及八项损失的完整轮验证指标，以从1开始的训练轮次对齐。当前7个方法有有效曲线；CORAL采用修正后的原生阈值计数，旧15轮错误解码结果排除。SLACE、CE＋期望分数MSE尚待启动。曲线保留原始波动，止于各方法实际完成轮次。

四面板图上排为前10轮、下排为完整记录，左列Macro-MAE、右列Macro-F1；E0为黑色虚线，阴影为前5轮骨干冻结阶段。第10轮的直接同期比较如下：

| 方法 | 第10轮Macro-MAE ↓ | 第10轮Macro-F1 ↑ |
| --- | ---: | ---: |
| E0 | 0.190448 | 75.5249% |
| CE＋RPS | 0.189659 | 75.6593% |
| CORN | 0.195821 | 74.2547% |
| SORD | 0.171023 | 77.7920% |
| NIMA式EMD | 0.168031 | 79.5226% |
| SugarViT三项KL | 0.316481 | 57.9245% |
| CORAL原生解码 | 0.562673 | 32.3695% |

第10轮NIMA的两项指标领先，F1比E0高3.9977个百分点；SORD的F1高2.2671个百分点。KL到第24轮F1为70.1297%，E0同期77.0198%，差6.8901个百分点；对应Macro-MAE分别为0.210566／0.220409。CORAL第17轮F1为33.9395%，E0同期80.6302%，仍明显偏低。完整曲线显示NIMA、CORN在第13—16轮达到各自主指标best后回落，SORD的后期曲线较平稳。图固定为10:41快照，训练继续。

交付图为[PNG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/v111-loss-comparison-20261121-1041/loss-curves.png?versionId=5fd59a09-8727-4c05-bc4c-0f2c07e464a3)、[SVG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/v111-loss-comparison-20261121-1041/loss-curves.svg?versionId=927f7bb5-3526-49e2-90f8-9220e476dc5c)，逐轮对照为[CSV](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/v111-loss-comparison-20261121-1041/same_epoch_metrics.csv?versionId=1622cc5b-0b67-4c9e-bf45-10c90c196562)。持久副本在R740原损失运行根的`comparisons/20261121-1041/`，同时保留`curves.json`、`summary.json`和绘图脚本`plot_curves.py`；本机交付目录为`tmp/cyanobacteria/v111-loss-comparison-20261121-1041/`。09:33和10:18旧快照保留。

### SugarViT三项KL进度（10:41）

A100的`sugar_kl`已完成24轮，控制器2726607、训练3223496均存活，没有显存等待或错误。第24轮同时刷新当前双best：Macro-MAE0.210566、Macro-F1 70.1297%，MAE0.264789、QWK0.888641、跨至少两级错误率1.5493%。此处为训练期验证记录，最终双best独立重载验证尚待训练结束。

| 轮次 | KL Macro-MAE ↓ | E0同期 Macro-MAE ↓ | KL Macro-F1 ↑ | E0同期 Macro-F1 ↑ |
| --- | ---: | ---: | ---: | ---: |
| 9 | 0.315689 | 0.191342 | 57.4194% | 73.8966% |
| 12 | 0.284856 | 0.186369 | 61.0279% | 77.1524% |
| 20 | 0.229395 | 0.211254 | 67.3639% | 78.7122% |
| 24 | 0.210566 | 0.220409 | 70.1297% | 77.0198% |

KL的F1同期差距从第12轮16.1245个百分点缩小到第24轮6.8901个百分点；第24轮Macro-MAE较E0同轮低0.009843。保留原配置继续完成本次筛选，原有Macro-MAE早停patience12与双best规则不变，测试集未打开。原始曲线及同期差值位于A100运行根的`comparison.json`与`runs/sugar_kl/csv/`；后续队列仍为SLACE、CE＋期望分数MSE。

### CORAL解码修正与独立重跑

最初统一argmax的适配存在缺陷：CORAL共享分数的四个偏置在第15轮为`[1.12485,0.84454,0.39593,0.11108]`，将阈值概率转为五类概率再argmax，在该偏置范围下仅能选中0、4级；正式验证中间三级F1均为0。此次异常归因于Jarvis引入的解码适配错误，旧成绩退出方法排名。原训练损失与梯度不变，但选模、早停受错误预测影响，因此完整重启该项。

旧任务已停止，保留15轮CSV、best、last及`coral-decoder-correction.json`。修正后采用作者原生的四个原始阈值logit大于0的计数，覆盖0—4级；训练指标、双best选模、独立EMA验证与断点恢复统一使用该规则。源码提交`a216b2c1fd341ddd40e88a9ee817304c6e670587`已集成R740本地main，其他七项继续使用原源码，训练配方与数据不变。新增回归覆盖全部五级可达、偏置交叉、训练与离线验证一致、完整轮恢复；160项CPU测试通过、6项可选GPU未选，Ruff通过，真实图片GPU短训及严格checkpoint重载通过。09:03:16在独立运行根启动新的CORAL队列，未沿用旧任务权重或优化器。

09:07确认新任务已完成第1个完整轮，优化器global_step178；验证Macro-MAE0.753118、Macro-F1 20.8990%，五级F1均非零，中间三级已可输出。训练、控制器和逐轮比较记录器均存活，未处于显存等待。

### CORAL原生重跑仍偏低：阈值与输出头诊断

本人指出CORAL修正后仍异常偏低。只读加载第12轮best的EMA，在相同710张验证图片上重算，Macro-F1 33.0605%、Macro-MAE0.549268均复现；125张1级图有94张被判为0，130张3级图有110张被判为4。五级共享分数的均值依次为`[-5.198,-1.703,-0.666,0.377,4.245]`，已呈有序排列。

该checkpoint的四个EMA偏置为`[1.093289,0.819791,0.421272,0.145910]`，总跨度0.947379，初始跨度0.75；四条分界线挤在共享分数的`[-1.093,-0.146]`之间。固定这组偏置、对单个硬标签最小化CORAL BCE时，分数的最优解满足`sum(sigmoid(score+bias))=y`：1级最优分数−1.75156，原生计数预测0；3级最优分数0.51142，原生计数预测4。这个条件分析与实际错分方向一致，阈值尚未充分拉开是当前明确的优化瓶颈。

输出层结构及初始化与[作者CoralLayer](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/layers.py)核对一致；[四阈值损失](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/losses.py)及[原生计数](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/dataset.py)也逐项核查。第14轮raw／EMA偏置均有更新，学习率和优化器步数正常，参数有限；偏置沿用了共同的head LR1e-4。

为量化输出头瓶颈，独立提取第12轮EMA的训练／验证融合特征；仅使用2128张训练图片，分别重新拟合偏置、共享分数尺度＋偏置、完整线性头＋偏置，验证集只用于计分。该诊断保持骨干和融合特征固定，使用原类别加权四阈值BCE，与正式八项训练隔离；测试集不读取。运行脚本、特征、逐图汇总和拟合结果保存于新CORAL运行根的`diagnostics/20261121-thresholds/`，启动脚本为`diagnose_thresholds.py`。原CORAL正式配置继续运行。

诊断约9分28秒完成。L-BFGS最多200次迭代，均仅拟合训练集；原模型训练集计分同样使用无增强输入。结果如下：

| 第12轮固定特征的输出头 | 训练Macro-F1 | 验证Macro-F1 | 验证Macro-MAE |
| --- | ---: | ---: | ---: |
| 原EMA输出头 | 37.4414% | 33.0605% | 0.549268 |
| 仅重新拟合四个偏置 | 79.6109% | 74.9583% | 0.275927 |
| 重新拟合分数尺度＋四个偏置 | 84.9895% | 77.6777% | 0.191589 |
| 重新拟合完整线性头＋四个偏置 | 95.0187% | 71.2681% | 0.284141 |

仅调四个偏置就提高验证F1约41.90个百分点；加入一个分数缩放参数后提高约44.62个百分点，表明当前特征已具备较好的等级区分能力，输出阈值的优化是主要瓶颈。完整线性头在此无正则拟合中出现较大的训练／验证差距。独立公式检查包含随机软标签和原类别权重，与作者log-sigmoid公式的损失差为0、最大梯度差1.49e-8。

另做CPU控制：从相同第12轮偏置开始，固定共享分数，仅在训练集上用AdamW（weight decay0.05、无EMA）继续2000步。唯一变量为偏置学习率：

| 偏置学习率 | 训练BCE | 验证Macro-F1 | 验证Macro-MAE |
| --- | ---: | ---: | ---: |
| 1e-4 | 1.163885 | 45.6383% | 0.414373 |
| 1e-3 | 0.792067 | 72.6383% | 0.257421 |
| 1e-2 | 0.709802 | 74.4419% | 0.276188 |

诊断后建议追加CORAL阈值偏置单独使用1e-3学习率的端到端对照，其他配方保持原值；该档在此控制中Macro-MAE最低。本人随后回复“试试”，已按下节启动独立正式训练。上述拟合与学习率控制属于输出头诊断，单独保存，不计入八项正式方法的排名。

[诊断图PNG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/coral-threshold-diagnosis-20261121/coral-threshold-diagnosis.png?versionId=764cb27e-6940-4dba-9227-e2ef8373dd3c)及[SVG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/coral-threshold-diagnosis-20261121/coral-threshold-diagnosis.svg?versionId=7169c562-75e5-43ba-a64f-e823339b49d8)已生成并视觉核对；JSON、两张图、绘图脚本及学习率控制脚本均保存在上述远程诊断目录，本地交付在`tmp/cyanobacteria/coral-threshold-diagnosis-20261121/`。

### CORAL阈值学习率1e-3追加对照（11:14启动，11:43暂停）

本人澄清要暂停CORAL任务后，11:43:48向本项控制器、训练和比较记录器发送SIGINT；三个精确匹配的自有进程均已退出，队列记为interrupted，文件全部保留。最后完成5轮，Macro-F1为33.0049%、Macro-MAE为0.602742。last及Macro-MAE／Macro-F1 best三个完整checkpoint均已CPU重载，标记完整轮，epoch为5、global_step为890，包含三个优化器参数组。暂停及恢复证据保存在本运行根的`user-pause.json`；以后可用同源码、同配方加`--resume`恢复。本次只暂停阈值提速追加对照，原生CORAL独立任务及A100剩余损失队列继续运行。以下为此前启动及11:32的四轮历史快照。

本人授权后，11:14:14在R740的GPU0启动独立正式训练。四个`classifier.bias`从公共head参数组移入单独组，基础学习率设为1e-3；共享分数与其余头仍为1e-4，骨干仍为5e-6。三组均保留weight decay0.05，阈值组沿用头部的3轮预热及余弦衰减，绝对最低学习率5e-7。原生阈值计数解码与CORAL损失不变。

与原生CORAL固定配方逐项比对模型、数据、训练器、回调、监控指标及初始化配置，仅新增`model.threshold_lr=0.001`；独立工作树、运行目录和数据软链接路径已归一后核对。仍用同一份v1.1.1冻结清单（2128／710／709张，37／25／22个日期组）、同一SigLIP2外部预训练、种子42、冻结5轮、batch2×累积6、16-mixed、增强、MixUp、EMA和辅助任务；从新头、新优化器和新EMA开始。最多60轮，以验证Macro-MAE早停patience12，训练后独立验证Macro-MAE／Macro-F1双best。测试集保持封存。

- 源码：`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-coral-threshold-lr`，分支`user/tangshaokun/classification-v111-coral-threshold-lr`，提交`e8b595943e0dd31da915c51d8a73af0b76142131`；已快进集成R740本地main，原标注工作区的其他改动保留。正式启动时来源工作树干净，后台进程占用期间保留。
- 正式运行根：`/data1/tsk/cyanobacteria_mae/classification-severity-v111-coral-threshold-lr-20261121`。`data`软链接到原v1.1.1 E0冻结数据；原始CORAL运行根继续保留并训练，用于同期比较。
- GPU0显存上限30%、启动前至少8192MB空闲；实际检查有9167MB空闲，显卡同为RTX 3090。11:14:59确认控制器2827390、训练2827734、比较记录器2827391均存活，状态running，无资源等待或错误。
- 启动参数为`scripts/run_ordinal_sequence.py --methods coral --coral-threshold-lr .001`，其余见`launch.json`。该参数进入队列身份及完整轮恢复契约；默认未指定时保留原两组优化器。新增三组预热、余弦、无预热解冻重置及恢复回归。

验证：164项CPU回归通过，6项可选GPU未选，Ruff通过。使用真实图片、真实预训练、骨干不冻结完成3轮×4训练batch＋1验证batch的隔离GPU短测；last为global_step12、EMA更新9次，偏置确有更新，检查点保存三个参数组，基础学习率为`[5e-6,1e-4,1e-3]`，阈值组恰含四个偏置组成的一个Parameter。严格重载EMA后，在同一短测验证batch的原生预测和两项监控指标均与训练记录一致。

11:17:07正式CSV记录的预热期骨干／其余头／阈值组实际学习率为`1.6667e-6／3.3333e-5／3.3333e-4`；11:29确认阈值组已达到基础学习率1e-3，其余头为1e-4。

**11:32:38核查前四个完整轮次：新CORAL完成4轮，控制器、训练和比较记录器均存活，无错误或资源等待。** 新CORAL四轮Macro-MAE依次为0.736932、0.808562、0.733557、0.655659，第2轮回落后连续两轮改善。下表统一取第1—4轮的训练期验证记录，各轮F1均为Macro-F1；末列为第4轮Macro-MAE，按该列升序排列。

| 方法 | 第1轮F1 | 第2轮F1 | 第3轮F1 | 第4轮F1 | 第4轮Macro-MAE ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| SORD | 44.53% | 57.13% | 59.83% | 64.33% | 0.3070 |
| CORN | 34.18% | 48.05% | 49.38% | 61.03% | 0.3393 |
| CE＋RPS | 37.53% | 40.92% | 47.94% | 52.67% | 0.4156 |
| E0 | 36.13% | 40.14% | 46.16% | 51.59% | 0.4259 |
| NIMA式EMD | 21.41% | 39.84% | 50.98% | 45.34% | 0.4533 |
| SugarViT式KL | 41.72% | 33.96% | 43.76% | 44.62% | 0.4709 |
| CORAL，阈值LR1e-3 | 22.03% | 19.64% | 22.79% | 28.37% | 0.6557 |
| CORAL，原阈值LR1e-4 | 20.90% | 18.49% | 20.65% | 22.82% | 0.7377 |

第4轮新CORAL相较原版F1提高5.5456个百分点、Macro-MAE降低0.082014；同期E0的F1高出新CORAL23.2206个百分点。SORD和CORN在这个早期窗口领先；新CORAL的阈值提速已带来改善，仍与其余候选存在较大差距。前5轮骨干冻结；该项随后按本人要求暂停于第5轮，未进入第6轮解冻阶段。

该快照中原版CORAL完成23轮、继续运行；Sugar KL完成33轮，第33轮F1为73.0187%、Macro-MAE0.199694，当前最佳Macro-MAE为第28轮0.193625。SLACE、CE＋MSE仍待Sugar KL结束后接续。CE＋RPS、CORN、SORD、NIMA均已完成训练，表中统一使用其历史第1—4轮记录。

四轮[曲线PNG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/first-four-curves.png?versionId=4da6da5d-79ed-46b3-bfab-b76c8e52aef7)、[SVG](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/first-four-curves.svg?versionId=25010700-f4d6-4c7a-bf39-011406a220e9)和[逐轮CSV](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/same_epoch_metrics.csv?versionId=9ba21bdd-3fe7-4dc2-8ab9-13c3165387e6)已生成；同目录保留`curves.json`和`plot_curves.py`，原始证据仍在两机各运行根的逐轮CSV。测试集保持封存。

准备记录见`preparation.json`，唯一配方差异与依赖版本见`recipe-verification.json`，短测及重载证据见`smoke-verification.json`和`smoke/`。正式运行仍由`sequence.json`、`runs/coral/`、`logs/coral.log`与`reports/coral/{macro_mae,macro_f1}/`追踪；`comparison.json`和`comparison.md`每分钟保存相对E0的同期指标，原始CORAL另从其独立运行根对齐。此次追加对照单独报告。

### 固定方法参数与状态

| 方法 | 固定目标或参数 | 10:41状态与队列 |
| --- | --- | --- |
| CE＋CDF/RPS，`ce_rps` | 原E0 CE＋1.0倍Squared-CDF；四个有效边界取均值 | R740完成28轮及双best验证 |
| CORAL，`coral` | 共享线性分数＋四个独立偏置，四阈值BCE求和；原生阈值计数解码 | R740修正后完成17轮，训练中 |
| CORN，`corn` | 四条件logit，按有效样本／阈值对数归一化 | A100完成26轮及双best验证 |
| SORD，`sord` | `q(i|y)∝exp(-abs(i-y))`，α1 | A100完成25轮及双best验证 |
| NIMA式EMD，`nima_emd` | r=2的CDF均方根距离；单人标签用点分布 | A100完成25轮及双best验证 |
| SugarViT式三项KL，`sugar_kl` | 标签分布KL＋高斯期望KL＋相邻移位对称KL；σ0.6，三项系数均1 | A100完成24轮，训练中 |
| SLACE，`slace` | 作者SLACE_max的频次邻近目标与累计概率CE，α1 | A100后续第1项 |
| CE＋期望分数MSE，`ce_mse` | 原E0 CE＋0.1倍0—4级期望分数MSE | A100后续第2项 |

历史启动：02:33:22，R740启动CE＋RPS；02:34:19，A100启动CORN。02:40时两项分别完成1／2轮，正式双best与last均为完整轮。首轮E0／CE＋RPS／CORN的Macro-MAE为0.793610／0.668529／0.702444，Macro-F1为36.1332%／37.5342%／34.1825%；CORN第2轮Macro-MAE0.466307、Macro-F1 48.0525%。逐轮同期差值继续由运行根的比较文件保存。

### 共同条件与必要差异

直接复用21:04冻结的v1.1.1清单、标签、日期组和来源顺序，训练／验证／测试为2128／710／709，614张缺少可信日期继续排除。R740的`data`链接到原E0冻结数据；A100仅重定位逐图`image`路径，其他行值保留，逐项核对三个集合的数量与五级分布，记录于`preparation.json`。在线复核的后续改动不进入本轮。

沿用SigLIP2 Base五视图及同一官方图像预训练、文本原型、增强、MixUp、EMA和辅助任务；每项重新初始化分类头、优化器与EMA，未从已训练E0 checkpoint初始化。batch2×累积6、16-mixed、确定性训练、梯度检查点；骨干／头学习率5e-6／1e-4，最低5e-7，weight decay0.05，冻结5轮、预热3轮、最多60轮。保存验证Macro-MAE／Macro-F1双best，Macro-MAE早停patience12，完成后自动独立验证两份best。`recipe-verification.json`核对候选公共配置与E0一致。

CE两项保留E0原有逐维类别加权与均匀平滑0.1。替换目标按原始类别的训练频次加权；SORD、高斯标签替换均匀平滑，其余有序目标用硬标签。MixUp按硬标签损失的加权期望扩展；CORN保留按当前microbatch有效风险对数归一化的公式。SLACE将精确的训练类别计数保存进checkpoint，不用验证频次或批内估计。存在性辅助项仍沿用`label>0`的历史约定。

**E0与七项候选采用五类概率argmax；修正后的CORAL采用原始阈值logit大于0的计数。** CORAL的训练损失使用原始阈值logit；其诊断概率对累计概率取前缀最小值后转为五类概率，不参与原生阈值计数。CORN以条件概率连乘得到累计概率，再取五类argmax。独立验证另存期望等级、四舍五入预测、阈值计数预测及对应指标，作为解码诊断。Sugar KL使用作者的相邻截断向量归一化，不作首尾环绕。完整公式、配置差异与文献来源在代码仓库`docs/classification-v111-loss-sweep.md`。

两机依赖均为torch2.5.1+cu121、Lightning2.5.6、Hydra1.3.2、timm1.0.28。本人随后允许升级依赖；本轮已用等价三角矩阵乘法解决CUDA浮点累加在严格确定性模式下的兼容问题，保留原环境。两台GPU吞吐与浮点结果可能不同，成绩记录保留实际主机。训练源码提交`8f957f4ce1bca5670a16009b9f579ab6cdf5979e`，已快进集成R740本地main；主标注工作区的其他改动保留，本次训练未操作标注服务。

### 运行与后续查询入口

| 主机／10:41状态 | 正式运行根 | 控制器／训练／比较记录器PID |
| --- | --- | --- |
| R740旧队列：CE＋RPS成功，CORAL修正前已中断 | `/data1/tsk/cyanobacteria_mae/classification-severity-v111-losses-20261121` | 原1071289／1785969／1071290，均已退出 |
| R740新CORAL，GPU1，显存分配上限45% | `/data1/tsk/cyanobacteria_mae/classification-severity-v111-coral-native-20261121` | 2371370／2371679／2371371，均存活 |
| A100 Sugar KL，GPU1，显存分配上限15% | `/home/zhoujunyu/tsk-classification-severity-v111-losses-20261121` | 2726607／3223496／2726608，均存活 |

R740开发工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-loss-sweep-20261121`，分支`user/tangshaokun/classification-v111-loss-sweep`；A100的`code/`由同一提交的Git bundle克隆，两个队列启动时源码均干净。工作树在后台训练期间保留。运行源码、命令、PID与启动时间在`launch.json`；状态在`sequence.json`，每项训练在`runs/<method>/`，日志在`logs/`，独立验证输出在`reports/<method>/{macro_mae,macro_f1}/`。

新CORAL使用独立工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-coral-decoder`，分支`user/tangshaokun/classification-v111-coral-decoder`；正式启动时提交`a216b2c`、源码干净。新运行根保留`smoke-status.json`、`smoke/`，正式训练位于`runs/coral/`；原运行根保留CE＋RPS有效结果和CORAL旧产物，未覆盖。两个原工作树均为后续结果复现保留，新工作树由训练进程占用。

`scripts/compare_loss_curves.py`每分钟更新运行根的`comparison.json`与`comparison.md`，合并恢复前后的CSV，保存前10轮及后续各轮的五项验证指标、两种best和相对E0同期差值。R740读取原E0的28轮CSV，A100读取同一CSV副本`baseline/`。本轮测试集保持封存；E0参考为下一节已完成的v1.1.1验证结果。

验证完成：157项完整CPU回归通过，6项可选GPU测试未选；末次定向回归42项通过，Ruff通过。八项均完成真实预训练、未冻结骨干、2轮×每轮2个训练batch＋1个验证batch的独立GPU短测；A100另完成CORN同样短测。短测保留在`smoke-v2/`、`smoke-v3/`和A100的`smoke-corn/`，与正式输出隔离。首次短测暴露CUDA确定性限制，后续发现中文运行记录的编码问题；已修正等价运算并显式设置UTF-8，正式启动前全部通过。队列在每项训练及独立验证前检查空闲显存，遇子进程错误停止并保留状态，支持同源码、配置与完整轮checkpoint恢复。
