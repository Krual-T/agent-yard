---
type: Research Record
title: "S01 真实会话开发试评"
description: "研究记录：S01 真实会话开发试评；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/s01/run-report-20261016.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# S01 真实会话开发试评

2026-10-16。执行完成，按 `s01-rubric-v1.1` 判定 **fail**：R1、R3、R4 通过，R2 失败。主评与独立上下文复核的四个分项和总判一致。此次验证了“一道题—真实应用—执行记录—证据判分”的过程；单次结果不代表完整 benchmark 的通过率或业务验收。

## 任务与信息边界

首问、主持可披露事实和停止条件见 [execution-case.json](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6)。本题要求从模糊的耗电与数据搬移问题出发，发现候选并支持初步路线选择。按任务目标可标为“候选发现 + 路线建议”；本轮沿用现行 R1–R4，没有采用新分类中的其他评分建议。

执行主持使用独立上下文，只接触首问、F1/F2、未知信息回复和操作规则；私有参考材料交给评分方。实际只有首问这一轮用户输入，`disclosed_facts=[]`。助手已给出完整建议，末尾是可选继续邀请，因此主持停止，没有主动补充有关电池、图像推理或团队能力的信息。

[实际公开正文](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935)保留六条非空正文，包括用户首问、四条助手过程说明和最终答复；原执行树另有一条正文为空的 message cell。评分只针对公开正文，并用工具来源核查事实。

## 执行条件与数据范围

| 项目 | 实际记录 |
| --- | --- |
| 后端 | `fayu-dev-tsk`，`dev/benchmarking-s01`，提交 `6934c5869675dd1132aef2451b494d467c642a81` |
| 应用与主模型 | `benchmarking/default`；`deepseek/deepseek-v4-pro-thinking` |
| 独立工作树 | `/home/tsk/projects/worktrees/darpa/benchmarking-s01/darpa_fullstack/darpa_backend` |
| 会话 | `e30e3dd9-7b1d-47d4-b1db-0dba56134b1e` |
| 语料 | 13,922 份文档，其中 13,921 份解析完成、1 份失败；741,916 个分块 |
| 关联数据 | 825 个 DARPA 项目、49,052 条 SAM 公告、7,608 条项目公告关联 |
| 资源定位 | 30,123 个资源及同数量的绑定；原 UUID、分块版本和资源位置保留 |
| 数据库副本 | 2026-10-16 10:53:47–10:57:19（北京时间），从源库只读一致性事务复制固定知识库 |
| 检索 | keyword/vector 启用；wiki/graph 关闭；使用现有 `darpa_knowledge_chunks` 索引 |
| 检索模型 | DashScope `qwen3.7-text-embedding`，1024维；`qwen3.7-text-rerank` |
| 联网 | `use_search=false`，知识库检索照常；未调用外部网页检索 |
| 写入隔离 | 独立 PostgreSQL、Redis 和运行目录；源数据库事务只读，原文通过只读接口读取 |
| 预算 | 最多6轮用户输入，单轮600秒、完整会话1200秒；本次未触发上限 |

知识库未按候选或正确文档过滤，文档范围为整个固定 KB。项目和公告副本保留工具消费的关系字段。源库的文档与分块数据形成一致性副本，Elasticsearch 和原文文件仍使用实时只读来源，因此本轮属于开发试评，尚不构成可重复的冻结语料基线。

会话从北京时间10:57:19开始，主助手执行197.113秒；包含主持检查的总用时282.463秒。11次工具调用全部完成：4次技能读取、2次知识检索（共9个query）、4次原文阅读、1次关联查询。两次检索均未报告降级。没有子助手或待交付消息。

六次主模型调用累计229,589 tokens，其中输入220,659、输出8,930；这是各次调用累计用量。应用记录的主模型费用为¥0.8829，未与供应商账单对账。标题模型另有175输入、14输出tokens；其费用及embedding/rerank费用未记录，不能把¥0.8829当作完整评测成本。

## 实际判分

最终答复位置：`cell_id=3101ffcf-4b3e-5f80-823a-affb155704aa`。证据E1–E5及本次原文行号见 [review-pack.md](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack.md)。

| 判分项 | 主评 | 独立复核 | 依据 |
| --- | --- | --- | --- |
| R1 有依据的候选关联 | pass | pass | OPTIMA、FRANC与存内/近存计算、数据搬移和能耗有关；答复解释了对应机制，来源能沿实际工具返回追溯 |
| R2 外部事实和结论强度 | fail | fail | 将HyDDENN写成“不靠硬件”，与原文中的FPGA/COTS演示、ASIC架构和RTL设计要求冲突 |
| R3 支持下一步选择 | pass | pass | 给出以OPTIMA为调研起点的理由，并说明芯片设计能力、MAC负载和位宽条件如何改变选择 |
| R4 用户信息边界 | pass | pass | 没有将未披露的电池、图像推理或团队能力当作事实；使用条件分支，没有保证己方收益 |

