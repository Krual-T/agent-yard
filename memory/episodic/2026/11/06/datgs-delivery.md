---
type: Note
title: DATGS 知识库 v2：11月6日交付与后续部署故障
description: DATGS 知识库 v2 首次交付打通了原件分析、成果收藏和 Wiki 来源追溯。共享部署先后暴露出 ES 磁盘水位、配置与代码不同步、共享数据库迁移超前等问题，后续流水线恢复，三项 P2 修复也随 main 部署到开发机。
tags:
- datgs
- knowledge-base
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
  title: DATGS 知识库 v2：11月6日交付与后续部署故障（重写前全文）
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6"
  title: "本人说明原本就应使用云端ES，先前双方沟通未清楚"
- resource: "conversation://codex/01a1b649-1004-7520-8f38-c0961c63fe9b"
  title: "本人授权合入PR998与1001，核验流水线239和240及共享数据库迁移缺失"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1017"
  title: "五字段Wiki检索、生成引用容量与配置更新修复，核验已普通合并develop"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1393"
  title: "未加载分页中的Wiki链接定位，核验已普通合并develop"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_026bd1bb129658d27e4eb811b12132a8&position=4962"
  title: "潘孝权私聊反馈ENV部署失败并怀疑分支未合"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12124"
  title: "陈泽在箴研与知识库开发小组反馈ES认证配置与部署失败"
- resource: "git://lifekernel/aaf5d82758f4107231015e9a6c40104963a0b322/wiki/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · original-knowledge-v2-record"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/992"
  title: "后端 PR 992"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1366"
  title: "前端 PR 1366"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · PR 998"
- resource: "https://www.elastic.co/docs/troubleshoot/elasticsearch/red-yellow-cluster-status"
  title: "Elastic官方排障说明"
- resource: "https://help.aliyun.com/zh/es/user-guide/configure-a-public-or-private-network-access-whitelist"
  title: "阿里云白名单配置说明"
- resource: "https://docs.pydantic.dev/latest/concepts/pydantic_settings/#dotenv-env-support"
  title: "Pydantic 配置文档"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001"
  title: "1001：DARPA分层Wiki生成器"
- resource: "http://localhost:5000/login?redirect=%2Fai4ss"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · AI4SS"
- resource: "conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225"
  title: "询问是否需要为 LifeKernel Wiki 增加向量与混合检索"
- resource: "https://www.sqlite.org/fts5.html#the_bm25_function"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · sqlite-fts5-bm25"
- resource: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · reciprocal-rank-fusion"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · wiki-policy"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md#查"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · retrieval-contract"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · retrieval-runtime"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/scripts/wiki_sync_hook.py"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · wiki-sync-hook"
- resource: "conversation://codex/01a152a8-efcb-76e1-8df7-2dfe2ef8335d"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · wiki-sync-hook-request"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_core.py"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · retrieval-tests"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_cli.py"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · retrieval-cli-tests"
- resource: "https://github.com/VectifyAI/OpenKB/tree/ff54396e575ee6feb0113b631a34caa082b441cc"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · openkb-source-review"
- resource: "https://github.com/VectifyAI/PageIndex/tree/5189cf28928a2fad903eff7315b2df4f102074ad"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · pageindex-source-review"
- resource: "https://github.com/VectifyAI/PageIndex-OSS-Benchmark/tree/ad4c0b92970a6f4801f09ff2e647389e8f5874fa"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障 · pageindex-oss-benchmark"
- resource: "conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7"
  title: "本人要求"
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

延伸阅读　[DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) · [AI4SS 对话、搜索与运行问题](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)

[《DATGS 知识库 v2：11月6日交付与后续部署故障》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md)
