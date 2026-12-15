---
type: Research Record
title: Benchmarking 基本版：模块与工具改动方案
description: DARPA「对标镜鉴」基本版接入专属会话和固定知识库，复用搜索、阅读与来源详情页，新增双向关联查询。基本代码已实现，两轮真实模型试验暴露出目标与成熟度混淆等问题，分析质量未通过验收，当时尚未部署或迁移历史会话。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-mvp-plan-20261014.md
  title: Benchmarking 基本版：模块与工具改动方案（重写前全文）
- resource: "/semantic/entities/projects/darpa-dev-environment.md"
  title: "DARPA 开发机前后端联调环境"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-mvp-plan-20261014.md"
  title: "Benchmarking 基本版：模块与工具改动方案 · original-research-record"
---

# Benchmarking 基本版：模块与工具改动方案

少坤希望先搭起能实际问答的基本版，再根据失败案例优化。用户从“对标镜鉴”进入 `benchmarking/default`，即使不知道项目名，也能从技术现象出发寻找候选，补充附件后继续比较，按需取得带来源的回答或 Markdown 报告。首版由主助手完成分析，沿用 Sessions 的历史、取消、重试和多轮对话能力，访问限于已有权限的活跃超级管理员。

## 从问题走到原文

`search_knowledge` 按内容找候选，把片段按文档归组，项目和公告各展示一次标题与摘要。要找齐 OPTIMA 这类项目的公告附件，用新增的 `list_related` 从项目展开公告，再从公告找正文、FAQ 等附件，也能从 FAQ 反查公告和项目。所有关系、摘要和计数都经过会话授权范围过滤。

`read_document` 按行读取文档绑定的 `parsed.md`，核对命中段落的上下文。回答用工具返回的标题和 `source_url` 生成 Markdown 链接，聊天页可打开知识库详情并定位片段。链接指向当时可访问的内容，没有历史快照或自动语义校验，验收还要逐项检查原文能否支持相邻结论。

## 会话如何保持一致

应用通过纯函数 `resolve_config` 处理默认值和固定限制，Sessions 负责校验、授权和保存。新会话固定正式 DARPA 单库，前端隐藏选库入口，传入不同范围或 `null` 会冲突。联网开关 `use_search` 默认关闭，用户可开启。续聊和恢复沿用已存配置，即使应用后来换库，旧会话也保留原范围。更新时仓储在行锁内重新计算，结果与服务层已授权配置一致才保存。

通用测试和人物主助手同步改名为 `test/default`、`persona/default`，人物会话仍强制联网。基本版复用 SQL 关系、检索索引和文件存储，无需新增业务表或重建 ES。

四份官方英文摘录上的两轮节能与图像推理问答跑通了 Skill、阅读和来源链接，但模型仍把目标当作实际成熟度，扩大限定词含义，还补写了缺乏依据的机制。全库检索、真实关联材料和更多场景仍待验证，旧 Thread、检查点及在途调用也尚未迁移。

延伸阅读　[Benchmarking：应用策略与知识库工具现状](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md) · [Benchmarking 代码结构与接口设计](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md) · [Benchmarking 能力核查与真实材料走查](/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md) · [Benchmarking 检索工具：字段取舍与实现参照](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)

[《Benchmarking 基本版：模块与工具改动方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-mvp-plan-20261014.md)
