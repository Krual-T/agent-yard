---
type: Artifact Catalog
title: 蓝藻数据与实验产物位置
description: R740、A100、本机资料和RustFS证据的统一位置清单；保留现有运行路径及数据依赖
tags: [cyanobacteria, artifacts, datasets, storage]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v2/manifest.json
    title: 修正SORD逐类阈值与概率差过滤的2844张离线伪标，两档均通过水面类别占比熔断
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v2-deeplab-upper-bound-20261130/cleanup-receipt.json
    title: 11月30日依授权仅删除78份已完成运行last.ckpt的实际回执
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/data_hub/annotations/sixclass_pseudo/v1/manifest.json
    title: 2844张离线伪标签的教师、排除日期、两档阈值及像素分布
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-30-data-hub-and-worktree-maintenance
    title: 实际移除14个已合并干净工作树、建立data_hub并核验7个manifest与11条有效软链接
  - resource: s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/final-evidence-manifest.json?versionId=c0d5a39f-82cc-4031-b155-f1fd84c2eedb
    title: 旧同步进程停止后的最终证据版本；保留初次归档清单
  - resource: s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/cleanup-receipt.json?versionId=d4a4397d-3fa7-429b-bff7-dcd888eacf59
    title: 88份本机副本清理回执、引用及程序占用核对
  - resource: s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/inventory-manifest.json?versionId=48422f85-4021-4e9f-accb-29b4ad85f880
    title: 两机目录、正式报告摘要、逐轮CSV轮数与页面迁移对照
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-23-cyanobacteria-curation-inventory
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-23-cyanobacteria-curation-inventory
  - resource: s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence-manifest.json?versionId=6f7743f9-77e6-48eb-be39-c89d94324eb0
    title: 88份Wiki引用证据与复现材料，已按对象版本逐字节回读核验
---

# 蓝藻数据与实验产物位置

11月23日已只读核对R740数据根下81个顶层目录，以及A100两个指定根下14个相关顶层目录。这些目录包含训练、诊断、标注发布、共享资产与备份，不按目录数计实验数。完整清单、目录直接子项、符号链接、状态文件摘要及本次抽取的正式验证指标见 [固定版本目录与结果清单](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/inventory-manifest.json?versionId=48422f85-4021-4e9f-accb-29b4ad85f880)。

## 主位置

| 位置 | 内容 |
| --- | --- |
| R740：`/home/tsk/projects/cyanobacteria_mae` | 正式源码与使用说明，训练协议和脚本由对应提交追溯 |
| R740：`/data1/tsk/cyanobacteria_mae/` | 分类／分割原始资产、独立数据集、实验运行根和发布证据 |
| A100：`/home/zhoujunyu/tsk-*/` | 各训练及诊断独立目录，名称与R740对应实验关联 |
| A100：`/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/` | 当前A100 batch24日期折外教师、矩阵、路由和正式结果 |
| 本机：`projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/场景增强与路由归档-202610/` | 2026-10 早期场景增强实验程序与生成结果本地副本（原 `research/` 目录已退役；`MAE_V16_SIX_CLASS_HANDOFF.md` 迁入 Wiki，其余归档于下方 RustFS） |
| 本机：`projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/` | 实施方案、论文与开题文稿、专利文稿、文献和部分评测材料 |
| RustFS：`s3://lifekernel/data/wiki/cyanobacteria/` | Wiki采用的长期实验及诊断证据；按返回的固定版本URI读取 |

本机前两项资料目录在初步盘点时分别有225份／约17.5MiB、179份／约244.3MiB文件，包含程序、缓存、图片和文稿；本次归类没有将它们整体改称Wiki，也未把大文件纳入Git。当前论文与专利版本由[学业页](/semantic/entities/projects/hhu-masters-research-planning.md)和[专利研究资料](/semantic/entities/projects/cyanobacteria/patent/index.md)指向。

## 图像、在线库与冻结标签

2026年11月30日起，R740统一版本入口为 `/data1/tsk/cyanobacteria_mae/data_hub/`，完整版本总表以其中的 `CATALOG.md` 为准。入口初建时含二值原图v1/v2、二值标注v1/v2、六类标注v1.5/v1.6共6个数据版本，以及1个DINOv2 reg4预训练节点；每个节点采用README、manifest和指向原物理目录的data软链接，另提供4项冻结划分链接。初建的7个manifest通过JSON Schema校验，11条软链接均有效；原数据、SQLite和冻结快照保持原路径与原内容。

11月30日首版 `annotations/sixclass_pseudo/v1/` 保存2,844张静态六类伪标签。旧绝对概率阈值筛选后，同日／跨日有效像素保留率为36.89%／19.63%，跨日保留像素中背景占89.66%、1级和3级为零；总索引已将该版本标为deprecated，旧掩码与manifest保留。

