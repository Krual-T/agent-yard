---
type: Note
title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
description: 恢复 OKF 检索运行层、LifeKernel 记忆路由和 DATGS 开发者 Wiki 的当前状态
tags: [lifekernel, wiki, retrieval, datgs, document-validity]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T10:36:27+08:00
sources:
  - id: lifekernel-memory-model
    resource: ../../decisions/lifekernel-memory-model.md
    author: human:tang-shaokun
  - id: wiki-policy
    resource: ../../../.agents/skills/using-wiki/SKILL.md
    author: process:jarvis
  - id: retrieval-contract
    resource: ../../../.agents/skills/using-wiki/SKILL.md#查
    author: process:jarvis
  - id: retrieval-runtime
    resource: ../../../projects/okf-retrieval/src/okf_retrieval/core.py
    author: process:jarvis
  - id: wiki-sync-hook
    resource: ../../../.agents/skills/using-wiki/scripts/wiki_sync_hook.py
    author: process:jarvis
  - id: wiki-sync-hook-request
    resource: conversation://codex/01a152a8-efcb-76e1-8df7-2dfe2ef8335d
    author: human:tang-shaokun
  - id: retrieval-tests
    resource: ../../../projects/okf-retrieval/tests/test_core.py
    author: process:jarvis
  - id: retrieval-cli-tests
    resource: ../../../projects/okf-retrieval/tests/test_cli.py
    author: process:jarvis
  - id: datgs-wiki-skill
    resource: ../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md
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
  - id: datgs-wiki-closure-completion
    resource: command://ssh/fayu-dev-tsk/datgs-wiki/b4322ab53800a535905b871dc187f182874632e9
    author: process:jarvis
  - id: openkb-source-review
    resource: https://github.com/VectifyAI/OpenKB/tree/ff54396e575ee6feb0113b631a34caa082b441cc
    author: organization:VectifyAI
  - id: pageindex-source-review
    resource: https://github.com/VectifyAI/PageIndex/tree/5189cf28928a2fad903eff7315b2df4f102074ad
    author: organization:VectifyAI
  - id: pageindex-oss-benchmark
    resource: https://github.com/VectifyAI/PageIndex-OSS-Benchmark/tree/ad4c0b92970a6f4801f09ff2e647389e8f5874fa
    author: organization:VectifyAI
---

# LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki

## 当前状态

