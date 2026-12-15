---
type: Research Record
title: "Office 转换超时与收尾修复方案"
description: "研究记录：Office 转换超时与收尾修复方案；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-conversion-cleanup-design.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# Office 转换超时与收尾修复方案

状态：后端 `21c55ab` 已完成验证，合并为 `d61836e` 并于 2026-10-14 01:06 重启部署，01:09:40 恢复队列。六份文档已于 2026-10-13 22:43:05–06 通过正式 retry 接口重新入队；用新版对原件进行的转换复验全部通过，正式任务仍按队列执行。诊断见[六份失败核查](/archive/records/semantic/entities/projects/darpa/2026-10-13-import-progress-errors.md#2230-六份转换失败核查)。

目标仓库为开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，设计初次读取基线 `10f1f0c`，实施基线 `3f5df9f`。实现、验证和部署状态见下方记录。

## 判断与范围

六份原件串行复测都通过，近期采样显示严重 I/O 等待，支持资源争用导致转换超时。源码确认超时只终止直接子进程，LibreOffice 实际有 oosplash → soffice.bin 后代；遗留进程继续写 profile 可以解释 Directory not empty，但尚未故障注入证明历史因果。

本次优先修正 AnyDoc 隔离进程的生命周期和错误保存，维持五文档并发、90 秒单次 LibreOffice 上限、125 秒单次隔离转换上限、4 GiB 地址空间和 100 MiB 输出文件上限。耗时按单调时钟计算，收尾额外最多等待 5 秒 TERM 加 5 秒 KILL。现阶段不自动重试；先验证收尾可靠，再将确认为转换超时的错误接入有限退避重试，避免 I/O 拥堵期间立刻重复启动转换。

## 执行与错误语义

1. `AnyDocParser.parse` 用 Popen 启动现有 anydoc_process，并建立此文档独占的进程组。所有内部 Office 和矢量图转换继承该组，不另起脱离父级控制的新会话。输入、profile、输出仍每次独立。
2. 外层轮询隔离进程，检查 125 秒截止时间及取消信号。任何失败、超时、取消以及成功退出后，都先确认并收尾本组残存进程，再删除临时目录。向本组发 TERM，等待，必要时 KILL；回收直接子进程，确认本组没有仍会写入的进程。不能拿服务 supervisor 的全部后代清理函数终止整台 worker 的子进程。
3. 内部 90 秒超时保留原失败原因，由父层统一回收整组。捕获主错误后，清理失败只作为附属诊断，不得覆盖它。诊断保留转换步骤、经过时间、退出码、有限长度 stdout/stderr、清理结果和临时目录位置；不记录文档正文或凭据。解析成功但清理失败仍报收尾失败，不将资源泄漏当作成功。
4. 临时目录使用显式生命周期控制，避免 TemporaryDirectory 析构时再次清理。只有停止写入后才删除；无法确认退出则保留原目录并报未完成清理，禁止在该调用内再试。内核不可中断 I/O 可能使 KILL 无法立即生效，不能承诺十秒内一定消灭进程。此时此次执行报失败并保留诊断，不继续产出业务结果；后续人工重提必须先核对遗留进程，当前不增加自动恢复任务或数据库状态。

## 取消跨线程传递

`processing_service` 当前使用 `asyncio.to_thread(parse_source, ...)`。取消等待不等于取消线程，必须在释放执行任务前等待解析线程完成收尾。

在当前调用链增加一个可选的线程安全取消信号，经 `parse_source` 和 `ParseRequest` 传给解析器。保留并 shield 线程对应的 Task；收到取消后设置信号，等待该 Task 实际结束。清理确认完成后向队列传播原取消；收尾期间重复取消不能使等待提前退出。注册表在候选选择、获取并发门及返回结果前检查取消。`parse` 和 `parse_candidate` 获取 semaphore 时均用短间隔等待并检查取消，单调截止时间维持原总等待预算，避免默认可达 102600 秒的门等待阻塞收尾。其他同步解析器内部不在本次承诺即时中止。

`ParserRegistry` 对取消和未完成清理必须立即穿透，不能包装为普通格式错误后继续 fallback。清理失败用明确类型或标识传递，不匹配错误字符串。AnyDoc 监测到取消即按上节回收进程组；取消后的结果不得落库。所有进程等待都受收尾截止时间约束，不能在末尾无限 wait。

队列当前对取消调用 `finish(interrupted=True)`，会自动恢复 queued。因此 `document_queue_service` 的取消分支必须检查执行 Task 的最终结果，不能忽略 gather 返回的清理失败：清理完成按原逻辑恢复；清理未完成则连同原取消原因、清理诊断使用现有 `finish(interrupted=False)` 结束为 failed，阻止自动重新领取，不新增数据库状态。这一保证限于仍持有领取权的协作取消；强制杀死 worker、领取权已失效后的恢复不在本次覆盖范围。

正常队列暂停仅停止新领取，不触发该取消路径；继续保持在途任务自然完成的语义。新信号只存在进程内，不写数据库或 Celery 消息。

## 复用与改动位置

- 扩展现有 `documents/parsing/parsers.py` 的 AnyDocParser、ParseRequest 与 ParserRegistry；进程管理使用标准库，先留在当前模块，不新增通用框架。
- 扩展 `documents/processing_service.py` 的 parse_source 调用与异步取消收尾。
- 调整 `tasks/document_queue_service.py` 的取消分支，区分收尾完成与未完成，沿用现有 finish 的 failed/queued 语义。
- 调整 `documents/parsing/providers/anydoc_process.py` 的转换异常诊断，复用既有转换路径与资源限制。
- `core/process_manager.py` 的服务后代收尾按服务 cwd/uid 划界，不能复用到单份文档；`core/document/converters/libreoffice_pdf_converter.py` 同样只 kill 直接进程且仅支持 PDF，不具备本次所需完整契约。
- Redis 模型名额与云解析 admission 不直接套给本地 LibreOffice。磁盘压力另行定位，暂不增加跨进程转换限流，也不擅自终止编辑器扫描。

## 验证与部署

实现后用真实隔离子进程覆盖：父子孙持续写 profile 时内外层超时、取消及重复取消、直接子进程先退出而孙进程尚存、另一文档并发不受误伤、清理异常保留主错误。补充并发门等待期间取消，以及取消后收尾未完成时队列进入 failed、不会自动重新领取。验证 DOC→DOCX→PDF 和矢量图转换仍受同一组及总时限管理。六份原件再做转换专项，不调用模型或写业务结果；不通过主干全量回归代替这些场景。

只有上述结果成立才实施有限自动重试；该后续变更需单独明确错误分类、完整尝试预算与前端 retrying 进度，不用异常字符串猜测超时。当前人工重提沿用现有正式接口和原件，不改优先级。

本方案没有表结构迁移。实施后的 parsers 和 processing_service 由常驻 worker 加载，需要暂停新领取、等待在途完成后平滑重启并恢复原队列。

独立审阅：取消后的清理失败路由、并发门等待取消及注册表终止条件均已通过设计复审；实施验证另见下方结果。

## 实施与验证记录

开发机工作树 `.test-impact/worktrees/conversion-cleanup-validated`，基线 `3f5df9f`。AnyDoc 通过独占进程组管理转换；内部 LibreOffice stdout/stderr 改用有长度限制的诊断读取，输出写入每次隔离目录的日志文件，避免后代持有 PIPE 使超时收尾继续等待。解析取消使用线程 Event；注册表名额等待可以取消，清理失败作为明确的 `parser.cleanup_failed` 保存原始异常和附属诊断，队列使用既有 failed 状态阻止自动重提。进程等待和 TERM/KILL 收尾均有时间上限。

真实 PPTX/LibreOffice 故障注入先在旧实现复现：隔离父进程收到 SIGTERM 后，转换后代仍存活。初次修复后九项专项通过，覆盖真实子孙进程、另一进程组不受影响、文件系统清理权限失败、取消及队列状态；随后补充内部转换超时验证，交由提交选测执行。证据保存于初始工作树 `.test-impact/cleanup-red.log` 和 `cleanup-green.log`。

提交 Hook 的既有治理测试继承 Git 的仓库定位环境，导致初始隔离工作树的分支和 index 被测试提交改写，并改变共享 core.bare/Hooks 配置；正式分支 HEAD、index 和业务文件保持原状。共享配置已恢复，原隔离工作树保留现场，后续使用新的 validated 工作树。`quality_gate.run_steps` 仅在启动 pytest 时清除 `git rev-parse --local-env-vars` 列出的变量，暂存影响分析仍使用原 Hook 环境；真实嵌套仓库验证确认调用方 HEAD 和 index 不变，治理检查 29 项通过。

首次提交选测中的 EMF 测试在生成测试素材时触及 LibreOffice 60 秒超时，尚未执行本次解析逻辑；当时机器 I/O 等待约 74%–76%，两个 VSCode 文件扫描等进程产生持续读取。停止后续验证后重跑，原失败用例通过。计划短暂暂停的两个只读扫描在操作前已自行结束，实际未发送 STOP，暂停清单为空。

2026-10-13 23:59:00 暂停新领取，保存 13,392 份已完成文档快照；当时 running 4、queued 521、failed 5。2026-10-14 00:00:38 四份在途均自然完成，completed 13,396，既有完成记录未变化。随后停止 worker 消费并确认 active/reserved/scheduled 均为空，Redis 继续 75/76/77。部署恢复快照位于正式后端 `.test-impact/conversion-cleanup-deploy-snapshot.json`。

新增的内部超时用例已采用正式外层 125 秒预算，保证验证的是内部超时与进程组收尾；最终十项真实清理专项全部通过。第二次提交检查已完整通过的 31 个业务测试文件保持代码不变，后续检查复用其结果，重新执行修改过的清理专项和其他尚未完成的项目。

后续 178 项检查通过后，既有 Celery 独立文档用例在启动后等待首个摘要请求的 45 秒预算内超时；单项复验时 worker 输出为空，尚未出现 ready 或摘要请求。测试现将 worker 就绪等待单独限制为 120 秒，并保留就绪后的原 45 秒请求等待和 60 秒完成等待，启动失败附带 worker 日志。任务补位、重复投递与完成状态断言保持原样；该项最终通过，其前面 48 个完整通过的业务测试文件复用既有结果。

新版对六份原件的转换复验全部成功，耗时分别为 13.43、3.64、5.25、7.33、4.64、47.13 秒；覆盖 PPTX→PDF、DOCX→PDF 和 DOC→DOCX→PDF。最长的旧 DOC 得到 55 页、140,964 字符和 3 个图片资源。此验证不调用模型、不写业务数据库或 ES；正式队列中的这六份仍等待整份任务执行。证据为 validated 工作树 `.test-impact/six-originals.json`。

部署准备期间正式目录存在另一任务的 Prompt 修改；本人已确认修改完成、允许随本次重启一并生效。该任务内容保持原样，不纳入本次修复提交。

最终验证为分段去重 713 passed、4 skipped，29 项 external 排除；治理 29 passed，测试规则和差异检查通过。最后一段为 335 passed、1 skipped、410 deselected；其中 deselected 包含已通过文件和 external，不能单独视为全套覆盖。没有运行全仓库回归。修复提交 `21c55ab`，与另一任务 Prompt 提交 `6c6d715` 合并为 `d61836e`，修改文件互不重叠。

等待期间采样 I/O wait 约 84%、磁盘利用率约 96%；9 个 VS Code Python 文件扫描同时运行。准确核对 PID、启动时间、命令和工作目录后，仅对这 9 个只读扫描暂停 180 秒，I/O wait 一次采样降至约 52%，随后全部自动恢复；未暂停编辑器主进程。其他磁盘压力仍在，不能保证今后没有转换超时。记录为正式后端 `.test-impact/conversion-scan-window.log`。

2026-10-14 01:06:40 使用既有 `service/backend-start.sh` 停止空闲旧服务并重启，保留 Docker；新 API 和 Celery 约 31 秒就绪。API 7006 的 liveness/readiness 均成功，database、Redis、broker、storage、dispatcher 均 ready。一个 worker PID 854969，五个 prefork 子进程，Redis 75/76/77；没有启动 Taskiq 或额外通用 worker。前端未修改、未重新构建。

01:08:23–24，经正式 retry 接口将旧版运行期间新增的四份同类转换失败重新入队，逐份回读 queued，原件路径不变：`f66ba3e6-f54a-4d5d-8e29-a502a34ae0de`、`f6b2af36-b591-4f6c-9bce-10a3399339eb`、`f614f88b-f2b3-440b-b15e-5ea54f987dab`、`f66acacf-cb4d-41ba-a21f-86e5149b7758`。操作前未发现残留 soffice/oosplash。原六份没有再次重提。

01:09:40 恢复原队列，concurrency 5、paused false，completed 13,396／queued 525／failed 1。暂停快照中原 13,392 份已完成文档的 parse_status、file_path、document_task 均保持一致；四份在途任务均自然完成。剩余失败 `efc6ba5d-aeae-4303-bcd1-d3d828406ec3` 为模型供应商 HTTP 400 `InternalError`，未归入转换修复或重提。部署、重提与恢复证据分别为 `.test-impact/conversion-cleanup-restart.log`、`conversion-cleanup-retried.json`、`conversion-cleanup-resume.json`。

01:10:35 回读 completed 13,400／running 5／queued 516／failed 1，paused false。恢复后新增完成 4 份，证实队列继续推进；原完成快照依旧无变化。证据为 `.test-impact/conversion-cleanup-after.json`。

01:12:31，本人要求一并重提剩余供应商 `InternalError`，已对 `efc6ba5d-aeae-4303-bcd1-d3d828406ec3` 调用正式 retry，01:12:32 回读 queued，原件路径保持一致，无需重启。证据为 `.test-impact/conversion-cleanup-provider-retried.json`；重新入队不代表任务已执行成功。

2026-10-14 09:24:29，因本人询问 IFM 失败而只读回查：总计 13,922 份，completed 13,921、failed 1，无 queued／running。此前重提的转换失败和供应商错误均已完成；原六份逐份回读 completed。唯一失败为 `f9cdfc30-b7b5-4e71-ac97-a56534e38655`，文件 `ae5b791e80e467eb8a48f360ca0a15e1_official_attachments(zip)_DARPAForm601.ifm`，01:28:16 失败，错误 `no parser supports this document type`，属于已有 IFM 格式未支持范围。本次没有重提或修改状态。快照保存于正式后端 `.test-impact/ifm-status-20261014.json`；格式与原件调查见[交付包检查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md#文件可读性)。
