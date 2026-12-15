---
type: Research Record
title: "DARPA 知识库解析配置核查"
description: "研究记录：DARPA 知识库解析配置核查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-configuration-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# DARPA 知识库解析配置核查

2026-10-08，按汤少坤要求核对已有上传流程与交付 CLI、并发、启用标志、知识库绑定及解析参数。证据来自开发机 `fayu-dev-tsk` 的接入分支 `6ed7d37`、现有前端源码、通过后端原 `.env` 的只读 SQL，以及直接调用生产配置和切分函数的隔离实验。没有修改业务数据库、运行配置或应用代码，没有调用收费模型或提交材料解析任务。

后端目录：`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/darpa-delivery-ingestion`。下文后端路径均相对于此目录。前端位于 `/home/tsk/projects/darpa_fullstack/frontend`。

## 实际配置与绑定

原后端 `.env` 指向的数据库中：有效知识库 0 个、有效文档 0 份；两个永久知识库已删除。此次导入尚未绑定正式目标。这个结果只描述本次配置指向的数据库，不代表其他部署环境。

CLI 必须显式传入 `knowledge_base_id`；每个接收任务以知识库 ID 和名称确定目标知识库，文档、资源绑定、chunks 和 Elasticsearch 记录沿用目标知识库 ID。目标要求为永久文档知识库、Wiki 关闭。项目／公告 ID 是检索过滤字段，不会自动新建知识库。

| 应用配置 | 实读值 |
| --- | --- |
| Embedding | qwen3.7-text-embedding，1024 维，每批 10 段 |
| 默认聊天／摘要模型 | deepseek-v4.1-flash；未设置独立 summary_model |
| VLM | qwen3.7-flash-2026-07-15 |
| 模型请求超时 | 120 秒 |
| 原件大小上限 | 50 MiB |
| 文件存储 | 本地存储 |
| Celery 知识库并发配置 | 普通任务 4，重任务 1 |
| PaddleOCR-VL | endpoint 和凭据已配置；此次仅检查本地准备状态，没有验证远程服务吞吐 |

没有有效知识库，因此 4096／384 等数字来自代码默认值，不能称为某个当前知识库的实存参数。模型角色主要由应用配置解析；`application:embedding` 等 ID 并不代表可以自由选择多个模型供应商。

当前默认解析路由的实际解析器注册与本地依赖检查：

| 文件 | 默认解析器 |
| --- | --- |
| Markdown、TXT、HTML | builtin |
| PDF、PNG | paddleocr_vl |
| DOCX、PPTX、XLSX | anydoc |

`anydoc`、`builtin` 的本地依赖检查通过；`paddleocr_vl` 配置检查通过；`markitdown`、`opendataloader` 已注册但依赖检查不通过。这些结果不替代真实附件解析质量验收。

## 上传与交付 CLI 的关系

上传 API 经 `management/service.py:483` 保存原件、创建文档，投递 `knowledge.document.process`；该 Celery task 调用 `processing_service.process_document`，再投递 postprocess，后者还会投递 profile 生成。CLI 使用协议专属接收逻辑保留材料 UUID、关联与接收版本，随后直接调用相同的 processing/postprocessing 服务。

因此原件解析、Markdown 保存、切分、图片增强、embedding、Elasticsearch 写入和摘要／问题生成共享实现。CLI 没有经过上传 HTTP API，也没有复用完整 Celery 调度：没有队列任务级超时、最多三次自动重试和后续 profile 投递；它记录逐材料失败，由 `process` 再次执行重试。Wiki 在导入前被拒绝。应将交付接收之后的调度入口统一到已有知识库任务编排，继续保留协议接收自身的 UUID 与关系事务。

| 并发层级 | 当前行为 |
| --- | --- |
| CLI 文档处理 | 串行，一次处理一份；同知识库导入命令互斥 |
| Celery | 配置为普通 4、heavy 1；两类 worker 都消费 knowledge_core，实际槽位取决于运行实例数，未验证当前在线 worker 数量 |
| Embedding | 每请求 10 段，文档内各批顺序请求；10 不代表 10 个并发请求 |
| 单文档图片增强 | 当前默认并发 4，OCR 与描述分别调用模型 |
| Parser 信号量 | 进程内上限；Paddle 4、AnyDoc 2 等不能作为跨 worker 总额度 |

`core/celery/worker_cli.py:54` 说明 normal 同时消费 knowledge_core、embedding、wiki、maintenance；heavy 也消费 knowledge_core，并没有形成 PDF 专属队列。`model_factory/model_runtime.py:525` 的 embedding 入口不使用 `_model_slot`；chat/VLM/ASR 的信号量也只在进程／事件循环内生效。增加 worker 会增加全局请求量。

批量导入适合有界并发；建议材料级可配置、默认 4，并对解析服务和模型请求分别限流。这个数是工程建议，未测得远程解析服务吞吐，不能宣称是已验证的最大能力。并发实现需要复用任务调度，并解决同文档重复执行、取消状态及索引同步的竞争。

## 启用状态及并发正确性

