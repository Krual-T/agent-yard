---
type: Research Record
title: DARPA 知识库配置说明与决定记录
description: 少坤确定知识库创建时复制后端默认配置，整库统一处理，前端只允许修改名称和说明。开发环境已创建永久的“DARPA 项目与公告知识库”，完成配置回读和真实服务样本验证，尚未导入正式材料或部署到正式服务。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md
  title: DARPA 知识库配置说明与决定记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-base-config-decisions.md"
  title: "DARPA 知识库配置说明与决定记录 · original-research-record"
---

# DARPA 知识库配置说明与决定记录

### 配置随知识库保存

少坤逐项确定取值后，我在开发环境创建了“DARPA 项目与公告知识库”，ID 为 `3b310c70-d348-4d11-ad19-830b988f7004`，类型为永久 `document`，未绑定 Agent。FAQ 附件仍按普通文档处理。

后端创建时深复制并校验 `DEFAULT_KNOWLEDGE_BASE_CONFIG`，写入 `knowledge_bases`。改默认值只影响新库，上传、CLI、worker 和后处理都读取各库保存的配置。新建接受名称、类型和说明，此后只开放名称和说明编辑，处理规则只读，单文档无覆盖入口。

### 解析和检索的取舍

- Markdown、TXT、HTML 用 `builtin`，PDF 和受支持图片用 `paddleocr_vl`，Word、PPT、Excel 用 `anydoc`。未配置自动备用链，失败后定位重试。
- `auto` 按结构切分，父段目标 4096 字符、重叠 200，检索子段 1024 字符、派生重叠 204。命中子段后取父段补上下文。`token_limit=0` 按字符计，`languages=[en]` 不控制回答语言。
- 向量与关键词检索均开启。开发环境的 `application:embedding` 对应 `qwen3.7-text-embedding`，1024 维。文档摘要开启，使用 `application:chat` 对应的 `deepseek-v4.1-flash`，输入最多 120000 字符，输出预算 2048 token。
- 图片增强开启，`dashscope/qwen3.7-flash-2026-07-15` 通常对每张关联图片分别做原文 OCR 和英文描述，每次最多 8192 token，温度 0。Paddle 当时关闭图片块 OCR 和图表识别，应用增强可补充插图内容。单独上传图片可能重复 OCR，少坤决定暂时保留。

逐段生成问题会增加调用成本，整库简介缺少 CLI 自动调度，两项均关闭。音频关闭，Wiki、图谱和结构化提取当时禁止启用。

### 接收与操作追溯

`knowledge_delivery_imports` 模型及未应用迁移已移除，业务库原无此表。完整清单和问题留在交付包，归属进入文档 metadata。`audit_logs` 记录知识库、文档、FAQ、Wiki 和交付接收操作，与业务事务一同提交或回滚，失败追踪需另看处理记录。开发库已应用 0048 配置清理迁移，正式材料的解析质量、召回和吞吐仍待验证。

延伸阅读　[DARPA 交付包接入知识库：开发记录](/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md) · [DARPA 知识库解析配置核查](/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-configuration-audit.md)

[《DARPA 知识库配置说明与决定记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)
