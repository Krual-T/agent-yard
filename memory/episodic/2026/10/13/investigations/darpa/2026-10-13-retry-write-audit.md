---
type: Research Record
title: "DARPA 文档失败重试的覆盖语义核查"
description: "研究记录：DARPA 文档失败重试的覆盖语义核查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-retry-write-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:10:04+08:00"
---

# DARPA 文档失败重试的覆盖语义核查

2026-10-13，核查开发机后端工作树 `darpa_backend/.test-impact/worktrees/model-concurrency-retry`，基线提交 `16f3296`；同时审阅本地 `tmp/darpa-concurrency-retry/` 的后处理恢复补丁。初始只读核查后，按主线分工让问题生成步骤的完成标记在版本变化后及时失效，并执行真实数据库与 ES 专项验证；没有调用模型或修改正式数据。本记录不代表补丁已经部署。

## 当前修复边界

用户要求优先跳过已完成步骤；未完成或提交结果不确定时可以重放，但应覆盖同一逻辑产物，不累计副本。本轮实现聚焦正文已入库后的恢复。解析资源上传与物理清理问题单列为已知问题，暂不实施。

| 产物 | 当前覆盖机制 | 恢复要点 |
| --- | --- | --- |
| 正文 chunks | `management/repository.py:926` 的 `replace_chunks` 在同一事务删除旧 chunks 并插入本次 chunks | 已提交正文时保留 completed/finalizing，重试跳过解析；无需为了去重固定全流程 chunk UUID |
| 文档 ES | `indexing/elasticsearch_vector_store.py:333` 按文档删除旧 document/generated_question，再写本次记录 | 部分写失败可重放；成功重试不累计旧正文、摘要或问题 |
| 原文摘要 | `repository.py:1618` 在文档锁下复用 summary chunk；ES 以 `chunk:<id>` 覆盖 | 复用已保存内容；通过现有 `entry_fingerprints` 比较已写索引，匹配时跳过 embedding 与 ES 写入 |
| 中文摘要 | `repository.py:1697` 按 chunk/revision 整体覆盖 `metadata.summary_zh` | completed 跳过；失败仅重新生成中文，不额外创建 ES 文档 |
| 生成问题 | `postprocessing_service.py:246` 先按 chunk 替换 ES，随后 `repository.py:1591` 整体覆盖 metadata | `generated_questions` 存在表示该次写入完成；空数组也是完成结果，缺少时重放 |
| 解析资源 | `repository.py:1296` 替换当前绑定，保留 source，旧资源记录软删除 | 正常完成后只保留当前活动绑定；软删除的历史行不是活动副本，但异常物理文件残留尚未修复 |

ES 与数据库不处于同一事务。中间失败可暂时造成不一致；这里的覆盖结论指成功重试后的结果，不承诺每一步跨系统原子提交。检索物化会校验文档状态、chunk revision 与问题 metadata，过滤未完成文档及失效问题。

## 后处理补丁审阅

本地补丁在原文摘要存在时复用原行及内容；只有查到的 ES 元数据与目标记录一致才跳过写入，缺失或不匹配则重新向量化并覆盖相同 source key。中文摘要状态是在原文 ES 写成功后建立，因此已有中文状态的恢复入口可以继续只处理中文。原文索引检查复用现有 ES 读取能力，没有增加新哈希或新完成表。

生成问题补丁为正文 chunk 投影 `generated_questions`，按 `None` 与已保存列表区分未完成/完成；已完成列表为空时也跳过模型调用。发现一个需要配套修正的失效边界：

- `documents/chunks/chunk_repository.py:230-234` 只有正文变更才删除问题 metadata，但正文变更和启停都会递增 `content_revision`。
- `documents/chunks/chunk_service.py:189` 的编辑后索引更新只写正文，不更新问题 ES revision；检索层会拒绝旧 revision 问题。
- 因而，问题生成中途失败后，如果用户将先前已完成的 chunk 禁用再启用，直接按 metadata 存在跳过会留下失效的问题索引。原来全量重做的问题生成会恢复这一情况。
- 已落实最小配套修法：任意非 no-op 编辑导致 revision 变化时都清除 `generated_questions`，包括启停；完全相同的编辑仍提前返回，保留完成结果。没有增加版本字段、状态表或框架。

完成凭据仅对当前 revision 有效；启停后的文本内容虽然相同，问题 ES 的旧 revision 仍需更新。

## 暂不实施的资源残留问题

`documents/processing_service.py:247-317` 每次分配随机新资源路径，先上传图片/附件与 Markdown，后登记资源并替换绑定。

1. 上传中途失败、Markdown 保存失败或资源事务失败时，先前已经上传但尚未登记的对象没有异常清理。后续重试换用新路径，无法通过当前资源绑定发现这些孤儿文件。
2. `repository.py:1356` 在物理删除前直接将旧资源标为 deleted 并移除绑定。之后物理删除失败、取消或进程退出时，下次替换不会重新收集这批旧文件，可能永久残留。
3. 现有 `complete_resource_deletion():837` 支持 deleting → deleted，但仅文档删除流程使用；未发现资源清理 pending 队列或自动恢复机制可直接复用。

以后处理此项时，普通异常路径可先清理未绑定的新对象，并保留原始错误；提交结果不确定时必须先确认绑定，避免误删已提交资源。旧资源应先标 deleting，物理删除成功后再标 deleted，并在重试中继续扫尾。若要求覆盖 worker 硬退出，还需要上传前持久化待处理路径清单；只加 finally 不足以实现这一保证。无需先建立通用清理框架。

资源切换早于 chunks 提交，失败时旧 chunks 的图片引用可能失效；但检索物化限定 `parse_status=completed`，不会向搜索返回这类处理失败或尚在处理的旧内容。本轮不为此引入两阶段资源/chunks 发布机制。

## 专项验证与后续入口

修改既有 `test_generated_question_match_returns_current_source_chunk`，参数化为 content-change 与 disable-chunk，独立查询数据库确认 revision 递增且问题完成字段消失。使用真实 PostgreSQL、Elasticsearch 与 FastAPI，不替换生产行为，不调用模型。

- 红测：原实现执行 disable-chunk，83.90 秒后按目标缺陷失败；revision 已为 1，metadata 仍是 `{"generated_questions": []}`。证明合法空结果也会作为过期完成凭据遗留。
- 绿测：修复后 content-change 与 disable-chunk 一次运行，`2 passed`，115.60 秒；只有既有依赖弃用警告。统一提交门禁由主线执行。

执行入口为工作树内 `TMPDIR="$PWD/.test-impact/tmp" UV_NO_SYNC=1 PYTHONPATH=. .venv/bin/python -m pytest -x -q tests/integration/knowledge/retrieval/test_knowledge_search_api_postgres.py::test_generated_question_match_returns_current_source_chunk`；红测仅选择其中 `[disable-chunk]`。

- `tests/integration/knowledge/documents/parsing/test_knowledge_parser_assets_postgres.py:79/125`：真实 PostgreSQL 与本地存储，已有正常保存、替换绑定及删除旧物理对象场景；尚缺异常清理场景。
- `tests/integration/knowledge/retrieval/test_knowledge_search_api_postgres.py`：问题写入、物化、正文编辑与启停后的完成凭据失效。本轮只运行该目标用例，没有运行整个文件。

行号以基线 `16f3296` 为准；后处理补丁审阅结论以本次读取的本地补丁为准，后续主线修改需另行确认。
