---
type: Note
title: "DARPA 对标镜鉴实体与检索建模"
description: "业务关系、材料交付、知识库处理与质量问题的主题入口"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:27:04+08:00"
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 对标镜鉴实体与检索建模

## 当前已确认状态

截至 2026-10-15，项目／公告／材料的交付与知识库接入已实现，正式材料已处理；全域预算、Award 与成果建模仍是独立建议，不能与已实现范围混同。

- 最后一次核查时，正式批次共有 13,922 份独立文档。其中 13,921 份为 completed，1 份历史 IFM 为 failed。没有任务在排队或运行。IFM 按本人要求保留记录，不重复催办。[导入结果与验收边界](/semantic/entities/projects/darpa/knowledge/import-status.md)
- 后续内容审阅累计确认 473 份摘要问题，包含轻微项，尚未决定统一处理或停用范围。处理成功不等于摘要质量合格。[摘要质量](/semantic/entities/projects/darpa/knowledge/summary-quality.md)
- 后台调度已在 10 月 15 日切换为 Taskiq；早期“待切换”和暂停快照已被后续部署替代。[后台队列](/semantic/entities/projects/darpa/task-queue.md)
- 对标应用、固定知识库与工具已实现，回答质量及全库端到端效果仍待验收。[应用与查询契约](/semantic/entities/projects/darpa/agent/benchmarking.md)

本页记录最后确认的结果；需要实时数量、运行版本或服务状态时，再读相应系统。

## 按问题恢复

| 需要回想什么 | 从哪里开始 |
| --- | --- |
| 实体、字段来源、预算及成果链路 | [全域实体模型](/semantic/entities/projects/darpa/entity-model.md) |
| 清单、文档身份、材料直接归属与验收 | [交付契约](/semantic/entities/projects/darpa/knowledge/delivery-contract.md) |
| 正式包、ZIP 归档、处理完成与缺口 | [导入验收](/semantic/entities/projects/darpa/knowledge/import-status.md) |
| 摘要拒答、错配、截断与语义审查 | [摘要质量](/semantic/entities/projects/darpa/knowledge/summary-quality.md) |
| 解析路线、重试、取消与恢复 | [解析恢复](/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md) |
| 配置复制、metadata 和材料浏览 | [配置与界面](/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md) |
| ES 内存、索引限制与历史迁移 | [容量核查](/semantic/entities/projects/darpa/knowledge/storage-capacity.md) |
| 开发位置、服务、Agent 与评测 | [开发环境入口](/semantic/entities/projects/darpa-dev-environment.md) |

## 本人确认的研究边界

先理解整体实体关系、字段含义和原始来源；不能把既有加工结果、关系评分或 LLM 摘要直接当作已核实事实。项目—公告交付关系按本人 9 月 30 日决定采用现有数据库映射，保留范围、引用、重复和材料归属检查。

完整增量采集与自动更新暂缓，DARPA 当前服务于后台维护和前端关系浏览／检索，普通用户上传不在需求内。材料审查、解析与索引、查询范围和回答质量分别验收。[交付契约与来源](/semantic/entities/projects/darpa/knowledge/delivery-contract.md)
