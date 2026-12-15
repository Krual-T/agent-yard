---
type: Research Record
title: "DARPA 并发等待重试与剩余失败诊断"
description: "研究记录：DARPA 并发等待重试与剩余失败诊断；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md"
    author: project:lifekernel
---

# DARPA 并发等待重试与剩余失败诊断

## 四份历史失败重新入队

2026-10-13 14:32:31，按用户要求，通过正式单文档retry接口重提 `09834d33-5c32-450e-8fed-ab4ba3c78065`、`15f0b32b-81c0-4676-ac6a-9682ea86f319`、`75b282da-dc6d-406f-bd59-cb8d02e23983`、`78931af2-5d83-47e0-bded-36febc9cac99`，对应两份PPT转换失败和两份图片参数失败。逐份返回accepted=true、queued=1；数据库回读四份均queued、parse_status=unprocessed，原件路径保持不变。四份此前正文解析失败，领取后会从原件重新解析，没有逐图片断点续接。

未重启、暂停服务或调整队列优先级，继续既有5并发。重新入队不代表解析已完成。精确目标校验与调用脚本保存在正式后端 `.test-impact/darpa-retry-four-20261013.py`，已执行，不应重复运行。

## 后续处理：100 MiB 输出文件上限与图片核查

2026-10-13，用户要求摘要审核失败重新入队、PPT转换限制调到100，并核查图片参数拒绝是否由图片过大引起。12份摘要已通过正式retry接口重新入队，详情见[内容审核配置记录](/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md#历史摘要失败重新入队)。

后端提交 `10b0e28` 已合入开发机正式分支。AnyDoc转换子进程新增独立 `OUTPUT_FILE_BYTE_BUDGET = 100 * 1024 * 1024`，供 `RLIMIT_FSIZE` 使用；向量图片输入预算仍为64 MiB。用户随后明确确认文件上限100 MiB、内存地址空间上限4 GiB；后续提交 `761e4c2` 将 `RLIMIT_AS` 提高到4 GiB，已合入开发机正式分支，无需重启worker。

Convergence原件（`09834d33`）在4 GiB／100 MiB限制下通过正式转换子进程生成2页PDF，35,515字节、提取1,100字符，输入副本与原件字节一致。后续提交门禁920 passed、3 skipped、6 deselected，181.09秒；证据为同一独立工作树 `.test-impact/memory-commit-gate.log` 与 `.test-impact/tmp/office4g-2rgwurhc/`。两份PPT历史失败任务仍未重提，验证成功仅指转换步骤。

URSA真实原件经修改后的正式转换子进程成功生成45页PDF，74,875,779字节、提取32,162字符，输入副本与原件字节一致。提交门禁920 passed、3 skipped、6 deselected，167.27秒，未运行全仓回归。转换入口每份材料调用新的Python子进程并从正式源码载入该模块，因此本次部署无需重启API或Celery，当前任务继续运行；两份历史PPT失败没有自动重提。

证据保存在 `.test-impact/worktrees/office-conversion-budget/.test-impact/commit-gate.log` 和该目录下 `tmp/office100m-p53twqz0/`。

两份图片失败共有9张RGB PNG，PPT三图共157,158字节，DOC六图共1,422,811字节，最大单图919,928字节（约0.88 MiB）、最大像素尺寸1384×863；最短边26像素。原请求副本不会因透明背景或最短边补白而改变这些图片。此前已修复的168×9图片属于另一份文档，原因是高度小于供应商下限。

本地单图16 MiB、文档图片总量64 MiB的限制均未触发；历史错误为供应商HTTP400 `invalid_parameter_error`，没有保留具体message或param，不能归因为图片过大。

本轮补齐此前未验证的13组图片与操作组合，连同已有5组，9张图片的OCR和caption全部18组真实请求均返回HTTP200。使用正式模型、图片准备函数、提示词及参数，沿用历史诊断脚本直接请求供应商，未添加本次内容审核请求头，以检验原请求条件下图片本身是否被拒绝。单张图片均成功，但这不恢复历史具体错误原因，也不证明当时并发条件下绝无问题。未修改图片字节、未写回诊断模型输出、未重提两份文档。逐组响应位于正式后端 `.test-impact/diagnosis-20261013-images/probe-*.json`。

13:02:12只读快照：完成8,099、执行中4、等待5,815、失败4，队列未暂停，上限5；剩余失败为两份图片和两份PPT。失败数量减少12对应重新入队，不作为12份摘要已完成的证明。

## 后续核查：内容审核配置与入库后断点恢复

2026-10-13，用户继续询问 `disable_content_safety`、十份摘要的重试范围，以及入库后任务失败是否可靠续接。本轮仅核查正式源码与供应商公开文档，没有发送新的模型请求、重提十份摘要、修改运行配置或重启服务。

### 内容审核配置

- `app/core/model_configs/agent_models.yaml` 中 DashScope `deepseek-v4.1-flash` 已配置 `disable_content_safety: true`。
- `app/modules/agent/harness/model_factory/llm.py:112` 将该内部配置转换为请求头 `X-DashScope-DataInspection: {"input":"disable","output":"disable"}`。它不是直接传给模型的同名 JSON 参数。
- 知识库摘要使用独立的 `model_factory/model_runtime.py`、`CredentialCipher`；`_configured_model()` 从 KnowledgeSettings 构造模型，凭据只返回 API key，未读取 Agent 模型目录的这个字段。因此当前知识库摘要请求没有带上述请求头。
- 当前[百炼输入输出安全护栏文档](https://help.aliyun.com/zh/model-studio/content-security)和[OpenAI 兼容 API 文档](https://help.aliyun.com/en/model-studio/qwen-api-via-openai-chat-completions)公开说明 `cip` 用于追加检测，未找到对 `disable` 取值有效性的保证。国际站[数据留存政策](https://www.alibabacloud.com/help/en/model-studio/data-retention-policy)明确没有完全关闭安全护栏的通用开关，但其地域范围不能直接外推为国内接口对特定账户请求头的实测结论。
- 可以在代码中接入既有配置；尚未验证该账户、模型对这个请求头的实际行为。不能把“Agent 已配置”说成“审核已关闭”，也不能承诺接入后十份都会成功。

### 当前十份怎样重试

`tasks/document_queue_service.py:65` 以 `parse_status` 决定是否执行解析；这十份均为 completed，任务重试会直接进入后处理。`enqueue_documents()` 只重置 failed 的解析状态，不清除这些已完成正文。

- 七份原文摘要失败：复用正文 chunks，生成原文摘要、向量化并写入 ES，然后生成中文摘要。
- 三份中文摘要失败：`postprocessing_service.py:102` 检测到既有原文摘要的 `summary_zh` 状态，只重试中文摘要，保留原文摘要及其索引。
- 两份摘要均已完成但任务尚未收尾：后处理可复用已有结果完成状态收尾。中文摘要保存在原文摘要 chunk 的 metadata，不单独写 ES。

这里指文档任务 retry 入口，不能与重新解析/重新导入入口混为一谈。前次诊断中成功的一份没有写回数据库，仍属于需要正式重试的七份之一。

### 不能保证所有入库后失败都精确续接

源码确认两个具体缺口，未通过本轮故障注入验证，不能说已在这十份材料上发生：

1. **原文摘要已保存，向量化或 ES 写入失败**：`_generate_original_summary()` 先提交摘要数据库事务，再请求 embedding、写 ES，随后才在 `generate_chinese_summary()` 中建立 `summary_zh` 状态。恢复判断使用 `summary_zh` 是否存在；这个阶段中断时会重新调用模型生成原文摘要，而非复用已保存摘要补索引。ES 已写成功、中文状态尚未保存的间隙也会重复生成。upsert 复用摘要 chunk ID，但生成内容仍可能改变。
2. **正文已完整入库，解析收尾失败**：`processing_service.py` 中 `replace_chunks()` 已在同一数据库事务提交 chunks 和 parse_status=completed，之后还要写完成阶段、完成 span。此时异常/取消传回队列时，局部 stage 仍为 processing；`document_queue_repository.py:274` 会把 parse_status 改回 failed/unprocessed。下次会重跑正文解析，即使正文数据和 ES 已存在。

正文 ES 与数据库也不在同一事务：先 `replace_document()` 写 ES，再 `replace_chunks()` 提交数据库。只有部分 ES 批次完成或数据库尚未提交时，当前策略重跑解析，没有逐批持久化断点。通用问题生成若启用，循环也没有按 chunk 跳过完成项；当前 DARPA 已关闭这一功能。

因此可以确认这十份常规摘要失败会跳过正文，但尚不能声称所有入库后故障都有可靠的最小阶段恢复。上述恢复缺口与审核配置均只分析，尚未修复。

## 交付与运行边界

2026-10-13，用户要求接入模型等待并发名额的重试，分析另外的失败；如果需要重启则暂不重启，只重试此前五份等待超时文档。

修复已在开发机独立工作树提交为 `16f3296`，分支 `codex/model-concurrency-retry`，路径 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/model-concurrency-retry`。未推送、未合并部署，正式代码仍为 `49b6f27`。正式 API、Celery、beat 均未重启；Celery 主进程 1763095 与 beat 1763097 启动时间仍为 10 月 12 日 22:04。

新逻辑需要之后合并部署、重启 worker 才生效。本轮五份重试仍使用当前正式逻辑；不能把重新入队说成已使用新重试机制或已解析成功。

## 等待并发名额的修复

修改 `request_control.py`、`model_transport.py` 及两份对应测试/行为登记文件：

- 将 `model.concurrency_timeout` 纳入临时错误有限重试。
- 每轮重新获得完整等待预算，修复第一次用完预算后后续无时间等待的问题。
- 等待与 HTTP 请求共用最多四轮尝试，并保留指数退避和原总时限 `5*T + max(T,10)`；T 为 120 秒时总时限 720 秒。并非四次排队外加四次请求。
- 新增 `queue_attempts`，与实际已发出的 HTTP `attempts` 区分；保留取消时清理进度、释放名额和原异常传播。
- 仅改文档处理使用的 JSON 请求，未改流式请求、Celery 队列机制、并发上限或正式配置。

缺陷测试先在旧逻辑复现失败。真实 Redis 协调专项 3 passed（42.87 秒）；提交门禁通过，测试输出 892 passed、3 skipped、6 deselected（249.40 秒）。独立只读审阅未发现阻断问题。未额外运行全仓回归。

验证日志保留在独立工作树 `.test-impact/coordination.log`、`.test-impact/commit-gate.log`。

## 五份重试与最新进度

北京时间 10:19:45–46，通过正式单文档 retry API 逐份提交，均返回 accepted=true、queued=1，DB 回读均 queued：

| 文档 ID | 文件 |
| --- | --- |
| `0fdc88d4-c3e2-465c-8ad3-b5093b1bbc81` | HR001117S0011_5_Attachment_4_Cost_Summary.xlsx |
| `0ffca4c9-15fc-4e88-9450-9440fdef6b86` | PWND2 Basis_of_Estimate_BOE…Amendment01.docx |
| `3d9c4d5b-2ee8-4da7-a9f1-f92e1e3c040f` | Attachment_2_-_Summary_Slides_Template.pptx |
| `3e1641b0-f17c-4ee3-b478-54cc94ad8a17` | GXVT_BAA_Executive_Summary_Template.pptx |
| `3ee48a3b-ccbd-465e-88cd-1e946bda009b` | GCA_Proposers_Day_Slides_10182017_v2.pptx |

10:32:23 只读回查，五份仍在队列中，按既有顺序等待，没有插队。批次 `darpa-20261011-flat`：completed=7,009、running=5、queued=6,894、failed=14，其他状态均为 0，总计 13,922，paused=false，并发上限 5。failed 从 19 减到 14 是五份重新入队造成的，不能当作五份已经修复完成。

知识库 ID `3b310c70-d348-4d11-ad19-830b988f7004`。远端正式后端 `.test-impact/darpa-retry-five-20261013.py` 为已执行的变更脚本，不应重复执行；`.test-impact/darpa-retry-status-20261013.py` 为只读状态查询。

## 另外十四份失败

### 十份摘要

十份正文解析和索引均完成，DB 与 ES 逐份对应共 929 个正文块。七份原文摘要失败，三份中文摘要失败，后三份已有原文摘要。

每份按正式模型、提示词和正文各复现一次：九份明确返回输入内容审核拒绝；一份本次 HTTP 200，历史失败未复现。供应商没有给出触发的具体片段，不能猜测是某个军事词或模型误判。诊断成功结果没有写回正式摘要或改变任务状态。逐份证据与边界见[摘要诊断报告](/episodic/2026/10/13/investigations/darpa/2026-10-13-summary-inspection-diagnosis.md)。

### 两份 PPT 转换

原件 ZIP CRC 与 XML 均正常，每次转换已有独立 LibreOffice profile。失败时 LibreOffice 返回码均为 0，但 stderr 有错误；现有转换器丢弃 stdout/stderr，最后只显示未生成 PDF。

| 文档 | 已确认原因 | 单变量验证 |
| --- | --- | --- |
| Convergence_Attachment_1_Lightning_Talk_Final.pptx.pptx（`09834d33`） | 继承的 2 GiB 地址空间限制导致分配内存/线程空间时 ENOMEM | 只提高到 4 GiB，生成 2 页 PDF，35,515 字节，提取 1,100 字符 |
| URSA_Proposers_Day_-_PM_Brief.pptx（`75b282da`） | 64 MiB 文件写入上限不足，导出报 Io/Write Code16；提高地址空间无效 | 只把文件上限提高到 256 MiB、地址空间仍为 2 GiB，生成 45 页 PDF，74,875,779 字节（71.4 MiB），提取 32,162 字符 |

URSA 原件含四份大型 WMV。成功转换仍有 Java 环境提示和 PDF Screen annotations 的解析提示，但已生成上述 PDF 和文本，不等于完成后续解析入库。

建议为 Office 转换使用独立的资源预算（此次验证值为地址空间 4 GiB、文件大小 256 MiB），避免复用向量图片预算；未生成目标文件时保留有长度限制的返回码、stdout/stderr。地址空间上限不是每个任务必然消耗的物理内存。建议尚未实施。

代码位置：`app/modules/knowledge/documents/parsing/providers/anydoc_process.py` 的 `_apply_limits()` 和 `_convert_office()`。证据目录为正式后端 `.test-impact/diagnosis-20261013-ppt/`，包含 `source-records.jsonl`、`production.jsonl`、`direct.jsonl`、`trace.jsonl`、`memory4g.jsonl`、`file256m.jsonl` 及系统调用日志。

### 两份图片参数错误

文档为 `15f0b32b` 的 DARPA-BAA-16-11…Slide_Templates.pptx 与 `78931af2` 的 20040504110759(zip)_LAGRPIPMay4.doc。PPT 三图尺寸为 179×108、1384×863、1267×424；DOC 六图中最窄为 293×26，均为符合预处理约束的 RGB PNG。

相同模型配置、正式提示词和参数的五次定向串行请求全部 HTTP 200：PPT 三图 OCR、其中一图描述、DOC 最窄图 OCR。尚不能认定尺寸为根因，也不能把未复现说成已修复；没有重跑这两份完整文档。

历史只持久化了 HTTP 400、invalid_parameter_error 和 request ID，没有供应商详细消息；OCR 和描述共用 image_processing 阶段，中间图片结果未持久化，所以无法锁定历史上具体哪张图、哪一步或哪个参数失败。

建议保留有界且脱敏的 provider message/error.param，并附图片 handle、名称、宽高及 OCR/描述操作。这轮只诊断，没有修改错误结构、正式任务或图片失败终止文档的行为。证据目录：正式后端 `.test-impact/diagnosis-20261013-images/`，包含图片清单、阶段日志及五次请求结果。
