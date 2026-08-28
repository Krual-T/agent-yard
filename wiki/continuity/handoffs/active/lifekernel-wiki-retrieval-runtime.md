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
  - id: datgs-wiki-closure-audit
    resource: command://ssh/fayu-dev-tsk/datgs-wiki/2026-08-28-closure-audit
    author: process:jarvis
  - id: datgs-wiki-skill-install
    resource: command://ssh/fayu-dev-tsk/datgs-wiki/2026-08-28-maintain-skill-install
    author: process:jarvis
---

# LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki

## 当前状态

LifeKernel 的记忆架构已经简化为三层：当前对话保存临时工作记忆，根 `AGENTS.md` 的“最近”保存容量 5 的 Wiki 热缓存，`wiki/` 是唯一持久记忆层。缓存卡只承担路由；命中后必须读取对应 Wiki 原文。缓存溢出只删除卡片，不删除或移动 Wiki 页面。

`okf-retrieval` 继续作为 profile-independent 的本地检索工具，源码位于 `projects/okf-retrieval/`。权威知识始终是 OKF Markdown 和 Git；SQLite 索引只是可重建运行层。当前 LifeKernel 使用工具默认配置，不再维护 `wiki/.okf-retrieval.yaml`；原配置只索引已经移除的 LifeKernel 专属扩展，已随记忆模型简化删除。

2026 年 8 月 27 日的冷启动实测显示，带明确人物、项目或主题词的查询约 0.2–0.3 秒且目标页面稳定排在 top1；口语改写较大、代词较多时仍可能漏召回或误选，需要结合热缓存、`wiki/index.md` 或 `rg` 回退。日常查询现统一使用 `--limit 3 --format text` 先选页，只有排序诊断或机器消费才加载 JSON/trace，避免把多个候选的完整 L0/L1 装入上下文。

Wiki 更新后的标准收尾已从五步收束为 `maintain`、`check`、`okf-retrieval sync` 三步。`sync` 内部执行完整 OKF 校验，成功结果已经包含索引 freshness 和文档计数，因此不再重复运行独立的 `validate` 与 `status`。

continuity 维护脚本的页面预检现只检查生成 Markdown 导航所必需的 frontmatter mapping 与非空字符串 `type`；自定义 `status`、`generated`、时间和来源等完整 OKF 语义统一由 `okf-retrieval sync` 校验，避免两套规范实现漂移。

Fayu DATGS Wiki 是供汤少坤和开发智能体使用的独立开发者知识库，不是 DATGS 产品能力。2026-08-23 的治理提交 `b91cbb5` 已删除逐份仓库文档的 `valid`、`invalid`、`needs-review` 分类，改为知识失效后直接依据当前源码、测试和决定更新或删除；2026-08-25 又把范围从首版 Agent 模块扩展为按长期知识价值收录整个后端的架构、概念、流程、决定与事故知识。

2026-08-28 的只读闭环审计显示，Wiki HEAD 为 `86539936ee72797381b02a08ff1bcc176c5df8d7`，共 17 个 OKF 文档，校验为 0 错误、0 警告，索引 fresh，旧主题的中文查询可以稳定路由到相关页面，Markdown 内部链接没有断链。但持续维护尚未闭环：维护 cursor 仍停在 2026-08-22 的 DATGS 提交 `94e5394e16c348f4343e8dceb6afabff7b3859a6`；当前开发机的 `origin/develop` 至少已有 7 个 first-parent merge 和 2 个 Agent 范围内的 first-parent 非 merge 提交未被 cursor 审阅。16 个知识页中有 14 个页面引用的代码路径在各自复核基线后发生变化；73 条来源引用中有 12 条已经失效，涉及 6 个唯一路径，包括旧架构文档、旧公开投影设计、旧写作迁移链和已删除的 `server/agent_runtime/public_projection/message_projectors.py`。新写作 v6、双语资源、Skill 缓存事故和部署问题也没有形成有效页面路由。

