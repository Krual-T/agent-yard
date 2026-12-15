---
type: Research Record
title: DARPA PR 43 前后 37 个工具返回信息完整性审查
description: '我对照了 DARPA 后端 #43 前后全部 37 个工具，发现项目和公告缺正文入口的问题早于重构。修复保留业务 ID 查询方式，为授权正文补齐文档定位，前后端已合入 main 并部署 test。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md
  title: DARPA PR 43 前后 37 个工具返回信息完整性审查（重写前全文）
- resource: "/semantic/entities/projects/darpa/test-deployment-preflight.md"
  title: "DARPA 测试机发布记录"
- resource: "/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md"
  title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
- resource: "conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · owner"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · pr43"
- resource: "git://darpa_backend/0a01dadf91e3ab40d2c52a2dd7b2bbabf5aba240"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · before"
- resource: "git://darpa_backend/d5d80b6c2ed9cb42ca79518c0f3871e6ecd27b3b"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · original-refactor"
- resource: "git://darpa_backend/40a221e4432193b0b7cc248912f51ed5cdff9c69"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · pr-head"
- resource: "git://darpa_backend/034c401b"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · current"
- resource: "git://darpa_backend/d062dcdf868ad42c2cc72fdbcdfbba767dcb3437"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · backend-fix"
- resource: "git://darpa_fullstack/777dc2c5d033e9958835a8e24dfbcffb526ab93c"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · frontend-integration"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · backend-pr46"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23"
  title: "DARPA PR 43 前后 37 个工具返回信息完整性审查 · frontend-pr23"
---

# DARPA PR 43 前后 37 个工具返回信息完整性审查

少坤让我查清后端 #43 将工具返回改成结构化对象后，模型和前端各自少了哪些信息。我对照重构前的 `0a01dadf`、最初重构、PR 最终来源和开发版，逐项检查 37 个工具，并用真实会话中覆盖 19 种工具的 45 条结果复核序列化。

工具原始结果直接返回模型，前端另经字段筛选生成公开对象。聊天最多预览四项，授权详情可以分页读取。评测另存的检索证据主要覆盖三个 DARPA 工具，通用知识库和当时的 Wiki 工具没有同等覆盖。#43 确实移除了公开的 `suggested_path`，模型仍能用它纠正文件命名，少坤确认前端无需展示。其余工具未发现需要补回的同类公开字段。

### 为什么有摘要却打不开正文

少坤指定的 `Assured Autonomy` 项目 `3290` 有一份文档和五条关联公告。旧版和新版都只给文档生成正文入口。项目摘要可能来自业务表，公告摘要也可能来自知识文档，不能统一拿摘要来源定位正文。

我查到项目和其中四条公告都有可用正文，五份文档在 Elasticsearch 共命中 16 条带向量的记录。缺口出在实体卡片和引用转换，无需重建索引。两条同名公告身份不同，其中一条只有四份附件，仍可按公告 ID 找齐。

修复后，后端按线程授权关联已启用、解析完成且未删除的 `program_page/notice_page`，有正文才提供 `document_id` 和前端 `content`。限制到一份附件时，相关实体均不返回正文入口。历史结果保持原样，新调用生效。

### 查询身份与阅读入口分开保留

按少坤确认的调用方式，benchmarking 搜索沿用 `program_nids/notice_ids`，关联查询沿用 `entity_type/entity_id`，阅读使用文档 UUID。会话已绑定唯一知识库，模型结果顶层只返回一次 KB ID。前端用 KB ID 和文档 ID 打开原件，公开对象不会再传给模型。

前端 70 项回归、后端 48 项治理检查和 3 项真实数据库投影测试通过。扩大选测后按少坤要求中止，未完成整批测试和浏览器视觉验收。随后依次合并后端 #46、前端 #23，远端 `main` 的 `005bb554`、`84042136` 与各自验收版 `d062dcdf`、`777dc2c5` 文件差异均为空。两仓已部署 test，后端、常规前端和 demo 通过必要验收。

延伸阅读　[DARPA 37 个工具的公开协议逐项对照](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md) · [DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 10月测试机发布历史](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md) · [DARPA 改后全部工具协议与展示示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)

[《DARPA PR 43 前后 37 个工具返回信息完整性审查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md)
