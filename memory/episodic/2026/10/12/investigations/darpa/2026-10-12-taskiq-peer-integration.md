---
type: Research Record
title: DARPA Taskiq 并行接入实验
description: Taskiq 从隔离实验发展到全面接管实现，10 月 15 日合入开发机 `develop`。十并发试验暴露的取消和超时缺陷已修复，正式服务仍运行 Celery，实际切换另待少坤确认。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md
  title: DARPA Taskiq 并行接入实验（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-taskiq-peer-integration.md"
  title: "DARPA Taskiq 并行接入实验 · original-research-record"
---

# DARPA Taskiq 并行接入实验

## 先让两套执行器并存

12 日晚，少坤要求从现代 Python 和 FastAPI 项目的需要重新选型，允许复制任务逻辑，保持 Celery 正常运行。实验分支从 `49b6f27` 建起，用 Taskiq 0.12.1、taskiq-redis 1.1.2 和 Redis 客户端 6.4.0 接入 12 类知识库任务。Celery 恢复时会扫描全部文档待办，因此实验另用数据库和原件目录，单独加 Redis 前缀隔不开任务。

## 14 日的真实验证

实验实现合入 `c74a9f1` 后，临时知识库用真实远端模型处理 TXT、Markdown、PDF、DOCX 各一份，得到 41 个数据库分块、36 条 1,024 维 ES 记录。关键词、向量和混合检索均命中 RE2，重复提交保留原分块和摘要。

十并发试验临时把数据库上限从 5 调到 10，单进程留 12 个协程槽位。15 份任务中一份排队时取消，实际领取峰值 10，其余 14 份约 54.93 秒完成。强杀 worker 后，两份文档约 170.86 秒由租约恢复。ES 禁写也能触发暂停，解除后需恢复领取并重试失败项。

两处故障决定了当时还不宜切换。运行中的 PDF 被取消后，迟到的正文提交仍写成完成。索引连续超时四次，Redis 报错，分块却留在处理中。`d584d30` 在行锁内检查取消、清理本次 ES 写入，并让错误中间件接住框架超时。真实复测中 PDF 保持取消且零分块，索引转为失败并留下唯一失败记录。

## 从知识库扩展到正式服务

接管版本补齐 API、导入 CLI、附件、Skills 与 Sandbox 清理和进程管理，增加 Stream 续租、接管、确认删除及停机恢复。五槽满载停机后，五条未完成消息均可重新领取。完整门禁 1,468 项通过，32 项 external 排除。

15 日合并提交 `6192e5b`，状态说明 `0f0ae10`，增量验证 398 项通过。代码未推送或部署，业务和维护 worker 默认并发分别为 5 和 2。少坤要求实际切换前再确认，届时须暂停生产者和 beat、检查并排空 Celery、停止旧消费者，再启动 Taskiq 并核对知识库和附件。旧消息未排空时保留队列。

[《DARPA Taskiq 并行接入实验》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md)
