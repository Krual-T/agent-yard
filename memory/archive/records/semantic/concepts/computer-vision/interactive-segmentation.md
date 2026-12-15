---
type: Research Report
title: 蓝藻分割人工修订：跨领域交互实践与工作台建议
description: 2026-11-21跨领域修订调研；限制源等级、独立锁定及画笔已落实，智能涂鸦与效率对照仍待实验
status: draft
tags: [cyanobacteria, segmentation, annotation, interaction]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - resource: conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251
    title: 本人询问怎样局部调整分割结果、能否按图层保护其他分区，并要求多参考其他领域
    author: human:tang-shaokun
  - resource: https://slicer.readthedocs.io/en/latest/user_guide/modules/segmenteditor.html
    title: 3D Slicer Segment Editor：Editable area、覆盖规则、画笔及撤销
  - resource: https://www.ilastik.org/documentation/pixelclassification/pixelclassification
    title: ilastik Pixel Classification：涂鸦、随机森林、实时预测及不确定性引导
  - resource: https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html
    title: QuPath Pixel classification：小而多样的训练样例与预测覆盖层
  - resource: https://docs.qgis.org/3.44/en/docs/user_manual/working_with_vector/editing_geometry_attributes.html
    title: QGIS 3.44：共享边界拓扑编辑、吸附和避免重叠
  - resource: https://docs.gimp.org/3.0/en/gimp-dialogs-structure.html
    title: GIMP 3.0：可见性、像素锁及透明通道锁
  - resource: https://docs.cvat.ai/docs/annotation/annotation-editor/objects-sidebar/
    title: CVAT：独立控制对象和类别的锁定与显隐
  - resource: git://cyanobacteria_mae/2e65da7da011c6b22bdd9337f0637108fca15fbe/tools/annotation_workspace/
    title: 02时22分调研时的v1.2.1源码及隔离浏览器验收，后续实施见区域编辑器记录
    author: agent:jarvis
---

# 蓝藻分割人工修订：跨领域交互实践与工作台建议

2026年11月21日02:22形成的调研结论是：建议现有工作台采用**按污染等级管理、按局部范围修改、保护已经确认的像素**的交互方式。优先补齐“仅修改选中等级”和锁定，再增加像素画笔；涂鸦驱动的自动预测作为后续辅助方式。用户继续在熟悉的工作台上修改模型初稿。

