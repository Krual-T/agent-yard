---
type: Continuity Handoff
title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
description: 恢复 OKF 检索运行层、LifeKernel 记忆路由和 DATGS 开发者 Wiki 的当前状态
tags: [continuity, lifekernel, wiki, retrieval, datgs, document-validity]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-26T13:51:01+08:00
sources:
  - id: lifekernel-memory-model
    resource: ../../../decisions/lifekernel-memory-model.md
    author: human:tang-shaokun
  - id: wiki-policy
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-policy.md
    author: process:jarvis
  - id: retrieval-contract
    resource: ../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md
    author: process:jarvis
  - id: retrieval-runtime
    resource: ../../../../projects/okf-retrieval/src/okf_retrieval/core.py
    author: process:jarvis
  - id: retrieval-tests
    resource: ../../../../projects/okf-retrieval/tests/test_core.py
    author: process:jarvis
  - id: datgs-wiki-skill
    resource: ../../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md
    author: process:jarvis
  - id: datgs-document-validity-taxonomy
    resource: command://ssh/fayu-dev-tsk/datgs-wiki/0eaac57f55f64bf8339f50fb89abd39d633bf456
    author: process:jarvis
---

# LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki

## 当前状态

LifeKernel 的记忆架构已经简化为三层：当前对话保存临时工作记忆，根 `AGENTS.md` 的“最近”保存容量 5 的 Wiki 热缓存，`wiki/` 是唯一持久记忆层。缓存卡只承担路由；命中后必须读取对应 Wiki 原文。缓存溢出只删除卡片，不删除或移动 Wiki 页面。

`okf-retrieval` 继续作为 profile-independent 的本地检索工具，源码位于 `projects/okf-retrieval/`。权威知识始终是 OKF Markdown 和 Git；SQLite 索引只是可重建运行层。当前 LifeKernel 使用工具默认配置，不再维护 `wiki/.okf-retrieval.yaml`；原配置只索引已经移除的 LifeKernel 专属扩展，已随记忆模型简化删除。

Fayu DATGS Wiki 是供汤少坤和开发智能体使用的独立开发者知识库，不是 DATGS 产品能力。其 `document-validity/` 分类继续使用 `valid`、`invalid`、`needs-review`，判定保存在 `x-datgs.document_validity.verdict`，不复用页面治理 `status`。截至 2026-08-23，Wiki 提交 `0eaac57f55f64bf8339f50fb89abd39d633bf456` 已通过 14 文档、0 错误、0 警告的校验，索引 fresh；该仓库没有远端。

## 已确认决定

- LifeKernel 严格使用 OKF v0.2 页面格式；OKF 只规定文档互操作格式，LifeKernel 自己的目录、权限和缓存规则不冒充 OKF 标准。
- 官方英文 `SPEC.md` 是规范依据；中文翻译／译注只作阅读辅助，不复制进 Wiki 或 `AGENTS.md`。
- `okf-retrieval` 不理解 LifeKernel taxonomy，不自动回写权威知识，也不接 embedding 或外部语义服务。
- 路径明确时直接读取；路径不明确时先查询 L0/L1，再读取候选 L2 原文。检索结果不能替代实时外部查询。
- DATGS 文档有效性证据不足时使用 `needs-review`，关联实现变化后先把原 `valid` 记录转入 `needs-review`，核验源码与测试后再定案。
- 只有汤少坤显式调用 `$maintain-datgs-wiki` 时才批量审阅 DATGS develop merge；LifeKernel 不自动增加远端、数据源或权限。

## 下一步

1. 真实使用中观察高影响漏召回和无关读取；没有证据前不增加 embedding、OpenViking 或常驻服务。
2. 发现或复核 `agent_runtime`、`agent_sessions` 范围内文档时，按 DATGS 文档有效性合同逐条建立记录。
3. 后续单独决定是否为无远端的 DATGS Wiki 增加备份。

## 资料

- [LifeKernel 记忆模型](../../../decisions/lifekernel-memory-model.md)
- [LifeKernel Wiki Policy](../../../../.agents/skills/maintain-continuity/references/wiki-policy.md)
- [Wiki 检索运行层使用契约](../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md)
- [`okf-retrieval` 核心实现](../../../../projects/okf-retrieval/src/okf_retrieval/core.py)
- [`okf-retrieval` 测试](../../../../projects/okf-retrieval/tests/test_core.py)
- [DATGS Wiki 维护 Skill](../../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md)
