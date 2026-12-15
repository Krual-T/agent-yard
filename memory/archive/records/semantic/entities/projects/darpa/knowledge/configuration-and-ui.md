---
type: Note
title: "DARPA 知识库配置、归属与材料界面"
description: "配置复制、metadata 权威位置、范围过滤与材料浏览"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:14+08:00"
sources:
  - id: knowledge-directory-history-20261019
    resource: command://ssh/fayu-dev-tsk/2026-10-19-knowledge-directory-history
    author: system:jarvis
  - id: test-server-object-transfer-20261018
    resource: command://ssh/darpa-test/2026-10-18-knowledge-objects-transfer
    author: system:jarvis
  - id: shared-knowledge-dependencies-20261018
    resource: conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719
    author: human:tang-shaokun
  - id: knowledge-storage-code-inspection-20261018
    resource: command://ssh/fayu-dev-tsk/2026-10-18-knowledge-storage-inspection
    author: system:jarvis
  - id: knowledge-file-consumers-20261018
    resource: command://ssh/fayu-dev-tsk/2026-10-18-knowledge-file-consumers
    author: system:jarvis
  - id: local-ingestion-progress-proposal
    resource: /semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md
    author: system:jarvis
  - id: knowledge-inspection-ui
    resource: /semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md
    author: system:jarvis
  - id: knowledge-base-config-decisions
    resource: /semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md
    author: system:jarvis
  - id: ingestion-implementation
    resource: /episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 知识库配置、归属与材料界面

## 配置与数据归属

截至 2026-10-12 的已确认设计：创建知识库时独立复制统一默认 `KnowledgeBaseConfiguration`，保存到已有配置列；处理配置只读，不提供配置修改 API 或单文档覆盖，名称和说明可编辑。摘要开关为 `indexing_strategy.summary_enabled`，默认开启。[配置决定](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)

已批准父段 4096／子段 1024 字符、父重叠 200／子派生 204、auto、`token_limit=0`、`languages=[en]`；这是选定参数，未声称实测最优。Markdown/TXT/HTML 使用 builtin，PDF／受支持图片使用 paddleocr_vl，Word/PPT/Excel 使用 AnyDoc。图片增强、英文描述、重复 OCR 保留；单文档摘要、向量及关键词开启；问题生成、整库简介、ASR/Wiki/graph/extract 关闭，FAQ 配置为空。早期串行直接调用和材料并发 1 已被[后台队列](/semantic/entities/projects/darpa/task-queue.md)替代。

DARPA 专用库隔离普通上传、项目公告目录、检索条件和两张 Excel 模板规则，共享解析、图片、索引与摘要。目录从 SQL 文档 metadata 读取直接归属，再查项目、公告及映射表；同一文档可出现在多个分组，复用 document_id。ES 只传播已实现的 DARPA 归属字段，项目／公告范围在召回前过滤，同时选择时取交集。

