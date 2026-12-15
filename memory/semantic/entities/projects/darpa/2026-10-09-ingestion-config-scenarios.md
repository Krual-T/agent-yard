---
type: Research Record
title: DARPA 导入配置、解析风险与前端场景梳理
description: DARPA 导入排查应沿原件、解析正文、图片、分段、索引和摘要逐步定位，尤其要分清任务执行成功、正文可检索和内容准确。开发分支后来补齐了诊断、历史处理记录、资源对照和范围检索，图片失败隔离、可靠原页码及并发竞争仍未解决。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-09-ingestion-config-scenarios.md
  title: DARPA 导入配置、解析风险与前端场景梳理（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-ingestion-config-scenarios.md"
  title: "DARPA 导入配置、解析风险与前端场景梳理 · original-research-record"
---

# DARPA 导入配置、解析风险与前端场景梳理

### 搜不到一条已知事实时怎样查

先看交付原件和归属，再对照 `parsed.md`，检查数字、单位、表格、脚注和阅读顺序。Paddle 会核对任务和页数，主流程也拒绝空正文，逐页内容仍可能出错。用原句或编号做关键词试搜，再比较语义和混合检索，查看实际命中的子段、返回的父段及项目或公告过滤范围。摘要和图片描述要标明生成类型，原文证据另看。

项目、公告和材料类型由交付关系写入 `program_nids`、`notice_ids`、`document_type`，再传到分段和 Elasticsearch。填进 `custom_metadata` 的项目 ID 不参与这条过滤链。归属更正应同步三处，正文不变可省去 OCR 和向量重算。网页业务归属编辑和统一导入入口当时尚未实现。

### 哪些失败会影响检索

图片增强发生在正文分段之后、建索引之前。单图读取、OCR 或描述异常可能中断整份材料，未关联图片则可能被跳过。该版本限制 1000 张、单图 16 MiB、合计 64 MiB。扫描件依赖图像识别时，要进一步检查正文是否缺失。图片独立重试和失败隔离仍未实现。

摘要在正文索引之后生成。输入按顺序拼接重叠子段和图片文字，截取前 120000 字符，末尾图片信息可能被舍弃。CLI 报 `postprocess_failed` 时正文可能已可检索，可续跑后处理。摘要尚无独立处理阶段。

### 管理界面与运行调度

开发分支后来复用 `knowledge_processing_spans` 展示历史尝试、耗时和诊断，补齐原件与结果对照、文档及分段 metadata、范围试搜和只读配置，清除了上传端旧 `processing_config`。可靠原页码仍有缺口。文档和分段的启用开关控制是否参与检索，内容质量需对照原件判断。

CLI 串行处理文档，失败后继续下一份，续跑跳过已完成材料。图片默认并发 4，向量每请求 10 段。CLI 库级锁未覆盖网页和 worker 的全部操作，领取、取消及索引写入仍可能竞争，导入期间应避免从网页同时重处理同批材料。此次核查基于开发代码和合成样本，正式交付材料尚未验收。

延伸阅读　[DARPA 知识库材料检查界面](/semantic/entities/projects/darpa/2026-10-09-knowledge-inspection-ui.md) · [DARPA 知识库配置说明与决定记录](/semantic/entities/projects/darpa/2026-10-08-knowledge-base-config-decisions.md)

[《DARPA 导入配置、解析风险与前端场景梳理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-09-ingestion-config-scenarios.md)
