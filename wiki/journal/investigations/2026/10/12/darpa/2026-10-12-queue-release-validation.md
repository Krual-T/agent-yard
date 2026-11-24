---
type: Research Record
title: "DARPA 文档队列验证与导入"
description: "研究记录：DARPA 文档队列验证与导入；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-queue-release-validation.md"
    author: project:lifekernel
---

# DARPA 文档队列验证与导入

## 验证结果

2026-10-12，用户授权运行测试、构建前端、启动前后端并开始整包导入。

- 完整后端回归执行 1,170 项，首次结果为 1,152 passed、4 failed、13 skipped、1 error，耗时 1,928 秒。
- 4 项失败来自测试仍按同步处理或未区分待办任务类型：配置重处理、文档删除、Wiki ingest 待办和 Wiki 失败转移。修正后文档消费者 2 passed，Wiki 文件 4 passed、9 skipped；未修改生产逻辑。
- 1 项 error 为隔离 PostgreSQL 建连超时；文件复验环境正常，该例按缺少真实 Wiki 模型配置跳过。不能声称真实 Wiki 模型链路全部验收。
- 最终提交门禁 838 passed、2 skipped、6 deselected；governance 通过。
- 专项包括真实 PostgreSQL/Redis 队列 8 项、真实 Celery worker 2 项、类型与目录边界 20 项、导入/恢复/检索 58 项、真实 embedding/CLI 2 项、图片失败与取消 2 项。旧 DOC 转 DOCX、无正文转 PDF、解析与启动相关测试通过。
- 前端 TypeScript 通过；正式构建退出码 0，56/56 页面生成。

远端证据目录：`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/queue-release-20261012/`。主要日志为 `full-tests.log`、`queue-consumers-final.log`、`wiki-pending-consumers-final.log`、`consumer-commit-gate.log`、`frontend-build.log`。

## 运行与隔离

开发机 `fayu-dev-tsk`，后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`。迁移已应用至 `20261012_0049`；根据已有交付接收历史，正式库与测试库均转换为 `darpa`。

用户指定保留云 Redis，将 broker、结果、缓存分别切到 DB 75、76、77。切换前这三个库均无数据和 Celery worker 注册，DB 75 存在其他机器的读取连接；启动后 DB 75 仅发现本开发机 worker 注册和领取连接。原 DB 70 存在另一台机器的 worker，未清理或修改其数据。逻辑数据库隔离不代表独占 Redis 实例或网络权限隔离。

使用 `service/run.sh` 启动 API 7006、Celery worker、受管 beat、前端 7000。认证后的健康接口返回数据库 connected，任务列表接口成功，前端 `/login` 返回 HTTP 200。

私网访问：`http://100.92.227.64:15016/knowledge-bases`。选择“DARPA 项目与公告知识库”后进入“后台任务”，可按状态、批次和名称筛选，查看阶段、耗时及错误，失败可重新入队，暂停可恢复。

## 正式导入

- 知识库：`3b310c70-d348-4d11-ad19-830b988f7004`。
- 批次：`darpa-20261011-flat`；actor ID 1；并发上限 5。
- 包目录：后端 `data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011`。
- 预演：13,922 new、0 reused、0 errors；沿用交付校验的 4,164 warnings。517 份来源 ZIP 仅作归档，不进入解析任务。
- 正式 `import --yes --concurrency 5` 已完成接收与登记：accepted 13,922、queued 13,922。导入日志 `import.log`，退出码文件 `import.exit`。
- 2026-10-12 17:36（北京时间）首批运行快照：completed 3、running 4、queued 13,915，failed/retrying/cancelled/unprocessed 均为 0；队列未暂停，数据库有效领取数 4、并发上限 5。任务仍持续执行，此快照不代表整包处理完成。证据为 `live-import-started.json`。

## 提交

后端：`21fc2f8` 材料目录分页、`4f2d3a7` DARPA 类型与持久文档队列、`f8870be` 队列消费者测试；前端 `7998fa2`。均未推送。其他 Agent 的 `app/modules/knowledge/TODOS.md` 保留原工作区状态。

## 导入暂停诊断

2026-10-12，用户反馈页面显示队列暂停及通用模型错误。只读实查为完成 151、失败 3、等待 13,768、执行中 0，任务均保留。

