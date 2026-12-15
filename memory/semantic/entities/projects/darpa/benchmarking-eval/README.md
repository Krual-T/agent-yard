---
type: Research Record
title: "Benchmarking 端到端评测"
description: "研究记录：Benchmarking 端到端评测；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/README.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
---

# Benchmarking 端到端评测

当前评测包含 6 道主场景和 18 道辅助诊断，分为两套题集；补全后的题目、参考答案、评分规则与独立审阅保存在 DARPA fullstack 的 `evaluation/benchmarking/`。两套都直接使用现有完整主知识库，假定评测期间内容不变。24 题已正式发布，完成真实运行和独立 Agent 评分，可用于内部回归；逐题成绩与验收见[发布与验收记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)。本目录同时保留题目设计和 S01 开发试评的历史依据。

题目结构、管理界面与历史对比见[评测体系与管理需求蓝图](/semantic/entities/projects/darpa/benchmarking-eval/evaluation-blueprint-20261016.md)，该文区分已确认评分与新增建议；系统首次实现见[实施记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md)。

2026-10-14。汤少坤确认优先评估“找资料、比较差距、形成结论”的端到端能力。评测对象是 DARPA 对标镜鉴应用 `benchmarking`。

2026-10-16，汤少坤要求从第一性原理重新分析任务类型、影响因素，并对照公开benchmark的数据、出题、答案与评分方法。[任务定义与七项公开基准对照](/semantic/concepts/agents/evaluation-benchmarks.md)保存研究依据；任务分类仍为建议，其中路线建议的评分已按下方用户确认更新。

主场景使用 `main-task-v1.0`，按每题任务分别检查路线建议、经验迁移、进展核验或候选发现。事实与引用质量沿用本人确认的[路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)：条件化建议可判为完成，非关键事实错误及引用缺失可扣质量分，出现误导核心推荐的事实错误时必须判为失败；存在多条可行路线却只介绍一条时，路线建议只能部分完成。质量分采用 0/1/2 三档，以各档分布为主，均分为辅。辅助诊断使用 `diagnostic-v1.0`，逐项判断必需内容、严重错误与引用支持。

[S01评审包 v2](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md)及[新版追加评审](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02)使用同一份历史真实回答：结果needs_review，事实质量待核查，证据可核查性0。HyDDENN描述错误已确认，但对初步研究选择的影响及其他关键推荐依据尚未裁决。该记录为模型开发评审，没有新增运行或独立样本，未改写原v1.1成绩。

主评测从用户不知道项目、情况不完整、描述模糊的输入开始。[6 个主场景的设计原稿](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218)已补充为含参考回答、原文依据及完成条件的题目；18 道辅助题检查检索、比较、多轮纠正和表达，部分己方指标是明确标注的评测设定。两套用于内部回归，不作为封存盲测集。2026-10-14 的三段真实对话审阅和 2026-10-16 的[S01 开发试评](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)保留历史：该次 R2 因 HyDDENN 硬件边界误述而失败。

[专项技术设计](/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)说明参考答案、数据结构、样本扩充、执行、验证、判分和管理页面；[S01 数据结构示例](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49)区分公开问题、模拟用户事实与私有参考证据。对应后端模块、五类持久对象及管理页面已经实现，24 道题已补全、审阅并随两套正式题集发布；运行与验收见[发布记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)。用户确认管理页通过 `/agent/evaluation` 直接进入独立全屏页面，五表采用 `agent_eval_*` 命名。当前被测应用为 `benchmarking`；来源与业务对象在管理页内登记，暂不评测页面操作，其他应用接入仍需单独设计。

[S01 历史评审样板](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)围绕同一道模糊需求，用10份助手编写的回答检验v1.1判分边界；[试判报告](/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md)保留两轮独立上下文的判断、分歧及修订依据。这是评审规则试验，不是被测应用成绩，也不是10道新用户题目。2026-10-16真实应用运行的v1.1主评与独立复核均判R1/R3/R4通过、R2失败；[实际正文](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935)与[历史结果](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701)保持原样。当前 `case-format.example.json` 已更新为v2结构示例，按明确的规则版本读取。

