---
type: Project Note
title: LifeKernel 原始证据存储选型
description: 本人要求原文留在自控设备；SeaweedFS 与 RustFS 纳入首轮验证，日批次与旧周报优先归档，独立备份尚待落实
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

Jarvis 当前建议将 SeaweedFS 与 RustFS 纳入首轮单机验证，SeaweedFS 保留为偏保守的默认建议，Garage 作为精简方案备选。最初因 RustFS 正式版发布较近而将其列为一般备选；本人随后询问 RustFS，补查 1.0.0 标签、单机与升级文档后确认其功能覆盖本次需求，将它提升为首轮候选。发布时间较近需要验证，不能独立证明可靠性更差；本人询问不等于决定采用。RustFS 单机单盘无冗余，扩成多盘须新建部署并通过 S3 迁移。此处为调研建议，未经本人确认采用，也未做部署与恢复实测。事实来源和候选差异见[选型报告](../../research/lifekernel-object-storage/2026-10-19/调研报告.md)。

纳入建议：已封存日 run、本人成稿前收尾的复盘补充、仍被引用的旧周报证据优先；回补和改进实验按引用价值筛选。收藏列表快照、小型清单与流程状态仍由原模块按现有 Git 策略维护。未完成采集、缓存、运行环境、外部项目和凭据不整目录纳入；具体范围与体积见[目录盘点](../../research/lifekernel-object-storage/2026-10-19/调研资料/目录盘点.md)。Wiki、日志正文与原始证据的权威位置按[数据策略](../decisions/lifekernel-data-placement.md)区分，本轮未迁移。

下一阶段样本建议为已收尾的 2026-10-17，run `20261018T102430+0800`。先在当前个人 ThinkPad 验证上传、空缓存取回、真实引用回查、失败恢复和独立备份恢复；独立个人备份设备尚未落实。同盘对象存储不能代替独立备份，验证完成前保留本地原件。
