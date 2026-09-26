---
type: Continuity Handoff
title: Fayu 业务与系统架构整理
description: 恢复 Fayu 架构文档、新写作与 AI4SS 及审验的 Harness 定位、已核实模块和后续补充范围
tags: [continuity, fayu, datgs, darpa, architecture]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-26T21:49:04+08:00
sources:
  - id: architecture-user-direction
    resource: conversation://lifekernel/2026-09-26-fayu-business-architecture
    author: human:tang-shaokun
  - id: architecture-document
    resource: https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf
    author: human:tang-shaokun
---

# Fayu 业务与系统架构整理

## 用户确认的方向

2026-09-26，汤少坤确认 Agent Harness 支撑**新写作、AI4SS、审验**三类业务能力，并要求整理已有架构图，结合仓库逐步补齐遗漏模块。这是业务定位；生产启用范围、迁移和流量状态需要另行核实。架构主图表达系统与业务能力，Agent 内部关系单独展开。

## 当前文档与证据

工作文档为[《Fayu 业务与系统架构》](https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf)。2026-09-26 已追加系统关系图、Harness 运行关系图两张可编辑画板，以及 DATGS 14 组和 DARPA 12 组模块、知识与解析边界、后续补充顺序、源码证据。原始手绘图保留，后续维护同一文档。

独立审阅在现状模块地图范围内通过。已回读确认标题、7 个章节、6 张表格与 3 张画板（含原图）存在；飞书预览发现的两处长标签换行已通过扩大对应文字节点宽度修正。未核验生产运行状态或前端入口。

本次只读核查使用 `fayu-dev-tsk` 开发机：

- DATGS：`/home/tsk/projects/datgs-backend@16796d0de57b527ecd567cf730b29fde2a69a8a7`；`server/algoragservice/rag_sdk.py` 有原有未提交修改，架构证据采用已提交代码。
- DARPA：`/home/tsk/projects/darpa_fullstack/darpa_backend@71f14169566366534d683a172ab5dbf35370fca8`。
- RAGService：`/home/tsk/projects/ragservice@2c69898f384a3b1f6023bf1d271efb727bd6c11c`。

代码核查的关键边界：DATGS 的 AI4SS 包含研究业务管理和专用助手；QT 是表格与 SQL 能力；Commerce 合规审查与 Harness 审验分别管理；AutoWrite / AlgoFlow 与统一 Agent 写作入口并存。DATGS 接入 RAGService；DARPA 的 Knowledge 和 Harness 在自身仓库实现。以上为指定提交的源码现状，持续变化时以仓库复核结果更新文档。

## 后续补充

1. 前端菜单与后端模块对应关系，三类 Harness 业务的可用范围与正式名称。
2. 新写作阶段与正文修订、AI4SS 研究与分析、审验场景与专家协作的各自流程。
3. Knowledge、QT、会话附件和审验原文解析的数据与任务生命周期。
4. 账户权限、额度运营、Commerce、报告与工具箱的业务边界。
5. AlgoFlow 服务端、解析服务实例、实际数据库与索引、Worker 和部署关系。
6. 业务情报数据如何采集、更新并进入 Knowledge，以及本次仓库之外的 Fayu 系统。

后续恢复时直接读取飞书文档与对应仓库。临时 XML、SVG 和 PNG 位于 LifeKernel 忽略目录 `tmp/fayu-architecture-20260926/`，用于本次发布与校验，不作为长期唯一事实源。