每库自定义属性、SQL JSONB 权威、允许过滤的属性向 ES 传播、数值／日期映射与更新同步属于后续讨论；通用属性传播尚未实施。现有 `custom_metadata` 并不会自动进入 DARPA 范围索引。[metadata 讨论](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md#2-文档-metadata向量过滤与关系数据库)

## 材料浏览和摘要

知识库是独立一级界面，详情不显示平台侧栏或其他库；保留登录和管理员权限。列表以材料、综合状态为主，类型标签跟标题，原件大小放详情；正文完成但摘要处理中显示“处理中”，摘要失败为“部分失败”。

详情四页签为内容／分段／材料信息／处理日志，可并排看原件和正文；摘要默认中文、可切换原文。父子块按 `parent_chunk_id` 递归、同层按 `chunk_index` 排序，展示“完整上下文”和“检索片段”，命中定位保留祖先；历史批次日志继续可查。10 月 11 日已修复每层每页 30 项的真实分页、展开请求子项和刷新等待，早期“前端一次取全库再分页”已被替代。

中文摘要保存在原 summary chunk 的 `metadata.summary_zh`（status/content/error_message），不增加 chunk 或向量；两个版本分别基于同一正文，中文失败仅补中文并保留原摘要索引。真实 HTTP、父关联与检索检查通过，浏览器完整交互尚未验收。内容质量另见[摘要核查](/semantic/entities/projects/darpa/knowledge/summary-quality.md)。

## 文件与延后事项

2026-10-18，汤少坤明确：DARPA 的数据库和 ES 已经共享，当前只有开发机本地文件未共享。本次跨机器使用讨论的范围是知识库文件存储；同一共享环境无需复制数据库或 ES。[本人说明](conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719)

同日，汤少坤因 OSS 持续使用费用而倾向保留本地存储，并选择将开发机知识库文件复制为压缩包，在 DARPA 部署服务器配置对应的存储位置解压，复用已共享的数据库和 ES。随后本人明确授权配置测试机的双端 SSH 密钥、登记新设备，并由开发机直接打包传输。[本人反馈与授权](conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719)

开发机当前知识库文件目录为后端的 `data/knowledge/objects`，数据库保留相对对象路径。2026-10-18 实读 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`（`4bb3aa9c`）：`KnowledgeStorage` 已统一文件读写；`remote_storage.py` 包含 MinIO、S3、OSS 等适配器，但 `build_system_knowledge_storage` 当前只选择本地存储或 MinIO。系统按部署配置选择同一存储实例，切换配置不会自动迁移历史文件；迁移应保留数据库引用的对象键，并覆盖原件、解析正文及图片资源。[代码核查](command://ssh/fayu-dev-tsk/2026-10-18-knowledge-storage-inspection)

同日核查 `develop`（`ba936aaf`）的文件消费者：上传与 URL 导入保存原件，文档处理读取原件并保存解析后的 Markdown、图片和附件；图片增强读取图片字节，资源接口提供文件内容，删除和重新解析清理对应旧对象。Agent 的 `read_document` 通过 `load_parsed_text` 读取保存的 Markdown；Agent 搜索在召回后也通过 `_reading_locations` 读取命中文档的 Markdown，以计算命中位置的行号。文件缺失时，这两条 Agent 路径可能返回 `document.parsed_unavailable`，即使数据库和 ES 正常也会影响使用。该结论来自调用链核查，未执行故障注入。[文件用途核查](command://ssh/fayu-dev-tsk/2026-10-18-knowledge-file-consumers)

2026-10-18 已完成测试服复制，设备身份与双端 SSH 入口见[设备记录](/semantic/entities/infrastructure/devices-and-access.md)。从开发机后端 `develop`（`ba936aaf`）的 `data/knowledge/objects/` 流式压缩，经服务器内网直接发送到 `darpa-test`，排除空的 `.staging` 临时目录。共复制 56,397 个文件，内容 8,948,512,516 字节，压缩包 7,830,877,701 字节。[复制与验证](command://ssh/darpa-test/2026-10-18-knowledge-objects-transfer)

| 目标用途 | 测试服路径 |
| --- | --- |
| 保留的压缩包 | `/root/.darpa-deploy/incoming/knowledge-objects-20261018/data-knowledge-objects.tar.gz` |
| 文件清单与部署说明 | 同目录的 `source-manifest.json`、`README.md` |
| 当前服务实际读取的文件目录 | `/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z/data_base/knowledge_objects` |

2026-10-19 回查开发机后端 Git：目录变更来自 `71f14169566366534d683a172ab5dbf35370fca8`，提交时间为 2026-09-25 17:51:13（北京时间），说明为 `refactor(knowledge): 按模块组织源码和测试并统一模型配置`。该提交新增 `KNOWLEDGE_ROOT_PATH`，默认值为项目下的 `data/knowledge`，将对象子目录默认值从 `knowledge_objects` 改为 `objects`，知识库运行时开始使用独立的知识文件根目录。2026-10-18 14:35:10，后端 `83686719` 将 PR #32 合入 `main`，包含这项变更。[提交与运行代码核查](command://ssh/fayu-dev-tsk/2026-10-19-knowledge-directory-history)

10 月 18 日上午复制时，测试服仍运行 10 月 13 日部署的 `319b7f70f2a8-20261013T011829Z`，使用 `DATA_ROOT_PATH/knowledge_objects`，默认路径与开发代码不同。文件先在临时目录解压并核对，再放到该运行版本实际读取的位置，使当时的服务能够使用；目标服务以 `root` 读取，文件权限保留。压缩包内部仍为 `data/knowledge/objects/`，并为后续新版部署保留。此次复制已适配当时运行的服务，后续升级需要按新版本的实际配置衔接现有文件。[复制任务原文](conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719) [运行配置核验](command://ssh/darpa-test/2026-10-18-knowledge-objects-transfer)

当次验证：源文件在传输前后无新增、缺失或变化；解压后的文件路径、大小和权限全部匹配。共享数据库中 56,381 个有效持久资源全部存在且大小正确；测试服健康接口返回 200，抽样原始 PDF、解析 Markdown、图片下载均返回 200，响应字节与对应文件一致。本次形成文件快照，后续新增、删除或重新解析不会自动同步。[验证结果](command://ssh/darpa-test/2026-10-18-knowledge-objects-transfer)

向数据库和 ES 均独立的另一套环境迁移成果时，才需要同时迁移文件和对应数据库记录，并迁移或重建 ES 索引，当前没有一键成果迁移工具。将材料压缩包送到目标后端环境执行导入可以直接使用目标环境的数据库、存储和 ES。脚本运行位置与数据库配置位置独立。

本人询问应用图片增强与 Paddle 能力是否重叠。实读代码：Paddle 请求关闭 `useOcrForImageBlock` 和 `useChartRecognition`；后端图片增强对可关联图片各执行一次 VLM OCR 和描述，由同一个 enabled 控制，没有复用 Paddle OCR 结果的跳过判断。单独图片经 Paddle 解析后还保留原图，存在再次OCR路径；PDF插图可补充未解析的图片内容。本人明确“重复ocr先不管”，本轮保留。结构化提取指业务字段/实体/关系提取，当前配置校验禁止开启。

项目在研／非在研和公告状态细节曾由本人暂缓；页面上线不等于该状态已完整入库。实现与验证集中于[材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md)、[配置实现](/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md)。
