---
type: Research Record
title: DARPA 入库后失败恢复与重复写入
description: 少坤要求 DARPA 重试时跳过已完成步骤，必要重放覆盖同一份业务结果。摘要、正文收尾及问题生成的恢复修复随 `3d41d89` 部署，原队列在四份运行任务自然完成后重启恢复。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-resume-idempotency-fix.md
  title: DARPA 入库后失败恢复与重复写入（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-resume-idempotency-fix.md"
  title: "DARPA 入库后失败恢复与重复写入 · original-research-record"
---

# DARPA 入库后失败恢复与重复写入

少坤对重试的要求很具体。已经做完的步骤应当跳过，提交结果不确定时允许再执行一次，最终只保留同一份业务产物。旧代码能复现三个问题，分别是改写已保存的原文摘要、收尾失败把已入库正文降回失败状态，以及启停正文后继续沿用旧版本的问题生成标记。

### 恢复时怎样决定下一步

原文摘要已入库就复用内容、ID、hash 和 revision。若还没有中文处理状态，先用 ES `entry_fingerprints` 核对所属文档、内容版本、业务 metadata、启用状态和 embedding identity。匹配就跳过向量化与写入，缺失或过时才覆盖 `chunk:<summary_id>`。中文失败只补中文，结果保存在原摘要 metadata。

正文和 `parse_status=completed` 已经一起提交后，即使收尾异常，仍保留解析成果，任务另记失败原因。恢复时保留 Wiki 阶段、原 chunk ID 和解析次数。生成问题按 chunk 跳过已有结果，空列表也算完成。问题先替换 ES 集合，再保存 metadata。正文编辑或启停导致 revision 改变时，旧完成标记随之清除。

数据库与 ES 各自提交，恢复依靠持久化结果和相同 ID 的覆盖写入。资源上传后未登记或旧文件删除中断造成的存储残留仍未解决。

### 避开运行中的任务部署

修复 `f86294d` 接续并发等待补丁 `16f3296`，通过 31 项业务专项，与 `d23d46d` 合并为 `3d41d89`。合并后治理检查 17 项、单元及契约测试 910 项通过，未跑全仓回归。

少坤授权必要时暂停和重启。11:12 暂停领取，四份运行文档全部自然完成，再暂停九条 Celery 队列消费，等到 active、reserved、scheduled 均为空。`python -m celery` 经 SIGHUP 重启触发相对导入错误，随后用 `service/backend-start.sh` 在 7006 端口重启 API、worker 和 beat，没有强制终止进程。

11:20 恢复原队列，11:22 已完成 7,378、运行 4、等待 6,525、失败 15。暂停前已完成的 7,362 份文档状态、任务 metadata 和原件路径均未变化。未重复提交失败文档，代码未推送。

延伸阅读　[DARPA 文档失败重试的覆盖语义核查](/episodic/2026/10/13/investigations/darpa/2026-10-13-retry-write-audit.md) · [DARPA 并发等待重试与剩余失败诊断](/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md)

[《DARPA 入库后失败恢复与重复写入》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-resume-idempotency-fix.md)
