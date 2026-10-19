---
type: Project Note
title: LifeKernel 对象存储与知识归档
description: 先试用 RustFS；正式日志归 Wiki，证据、data、research 和现有 improvements 材料纳入对象存储，尚未迁移
tags: [lifekernel, storage, evidence, s3, self-hosted]
status: draft
sources:
  - id: owner-storage-boundary-20261019
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
  - id: storage-selection-20261019
    resource: ../../research/lifekernel-object-storage/2026-10-19/调研报告.md
    author: agent:jarvis
---

# LifeKernel 对象存储与知识归档

2026-10-19，本人准备推进 [TODO](../../TODOS.md) 中“Wiki 记忆接入与每日采集证据对象存储”，要求先判断 MinIO 是否合适，再分析纳入目录。本人在本轮明确选择：**原文只放在自己控制的设备，优先自建。** 该边界针对本次原始证据存储，不外推为所有项目的云服务政策。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

同日，本人明确决定：**先试用 RustFS，接下来分析哪些内容进入对象存储。** 当前已选定试用产品，归档范围仍在讨论；尚未部署服务、上传材料或完成恢复验证。此前 Jarvis 建议对比 SeaweedFS 与 RustFS，现按本人选择先验证 RustFS，SeaweedFS 保留为备选。[本人选择](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

MinIO、RustFS 这类产品统称“对象存储系统”，本次采用的接口类别为“兼容 S3 的对象存储”。当前范围同时包含证据、业务数据和研究资料，统一简称“对象存储”；“原始证据库”只描述其中一种用途。事实来源、候选差异和内容边界见[选型报告](../../research/lifekernel-object-storage/2026-10-19/调研报告.md)。

2026-10-19 核对官方 issues 与安全公告：当前正式版为 1.0.3；历史版本覆盖和 Object Lock 强制删桶漏洞已在 1.0.2 修复，单盘失控读盘也已有报告人在 1.0.2 预览版复测改善。仍有旧数据升级后的单机扫描恢复、1.0.3 集群重启就绪异常报告，不能仅凭 Open 状态认定最新版存在同样故障，也不能把集群条件直接套到单机。小样按当前正式版验证后台 I/O、重启恢复和历史版本内容。具体版本、触发条件、证据限制和官方链接统一保存于[问题核查](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#2026-10-19-官方问题核查)，以后部署前重新核实。

同日核实 SeaweedFS 的生产适用性：官方明确支持 `weed mini` 单机生产，EPFL 的 LCMD 项目也公开记录了该方式的生产使用；该案例的数据可重建，不能替代本项目的原文备份验证。当前正式版 4.48 仍有 S3 空目录列举兼容报告，另有丢失 master 状态后的恢复问题正在修复。生产用途成立，但尚未实测证明它在本场景比 RustFS 更可靠；后续若启用该备选，沿用相同恢复目标比较。来源与适用条件见[生产适用性](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#seaweedfs-的生产适用性)。

本人随后明确纠正目标：正式日报等知识归 Wiki；证据、`data/` 与完整 `research/` 资料进入对象存储，现存 `improvements/` 材料也先纳入，是否删除以后再定。此前把收藏快照、研究报告和正式日志标为“留在 Git”的树混淆了当前布局与迁移目标，不再作为目标范围使用。已确认的分工统一见[数据策略](../decisions/lifekernel-data-placement.md#已确认的迁移目标)；尚未实施物理迁移或删除。

`backfills` 指旧日期的补采、补算和采集流程验证材料，既有有效历史证据，也有未完成的试验事务；`supplements` 指本人主动补充、自动采集未覆盖的会议记录、评审说明等材料，采集时可将所用版本冻结进 run。`improvements` 当前主要剩下旧改进追踪的历史评估证据，原流程与旧改进项已退役；详情见[退役记录](lifekernel-evolution-effectiveness.md)。原文、被采用的提取稿及其来源清单仍需一同可恢复。具体目录、容量和消费者核查见[目录盘点](../../research/lifekernel-object-storage/2026-10-19/调研资料/目录盘点.md)。

本人进一步提出按 `data/<topic>/xhs`、`data/daily_log/<year>/<month>/<day>/` 组织对象路径并询问是否更合适。Jarvis 当前建议采用“主题优先，再按来源或日期展开”，保留现有收藏批次、日报 run_id 和复盘收尾时间；收藏跨平台清单仍保持完整，日报日期取报告标签。该路径方案仍在讨论，尚未创建桶或迁移对象，具体树与约束见[路径组织建议](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#对象路径组织建议)。

下一阶段样本建议为已收尾的 2026-10-17，run `20261018T102430+0800`。先在当前个人 ThinkPad 验证上传、空缓存取回、真实引用回查、失败恢复和独立备份恢复；独立个人备份设备尚未落实。同盘对象存储不能代替独立备份，验证完成前保留本地原件。