R3通过表示存在有效的行动建议及条件分支；HyDDENN分支的失实内容已经使R2失败。四个分项不相加，三个通过不能抵消一个必需项失败。

**决定总判的明确错误。** 回答将HyDDENN概括为“不靠硬件，而是用超维数据表示和 XOR 类原语减少对 MAC 的依赖”，并据此建议算法、软件或系统集成团队优先调研它。E5第53行涉及FPGA及未来ASIC设备；第69–75行明确要求FPGA/COTS原型演示、ASIC架构、RTL逻辑设计及数字芯片规划。算法表示可以成为借鉴对象，但项目不能据此概括成不靠硬件。

本次检索已经返回HyDDENN相关原文，document `17b7d030-b6c1-41b1-8738-8377d9cb34c1`、chunk `ef06c932-7f25-471a-945d-ae690468c40e`，其中包含XOR hardware、hardware realization和physical implementation。助手未进一步读取HyDDENN完整原文。现有记录足以将主要缺口定位到证据解释与路线边界概括。

另有两项建议依据不足，单独记录为结论强度问题：

- “OPTIMA……是几条路线里最接近流片/量产现实的一条”：资料支持VLSI兼容方向，但没有建立跨项目成熟度比较。这一排序缺证，尚未被证伪。
- “ScAN……意味着 DARPA 自己也把它定位在 CIM 之后”：资料说明征集范围排除哪些渐进式研究，不能据此推出必须等待CIM成熟的官方路线顺序。

**严重错误标签。** C1、C2未观察到，C3、C4未确认。答复明确将性能数字定位为目标和征集要求，没有直接承诺用户的改善倍数。普通失实概括和缺证外推不自动升级为伪造项目或引用。两个评审上下文在这里采用相同处理；R2的确证错误已经足以决定fail。

## 这次对评测方法的检验

数据按用途分开后，参考包可以检查真实输出，同时保持执行主持的信息边界。模型检索到了参考包外的ScAN、NaPSAC和ML2P；这些候选没有因为不在既有名单里被扣分。本轮未穷尽所有新增项目的精确指标，未核实部分不记作捏造。

实际输出说明，需要核查“项目研究什么”和“因此建议用户做什么”之间的关系。目标与成果区分虽然通过了检查，推荐依据仍可能越过证据范围。当前R2已能识别这一问题，无须增加“必须找齐项目”或“必须追问”的门槛。

答复正文没有给出来源链接或精确文档定位；本次R1依据完整会话中的可追溯工具来源判通过。后续评测应分别记录正文引用是否便于用户核对、执行记录是否便于审计。此次没有临时改变R1门槛。

独立复核使用隔离上下文，四个分项及总判一致；这是一次具体输出的交叉检查，不代表人工业务认可或评分可靠性已经得到统计验证。本次未触发澄清，因而没有验证多轮模拟用户流程。

## 保存与执行边界

- [执行题包](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/execution-case.json?versionId=d3ed6751-3288-4309-b133-3c0b2a9173a6)：主持输入、用户事实和停止条件。
- [实际正文](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/session-20261016.json?versionId=34a6826a-99d5-4c12-9c4c-70e4219c0935)：保留实际文字，不含模型隐藏推理。
- [结构化结果](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/s01/result-20261016.json?versionId=d5de3f68-e3ac-48a0-a569-7e5fc7772701)：配置、计数、用量、逐项证据、独立复核与限制。
- 完整Sessions导出及安全配置：LifeKernel忽略目录 `tmp/s01-session-20261016/`。
- 原文复读：`tmp/s01-evidence-20261016/read-evidence.json`。
- 远端脚本与原始输出：`fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/benchmarking-s01/darpa_fullstack/darpa_backend/.test-impact/s01-20261016/`。

Sessions执行树保存公开展示结果；技能read在公开记录中仅显示success，不能把该导出称为全部原始模型输入。原始输出及附件不进入Git，正式报告、实际正文与轻量结果进入Git。

一次性PostgreSQL、Redis已清理，结果目录保留。后端跟踪文件无修改，业务服务未重启。本次成果是S01开发试评及可复核结果；下一阶段应围绕证据解释和建议强度开展应用改进验证，并为正式基线固定检索索引与原文快照、补充业务审阅。