同日15:08完成修正版 `annotations/sixclass_pseudo/v2/`，复用相同的2,844张去重清单与v1.6组B DINOv2第200步Teacher。843张同日伪标来自金标的19个训练日期，2,001张跨日伪标来自59个新日期；三个验证日期与金标、验证原图内容均排除。改用逐类SORD软标签峰值的相对阈值、前两名概率差过滤，保留三条真实二值纠错；同日／跨日有效像素保留率为79.94%／66.42%，两档水面类别占比均通过硬熔断。独立读取全部2,844张落盘掩码核对了类别计数和三条纠错规则，无整图被忽略。阈值、分布、教师与排除条件以本版manifest为准。

两个伪标版本均直接保存掩码及图像索引，不向旧快照写入文件；总入口现有8个数据版本和1个预训练节点。后续伪标签版本只用v3、v4等整数版本名，manifest必须包含 `excluded_dates`、`teacher_checkpoint`、`filter_rules`。

二值v2的524张无JSON全背景样本按汤少坤明确确认登记为正常清水，未改标注。data_hub初建时移除14个指定的干净且已合并工作树，工作树由25个降至11个，全部本地分支保留，主目录原有11个修改和8个未追踪文件保持不变；当时仅统计checkpoint空间。后续按本人明确授权，仅删除已核实完成的运行所对应的78份 `last.ckpt`，实际释放91.26 GiB，清理瞬间 `/data1` 可用空间55.60→146.86 GiB。最佳权重、日志、JSON、数据快照、中断或未确认运行的续训文件均保留；未结束 `cyano-v16-mae-ssl`。

以下R740路径相对 `/data1/tsk/cyanobacteria_mae/`：

| 路径 | 用途与边界 |
| --- | --- |
| `蓝藻-分类/`、`蓝藻-分割/` | 旧分类与分割资产，历史数据含义见[数据版本](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md) |
| `datasets/classification/annotations/<版本>/` | 在线分类标注；实查有v1.0、v1.1、v1.1.2、v1.1.3 |
| `datasets/segmentation/annotations/<版本>/` | 在线分割标注；实查有v1.0、v1.1、v1.2、v1.2.1、v1.3 |
| `classification-severity-v111-622-20261120/data/` | v1.1.1冻结协议、来源SQLite和划分；不依赖同名在线版本目录 |
| `classification-severity-v112-nima-20261121/data/` | v1.1.2 NIMA训练所用冻结数据与清单 |
| `classification-v113-nima-review-20261122/` | v1.1.3创建时的基线、模型预测和上线验证；诊断冻结另见重度分析运行 |
| `classification-severity-minority-root-cause-20261122/` | 标签复核与专家诊断；与A100同名诊断目录关联 |

11月9日新增原图位于R740的 `/data1/tsk/蓝藻样本/`，在上述项目数据根之外，源清单和状态见[原图盘点](/archive/records/semantic/entities/projects/cyanobacteria/data/sample-inventory-20261109.md)。

在线SQLite持续接收人工保存；实验使用独立冻结快照。查看历史训练标签时读取该实验的 `data/protocol.json`、`data/source/review.sqlite3` 和实际清单，不用在线库的当前标签覆盖过去的训练事实。

## 主要实验运行根

下表R740目录均相对上述项目数据根；A100目录默认位于 `/home/zhoujunyu/`。

