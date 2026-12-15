---
type: Note
title: "DARPA 交付材料导入与验收"
description: "最新整包处理结果、ZIP 归档、材料缺口与验收边界"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:36:46+08:00"
sources:
  - id: conversion-cleanup-20261014
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md
    author: system:jarvis
  - id: archives-validation
    resource: /episodic/2026/10/12/investigations/darpa/2026-10-12-archives-validation.md
    author: system:jarvis
  - id: delivery-package-audit
    resource: /episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md
    author: system:jarvis
  - id: demo-official-source-audit
    resource: /episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 交付材料导入与验收

## 最后确认的整包状态

2026-10-14 09:24:29，按本人关于 IFM 的询问只读回查：整包 13,922 份中 13,921 completed、1 failed，无 queued／running；此前重提的转换失败和供应商错误均已完成。唯一失败为历史 `DARPAForm601.ifm`，错误 `no parser supports this document type`；本次未重提或更改状态。详细快照见[转换部署后的完成核查](/archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md)，不将已知 IFM 缺模板另列待办。

本人已明确“IFM 缺模板不需要再报告了”：保留失败事实与原件，不再重复列为待办；这不等于转换成功或允许删除。当前数据处理完成与[摘要质量](/semantic/entities/projects/darpa/knowledge/summary-quality.md)、材料完整性、关系有效性和端到端回答质量分别判断。

## 包与材料变化

10 月 10 日后一份交付包原为 14,433 份材料，官网核查后新增 6 份实质公告正文，成为 14,439 份。10 月 11—12 日把 517 份 ZIP 改为归档原件，独立待解析文档为 13,922 份；这些数字对应不同材料口径。

ZIP 原件保存于各公告的 `attachments/_archives/<archive_id>/`，根 `archives.csv` 登记；成员是独立文档，名称带压缩包及 `(zip)` 提示。归档保留并逐字节核对，未登记文件仍拒收；来源 ZIP 与成员对应关系当时仅在 CSV，没有迁入数据库。[归档验证](/episodic/2026/10/12/investigations/darpa/2026-10-12-archives-validation.md)

整包正式库 UUID 为 `3b310c70-d348-4d11-ad19-830b988f7004`，名称“DARPA 项目与公告知识库”。10 月 12 日已完成迁移、构建、启动与正式导入；旧“材料未交付”“尚未开始导入”和 10 月 11 日暂停的状态均已被替代。

## 来源完整性与待核实边界

203 条交付缺正文逐条核查为：186 条精确 SAM 公告正文为空，6 条有实质正文，5 条简短或占位，6 条 SBIR 官网 403 未确认。6 条实质正文已补采、写入业务库并关闭对应问题。AutoDIDACTS 现行关系可补充，旧 ID 替代关系及附件覆盖仍保留未决；无法访问资料时，不能据此认定没有附件。[交付包核查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)

16 份早期 demo 的正文和 8 份附件已独立对照官网，但活动停止维护、公告 Inactive 和响应期限未随正文入库，ASIMOV 有更晚 FAQ 未选入 demo。它们可验证流程，不能代表资料当前完整或征集仍开放。10 月 14 日评测准备核查时历史测试库的未删除文档为零，旧 demo ID 不能直接作为当前评测集。[官网核对](/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md)

## 接入和后续维护

DARPA 无前端用户上传场景，数据低频更新，普通上传入口已隔离；整包 CLI 支持完整包接收及相同包重试，内容／归属／材料集合变化不能直接作为完整增量更新。后续业务数据库同步与通用 metadata 仍属待设计维护，开发机 `app/modules/knowledge/TODOS.md` 保存模块事项。

导入验收应分别确认包与文件对账、已接受的正文缺失、归属关系、解析与索引、检索和回答质量。[交付契约](/semantic/entities/projects/darpa/knowledge/delivery-contract.md)、[配置与界面](/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md)、[解析恢复](/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md)分别保存其依据。