- `is_enabled`：chunk 的启用状态，数据库与 Elasticsearch 均有该字段。
- 文档在 PostgreSQL 的字段是 `enable_status`；Elasticsearch 的 `document_enabled` 表示文档是否允许检索，在交付范围同步未完成时设为 false。
- 召回要求 chunk 启用，并排除 `document_enabled=false`；随后回查数据库，检查文档启用／完成、chunk 启用、版本和内容。缺少 document_enabled 的历史记录在 ES 侧允许通过，仍受数据库复核。
- 两个字段分别表示整份文档与单个段落的启用状态。范围同步改变文档开关时，保留单段禁用决定。

以下是源码确认的执行路径，尚未对并发时序做运行复现：

1. `management/repository.py:922` 领取处理只跳过 completed/cancelled，没有拒绝 processing 状态；CLI 的知识库锁也不覆盖 API worker。并发投递同一材料可能再次领取执行。
2. `management/repository.py:580` 的 cancel 只设置 cancelled；在途处理的 `replace_chunks` 没有取消状态／attempt 校验，会再次设置 completed/finalizing。取消不能保证阻止后续写回。
3. `documents/chunks/chunk_service.py:167` 重建索引先读取文档归属，再等待 embedding 后写 ES；若交付关系同步发生在等待期间，后续写入可能恢复旧归属。普通命中回查检查内容版本，未重新判断请求的项目／公告范围。需要统一写入顺序或校验归属版本。
4. `management/repository.py:783` 整文处理删除旧 chunks 并重新创建，人工编辑与单段禁用不能跨重新解析保留；配置变化会触发这一行为。

单段禁用只排除该段的直接召回。父段内容、文档摘要及其他派生产物需要独立处理，不能据此宣称禁用文字已从全部返回内容中消失。

## 已复现的配置问题

### 部分允许的解析器选择不能执行

`management/schemas.py:24` 接受 `mineru / mineru_cloud / paddleocr_vl_cloud / weknora_cloud` 等值；`documents/parsing/parsers.py:1361` 创建的生产 registry 只注册 anydoc、markitdown、opendataloader、builtin，以及已配置的 paddleocr_vl。正式配置模型接受上述四种配置后，调用 registry 均得到 `ParserUnavailableError: requested parser is not registered`。

修正方向：让可选择的解析器与生产 registry 的实际能力一致；仅添加名称不能使对应服务可用。

### 父子切分预览与正式处理不一致

`management/service.py:328` 的预览调用 `split_text_with_diagnostics`；`documents/processing_service.py:81` 正式处理在启用父子切分时调用 `split_parent_child`。

相同文本、同一合法配置（legacy、父段 2048、子段 256）实测：预览 40 段，正式处理 79 个检索子段，内容不同。此为纯函数调用结果，不涉及模拟数据库或模型。

修正方向：预览与正式处理使用同一切分入口，并明确区分父段和参与检索的子段。

### 零重叠配置不能按零执行

`ChunkingConfigInput` 允许 `chunk_overlap=0`，但 `documents/chunks/chunking.py:136` 的 `normalize_config` 将非正数转换为默认 80。合法的零重叠设置在执行前已经改变。

修正方向：零值保留为零；缺省值通过配置模型处理。

## 参数表达及操作后果

- 父子切分默认开启，父段目标 4096 字符、子段 384 字符。`derive_parent_child_configs` 覆盖通用 `chunk_size`，子段重叠固定取 `child_chunk_size // 5`，当前为 76；`chunk_overlap=80` 主要进入父段配置。界面应展示当前模式真正生效的参数。
- `image_processing_config.model_id` 与 `vlm_config.model_id` 重复表达视觉模型。`documents/multimodal.py:214` 以第一项选择实际模型，第二项参与合法性校验。当前运行时只接受一个应用 VLM，重复字段没有形成两路模型选择。应合并或明确只读来源。
- 文档摘要开关属于每份材料的 `DocumentProcessingConfig.summary_enabled`，默认开启；知识库页面的 `profile_config.enabled` 控制知识库简介，不能关闭文档摘要。批量导入关闭简介并不会省去逐文档摘要请求。
- Wiki、图谱、结构化提取仍有参数结构，但公开配置接口限制启用；前端已标注不可启用。它们不属于这次 DARPA 材料接入的可用配置。
- 知识库配置更新会比较实际变化，将受影响文档加入重新处理队列。只更改图片描述语言也会触发文档重新解析／切分／embedding，并非只更新展示。该路径有明确实现，属于操作成本边界。
- 检查了部分配置更新：仅提交 `vlm_config.description_language`，`exclude_unset=True` 保留部分字段，repository 合并已存配置。没有复现“修改语言导致其他设置重置”的问题。

## 验证边界与后续

此次明确任务为核查和解释，以上缺陷尚未修复。默认切分大小是否适合 DARPA 英文正文、表格与长篇附件，需要真实材料和检索样例支持，不能从参数数量或默认值直接判定质量。

复现脚本暂存在 LifeKernel 忽略目录 `tmp/darpa-ingestion-dev/audit_knowledge_config.py` 与 `probe_knowledge_parameters.py`，不包含凭据。数据库连接采用 PostgreSQL `default_transaction_read_only=on` 和 15 秒语句超时。