| 实验 | 运行目录 | 优先读取 |
| --- | --- | --- |
| v1.1严重程度原图、专家与路由 | R740 `classification-severity-v11-622-20261119/`、`classification-severity-v11-experts-20261119/`；A100 `tsk-classification-severity-v11-router-20261120/`、`tsk-classification-severity-v11-pooled-20261120/` | [v1.1详细页](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md)列出的各组报告和测试输出 |
| v1.1.1 E0 | R740 `classification-severity-v111-622-20261120/` | `sequence.json`、`reports/e0/{macro_mae,macro_f1}/` |
| v1.1.1八项损失 | R740 `classification-severity-v111-losses-20261121/`；A100 `tsk-classification-severity-v111-losses-20261121/` | 各方法 `reports/<method>/<selection>/validation_report.json` |
| CORAL原生与阈值学习率 | R740 `classification-severity-v111-coral-native-20261121/`、`classification-severity-v111-coral-threshold-lr-20261121/` | 原生最终双best、`diagnostics/`；追加任务的 `user-pause.json` |
| v1.1.1 NIMA专家／pooled／路由 | R740 `classification-severity-v111-nima-experts-router-20261121/` | `sequence.json`、`runs/`、`reports/`、`router_nima_emd/` |
| v1.1.2 NIMA原图 | R740 `classification-severity-v112-nima-20261121/` | `reports/nima_emd/{macro_mae,macro_f1}/`、训练CSV和checkpoints |
| 相对代价路由 | R740 `classification-router-relative-cost-v112-20261122/` | `formal/comparison.json`、各seed/objective双best与预测 |
| NIMA场景直连 | R740 `nima-scene-route-20261122-zgNtC3/` | `scene_probe_route_results.json`、专家场景审计 |
| 日期折外旧试跑 | R740 `nima-single-date-oof-20261122-q82Zlc/`；A100 `tsk-nima-single-date-oof-20261122-q82Zlc/` | 切换记录；旧状态已为superseded |
| A100 batch24日期折外 | A100 `/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/` | `status.json`、`results.json`、`best_macro_f1/`、教师及逐图矩阵 |
| MBAUNet V1 | R740 `mbaunet-v1-20261113-gpu0/` | `experiment.json`、`comparison.json`、`evaluation/`、`diagnostics/` |
| DeepLab五级全量 | R740 `deeplab-full-v121-20261120/`；A100 `tsk-deeplab-full-v121-20261120/` | 人标清单、训练记录、四组预测、像素核验与正式发布回执 |
| SAM3与自动五级试点 | R740 `sam3-v1-pilot-20261114/`、`auto-annotation-pilot-20261120/` | 各详细实验页记录的预标、评测和版本发布文件 |

运行根中的软链接和冻结代码可能仍供其他结果读取。例：MBAUNet旧GPU1目录保存被GPU0正式运行复用的预训练资产；阈值对照的数据链接复用E0冻结数据。完整清单记录直接子项的链接目标，后续清理应核对实际使用这些资产的运行。

## 已归档的本机临时证据

初步盘点有25处Markdown链接指向本机 `tmp/`；补查YAML来源后共28个唯一文件。11月23日将这些文件及同组必要的JSON、CSV、图像与复现脚本共88份、72,849,977字节，上传到：

`s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/`

每份对象均固定版本并逐字节回读，对应旧路径、字节数和版本URI见[证据清单](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence-manifest.json?versionId=6f7743f9-77e6-48eb-be39-c89d94324eb0)。范围包括：

- 10月9日探索过程展示及其材料。
- 10月15日V2原图的标注差异、失败样例和对照图。
- 11月21日CORAL阈值诊断、四轮控制及损失同期曲线。
- 11月22日旧日期折外进度。
- 11月23日A100折外最终摘要、固定专家池对照脚本及JSON。

Wiki正文与来源已改用固定版本URI，按[对象存储约定](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md)直接读取。初次归档之后，旧R740日期折外任务的本机同步进程仍每5分钟写入状态：其退出条件仅含success／failed，遗漏了superseded。11月23日再次只读确认旧任务为superseded、控制器和子进程均已退出，替代目录为A100 batch24；随后仅停止本机同步进程，并补存最后两份状态文件。最终版本映射见[最终证据清单](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/final-evidence-manifest.json?versionId=c0d5a39f-82cc-4031-b155-f1fd84c2eedb)，清单同时保留初次版本及停止记录。

主分支引用迁移后，再次逐字节回读88份固定版本，核对全Wiki来源与链接、相关程序和运行占用，删除了对应88份本机临时副本，共69.5MiB。匹配到的12份程序或JSON引用分别指向服务器实验目录或可重建的输出目录，均不读取这些本机副本。详细路径及核对记录见[清理回执](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/cleanup-receipt.json?versionId=d4a4397d-3fa7-429b-bff7-dcd888eacf59)；未归档的日志、锁文件和其他材料仍保留。服务器上的权重、数据库、逐图预测和现有复现实验路径继续作为原始资产使用。

## 继续保存结果

为每个独立实验保留冻结协议与来源清单、代码提交、配置、训练CSV、所选checkpoint及选模规则、逐图预测、汇总报告和必要复现脚本。Wiki链接其实际位置，摘要进入[实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)。短测、诊断、正式训练、评测、发布备份分别沿已有目录识别，不按文件年龄或目录体积直接删除。

- 2026-12-09 退役原根目录 `research/`：将 `research/cyanobacteria-scene-augmentation/MAE_V16_SIX_CLASS_HANDOFF.md` 迁入 [mae-v16-six-class-handoff.md](/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md)，其余 207 份 2026-10 实验脚本、结果与汇报资源打包上传为 [scene-augmentation-202610 完整包](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95) 并保留逐文件不可变 URI 与本地 `projects/lab/` 副本；[全量迁移清单](s3://lifekernel/data/wiki/lifekernel-maintenance/2026-12-09-research-archive-manifest.json?versionId=50a885ba-1a77-4d23-ae83-0ccbd2a8a44d)。
