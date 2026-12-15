---
type: Investigation Record
title: 分割v1.6标注快照与固定双头权重重评分
description: v1.6冻结了260张人标，其中46张实际改级，包含待重标队列外的12张。固定旧双头第200步权重和预测，换用新标签后，四向翻转六类mIoU从60.54%升至65.33%，变化最大的是3级。
tags:
- cyanobacteria
- segmentation
- annotation
- snapshot
- evaluation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
  title: 分割v1.6标注快照与固定双头权重重评分（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "要求导出最新重标为1.6，补充队列外也有修改，核对实际尺寸并用双头测试六类mIoU"
---

# 分割v1.6标注快照与固定双头权重重评分

少坤要求把最新重标结果导出为v1.6，提醒我队列外也改过图，并要求核对原图尺寸、用双头评测六类mIoU。我从在线v1.5取得一致性快照，保留260张已完成人标和940张待标的状态，待重标队列已清空。v1.6是这次离线快照的名称，线上仍在v1.5编辑。

### 哪些标注真正变了

我把全部260张与前一天的v1.5快照逐像素比较。图像ID完全相同，47张有新人工保存，#38虽重新保存，像素等级未变。实际改级46张，原43张队列内34张，队列外12张为#303、#330、#351、#352、#356、#358、#359、#373、#602、#608、#614、#907。原尺寸共改变102,186,609个等级像素，缩到训练尺寸后改变6,590,860个。

按最后一次保存或导入来源统计，qirz为130张，kongxingyu为23张，tangshaokun为107张，杜为0张。这与任务分配是两种统计。

全库1,200张原图逐张打开后，1,180张为4032×3024，20张为4000×3000，已标注图分别占246张和14张。主快照保留原尺寸分区和语义PNG。训练版统一导出1024×768，RGB双线性缩放，掩膜最近邻缩放，无裁剪。260张掩膜逐像素吻合。另提过的2048×1536版本没有导出。

### 同一预测换标签评分

我沿用在v1.5选出的双头Student第200步，固定Fold 0的43张输入及预测。4月16日、4月20日、8月24日各有4、6、33张。六类mIoU从整批像素混淆矩阵平均水面0—4级和背景5的IoU。

|推理方式|v1.5六类|v1.6六类|v1.6整图五级|v1.6水面内五级|
|---|---:|---:|---:|---:|
|原图|57.94%|63.24%|57.15%|57.64%|
|四向翻转|60.54%|65.33%|59.66%|60.19%|

四向翻转下3级IoU从24.86%升至47.87%，查准率从27.49%升至60.48%。这次增分来自评分标签变化。人工复核曾参考模型预测，跨日期泛化还需独立留出的图像检验。

[对话《要求导出最新重标为1.6，补充队列外也有修改，核对实际尺寸并用双头测试六类mIoU》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888)

延伸阅读　[v1.5 Fold0前景六分类与双头半监督对照](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md) · [双头分割的详细训练配置、Loss、源码与v1.6六类评测](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md) · [五级分割v1.5的260张人标与跨账号任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) · [蓝藻标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[《分割v1.6标注快照与固定双头权重重评分》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)
