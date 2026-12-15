---
type: Research Record
title: DARPA 导入进度与失败分类
description: DARPA 正式导入中的失败分布在摘要审核、模型名额等待、图片参数和 Office 转换几个环节。判断是否重试以及从哪里恢复，需要结合失败阶段、供应商响应、请求次数和已有正文产物。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/2026-10-13-import-progress-errors.md
  title: DARPA 导入进度与失败分类（重写前全文）
---

# DARPA 导入进度与失败分类

`darpa-20261011-flat` 共13,922份，正式执行器为 Celery，一个 worker 带5个执行子进程。Taskiq 当时只在独立工作区试验。完成6,827份时，另有5份运行、7,071份等待、19份失败，队列仍在推进。

### 同样的页面报错，恢复办法不同

最初19份失败中，10份在原摘要或中文摘要阶段收到供应商 HTTP 400 `data_inspection_failed`。本地页面可能显示502，供应商没有说明是输入还是输出触发审核。后来新增的 `A -- Intent to Sole Source` 已有1个活动分段，数据库显示索引 ready、正文 completed、摘要 failed。重试可以跳过正文，继续摘要及未完成步骤。

另有5份在图片阶段等模型名额约120秒，`attempts=0`、`timeout_stage=queue`，请求尚未发出。当时 `retry_delay()` 未涵盖 `model.concurrency_timeout`。其余2份为图片参数拒绝、2份为 PPTX 未生成 PDF。

后来的 TRACTOR 幻灯片也收到 `invalid_parameter_error`。唯一图片为205×114像素、25,307字节的 PNG。用原图、正式提示词和相同生成参数分别复测 OCR 与描述，均返回200。旧日志缺少供应商 message 和 param，无法定位被拒参数。少坤要求重提后，该文档从原件重新排队。

### 集中出现的转换失败

完成12,766份时，6份小于1 MiB 的文件在5分钟内失败，3份超过 LibreOffice 的90秒时限，3份清理目录时报非空。串行复测全部成功，耗时10.97至87.28秒。附近采样显示 I/O 等待63%–83%，磁盘仍余42 GiB。编辑器扫描、Python 和 LibreOffice 都在读盘，资源争用是较有力的解释。旧实现只终止直接子进程，后代可能继续写目录，清理异常还会遮住原错误。六份均经正式 retry 接口重新入队，诊断时尚未取得整份任务的完成结果。

延伸阅读　[DARPA Taskiq 并行接入实验](/episodic/2026/10/12/investigations/darpa/2026-10-12-taskiq-peer-integration.md) · [Office 转换超时与收尾修复方案](/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md)

[《DARPA 导入进度与失败分类》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/2026-10-13-import-progress-errors.md)
