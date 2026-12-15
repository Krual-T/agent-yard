---
type: Research Record
title: DARPA 交付包接入知识库：开发记录
description: DARPA 开发机实现了完整材料包的一次性导入、失败恢复和按项目及公告检索，并建好“DARPA 项目与公告知识库”。次日又统一了整库处理配置，正式包兼容性与召回质量仍待验证。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md
  title: DARPA 交付包接入知识库：开发记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-ingestion-implementation.md"
  title: "DARPA 交付包接入知识库：开发记录 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/delivery-contract-v1/template/README.md?versionId=9d4e7089-c74e-4026-b81c-d651e3df34aa"
  title: "准备模板 README"
---

# DARPA 交付包接入知识库：开发记录

少坤要求在开发机接入 DARPA 材料，随后把范围收窄到一次完整交付。准备方协议保持原样，完整包保存原始清单、关系和问题记录，后端复用现有资源、文档、分段及审计表。新增接收表及未应用的迁移从分支移除，当时业务库里还没有这张表。

### 接收、恢复与检索

`check` 离线校验 ZIP 或目录，`plan` 预演差异，`import` 确认接收，`status` 查看进度，`process` 重试失败材料。目标是关闭 Wiki 的永久文档库，操作需要有效超级管理员。可用 `--accept-only` 分开接收和处理，再用同一导入名称及 `--document-id` 指定材料重试。

每次都要提供全部原件。同库同名重复提交时，UUID 集合、原件、标题、文件名、来源和归属全部一致才复用，冲突拒绝覆盖。同库导入和处理串行，单份失败后继续其余材料。明确失败时清理未绑定原件，提交结果未知时保留对象供核查。

项目 ID 保存为十进制文本，公告 ID 保留 `sam:`、`sbir_topic:` 前缀。附件只继承自己的直接关系。搜索接口和 Agent 工具在召回前过滤项目、公告，同时指定取交集，显式空数组返回空结果。

### 开发库与次日调整

8日开发库从0047升到0048，清理重复视觉模型字段，创建“DARPA 项目与公告知识库”，未绑定 Agent。父子段为4096和1024字符，父段重叠200，开启英文图片增强、文档摘要、向量和关键词检索。预览与正式切分、零重叠和解析器名单已修复，重复 OCR 暂留。

9日少坤决定创建时深复制默认配置，全库共用，处理配置只读，名称和说明可改，不提供单文档覆盖。后端 `edc2b7b` 的完整回归接续跑完976项，949项通过、27项跳过。另有真实 PNG 经 Paddle 解析后检索、PDF 解析与摘要开关专项通过。此前一次性导入专项76项通过，覆盖 PostgreSQL、Elasticsearch、真实向量及 CLI。

开发分支交付时尚未推送或部署，正式包未到。全包预演、处理及真实问题的检索验收仍待完成。

延伸阅读　[DARPA 知识库配置说明与决定记录](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md) · [DARPA 资料交付约定与后端接入](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md)

[《DARPA 交付包接入知识库：开发记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md)
