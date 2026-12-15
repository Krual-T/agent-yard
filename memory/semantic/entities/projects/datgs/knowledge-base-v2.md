---
type: Project Note
title: DATGS 知识库 v2
description: DATGS 知识库 v2 让 AI4SS 同一空间的项目共享原件、研究成果和 Wiki。少坤接手社科知识构建与解析质量，陈泽负责检索、推理和索引进度显示，跨文献关联仍是构建方案的重要考验。
tags:
- work
- datgs
- knowledge-base
- wiki
- ontology
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2.md
  title: DATGS 知识库 v2（重写前全文）
- resource: "/episodic/2026/11/06/datgs-delivery.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md"
  title: "DATGS 知识库 v2：11月设计讨论与判断依据"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/early-proposals-and-references.md"
  title: "DATGS 知识库 v2：早期提案与外部参考"
- resource: "/semantic/entities/projects/datgs/development-workflow.md"
  title: "DATGS 开发分支与交付约定"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md"
  title: "AI4SS 对话、搜索与运行问题"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md"
  title: "AI4SS知识库用例的API、Service与Repository设计"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8065"
  title: "11月24日00:17陈泽提出交接AI4SS知识网络，00:20汤少坤回应没问题"
- resource: "https://lawftech.feishu.cn/minutes/obcne67e27gd7z37s71d49nw"
  title: "11月24日10:29—10:45两人会议；读取10:31:30开始的完整13分50秒录制逐字稿"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8071"
  title: "11月24日10:24本人发送社科知识组织的六类目录提案"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8074"
  title: "11月24日10:46陈泽回复上传与Wiki索引状态截图，说明这项由他处理并合PR"
- resource: "conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72"
  title: "本人要求更新最新代码、追查PaddleOCR遗漏，并规划DARPA解析逻辑1:1迁入DATGS"
- resource: "http://localhost:5000/login?redirect=%2Fai4ss"
  title: "共享 AI4SS"
---

# DATGS 知识库 v2

## 研究成果怎样回到空间

研究者在“资料”上传原格式文件，系统保留原件及来源，由 Celery 解析、分块、建立索引并生成 Wiki。项目 Agent 可按空间和会话权限在 Sandbox 用 Python/R 分析原件，保留输入、脚本和结果。对话选段、笔记和生成文件经收藏进入“知识素材”，也可明确委托 Agent 整理 Wiki。后台更新保护人工正文，编辑检查版本并保留历史。

少坤上传的太湖蓝藻总体服务方案曾在索引阶段失败，开发机切到云端 `algorag-22m` 后得到 33 个可检索分块和 10 个 Wiki 页面。真实样例还验证了原件分析、成果收藏、计算来源和历史下载。主体交付时，连接部署后端的浏览器点击验收受阻，正式 Artifact 发布仍有未通过项。当时少坤说明 AI4SS 尚无使用者，兼容工作优先照顾旧 DATGS 客户端。

## 社科知识怎样组织

少坤与陈泽交接时决定先做社科 Skill。少坤负责梳理构建流程，处理关键实体漏抽、中英文名称混用、卡片内容混乱，厘清文档 profile、Wiki 摘要和卡片摘要各自的用途，并检查 CSV、Excel 等格式。两入口共用的 DARPA 解析迁入随后已合入 `develop`，当时开发服务仍运行合入前版本。

少坤提出六类目录，分别是 `sources/` 原始资料、`concepts/` 概念、`theories/` 理论、`methods/` 方法与数据、`claims/` 论断、`debates/` 争鸣与研究缺口。重点是保留概念的不同定义和操作化方式，让论断带上样本、地区、年份与证据条件，再从矛盾中识别研究缺口。六类目录及字段尚未逐项定案。

陈泽负责知识推理、Wiki 索引和上传进度显示，计划并行召回文本块、文档 profile 与 Wiki 卡片，再做混合检索和配额分配。构建当时保留 MapReduce，考虑的是长文覆盖与稳定性。少坤比较样例后发现，Agent 和 MapReduce 都没把三个文件联系起来，提出让 Agent 读取全局 Wiki。两人讨论后的计划是先用同组社科长文比较质量与成本，再定抽取规则和摘要分工。构建方式是否替换、完整数据库支持范围都还没定。

[对话《少坤要求更新最新代码、追查PaddleOCR遗漏，并规划DARPA解析逻辑1:1迁入DATGS》](conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72) · [飞书消息《11月24日10:46陈泽回复上传与Wiki索引状态截图，说明这项由他处理并合PR》](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8074)

延伸阅读　[DARPA 解析流程迁入 DATGS 的技术设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [AI4SS 知识库数据库设计与 DARPA、WeKnora 对照](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md)

[《DATGS 知识库 v2》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2.md)

[从解析、检索和 Wiki 生成结果判断该重试哪一步](/semantic/methods/ingestion-recovery.md)
