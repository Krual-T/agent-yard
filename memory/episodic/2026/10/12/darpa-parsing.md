---
type: Research Record
title: DARPA 文档解析与批次故障恢复
description: DARPA 后端修复了旧 DOC 文本框漏读、ES 全局故障下持续领取任务、模型请求重试失控和中断收尾问题。修复经过真实原件及多服务集成验证，当轮未重新导入正式材料。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-12-parsing-reliability-fixes.md
  title: DARPA 文档解析与批次故障恢复（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-parsing-reliability-fixes.md"
  title: "DARPA 文档解析与批次故障恢复 · original-research-record"
- resource: "https://help.aliyun.com/zh/model-studio/error-code#token-limit"
  title: "官方错误码说明"
---

# DARPA 文档解析与批次故障恢复

后端 `4f4a224`、`29e3aa2` 把解析失败、请求级临时故障和需要暂停整批的故障分开处理。

### 旧 DOC 的读取顺序

按少坤的要求，LibreOffice 先用独立 profile 把旧 DOC 转成 DOCX，再由 AnyDoc 提取文字和定位图片。正文仍为空才从原 DOC 副本转 PDF，保存 `doc_to_docx` 或 `doc_to_docx_to_pdf` 路径。历史 CDRL-B001 原件122,880字节，经 DOCX 提取3,091字符，原件未变。这个兜底条件发现不了局部漏字。IFM 所需的 `DARPA60.itp` 模板仍缺失。

### 哪些故障值得重试

ES 只读、认证拒绝、不可用或配置错误会暂停新领取，在途任务继续收尾。检查同时覆盖 bulk 和 delete-by-query 的部分失败，包括 HTTP 200 中的503条目。索引创建或并发发现已存在后都等待主分片达到 yellow／green。实测健康查询后仍可能短暂缺少可搜索分片，所以只对底层原因全部为 `no_shard_available_action_exception` 的503删除查询最多尝试3次，间隔0.25、0.5秒。

API、Celery、CLI 通过 Redis 共享每模型默认4个请求名额及429冷却。临时错误最多尝试4次，排队、请求、退避共用总时限。阿里云 `insufficient_quota` 同时带 `error-code#token-limit` 链接时按 Token 限流处理，优先遵循 Retry-After，缺等待时间时冷却60秒。额度耗尽、认证和参数错误直接终止。请求预算耗尽后 Celery 不再重跑整份文档。

单文件默认上限统一为100 MiB，CLI 预演提前检查。中断时等待运行任务收尾，事务级 advisory lock 随事务释放。

首次全套回归1,114项通过、5项失败、13项跳过，另有1项数据库准备错误。五项失败修复后复验通过，消费者回归34项通过、1项因 Wiki 模型配置缺失跳过。提交未推送，正式服务未启动，13,922份整包的解析成功率当轮尚未知。

延伸阅读　[DARPA 历史解析问题盘点](/episodic/2026/10/11/investigations/darpa/2026-10-11-parsing-issues-inventory.md)

[《DARPA 文档解析与批次故障恢复》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-12-parsing-reliability-fixes.md)
