---
type: Review
title: DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）
description: DATGS 知识库 v2 已迁入 DARPA 分层生成主体，搜索、超量引用提交和跨分页链接三项问题随后修复合入。资料解析、检索控制和维护能力仍有差异，共享实例当晚也尚未部署这三项修复。
tags:
- datgs
- ai4ss
- darpa
- knowledge-base
- review
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md
  title: DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）（重写前全文）
- resource: "https://google.aip.dev/180"
  title: "Google AIP-180的源码、协议与语义兼容区分"
---

# DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）

少坤要确认 DATGS／AI4SS 知识库 v2 保留了多少 DARPA 能力。我对照 DATGS 后端 `02cdac4b`、前端 `e078949f` 和 DARPA `main@2c2317f8`，沿用户操作核查源码、配置、引用、状态和恢复逻辑。审阅时没有调用模型或运行真实研究流程。

### 三个会直接影响使用的问题

- Agent 的 `list_wiki_pages(query=…)` 只搜标题和正文，漏掉别名、摘要和部分 slug，按创建时间排序，还会返回归档页。修复补齐字段、匹配优先级和归档过滤，保留管理浏览。
- 自动生成摘要引用全部有效分块，提交却复用了手工建页的 10,000 条 `chunk_refs` 上限。合法配置 `chunk_tokens=1, overlap_percent=0` 下，约 30 KB 的 10,001 个连续中文字就可能让整批生成结果提交失败。修复覆盖 10,000 和 10,001 块两种情况，继续校验引用归属及版本。
- 双链只在浏览器已加载页面里查找，读者要手动翻目录才能打开后续分页的目标。后端已有按 slug 定位接口，前端补上了按需请求。

三项 P2 经后端 PR1017、前端 PR1393 合入 `develop`。审阅时开发机 5006 的 Gunicorn 和 Celery 仍使用 `108260f7` 单调用版本。随后 5006 重启到含 PR1001 的分层版本，三项修复合入后未再更新共享 5000／5006。

### 已迁入的算法和仍有差异的行为

生成器按 12,000 字符分段，保留引用，提取事实并按 slug 归组，分层合成摘要、逐条撰写。`max_pages=0` 不限页，正数包含固定摘要页。遇同名人工页，DATGS 保留正文并登记 `out_of_date`，DARPA 会让本次生成失败。两端都可能遇到单个候选事实超出上下文，也都缺少稳定的自动双链、实体消歧和冲突裁决。

DARPA 另有 URL 输入、图片及扫描件 OCR、音频转录、取消处理、分块预览和历史回退、逐请求混合检索及重排等能力。DATGS 部分更新会整体替换子配置，并增加研究空间权限、会话和计算成果收藏、原件分析及编辑器。真实资料的检索覆盖、引用完整性、生成质量与恢复效果仍需同批对照。

延伸阅读　[DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [后续三项P2修复、验证和两仓PR普通合入记录](/episodic/2026/11/06/datgs-delivery.md)

[《DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md)
