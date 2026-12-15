---
type: Research Record
title: DARPA 文档队列验证与导入
description: DARPA 正式接收 13,922 份文档后，模型超时引发整库暂停，另有 ES 写入超限。修复后采用独立 Celery 文档任务，实测一份结束约 0.15～0.5 秒就能补下一份。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-queue-release-validation.md
  title: DARPA 文档队列验证与导入（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-queue-release-validation.md"
  title: "DARPA 文档队列验证与导入 · original-research-record"
---

# DARPA 文档队列验证与导入

## 首次导入与暂停

少坤批准测试、构建和正式导入后，开发机完成迁移 `20261012_0049`。为避免其他机器的 Celery 误领，云 Redis 的 broker、结果和缓存分别改用逻辑库 75、76、77，原库 70 保留。前端生成 56 页，后端提交检查 838 项通过，真实 Wiki 模型配置缺失的用例跳过。

批次 `darpa-20261011-flat` 预演有 4,164 条警告、0 错误。517 份 ZIP 只归档，13,922 份文档全部接收并入队，并发上限 5。少坤发现页面暂停时，已完成 151 份、失败 3 份、等待 13,768 份。

两份 PPT 的图片识别耗尽 120 秒总预算，等待模型名额、HTTP 和重试共用这段时间，无法分清哪一步最慢。整库暂停由超时策略触发。另有一份 Excel 的 ES bulk 约 24.45 MiB，超过 15 MiB 上限，1,099 条写入失败。

## 怎样恢复原队列

公共处理链路把等待、请求和退避分开计时，逻辑请求最多尝试 4 次，默认总上限 720 秒。普通超时、临时网络故障和限流只影响当前文档，索引禁写、鉴权或配置错误、明确额度耗尽仍暂停整库。ES 按实际 NDJSON 字节每批最多 5 MiB，临时错误最多请求 3 次，固定 `source_key` 防止重放产生重复记录。

少坤决定停止全量回归，按已通过的专项和提交检查部署。21:17 三份失败文档从原件重新排到队尾，原有 151 份完成结果保留。一分钟后完成数增至 159，三份重排材料尚待执行。

## 一份结束就补一份

原先 `wake` 内部成组执行，慢文档拖住整组。改造后 `wake` 只预留名额并投递，`execute` 每次领取一份。数据库控制预留和执行总数，校验 token、暂停和取消状态，过期可恢复。

等在途文档自然完成后，服务改用一个五进程 prefork worker，兼顾短任务。22:07 已完成 320、执行 5、等待 13,597，失败和重试均为 0。日志显示约 0.15～0.5 秒补位。恢复初期 CPU 空闲 71.5%，可用内存约 16.4 GiB，尚缺大文档峰值和全量完成结果。

[《DARPA 文档队列验证与导入》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/12/investigations/darpa/2026-10-12-queue-release-validation.md)