- `DInGO Proposers Day.ppt` 和 `20030523121140(zip)_Enclosure2IMMSTBAABriefing.ppt` 在 `image_processing` 阶段报 `model.request_timeout`，预算为 120 秒，视觉模型为 `dashscope/qwen3.7-flash-2026-07-15`。预算覆盖等待共享模型并发名额、HTTP 调用及重试，现有持久记录不能区分具体耗时原因；502 为本地错误映射，不能据此认定模型供应商返回 502。
- 当前 `_pauses_queue` 将 `model.request_timeout` 列为整库暂停条件，最后暂停时间北京时间 18:02:53。单份文档超时会停止后续领取，已经领取的任务继续收尾；超时本身不足以证明共享模型服务整体不可用。
- `DARPA_Cost_Proposal_Template_Modified.xlsx` 在 indexing 失败：ES 单次写入约 24.45 MiB，超过服务 15 MiB 限制，1,099 条写入失败；错误为 `index.write_failed`，该错误本身不触发整库暂停。

本次只读排查，未恢复队列或修改生产代码。证据：`live-paused.json`、`failure-diagnosis.json`。

## 超时恢复与 ES 分批写入修复

用户授权修复后继续解析。本轮修改公共处理链路，覆盖普通知识库与 DARPA 知识库。

- 模型 HTTP 每次独立计算超时，等待模型并发名额不消耗当次 HTTP 预算。一次逻辑请求最多尝试 4 次；排队、请求和退避各有预算，默认 120 秒配置对应总上限 720 秒。超时保留原始异常、阶段、次数和耗时；取消继续传播并释放名额、清除重试进度。
- 文档分段、单段更新、FAQ、生成问题共用 ES bulk 入口，按包含操作行和换行的实际 UTF-8 NDJSON 字节分批，每批最多 5 MiB。单条记录超限明确失败、不截断；每批逐项检查，全部批次成功后才返回。
- ES 连接错误、HTTP 408／429／5xx 最多请求 3 次；认证、配置和永久记录错误不重试。固定 `source_key` 作为记录 ID，响应丢失后重放不会新增重复记录。混合错误优先报告共享写入阻断。
- 超时、临时网络错误、普通限流及单份材料错误不暂停整库。索引禁止写入、鉴权失败、配置错误和明确额度耗尽仍暂停。
- 恢复保留已完成文档、原件与待办。失败文档从自身原件重新处理，OCR、图片处理及 embedding 可能再次调用，模型输出可能有差异；没有逐图片或逐 ES 批次的精确续接。失败尝试产生的派生资源可能被替换，不应把恢复称为保留所有中间结果的“无损续跑”。

专项验证：队列策略及真实 PostgreSQL 恢复 32 passed，真实 HTTP／SSE／Redis 模型请求 38 passed，ES 协议及真实 ES／恢复 30 passed。提交门禁 888 passed、2 skipped、6 deselected，最后的测试中文说明修改后 governance 通过。

完整回归原按 `app/AGENTS.md` 要求启动。用户认为本次改动没有必要继续全量，并明确选择停止全量、依据已通过专项和门禁部署恢复；SIGINT 后正常退出，已执行部分为 415 passed、3 skipped、耗时 1,515.68 秒，无失败。未执行部分不视为验收通过。

后端提交 `7182f81`，包含本轮 13 份文件，未推送；其他 Agent 的 `TODOS.md` 暂存及未暂存修改保持原样。

本轮远端证据目录：`.test-impact/queue-recovery-20261012/`。

2026-10-12 21:17（北京时间），后端 API／Celery／beat 重启就绪，认证健康接口为 healthy／database connected。Redis 继续 broker 75、result 76、cache 77，DB 75 仅发现开发机 worker 注册。前端没有本轮代码修改，继续使用上一轮通过构建的版本。

通过正式 API 将上述 3 份失败材料分别重新入队，再恢复原队列。恢复脚本确认原 151 份已完成文档的状态和原件路径保持不变。首轮快照：completed 151、running 5、queued 13,766、failed 0，总计 13,922；有效领取 5、并发上限 5、paused false。重新提交的 3 份材料排在原待办后面，尚未重新解析成功；失败数清零代表已重新入队。没有重新接收整包。

21:18 再次回读：completed 159、running 5、queued 13,758、failed 0、paused false，有效领取仍为 5。完成数增加 8，确认 Celery 持续处理原队列。证据：`progress-status.json`。

证据：`resume-result.jsonl`、`resumed-status.json`、`broker-restarted.json`、`backend-restart.log`；验证日志 `queue-policy.log`、`model-timeout-tests.log`、`model-lease-test.log`、`bulk-boundary-tests.log`、`bulk-contract-final.log`、`commit-gate.log`、`final-governance.log`、`full-tests.log`。

