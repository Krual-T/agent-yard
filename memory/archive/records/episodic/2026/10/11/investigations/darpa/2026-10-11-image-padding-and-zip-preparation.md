---
type: Research Record
title: "DARPA 小图修复与 ZIP 数据准备"
description: "研究记录：DARPA 小图修复与 ZIP 数据准备；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-image-padding-and-zip-preparation.md"
    author: project:lifekernel
---

# DARPA 小图修复与 ZIP 数据准备

2026-10-11，按本人要求处理图片尺寸及 ZIP 接收材料。全部交付原件、解压和解析结果留在开发机；本轮没有恢复正式知识库的整包导入。

## 小图处理

历史失败图片为 `Sructural Logic DARPA-BAA10-54 Summary Slides (ATTACHMENT 1).ppt` 的 `image-0.png`，168×9 像素。真实供应商响应明确要求图片宽、高都大于 10；原 `prepare_vision_image()` 仅处理透明背景。

现在在已有图片准备函数中为不足 11 像素的边补白。原图置于请求副本的左上角，原有像素不缩放、不裁切，透明背景继续合成白色；已满足尺寸且不含透明信息的图片直接使用原字节。没有删除小图、改写原件或吞掉其他模型错误。

验证：

- 新回归用例在旧代码上复现 168×9 不满足尺寸的问题；修复后图片准备与 VLM 协议专项 13 passed。
- 真实历史图片经正式 `prepare_vision_image()` 变为 168×11，通过当前 VLM 的 OCR 和图片描述两次请求。OCR 返回无文字，描述称其为白色横条；这些是模型输出，未当作独立人工视觉验收。回读原对象字节未改变。
- 回归覆盖横向小图、纵向小图、10 像素边界、1×1、RGB／RGBA、透明黑字以及合格 JPEG 原编码保留。
- 测试治理检查通过；提交门禁 793 passed、2 skipped、6 deselected；完整回归 1,091 passed、14 skipped，耗时 1,056.49 秒。后端提交 `f993afc`，仅包含图片函数与测试两份文件，未推送；原有分页暂存变更保持原样。

本轮修复尺寸拒绝问题；没有把图片异常统一改为 warning。扫描文档中的图片承担正文，不能在读取失败时当作完整处理成功。

## ZIP 准备结果

开发机后端 `/home/tsk/projects/darpa_fullstack/darpa_backend` 下的新目录：

`data/knowledge/deliveries/2026-10-09-fanhaoliang/ready-flat-20261011/`

原 `ready-20261010` 和最初交付包保留。新目录重新从 ZIP 读取对应成员，逐字节确认与已登记材料一致，并沿用原 document_id；其余原件复制至新目录。三个材料及关系 CSV 同步名称与相对路径，其他原有字段保留。

每份独立成员有自己的 UUID。以 `20030305155208.zip` 为例，原清单的 ZIP ID 为 `00533069-e4fa-4df7-9407-8c816db34a2b`，其成员 `BAA03-17(PIP).doc` 已有独立 ID `5920815f-814d-4bf4-a18a-a69550fcf490`。新清单保留成员 ID，只改名称和路径。未来仅有 ZIP、成员尚未登记时，每个有效独立成员需要新建 UUID。

本人追问原 ZIP 应移至特殊位置。目前原 ZIP 保留在旧 `ready-20261010` 的附件路径中，新目录与导入清单排除了 ZIP；尚未集中放入专用归档目录。已暂停进一步 ZIP 修改及正式导入，不能将“集中归档”记作完成。

| 项目 | 结果 |
| --- | ---: |
| 原清单材料 | 14,439 |
| 从新清单移除的 ZIP 归档行 | 517 |
| 新清单独立文档 | 13,922 |
| 加包名前缀的独立文档 | 1,987 |
| 项目正文／公告正文／附件 | 825／4,712／8,385 |
| 材料—项目关系 | 825 |
| 材料—公告关系 | 15,389 |
| 从归档继承、此前成员缺少的公告关系 | 20 |

命名为 `压缩包名(zip)_原文件名`，例如 `20030305155208(zip)_BAA03-17(PIP).doc`。最长新标题 218 字符，文件名均满足文件系统 255 字节限制。

517 个 ZIP 含 1,991 个成员，其中 1,989 个非空。成员与独立材料的匹配同时使用实际字节、文件名、来源 URL 及公告归属，未单凭相同内容强行合并不同文件名的材料。1,989 个非空成员包含一个已登记的嵌套 ZIP，以及一个在两个 ZIP 内出现、复用同一 document_id 的文档，因此最终改名 1,987 份独立文档。

- 嵌套 ZIP 展开为 6 份文档，名称保留外层与内层 `(zip)` 前缀。
- 同一份 `BICAPIP-MODIFICATION.pdf` 属于两个 ZIP，名称为 `20050316093943(zip)+20050316093945(zip)_BICAPIP-MODIFICATION.pdf`，只登记一次。
- 两个零字节成员没有登记为有效文档，问题继续 open。
- 一份 IFM 保留独立原件和新名称，缺模板／未支持状态继续 open。

