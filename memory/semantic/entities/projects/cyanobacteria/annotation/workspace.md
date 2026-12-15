---
type: Project
title: 蓝藻标注工作台
description: R740的7860工作台统一承载蓝藻分类复核和分割标注。分割待重标队列保留原人工结果和模型预测，需人工确认完成才重新计入进度与训练导出。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/workspace.md
  title: 蓝藻标注工作台（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md"
  title: "蓝藻五级分割区域编辑器"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/semantic/entities/projects/cyanobacteria/data/artifacts.md"
  title: "蓝藻数据与实验产物位置"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md"
  title: "蓝藻五级分割编辑器开发与上线历史（11月14—21日）"
---

# 蓝藻标注工作台

## 分类复核怎样保留判断依据

登录R740的7860工作台后，从左侧切换分类或分割，成员操作分配给自己的图片。分类v1.1.4发布时成为默认入口。按“上一版人工类别 × 模型预测类别”筛出一组图片，连续查看原图后作出判断，改级后仍能在原组回看。人机分歧用来挑选值得复核的图片。

上一版有效人工类别存在`original_label`，本轮决定写入`label`，未复核图片继续继承旧值。分类支持撤销、回看和按版本导出CSV。在线修改与实验冻结清单分开保存。

## 分割重标怎样计入进度

保存过的图片可加入重标队列。`samples.status`转为`relabel`后保留人工掩膜和分区，继续编辑和自动保存也维持待重标。点“完成重标”才恢复`complete`。待重标按未完成计入团队进度，暂时从训练导出排除，既有冻结快照保持原样。三个状态可分别筛选，并与“我的任务”和等级组合。

v1.5首次使用这套流程时，3级误报前五张#284、#275、#287、#265、#282归入少坤的队列。随后按少坤要求扩至Fold0全部43张验证图，涵盖2025年4月16日4张、4月20日6张、8月24日33张。其中19张从其他成员转入。当时全库有217张已标、43张待重标、940张未标。

这43张都能打开只读的“模型原始预测”，查看原800步实验Student最佳第240步、四向翻转TTA、无偏置argmax的输出。冻结v1.6时，43张均已完成，在线恢复到260张已标、940张待标。少坤还改过队列外的图片，因此生成新快照时需要逐张比较全库保存结果。

延伸阅读　[v1.5 Fold0：3级误报诊断与两组400步对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) · [蓝藻标注工作台上线与分类复核历史（11月13—22日）](/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md) · [分割v1.6标注快照与固定双头权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md) · [蓝藻标注工作台：多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)

[《蓝藻标注工作台》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[工作台上线与分类复核的经过](/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md)
