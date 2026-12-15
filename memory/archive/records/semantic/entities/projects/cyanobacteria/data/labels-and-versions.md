---
type: Dataset Profile
title: 蓝藻数据、标签与版本
description: 分类和分割各自的标签字典、版本血缘、冻结划分与模型辅助复核边界
tags: [cyanobacteria, dataset, annotation, labels, versioning]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
  - resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-23-cyanobacteria-curation-inventory
    title: 只读核对分类与分割在线标注版本目录和冻结实验目录
---

# 蓝藻数据、标签与版本

分类与分割各自维护版本，使用“任务＋版本＋冻结时点”确定数据。页面中的分布、复核数和日期均为对应冻结或发布时的记录；在线库的最新进度需实时读取。存储位置见[数据与实验产物](/semantic/entities/projects/cyanobacteria/data/artifacts.md)。

## 当前分类标签

11月13日起，分类任务采用整图的可见水华严重程度：

| 编号 | 含义 |
| --- | --- |
| 0 | 无水华 |
| 1 | 无明显水华 |
| 2 | 轻度水华 |
| 3 | 中度水华 |
| 4 | 重度水华 |

字典标识为 `bloom-severity/v1`。11月13日上线时的编号迁移记录为：旧编号0／1／2／3／4依次换算为1／2／3／4／0，旧预测概率相应取原第4／0／1／2／3维。该记录按当时工作台解释；历史形态模型与已冻结实验仍按各自类别及版本解释。

11月14日本人说明，实践中“无／轻度／重度”三档容易产生不一致，建议使用五级。11月16—17日仍反馈相邻等级难以界定，提出交替训练复核以及兼顾邻级和错误标签的设想；当时建议与实施范围见[标签歧义研究](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)。

已确认的参照为：#3058（`DJI_20250524100906.jpg`）是经典的无明显水华；#3386（`DJI_20250901110414_0042_V.jpeg`）是经典的轻度水华，有聚集也可以归轻度。轻／中度的固定面积或浓集阈值尚未确定。[聚类复核](/semantic/entities/projects/cyanobacteria/data/image-clustering.md)保留具体样图与分歧。

对“大部分轻度、仅小片重度”的整图如何汇总，本人当时表示尚难界定，也不清楚需求方意见。这项判据继续待确认。局部像素等级与整图标签分别解释；RGB外观与水体监测等级、毒性或局部暴露风险的对应范围见[水华定义与标注口径](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md)。

## 分类版本血缘

旧形态分类 → 11月13日起五级严重程度 → v1.1全量重标 → v1.1.1冻结复核快照 → NIMA辅助复核得到v1.1.2 → 再次辅助复核得到v1.1.3 → 11月25日最新在线修订接续为v1.1.4。旧形态与五级程度之间的任务变化单独保留。

| 版本／时点 | 有效标签与变化 | 对应用途 |
| --- | --- | --- |
| 旧形态分类 | 颗粒状、带状、片状、片状堆积、无蓝藻水华；4,161张历史资产 | [源码恢复与旧成绩](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md)、[MAE v2](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md) |
| v1.1，11月19日 | 4,161张均已人工保存；0—4级为821／770／1507／849／214 | [v1.1原图、专家、路由及测试](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) |
| v1.1.1，11月20日21:04冻结 | 本轮复核380张，相对冻结人工基线改类271张；有效分布825／765／1667／788／116。相对前次实际训练快照改类281张，两项差值的基线不同 | [E0重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md)、[损失筛选](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md)、[NIMA专家](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) |
| v1.1.2，11月21日18:17冻结 | 754张人机分歧均完成复核，其中400张改类；分布724／754／1883／686／114 | [NIMA原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) |
| v1.1.3，11月22日14:16冻结 | 本轮382张有保存记录，相对v1.1.2改级111张；分布710／707／1968／666／110 | [重度诊断](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)、[固定NIMA预测重评分](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md) |
| v1.1.4，11月25日22:03发布 | 接续原在线v1.1.3的4,161张图片及其中383张的本轮保存记录，相对v1.1.2改级112张；分布710／706／1969／666／110。与11月22日v1.1.3冻结相比，仅#3338从1改为2 | 当前分类人工修订入口；预测继续沿用v1.1.2标签训练的NIMA第19轮EMA，[接续与部署](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md) |

有效标签采用 `coalesce(label, original_label)`；本轮未复核图片继承冻结的上一版人工标签。模型预测供本人看图复核，人工标签与模型标签分别保存。完整迭代流程、各轮模型来源和上线证据见[工作台历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分类标签与模型的逐轮迭代2026-11-21本人确认)。

**v1.1.1是独立训练发布快照。** 当时在线v1.1继续接收复核，冻结SQLite内部仍可能带v1.1元数据；其数据和协议位于v1.1.1实验运行根。11月23日实查在线分类目录为v1.0、v1.1、v1.1.2、v1.1.3；11月25日新增v1.1.4。是否存在同名在线目录不决定v1.1.1实验是否存在。当前分类旧四版标为弃用并保留入口，状态与来源由[版本记录](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)维护。

