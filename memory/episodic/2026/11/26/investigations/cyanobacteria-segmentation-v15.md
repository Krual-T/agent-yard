---
type: Investigation Record
title: 五级分割v1.5的260张人标与跨账号任务核查
description: 按实际保存者补回3份遗漏的标注，将对应任务转给 tangshaokun，保留本人在原杜任务上的25份重标；v1.5已发布260张人标、940张待复核
status: stable
tags: [cyanobacteria, segmentation, annotation, data-audit, collaboration]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:08:32+08:00"
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 要求整理新增分割标注为1.5，仔细核查本人是否标过杜的任务，并将漏掉任务转至tangshaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-v15
    author: agent:jarvis
    title: 实际保存者与任务归属分开核查、三张任务转移、260张快照导出、正式7860发布及12个原库逐表保留核验
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
---

# 五级分割v1.5的260张人标与跨账号任务核查

2026年11月26日16:21:52，正式7860工作台已上线 **v1.5 合并人工标注**，初始 **260张已标注、940张待复核**，合计1,200张。相对当天最初发布的v1.4冻结快照216张，增加44张：v1.4后续新保存41张，加上本次补回的3张。新快照覆盖22个采集日期；最新人工保存为15:52:07，16:06:06冻结来源，16:20:09完成训练格式导出。

在工作台选择v1.5继续标注；原v1.4及更早版本继续保留。分割页仍沿用URL或浏览器已选版本，新增版本后需要手动切换。已有v1.4的216张训练快照和Fold0实验结果保留原口径。

## 本人在杜任务上标注的核查结果

管理员可以跨成员改标。任务归属保存在`work_assignments.user_id`，实际保存账号保存在`work_events.actor_id`，保存时两者不必相同。`ReviewStore.save`在同一事务写入标注与保存事件，事件账号来自实际登录身份；跨版导入另保留原保存者、原时间和源版本。

实际核对v1.2、v1.3、v1.4的保存与导入历史后确认：

- v1.2未发现tangshaokun直接保存的事件。
- tangshaokun在后续版本保存的最新标注中，**25张图片原先在v1.2分给杜**，其中18张在v1.2已有杜保存的旧标签。这25张均已采用本人的新结果，当前归属tangshaokun，全部进入v1.5。
- **真正漏掉的是#19、#22、#25**：任务仍挂在杜名下，最后实际保存者已经是qirz。旧的任务归属筛选将这3张一并排除；v1.5按实际保存来源补回。

25张图片编号为：43、253、259、274、304、307、310、313、316、319、322、352、355、370、373、379、418、439、604、910、919、940、1009、1036、1042。完整来源集合以`preparation.json`的两个独立编号列表为准。

截至冻结时，v1.2共350张有保存，原杜名下165张中最后实际保存者为杜的162张、qirz的3张。以后合并采用最新可信实际保存者：保留qirz、kongxingyu、tangshaokun，排除杜实际保存的源记录；导入沿用原人工保存时间，去重时优先采用较新的可信人标，同一时间优先较新版本。

## 漏掉的三张任务已经转移

按本人要求，16:11:55通过既有`Collaboration.assign`把v1.2的#19、#22、#25从账号2转到tangshaokun账号4，逐条记录assign事件；新v1.5中三张同样归账号4。

三张原尺寸掩膜、区域等级、标注修订号与原人工保存时间逐项不变，历史实际保存者qirz保留。任务分配修订号从4变为5。转移前备份为运行根的`before-missing-task-transfer.sqlite3`，结果见`missing-task-transfer.json`。冻结来源早于转移，因此逐图来源中保留当时的原归属2，目标归属为4。

## v1.5采用的数据

| 项目 | 数量或结果 |
| --- | --- |
| 采用源版本 | v1.4最新257张，v1.2补回3张；v1.3可信人标已被覆盖 |
| 实际人工保存者 | qirz 150张、kongxingyu 27张、tangshaokun 83张 |
| 已标注任务归属 | tangshaokun 159张、kongxingyu 101张 |
| v1.5全部任务归属 | tangshaokun 1,099张（159已标、940待标），kongxingyu 101张（全部已标） |
| 旧图保留 | 最初v1.4的216张、冻结时在线v1.4的257张均保留 |
| 旧图重新保存 | #153保存内容更新、等级像素不变；#274有10,836,043个原尺寸等级像素变化，采用最新结果 |
| 训练格式 | 260张完整原图缩放到1024×768，图像与最近邻缩放等级掩膜各260份；没有裁剪 |
| 标签含义 | 水面0—4级、背景5、忽略255；原尺寸忽略像素为0 |

原尺寸0—5级像素数依次为597,930,264／709,332,213／822,696,741／384,615,317／284,958,408／367,887,985。原尺寸分区掩膜、区域、标注修订号、原保存时间逐字节继承所选记录；其余940张沿用v1.4模型初稿，继续待人工复核。v1.5独立冻结1,200张的等级像素排序，共享五级参照。

另核查#21、#24、#27的旧保存事件与当前修订号差异：11月18日添加背景类别时统一提升了修订号，未改原保存时间；v1.2与v1.3对应掩膜、区域和时间一致。此次采用已核实的迁移记录解释差异，未将迁移或导入时间当作新人工保存。

## 正式发布与验证

R740源码提交`65249a91e8ab8fc33d2bdad0965bf9cfc21bc354`已从独立工作树快进合入本地main。正式服务发布号`20261126-segmentation-v15`，发布后PID3096846；正式数据库为`/data1/tsk/cyanobacteria_mae/datasets/segmentation/annotations/v1.5/review.sqlite3`。

项目CPU检查245项通过、6项GPU检查排除；工作台Python检查73项、前端检查50项通过。静态检查没有新增Ruff问题，`git diff --check`通过。正式HTTP已确认1,200张中的260完成／940待复核，三张补回图片及本人重标图片可编辑，团队分工返回159／101张已完成，E0就绪；临时验证会话已移除。

发布前使用既有三把服务锁，确认无其他同实例任务、无排队或运行中的分割任务、冻结后无新增人工保存；已有连接为模型及任务查询轮询。备份12个原数据库，发布后逐表核对一致，既有18项Luna源码修改逐文件保留。只新增v1.5并重载标注工作台；本轮未启动训练。独立任务工作树已回收，来源分支与提交继续保留。

R740证据根：`/data1/tsk/cyanobacteria_mae/segmentation-v15-20261126/`。

- `preparation.json`、`snapshot-20261126T080606/summary.json`：来源、数量、25张交叉任务、3张补回、旧图改级和像素统计。
- `snapshot-20261126T080606/selection.json`、`annotations.csv`：260张逐图实际保存者、原与目标归属、源修订号和原保存时间。
- 同一快照的`source-dataset/annotations/v1.5/review.sqlite3`及`dataset/dataset.json`：冻结原尺寸标签与260张训练格式清单；`dataset/images/`、`dataset/masks/`为导出。
- `missing-task-transfer.json`、`before-missing-task-transfer.sqlite3`：三张原任务转移及恢复依据；`assignment-audit-verification.json`核对正式接口中三张补回及25张本人重标的归属。
- `code-delivery.json`、`checks.json`、各项测试日志、`deployment.json`、`http-verification.json`、`cleanup.json`：代码、正式接口和工作树交付证据。
- `deploy-backups/`、`previous-command.json`、`rollback.txt`：发布前12库与启动恢复入口。恢复前先保存最新人标；后续已有新保存时按目标记录处理，保留新v1.5数据。
