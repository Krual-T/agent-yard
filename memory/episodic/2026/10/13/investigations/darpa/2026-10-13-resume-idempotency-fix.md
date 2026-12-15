---
type: Research Record
title: "DARPA 入库后失败恢复与重复写入"
description: "研究记录：DARPA 入库后失败恢复与重复写入；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-resume-idempotency-fix.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DARPA 入库后失败恢复与重复写入

2026-10-13，用户要求修复摘要入库后的恢复、正文入库后收尾状态两个问题，并明确：允许必要的重复执行，不代表每次重做；已经完成的步骤应跳过，必要重试应覆盖同一份业务结果，不能新增重复产物。

## 实现

独立工作树：开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/model-concurrency-retry`，分支 `codex/model-concurrency-retry`，接续等待并发超时修复 `16f3296`，修复提交 `f86294d`。随后按用户授权，与正式分支已有主分支更新 `d23d46d` 合并为 `3d41d89`，已部署并恢复原队列，未推送。部署过程见下文。

### 摘要恢复

- 原文摘要已经保存在数据库时，复用该行的内容、ID、hash 和 revision，不再调用模型生成原文摘要。
- 原文摘要尚未建立中文处理状态时，通过既有 ES `entry_fingerprints` 查询同一 source key，比较所属知识库/文档、内容与版本、业务 metadata、启用状态和 embedding identity。
- 索引一致就跳过 embedding 和 ES 写入；缺失或过时才重新向量化并覆盖 `chunk:<summary_id>`，然后生成中文摘要。
- 已存在中文状态时沿用现有恢复规则：中文失败只补中文，completed 直接复用。中文结果保存在原摘要 metadata，不额外增加 chunk 或 ES 文档。
- ES 与数据库之间没有跨系统原子事务；数据库提交结果不确定时，以持久化结果及 ES 查询判断下一步，必要写入使用同一 ID。这里不承诺任意外部删除/篡改后自动修复全部索引。

### 正文收尾与任务恢复

- `replace_chunks()` 已提交正文和 parse_status=completed/finalizing 后，后续阶段记录或收尾异常不再把解析状态改回 failed/unprocessed。
- 任务仍记录失败/中断和原始错误，未结束的 span 仍收尾；只有 pending/processing 的摘要标为 failed，completed/none 保留。
- 中断恢复保留 Wiki phase。正式消费者恢复时根据持久化状态跳过正文，保留原 chunk ID、数量及解析次数。

### 生成问题及其他写入

- `load_document_chunks()` 返回已有 `generated_questions`；后处理逐 chunk 跳过完成项，空列表也表示完成。全部完成时不加载模型配置或发送模型请求。
- 生成问题结果在 ES 成功后才保存到 chunk metadata。未完成或提交结果不确定时可以重新执行；ES 按 chunk 替换问题集合，metadata 整体更新，不累积旧问题。
- 正文内容或启停状态引起 revision 改变时，清除旧的问题完成标记。这样旧版本结果不会被误当成当前版本已完成；未发生变化的更新不清除标记。
- 完整解析重跑仍采用文档级 ES 替换和同事务 chunks 替换，成功恢复后不累积活动正文或摘要副本。执行日志、失败记录和编辑历史按其业务意义继续新增，不属于重复的知识产物。

生产修改限于 `postprocessing_service.py`、`management/repository.py`、`tasks/document_queue_repository.py`、`documents/chunks/chunk_repository.py`；复用现有表、metadata、ES 覆盖写入和索引查询，无新增迁移或恢复框架。

## 验证

先分别在旧代码复现三个问题：摘要恢复改写已保存内容并增加 revision；正文已入库后收尾错误使 parse_status 降为 failed；启停增加 revision 却保留旧问题完成标记。

| 验证范围 | 结果 | 证明范围 |
| --- | --- | --- |
| `tests/integration/knowledge/tasks/test_document_queue_postgres.py` | 24 passed，40.10 秒 | PostgreSQL/Redis 下失败、取消、领取归属及消费者恢复；正文完成边界、已完成摘要、Wiki phase 保留 |
| `test_knowledge_vector_disabled_live.py` 的三个摘要恢复参数、空问题列表、既有 keyword-only 完整流程 | 5 passed，154.42 秒 | 真实数据库、ES 和模型；missing/matching/stale 索引，原摘要唯一且不改写，匹配 ES 版本不变，过时 ES 版本仅加一，重复完成处理不新增摘要阶段或重写问题索引 |
| `test_knowledge_search_api_postgres.py::test_generated_question_match_returns_current_source_chunk` | 2 passed，115.60 秒 | 正文编辑及启停时 revision 改变，问题完成标记失效，旧问题不再召回 |

上述是 31 项业务专项，未运行全仓回归。摘要专项耗时主要包含 PostgreSQL 准备约27秒、ES准备约74秒，真实业务调用每项约4–21秒。统一 `quality_gate.py commit --staged` 已通过，unit/contract 输出 892 passed、3 skipped、6 deselected，126.34 秒。两路独立代码审阅未发现阻断问题；代码最终提交为 `f86294d`。

工作树证据：`.test-impact/summary-recovery-red.log`、`.test-impact/summary-recovery-green.log`、`.test-impact/resume-commit-gate.log`。测试使用隔离 PostgreSQL/Redis/ES，摘要协议测试调用已配置模型，不写正式材料。

## 已知边界

解析资源正常替换后只保留当前活动绑定，但上传后尚未登记即中断、以及旧资源物理删除中断，都可能留下未引用文件。它发生于解析资源上传/清理，未在本轮实现持久化恢复；不能把业务结果不重复外推为文件存储完全无残留。核查证据及后续最小修法见[写入覆盖核查](/episodic/2026/10/13/investigations/darpa/2026-10-13-retry-write-audit.md)。

内容审核配置、Office 转换资源限制与供应商错误详情不属于本轮改动，仍以[此前诊断](/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md)为准。

## 暂停领取、自然收尾与部署

用户授权在有必要时暂停任务并重启，要求不影响正在执行的任务。以下时间为北京时间。

- 11:12:35 将目标知识库 `document_queue.paused` 设为 true，仅阻止预留和领取；heartbeat 不受影响。当时 completed 7,362、running 4、queued 6,541、failed 15。
- 11:13:44，暂停时四份文档全部自然完成，completed 增至 7,366；其 retry_count 均为 0。
- 为收尾 worker 上已有的画像及调度任务，使用 Celery `cancel_consumer` 暂停现有九条队列的消费。Redis 消息和数据库待办保留，没有 revoke、清空队列或重新导入整包。11:17:25 实读 active、reserved、scheduled 全为空。
- 在独立整合工作树 `.test-impact/worktrees/deploy-recovery-20261013` 合并 `d23d46d` 与 `f86294d`，无冲突；合并后知识库生产代码与已完成31项专项的修复分支完全一致。额外运行合并提交门禁：governance 17 passed；unit/contract 910 passed、3 skipped、6 deselected，194.39秒。没有运行全仓回归。
- 正式分支 fast-forward 到 `3d41d89`。原主提示词和 TODOS 内容与部署前副本逐字节一致，原暂存区 diff 一致，保持 `M`／`AM` 状态。
- 当前 `python -m celery` 启动方式不适合通过 SIGHUP 重启：Celery 将自身 `__main__.py` 作为脚本 exec，触发相对导入错误。执行中的任务全部结束后才发送该信号，因此没有中断执行任务。随后使用项目既有 `service/backend-start.sh` 重启 API、worker、beat，明确端口7006；旧服务自然退出，`forced_processes=0`。
- 11:20:08 服务组就绪：supervisor 3326788、API 3326823、Celery 3326825、beat 3326827。一个 prefork worker、五个子进程；Redis broker/result/cache 继续75／76／77；前端7000继续运行，未启动Taskiq或额外通用worker。
- 11:20:57 恢复原队列配置。暂停前7,362份已完成文档的 parse_status、原件路径、document_task metadata 全部保持一致，暂停前四份运行文档已完成。
- 11:21:12 API 回读 completed 7,366、running 5、queued 6,536、failed 15、retrying 0，队列未暂停，总数13,922。此前已重提的五份等待超时文档仍在原队列中；本次没有再次重提任何失败文档。
- 11:22:32 再次回读 completed 7,378、running 4、queued 6,525、failed 15，恢复后新增12份完成。暂停前7,362份完成文档的状态、任务metadata及原件路径仍全部一致，确认原队列持续推进。

开发机证据保存在后端 `.test-impact/`：`graceful-deploy-20261013-snapshot.json`、`recovery-deploy-compatibility.log`、`recovery-deploy-idle.json`、`recovery-deploy-before-restart.json`、`recovery-deploy-after-restart.json`、`recovery-deploy-restart.log`、`recovery-deploy-resumed.json`、`recovery-deploy-followup.json`。快照只在开发机保存，不进入 Git。