新清单没有 ZIP 行，UI 后续按普通文档显示各成员及其解析状态。当前知识库仍为空，因此此次准备不会立即在材料页出现新数据。

逐字段验证及包检查通过：0 errors、4,164 warnings（6 额外列、1,072 URL 规范编码、86 字段缺失、264 issues 待检查、2,736 未关联实体）。正式库 dry-run 成功，13,922 new、0 reused；这里的 new 表示空知识库将新增记录，与交付清单是否已有 UUID 是两个概念。4 份大文件的正式接收仍需 `KNOWLEDGE_MAX_UPLOAD_BYTES=104857600`。该预演没有执行整包解析。

## AnyDoc 的旧 Office 格式

AnyDoc 支持 DOC、XLS、PPT。先前确认的旧 DOC 问题是特定文件的正文保存在文本框，AnyDoc 未提取出文字；LibreOffice 转 PDF 已读出 3,041 字符。此结论不表示整个 DOC 格式不支持，转换路径本轮也未加入正式解析。

XLS 的既有问题是调用参数：当前库以 `xlsx` 作为通用 Excel 格式名，实际可以读取二进制 XLS，适配层已按官方格式映射修复，先前 27 份 XLS 全部解析通过。新包改名后的 DOC／XLS／PPT 各抽验一份，分别读取 11,185／4,694／1,034 字符，均成功。

## 服务与重试、进度核对

图片修复验证后曾重启 API／Celery。本人随后明确要求导入前关闭服务：API 和 Celery 已由后端停止脚本正常关闭；前端为先前分页部署的独立进程，核对工作目录后发送 SIGTERM 关闭。7000／7006 均无监听，未停止共享 Docker 服务，未重新导入。

本节为代码核对及讨论方向，未实施鲁棒性改造：

- `model_factory/model_runtime.py` 的模型限并发为按事件循环和模型 ID 区分的内存 semaphore；跨进程不共享，也不限制 TPM。排队最多等待模型 timeout 与 30 秒中的较小值，超时抛出 `model.concurrency_timeout`。材料并发 5 不等于全局模型请求或 Token 额度受控。
- `model_factory/model_transport.py` 每次请求只发送一次，没有请求级退避。上游非成功 HTTP 只保留 status，网络错误转换为通用 transport 错误；未保留 Retry-After、供应商错误码与请求 ID。
- `tasks/celery_tasks.py` 文档任务配置 `retry_backoff=True`、`retry_jitter=True` 和最多 3 次重试，但对全部 Exception 重试。整包 CLI 的 `ingestion/service.py` 直接调用处理服务，异常记入 errors 后继续下一份，不经过上述 Celery 重试。
- `management/repository.py` 已持久化每次处理的阶段、开始结束时间、耗时、metadata；失败主要保存异常类名和字符串。前端文档详情已有处理日志。模型排队、请求次数、退避倒计时、最后活动时间未作为请求级进度记录。

建议把临时请求错误的重试放到 CLI 与 Celery 共用的模型调用路径，使用有次数与总时长上限、带随机抖动的指数退避，优先尊重供应商 Retry-After。429 需要结合供应商错误码判断限流或永久额度问题；参数错误、认证失败、未支持格式直接记录终态。外层任务重试须与请求级预算协调，避免重复运行已经完成的昂贵步骤。

模型额度等待应显示排队，跨 CLI／worker 的请求应共享供应商额度控制；退避期间释放并发名额。ES 满额只读、认证失效等全局故障应暂停领取新材料，并保留已完成结果。

进度建议复用已有处理记录：批次显示完成／失败／排队数量；文档显示解析、分段、图片、向量化、索引、摘要所在阶段；阶段内显示已完成图片或分段批次数；模型请求显示排队／等待响应／退避重试、耗时、重试次数和安全的错误详情。用户要求助手考虑的是材料处理进度展示。附件位置、本地接收与 metadata 的后续讨论见[接收与进度讨论稿](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md)。

## 开发机证据

同批次 `inspection-20261010/`：

- `small-image-fixed-20261011.json`：真实历史小图模型请求结果。
- `zip-preparation-inventory-20261011.json`、`zip-preparation-plan-20261011.json`：逐成员核对与准备计划。
- `zip-members-prepared-20261011.csv`：压缩包、成员、document_id、新名称和路径对应。
- `zip-preparation-issues-20261011.csv`：两个空成员及 IFM 未支持问题。
- `zip-inherited-relations-20261011.json`：20 条继承关系依据。
- `zip-preparation-result-20261011.json`：准备结果计数。

临时准备及验证脚本位于后端 `.test-impact/darpa-readiness-20261010/`；原始数据和附件未进入本地仓库。
