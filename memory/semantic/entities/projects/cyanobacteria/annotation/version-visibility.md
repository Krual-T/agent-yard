---
type: Note
title: 蓝藻标注版本的弃用标识与来源说明
description: 最新分类v1.1.4与分割v1.5可用，各版按已有弃用状态保留入口；记录来源、分割#1核验和发布证据
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
sources:
  - resource: conversation://codex/01a21289-4ff9-7313-b3e8-b152fa475119
    author: human:tang-shaokun
    title: 本人确认最新分类人标命名1.1.4，旧版保留并标弃用、悬停说明，随后确认v1.2.1弃用
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-25-annotation-version-audit
    author: agent:jarvis
    title: 九版盘点、分割#1逐像素核验、版本元数据实现与正式7860部署验收
  - resource: /semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
---

# 蓝藻标注版本的弃用标识与来源说明

2026年11月25日22:03，正式7860已将最新分类人工结果接续为 **v1.1.4 人工复核修订**，并设为分类默认入口。本人将原先的隐藏方案调整为“保留入口、标记弃用、悬停查看用途和来源”，另明确将分割v1.2.1标为弃用。以下状态已落地，所有历史版本继续可选。

## 最终名单与版本来源

| 任务 | 版本 | 用途和来源 | 当前状态 |
| --- | --- | --- | --- |
| 分类 | v1.0 | 早期标签经11月13日编号迁移后的历史基线 | 弃用，只读回查 |
| 分类 | v1.1 | 五级人工全量重标后，参考SigLIP2 E0继续复核；有效标签冻结为独立训练版v1.1.1 | 弃用，保留训练溯源 |
| 分类 | v1.1.2 | 继承v1.1.1，参考NIMA第13轮EMA复核；是最新正式原图NIMA的训练标签来源 | 弃用，保留训练溯源 |
| 分类 | v1.1.3 | 继承v1.1.2，参考NIMA第19轮EMA复核；最新在线修订已接续为v1.1.4 | 弃用，冻结快照和历史实验原名保留 |
| 分类 | v1.1.4 | 接续切换时在线v1.1.3的全部人工修订、预测和复核历史 | 继续使用，分类默认入口 |
| 分割 | v1.0 | 1,200张历史原始二值掩膜，0无水华、1水华 | 弃用，只读回查 |
| 分割 | v1.1 | 旧无水华、轻度、重度三类，来自历史人工采纳和分区重组 | 弃用，2份完成和3份草稿保留 |
| 分割 | v1.2 | SegEarth-OV3初始水面分区接续人工修改，并合并已确认的人标 | 继续使用，五级人工汇总入口 |
| 分割 | v1.2.1 | 继承88份人标，其余初稿来自用这88张图训练的DeepLab CE＋Dice第40轮 | 弃用，89份保存记录保留 |
| 分割 | v1.3 | 继承156份可信人标，其余初稿来自用这156张图训练的DeepLab CE＋Dice第40轮，后续继续人工修订 | 继续使用，DeepLab辅助复核入口 |
| 分割 | v1.4 | 11月26日合并v1.3的202份与v1.2独有14份可信人标，排除杜来源，其余984张沿用v1.3初稿 | 继续使用，合并人工标注；[发布记录](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md) |
| 分割 | v1.5 | 11月26日16:21合并v1.4最新257张及按实际保存者补回的v1.2三张，其余940张继承初稿 | 最新合并人工标注版本，260张已标；[核查与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md) |

v1.5新增后，分割页面仍按URL或浏览器已选版本打开，需要在菜单切换；v1.4及其他历史版本保持各自已有状态。

v1.1.1是独立训练冻结版，工作台原本没有同名入口。各版标签、冻结时点与固定划分统一见[数据与标签版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md)。旧实验名称按实验发生时保留；11月25日排除五图的评分口径见[重评分记录](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md)。

## 分割#1实际保存了什么

#1是原图`DJI_20250408140617_0055_V.jpeg`，4032×3024，内容为绿色水面、纵向藻带、右岸与浮隔带，右下有反光。原件位于R740：

`/data1/tsk/cyanobacteria_mae/datasets/segmentation/raw/images/000001.jpeg`

qirz于 **2026-11-21 18:12:20（北京时间）** 在v1.2.1保存该图，记录状态为complete。保存掩膜与同版DeepLab初稿逐字节相同，各区域等级不变，**改级像素为0**。区域结构唯一差异为id=1的A区（0级）在`source`新增`edit_locked:false`，表示允许编辑。记录没有说明操作者保存时的具体意图。

初稿来自用旧版88张人标图训练的DeepLabV3+ MiT-B3、CE＋Dice，固定第40轮`last.ckpt`，采用`ordinal_median`读出。模型路径为：

`/home/zhoujunyu/tsk-deeplab-full-v121-20261120/full-ce_dice/checkpoints/last.ckpt`

| 等级 | 保存后的像素数 | 占比 |
| --- | ---: | ---: |
| 0 | 1,446,616 | 11.86% |
| 1 | 4,518,664 | 37.06% |
| 2 | 5,372,927 | 44.07% |
| 3 | 13,171 | 0.11% |
| 4 | 0 | 0.00% |
| 5背景 | 841,390 | 6.90% |

v1.2和v1.3当时没有#1对应的人工保存记录；11月24日任务迁移将归属从qirz转到tangshaokun，历史操作者保留。本次保留v1.2.1这条记录，未执行跨版本标签合并。原图和分级对照、核验JSON位于下方证据目录的`sample-1/`。

