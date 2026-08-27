---
type: Continuity Handoff
title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
description: 恢复 OKF 检索运行层、LifeKernel 记忆路由和 DATGS 开发者 Wiki 的当前状态
tags: [continuity, lifekernel, wiki, retrieval, datgs, document-validity]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T10:36:27+08:00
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
  - id: retrieval-cli-tests
    resource: ../../../../projects/okf-retrieval/tests/test_cli.py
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

2026 年 8 月 27 日的冷启动实测显示，带明确人物、项目或主题词的查询约 0.2–0.3 秒且目标页面稳定排在 top1；口语改写较大、代词较多时仍可能漏召回或误选，需要结合热缓存、`wiki/index.md` 或 `rg` 回退。日常查询现统一使用 `--limit 3 --format text` 先选页，只有排序诊断或机器消费才加载 JSON/trace，避免把多个候选的完整 L0/L1 装入上下文。

Wiki 更新后的标准收尾已从五步收束为 `maintain`、`check`、`okf-retrieval sync` 三步。`sync` 内部执行完整 OKF 校验，成功结果已经包含索引 freshness 和文档计数，因此不再重复运行独立的 `validate` 与 `status`。

continuity 维护脚本的页面预检现只检查生成 Markdown 导航所必需的 frontmatter mapping 与非空字符串 `type`；自定义 `status`、`generated`、时间和来源等完整 OKF 语义统一由 `okf-retrieval sync` 校验，避免两套规范实现漂移。

Fayu DATGS Wiki 是供汤少坤和开发智能体使用的独立开发者知识库，不是 DATGS 产品能力。其 `document-validity/` 分类继续使用 `valid`、`invalid`、`needs-review`，判定保存在 `x-datgs.document_validity.verdict`，不复用页面治理 `status`。截至 2026-08-23，Wiki 提交 `0eaac57f55f64bf8339f50fb89abd39d633bf456` 已通过 14 文档、0 错误、0 警告的校验，索引 fresh；该仓库没有远端。

## 已确认决定

- LifeKernel 严格使用 OKF v0.2 页面格式；OKF 只规定文档互操作格式，LifeKernel 自己的目录、权限和缓存规则不冒充 OKF 标准。
- 官方英文 `SPEC.md` 是规范依据；中文翻译／译注只作阅读辅助，不复制进 Wiki 或 `AGENTS.md`。
- `okf-retrieval` 不理解 LifeKernel taxonomy，不自动回写权威知识，也不接 embedding 或外部语义服务。
- 路径明确时直接读取；路径不明确时先用精简文本候选路由，候选不明确时再查看 JSON 的 L0/L1，选中后读取 L2 原文。检索结果不能替代实时外部查询。
- 日常查询先用三个文本候选完成路由；JSON/trace 只用于排序诊断或机器消费，不作为默认冷启动输出。
- Wiki 更新后依次运行 `maintain`、`check`、`sync`；`sync` 已包含完整 OKF 校验和 freshness 状态返回。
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
