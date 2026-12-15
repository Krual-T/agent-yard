---
type: Research Record
title: DARPA 历史解析问题盘点
description: DARPA 首轮导入最主要的故障是共享 ES 满额后批次仍继续处理，另有模型调用、并发等待和文件解析问题。清空旧库后，历史失败数用于判断重建风险，小图已修复，旧 DOC 转换和全局故障暂停等仍待处理。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md
  title: DARPA 历史解析问题盘点（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-parsing-issues-inventory.md"
  title: "DARPA 历史解析问题盘点 · original-research-record"
---

# DARPA 历史解析问题盘点

## 三个时间点的失败数

10 月 10 日 20:48 固定下来的首批 80 份失败材料中，76 份停在 embedding。隔离复测时，两份 XLSX 收到 HTTP 429 和 `insufficient_quota`，供应商解释为 TPS／TPM 限流。其余 74 份正文和两份摘要请求成功，其中两份 Word 的历史图片 OCR 和描述已无法恢复。另两份分别遇到小图尺寸拒绝和旧 DOC 文本框漏读。历史 HTTP 详情没有保存，首次失败原因仍有缺口。

11 日 09:49，失败或部分失败增至 6,043 份，其中 ES 拒写 5,886 份、模型操作错误 134 份、AnyDoc 读取错误 12 份、模型并发锁等待失败 11 份。10:00 停止后，末次统计为失败 6,128 份、后处理失败 8 份，新增的 93 份没有逐类归因。退出时数据库连接已关闭，释放锁报错，留下 5 份处理中状态。随后知识库清空，重建要从原件开始。

## 重建前最值得解决的问题

旧共享 ES 达到 3 GB 上限后，批次仍逐份解析和向量化。`_bulk` 丢掉了 `items[].error`，模型和解析器也只留下笼统错误。批次需要在后端整体不可写时暂停，并保存安全的 HTTP 状态、供应商错误码、请求 ID 和底层解析原因。5 份材料并发无法控制跨进程 Token 用量，模型限额、锁等待和临时错误退避仍待处理。隔离回归中 `_delete_by_query` 的 503 另有待查原因。

小图已通过请求副本补白修复。`HR0011-04-R-0001[CDRL-B001].doc` 经 LibreOffice 转 PDF 可读出 3,041 字符，正式流程尚未接入。IFM 缺 `DARPA60.itp` 模板，仍保留未支持状态。4 份大文件超过默认 50 MiB，预演漏检，导入时需设置 `KNOWLEDGE_MAX_UPLOAD_BYTES=104857600`。

新目录 `ready-flat-20261011` 已整理出 13,922 份独立材料，预演通过。另有 197 条公告仍缺实质正文、11 份已登记正文只有占位文字，两条旧公告关系尚未核实。切换 prod ES 后应用总配额仍未知，少坤要求服务保持关闭，到导入时再启动。

延伸阅读　[prod ES 容量与 DARPA 配置切换核对](/episodic/2026/10/11/investigations/darpa/2026-10-11-prod-es-capacity.md) · [范浩良 DARPA 交付包检查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md) · [DARPA 小图修复与 ZIP 数据准备](/episodic/2026/10/11/investigations/darpa/2026-10-11-image-padding-and-zip-preparation.md)

[《DARPA 历史解析问题盘点》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md)
