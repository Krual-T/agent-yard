---
type: Project Note
title: LifeKernel 原始证据存储选型
description: 本人决定先试用 RustFS；原文留在自控设备，正按内容职责确定归档范围，独立备份尚待落实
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

# LifeKernel 原始证据存储选型

2026-10-19，本人准备推进 [TODO](../../TODOS.md) 中“Wiki 记忆接入与每日采集证据对象存储”，要求先判断 MinIO 是否合适，再分析纳入目录。本人在本轮明确选择：**原文只放在自己控制的设备，优先自建。** 该边界针对本次原始证据存储，不外推为所有项目的云服务政策。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

同日，本人明确决定：**先试用 RustFS，接下来分析哪些内容进入对象存储。** 当前已选定试用产品，归档范围仍在讨论；尚未部署服务、上传材料或完成恢复验证。此前 Jarvis 建议对比 SeaweedFS 与 RustFS，现按本人选择先验证 RustFS，SeaweedFS 保留为备选。[本人选择](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

MinIO、RustFS 这类产品统称“对象存储系统”，本次采用的接口类别为“兼容 S3 的对象存储”。Jarvis 建议将 LifeKernel 用来保存原文、附件和可追溯材料的用途称为“原始证据库”；这是用途称呼，不绑定某个软件。事实来源、候选差异和内容边界见[选型报告](../../research/lifekernel-object-storage/2026-10-19/调研报告.md)。

2026-10-19 核对官方 issues 与安全公告：当前正式版为 1.0.3；历史版本覆盖和 Object Lock 强制删桶漏洞已在 1.0.2 修复，单盘失控读盘也已有报告人在 1.0.2 预览版复测改善。仍有旧数据升级后的单机扫描恢复、1.0.3 集群重启就绪异常报告，不能仅凭 Open 状态认定最新版存在同样故障，也不能把集群条件直接套到单机。小样按当前正式版验证后台 I/O、重启恢复和历史版本内容。具体版本、触发条件、证据限制和官方链接统一保存于[问题核查](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#2026-10-19-官方问题核查)，以后部署前重新核实。

同日核实 SeaweedFS 的生产适用性：官方明确支持 `weed mini` 单机生产，EPFL 的 LCMD 项目也公开记录了该方式的生产使用；该案例的数据可重建，不能替代本项目的原文备份验证。当前正式版 4.48 仍有 S3 空目录列举兼容报告，另有丢失 master 状态后的恢复问题正在修复。生产用途成立，但尚未实测证明它在本场景比 RustFS 更可靠；后续若启用该备选，沿用相同恢复目标比较。来源与适用条件见[生产适用性](../../research/lifekernel-object-storage/2026-10-19/调研报告.md#seaweedfs-的生产适用性)。

纳入建议：已封存日 run、本人收尾后的复盘补充、仍被引用的旧周报证据优先；保存原文及必要附件、当时被采用的提取结果，以及解释其来源所需的冻结清单。回补和改进实验按引用价值筛选。收藏列表快照、小型清单与流程状态仍由原模块按现有 Git 策略维护。未完成采集、缓存、运行环境、外部项目和凭据不整目录纳入；具体范围与体积见[目录盘点](../../research/lifekernel-object-storage/2026-10-19/调研资料/目录盘点.md)。Wiki、日志正文与原始证据的权威位置按[数据策略](../decisions/lifekernel-data-placement.md)区分，本轮未迁移。

下一阶段样本建议为已收尾的 2026-10-17，run `20261018T102430+0800`。先在当前个人 ThinkPad 验证上传、空缓存取回、真实引用回查、失败恢复和独立备份恢复；独立个人备份设备尚未落实。同盘对象存储不能代替独立备份，验证完成前保留本地原件。
