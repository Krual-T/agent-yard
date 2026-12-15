---
type: Note
title: 2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正
description: 少坤复核验证图后，同一模型预测的3级查准率从27.49%升至60.48%。在反复使用的Fold0上，过曝增强比放宽分区交界处的判错条件更值得继续试，但0级召回和个别强光图出现退步。
tags:
- daily-review
- personal-reflection
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/11/27/days/review.md
  title: 2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正（重写前全文）
- resource: "/episodic/2026/11/26/days/review.md"
  title: "2026-11-26 复盘准备：实验比较、区域判级与协作边界"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md"
  title: "双头分割的详细训练配置、Loss、源码与v1.6六类评测"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md"
  title: "v1.6 Fold 0 双头纯监督与分层边界松弛"
- resource: "/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md"
  title: "v1.6 Fold 0 水面太阳过曝模拟对照"
- resource: "/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md"
  title: "类别不平衡的蓝藻有序分割评价指标"
- resource: "/semantic/entities/projects/codex-yard/sidebar-thread-tree.md"
  title: "Yard 侧边对话与 Summary"
---

# 2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正

### 3级误报里有多少与判级有关

少坤把最初5张误报图的重标范围扩大到三个验证日期的全部43张，又提醒队列外也改过图。执行助手比对全部260张，发现47张重新保存，46张实际改级，其中队列内34张、队列外12张。43张全部复核完成后，v1.6冻结原尺寸标注并导出1024×768整图，线上继续编辑v1.5。

固定旧双头Student第200步、43张输入和四向翻转推理，只换评分标签，严格五级mIoU从53.97%升至59.66%，含背景六类从60.54%升至65.33%，3级IoU从24.86%升至47.87%，查准率从27.49%升至60.48%。我最想和少坤接着看一处过渡区，弄清何时整片判3级，何时分出2级或4级，以及复核时看到的模型预测如何影响判断。逐图操作、等待和返工用时还缺少对照。

### 哪些错误值得优先处理

按8像素半径划分，85.09%的水面错分落在单一等级内部。两组各训练400步，放宽交界处判错条件后，严格五级mIoU从51.72%降至51.61%。

过曝对照用217张训练、43张验证，各完成400次更新。各组选优后，无过曝A组得56.92%，过曝B组得60.52%。同用Teacher四向翻转时分别为56.77%和60.52%。五张强光图有四张改善，#275却下降12.65个百分点。相比旧权重，B组4级IoU从50.85%升至60.78%，0级召回从85.60%降至66.80%。我倾向继续试过曝增强，独立日期上的效果仍待验证。

### 训练预算与设备

我继承旧配方时让40轮覆盖了少坤指定的800步。经他提醒，六分类和双头从共同初值重跑，各完成800次成功更新。双头因溢出多尝试一次，最佳成绩出在未标损失权重仍为0的第200步。上次也曾在360步停下，我需要在启动前核对最终预算、单位和停止条件。

Pad低内存时内核杀掉了Clash。少坤重启约四个半小时后，`system_server`原生堆从约4.14 GiB降至64—69 MiB，Clash持续运行，7860转发仍停止，退出原因未查明。

DATGS和蓝藻接入三个SSHFS挂载点，本机编辑，Git、测试和训练留在对应远端。Yard的Outputs默认预览从50项减至5项，可用`Show more`展开，已同步正式8765和GitHub。

延伸阅读　[Pad 6 内存压力、Clash 被杀与 7860 断连排查](/episodic/2026/11/27/investigations/pad6-memory-pressure.md) · [SSHFS 挂载表与使用](/semantic/entities/infrastructure/device-mounts.md) · [v1.5 Fold0前景六分类与双头半监督对照](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)

[《2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正》的完整记录与原始材料](/archive/records/episodic/2026/11/27/days/review.md)
