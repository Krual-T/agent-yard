---
type: Research Record
title: Benchmarking 代码结构与接口设计
description: 对标镜鉴基本版把知识范围固定在会话中，通过搜索、关联展开和按行阅读原文支持有来源的项目比较。前后端代码已合入开发分支，真实模型两轮试验仍出现超出原文的判断，当时尚未部署或迁移历史会话。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md
  title: Benchmarking 代码结构与接口设计（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-code-design-20261014.md"
  title: "Benchmarking 代码结构与接口设计 · original-research-record"
---

# Benchmarking 代码结构与接口设计

## 从项目发现到原文核实

对标镜鉴基本版让模型使用真实项目、公告和文档 ID。典型做法是用 `search_knowledge` 找到候选项目，沿 `list_related` 展开公告正文和附件，再用 `read_document` 核实指标、时间和比较条件。这三个名称属于基本版接口。知识库负责提供可读材料及其关系，主助手和 Skill 负责区分项目目标、交付要求与实际成果。

应用在新建 Thread 时注入固定单库范围，默认关闭联网，前端隐藏知识库选择器。更新省略范围时沿用原值，显式传 `null` 或换库会被拒绝。服务层授权后，仓储在行锁内重新计算配置，结果有差异就整体取消更新。后续对话和恢复继续使用已保存的范围并重新验权，调整默认库只影响新会话。当时知识库 Agent 要求 `ACTIVE SUPER_ADMIN`。

## 三个接口的关键取舍

- 搜索接受同一需求的 1–5 种表达，第一条用于统一重排。默认 `hybrid`，先召回、重排、合并并截取 `top_k`，再按文档首次出现顺序分组。`limit` 默认 10、范围 1–20，统计命中项。预览最多 1000 字符，按真实命中坐标给出原文行号。模式不可用时返回错误和可选模式，交给模型调整。
- 阅读直接打开唯一有效的 `parsed.md`，避免父子片段覆盖和相邻重叠打乱原文。`line_offset` 从 0 开始计跳过行数，显示行号从 1 开始，默认读 2000 行，最多 5000 行，按 `next_line_offset` 续读。片段停用影响召回，文档启停决定全文可读性。
- 关联查询分别列出直接关系与经公告到达的项目，同一文档同时标记项目和公告不会自动建立两者的映射。各组去重后独立分页，摘要最多 400 字符并标注出处。关系、计数和摘要取自同一只读快照。当时正式库约有 1.4 万份可读材料，每次查询会扫描授权集合的元数据，正式规模延迟尚未测量。

## 基本版交付与局限

前后端已合入各自的 `develop`，后端主实现通过 44 项治理检查和 1390 项业务测试，前端通过 12 项会话与来源测试及生产构建。尚未做浏览器交互验收。发布前还需查清旧助手标识在 Thread、checkpoint 和未完成调用中的存量，验证迁移后的会话续接与等待输入恢复。

V4 Pro 思考模型用四份英文原文摘录完成两轮调用，耗时 97.36 秒和 71.60 秒，13 个来源链接保持正确。它仍从交付要求推断成熟度，把聚焦推理写成排除训练，并补写原文未提的计算机制。分析质量未通过验收，正式全库召回、向量质量及非空关联资料也未覆盖。基本版随后改用普通 Pro，缺少该配置的质量验收结果。

延伸阅读　[Benchmarking 基本版：模块与工具改动方案](/semantic/entities/projects/darpa/benchmarking-mvp-plan-20261014.md) · [Benchmarking：应用策略与知识库工具现状](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md) · [Benchmarking 检索工具：字段取舍与实现参照](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)

[《Benchmarking 代码结构与接口设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md)
