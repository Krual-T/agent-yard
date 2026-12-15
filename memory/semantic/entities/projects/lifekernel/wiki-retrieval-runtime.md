---
type: Note
title: LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
description: OKF 检索运行层、LifeKernel 记忆路由及 DATGS 开发者 Wiki 维护退役记录
tags: [lifekernel, wiki, retrieval, datgs, document-validity]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T10:36:27+08:00
sources:
  - id: hybrid-retrieval-discussion-20261110
    resource: conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225
    author: human:tang-shaokun
    title: 询问是否需要为 LifeKernel Wiki 增加向量与混合检索
  - id: hybrid-retrieval-diagnostic-20261110
    resource: command://local/2026-11-10/wiki-retrieval-hybrid-assessment
    author: agent:jarvis
    title: 595 页规模统计、六组配对查询与查询耗时拆分
  - id: sqlite-fts5-bm25
    resource: https://www.sqlite.org/fts5.html#the_bm25_function
    author: organization:SQLite
  - id: reciprocal-rank-fusion
    resource: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion
    author: organization:Elastic
  - id: lifekernel-memory-model
    resource: /semantic/methods/decisions/lifekernel-memory-model.md
    author: human:tang-shaokun
  - id: wiki-policy
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md
    author: process:jarvis
  - id: retrieval-contract
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md#查
    author: process:jarvis
  - id: retrieval-runtime
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py
    author: process:jarvis
  - id: wiki-sync-hook
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/scripts/wiki_sync_hook.py
    author: process:jarvis
  - id: wiki-sync-hook-request
    resource: conversation://codex/01a152a8-efcb-76e1-8df7-2dfe2ef8335d
    author: human:tang-shaokun
  - id: retrieval-tests
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_core.py
    author: process:jarvis
  - id: retrieval-cli-tests
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_cli.py
    author: process:jarvis
  - id: datgs-wiki-retirement-request
    resource: 本次 Codex 用户指令（2026-11-06）
    author: human:tang-shaokun
  - id: datgs-wiki-retirement-verification
    resource: command://ssh/fayu-dev-tsk/2026-11-06-remove-datgs-dev-wiki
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

2026-10-10按本人确认，检索命令和安装包改名为 `wiki-retrieval`，继续作为 profile-independent 的本地工具；源码仍位于 `projects/okf-retrieval/`，Python 模块名、可选配置文件名和 `.okf/` 数据位置保留。本机已安装新命令，当时同步了仓库内 DATGS 集成模板；该模板于 2026-11-06 随开发者 Wiki 维护退役删除。权威知识始终是 OKF Markdown 和 Git；SQLite 索引只是可重建运行层。当前 LifeKernel 使用工具默认配置，不再维护 `wiki/.okf-retrieval.yaml`；原配置只索引已经移除的 LifeKernel 专属扩展，已随记忆模型简化删除。[本人确认](conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7)

2026 年 9 月 6 日修复两项检索缺陷：`path_prefix` 中的 `_`、`%` 和转义字符按字面量处理，避免混入范围外目录；删除评分前无序截断 500 个候选的逻辑，结果数量仍由评分排序后的 `limit` 控制。新增临时 Wiki 回归覆盖路径边界、501 篇候选中的精确标题命中及 limit 语义。本机已安装 CLI 直接引用该源码，无需重装；本轮未部署其他主机的副本。[实现](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py) [回归测试](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_core.py)

2026 年 8 月 27 日的冷启动实测显示，带明确人物、项目或主题词的查询约 0.2–0.3 秒且目标页面稳定排在 top1；口语改写较大、代词较多时仍可能漏召回或误选，需要结合近期索引、`wiki/index.md` 或 `rg` 回退。2026-10-10的回忆用法改为 `--include-draft --limit 3 --format text`，覆盖尚未整理的记忆；通用工具默认过滤策略不变。只有排序诊断或机器消费才加载 JSON/trace，避免把多个候选的完整 L0/L1 装入上下文。