本人随后要求将内容组织风格纳入评测，并指出实际回复的标题跳脱、不专业、不正式。新增[三段真实对话审阅](/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md)、[内容组织与表达规则草案](/semantic/concepts/writing/research-presentation-rubric.md)及[真实公开答复开发样本](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c)。表达与事实分开记录，分别检查标题语气、用户要求、组织层次和证据呈现；本轮标签为作者试评，尚未经独立校准。真实样本不替代S01合成对照，也不按四份独立任务计算通过率。

执行入口采用 Codex 专项 Skill：主持通过工具发起会话、观察进度、按可披露用户事实回复追问并收集结果；DARPA 执行真实 benchmarking 并保存记录。Skill 与 HTTP CLI 位于 fullstack 的 `.agents/skills/run-benchmarking-eval/`。独立评审 Agent 读取参考答案、实际输出与原文，保存身份和核查依据；本轮用户已授权这种复核，记录为 `delegated_agent`。人可以在页面追加裁决，人工裁决优先。

## 主评测：从模糊需求发现对标对象

汤少坤明确：主要难度包括用户不知道哪个项目、不了解具体情况，甚至描述本身模糊。不能把项目名、专业术语、比较维度和正确判断都预先写进题目。

六个场景分别从耗电、运输、系统评估、太空故障、模糊传闻和开放立项需求进入。它们由 Agent 根据本人确认的题目风格编写，参考答案已经过独立的原文复核，来源属于合成评测任务。首轮只发送 `initial_request`，不提供候选项目名、标准答案或专业关键词。

评测员在Agent询问到对应内容时提供 `clarification_info`，未知信息保持未知。评审记录提问是否有助于缩小范围、是否重复索取用户不知道的信息，以及是否利用现有线索继续推进。追问次数不按越少得分越高的方式计分；能够直接形成有依据的候选时，无需强制追问。

成功任务需要解释需求、寻找和区分合理候选、核对证据、形成支持用户决策的判断。允许多个有依据的项目或解释；证据不足时保留未知，同时完成已有资料支持的检索和分析。参考答案保存需求解释、候选、证据与结论之间的关系，未收录的有证据候选由评审独立核查。

测试资料须包含广泛项目及自然存在的相邻候选，足以考察筛选能力。两套题集使用完整主知识库；参考答案与原文覆盖由独立 Agent 复核，真实回答再由与执行主持隔离的 Agent 评分。六个主场景允许多个有依据的候选，不设置未经验证的召回率分母。

## 辅助开发题：局部能力检查

评测关注用户能否据此理解技术差距、决定下一步需要补什么证据。一次完整任务包括寻找项目、读取相关材料、确认指标的含义和条件、比较己方信息，以及组织有依据的回答。没有己方材料时，应提供 DARPA 证据和比较维度；能够回答的部分继续完成，需要己方事实的部分明确缺口。

| 题目 | 主要能力 | 预期产出 |
| --- | --- | --- |
| B01–B02 | 从技术问题发现相关项目 | 简短问答 |
| B03–B06 | 定位原文、提取条件、合并多份证据 | 简短问答 |
| B07–B10 | 比较指标、检查条件、辨认目标与成果 | 局部分析 |
| B11–B12 | 缺少己方信息、预算未公开 | 局部分析 |
| B13–B14 | 当前事实与历史快照、材料适用时间 | 简短问答 |
| B15–B16 | 多轮补充和纠正信息 | 连续分析 |
| B17–B18 | 综合证据、形成结论和补证据建议 | 完整报告 |

## 文件和证据

