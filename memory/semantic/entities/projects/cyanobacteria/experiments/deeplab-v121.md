---
type: Experiment Record
title: DeepLab水面五级有序分割与v1.2.1
description: 11月21日02:04已更新7860的v1.2.1；1112张预标按污染等级归组、最多6区，等级像素不变，88份人标保留
status: stable
tags: [cyanobacteria, segmentation, deeplab, ordinal-regression, annotation]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - resource: conversation://codex/01a1f82f-fd22-7842-93ae-cb3cb09ac251
    author: human:tang-shaokun
    title: 人工标注全量训练DeepLab并覆盖v1.2.1；11月21日明确模型预标只按污染等级归组，同级不相连区域也合为一组
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-segmentation-grade-groups
    author: agent:jarvis
    title: 本人明确授权更新后，2e65da7于02:04更新7860；1112张按等级归组、88份人标逐字节保留，正式qirz桌面及390px页面验收通过
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-20-deeplab-full-v121
    author: agent:jarvis
    title: 88张全量训练四组各40轮，分别推理1112张剩余图，固定最终权重与有序中位数解码
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-deeplab-full-v121-publish
    author: agent:jarvis
    title: 448b3fc合入main并发布正式7860，88份人标逐字节保留，1112张像素核对及正式qirz页面验收通过
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-20-deeplab-water-ordinal
    author: agent:jarvis
    title: 上一轮70张快照的日期留出探索，四组最佳权重验证及统一解码和RPS补算
---

# DeepLab水面五级有序分割与v1.2.1

本人要求直接用人标训练DeepLab，允许加入kongxingyu、优先qirz，版本为v1.2.1；指定四组损失比较，并明确“背景是要mask的，水面可以有无水华”。11月20日晚新增标注后，本人要求全部训练，不设验证或测试集，对剩余图片生成初稿并覆盖v1.2.1。以下为最新交付；旧留出实验单列为历史。

## 全量训练与推理

11月20日23:26（北京时间）只读冻结v1.2的88张保存标签：qirz32、kongxingyu56，覆盖10个日期。88张全部训练，验证和测试列表为空。四组均完成固定40轮，使用最终last.ckpt，关闭验证、早停和best选模。

背景5在训练读取时映射为255忽略，原255保持忽略；**水面0—4级正常参与监督**。推理水域来自冻结上游OV3 baseline区域ID>0，不读取人工等级；水域内预测0—4，水域外存5。原图1200张，四组各对其余1112张完成推理。

SMP DeepLabV3+／MiT-B3、ImageNet初始化、全网络微调，四组相同公共初值、seed42、batch4。1024×768导出、512裁剪，几何增强保持颜色；每图每轮一次裁剪，50%均匀空间位置、50%均匀已有等级中心。类别权重由全部训练水面像素计算。AdamW head5e-4、encoder实际2e-5，warmup1轮后余弦调度。

四组为加权CE＋0.5 Dice、条件风险集CORN＋0.5 Dice、基线＋1.0 Squared-CDF、基线＋0.1 CSNP。CORN四条件通道，其余五类Softmax。四组统一用有序中位数解码，统计四个P(y≥k)>0.5阈值。方法与命令见R740源码docs/annotation_deeplab_ordinal.md。

实际运行在A100 GPU1，torch2.5.1+cu121、SMP0.5.0、Lightning2.5.6，16-mixed与deterministic=warn。CUDA双线性反传和cumsum存在非确定核，不宣称位级复现。训练来源eff11dd，推理来源e4325f3。本轮没有留出集分数，训练指标仅用于观察优化过程。

## 实际效果与复核

完整对照页包含1112张图，可按编号或四组分歧比例排序，逐图展示原图、水域mask和四组预测。分歧为水面上至少两个方法预测不同的像素比例，用于安排复核顺序。

实图#932的强反光区出现1／2级碎片，分歧17.30%；#1005在0／1级间存在较大分歧，比例95.49%。这些图片尚无人标答案，当前没有本轮质量排序。正式初稿沿用CE＋Dice基线，并改用统一有序中位数；三种有序目标的完整预测保留在对照页。

最有价值的本人介入是优先复核清水0级、稀有4级与强反光，可直接在v1.2.1局部圈选改级。#932仍是[DINOv2覆盖分析](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md#dinov2覆盖分析)中空白场景簇的代表之一。

## 正式v1.2.1与人工修订

11月20日23:58:22正式7860首次载入v1.2.1，初始PID526890、源码448b3fc。新库从发布时最新v1.2备份建立，88份人工保存逐字节继承，1112张预标分配qirz并保持pending。人工保存后才计已标注。首次正式qirz视图已核对1200张、88张完成、1112张待复核；390px无横向溢出，验收未写正式标签。当前按等级归组版本见下节。

