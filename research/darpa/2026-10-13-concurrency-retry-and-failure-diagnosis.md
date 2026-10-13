# DARPA 并发等待重试与剩余失败诊断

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

每份按正式模型、提示词和正文各复现一次：九份明确返回输入内容审核拒绝；一份本次 HTTP 200，历史失败未复现。供应商没有给出触发的具体片段，不能猜测是某个军事词或模型误判。诊断成功结果没有写回正式摘要或改变任务状态。逐份证据与边界见[摘要诊断报告](2026-10-13-summary-inspection-diagnosis.md)。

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
