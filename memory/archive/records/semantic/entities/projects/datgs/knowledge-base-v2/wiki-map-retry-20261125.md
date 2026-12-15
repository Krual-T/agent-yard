---
type: Technical Note
title: AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复
description: 11月25日针对第3批Wiki抽取失败，采用严格Schema、补充字段反馈并增加三轮延迟续跑机制，真实原批回放和Langfuse回读通过；PR1127已合入develop，尚未部署
tags: [datgs, ai4ss, wiki, incident, retry]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
sources:
  - id: validation-runtime-log
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-incident-20261125/model-validation-errors.json
    author: agent:jarvis
    title: 从default.log提取同一原文版本第3批的三次校验失败，保留原始行号
  - id: runtime-event-timeline
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-incident-20261125/runtime-event-timeline.json
    author: agent:jarvis
    title: 两轮任务的启动、批次复用与发布日志
  - id: readonly-task-state
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-incident-20261125/current-task-state.json
    author: agent:jarvis
    title: 开发库只读查询确认原文版本、解析器、分块与最终构建状态
  - id: langfuse-events
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-incident-20261125/langfuse-events.json
    author: agent:jarvis
    title: 通过Langfuse observations API读取两轮任务的阶段事件，未保存原文及模型正文
  - id: runtime-source
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/6fb249d2a32c563d107199c645ab6926897e2115
    author: project:datgs-backend
    title: 开发机运行工作树固定版本；核查抽取校验、检查点与任务领取机制
  - id: model-studio-structured-output
    resource: https://www.alibabacloud.com/help/en/model-studio/qwen-structured-output
    title: 阿里云官方文档区分JSON Object与JSON Schema的结构约束及模型支持范围
  - id: rebased-source-review
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/cd140604a6be56d31416f50d01b75ecfcd79d711
    author: project:datgs-backend
    title: rebase后的PR1127来源版本，与运行版对比确认抽取、反馈和原文构建状态逻辑相同
  - id: structured-output-probe
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-incident-20261125/structured-output-probe.json
    author: agent:jarvis
    title: 通过现有模型封装向真实DashScope接口提交完整Wiki Schema与一条假证据，单次结构校验通过
  - id: wiki-output-fix-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127
    author: project:datgs-backend
    title: 严格结构输出、具体诊断反馈、有限续跑及最新develop兼容修复
  - id: original-batch-replay
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-output-fix-20261125/backend/original-batch-3-replay.json
    author: agent:jarvis
    title: 只读原故障版本，复用前两批缓存并隔离重放第3批，生成2个主题
  - id: validation-trace-proof
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-output-fix-20261125/backend/langfuse-probe-results.json
    author: agent:jarvis
    title: 公开服务链在隔离PG中触发校验失败，Langfuse回读3次字段诊断并与数据库逐项对齐
---

# AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复

11月25日，汤少坤反馈蓝藻分割资料曾停在Wiki，手动重试后恢复。日志、数据库与Langfuse阶段事件确认：Wiki第3批模型输出连续三次校验失败，故障版本保留已完成页面并进入`partial`，随后需手动重试。重试成功复用了已保存的批次。

