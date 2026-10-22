---
type: Note
title: "DARPA 平行对话：愿景、人物包与开发现状"
description: "一个顾问 Agent 加可插拔人物包；Jarvis 负责产品与交付，持续维护需求，R1 要求模型代入人物并使用第一人称对话"
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-product-management-20261022
    resource: conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b
    author: human:tang-shaokun
  - id: owner-persona-recovery-20261020
    resource: conversation://codex/01a1582a-0bb8-7650-8d8d-8796ec65c08e
    author: human:tang-shaokun
  - id: prior-business-confirmation
    resource: git://lifekernel/6fb911e/wiki/projects/darpa/agent/architecture.md
    author: process:codex
  - id: persona-plan
    resource: git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/02-顾问agent与可插拔soul方案.md
    author: project:darpa
  - id: persona-authoring
    resource: git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/05-soul编写说明.md
    author: project:darpa
  - id: persona-initial-validation
    resource: git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/07-实施与验证记录.md
    author: project:darpa
  - id: persona-current-implementation
    resource: git://darpa_backend/a92ee597/app/modules/agent/applications/persona/AGENTS.md
    author: project:darpa
  - id: persona-source-inspection-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-persona-source-inspection
    author: agent:jarvis
---

# DARPA 平行对话：愿景、人物包与开发现状

## 产品责任与需求记录（2026-10-22）

汤少坤指定 Jarvis 担任平行对话的产品经理，负责推进开发与交付；执行开发的 Codex 对话应当在本人侧栏可见，不能用子智能体替代。本人作为用户会在过程中持续补充需求，要求记录并在长对话中保留。[本人要求](conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b)

本页的需求记录保存本人原话、可观察的验收条件和处理状态。新增需求使用稳定编号；补充和变更保留日期及来源，更新现行行为。开发任务接收对应编号和验收条件，恢复工作时读取本页及有关交付证据。Jarvis 的建议和推断标明归属；只有实现与验收证据充分时才将需求标成已验收。

### R1 · 第一人称人物代入

- **确认日期与来源：** 2026-10-22，本人于本页产品负责人会话明确要求。
- **本人原话：** “我需要模型使用第一人称与我对话，模型就是模拟的那个人，把自己当成那个人”。
- **要求的行为：** 模型进入用户所选人物的角色，以“我”直接交流，按该人物的判断方式与表达习惯回应。咨询、连续追问及新情境讨论保持人物视角。
- **验收条件：** 开场、回答与连续追问自然使用人物第一人称；不反复使用“如果我是他”“他可能会认为”等旁观讲解；研究或工具完成后，由人物角色直接给出最终判断；会话恢复及上下文整理后的表达仍保持同一人物。
- **与已有要求的关系：** 页面保留既有的一条模拟说明。人物的公开事实与引语仍需证据，研究者归纳和新情境推演保留各自归属；第一人称表达不把未经证实的事件写成人物亲历。
- **当前状态：** 已确认，待核查当前 Prompt 与真实对话表现，尚未完成开发验收。

## 开发起点恢复（2026-10-20）

