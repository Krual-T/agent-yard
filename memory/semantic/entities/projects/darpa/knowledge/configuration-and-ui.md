---
type: Note
title: DARPA 知识库配置、归属与材料界面
description: DARPA 知识库将处理配置、材料归属和文件存储分开管理。开发机与测试机共享数据库和 ES，跨机使用仍需保留完整的对象文件，否则 Agent 连搜索结果的行号都可能无法读取。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md
  title: DARPA 知识库配置、归属与材料界面（重写前全文）
- resource: "/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md"
  title: "DARPA 知识库材料检查界面"
- resource: "/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-ingestion-implementation.md"
  title: "DARPA 交付包接入知识库：开发记录"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "conversation://codex/01a14ad9-eb3d-7081-b9af-fc25d8a1e719"
  title: "DARPA 知识库配置、归属与材料界面 · shared-knowledge-dependencies-20261018"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 知识库配置、归属与材料界面"
---

# DARPA 知识库配置、归属与材料界面

## 建库与检索

每个库创建时独立复制默认 `KnowledgeBaseConfiguration`，名称和说明可改，处理配置只读，无单文档覆盖。选定父段 4096、子段 1024 字符，重叠分别为 200、204，使用 `auto`、`token_limit=0`、`languages=[en]`。Markdown、TXT、HTML 走 builtin，PDF 和受支持图片走 `paddleocr_vl`，Office 走 AnyDoc。启用单文档摘要、向量、关键词、图片 OCR 和英文描述，关闭问题生成、整库简介、ASR、Wiki、graph、extract。Paddle 未开启图片块 OCR 和图表识别，后端增强可补 PDF 插图内容，独立图片可能重复 OCR，少坤决定先保留。

DARPA 专用库隔离普通上传，项目和公告目录从 SQL 文档 metadata 读取直接归属，再查询实体和映射。同一文档可在多个分组复用。ES 在召回前按项目或公告过滤，同时选择取交集。普通 `custom_metadata` 尚未自动传播到范围索引。

## 怎样检查一份材料

列表把正文完成、摘要未完成显示为“处理中”，摘要失败显示“部分失败”。详情可并排看原件和正文，另有分段、材料信息、处理日志。分段按 `parent_chunk_id` 递归，同层按 `chunk_index` 排序，每层每页 30 项，展开再取子项，定位命中时保留祖先。

中英文摘要各自根据正文生成。默认展示中文，存放在原 summary chunk 的 `metadata.summary_zh`，不另建向量。中文失败可单独补做，保留原摘要索引。

## 共享环境为什么还要复制文件

少坤考虑 OSS 持续费用，选择本地存储。数据库保存相对对象路径，切换存储配置不会搬迁旧文件。Agent 阅读正文和计算检索命中行号都要读取解析 Markdown，缺失时可能报 `document.parsed_unavailable`。

测试机首次接收开发机 `data/knowledge/objects/` 的 56,397 个文件，共 8,948,512,516 字节。旧版先放入 `DATA_ROOT_PATH/knowledge_objects`，升级后迁至 `/root/.darpa-deploy/shared/knowledge/objects`。共享库的 56,381 个有效持久资源全部匹配，抽查 PDF、Markdown、图片下载通过。这次复制形成静态快照，后续增删和重解析需另行同步。独立环境还需迁移数据库记录并迁移或重建 ES，也可直接在目标环境导入材料包。

延伸阅读　[DARPA 知识库配置说明与决定记录](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md) · [DARPA 后台任务与 Taskiq 切换](/semantic/entities/projects/darpa/task-queue.md) · [DARPA 本地接收、附件来源和处理进度讨论稿](/semantic/entities/projects/darpa/2026-10-11-local-ingestion-and-progress-proposal.md) · [DARPA 摘要内容质量核查](/semantic/entities/projects/darpa/knowledge/summary-quality.md)

[《DARPA 知识库配置、归属与材料界面》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md)