当晚按本人指令采用严格JSON Schema、补充字段诊断反馈并增加有限自动续跑机制，并将前后端rebase到最新develop。原故障第3批隔离回放和Langfuse诊断回读均通过；随后按本人授权，后端PR1127与前端PR1463均已快进合入develop，平台门禁全部通过。合入提交与回执见[解析迁入交付状态](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#当前-pr-与-rebase2026-11-25)。修复尚未部署，开发机服务仍运行故障排查时的版本。

## 资料与时间线

空间为“蓝藻分割方向”，文件为“汤少坤 专业学位研究生论文计划及开题报告书.pdf”，当天14:49:25上传。原文ID为`13c9a08e-1e32-4bcf-995a-bf2f90569d95`，解析版本为`b097c64d-f6a2-470f-9c96-0c650c194f52`。以下均为北京时间。

| 时间 | 实际事件 |
| --- | --- |
| 14:49:27 | 首轮知识构建开始，输入49个片段，安排导读和Wiki两个分支。解析器为`paddleocr_vl:darpa-2dee7cfd`。 |
| 14:50:17 | 整篇导读完成；6批共享摘要均已成功。 |
| 14:50:35 | Wiki第3批第1次返回未通过`_WikiDraft`结构校验：`topics[3].claims[1].evidence_ids[0]`要求整数，实际类型不符合，错误为`int_type`。 |
| 14:50:44 | 第2次返回出现`ingest.unsupported_wiki_topic`，至少一个主题没有通过主张与证据的核验。 |
| 14:50:49 | 第3次返回的`topics[2].claims[0].evidence_ids`不符合列表类型，另有未允许的字段，分别为`list_type`和`extra_forbidden`。该批进入`wiki_map_partial`。 |
| 14:52:51 | 首轮发布结束，本轮写入6个页面，Wiki状态为`partial`，摘要为`ready`。 |
| 15:03:19 | 手动重试启动，`run_profile=false`、`run_wiki=true`，仍使用同一解析版本的49个片段。 |
| 15:03:34 | 第3批重新生成并通过；其余5批Wiki抽取及6批共享摘要全部`resumed=true`。后续主题归组和发布规划继续执行。 |
| 15:05:27 | 本轮写入5个页面，Wiki状态为`published`，摘要为`ready`。写入数量包含对已有页面的维护次数，不按新增页数理解。 |

16:25左右再次只读查询：解析`readable`、索引`indexed`、导读`ready`、Wiki`published`，原文`error_code`为空。此次故障与[11月24日检索投影缺失事件](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md)分别发生在不同原文ID和版本上。

## 故障版本的机制

`knowledge/ingest_agent.py:308`默认使用DashScope配置项`deepseek-v4.1-flash`，实际模型名为`deepseek-v4.1-flash-1017`，并绑定`response_format={"type":"json_object"}`。`originals_profile.py:179`将JSON Schema放入提示词，再由Pydantic严格校验返回值；`evidence_ids`必须为正整数列表，额外字段被拒绝。阿里云官方文档说明，JSON Object只约束JSON语法。11月25日复核时，该文档已把上述模型列为JSON Schema支持模型。

同日以`cd140604`的现有`get_llm(...).bind(...).ainvoke(...)`链路做单次真实接口小试，传入`response_format.type=json_schema`、`json_schema.strict=true`和完整的`_WikiDraft.model_json_schema()`，输入仅为一条假证据。39.96秒后正常结束，返回1个主题，`evidence_ids=[1]`且元素为整数，通过现有严格Pydantic校验。该结果确认当前封装和接口接受这份Schema；真实资料的证据支持校验、连续多轮与任务恢复仍需在实施时回归。本次小试未修改应用代码或共享模型配置。

`IngestAgent._validated_output`每批最多尝试3次。遇到`ProfileValidationError`时，程序把字段位置和错误类型保存为`diagnostics`，但反馈给下一次模型调用的内容只合入`exc.details`。该异常没有`details`属性，所以结构错误重试只收到`profile.invalid_model_output`通用错误码，缺少具体字段诊断。这是已确认的反馈遗漏；现有证据不用于预测补齐反馈后每次都能成功。

第2次的`ingest.unsupported_wiki_topic`属于另一层检查：代码另调模型判断主张是否被引文完整支持，并检查证据ID归属；主题没有留下合格主张时被拒绝。该`KnowledgeError`携带的主题标识与标题会通过`details`传回重试。现场没有保存这次模型返回的主题与主张正文，因此具体被拒内容需在后续复现时取证。

`prepare_source_wiki`将耗尽尝试的批次记为不完整，保留可用主题，且不给失败批次写成功检查点。`originals_repository.finish_wiki_draft`在已有页面发布、仍需重试时保存`partial`。`claim_profile`自动领取`pending/running`及到期的`waiting_index`，不领取`partial`。前端对应显示“部分完成”、停止活动轮询，并提供“重试 Wiki”。

手动`retry-wiki`保留已有检查点，把Wiki改回`pending`并将任务尝试次数归零。批次摘要匹配后复用成功结果；本次仅第3批Wiki抽取重新调用模型并成功，随后重新执行后续归组、规划与发布。没有重新调用OCR或重建导读。

## 证据边界与处理建议

首轮Langfuse trace为`6e048eb891bb2d2ff9881cebb7e887c3`，重试为`a0f3119950c3ca9bbe1b72cdb69b74cf`。分别读取20和18个阶段observation，均未包含GENERATION记录；代码在`wiki_validation`分支也提前返回，细项未导出到Langfuse。因此字段类型错误以worker日志为据，不能据此补写模型原始字段值、额外字段名称或被拒主题正文。

建议先将结构校验的字段位置与类型要求反馈给模型，再为可恢复的失败批次增加有上限的延迟自动续跑，最终仍保留“部分完成”与明确错误原因。继续保留整数证据ID、证据归属和主张支持校验。服务端严格JSON Schema先验证当前应用Schema与调用链的兼容性，通过后接入；主题的证据支持程度继续独立检查。

11月25日16:56复核：开发机运行版`6fb249d2`与rebase后的PR1127来源`cd140604`中，`ingest_agent.py`、`originals_profile.py`、`originals_service.py`和`repositories/originals_repository.py`四个文件内容一致，本问题在最新PR中仍存在。`claim_profile`已有整轮Wiki最多3次的计数门槛，但`partial/failed`不会进入领取条件；自动恢复应复用现有计数与成功批次检查点，并给可恢复错误设置延迟和耗尽后的终态。

原因排查阶段未修改应用代码、业务数据或运行服务。随后按本人指令实施以下修复。

## 修复与验证

共用生成入口按每次调用的Pydantic模型发送`response_format.type=json_schema`、`json_schema.strict=true`，继续保留本地严格解析、重复JSON键、截断响应、证据ID归属和主张支持校验。字段路径、错误类型和原因通过安全`diagnostics`回传下一次请求；`wiki_validation`复用既有构建事件和Langfuse导出。

每批每轮最多纠错3次。整轮仍需恢复时，复用`wiki_attempts`和成功批次检查点，第1、2轮保存`pending`，分别设置最早30秒、120秒后领取；第3轮根据本原文当前版本的页面实际发布情况，将状态定为`partial`或`failed`。现有Beat每60秒补扫，实际开始时间还受扫描与worker空闲影响。手动重试清除延迟并重置轮次；已就绪导读、共享摘要和成功批次复用。模型失败优先消耗这三轮预算，单纯索引等待继续使用原600秒预算；旧版本、删除及失效租约的回写继续被拒绝。

旧`build_profile`恢复入口也调用共用生成函数。相同完整`_Draft` Schema与假证据下，旧Pro模型30.63秒返回供应商Schema编译错误；当前Flash模型14.30秒正常结束，整数证据ID均合法。因此仅将这个旧入口显式切到现有Flash模型，全局模型目录保持原配置。

确定性验证覆盖8个模型协议场景、55个现有消费者场景、28个数据库场景，以及rebase后的92个研究任务与默认联网场景。数据库使用真实迁移的可丢弃PostgreSQL，模型、解析和embedding依赖按协议固定响应。新增JSON时间筛选及当前版本页面查询已通过PG和达梦SQL编译；未配置达梦实库，本轮未做达梦运行验收。

真实回放在`599a5f33`上只读49个原片段及已有检查点，输入第3批的8行、3955字符和18条证据。第1、2批缓存命中；第3批经历一次`ingest.incomplete_review`纠错后生成2个主题，用时15.66秒。后续捕获的5次请求均为严格Schema并正常结束；首个请求的探针回调漏记，证据已标注`request_capture_complete=false`。回放只将新结果保存在内存，停止于第3批map，不写业务页面或重做OCR。

另用公开服务入口、隔离PG和固定模型错误触发完整失败链。新Langfuse trace为`1c2c36b1b0a01b7b0e5dcc96aa45f696`，回读13个阶段事件，3个`wiki_validation`均包含`stage=wiki_map`、批次1、尝试1/2/3、最多3次及具体字段诊断，与PG落盘逐字段一致。这次验证覆盖诊断导出，未扩展既有模型generation/token/cost仪表。