## 改了哪些环节，数据怎样传到界面

旧版本与新版本混在菜单里时，名称无法交代用途和来源；团队分工另有静态版本名单，会漏掉新分类版。本次沿用各版SQLite的`metadata`表，增加两个字段，统一传给分类、分割和团队分工。显示状态不参与标签判级或模型推理。

```mermaid
flowchart LR
    A["[代码] 读取版本metadata"] --> B["[代码] API返回deprecated和description"]
    B --> C["[代码] 分类下拉和自动入口"]
    B --> D["[代码] 分割版本下拉"]
    B --> E["[代码] 团队分工动态菜单"]
```

下面是教学假数据，用于展示保存格式与显示结果，版本号不对应真实发布：

```json
{"annotation_version":"v9.0","annotation_name":"v9.0 历史复核","deprecated":"true","description":"用途：回查旧人工复核。来源：继承v8.0，参考第10轮预测。"}
```

`collaboration.version_metadata()`把字符串`"true"`转成API布尔值；`app.py`和`segmentation_review.py`将两个字段并入版本列表，团队summary同时返回名称。三个下拉在名称后添加“· 弃用”，在选项和当前控件的原生`title`中放说明，悬停可读。

分类自动入口遇到已弃用的历史记忆时进入最新未弃用版本；成员自动待办只选择未弃用任务。团队菜单由实际summary生成，包含v1.1.4。手动选择旧版仍能访问，原先的只读和账号权限继续生效。字段缺省按未弃用、空说明处理，因此旧库能直接读取；后续修改字段后重载服务即可生效。说明采用浏览器原生悬停提示，本次没有另建版本管理页面。

## 验证与实际发布

实际开发、Python验证和提交均在R740独立工作树，基线`4a5636cf`，来源分支`user/tangshaokun/annotation-version-metadata`，提交 **`6185824c6eac06cc0285d120b6a7e12bd5fa59de`**。该提交已快进合入R740本地`main`，正式7860运行发布号`20261125-version-metadata`、PID3618167。主工作区既有18项Luna修改逐文件保留。

| 核验 | 条件与结果 |
| --- | --- |
| 项目CPU回归 | 工作树源码、既有训练环境、禁用CUDA：217 passed，6 deselected |
| 工作台与分类回归 | R740独立网页环境：工作台72项、分类27项通过；覆盖字段读取、转义、默认入口与原权限 |
| 前端回归 | R740工作树只读副本在本机Node运行：48项通过，日志回存R740 |
| 浏览器 | 隔离合成数据实例验证三处菜单、弃用后缀、说明title、v1.1.4默认入口、旧版手动打开；截图为`version-ui.png` |
| 正式HTTP | 实际7860的分类和分割版本API、团队summary均返回预期字段；v1.1.4为默认，v1.1.3和v1.1.4页面均200，v1.2.1为弃用；临时核验会话已撤销 |
| 数据完整性 | 停写后备份9个原版本库及账号库，共10库；所有原版本非metadata表逐行相同，新增v1.1.4逐行等于切换时v1.1.3，各库quick_check为ok |
| 静态检查 | `git diff --check`通过；Ruff保留基线已有的1处RUF007（segmentation_review.py:521），本轮未增加该告警 |

分类新版本保留4,161张，其中383张为本轮保存，0—4级分布710／706／1969／666／110；最新保存仍为11月25日21:06:52。本次接续未重训模型、未重新生成预测。对v1.1.2的改级数量及与旧冻结版的差异见[标签页](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#分类版本血缘)。

重载前已核对同项目活跃任务、共享源码和服务占用：正式实例无客户端连接，五个分割版本均无queued/running任务；只重载工作台，其他训练不受影响。

## 证据、恢复与后续入口

本轮实现与数据交付均已完成，隔离验收实例已停止，任务工作树已回收，来源分支和提交继续保留。维护说明和代码入口为R740的`tools/annotation_workspace/README.md`、`collaboration.py`、`app.py`、`account.js`、`segmentation.js`和`tools/classification_review/app.py`。修改版本说明时更新对应库的`metadata`，说明内容已汇总在下列计划文件中。

R740证据根目录：

`/data1/tsk/cyanobacteria_mae/annotation-version-audit-20261125T212519/`

- `inventory.json`：原九版盘点和版本差异；`version-metadata.json`：十版最终用途、来源与弃用字段。
- `sample-1/audit.json`与`sample-1/sample-1-comparison.png`：#1原始记录核验与原图／保存分级对照。
- `code-delivery.json`、各项`*-tests.log`与`ruff-{baseline,current}.log`：源码及验证证据。
- `version-ui.png`：隔离浏览器验收截图。
- `cleanup.json`：隔离实例停止、任务工作树回收及正式服务健康回执。
- `deploy-20261125T220332/deployment.json`、`http-verification.json`与`service.log`：实际迁移、正式接口和运行记录。
- `deploy-20261125T220332/backups/`：发布前10库备份，目录权限0700，数据库0600；`metadata-before.json`记录修改前字段。

恢复状态时可按备份取回旧metadata或恢复源码；先保存发布之后的最新人工修改。新增v1.1.4及其历史继续保留，不用发布前数据库覆盖发布后人标。字段修改和本次弃用都没有删除标签、草稿、任务、模型或快照。