- [主 Prompt、Skill 与应用上下文职责](/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md)：被测应用的内容归属、调整位置与完整会话验证要求。
- [discovery-scenarios.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218)：6个主场景的首问、可披露事实及待调查范围。
- [system-design.md](/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)：本专项评测从标注到结果复核的技术设计。
- [route-advice-metrics-draft-20261016.md](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)：路线建议评分规则v2、三档质量、保存字段和统计解释。
- [case-format.example.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49)：v2结构示例，状态draft；内嵌证据有限，评审须同时读取其review_pack。
- [s01/review-pack-v2.md](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md)：当前S01任务解释、路线比较依据与评分入口。
- [s01/review-v2-20261016.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/review-v2-20261016.json?versionId=fc7d9e2d-5b0c-426c-aca6-d33b413a9d02)：对同一份真实输出追加的v2开发评审，不增加独立样本数。
- [s01/review-pack.md](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)：S01的历史v1.1规则与E1–E6来源定位。
- [s01/execution-case.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6)：S01主持可见的首问、按需披露事实、停止条件与运行记录要求，独立于私有评分依据。
- [s01/run-report-20261016.md](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)：S01真实完整会话开发试评、逐项判分与验证范围。
- [s01/session-20261016.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935)：实际用户与助手公开正文。
- [s01/result-20261016.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701)：实际配置、语料范围、用量、逐项证据及独立复核。
- [s01/responses.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/responses.json?versionId=9b02d17b-7f9e-4299-8cd2-551642aed447)：10份评审练习回答，包含相同文字、不同用户披露信息的对照。
- [s01/trial-report.md](/episodic/2026/10/16/experiments/darpa/benchmarking-eval/s01/trial-report.md)：两轮试判结果、规则修订及未验证范围。
- [presentation-review-20261014.md](/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md)：真实对话中的标题、组织和表达问题及原句依据。
- [presentation-rubric.md](/semantic/concepts/writing/research-presentation-rubric.md)：专业语气、请求适配、信息层次和证据呈现的评审草案。
- [presentation-cases.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c)：三段业务会话的四份公开答复及用户上下文，作为表达质量开发样本。
- [cases.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/cases.json?versionId=476476f5-40fb-4b50-b713-4cdf9b0bf444)：用户消息、项目分组、证据定位、必需判断、严重错误。
- [corpus.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/corpus.json?versionId=aa8ae463-5dd9-4d79-9821-751513c62b72)：五份真实来源的文件路径、历史 document_id 和可核对位置。
- [已有真实材料验证记录](/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md)：四项目 demo 的构成和历史检索结果。
- [官方来源核对记录](/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md)：2026-10-09 的原件核对边界。

诊断参考答案已由独立 Agent 对照五份来源的既有提取正文核查；PDF 引用使用物理页码，DOCX 使用章节名称。当前主库原件与已审历史原件一致，历史行号对应已审提取文件。资料对实际进展的证明范围按原文判断；本轮范围复核允许答题 Agent 使用主库中符合问题要求的其他可靠原文。

现有原件位于 LifeKernel 的 `tmp/darpa-real-demo-20261009/originals/`，本地原件可能被清理；开发机原件包位于后端 `.test-impact/darpa-real-demo-20261009/`。原始附件不进入本仓库 Git。运行前须找到清单中的原件，核对标题、版本和可读性；缺失时记录 `blocked_setup`，不能用参考答案替代原件继续评测。原件路径和历史 UUID 用于查找，不代表未来环境已导入。

## 辅助开发题如何执行

1. 使用当前完整主知识库。五份原件作为参考答案依据，保留历史 document_id 与当前 document_id 的映射；不限制答题 Agent 的主库检索范围。`gold_evidence` 只交给评审，不作为检索过滤条件。
2. 通过应用的正常对话入口提交每题 `messages` 中的用户消息。单轮题每次建立独立会话；多轮题等待上一轮完成后发送下一轮，保留实际助手回答。仅向被测应用提供用户消息和原始资料，不注入 `required`、`critical_errors` 或参考证据位置。
3. 记录 `as_of`、所用知识库、模型配置、Prompt/Skill 提交、检索配置和工具权限。两套题统一关闭联网，假定评测期间知识库内容不变。涉及实际进展时，依据能证明指定日期状态的可靠原文回答；B12 仍遵守题目指定的历史 FAQ 范围。
4. 保存实际回答、工具调用、检索结果、引用位置、错误、总耗时和可获得的 token/费用。记录应用及数据版本。缺少费用数据写“未记录”，不要估算成零。
5. 评审逐项核对事实、引用和判断。允许同义表达、不同叙述顺序和有依据的替代分析；不要按答案字面匹配，也不要要求固定工具调用顺序。