03:14，用户要求补齐后，限制修改范围、独立显隐、整级或局部锁定、像素画笔及持续按等级归组已上线v1.2.1，当前操作和验收统一见[区域编辑器](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md#局部修订与保护2026-11-210314已上线v121)。下文保留调研时的分析与能力快照。智能涂鸦和蓝藻人工修订效率对照尚未开展。

本次核对五个方向的官方文档：医学分割、生物与病理影像、遥感GIS、图像编辑、通用视觉标注。

## 为什么适合按等级管理、局部操作

任务的最终产物是一张像素标签图：每个水面像素对应0–4级之一，背景单独遮罩。0级表示水面无水华，与背景有明确区别。用户修正某个位置时，需要确定目标等级、修改范围，以及哪些已确认像素应当保留。

按等级归组可以让列表保持简洁；圈选、笔刷和局部保护则决定一次操作实际影响哪里。例如，图中多处不相连的2级可以显示在同一组内，用户只将左下角的一块改为3级。局部修改记录保存在历史中，列表仍按类别显示，避免随着每次修订不断增加顶层分区行。调研时人工圈选产生的独立分区仍直接显示在列表中；后续实施已将其保留在内部，并按等级显示。

## 各领域的做法及迁移条件

| 领域与官方来源 | 文档确认的机制 | 对蓝藻任务的建议 |
| --- | --- | --- |
| 医学影像：[3D Slicer](https://slicer.readthedocs.io/en/latest/user_guide/modules/segmenteditor.html#masking-options) | Editable area限制允许修改的位置；另有覆盖其他分割的规则，支持画笔、轮廓及撤销 | 选定允许修改的等级，再在局部圈选或刷涂；默认保护背景及锁定区域 |
| 生物与病理影像：[ilastik](https://www.ilastik.org/documentation/pixelclassification/pixelclassification)、[QuPath](https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html) | 用户提供少量类别样例，实时查看像素分类覆盖层并补充错误样例；ilastik提供不确定性图 | 涂鸦可以辅助生成候选；先预览，再限定范围应用，保留人工已经确认的区域 |
| 遥感GIS：[QGIS](https://docs.qgis.org/3.44/en/docs/user_manual/working_with_vector/editing_geometry_attributes.html#topological-editing) | 拓扑编辑联动共享边界；避免重叠模式会裁切新增多边形的重叠部分 | 岸线和大块边界可借鉴吸附与边界一致性；像素标签修改同步完成旧类移出与新类移入 |
| 图像编辑：[GIMP](https://docs.gimp.org/3.0/en/gimp-dialogs-structure.html) | 图层可见性与像素锁独立；锁透明通道时，笔刷作用于已有不透明范围 | 每级提供独立显隐和保护控制；“只改当前等级”借鉴对已有范围的限制 |
| 通用视觉标注：[CVAT](https://docs.cvat.ai/docs/annotation/annotation-editor/objects-sidebar/) | 对象支持独立锁定、显隐；Labels页支持按类别锁定和隐藏 | 显示、当前操作对象与锁定分别表达，保护规则覆盖各类修改操作 |

医学工具的覆盖模式需要按任务选择。Slicer允许分割之间重叠，适用于某些解剖结构表示；蓝藻五级训练标签采用互斥类别，最终每个像素保留一个等级。把一片区域从2级改成3级时，这些像素同时退出2级并进入3级。

GIS的共享边界编辑会同步改变邻接对象。借鉴它时，要明确一次边界修订会改变这条边上像素在相邻两类之间的归属，并保护圈外区域。它适合保持岸线、地块等边界一致；水华内部细碎且边界模糊的纹理，建议主要用栅格圈选和画笔修订。

QuPath建议使用小而多样、各类数量大致均衡的训练样例，避免大量重复外观淹没其他模式。这对局部涂鸦很有参考价值，但它的像素分类设置与现有DeepLab全量训练不同，不能直接作为训练采样或损失设置的结论。[QuPath官方说明](https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html#annotating-effectively)

## 建议的默认操作

以“左下角部分2级应改为3级，旁边4级已经正确”为例：

1. 在2级组中进入局部修订，目标选择3级。
2. 圈住错误位置，或用画笔刷过；默认只允许改其中原为2级的水面像素。
3. 圈内其他等级、背景、已锁定像素保持；圈外所有像素保持。
4. 查看原图与修订覆盖层，发现误判就撤销。继续沿用当前的自动保存方式。

这一默认规则可以表达为：实际修改范围＝本次圈选或笔刷范围∩允许修改的原等级∩允许编辑的水面∩未锁定区域。界面直接呈现“把本区域内的2级改为3级”，用户无需理解掩膜运算。

需要同时重画多个等级的边界时，另提供明确的“局部重画”模式，在圈定范围内指定可覆盖的类别。背景默认受保护；岸线识别有误时，进入“修水面范围”操作，允许背景与水面之间转换，并由用户明确水面等级。

建议保留六个类别组：背景、0、1、2、3、4级。没有出现的等级可以折叠。每组独立控制显隐；已确认的局部区域也能保护，避免为了保护一个局部而锁住全图同级区域。直接整组改级属于全图该等级的批量操作，应让作用范围清楚可见。

## 画笔和涂鸦分别解决什么

**像素画笔直接修最终标签。** 选定目标等级，在允许范围内刷涂，适合修小块误分、补边缘和处理局部碎片。类别边缘采用明确的像素归属；覆盖层透明度只影响显示。擦除需要明确结果，不能让“擦掉颜色”隐含地把水面变成背景或清水。

**涂鸦给算法提供类别示例。** ilastik从用户涂鸦计算特征、训练随机森林，再预测其他像素；追加样例后会更新预测。QuPath也提供标少量区域、实时预测和继续补样例的流程。因此，涂鸦很适合“这块是2级、那块是3级，帮我扩展相似纹理”，应用前需要看到算法准备改动的范围。[ilastik官方说明](https://www.ilastik.org/documentation/pixelclassification/pixelclassification)、[QuPath官方说明](https://qupath.readthedocs.io/en/stable/docs/tutorials/pixel_classification.html)

建议将涂鸦示例、算法候选和最终人工标签分别保存。人工已经确认的区域受保护，候选仅在指定局部应用。不确定性图可辅助找待检查位置，同时要人工检查明显错误、罕见等级和不同场景；自信的模型预测也可能出错。

具体可行性仍需在蓝藻图上试跑。先用不同光照、反光、粗糙聚集和油漆面样例观察颜色及纹理特征能否区分等级；采用更强特征或交互模型时也要验证本任务效果。SAM类边界工具可辅助确定轮廓，污染等级继续依据分级准则确定。

## 调研时的v1.2.1能力快照（02:22）

回看本会话02:22之前的源码检查和隔离浏览器验收，当时能力如下。后续能力更新见本页开头的实施链接；训练与预标统一见[DeepLab实验记录](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)。

| 操作或能力 | 调研时状态及影响 |
| --- | --- |
| 模型预标按等级归组 | 已上线；初稿最多六组，同级不相连区域共用一组；逐像素等级保留 |
| 局部自由圈选、多边形赋级 | 已有；圈外等级保持，圈内会覆盖已有分区，包括其他等级及背景 |
| 整组改级 | 已有；当前组的全部像素一起改级，可能位于图上多处 |
| 勾选显示与选择 | 已有；取消勾选隐藏覆盖层，像素仍可能被圈选操作覆盖 |
| 撤销、重做、自动保存 | 已有；可恢复误操作，沿用现有最终标签的自动保存方式 |
| 人工局部修订形成独立分区 | 已有；初稿的六组上限不代表修订后始终只有六行 |
| 独立区域锁、仅改当前等级 | 尚未提供用户可操作的完整能力 |
| 直接像素画笔、涂鸦分类 | 尚未提供 |
| 只读模型初稿与修改差异切换 | 尚未作为本方案实现；现有“参考标注”不能直接等同于该能力 |

当时的操作建议：先调低覆盖层透明度看清原图，使用局部圈选或多边形准确包住错误位置，闭合后赋正确等级，再检查边缘；误改及时撤销。多边形可以用Enter或双击闭合。当时圈选会修改圈内所有覆盖到的类别，应避免带入已正确的相邻等级和背景。

## 实现顺序与验收建议

建议优先按下面顺序补能力，沿用现有工作台、等级规则、圈选和自动保存：

1. **限制与保护。** 显隐、当前操作对象、锁定独立；默认仅改允许的源等级，背景默认保护；已确认局部可锁定。保护规则同时作用于圈选、批量改级和模型候选应用。
2. **高频局部操作。** 增加像素画笔；仍按等级显示列表，将局部修订细节放到操作记录；保留撤销、原图查看与透明度调节。
3. **辅助复核。** 增加只读模型初稿及修改差异查看，便于发现本轮到底改了哪里。
4. **智能涂鸦。** 在上述编辑范围与保护规则建立后，试做少量样例驱动的候选预览，再评价是否确实节省人工。

正式实施时，选取整块错级、边界错误、小块误报、背景误入和相邻等级模糊等实际案例做操作验收。先验证圈外变化为零、保护区域变化为零、标签互斥、撤销及刷新一致，再记录单图修订耗时和误改次数。是否继续增加智能工具，依据实际修订时间和标签质量决定。

这份建议基于各工具公开机制和调研时工作台的具体行为。核心修订能力已完成操作验收，真实蓝藻人工修订的效率对照仍待开展。
