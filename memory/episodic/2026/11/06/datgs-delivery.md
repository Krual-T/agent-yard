---
type: Note
title: DATGS 知识库 v2：11月6日交付与后续部署故障
description: DATGS 知识库 v2 首次交付打通了原件分析、成果收藏和 Wiki 来源追溯。共享部署先后暴露出 ES 磁盘水位、配置与代码不同步、共享数据库迁移超前等问题，后续流水线恢复，三项 P2 修复也随 main 部署到开发机。
tags:
- datgs
- knowledge-base
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
  title: DATGS 知识库 v2：11月6日交付与后续部署故障（重写前全文）
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
---

# DATGS 知识库 v2：11月6日交付与后续部署故障

### 首次交付验证了什么

后端 PR992、前端 PR1366 合入 `develop` 后，我更新了开发机 5000／5006。迁移 `20261106_0003` 建立 14 张表。少坤说明当时 AI4SS 尚无使用者，发布要保护旧 DATGS 客户端的登录、ALGORAG／QT、写作、审验、会话和工具。旧资料未实际迁入。兼容性定向检查通过 62 项，另有 5 项运行时失败在原分支同样复现。

独立实例中，Agent 读取人工水华 CSV 和方法说明，用 Python 算出 A 站逐日 12%、16%、21%，B 站 5%、7%、9%，六行复算一致。收藏后自动生成 Wiki，下载的输入、脚本和结果与执行文件逐字节一致。一次正式成果发布因模型漏写扩展名失败。14 项浏览器测试使用接口替身，连接部署后端的点击验收受插件异常阻塞。旧界面样式变化则源于体验构建漏设 `NEXT_PUBLIC_CUSTOM=ai4ss`，修正后已核对实际脚本。

### “解析失败”发生在哪一步

《太湖蓝藻智能感知与预报预警-总体服务方案.docx》已提取 33 块。新建单节点 ES 所在系统盘使用率 90.3%，超过 90% 高水位，主分片无法分配，索引写入失败被界面归入解析失败。少坤说明原本就应使用云端 ES，先前我们没说清楚。我停掉本机实例，切到 `algorag-22m`，验证实际写入和查询后重试原任务。33 块全部就绪，生成 10 页 Wiki，关键词和向量检索各命中 12 块。

### 共享部署为何连续失败

测试机与开发机共用数据库和任务队列。同步 Basic Auth 配置后，流水线拉回尚未包含 PR998 的代码，严格配置校验拒绝两个新字段。合入 PR998 和分层生成器 PR1001 后，流水线 239、240 又因数据库 `20261107_0001` 超前于代码 `20261106_0003` 停止。新增 8 列已有业务数据，我保留了版本检查和数据。陈泽触发的 241、242 随后成功，原迁移如何恢复仍不清楚。

后端 PR1017、前端 PR1393 又补齐五字段 Wiki 搜索与稳定分页、自动生成超过 10,000 条分块引用的保存、未加载分页的链接定位。后端 71 个独立用例和前端 25 项定向回归通过，修复随 `main` 部署到开发机 5000／5006，测试机运行版本未复验。

[对话《少坤说明原本就应使用云端ES，先前双方沟通未清楚》](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6) · [对话《少坤授权合入PR998与1001，核验流水线239和240及共享数据库迁移缺失》](conversation://codex/01a1b649-1004-7520-8f38-c0961c63fe9b)

延伸阅读　[DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) · [AI4SS 对话、搜索与运行问题](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)

[《DATGS 知识库 v2：11月6日交付与后续部署故障》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md)