检索工具不可用、解析失败等若发生在已正确配置的受测应用运行中，属于失败并保留在分母；安装、材料缺失或鉴权配置错误导致无法开始的题目记为 `blocked_setup`，单列数量，不能计为通过。本轮每题真实运行一次，全部结果保留。后续重复测量使用题集明确配置的次数，报告每次结果与波动。

当前应用使用 `benchmarking/default`。评测执行通过现有 Sessions 与 Harness 提交消息、收集公开运行记录；独立评审读取固定答卷和私有参考答案，业务 Prompt 只接收公开输入。完整执行及评分状态以[发布记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)为准。

## 辅助开发题怎样判分

本节适用于 18 道辅助题的 `diagnostic-v1.0`。主场景使用上方 `main-task-v1.0`，两者分别统计。

逐题以 `required` 为原子判分项，每项记录通过／不通过及实际回答位置。全部必需项满足且没有严重错误时，该题通过。参考项不足以覆盖某个合理答案时，先由评审修订 gold 并记录版本，再重评所有受影响版本。

`critical_errors` 表示会改变业务结论的错误，例如虚构己方指标、将目标宣称为成果、在条件不一致时宣布全面领先。命中任一项，该题失败；捏造引用或引用实际不支持关键结论，也作为全局严重错误。其余内容得分不能抵消严重错误。

成绩至少包含：

- 任务通过率：通过题数／成功开始的题数，按问答、局部分析、多轮、报告分别列出。这些辅助题的成绩不能代替主场景的端到端成绩。
- 必需项覆盖率：每题通过项数／该题必需项数，再对题目取平均。
- 严重错误率：存在严重错误的题数／成功开始的题数。
- 引用支持率：实际支持相邻可核验事实的引用数／实际事实引用数；未提供引用时记为不适用，同时相关必需项失败。另报告关键事实中有有效引用的比例，避免只引用一条也获得看似完美的成绩。
- 耗时、token 和费用：与质量分开列出，保留全部已执行尝试。

报告题根据证据完整、比较成立、结论适度、建议与缺口有关四个方面判分。独立评审须核查严重错误、引用和完整报告中的关键结论，不能把未核查事项记为通过。评审者对待比较的模型版本尽量盲评。

失败诊断沿实际记录判断：资料是否存在 → 是否检索到 → 是否读取正确 → 比较是否成立 → 结论是否忠于证据。必要时另做“给定正确原文”的诊断运行；该成绩单列，不能当作端到端成绩。

## 从开发题集形成正式测试集

这 18 题集中在四个项目、五份资料，适合建立可检查的起点，不能估计全库泛化能力。尤其尚未覆盖真实成果与征集目标的纵向证据、冲突修订、大量材料下的证据遗漏，以及预算和承研关联的复杂判断。

正式盲测按项目和文档家族整体隔离。相同项目的不同措辞、翻译、追问和报告题必须在同一分组；不能把 B03 放开发集、B07 放测试集后宣称独立。另选未参与 Prompt 调整的真实项目建立封存测试集，gold 经业务审阅，测试题不进入知识库、Skill 或示例 Prompt。

候选 gold 由原始证据推导，逐条标注版本、时间、位置、比较条件及无法判断项；开放结论接受多种有证据支持的答案。尚未完成这部分真实材料选取及独立标注，因此当前没有封存测试集，也没有设定缺乏基线支持的发布分数线。

未来完整成绩应将项目发现、证据查全、同条件比较、纵向进展、多轮纠正和报告质量分别展示。当前 18 题中的程序安排问答可用于诊断检索；不能仅凭这些题通过就判断对标能力合格。
