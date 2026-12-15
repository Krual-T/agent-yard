---
type: Investigation Record
title: 五级分割v1.4的216张可信人标合并与发布
description: 11月26日合并v1.3的202张与v1.2独有14张，排除杜来源；v1.4已上线，216张已标注、984张待复核
status: stable
tags: [cyanobacteria, segmentation, annotation, data-audit]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:04:12+08:00"
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 要求排除杜来源并统计最新人标，随后确认合并后命名1.4
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-v14
    author: agent:jarvis
    title: v1.4数据准备、源码合入、正式7860发布与原11库逐表核对
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-annotation-audit
    author: agent:jarvis
    title: 正式库只读事务盘点、按实际人工保存时间去重、可信快照及现有导出脚本核验
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
---

# 五级分割v1.4的216张可信人标合并与发布

2026年11月26日本人说明又补充了分割标注，要求整理最新结果、排除杜的标注并统计数量。00:13:46—00:15:29（北京时间）在R740读取正式库并完成独立导出：当前在用五级版本合计 **216张可信人工保存，较上一轮185张新增31张**，覆盖19个采集日期，占1,200张原图的18%。最新人工保存时间为11月25日19:32:58。

随后本人确认合并后命名为1.4。**v1.4 合并人工标注**于00:36:16在正式7860工作台上线，初始216张已标注、984张待复核；工作台可以选择该版本继续标注。两项数量合计1,200张，984为本轮未标注总池，按验证日期隔离后的训练数量另行计算。

11月26日下午重新核查发现，下文按任务归属排除、最后由 qirz 保存的3份标注（#19、#22、#25）应当保留。v1.5已改按实际保存者合并、补回三张并转至tangshaokun，最新发布为260张已标注／940张待复核；见[v1.5来源与任务核查](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)。本页216／984记录原发布时点及既有实验冻结快照。

## 版本去重与来源筛选

沿用上一轮按任务归属及保存来源筛选的口径：保留qirz（账号1）、kongxingyu（账号3）、tangshaokun（账号4）的人工保存；排除duxingyu（账号2）名下的源记录。每条候选同时核对最新save或import事件的实际来源账号。导入记录使用原始人工保存时间，避免将导入时间当作重新标注时间。

| 在用版本 | 全部人工保存 | 排除的杜名下源记录 | 可信候选 | 去重后采用 |
| --- | ---: | ---: | ---: | ---: |
| v1.2 | 308 | 123 | 185 | 14 |
| v1.3 | 202 | 0 | 202 | 202 |

两版可信候选有171张重复，按图片编号只保留一份；本次重复图均采用v1.3，14张v1.2独有可信标签继续保留。按任务归属统计为tangshaokun115张、kongxingyu101张；任务归属与实际操作者分别记录。

杜名下的123份v1.2保存记录全部排除。其中8张图片后来由本人在v1.3重新标注，采用本人的可信新结果；最终仍无可信替代标签的杜来源图片为115张。另有3份杜名下旧记录的最后保存者为qirz，本次继续按上一轮任务归属口径排除。

本次范围为在用五级v1.2与v1.3。弃用v1.2.1的89份历史保存有88张与当前集合重合，唯一的#1继续留在旧版；其保存内容与当时模型初稿相同，详见[版本与#1核验](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md#分割1实际保存了什么)。旧三类v1.1与二值v1.0按原任务保留。

## 相对185张快照的变化

上次185张全部保留，新增31张。另有10张旧图重新保存，其中7张原尺寸等级图变化、1张仅区域元数据变化、2张标签与区域元数据均保持。7张改级图合计24,656,074个等级像素变化，已经采用最新保存结果；完整逐图来源和差异保存在运行目录。

当前216张中，各级出现图片数为0级51张、1级87张、2级182张、3级146张、4级74张，同一图可以包含多个等级。原尺寸0—4级有效水面共2,288,306,446像素，背景342,632,690像素，忽略像素为0。

## 交付与核验

R740产物目录：`/data1/tsk/cyanobacteria_mae/segmentation-annotation-audit-20261126/`。

- `summary.json`：数量、排除口径、版本来源、日期、像素与核验结果。
- `annotations.csv`、`selection.json`：216张逐图来源、修订号、原始人工保存时间与新增标记。
- `source-dataset/annotations/trusted-20261126/review.sqlite3`：仅含选中记录的独立快照；原尺寸分区掩膜与区域等级逐字节继承所选源记录。
- `dataset/`：复用仓库`prepare_deeplab_annotations.py`导出216张1024×768图像、最近邻缩放等级掩膜及`dataset.json`。
- `audit.py`与`export.log`：本次操作及导出依据。

核对216个唯一图片编号、全部185张旧图保留、排除账号不进入选中来源、按最新人工保存选版本、掩膜和区域内容与所选来源一致。SQLite快速检查为ok；现有导出脚本核对原图与标签尺寸，最终216张图像、216张标签及清单修订号一致。00:15完成的盘点通过只读连接读取源库，交付独立快照；随后发布以此快照建立v1.4。

## v1.4正式发布

v1.4采用v1.3的202份与v1.2独有14份可信标签，原尺寸掩膜、区域、修订号和人工保存时间均继承选中源记录。其余984张沿用v1.3的DeepLab初稿，继续等待人工复核。水面0—4级、背景5、忽略255的含义保持，独立冻结本轮等级像素排序；等级参照与其他五级版本共享。所有历史版本继续保留，未新增训练或推理。

正式库为`/data1/tsk/cyanobacteria_mae/datasets/segmentation/annotations/v1.4/review.sqlite3`。源码提交`6762263f9374419ceb98d39759c751efcc66b968`已快进合入R740本地main，正式服务发布号为`20261126-segmentation-v14`。发布前备份11个原数据库，发布后逐表核对原有数据一致；主工作区既有18项Luna改动完整保留，任务工作树已回收。

项目CPU检查217项通过、6项GPU检查排除；工作台73项、分类27项Python检查与49项前端检查通过。正式HTTP确认v1.4共1,200张、216张完成、984张待复核，背景为5；新图、跨版独有图与本人重新标注的替代图均能正确读取。临时验证会话已撤销。

发布运行根为`/data1/tsk/cyanobacteria_mae/segmentation-v14-20261126/`：`dataset/`为带正式版本信息的训练导出；`preparation.json`、`code-delivery.json`、`deployment.json`、`http-verification.json`、各项测试日志与`cleanup.json`记录交付。`deploy-backups/`与`rollback.txt`保留恢复入口；恢复前先保存发布后的新增人标。
