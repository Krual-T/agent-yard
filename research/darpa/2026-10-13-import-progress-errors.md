# DARPA 导入进度与失败分类

## 20:54 TRACTOR 图片失败核查与重试

2026-10-13 20:54只读快照：完成11,981、执行中3、等待1,937、失败1，队列未暂停、并发上限5。唯一失败为 `Attachment_A_Proposal_Summary_Slide__TRACTOR_.pptx`（`d8d1e537-0cb5-432e-9570-9cf355f2038f`），20:30:45在image_processing收到供应商HTTP400 `invalid_parameter_error`，request_id为 `015d6b9d-f2ae-956c-8845-a8bdf401f2e8`。前端502为本地模型错误映射。

PPT到PDF转换、正文提取和分段均完成，1页、1,202字符，尚无正式chunks入库。唯一图片为RGB PNG，205×114像素、25,307字节，handle `NLmMVShk6zRd_P9ZXkNG_w`。使用同一图片、正式准备函数、OCR／描述提示词、8192输出token及temperature=0.0，带当前内容审核请求头分别请求供应商，两次均HTTP200。没有证据支持图片过大，原参数拒绝未复现。

正式 `upstream_errors.py` 未保留供应商error.message／param，无法确认历史究竟是OCR还是caption或哪个参数被拒绝。`retry_delay()` 对此HTTP400返回不重试，所以文档直接进入failed。没有把历史错误认定为内容审核拒绝、超时或已确认的供应商临时故障。诊断证据位于正式后端 `.test-impact/diagnosis-20261013-tractor/`，真实模型输出未写回业务数据。

20:59:22按用户后续要求通过正式retry接口重新入队，返回accepted=true、queued=1；数据库回读queued、parse_status=unprocessed，原件路径保留。按现有队列顺序等待，从原件重新解析；未重启、暂停服务、改变优先级或修改业务代码。执行脚本 `.test-impact/darpa-retry-tractor-20261013.py` 已运行，不应重复执行。本次尚未确认整份文档重试完成。

## 12:29 新增失败核查

2026-10-13 12:29（北京时间）只读回查：完成7,901、执行中4、等待6,001、失败16，队列未暂停，总计13,922。相较11:22部署后快照，失败新增1份，完成新增523份。

新增文档为 `A -- Intent to Sole Source`（`8a56c605-d799-48d7-9db7-ea4451bc39d9`），11:48:54在 `summary_original` 阶段收到供应商 HTTP400、`data_inspection_failed`，request_id 为 `dfc24f70-c55c-9ccb-80e0-9dd434f1d129`。这是已有内容审核拒绝类别，不能据此确定命中的是输入、输出还是具体内容；未向供应商重新发送请求验证。

数据库确认 `parse_status=completed`、`summary_status=failed`，正文有1个活动chunk，`index_status=ready`。正文状态没有回退；按当前恢复逻辑重试会跳过正文，继续摘要及后续未完成步骤。没有直接查询该chunk的ES内容，本轮不把数据库ready状态扩展为独立ES验收。当前16份失败为摘要审核拒绝12、图片参数拒绝2、PPT转换失败2。正式HEAD仍为 `3d41d89`。本轮没有修改服务、暂停或重提任务。

诊断脚本：开发机后端 `.test-impact/darpa-new-failure-20261013.py`，只读文档和chunk状态。

## 10:10 进度快照

2026-10-13 10:10（北京时间），只读查询开发机正式 API：批次 darpa-20261011-flat 共 13,922 份，completed 6,827、running 5、queued 7,071、failed 19，retrying／cancelled／unprocessed 均为 0。paused=false，并发上限 5。10:09 的完成数为 6,817，确认仍在推进；健康接口为 healthy、database connected。

## 19 份失败

| 数量 | 阶段与错误 | 已确认范围 |
| --- | --- | --- |
| 10 | summary_original／summary_zh；HTTP 400、data_inspection_failed | 供应商输入或输出内容检查拒绝；具体命中内容未知，不能认为正文解析均失败 |
| 5 | image_processing；等待模型并发名额超时 | 等待约 120 秒，attempts=0、timeout_stage=queue；尚未发出该次模型 HTTP 请求 |
| 2 | image_processing；HTTP 400、invalid_parameter_error | PPTX 与旧 DOC 各一份，持久记录未保留参数拒绝的详细说明，尚不能判断具体原因 |
| 2 | docreader；LibreOffice did not produce PDF | PPTX 两份，未复现转换，不判断文件损坏或并发冲突 |

五份等待超时：HR001117S0011_5_Attachment_4_Cost_Summary.xlsx；PWND2 的 Basis_of_Estimate_BOE_Instructions_and_Submission_Template_PWND2v2_Amendment 01.docx；Attachment_2_-_Summary_Slides_Template.pptx；GXVT_BAA_Executive_Summary_Template.pptx；GCA_Proposers_Day_Slides_10182017_v2.pptx。

两份参数错误：DARPA-BAA-16-11_Attachment_2_Proposal_Slide_Templates.pptx；20040504110759(zip)_LAGRPIPMay4.doc。

两份转换失败：Convergence_Attachment_1_Lightning_Talk_Final.pptx.pptx；URSA_Proposers_Day_-_PM_Brief.pptx。

源码 app/modules/knowledge/model_factory/request_control.py 的 retry_delay 接受 model.transport_failed、model.request_timeout 和部分上游临时 HTTP 错误，不接受 model.concurrency_timeout。这解释了名额等待超时没有进入模型请求重试；目前五份保持最终 failed。没有重试、暂停、恢复或修改正式业务代码。

十份内容检查错误均出现在摘要阶段。依照[阿里云官方错误码](https://www.alibabacloud.com/help/en/model-studio/error-code)，data_inspection_failed 表示输入或输出触发内容检查；没有证据确定各文档是输入还是输出触发。页面通用模型错误不能据此认定为网络超时；记录里的本地 http_status=502 与供应商 status=400 含义不同。

本轮十九份最终失败中没有 ES bulk 超限错误；未据此宣称所有 Excel 均已通过。

## 执行器状态

正式后端仍为 49b6f27，Celery 主进程及 beat 自 10 月 12 日 22:04 持续运行，五个执行子进程；未发现常驻 Taskiq 进程。

独立 Taskiq 工作区已有 0e0bc3b，工作区干净；接入及测试记录见[前轮实验记录](2026-10-12-taskiq-peer-integration.md)。当前正式队列没有切换到 Taskiq。

诊断脚本：开发机后端 .test-impact/darpa-live-errors-20261013.py，仅 GET 任务接口及读取用于认证的账号，不输出凭据。10:08 机器负载约 12.72，可用内存约 14.4 GiB；该瞬时采样不能证明具体文档失败由负载引起。
