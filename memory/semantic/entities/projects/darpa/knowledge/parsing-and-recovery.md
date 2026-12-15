---
type: Note
title: DARPA 解析、失败恢复与收尾
description: DARPA 正式导入通过 Office 分级转换、任务取消清理和同 ID 恢复处理了转换与供应商故障。重试时要区分单份材料失败与全库故障，并保留已经完成的加工结果。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md
  title: DARPA 解析、失败恢复与收尾（重写前全文）
- resource: "/semantic/entities/projects/darpa/2026-10-13-knowledge-content-safety.md"
  title: "知识库模型内容审核选项"
- resource: "/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md"
  title: "DARPA 导入进度与失败分类"
- resource: "/semantic/entities/projects/darpa/task-queue.md"
  title: "DARPA 后台任务与 Taskiq 切换"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 解析、失败恢复与收尾"
---

# DARPA 解析、失败恢复与收尾

## Office 转换与内容完整性

旧 DOC 先由 LibreOffice 转 DOCX，交给 AnyDoc 解析并复用图片定位。若仍无文字，再从原 DOC 副本转 PDF。真实历史 DOC 走第一条路径就提取出 3,091 字符。PPT 转换子进程限制输出 100 MiB、地址空间 4 GiB，URSA 成功生成 71.4 MiB、45 页 PDF，Convergence 生成 2 页。

扫描页 OCR 尚未完整传递 `preserve_page_margins=True`。背景大图可能让整页被当成图片，VLM 仍可能忽略页眉页脚。真实 PPTX 已复现原生文字未进入 Markdown，当次未调用 VLM，最终 OCR 是否漏字仍未知。少坤暂缓了这项处理。

## 失败后从哪里恢复

按少坤确认的规则，一张图片失败会使整份文档失败。失败或取消时，取消同文档其他图片任务，等待退出并保留最初异常。Office 每份文档独占进程组，超时或取消后先收完线程和进程再释放任务。清理失败标记 `failed`，禁止自动重新领取。

模型请求独立计时，最多尝试四次，等待并发名额也有重试上限。ES bulk 按实际 UTF-8 字节分批，每批最多 5 MiB。单文档超时和临时错误可局部重试，鉴权、配置、额度或禁止写入等全局故障才暂停整库。

重试复用匹配的正文、摘要和问题生成结果，版本失效或索引缺失时按同一 ID 覆盖。正文已入库后出现收尾异常，保留正文完成状态。该批次四种 DashScope 模型分别传递 `disable_content_safety: true`，真实调用验证通过。图片供应商曾报 `invalid_parameter_error`，同图复测成功，因原请求详细参数未保存，原因仍未知。

延伸阅读　[Office 转换超时与收尾修复方案](/episodic/2026/10/13/darpa-conversion.md) · [DARPA 入库后失败恢复与重复写入](/episodic/2026/10/13/investigations/darpa/2026-10-13-resume-idempotency-fix.md) · [DARPA 交付材料导入与验收](/semantic/entities/projects/darpa/knowledge/import-status.md) · [DARPA 文档解析与批次故障恢复](/episodic/2026/10/12/darpa-parsing.md)

[《DARPA 解析、失败恢复与收尾》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md)

[从解析、检索和 Wiki 生成结果判断该重试哪一步](/semantic/methods/ingestion-recovery.md)
