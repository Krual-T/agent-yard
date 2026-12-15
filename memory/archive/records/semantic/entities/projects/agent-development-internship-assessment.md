---
type: Note
title: Agent 开发能力与大厂实习匹配评估
description: 恢复南京上海Agent实习求职范围、字节App Infra与Data AML等候选、能力证据边界及毕业到岗缺口
tags: [career, internship, agent, education]
status: stable
sources:
  - id: assessment-request
    resource: conversation://lifekernel/2026-09-05-agent-career-assessment
    author: human:tang-shaokun
  - id: identity
    resource: /semantic/entities/you.md
  - id: runtime-record
    resource: /semantic/entities/projects/datgs/writing-agent-prompts.md
  - id: cities-and-bytedance-research-correction
    resource: conversation://lifekernel/2026-09-06-agent-internship-cities
    author: human:tang-shaokun
  - id: fayu-pay-and-responsibility-correction
    resource: conversation://codex/01a12b96-4568-7103-8979-8b60d7a2b029
    author: human:tang-shaokun
  - id: fayu-team-weekly-reports-2026-08-17-to-09-24
    resource: https://lawftech.feishu.cn/wiki/XYmnwZNhLiU1F8kwsAhckMkmnDp
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:04+08:00"
---

# Agent 开发能力与大厂实习匹配评估

## 2026年10月12日：法雨职责、产出与薪资修正

汤少坤确认当前仍为法雨实习生，月薪 4000 元。公司此前以“think more”、先承担下一工资档位的工作作为涨薪前提；本人认为实际承担的工作已经明显增加，但固定工资没有相应调整，因此相比一次性奖金更希望获得涨薪。这是本人对当前薪资和激励关系的陈述，不代表公司作出过确定涨薪承诺。

Jarvis 实读 2026年8月17日至9月24日连续六周团队周报后，修正此前仅据近几日材料形成的偏保守判断：

- 本人在 DATGS 主责阶段持续覆盖写作 Agent 架构与九阶段合同、统一 Agent Runtime、正文版本域、搜索引用、多模态、附件解析与导出、测试治理、前后端联调、真实皮书案例和运行故障治理；随后又承担 DARPA 原生异步改造、Agent 会话与工作区、知识库 RAG、FAQ、前后端交互，以及共享 OCR 异步任务和 400 页 PDF 负载实验。本人进一步确认，这些工作中包括多次由自己主动推动的后端大型架构重构，而不是只按既定设计实现局部需求。
- 本人还主动推进团队协作 Skill、模块级 `AGENTS.md`、文档生命周期和工程协作规则。这类工作会降低团队后续理解、开发、评审和维护成本，属于扩大他人产出的工程杠杆，不能只按单个功能或 PR 数量估值。
- 六周周报中本人有 47 个顶层工作条目和 30 个明确 PR 链接。刘洋等成员的记录粒度更细、通常不附 PR，因此不能仅凭条目数推算工时或确定绝对名次；但从连续性、实现深度和跨模块范围看，本人的工程产出密度处于团队前列，与团队核心工程成员属于同一贡献组，不是普通实习辅助角色。
- 周报可见多项 DATGS PR 已合入，且包含设计、实现、联调、回归、实际案例和故障收口，因此不能概括为“缺少交付闭环”。南网事项的 owner 是揭熔阳，本人只是临时加入协助；最终合并责任不能据此转嫁给本人。本人确认此前 DATGS 主责事项均有闭环。
- 基于上述职责、主动发起的架构与协作治理以及持续产出，4000 元固定月薪与实际承担的工作明显失配。周报仍不足以确定唯一合理薪资，也不足以断言本人在团队绝对排名第一。

本人同时说明，当前已经形成“多说话就会多承担工作”的预期，因此即使想到一些问题也选择不主动说，并产生不想继续多干的反抗心理。这里应理解为激励失配下的防御性反应，不写成能力不足或单纯懒惰；这种策略短期减少无偿扩责，长期则可能让实际判断力和贡献继续不可见。

本人并不特别在意工资具体多或少，更在意公司没有明确的奖励机制。其核心诉求是贡献标准、观察周期、评价人、奖励结果和兑现时间可预期，而不是由管理者事后决定一次性奖金或是否涨薪。“先做 B 工资的工作，再从 A 工资涨到 B”如果缺少上述要素，只确定了员工提前付出，没有确定公司何时、按什么结果兑现，不能视为完整的激励契约。

本人当前对全职岗位价值的预期是月薪 30000 元，并认为 18000 元上限偏低。Jarvis 修正口径：此前 12000—18000 元是基于现有材料给出的保守可兑现估计，不是价值上限；30000 元可作为与核心 Agent 平台、后端架构和工程治理职责相匹配的目标价，但现有周报只证明职责、产出和工程杠杆，尚未由外部面试、正式职级或 offer 验证实际市场成交价。

## 当前任务与边界

2026年9月5日，汤少坤请求客观评估自身Agent开发能力，并结合学校背景调研BAT等大厂招聘要求、适合岗位及实习薪资；随后明确补充“可以去大厂官网看看”。尚未决定投递、离开现有实习或调整学业安排。

