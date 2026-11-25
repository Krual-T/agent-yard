---
type: Project
title: 蓝藻标注工作台
description: R740统一7860工作台的使用入口、分类复核与分割操作；版本、上线记录和数据位置分别链接
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-25T21:26:01+08:00
sources:
  - resource: history/workspace-20261113-22.md
  - resource: multiuser.md
  - resource: segmentation-editor.md
  - resource: ../data/labels-and-versions.md
---

# 蓝藻标注工作台

分类与分割共用R740的7860工作台，左侧切换任务。服务需要登录；成员只操作其分配图片，管理员的跨成员修改规则见[多人协作](multiuser.md)。运行代码位于R740的 `/home/tsk/projects/cyanobacteria_mae`，数据目录见[产物位置](../data/artifacts.md)。

## 分类复核

目前已有v1.1.3复核版。先选择标注版本，再按“上一版人工类别 × 模型预测类别”筛选；在同一交集中连续翻图，查看原图后保存本人的判级。修改后仍可在原筛选组回看。模型与人工不同的图片作为复核候选，最终决定由本人看图作出。

11月25日本人提出将最新人工修订登记为v1.1.4，并先审阅旧版本不再显示的名单；已准备隔离副本，正式入口仍为v1.1.3。候选、独有人标与发布状态见[版本改名与显示候选](version-visibility.md)。

上一版有效人工标签保留在 `original_label`，本轮决定写入所选版本的 `label`；未复核图片继续继承上一版。标签定义、每版修订量及冻结关系统一见[数据与标签版本](../data/labels-and-versions.md)。各轮模型和预测来源、创建与上线验证见[工作台历史](history/workspace-20261113-22.md#分类标签与模型的逐轮迭代2026-11-21本人确认)。

## 数据与操作

分类页面支持五级保存、原标注与预测对照、撤销、回看和版本化CSV导出；0—4级编号见[标签字典](../data/labels-and-versions.md#当前分类标签)。训练使用另行冻结的清单，在线后续修改继续保存在标注库中。

分割选择对应版本，人工保存后计入“已标注”；自动预标与待复核初稿按该版本规则显示。当前局部圈选、分区改级和自动保存见[分割操作](segmentation-editor.md)。

## 浏览、缩放与参考图

按编号或任务队列定位图片；分类支持在类别交集中连续前后翻图，切换任务与版本保留各自位置。分割的0—4级参考区域及透明度展示见[区域判级参照](reference-stars.md)。历史缓存、导航与界面修复的逐项证据保留在[工作台历史](history/workspace-20261113-22.md)。

## 访问与恢复

正式服务入口为R740的7860，进度以所选版本页面或数据库的实时读取为准。分类与分割库、账号与分工分别存放；恢复时先保存最新数据库与人工决定，再按对应发布记录恢复源码和数据。具体发布备份、逐库核验与恢复边界分别见[工作台历史](history/workspace-20261113-22.md)、[多人协作](multiuser.md)和[分割开发历史](history/segmentation-editor-20261114-21.md)。