## 分类的固定划分与评分

五级分类的6∶2∶2日期划分包含：

| 集合 | 独立原图来源 | 日期数 | 三场景×三强度变体 |
| --- | ---: | ---: | ---: |
| 训练 | 2,128 | 37 | 19,152 |
| 开发验证 | 710 | 25 | 6,390 |
| 测试 | 709 | 22 | 6,381 |

另614张缺少可信日期的图片排除在这套划分外。v1.1.1、v1.1.2沿用来源、顺序与日期分组，分别替换冻结标签；变体继承原图的来源和日期。各版类别分布及逐项核对由其[实验记录](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)维护。

训练标签、评分标签分别登记。v1.1.2修订了67张验证标签，因此各版原标签上的训练曲线与固定旧预测按新标签重评分回答不同问题。模型辅助复核曾查看含训练、验证与既有测试来源的全库预测；“本轮未新增测试推理”与“测试来源从未参与复核”分别按实验事实说明。v1.1的多项测试已在11月19—20日使用。

最新日期折外实验是在训练来源内部另划目标日、教师训练日和校准日，再在既有开发集评价。三次路由头初始化共享同一日期划分，原图的九个变体也相关联；日期折、随机种子与变体数分别计量。[完整协议](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

## 分割标签与版本

旧二值数据集V1/V2与工作台标注版本v1.x是两组名称。二值V1包含1,200对、29个日期；固定日期划分为821／186／193张、17／6／6日。V2有3,200对、81日，与V1有1,186个同名来源且掩膜口径不同，重合与历史测试边界见[早期数据审查](/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md)。

五级分割中，**水面0—4级正常参与监督，背景5和忽略255分别存储**。DeepLab v1.2.1训练读取时把背景5映射为255忽略，0级清水仍是有效水面类别。具体水域来源、推理与区域编码见[DeepLab实验](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)。

| 工作台版本／快照 | 内容与来源 | 状态记录 |
| --- | --- | --- |
| v1.0 | 原始二值掩膜：0无水华、1水华 | 11月25日起标为弃用，保留只读查看 |
| v1.1 | 三类分割：0无水华、1轻度、2重度 | 11月25日起标为弃用，保留历史标注和草稿 |
| v1.2 | 五级人工标注基线 | 后续训练读取带时点的人工保存快照 |
| v1.2.1 | 继承88份人标；四组DeepLab各对其余1,112张推理，正式初稿采用CE＋Dice | 11月21日按等级归组，含背景在内最多6区，等级像素不变；11月25日本人确认弃用，保留89份保存记录，独有#1为原样保存模型初稿，详见[核验](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md#分割1实际保存了什么) |
| v1.3 | 11月24日按本人要求覆盖为156张可信人标训练的DeepLab结果；排除杜的标注 | 发布时继承156份人标、导入1,044张待复核预测；详见[本轮协议](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) |
| v1.4 | 11月26日合并v1.3的202份与v1.2独有14份最新可信人标，排除杜来源 | 正式工作台已上线，初始216张已标注、984张待复核；[合并与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md) |
| v1.5 | 合并v1.4后续257张及v1.2漏筛3张，按实际保存者排除杜来源，保留本人在原杜任务上的重标 | 11月26日16:21正式发布，初始260张已标注、940张待复核；[来源核查、任务转移与导出](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) |
| v1.6冻结快照 | 11月27日15:26接续v1.5最新260张完成人标，47张新保存、46张实际改级，其中12张在原重标队列之外 | 原尺寸分区与语义标签完整保存，另有兼容原训练的1024×768导出；线上编辑仍为v1.5；[逐图差异、尺寸与双头重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) |

11月24日晚，本人确认将v1.2后补14份和v1.3新标15份合并到v1.2，共185份可信人标，按129训练／56验证完成三组损失对照。原qirz的任务和已完成进度已迁到tangshaokun；历史操作者保留。来源、原尺寸像素比例与固定日期划分见[185张实验](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md)，账号进度见[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md#qirz进度与任务转到tangshaokun2026-11-24)。

v1.2.1的88张和11月24日v1.3的156张均全部用于训练，验证与测试清单为空；更早70张快照的43训练／27验证是独立的历史探索。v1.3最初的GPT五图预标已覆盖，五图留出评测仍按原试点的标签与协议回看。详见[分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)、[自动标注试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md)和[工作台版本历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分割标注版本2026-11-15)。

## 新增原图与材料

11月9日另导入2,946张待标注原图，尚无分类或轻重标签，未自动并入上述冻结实验。设备、采集间隔、压缩包导入和独立来源清单见[原图盘点](/archive/records/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md)。全部图像、标签快照、实验矩阵、预测与权重的位置见[产物清单](/semantic/entities/projects/cyanobacteria/data/artifacts.md)。