教育、学校所在地与实习事实以[身份页](/semantic/entities/you.md)为准；对学校和导师的披露遵守[Fayu实习披露边界](/semantic/methods/decisions/fayu-internship-disclosure-boundary.md)。2026年9月6日本人将求职地域限定在南京或上海，并指出上一轮字节调研不充分。北京、杭州、深圳、广州岗位移出当前候选，不据单条北京前端岗位判断字节整体匹配度。预计毕业年月、最早到岗日期、每周可线下出勤天数和持续月数仍需本人确认，不能从“研一”倒推毕业届。

## 本轮评估：Jarvis的暂定判断，不是本人确认的能力标签

- 现有材料更支持主投Agent应用工程、运行时/平台与研发提效岗位，而不是把大模型训练或研究算法岗作为当前主攻方向。
- [DATGS记录](/semantic/entities/projects/datgs/writing-agent-prompts.md)包含阶段中间件、确认恢复、权限、正文checkpoint、迁移及回归，也明确记录真实长会话、迁移与前端联调的验收缺口。本轮没有重新连接远端核验运行时源码，不能将历史测试数字视为当前通过结果。
- 本轮直接抽读`projects/okf-retrieval/src/okf_retrieval/core.py`及对应测试，确认索引更新锁、临时库替换、失败保护、访问边界及具体故障断言存在。未运行测试；Git署名与AI辅助产物不能直接证明个人独立设计、编码和调试能力。
- 现场编码、计算机基础、个人贡献边界、规模性能和端到端效果评测仍缺直接证据。建议以设计解释、现场修改和故障定位补证，而不是凭框架数量给出百分位或offer概率。
- 发现检索候选SQL在相关性评分前无排序截取500条；匹配文档超过500时存在漏掉更相关文档的风险，未确认当前数据已触发，未在求职调研中修改代码。

## 南京与上海候选：2026年9月6日补查

以下仅为调研快照；公开页面存在不等于仍有招聘名额，后续投递前重新核验。

证据边界：取得了Seed官网招聘正文；以下三个字节具体工程实习的正文主要来自牛客和JDWatch，对应官网详情尚未完整取到。不能把第三方在招标记解释为官方实时名额确认。没有登录、投递或联系招聘方。

- [字节上海App Infra AI Agent开发实习](https://www.nowcoder.com/jobs/detail/446931)：平台正文要求2027届及以后、扎实的软件工程基础和客户端研发经验；每周5天、至少4个月。职责直接包含Agent Harness、Skills & CLI、trace、Coding/Review/Validation及Trae集成。平台署名App Infra Leader，显示立即申请但未见投递起止日期；10—1000元/天标价跨度过大，排除出薪资估算。Jarvis判断工程方向贴合，但客户端经验不能忽略。
- [字节上海Data AML Agent基础系统研发实习转载](https://www.jdwatch.work/jobs/jjiicfu05)：对应[官方入口7664475145902491957](https://jobs.bytedance.com/campus/position/7664475145902491957/detail)，官网单岗正文未读取成功。转载标ByteIntern、2027届、毕业区间2026年9月至2027年8月。职责是方舟Agent评测基础设施、SWE-bench/Terminal-Bench/GAIA等接入、Harness统一运行协议、trace/成本/时延分析和DevOps Agent；要求Python或Go、Linux与容器化、上下文管理和长程执行机制。技术内容贴合但毕业资格优先；所读正文未列日薪和每周出勤/最短时长，不能自行填充。
- [字节南京数据平台Agent全栈开发前端实习](https://www.nowcoder.com/jobs/detail/461219)：本科及以上、每周4天、3个月，平台投递期2026-08-18至2026-09-30，300—500元/天。要求HTML/CSS/JS/TS与HTTP等Web基础、至少一门服务端语言；职责涉及Node/BFF、服务端接口与Agent Skill。更有学业地域兼容潜力，但确实偏前端/全栈，不能省略技术缺口；办公地址仍需核实。
- [Seed官方校招专项](https://seed.bytedance.com/zh/seedearlycareer)：官网区分应届生招聘（2026年9月至2027年8月毕业）和实习生招聘（2027年9月及以后毕业在读生），列出模型记忆、个性化、反馈应用、长程任务和多智能体RL等研究方向，强调技术见解和代表性工作。这一页没有把两类直接命名为ByteIntern/Research Intern，不要混称。[招聘首页](https://seed.bytedance.com/zh/career)的Code Agent等具体卡片标社招，不能当成上海实习JD。没有取得上海具体研究实习的完整资格和导师信息，不把顶会/博士条件自行加入硬门槛。
- [小米南京Miclaw岗位A13394](https://www.shixiseng.com/intern/inn_iko69x8u2zgn?pcm=pc_SearchList&utm_source=openai)：平台2026-08-12刷新，250—400元/天，硕士、每周5天、3个月；研发提效任务匹配，但深度学习要求不能忽略。

其余Aime、AI Platform及生活服务全栈线索未同时核实上海、实习身份及可读详情，暂不加入主候选。已排除一条500—1000元/天但实际城市在深圳的Agent/LLM岗位，不能用来估算上海薪资。

平台标价不是公司统一标准或个人offer；按日薪乘20个出勤日只能得到比较用折算额，不是保证月薪或税后收入。

## 下一步

先向本人确认毕业年月，决定Data AML的ByteIntern资格是否成立，再确认每周出勤、持续时长，以及客户端/前端基础。现有证据支持把字节纳入重点候选，而不是凭单条北京前端岗弱化字节。若继续评估能力，以一次针对现有项目的设计追问、现场编码及故障分析作为独立能力证据；用户尚未批准启动模拟面试、对外投递或联系招聘方。