0级水面使用正区域ID，背景ID0对应类别5。11月20日首次发布的预标按8连通块形成区域，初稿最多1024个分区，为人工新增局部选区留出容量；超额时保留大块，最小的同等级碎片共用ID。15张需要合组，1112张原尺寸语义重构均与模型类别图经最近邻缩放后的结果逐像素一致。11月21日的按等级归组修订见下节。

区域ID低／高字节分别以8位最近邻缩放再合成，避免PIL的8位类别图与16位区域图坐标舍入差异。没有平滑、删除小块或填洞。画布支持整块改级、套索／多边形覆盖、撤销重做、自动保存及刷新。隔离实图局部修订改变177344像素、圈外0，演示修订未写正式库。

117项CPU、55项网页后端、28项JS测试通过；6项GPU门禁按约定排除，四组正式A100训练与推理另有运行记录。切换前核对同项目任务、服务任务、锁及最后保存。旧服务长连接阻止退出，备份完成且无业务任务后结束旧实例和其空闲模型子进程，新实例健康检查通过。

## 11月21日：按污染等级归组，已更新正式v1.2.1

本人反馈分区太多，并明确“按照污染等级划分即可”。预标改为0—4级各一个分区，背景单独保留；同级即使不相连也共用分区。此调整只改变分区组织，不消除小块、不修改等级。

R740的2e65da7已合入main，并在本人明确“更新吧”后于02:04:46更新正式7860，新PID962529。1112张待复核预标全部按等级归组：含背景的分区数中位数从152降到4，最多6个；逐像素等级变化为0。发布时重新读取最新人标并逐字节核对，88份人工保存完整保留。候选与切换前快照保存在原产物目录的grade-grouping-20261121/，report.json保存全量核对，publication.json保存正式发布结果；deploy-20261120T180432Z/保存本次回退备份及服务日志。

分区行显示“0级分区”至“4级分区”。整组改级作用于该组全部不相连区域；只改某一处时，用自由圈选或多边形局部赋级，保留圈外等级，人工局部修改形成的独立分区继续保留。隐藏分区仅影响显示，尚无用户可控的区域锁。

55项网页后端与29项JS检查通过；隔离实图#424确认最多6行分区、整组改级、撤销重做、自动保存、刷新与390px显示。局部多边形修改945827像素，圈外变化0。截图与8项页面验收在本机tmp/grade-grouping-20261121/，未写入正式标签。

正式qirz页面已核对1200张、88张已标注、1112张待标注；实图#424显示背景及0—4级共6行，桌面与390px页面正常，无页面错误，验收无标签写入。正式截图与live-verification.json在本机tmp/grade-grouping-20261121/。临时验证会话、预览进程与转发已清理，任务工作树已回收，主题分支user/tangshaokun/segmentation-grade-groups保留。

## 源码、产物与恢复

R740源码：/home/tsk/projects/cyanobacteria_mae。本轮分支user/tangshaokun/deeplab-full-training-v121，已合入本地main的448b3fc。正式库：/data1/tsk/cyanobacteria_mae/datasets/segmentation/annotations/v1.2.1/review.sqlite3。

R740产物：/data1/tsk/cyanobacteria_mae/deeplab-full-v121-20261120。comparison/comparison.html与images/是完整效果页；prediction-<method>/为四组类别PNG和元数据；training-records/保存训练清单、配置、CSV和环境。pixel-audit.json为全量像素核对，delivery.json为实际发布状态；deploy-20261120T155800Z/保存发布前DB备份、启动日志及旧launcher。数据、图像、DB和权重均在Git外。

A100产物：/home/zhoujunyu/tsk-deeplab-full-v121-20261120。full-<method>/保留完整checkpoint，prediction-<method>/保留最终推理权重和1112张PNG。本机效果副本：tmp/deeplab-full-v121-20261120/，包含HTML、全部图片、正式页面截图及隔离编辑验收记录。

## 历史：70张快照的日期留出探索

上一轮21:15冻结70张，43张训练、2025-04-17的27张验证，按日期隔离，按验证水面mIoU选best。四组best为第9／17／11／11轮。本轮全量训练使用上述新协议。

[评价指标调研](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)保存旧快照的AMAE、mIoU、Macro-Dice、QWK、均衡大跨度错误、逐级召回、空间CS、统一解码和RPS。原生解码下，基线mIoU27.19%、AMAE0.947，CORN21.78%、0.812；有序中位数补算后基线29.20%、0.874，CORN保持21.78%、0.812。0级与稀有4级存在明显问题，旧实验未确定综合优胜组。

旧产物保存在R740 /data1/tsk/cyanobacteria_mae/deeplab-annotation-pilot-20261120及A100同名目录。最初六类诊断、仅#932的编辑试用稿及旧页面作为历史保留；正式v1.2.1已使用本轮全量训练初稿。
