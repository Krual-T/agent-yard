---
type: Project
title: 蓝藻标注工作台
description: R740统一7860工作台的使用入口、分类复核与分割重标队列；保留原标注和模型预测对照
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:10:40+08:00"
sources:
  - resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md
  - resource: /semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-relabel-queue
    author: agent:jarvis
    title: f509125上线重标状态、筛选和原始预测入口，逐库核验并将五张误报图归入本人队列
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-validation-relabel
    author: agent:jarvis
    title: 按本人要求将Fold0全部43张验证图归入待重标，原标签保留并逐张核验正式接口及原始预测
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
---

# 蓝藻标注工作台

分类与分割共用R740的7860工作台，左侧切换任务。服务需要登录；成员只操作其分配图片，管理员的跨成员修改规则见[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)。运行代码位于R740的 `/home/tsk/projects/cyanobacteria_mae`，数据目录见[产物位置](/semantic/entities/projects/cyanobacteria/data/artifacts.md)。

## 分类复核

当前默认入口为 **v1.1.4 人工复核修订**，于11月25日接续原在线v1.1.3的最新人工标签与全部复核历史。先选择标注版本，再按“上一版人工类别 × 模型预测类别”筛选；在同一交集中连续翻图，查看原图后保存本人的判级。修改后仍可在原筛选组回看。模型与人工不同的图片作为复核候选，最终决定由本人看图作出。

分类v1.0、v1.1、v1.1.2、v1.1.3及分割v1.0、v1.1、v1.2.1均标“弃用”，入口和历史数据保留。分类、分割及团队分工的版本下拉支持悬停查看用途与来源；分类自动入口优先未弃用版。正式发布、字段说明和分割#1核验见[版本弃用与来源说明](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)。

上一版有效人工标签保留在 `original_label`，本轮决定写入所选版本的 `label`；未复核图片继续继承上一版。标签定义、每版修订量及冻结关系统一见[数据与标签版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。各轮模型和预测来源、创建与上线验证见[工作台历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分类标签与模型的逐轮迭代2026-11-21本人确认)。

## 数据与操作

分类页面支持五级保存、原标注与预测对照、撤销、回看和版本化CSV导出；0—4级编号见[标签字典](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)。训练使用另行冻结的清单，在线后续修改继续保存在标注库中。

分割选择对应版本，人工保存后计入“已标注”；自动预标与待复核初稿按该版本规则显示。已保存的图片可按下节加入“待重标”，继续编辑时保留待重标状态。当前局部圈选、分区改级和自动保存见[分割操作](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)。

## 分割重标队列

已保存图片可点击“加入重标队列”，把现有`samples.status`改成`relabel`，原人工掩码和分区保持。页面按“未标注／待重标／已标注”独立筛选，可与“我的任务”和等级筛选组合。待重标图片的自动保存继续保持`relabel`；人工确认后点击“完成重标”才恢复`complete`。团队进度把待重标算作未完成，训练导出暂时排除这些图片；既有冻结训练快照保持原样。

11月26日23:57发布`20261126-relabel-queue`，源码`f509125`已进入R740本地`main`。最初将v1.5的3级误报Top-5 **#284、#275、#287、#265、#282**归到`tangshaokun`并标为待重标；发布时为255张已标注、5张待重标、940张未标注。

11月27日01:23:46，本人要求将上述三个验证日期的全部图片改为待重新标注，当时扩展到 **43张**：2025-04-16的4张、2025-04-20的6张、2025-08-24的33张。又将38张图片标为待重标，原5张继续保留待重标；19张原属其他成员的任务转至`tangshaokun`。操作完成时为 **217张已标注、43张待重标、940张未标注**，43张当时均可在“v1.5 → 我的任务 → 待重标”查看。本次在同一数据库写事务内修改状态、归属并记录审计事件，当时人工掩码与分区逐张核对保持，既有260张实验冻结快照保留；服务持续运行。

11月27日15:26冻结v1.6时，上述43张已全部恢复complete，在线为 **260张已标注、待重标0张、940张待标**。本人同时修改了队列外的图片，已逐张纳入新快照；完整差异与保存状态统一见[v1.6核验记录](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)。

43张均可点击“模型原始预测”打开只读对照，保留的是原800步实验Student最佳第240步、四向翻转TTA、无偏置argmax的输出，本次补充38张预测归档。类别PNG逐字节保存在`/data1/tsk/cyanobacteria_mae/datasets/segmentation/annotations/v1.5/model_predictions/{图ID}/prediction.png`，同目录另有`comparison.png`及记录来源的`source.json`。图片与诊断入口见[400步实验记录](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md#6-产物路径)。本次43张的正式接口状态、编辑权限、原始预测及对照图读取均已核验，临时核验会话已删除；备份与回执在`/data1/tsk/cyanobacteria_mae/segmentation-validation-relabel-20261127T012331/`。

发布前后核验13个数据库及18份无关源码修改，除指定五图状态、三图归属及对应审计事件外，原有内容保持。CPU门禁261项、工作台78项、前端51项检查通过；补充修正团队分配状态后，账号与重标相关28项检查通过。正式服务的队列、权限、原始预测读取和模型就绪已核验；按钮、自动保存及筛选恢复使用隔离数据验收。发布、备份、日志及回执位于`/data1/tsk/cyanobacteria_mae/segmentation-relabel-queue-20261126/`。源码已合入，任务工作树已回收，主题分支保留。

## 浏览、缩放与参考图

按编号或任务队列定位图片；分类支持在类别交集中连续前后翻图，切换任务与版本保留各自位置。分割的0—4级参考区域及透明度展示见[区域判级参照](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)。历史缓存、导航与界面修复的逐项证据保留在[工作台历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)。

## 访问与恢复

正式服务入口为R740的7860，进度以所选版本页面或数据库的实时读取为准。分类与分割库、账号与分工分别存放；恢复时先保存最新数据库与人工决定，再按对应发布记录恢复源码和数据。具体发布备份、逐库核验与恢复边界分别见[工作台历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)、[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)和[分割开发历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md)。
