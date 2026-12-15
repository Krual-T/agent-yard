---
type: Research
title: DARPA 知识库数据库字段手册
description: DARPA 后端固定版本的知识库由 14 张 PostgreSQL 表、228 个字段及 Elasticsearch、文件存储和 Redis 共同支撑。AI4SS 复用这套设计时，尤其需要处理空间权限、异步写入、重解析后的引用追溯和 Wiki 历史恢复。
tags:
- AI4SS
- DARPA
- 知识库
- 数据库
- Schema
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md
  title: DARPA 知识库数据库字段手册（重写前全文）
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend?commit=2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6"
  title: "DARPA backend main 固定提交的 ORM、Alembic、仓储与服务源码"
---

# DARPA 知识库数据库字段手册

我为 AI4SS 研究 DARPA 知识库时，核对了后端提交 `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` 的 ORM、Alembic 迁移和业务读写代码。14 张 PostgreSQL 表的 228 列与有效迁移定义一致。检查没有连接部署数据库，线上迁移版本未知。

### 文档怎样进入检索

`knowledge_bases` 管理模型、分段和索引策略，`knowledges` 承载文档、FAQ 和导入结果。原件与解析产物存放在 MinIO 或本地目录，`resources` 登记对象，`resource_bindings` 关联使用者。删除时要等剩余绑定归零才清理文件，物理删除失败可能留下孤立对象。

Elasticsearch 负责关键词和向量检索。命中后回查 PostgreSQL，要求文档已完成、片段已启用且索引就绪，并核对修订号和内容哈希。重解析会物理替换 `chunks`，分配新 UUID，级联删除旧片段历史。Wiki 的 `chunk_refs` 靠后续生成刷新，若要追溯原始证据，需另行保留旧片段及引用关系。

### 异步任务怎样恢复

`task_pending_ops` 持久化任务，Redis 负责唤醒和并发协调。文档全局并发上限为 5，每库可设 1–5，投递预留和执行租约各 120 秒，每 20 秒续租。队列失败次数与解析日志的 `attempt` 分开计算。整文替换片段时没有校验 `owner` 或 `attempt`，旧任务晚到仍有覆盖风险，复用时应在写入处核验执行身份。

### Wiki 能恢复什么

自动页在 `page_metadata.sources` 按文档保存贡献，重生成或撤回只处理对应来源，遇到人工或 Agent 编辑过的同名页会报冲突。恢复历史会新建版本，恢复标题、类型、状态、正文、摘要和别名，重建双链，保留当前 slug、来源和目录。`source_refs` 采用 `文档UUID|标题`，Agent 权限查询也依赖这个格式。

DARPA 核心表没有租户或空间字段，活动库名全表唯一。AI4SS 需要重新设计身份、空间授权和领域资料关系。历史迁移 `0046` 会不可逆地删除旧表，适合提取目标结构后另写迁移。

[现场记录《DARPA backend main 固定提交的 ORM、Alembic、仓储与服务源码》](ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend?commit=2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6)

[《DARPA 知识库数据库字段手册》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md)