LifeKernel 使用 `wiki/` 保存长期和短期记忆，根 `AGENTS.md` 的“最近”是容量 5 的短期记忆索引。入口只承担路由；命中后读取 Wiki 原文，索引淘汰不删除或移动页面。2026-10-10按本人要求，将记忆 skill 改名为 `using-wiki`，围绕这一机制和文件、目录的增删改查重写；普通记忆不再要求任务交接结构。随后按本人反馈将 `okf-retrieval` 明确放入主体的默认查找流程，合并重复的检索与整理说明，只保留 OKF 格式 reference。[本人要求](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

2026-10-10按本人确认，检索命令和安装包改名为 `wiki-retrieval`，继续作为 profile-independent 的本地工具；源码仍位于 `projects/okf-retrieval/`，Python 模块名、可选配置文件名和 `.okf/` 数据位置保留。本机已安装新命令，仓库内 DATGS 集成模板已同步，其他主机的部署未变。权威知识始终是 OKF Markdown 和 Git；SQLite 索引只是可重建运行层。当前 LifeKernel 使用工具默认配置，不再维护 `wiki/.okf-retrieval.yaml`；原配置只索引已经移除的 LifeKernel 专属扩展，已随记忆模型简化删除。[本人确认](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

2026 年 9 月 6 日修复两项检索缺陷：`path_prefix` 中的 `_`、`%` 和转义字符按字面量处理，避免混入范围外目录；删除评分前无序截断 500 个候选的逻辑，结果数量仍由评分排序后的 `limit` 控制。新增临时 Wiki 回归覆盖路径边界、501 篇候选中的精确标题命中及 limit 语义。本机已安装 CLI 直接引用该源码，无需重装；本轮未部署其他主机的副本。[实现](../../../projects/okf-retrieval/src/okf_retrieval/core.py) [回归测试](../../../projects/okf-retrieval/tests/test_core.py)

2026 年 8 月 27 日的冷启动实测显示，带明确人物、项目或主题词的查询约 0.2–0.3 秒且目标页面稳定排在 top1；口语改写较大、代词较多时仍可能漏召回或误选，需要结合近期索引、`wiki/index.md` 或 `rg` 回退。2026-10-10的回忆用法改为 `--include-draft --limit 3 --format text`，覆盖尚未整理的记忆；通用工具默认过滤策略不变。只有排序诊断或机器消费才加载 JSON/trace，避免把多个候选的完整 L0/L1 装入上下文。

2026-10-19 实现统一入口 `wiki-index ensure`：同步导航、调用已有检索工具完成 OKF 校验与索引更新，最后检查输入稳定及导航一致，只在 `fresh=true` 时成功。无变化不重写导航或数据库；同工作树写入串行，并发输入变化最多补做一次。Hook 只保留一个 `PostToolUse`，普通编辑自动检查；内容和近期入口仍由模型判断，Git 提交仍由模型负责。详细用法与异常处理统一见 [Using Wiki 的索引维护](../../../.agents/skills/using-wiki/SKILL.md#索引维护)。

本机部署状态（2026-10-19）：实现已合入 `main`，40 项 Using Wiki 测试和 Skill 校验通过。主工作区的 `wiki-index ensure` 返回 `ok=true`、`fresh=true`；完整 Hook 脚本无变化时实测约 1.18 秒。已通过 Codex `/hooks` 审阅并信任这一条项目配置，0.162.1 app-server 的 `hooks/list` 确认 `enabled=true`、`trustStatus=trusted`。

本轮已经运行中的 Codex App 会话尚未加载新 Hook：增加临时测试页后未观察到自动导航更新，检索状态为不新鲜；临时页已删除并显式同步恢复。因此真实 App 的 `apply_patch`、Bash 非零退出、长命令完成及 code mode 反馈仍待重新加载会话后验收，当前会话继续显式执行 `ensure`。CLI 的用户 `!` shell 入口也没有触发同步，不能代替模型工具事件验收。其他宿主尚未部署。首次启用与回退步骤同样见 Using Wiki；不改变通用检索工具或 DATGS 的维护边界。

`wiki-index` 的实现位于 `.agents/skills/using-wiki/scripts/wiki_index.py`，本机通过 PATH 中的同名链接调用。`sync` 合并原 `maintain/rebuild`；`add` 代替 `--touch`，`remove` 代替 `--drop`；删除 `--note`、对应日志写入和仅用于日志的 `--at`。已有 `wiki/log.md` 保留，容量淘汰沿用原机制，不新增 pin/unpin 操作。页面预检只检查生成 Markdown 导航所必需的 frontmatter mapping 与非空字符串 `type`；完整 OKF 语义由 `wiki-retrieval sync` 校验。

Fayu DATGS Wiki 是供汤少坤和开发智能体使用的独立开发者知识库，不是 DATGS 产品能力。2026-08-23 的治理提交 `b91cbb5` 已删除逐份仓库文档的 `valid`、`invalid`、`needs-review` 分类，改为知识失效后直接依据当前源码、测试和决定更新或删除；2026-08-25 又把范围从首版 Agent 模块扩展为按长期知识价值收录整个后端的架构、概念、流程、决定与事故知识。

2026-08-28 已完成 DATGS Wiki 闭环修复。`$maintain-datgs-wiki` 的变化发现合同已从 merge-only 升级为按 `develop` first-parent 顺序审阅全部提交，支持直接提交、重命名和删除，并使用 schema v2 的 `last_reviewed_commit` cursor；查询回归现在断言目标页面，而不再只检查命令成功。该修复在 LifeKernel 的提交为 `028db2a`，目标测试 5 项、全套 28 项测试和 Skill quick validate 均通过，并已部署到开发机后端项目的 `.agents/skills/maintain-datgs-wiki/`。该目录受开发机 `.gitignore` 管理，不进入团队仓库。

本轮按 first-parent 连续审阅了 cursor 后积压的 15 个提交，其中 7 个 merge、8 个直接提交。真实 Wiki 提交为 `b4322ab53800a535905b871dc187f182874632e9`；Wiki 现有 21 个 OKF 文档，校验为 0 错误、0 警告，索引 fresh，12 组查询回归全部命中预期页面。此前发现的 12 条失效来源和 `code_ref` 已清零；维护 cursor 与开发机 `origin/develop` 均为 `0aff500221efd0942295d82d6c23bbdf27f4c12a`，pending commits 为 0。知识更新包括写作工作流、运行时语言与双语资源、应用与容器生命周期、数据库 ahead 部署策略，以及 Agent Runtime、Assistant、Skill、公开投影、Runtime/Sessions、Alembic 和 PostgreSQL 连接池等既有页面。

2026-09-04，已在 Fayu 开发机 Codex 会话 `01a06a32-3395-7722-8681-3ea276866b4f` 显式运行 `$maintain-datgs-wiki`。后端与 `origin/develop` 均为 `99ddffce332937a6f2127b842377cdec654a41ac`；Codex 从真实 cursor `c79de7728d4fc8e0ebee6b027bffce75a112f408` 连续审阅了 9 个 first-parent 提交，并只在 `/tmp/datgs-wiki-review.knlkbY/wiki` 生成候选。候选涉及 16 个路径（修改 12、新增 3、删除 1，`650 insertions / 320 deletions`），完整 diff 保存在开发机 `/tmp/datgs-wiki-review.knlkbY/candidate.diff`。`okf-retrieval validate` 为 27 篇文档、0 错误、0 警告，索引 fresh，7 组查询回归均命中目标页面。真实 Wiki 仍为干净的 `3be3b10cd5a2f4961de468252395e2ea5f6fef13`，cursor 未推进；当前必须等待汤少坤明确回复“确认应用候选”后，才能应用、提交和推进真实 cursor。

开发机本地根 `AGENTS.md` 已接入 Wiki 消费路由：路径不明确时先用 `okf-retrieval query`，路径明确时直接 `rg`，cursor 落后时提醒显式运行 `$maintain-datgs-wiki`。Wiki 本身仍没有 Git remote，但 LifeKernel 主机已建立镜像备份 `${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/datgs-wiki.git`，镜像 `main` 同样指向 `b4322ab`，并通过 `git fsck --no-dangling`，因此已经具备跨主机恢复能力。当前闭环覆盖变化发现、知识复核、查询消费和恢复备份；维护仍遵守显式调用边界，不自动增加权限或无人值守触发。

2026 年 9 月 2 日审阅 VectifyAI/OpenKB 与 PageIndex 后，当前判断是不替换 LifeKernel 的检索底座。OpenKB 只在长 PDF 导入时用 PageIndex 生成章节树、页码范围和分页正文；查询阶段实际由 Agent 读取 Wiki 总索引、摘要、概念或实体页，再按树中的页码从本地 JSON 取证，并不调用 PageIndex 在线检索 API。其最值得借鉴的是“文档路由 → 结构推理 → 定点读取原始证据”的渐进式披露协议，而不是 PageIndex 依赖、向量替代叙事或自动生成整套实体页。

LifeKernel 现有 `wiki-retrieval` 已具备词法选页和 L0/L1/L2 分层，其中 L1 包含标题树与 H1/H2 首段；缺口只是选中较长页面后仍默认读取完整 L2。若真实使用出现上下文膨胀，可先做一次离线 A/B：基线读取完整 L2，实验组让模型根据 L1 选择最多三个 heading，只读取对应行段、父段和相邻段，不接入 PageIndex、embedding、MCTS 或常驻服务。只有证据行召回率不低于 95%、答案质量不降、长页正文读取量至少下降 40%，且没有关键事实因过早剪枝而遗漏时，才考虑给 `wiki-retrieval` 增加 heading 行范围与 section 读取接口。

## 已确认决定

- LifeKernel 严格使用 OKF v0.2 页面格式；OKF 只规定文档互操作格式，LifeKernel 自己的目录、权限和缓存规则不冒充 OKF 标准。
- 官方英文 `SPEC.md` 是规范依据；中文翻译／译注只作阅读辅助，不复制进 Wiki 或 `AGENTS.md`。
- `wiki-retrieval` 不理解 LifeKernel taxonomy，不自动回写权威知识，也不接 embedding 或外部语义服务。
- 路径明确时直接读取；路径不明确时先用精简文本候选路由，候选不明确时再查看 JSON 的 L0/L1，选中后读取 L2 原文。检索结果不能替代实时外部查询。
- 日常查询默认用少量文本候选完成路由，结果数量与原文读取范围按问题调整；必要时补查目录或文本。JSON/trace 用于排序诊断或机器消费。`using-wiki` 说明格式、工具用法和引用维护，项目权限与 Git 提交规则由根项目指令负责。
- Wiki 更新后的索引操作见上方当前状态；新增或更新记忆后，由助手判断是否值得进入近期索引，不要求每次写日志。
- DATGS Wiki 不再维护逐份仓库文档的有效性分类；知识结论失效时直接更新或删除，证据不足时明确未知边界，不能保留互相冲突的新旧说法。
- 只有汤少坤显式调用 `$maintain-datgs-wiki` 时才批量审阅 DATGS `develop` first-parent commits；LifeKernel 不自动增加远端、数据源或权限。

## 下一步

1. 真实使用中观察高影响漏召回、长页面无关读取和上下文膨胀；出现足够案例后先做 section-selective read 离线 A/B，没有证据前不增加 PageIndex、embedding、OpenViking、MCTS 或常驻服务。
2. 当前先等待汤少坤审阅 2026-09-04 的完整候选 diff 并明确决定是否应用；若确认，恢复上述 Fayu Codex 会话完成真实 Wiki 应用、提交、cursor 推进和镜像备份刷新。
3. 如果以后需要无人值守维护或真正的 Git remote，再单独评估权限、触发条件和恢复方案。

## 资料

- [LifeKernel 记忆模型](../../decisions/lifekernel-memory-model.md)
- [Using Wiki](../../../.agents/skills/using-wiki/SKILL.md)
- [OKF 0.2 格式说明](../../../.agents/skills/using-wiki/references/okf-0.2.md)
- [`wiki-retrieval` 核心实现](../../../projects/okf-retrieval/src/okf_retrieval/core.py)
- [`wiki-retrieval` 测试](../../../projects/okf-retrieval/tests/test_core.py)
- [DATGS Wiki 维护 Skill](../../../projects/okf-retrieval/integrations/datgs/skill/SKILL.md)
