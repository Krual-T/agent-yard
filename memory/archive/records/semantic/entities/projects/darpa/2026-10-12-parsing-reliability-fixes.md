---
type: Research Record
title: "DARPA 文档解析与批次故障恢复"
description: "研究记录：DARPA 文档解析与批次故障恢复；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-parsing-reliability-fixes.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:07:14+08:00"
---

# DARPA 文档解析与批次故障恢复

2026-10-12，按本人“按照这个链路来，把其他提到的一起修复了”的授权，在开发机原后端目录实施。范围依据[历史问题盘点](/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md)，本轮不重新导入正式交付包，不启动正式 API、Celery 或前端。

## 修复行为

| 问题 | 当前实现 |
| --- | --- |
| 旧 DOC 文本框读取为空 | 按本人本轮追加要求，旧 DOC 先由 LibreOffice 独立 profile 转为 DOCX，再交给 AnyDoc 提取文字及定位图片；仍无文字才从原 DOC 副本转 PDF 兜底。保存 `doc_to_docx` 或 `doc_to_docx_to_pdf` 转换路径，原件不变，PDF 仍无文字则失败。 |
| ES 全局故障后持续处理 | 遇到只读、认证拒绝、后端不可用或配置错误时，系统暂停领取新材料，已开始的任务继续收尾；CLI 返回 `paused=true` 及逐件错误。 |
| ES 失败详情丢失 | 保留 HTTP 状态、供应商类型和原因及最多十条底层原因；检查 delete-by-query 的部分失败；bulk 保存失败数及最多十条失败项。HTTP 200 内的 503 条目也归入后端不可用。 |
| 索引创建后立即写入 | 首次创建及并发已存在两条路径都等待主分片 yellow／green，再继续写入。 |
| 真实 ES 并发回归 503 | 复现并取得 `search_phase_execution_exception / no_shard_available_action_exception`，健康查询返回后仍可能短暂缺少可搜索分片。仅对全部底层原因均为该类型的 503 删除查询执行最多三次重试，间隔 0.25／0.5 秒；持续失败保留尝试次数并暂停批次。 |
| 模型错误原因不明 | 保存安全的状态、供应商错误码、请求 ID、等待时间和尝试次数；不保存模型原始错误正文或凭据。解析器失败保留具体原因。 |
| 模型限流及并发等待 | API、Celery、CLI 使用 Redis 共享请求并发名额和 429 冷却，默认每模型四个请求；embedding 每批也受控。临时错误最多四次尝试，排队、请求和退避共用模型请求总时限。 |
| Token 限流与额度错误混淆 | 阿里云返回 `insufficient_quota` 并带官方 `error-code#token-limit` 链接时认定为 Token 限流。尊重 Retry-After；明确 Token 限流但未返回等待时间时冷却六十秒，剩余预算不足则保留错误。额度耗尽、认证和参数错误不重试。 |
| 重复处理扩大模型请求 | 请求重试耗尽的领域错误及解析终态错误由 Celery 直接保存失败，不再重跑整份；批次遇模型服务持续异常、限流耗尽预算或认证／额度错误时暂停。 |
| 大文件预演遗漏 | CLI plan 在计算文件内容与上传之前检查存储单文件上限；默认上限统一为 100 MiB，API／worker／CLI 使用同一设置。 |
| 中断留下 processing／unlock 异常 | 使用事务级 advisory lock，SIGTERM 取消并等待运行任务收尾；失败详情及阶段终态保存后清理数据库连接，锁随事务释放。 |

## 验证与证据

后端目录：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`。本轮日志位于 `.test-impact/reliability-20261012/`，原始附件与运行产物不进入 LifeKernel Git。

- 真实历史原件 `20040604153523(zip)_HR0011-04-R-0001[CDRL-B001].doc`：122,880 字节，经正式解析入口提取 3,091 字符，转换路径 `doc_to_docx`，没有使用 PDF，字节与原件保持一致。证据 `original-docx.json`。字符数受提取和格式化方式影响，不作为完整性校验。
- 新 DOC 链路 3 passed：文本框经 DOCX 可读、普通正文与图片位置保留、仅页眉有文字且 DOCX 正文为空时继续 PDF 提取。证据 `docx-final-targeted.log`。
- 真实集成首组 31 passed：包括 PostgreSQL 状态、真实 ES 只读暂停、取消释放锁、跨进程 Redis 限并发与 Celery worker。
- DOC 与模型 HTTP 专项 8 passed：包括历史阿里云响应形状、总预算不足、永久错误不重试、503 尝试上限及安全字段。
- bulk 及恢复专项 5 passed：真实 ES 只读 bulk 错误项、HTTP 200 内 503 的协议分支、批次暂停与取消收尾。
- 最终提交门禁：治理自测 14 passed；unit／contract 共 818 passed、2 skipped、6 deselected，182.25 秒。日志 `followup-commit-gate.log`。
- 完整回归执行 `uv run python -m pytest -q tests`：首轮 1,114 passed、5 failed、13 skipped、1 error，1,704.93 秒。四个失败来自错误详情新增后的旧断言，已更新为验证持久化详情并单独复验；另一个是真实 ES 分片不可用，限定恢复后协议和真实并发专项 5 passed。一个 error 出现在 Wiki 用例的隔离 PostgreSQL 连接准备阶段，尚未进入业务步骤。完整日志 `full-tests.log`。
- 最终消费者回归 34 passed、1 skipped，185.87 秒，覆盖全部交付集成、全局故障恢复、取消收尾及四个已更新的错误详情断言；先前连接超时的 Wiki 用例成功完成数据库准备后，因实时 Wiki 模型配置不完整跳过，业务行为仍未验证。日志 `final-consumer-regression.log`。全套首轮五个失败均已修复并复验，没有将首次全套执行描述为一次通过。

阿里云错误码含义依据[官方错误码说明](https://help.aliyun.com/zh/model-studio/error-code#token-limit)，并与开发机 `inspection-20261010/failure-reproduction-embedding-1-75.json` 保存的真实响应交叉核对。通用 `insufficient_quota` 不直接等同于 Token 限流。

## 仍然存在的边界

- DOCX 无文字时才触发 PDF 兜底，不保证检测局部文字漏读；其余历史 AnyDoc 失败材料尚未全部逐项复现。
- IFM 引用的 `DARPA60.itp` 模板仍缺失，继续保留未支持状态。
- 供应商实际 TPM 配额未配置，没有主动预测每份材料的 Token 消耗；当前使用并发上限、真实 429 反馈和共享冷却。未配置 Redis 的独立调用只在当前进程协调请求并发。
- 单图处理失败仍使整份材料失败，不增加部分完成语义；此前小图补白修复保留。
- 本轮真实并发用例的 ES 503 已复现并取得分片暂不可用的底层原因；更早那次仅保存 HTTP 503，无法逐次追认相同根因。
- 本轮未证明 13,922 份整包材料全部可解析，也未取得正式 ES 应用总容量配额。

## 版本边界

后端主体提交 `4f4a224`，共 31 份文件；追加提交 `29e3aa2`，包括 DOCX 优先链路、ES 分片恢复及回归断言，共 11 份文件。原有七份分页暂存改动和其他会话新增的 `TODOS.md` 独立保留；逐份对比保留的 staged patch，只有共享文件的 Git blob 标识随主体提交改变，原有改动内容不变，追加提交后 patch 完全一致。未推送。最终检查 7000／7006 均无监听，未启动正式 API、Celery、前端或重新导入整包。
