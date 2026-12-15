---
type: Research Record
title: Benchmarking：应用策略与知识库工具现状
description: 在后端 `acd4c934` 基线上，Sessions 按完整助手 ID 查应用，知识库工具能搜索和分页读片段，却无法直接定位命中原文或枚举项目材料。OPTIMA FAQ 的查找需求说明了为什么要为 Agent 单独提供受会话权限约束的关联查询。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/benchmarking-tool-interfaces-20261014.md
  title: Benchmarking：应用策略与知识库工具现状（重写前全文）
---

# Benchmarking：应用策略与知识库工具现状

## 旧版应用配置在哪里生效

在 `fayu-dev-tsk` 的后端 `acd4c934` 上，`AgentApplication` 只有 `application_id`、`assistant_ids` 和 `prepare_turn`。注册表按完整 `assistant_id` 查归属。`default` 属于 chat，默认关闭联网且未选知识库。`persona` 的强制联网写在 Sessions 里。`benchmarking/default` 当时尚未注册，配置类型也不接受它。`prepare_turn` 只检查助手是否存在，已有会话沿用 `thread.config`。

适合扩展的位置是应用自己的 `resolve_config`。应用声明默认值和固定限制，Sessions 区分未传、显式 `false` 和 `null`，负责权限与持久化。注册时检查命名空间与应用一致，启动仍要求完整 ID 已注册。后续命名选用了 `test/default`、`persona/default` 和 `benchmarking/default`。

## 旧工具为什么难以查全材料

`knowledge_search` 和 `knowledge_read_document` 从运行环境取得活跃超级管理员身份及 Thread 范围。旧搜索要求 `query`、`queries` 二选一，最多返回 20 个相关片段。`document_ids=[]` 不额外限制，项目或公告过滤传空数组则无匹配，两类过滤同传取交集。结果包含代表片段、原始命中和参与合并的证据版本，预览最多 1000 字符，缺少标题、业务归属、来源链接与阅读位置。

旧阅读按启用且未删除的片段排序，`offset` 跳过可读片段，默认取 5 段、最多 10 段，共享 20,000 字符预算。长段要同时保留 `next_offset` 和 `next_content_offset`。搜索给出的片段 ID 无法直接用于阅读。后续基本版改为按解析全文行号定位。

OPTIMA 的 FAQ 可能与查询词无关，按相关度截取很容易漏掉。管理端已有目录和公告—项目映射，但目录包含未解析或停用文档，也不接收 Thread 范围。给 Agent 增加 `list_related` 时，应先筛出授权可读文档，再生成双向关系、标题、摘要和计数。管理目录节点的 `id` 是路径，真正的文档 UUID 在 `items[].document.id`。

延伸阅读　[Benchmarking 基本版：模块与工具改动方案](/semantic/entities/projects/darpa/benchmarking-mvp-plan-20261014.md) · [Benchmarking 检索工具：字段取舍与实现参照](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)

[《Benchmarking：应用策略与知识库工具现状》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/benchmarking-tool-interfaces-20261014.md)