Wiki 当前没有 Git remote；开发机仓库根 `AGENTS.md` 只规定何时建议沉淀知识，没有接入“路径不明确时先查询 Wiki”的消费路由。2026-08-28 已按汤少坤要求把 `$maintain-datgs-wiki` 安装到开发机后端项目的 `.agents/skills/maintain-datgs-wiki/`，不放入 `fayu-team`；现有 `.agents/skills/.gitignore` 会把它保留为开发机本地 Skill，不进入团队仓库提交。开发机 Codex 已成功发现并显式调用该 Skill 的 `review` 模式，但在发现 cursor 后存在直接触及 `agent_runtime` 的 first-parent 非 merge 提交 `cdc1d1dd6209de8b4c66acbf09b91a6ee3e1954f` 后按合同停止：如果继续按 merge-only cursor 推进，这项变更会被永久越过。该次审阅未修改真实 Wiki、未推进 cursor、未提交或推送。因而当前状态应判断为：格式、索引和初始知识横截面健康，维护入口已经安装，但变化发现合同、失效复核、日常消费和异机恢复仍未形成持续闭环。

## 已确认决定

- LifeKernel 严格使用 OKF v0.2 页面格式；OKF 只规定文档互操作格式，LifeKernel 自己的目录、权限和缓存规则不冒充 OKF 标准。
- 官方英文 `SPEC.md` 是规范依据；中文翻译／译注只作阅读辅助，不复制进 Wiki 或 `AGENTS.md`。
- `okf-retrieval` 不理解 LifeKernel taxonomy，不自动回写权威知识，也不接 embedding 或外部语义服务。
- 路径明确时直接读取；路径不明确时先用精简文本候选路由，候选不明确时再查看 JSON 的 L0/L1，选中后读取 L2 原文。检索结果不能替代实时外部查询。
- 日常查询先用三个文本候选完成路由；JSON/trace 只用于排序诊断或机器消费，不作为默认冷启动输出。
- Wiki 更新后依次运行 `maintain`、`check`、`sync`；`sync` 已包含完整 OKF 校验和 freshness 状态返回。
- DATGS Wiki 不再维护逐份仓库文档的有效性分类；知识结论失效时直接更新或删除，证据不足时明确未知边界，不能保留互相冲突的新旧说法。
- 只有汤少坤显式调用 `$maintain-datgs-wiki` 时才批量审阅 DATGS develop merge；LifeKernel 不自动增加远端、数据源或权限。

## 下一步

1. 真实使用中观察高影响漏召回和无关读取；没有证据前不增加 embedding、OpenViking 或常驻服务。
2. 先修正 `$maintain-datgs-wiki` 的 merge-only cursor 合同，使它能按 first-parent 顺序捕获并审阅非 merge 提交，避免推进 cursor 时永久越过 `cdc1d1dd` 等直接提交。
3. 再审阅 cursor 后已经积压的 merge 与非 merge 变化，复核 14 个已被代码变更触及的页面，修正已删除的公开投影代码引用，然后推进 cursor。
4. 使维护机制与当前“按长期知识价值覆盖整个后端”的治理范围一致，并明确捕获重命名和删除；查询回归应断言目标页面，而不只检查命令成功。
5. 决定是否把 Wiki 查询路由接回 DATGS 根 `AGENTS.md`，并为无远端的独立 Wiki 建立可恢复备份。

## 资料

- [LifeKernel 记忆模型](../../../decisions/lifekernel-memory-model.md)
- [LifeKernel Wiki Policy](../../../../.agents/skills/maintain-continuity/references/wiki-policy.md)
- [Wiki 检索运行层使用契约](../../../../.agents/skills/maintain-continuity/references/wiki-retrieval.md)
- [`okf-retrieval` 核心实现](../../../../projects/okf-retrieval/src/okf_retrieval/core.py)
- [`okf-retrieval` 测试](../../../../projects/okf-retrieval/tests/test_core.py)
- [DATGS Wiki 维护 Skill](../../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md)