2026-10-19 实现统一入口 `wiki-index ensure`：同步导航、调用已有检索工具完成 OKF 校验与索引更新，最后检查输入稳定及导航一致，只在 `fresh=true` 时成功。无变化不重写导航或数据库；同工作树写入串行，并发输入变化最多补做一次。Hook 只保留一个 `PostToolUse`，普通编辑自动检查；内容和近期入口仍由模型判断，Git 提交仍由模型负责。详细用法与异常处理统一见 [Using Wiki 的索引维护](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md#索引维护)。

本机部署状态（2026-10-19）：实现已合入 `main`，40 项 Using Wiki 测试和 Skill 校验通过。主工作区的 `wiki-index ensure` 返回 `ok=true`、`fresh=true`；完整 Hook 脚本无变化时实测约 1.18 秒。已通过 Codex `/hooks` 审阅并信任这一条项目配置，0.162.1 app-server 的 `hooks/list` 确认 `enabled=true`、`trustStatus=trusted`。

本轮已经运行中的 Codex App 会话尚未加载新 Hook：增加临时测试页后未观察到自动导航更新，检索状态为不新鲜；临时页已删除并显式同步恢复。因此真实 App 的 `apply_patch`、Bash 非零退出、长命令完成及 code mode 反馈仍待重新加载会话后验收，当前会话继续显式执行 `ensure`。CLI 的用户 `!` shell 入口也没有触发同步，不能代替模型工具事件验收。其他宿主尚未部署。首次启用与回退步骤同样见 Using Wiki；不改变通用检索工具或 DATGS 的维护边界。

`wiki-index` 的实现位于 `.agents/skills/memory-pack/using-wiki/scripts/wiki_index.py`，本机通过 PATH 中的同名链接调用。`sync` 合并原 `maintain/rebuild`；`add` 代替 `--touch`，`remove` 代替 `--drop`；删除 `--note`、对应日志写入和仅用于日志的 `--at`。已有 `wiki/log.md` 保留，容量淘汰沿用原机制，不新增 pin/unpin 操作。页面预检只检查生成 Markdown 导航所必需的 frontmatter mapping 与非空字符串 `type`；完整 OKF 语义由 `wiki-retrieval sync` 校验。

## DATGS 开发者 Wiki 维护退役

2026-11-06，汤少坤明确要求删除 DATGS 自身开发者 Wiki 的相关代码和 skill。LifeKernel 中的 DATGS 集成目录及专用测试已删除，通用 `wiki-retrieval` 继续保留。开发机后端主检出的实际安装副本 `.agents/skills/maintain-datgs-wiki/` 也已删除；根 `AGENTS.md` 软链指向的 `.agents/codex-instructions/repository/AGENTS.v2.md` 已移除 Wiki 路由、沉淀规则和游标提醒。其他现存后端任务工作树没有根 `AGENTS.md` 副本。

安装副本核查使用 `rg --hidden --no-ignore`，覆盖两台主机的用户级 `.codex/skills`、`.agents/skills`、`.codex/plugins`，以及 DATGS 项目指令和任务工作树。除上述已删除的开发机项目副本外，没有发现其他安装副本；LifeKernel 的脚本和配置中也没有相应部署入口。开发机独立历史 Wiki 仓库保留，清理前后均为干净的 `main@f5bda68d801dda09abe9a6848299848ddfd7c12a`，本次没有更新知识内容或维护游标。正在开发的 [DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md) 继续按其业务设计推进。

历史上，这个独立开发者知识库记录后端架构、概念、流程、决定与事故。2026-08-23 的治理提交 `b91cbb5` 删除了逐份仓库文档的有效性分类；8 月 25 日将收录范围扩展到整个后端；8 月 28 日的 LifeKernel 提交 `028db2a` 将维护脚本改为按 `develop` first-parent 顺序审阅全部提交，并部署到开发机。该轮真实 Wiki 提交 `b4322ab53800a535905b871dc187f182874632e9` 通过了 21 篇文档校验和 12 组查询回归，LifeKernel 主机当时建立镜像备份 `${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/datgs-wiki.git` 并通过 `git fsck --no-dangling`。

2026-09-04，开发机 Codex 会话 `01a06a32-3395-7722-8681-3ea276866b4f` 曾审阅 9 个 first-parent 提交，在 `/tmp/datgs-wiki-review.knlkbY/wiki` 生成涉及 16 个路径的候选；当时 27 篇文档校验和 7 组查询回归通过，真实 Wiki 保持 `3be3b10cd5a2f4961de468252395e2ea5f6fef13`。这份候选及其临时路径只作历史记录；本次退役结束了继续应用候选和追赶维护游标的安排。

## 检索底座判断

2026 年 9 月 2 日审阅 VectifyAI/OpenKB 与 PageIndex 后，当前判断是不替换 LifeKernel 的检索底座。OpenKB 只在长 PDF 导入时用 PageIndex 生成章节树、页码范围和分页正文；查询阶段实际由 Agent 读取 Wiki 总索引、摘要、概念或实体页，再按树中的页码从本地 JSON 取证，并不调用 PageIndex 在线检索 API。其最值得借鉴的是“文档路由 → 结构推理 → 定点读取原始证据”的渐进式披露协议，而不是 PageIndex 依赖、向量替代叙事或自动生成整套实体页。

LifeKernel 现有 `wiki-retrieval` 已具备词法选页和 L0/L1/L2 分层，其中 L1 包含标题树与 H1/H2 首段；缺口只是选中较长页面后仍默认读取完整 L2。若真实使用出现上下文膨胀，可先做一次离线 A/B：基线读取完整 L2，实验组让模型根据 L1 选择最多三个 heading，只读取对应行段、父段和相邻段，不接入 PageIndex、embedding、MCTS 或常驻服务。只有证据行召回率不低于 95%、答案质量不降、长页正文读取量至少下降 40%，且没有关键事实因过早剪枝而遗漏时，才考虑给 `wiki-retrieval` 增加 heading 行范围与 section 读取接口。

## 2026-11-10 混合检索评估

汤少坤询问是否有必要加入向量检索并改造现有工具。Jarvis 的建议是开展轻量混合检索对照，重点改善口语改写后的目标页召回；本轮完成本地诊断，尚未运行 embedding 对照或改动检索实现。以下建议仍待讨论，不代表本人已批准改造。[讨论来源](conversation://codex/01a1c135-210d-77e3-be0a-9ea29a1da225)

### 当前规模与实现

诊断时共有 595 篇内容页，另有 217 个保留名为 `index.md` 或 `log.md` 的导航、日志文件。内容页合计 9,857,486 字节，约 9.4 MiB；中位页长 11,316 字节，165 篇超过 20,000 字节。当前已安装 CLI 直接引用本仓库 `projects/okf-retrieval/src/okf_retrieval/core.py`。

当前通路使用中文二、三字片段和英文词构建 SQLite FTS5 索引，以 OR 表达式召回候选，再按标题、别名、描述、标题树、正文和路径的词法覆盖自定义排序，并应用状态与相关性筛选。当前排序没有调用 BM25；`scores.semantic` 为 `None`。标题与别名提供强加分，正文出现少量共同字词时可能被相关性门槛过滤。

### 本地配对查询

Jarvis 阅读六篇目标页后，为每篇构造一条带名称的查询和一条口语改写；调用 `query_index(..., include_draft=True, limit=1000)` 查看全部排序，其他参数使用默认值。六条带名称查询的目标页均为第一名；口语改写中两条为第一名，两条为第 10、13 名，两条未返回。这组定向样例用于定位失败方式，未按真实使用频率抽样。

| 带名称查询 | 口语改写 | 目标页 | 改写后名次 |
| --- | --- | --- | --- |
| 我有哪些服务器 | 我手头能远程连上去跑任务的机器有哪些 | [设备与访问](/semantic/entities/infrastructure/devices-and-access.md) | 1 |
| LifeKernel 记忆存储与索引 | 以前聊过的事情应该记在哪里 | [记忆存储与索引](/semantic/methods/decisions/lifekernel-memory-model.md) | 未返回 |
| LifeKernel 数据放置与 Git 策略 | 哪些东西该进仓库，哪些留在对象存储 | [数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md) | 10 |
| AI 如何讲清后端开发方案 | 怎样让你解释代码改动时我能看懂各部分怎么配合 | [后端方案解释灵感](/semantic/concepts/ideas/ai-backend-design-explanation.md) | 未返回 |
| 科研与 AI 开发灵感 | 我之前说的把不同点子重新组合来做科研的想法 | [科研与 AI 开发灵感](/semantic/concepts/ideas/research-and-ai-development-ideas.md) | 1 |
| 多路信号与统一反馈的具身智能构想 | 之前想让一个模型边看边想边行动的点子 | [具身智能构想](/semantic/concepts/ideas/embodied-feedback-agent-idea.md) | 13 |

“未返回”指经过工具筛选后的全部结果中没有目标页。两条查询的目标页都曾进入 FTS 候选，但正文分别只匹配“的事”和“解释”，词法得分约 0.0087、0.0059，未通过相关性门槛。数据放置查询的前三名是相关调研及实施资料，因此这里衡量的是权威主题页的路由位置，其他候选的答案价值需在正式评测中单独判断。

十二次查询的本机耗时约 3.99–5.41 秒。另以具身构想的口语查询、`limit=3` 做一次进程内计时：总计 4.718 秒，其中 `sync_index` 为 3.376 秒，逐候选词法评分为 1.305 秒，FTS 候选数为 537。代码显示 `sync_index` 在检查索引是否新鲜之前执行全库校验；这是下一轮性能优化需要验证的具体位置。这些时间是本机观测，不是跨机器性能承诺。

### 建议的验证范围

1. 对照现有词法检索、改进的词法排序、词法与向量混合三组。SQLite FTS5 已提供 [BM25](https://www.sqlite.org/fts5.html#the_bm25_function)，可作为词法对照候选；现有分词会去重，正式对照应一并检查词频与长度信息是否适合该排序。
2. 语义候选按标题、描述与正文段落生成，长页按章节处理；段落保留所属页面和标题，按页面聚合后与词法结果用 [RRF](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) 合并。两路共同应用已有目录、状态和主体约束，返回少量页面及命中段落，再读原文取证。
3. 首轮使用本地派生向量和精确相似度计算，复用现有 SQLite、文件增量与 Markdown 权威源。embedding 的模型、维度和切分方式进入索引配置；查询异常时保留词法路径。回退可恢复词法模式并删除可重建的语义索引。
4. 对照集覆盖真实回忆问题、口语改写、专名、长页细节、历史与当前状态、无答案及主体不符问题；预期页面和证据段落经人工复核。比较前 3/5 个候选的证据覆盖、权威页排序、无答案误召回、查询耗时及索引更新成本。以改善口语召回且保持专名与主体约束为采用条件。
5. 同步验证未变化时跳过重复全库解析的查询路径，并在内容变化时保持校验和增量更新。向量分支的具体收益与额外耗时由同一组问题的对照结果裁决。

## 已确认决定

- LifeKernel 严格使用 OKF v0.2 页面格式；OKF 只规定文档互操作格式，LifeKernel 自己的目录、权限和缓存规则不冒充 OKF 标准。
- 官方英文 `SPEC.md` 是规范依据；中文翻译／译注只作阅读辅助，不复制进 Wiki 或 `AGENTS.md`。
- `wiki-retrieval` 不理解 LifeKernel taxonomy，不自动回写权威知识，也不接 embedding 或外部语义服务。
- 路径明确时直接读取；路径不明确时先用精简文本候选路由，候选不明确时再查看 JSON 的 L0/L1，选中后读取 L2 原文。检索结果不能替代实时外部查询。
- 日常查询默认用少量文本候选完成路由，结果数量与原文读取范围按问题调整；必要时补查目录或文本。JSON/trace 用于排序诊断或机器消费。`using-wiki` 说明格式、工具用法和引用维护，项目权限与 Git 提交规则由根项目指令负责。
- Wiki 更新后的索引操作见上方当前状态；新增或更新记忆后，由助手判断是否值得进入近期索引，不要求每次写日志。
- DATGS 开发者 Wiki 维护已于 2026-11-06 退役，专用代码、skill 和提醒规则已删除；独立历史知识仓库保留。

## 下一步

2026-11-10，汤少坤进一步要求从经典 RAG 问题出发探索 Wiki 方案。后续[方案调研](/semantic/concepts/knowledge-systems/wiki-retrieval.md)核查 QMD、上下文检索、PageIndex、RAPTOR、OpenKB、LLM-Wiki、SearchWiki 和图检索路线；Jarvis 据此建议先用 QMD 做现成工具对照，并复用现有标题树和链接导航，再决定是否局部自研。现有工具继续按已确认约定运行；具体试验和部署尚未执行。

## 资料

- [LifeKernel 记忆模型](/semantic/methods/decisions/lifekernel-memory-model.md)
- [Using Wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md)
- [OKF 0.2 格式说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/references/okf-0.2.md)
- [`wiki-retrieval` 核心实现](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py)
- [`wiki-retrieval` 测试](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/tests/test_core.py)
