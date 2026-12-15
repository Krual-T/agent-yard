---
type: Note
title: "DARPA 解析、失败恢复与收尾"
description: "Office 路线、取消清理、重试幂等和仍保留的解析限制"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:35:36+08:00"
sources:
  - id: conversion-cleanup-20261014
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md
    author: system:jarvis
  - id: knowledge-content-safety-20261013
    resource: /semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md
    author: system:jarvis
  - id: resume-idempotency-fix-20261013
    resource: /episodic/2026/10/13/investigations/darpa/2026-10-13-resume-idempotency-fix.md
    author: system:jarvis
  - id: import-progress-errors-20261013
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-13-import-progress-errors.md
    author: system:jarvis
  - id: parsing-reliability-fixes
    resource: /archive/records/semantic/entities/projects/darpa/2026-10-12-parsing-reliability-fixes.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 解析、失败恢复与收尾

截至 2026-10-14，正式批次此前的转换失败与供应商错误均已完成重试；最终包状态见[导入验收](/semantic/entities/projects/darpa/knowledge/import-status.md)。早期记录中的“已重新入队、待执行”描述的是重试完成前的状态。

## 已实施修复

- 旧 DOC 先经 LibreOffice 转 DOCX，再由 AnyDoc 解析；仍无文字时从原 DOC 副本转 PDF。原件保留，DOCX 复用图片位置链路。真实历史 DOC 提取 3,091 字符且未使用 PDF 兜底。[解析可靠性](/archive/records/semantic/entities/projects/darpa/2026-10-12-parsing-reliability-fixes.md)
- 图片失败按整份文档失败处理，这是本人确认的语义；失败或取消后取消同文档其他图片任务、等待退出并保留原始异常，避免无结果的额外模型调用。
- Office 转换超时和取消按文档独占进程组收尾；线程和进程清理结束后释放任务，清理失败进入 failed 并禁止自动重新领取。真实六份原件及专项验证通过，10 月 14 日 01:06 部署、01:09:40 恢复队列。[转换修复](/archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md)
- 模型请求独立计时、最多四次尝试；模型并发名额等待有限重试。ES bulk 按实际 UTF-8 字节分批、每批最多 5 MiB，临时错误有限重试。单文档超时／临时失败不暂停整库，鉴权、配置、额度和禁止写入等全局故障仍暂停。
- 已完成的正文、摘要与问题生成复用匹配结果；版本失效或缺索引按同 ID 覆盖，正文入库后收尾异常保持已完成正文状态。[入库后恢复](/episodic/2026/10/13/investigations/darpa/2026-10-13-resume-idempotency-fix.md)
- 知识库四个 DashScope 模型独立传递 `disable_content_safety: true`。真实同文档对照及 embedding、rerank、VLM、流式 chat 通过；旧摘要拒绝项随后重提。[配置验证](/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md)

## 限制与仍需区分的事实

Office PDF 路线的 `preserve_page_margins=True` 未贯穿扫描页 OCR；背景大图可能使页面被识别为整页图片，VLM 提示仍可能忽略页眉页脚。本人明确暂缓该问题。当时用真实 PPTX 复现了原生文字未进入 Markdown，但未调用 VLM，不能说已验证最终 OCR 漏字。

本人确认 PPT 转换子进程输出上限 100 MiB、地址空间上限 4 GiB。历史 URSA 生成 71.4 MiB、45 页 PDF，Convergence 生成 2 页 PDF，已通过真实验证。DOC 局部漏读检测、实际 TPM 配额与全量语义完整性仍需按具体问题核对；IFM 原件按[本人要求](/semantic/entities/projects/darpa/knowledge/import-status.md)保留且不重复催办。

10 月 13 日图片供应商 `invalid_parameter_error` 的同图复测成功，详细参数当时未保存，根因未确定；重试成功不能回填成“图片太大”等已证实原因。阶段统计与逐份错误见[导入错误记录](/archive/records/semantic/entities/projects/darpa/2026-10-13-import-progress-errors.md)。后续 Taskiq 对取消和超时的修复见[后台队列](/semantic/entities/projects/darpa/task-queue.md)。