## 独立文档 Celery 任务

2026-10-12，用户授权将每份文档作为独立 Celery 任务，并要求评估负载；随后明确不额外启动通用 worker。

- 服务启动单个 Celery worker，prefork concurrency 为 5，同时消费 `knowledge_documents` 与已有短任务队列，prefetch multiplier 为 1。
- `knowledge.document.wake` 只预留数据库名额并投递；`knowledge.document.execute` 领取并执行一份文档。某份结束后即可唤醒调度，不必等待同批其他文档结束。
- 数据库继续保存全部待办。投递预留仍显示等待，执行进程实际领取后才显示执行中；有效预留与执行共同受全局 5 和单库并发限制。任务只携带待办 ID、投递 token，执行时读取已登记的文档与 metadata，普通知识库和 DARPA 共用执行入口。
- 投递失败释放未投递预留，过期预留可重新投递；领取时检查暂停、取消和 token，旧消息或重复消息不能重复领取。沿用执行心跳与过期恢复，没有新增表或迁移。
- `MAIN`、`KNOWLEDGE`、`KNOWLEDGE_HEAVY` 启动入口均订阅文档执行队列；标准服务仅启动 `MAIN`。

开发机有 8 核、约 30.1 GiB 内存。切换前采样可用内存约 14.3–16.3 GiB，旧 worker 两个子进程 RSS 约 535／615 MiB；增加到 5 个进程预计增加约 1.5–2 GiB，RSS 包含共享内存，不能当作峰值保证。短样本 CPU 执行约 14%、空闲约 62%、I/O 等待约 24%，磁盘繁忙度约 80–96%，磁盘剩余约 47 GiB。因此采用 5 个执行进程，不增加文档并发上限。模型请求已有 Redis 全局并发限制 4；parser 限制当前仅在进程内，不能视为跨进程的全局限制。

21:44 暂停领取，等待运行文档正常完成；排空时 completed 309、queued 13,613、running／retrying／failed 均为 0。21:49 停止后端，保留待办、原件及已完成结果。

本轮证据目录：后端 `.test-impact/document-execution-20261012/`。提交门禁 891 passed、2 skipped、6 deselected，耗时 210.69 秒；治理检查通过。未运行全仓库回归，遵循本人的专项验证及部署授权。

定向集成最终 27 passed，覆盖队列状态、预留、重复投递、过期恢复、暂停、真实 PostgreSQL 锁交错、真实 Celery worker、配置重处理与导入恢复。首轮 14 项通过后，锁测试因测试连接池容量不足停止；仅调整该用例的竞争事务及观察连接，失败项与剩余 12 项复验均通过，耗时 215.96 秒。真实 Celery 测试使用一个双进程混合 worker，第一份长文档仍在执行时，后六份已全部完成；重复消息只调用一次模型 HTTP。测试通过不代表真实供应商模型效果验收。

后端提交 `49b6f27`，仅包含本轮 16 份文件，未推送；其他 Agent 的 `TODOS.md` 暂存及工作区内容保留。暂停时快照内 306 份已完成文档的状态与原件路径回读均保持不变，证据为 `preserved-completed.json`。

22:04 后端启动就绪，认证健康检查 healthy／database connected。正式进程为一个 Celery worker 主进程、五个执行子进程和一个 beat；broker DB 75 仅发现开发机 worker 注册，结果／缓存仍为 76／77。前端继续使用既有构建，本轮没有前端源码改动。

22:06:23 通过正式 API 恢复原队列，没有重新接收整包或重复重提失败材料。22:07 回读 completed 320、running 5、queued 13,597、failed／retrying 0、paused false，总计仍为 13,922。正式日志显示独立 `knowledge.document.execute` 完成后约 0.15–0.5 秒收到下一份任务，同一时间其他文档继续执行。

22:06:55 的十秒负载采样：CPU 空闲 71.5%、执行约 17.8%、I/O 等待 10.7%；可用内存约 16.4 GiB，五个 worker 子进程 RSS 合计约 1.23 GiB，磁盘繁忙度约 56.3%。该样本证明恢复初期没有 CPU／内存饱和，不能代表大文档峰值或严格吞吐对比；保留并发 5 的判断。

本轮运行证据：`backend-start.log`、`started-status.json`、`broker-started.json`、`resumed.json`、`resumed-status.json`、`progress-status.json`、`capacity-after.jsonl`；测试证据：`commit-gate.log`、`queue-targeted.log`、`queue-targeted-remaining.log`。