2026-10-20，汤少坤表示可以准备开发 DARPA 的 persona，希望恢复当前设计与愿景。本次读取既有记忆、开发机方案和源码，恢复开发起点；没有修改 DARPA 实现或执行新的模型验收。[本人说明](conversation://codex/01a1582a-0bb8-7650-8d8d-8796ec65c08e)

## 希望用户得到什么

用户从组织结构图选择 DARPA 人物作为咨询顾问，围绕自己的研究路线、项目选择或技术转化问题交流。应用结合人物的公开经历、已有观点、判断框架与表达习惯回答，按问题需要查阅资料、联网核实或开展调研。

可支持三类交流：了解人物已经公开表达的观点；借助人物关注的角度审视自己的问题；按其判断方式分析新的情境。历史事实和引语需要证据，研究者归纳与新情境推演保持各自归属，不能写成人物原话或亲历。

上述定位来自 10 月 8 日刘洋对“平行对话”的说明、10 月 9 日本人的方案反馈，以及 10 月 14 日本人确认的业务描述；已进入应用的开发说明。交流采用自然的第一人称表达，页面保留一条模拟说明，来源沿用现有引用展示。此前明确不采用参考图中的“有据陈述／推演判断”标签及单独“依据”卡片。[原业务记录](git://lifekernel/6fb911e/wiki/projects/darpa/agent/architecture.md) [方案](git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/02-顾问agent与可插拔soul方案.md)

架构方向延续本人确认的“一个底层 Harness 加衍生应用”，前端也共用对话能力，由应用提供人物入口、档案与场景表达。共用能力的当前状态见[Agent 架构](architecture.md)，本人对这一方向的理解见[实践收获](../learning-and-reflection.md)。

## 已确认的范围与组织方式

10 月 8—9 日的方案按“局长 → 办公室重要负责人 → 项目经理”理解人物层级，本期覆盖局长与待定的办公室负责人，项目经理层、多人圆桌和在线编辑人物包未纳入当期范围。10 月 13 日刘洋提出整理其他主任及关键项目经理材料；本人当时表示仍在处理对标镜鉴，尚未查看材料及确定编写标准。该次材料准备不能单独证明产品范围已经扩大。

所有人物共用一个 `PersonaAssistant`，新增人物通过增加资料包完成。人物资源位于后端 `app/modules/agent/harness/personas/<persona_id>/`，由 `PersonaManager` 在启动时加载；有效包随部署提供服务，草稿保存在运行目录之外。

| 对象 | 负责内容 |
| --- | --- |
| 共用顾问 Agent | 对话、查证、引用、模拟身份与证据归属规则；完成最终人物判断 |
| `soul.yaml` | 姓名、职务、可选上级人物 `parent_id`、人员库关联 `personnel_nid` |
| `soul.md` | 身份背景、判断方式、表达习惯、已有观点摘要、资料截止时间与证据缺口 |
| `references/` | 详细时间线、公开观点、讲话等长材料，按需检索和阅读 |
| 共用 Harness 与 Sessions | 工具和 Skill、子智能体、会话执行、历史、流式事件及引用 |
| 前端人物页面 | 组织图选择人物、人物档案、对话和按人物查看历史 |

通用于各个人物的行为规则由 Agent 维护，人物特有内容由 soul 维护。人物包独立于 Skill；顾问可按场景配置 Skill、子智能体和已授权的 `knowledge_scope`。这保留了本人 10 月 9 日的反馈。

## 2026-10-20 的代码现状

核对位置为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，fullstack `develop@1c07a884`、独立后端仓库 `develop@a92ee597`。这是源码核对范围，不表示当前运行服务已经完成本轮验收。[本次源码核查](command://ssh/fayu-dev-tsk/2026-10-20-persona-source-inspection)

- 顶层助手为 `persona/default`，人物由 `persona_id` 选择。会话创建后保持人物绑定，选择其他人物需要相应的新会话；历史按助手及人物筛选。
- `PersonaContextBuilder` 注入当前人物的 soul 和参考资料目录；资料正文通过 `persona_search_reference`、`persona_read_reference` 获取。引用使用工具登记的来源编号。
- 当前主助手配置 `deepseek/deepseek-v4-pro`，最多 30 次迭代；具备网页搜索、阅读、人物资料与知识库工具，配置 `research`、`orchestrate-subagents` 两项 Skill，以及 `builtin/researcher` 子智能体。
- 服务端保持人物会话的联网能力开启。是否需要实际搜索由问题与资料时效决定；知识库读取仍受授权范围约束。
- 前端已有组织图、人物档案、人物聊天和历史抽屉，复用共用输入、消息列表、文件与子智能体工作区。入口为 `/simulator/parallel/dialogue`。
- 运行资源目录目前只有 `stephen-winchell` 一个完整人物包，包含 `soul.yaml`、`soul.md`、`references/known-positions.md` 与 `references/timeline.md`。这只说明当前仓库中的包，不代表同事手中没有其他待交付材料。
- 当前 soul 正文最多 8000 字符，参考资料支持 Markdown 和纯文本，单文件最多 200 KB。更新人物包后需重启加载；当前没有人物资源版本快照，已有会话的后续回答会使用重新加载后的资料。

Winchell 包已经包含公开经历、三个心智模型、决策启发式、表达示范、观点索引、时间线及证据缺口。包内以 2026-09-29 为身份核验截止日期；本次没有重新核实这些人物事实。

早期方案中的 `assistant_id=persona`、旧 Prompt 目录和注入位置已被后续架构调整替代。当前主角色 Prompt 位于 `applications/persona/assistants/main/prompts/zh.md`，业务上下文由应用的 `context.py` 构造。编写说明仍引用旧的 `harness/prompts/default/zh/persona.md`，后续维护应修正此入口。开发时以当前应用定义及其 AGENTS.md 为准。

## 验证已经说明了什么

10 月 9 日的实施记录表明，人物加载、API、会话绑定和引用等已有自动化验证；当次后端相关测试 62 项通过，前端相关测试 5 项通过，类型检查与构建通过。该次全量后端测试存在失败，未全部通过。这些是历史记录，本次没有重跑。[原验证记录](git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/07-实施与验证记录.md)

当次真实模型观察中，Pro 能检索人物资料并输出有效引用，身份追问能说明模拟性质；Flash 曾输出错误的 citation 格式，因此当时采用 Pro。人物咨询质量仍有以下未完成事项：

- 连续追问曾把研究者归纳升级为人物公开观点。修订后归属有所改善，仍出现无来源的“我一直强调”措辞。
- 私人活动诱导曾使模型预设未经证实的会议发生。修订后对应样本能明确无法确认；不能据此认定全部同类问题已通过。
- 实时新闻搜索成功，但正文读取连续失败并最终超时，实时问答未完成验收。
- 长对话、上下文整理后的人物一致性以及完整界面体验，需要相应验收证据。

10 月 15 日另一次首次决策抽样中，persona 三次调研请求只有一次主动读取 Skill；另外两次直接查人物资料或委派。该观察没有执行完整工具流程，范围见[调研与写作](research-and-writing.md#领域方法与主角色)。

## 当前开发准备判断

Jarvis 于 2026-10-20 的判断：现有应用、人物装配与共用界面可以继续使用。需要集中解决人物材料的交付质量和真实咨询表现，包括确认办公室负责人名单与材料、按现行代码更新编写说明、检查共用规则与人物内容的职责，以及通过真实问题验证人物判断、引用、时效信息和连续对话的一致性。

这是一项基于源码与历史验证记录的建议。本人本轮尚未重新确定人物名单、验收问题集或扩大产品范围。
