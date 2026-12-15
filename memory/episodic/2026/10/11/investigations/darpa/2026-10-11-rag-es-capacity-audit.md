---
type: Research Record
title: RAG 共享 ES 向量容量排查
description: 共享 ES 中的 RAG 有 2,681,133 条向量，主要占用来自数百个知识库的业务数据。排查发现 PDF 分段长度被覆盖、已删除对象仍留有 23,508 条向量，另有 48 条向量留在当前目标索引之外。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md
  title: RAG 共享 ES 向量容量排查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-11-rag-es-capacity-audit.md"
  title: "RAG 共享 ES 向量容量排查 · original-research-record"
---

# RAG 共享 ES 向量容量排查

## 先弄清向量属于谁

DARPA 因共享 ES 满额暂停后，我按少坤要求检查了 RAG。一个物理索引可以承载多个知识库，按 `kb_id` 聚合后，全部 767 个知识库都能在 `fayurag-dev` 找到。RAG 共 2,681,133 条向量，约占共享应用向量数的 94.44%，绝大多数已采用 1024 维 int8 量化。

数据库累计分段数有时与 ES 相差很大。例如“欧洲大科学资料”数据库记了 230,758 条，ES 实有 144,607 条。“中美 AI 合作论文数据库”的一个约 161 MB 的 CSV 就生成了 127,920 条向量，抽取 200 条的长度中位数为 1,688.5 字符，没有短于 200 字符的分段。大型输入本身就会占用相当容量。

## PDF 为什么会切得这么碎

开发副本 `2c69898` 的 MinerU 和 PaddleOCR 分支都把 `chunk_token_num` 改成 0，再传给 `naive_merge`。这样会覆盖知识库设置，非空解析块通常各自生成一个向量。《资本论》三卷共 14,972 个正文块，取到的 200 条里有 189 条不足 100 字符，中位数仅 27 字符。样本未经随机抽取，线上运行目录又无权读取，实际部署版本和全库可节省的容量仍需核实。

追溯提交发现，MinerU 的置零由 RyJ 在 `5aa4861` 引入，王岚鑫在 `c2d4874` 重构时保留，后来又在 `6290fe8` 加入 PaddleOCR 的置零。提交说明没写设计原因。修复需要让配置实际参与合并，保留页码与定位，用真实检索任务比较质量，已有向量还要重建。

## 删除和迁移留下了多少数据

40 组已删除对象仍有 23,508 条向量，占 RAG 的 0.88%，其中一个已删除的 Excel 文件就有 18,000 条。代码允许 ES 清理失败后继续软删除，历史请求日志尚缺。已知残留理论上约占 25.7 MB，清掉后仍需评估扩容。

解析别名后，只有 3 个库共 48 条向量留在当前目标之外。许多沿用旧名称的索引仍承载共享数据，部分图谱记录也按设计停用。此次只做排查，未删数据或调整配额。

[《RAG 共享 ES 向量容量排查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md)
