---
type: Project
title: 蓝藻五级分割区域编辑器
description: 当前分区显隐、局部赋级、自动保存与E0候选操作；v1.3支持按出现类别筛选和一次性像素量排序
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-24T20:55:17+08:00
sources:
  - resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/reference-stars.md
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md
  - resource: conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7
    author: human:tang-shaokun
    title: 要求仅在v1.3按出现类别筛选，各类别按像素量一次性排序，后续改标不动态排序
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-24-v13-fixed-grade-order
    author: agent:jarvis
    title: a42f5b4合入并上线，原有十库记录保留；类别顺序、版本隔离、成员权限及E0就绪核验通过
---

# 蓝藻五级分割区域编辑器

正式入口是[统一工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)的分割任务。当前按选择的标注版本编辑，水面0—4级、背景5与忽略255的含义见[数据页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。下文按截至2026年11月24日已经上线的功能整理。

## 选择与显示

分区勾选、行选择与显隐同步。隐藏仅改变展示；赋级、合并或删除按当前选择范围操作。E0候选保留各自独立分区，确认后可继续分别编辑；SAM3辅助选项与运行配置已于11月21日移除。[实施记录](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md)

v1.2.1的模型初稿按污染等级归组，0—4级各一个分区，背景单独保留；同等级可以包含多个不相连区域。自动初稿的分区数最多6个，人工局部编辑可以形成新的独立分区。[归组与像素核对](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md#11月21日按污染等级归组已更新正式v121)

## v1.3 按出现类别浏览

顶部“出现类别”可选0—4级水面或背景，按该类原尺寸像素量从多到少显示，像素量相同按图片编号排列；可与图片归属、标注状态一起筛选。每类队列只生成一次，类别是否出现和排列顺序均固定；后续改标、刷新与服务重启继续复用。切换类别前保存当前修改，切换后从该类首张开始；刷新恢复所选类别和当前位置。“全部”按原编号顺序浏览。本功能仅用于v1.3。

冻结时优先取每图最新人工保存；未人工保存的图片取模型初稿。同等级各分区像素合计，忽略和未定级区域不计入。2026年11月24日20:35:21冻结的1,200张中，0—4级及背景分别在530／801／1,138／947／299／1,198张图中出现，同一图可包含多类。这组数量对应当时的固定筛选快照。

## 改级与局部修订

对整组改级时使用分区行的等级选择；只修改某处时，用自由圈选或多边形指定局部范围。局部操作保留圈外等级，支持撤销和重做。多区选择用于合并、删除；等级快捷键和原画笔逻辑按已有编辑规则操作，区域参照另见[判级参照](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)。

## 自动保存与进度

有效修改通过自动保存写入当前版本，保存后才计入人工标注进度；空队列与已完成图片通过分页和编号导航回查。版本、图片和账号共同确定当前编辑对象。发布时的固定数量见对应实验，当前数量需实时读取。

## 当前来源与历史证据

E0候选、人工保存与不同版本基线分别保留。v1.2.1来自[DeepLab全量训练](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)；v1.3于11月24日更新为[156张可信人标重训与1,044张预测](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)，此前的[自动五级试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md)保留为历史。参考区域的显示与操作见[判级参照](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)，账号权限见[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)。

原编辑操作、并发修订保护、聚类延迟分析、GPU试验、每次上线版本与验收记录完整保存在[开发历史](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md)。其中的运行进度、PID和性能数字均按各段观察时间解释。

11月24日20:53:35，固定类别筛选以`main@a42f5b4`上线R740正式7860，发布号`20261124-v13-fixed-grade-order`。一次性像素量与名次保存于v1.3的`metadata.grade_pixel_snapshot`。十个数据库原有记录逐表逐行保留，网页与CPU检查通过；独立副本的桌面、手机浏览器验收覆盖类别切换、翻页、改标后队列不变和刷新恢复。20:55:17正式接口确认全部类别顺序、其他四个分割版本无此字段、成员权限保留、E0就绪，未保存正式标注，核验会话已撤销。

本次运行证据在R740的`/data1/tsk/cyanobacteria_mae/v13-grade-filter-20261124/`：`delivery.json`、`production-verification.json`与`deploy-20261124T125314Z/`。回退时仅回退本次源码并重启，继续保留最新标注库；旧代码忽略新增排序元数据，备份不用于覆盖之后的新保存。
