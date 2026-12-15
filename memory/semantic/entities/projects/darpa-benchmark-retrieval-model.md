---
type: Note
title: DARPA 对标镜鉴实体与检索建模
description: DARPA 对标镜鉴已实现项目、公告和材料的交付与知识库接入。正式批次处理了13,922份独立文档，摘要质量、回答质量和全库检索效果仍有各自的验收问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa-benchmark-retrieval-model.md
  title: DARPA 对标镜鉴实体与检索建模（重写前全文）
- resource: "/semantic/entities/projects/darpa/knowledge/summary-quality.md"
  title: "DARPA 摘要内容质量核查"
- resource: "/semantic/entities/projects/darpa/entity-model.md"
  title: "DARPA 全域实体与字段来源"
- resource: "/semantic/entities/projects/darpa/knowledge/delivery-contract.md"
  title: "DARPA 材料交付契约与身份映射"
- resource: "/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md"
  title: "DARPA 解析、失败恢复与收尾"
- resource: "/semantic/entities/projects/darpa/knowledge/storage-capacity.md"
  title: "DARPA Elasticsearch 容量与迁移"
- resource: "/semantic/entities/projects/darpa-dev-environment.md"
  title: "DARPA 开发机前后端联调环境"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 对标镜鉴实体与检索建模"
---

# DARPA 对标镜鉴实体与检索建模

少坤希望先弄清 DARPA 各类实体之间的关系、字段含义和原始来源。项目与公告的交付采用既有数据库映射，同时检查交付范围、引用、重复和材料直接归属。关系评分、加工标签和模型摘要可帮助查找线索，核实事实仍要读原始材料。

当时的应用面向后台维护和前端关系浏览、检索，已接入固定知识库与查询工具。普通用户上传不在需求内，完整增量采集和自动更新暂缓。预算、Award 与成果之间的全域建模仍处于方案阶段。

正式批次验收时，13,922份独立文档中有13,921份为 `completed`，1份历史 IFM 为 `failed`，队列中没有等待或运行的任务。少坤要求保留 IFM 记录，不再重复催办。该阶段后台调度已切换到 Taskiq。

后续内容审阅累计发现473份文档存在摘要问题，包含轻微项，涉及拒答、错配、截断等情况，尚未决定统一修复或停用哪些摘要。接续验收时要分开看原料与归属、解析和索引、查询范围、最终回答。该批次已有处理统计，仍缺全库端到端效果和回答质量的验收结论。

延伸阅读　[DARPA 后台任务与 Taskiq 切换](/semantic/entities/projects/darpa/task-queue.md) · [DARPA 对标镜鉴应用与查询契约](/semantic/entities/projects/darpa/agent/benchmarking.md) · [DARPA 知识库配置、归属与材料界面](/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md) · [DARPA 交付材料导入与验收](/semantic/entities/projects/darpa/knowledge/import-status.md)

[《DARPA 对标镜鉴实体与检索建模》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa-benchmark-retrieval-model.md)
