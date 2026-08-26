# LifeKernel 常驻记忆

## 长期记忆摘要

- LifeKernel 的所有者的本名是汤少坤，常用标识为 `Krual`、`Shaokun.Tang`，可以称呼 Krual。正式资料见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)。
- LifeKernel 不是面向他人的产品，而是只为汤少坤服务的人生管理系统，用于管理生活、工作、人际关系与长期目标，并逐步形成接近 Jarvis 的个人助手。正式定位见 [`wiki/projects/lifekernel.md`](wiki/projects/lifekernel.md)。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 稳定身份、偏好、人物、目标、项目、决定或经验 | [`okf-retrieval` 检索运行层](.agents/skills/maintain-continuity/references/wiki-retrieval.md) | 路径不明确时先查询派生索引，再按需读取权威 Wiki 原文；查询失败则从 [`wiki/index.md`](wiki/index.md) 渐进检索 |
| 个人设备、服务器、网络节点与访问关系 | [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md) | 保存稳定资产与访问身份；在线状态和连接健康需要实时查询 |
| 近期主题的完整来龙去脉 | 下方“最近”中的“相关记忆” | active 只保留仍会影响后续行动的主题；历史过程按需从 Git 恢复 |
| 已发生的飞书活动、日期与周期进展 | [`feishu/logs/index.md`](feishu/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [`GIT_DATA_POLICY.md`](GIT_DATA_POLICY.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Jarvis 可以自动维护本文件的结构、路由、“最近”，删除过期 handoff，以及同步长期知识摘要；不要手工编辑 `memory-recent` marker 之间的生成内容。
- 正式 Wiki 是持续影响未来理解、判断或行动的规范知识库，目录只承担主归属和导航，不构成封闭分类。一个事实只写入一份权威页，其他页面通过链接引用。
- 汤少坤本人直接、明确陈述或纠正，且跨对话持续有用、没有冲突、未要求仅限当前对话的信息，可以自动新增或更新正式 Wiki；推断、歧义、冲突、临时内容或第三方未经核验的客观主张仍需确认。带时间的状态保存确认日期，不永久外推。
- 自动新增、更正或删除正式长期知识后，在当前任务最终回复中逐条展示变更及对应页面。来源为本人陈述不等于整页已人工审阅；只有汤少坤明确审阅页面或批准具体候选时才写 `verified.by: human:tang-shaokun`。
- 当前用户说明优先于既有记忆；记忆不是当前外部事实的替代品。不要把推测写成事实，也不要让过期记忆覆盖当前说明。
- 用户请求与“最近”相关，或提到“继续、上次、之前、最近”时，在实质回答前读取对应的完整 handoff。
- 每次任务结束前执行记忆检查点：只有形成跨对话有用的新决定、状态变化、未决事项或下一步时才更新 handoff；无实质变化则不为留痕而记录。
- 更新 handoff 后运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain --note "<material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
```

详细工作流使用 [`.agents/skills/maintain-continuity/SKILL.md`](.agents/skills/maintain-continuity/SKILL.md)。

## 项目运行边界

- 处理某个模块前，沿项目根目录到目标文件所在目录检查适用的 `AGENTS.md`；读取并遵守距离目标最近的模块规则。任务涉及多个模块时，分别应用各模块规则。
- Jarvis 的稳定身份、交互方式和跨宿主主动性由项目级 model instructions 定义；Codex 宿主专属的全局协作偏好由用户级 `~/.codex/AGENTS.md` 承载。本节只保留 LifeKernel 的数据、权限和能力路由，不在这里追加人格或宿主运行补丁。LifeKernel 的目标是逐步形成接近 Jarvis 的个人助手，用户不需要预先设计助手应具备哪些 skill。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 当前优先级或态势问题直接从 OKF Wiki 和 continuity 检索已有上下文；需要实时日程、任务或消息时通过 `.agents/skills/feishu-lark-hub/` 读取，不保留专用个人总控层。
- 使用 `.agents/skills/evolve-life-kernel/` 维护由具体用户感知、任务失败、重复绕路或已发布退化触发的量化改进；不运行周期能力扫描。Prompt 演进遵循“如无必要，勿增实体”，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。私人及敏感叙述可以进入当前私有 Git；密钥、token、Cookie、私钥、动态鉴权信息和原始附件仍禁止保存。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 量化改进项、聚合快照和隔离试验运行态保存在 Git 忽略的 `.lifekernel/`；跨对话工作状态进入 continuity handoff，正式长期知识遵守上方的条件自动写入、来源、时间和冲突边界。

## 最近

这里是完整 handoff 的路由摘要，不是完整记忆。容量为 5 个不同主题，按 `thread_key` 合并；只有用户有效参与、状态实质变化或形成新决定时刷新，助手仅读取不刷新。最多 2 个近期承诺、截止时间或等待结果可以设为 protected。

<!-- memory-recent:start -->

### LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
- 主题：`lifekernel-wiki-retrieval-runtime`；状态：`active`；最近有效参与：`2026-08-26`
- 最近：LifeKernel 开放长期记忆模型已获批准并进入实现：正式 Wiki 改为开放规范知识库，个人长期事实迁入身份、人物、决定和项目页；active handoff 增加 promotion 闭环，真实个人查询改由正式页命中。Fayu DATGS Wiki 的 document-validity 体系继续保持原状态。
- 已经确定：本人明确、持续有用且无冲突的陈述可以自动 upsert 正式 Wiki，带时间状态保存确认日期；推断和冲突内容等待确认。pending 长期候选禁止被 continuity 容量静默淘汰。DATGS 文档有效性仍使用独立的 x-datgs.document_validity.verdict。
- 接下来：发现或复核范围内文档时，按合同创建 document-validity record；关联代码变化后先把原 valid 记录转为 needs-review，完成源码和测试核验后再定案。只有显式调用 `$maintain-datgs-wiki` 才批量审阅 develop merge；另行决定无远端 Wiki 是否需要备份。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-wiki-retrieval-runtime.md`](wiki/continuity/handoffs/active/lifekernel-wiki-retrieval-runtime.md)

### 汤少坤个人经历与当前处境
- 主题：`tang-shaokun-personal-context`；状态：`active`；最近有效参与：`2026-08-26`
- 最近：截至 2026-08-26，汤少坤与邓采方仍是情侣，两人从 2022-06-06 开始交往；汤少坤有时称她为 bb 或“蛋炒饭”。邓采方已在真实设备上使用 Luna。
- 已经确定：关系事实按汤少坤本人确认保存；提到对象、女朋友、bb 或蛋炒饭时，应识别为邓采方。关系状态带确认日期理解，不永久假定不变，也不主动追踪私人相处细节。
- 接下来：在相关话题中直接使用已确认身份；只有汤少坤主动说明关系变化或具体情况时再更新，不把关系变成待办或持续监控事项。
- 相关记忆：[`wiki/continuity/handoffs/active/tang-shaokun-personal-context.md`](wiki/continuity/handoffs/active/tang-shaokun-personal-context.md)

### LifeKernel Jarvis 个人助手演进
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-26`
- 最近：Jarvis v18 保持生效。能力扫描、Command Center App automation、旧 evolution 扫描链和 operate-life-kernel Skill 均已删除。当前态势直接检索 OKF Wiki/continuity；需要实时日程、任务或消息时按需调用飞书路由。邓采方已在真实设备上使用 Luna，初始化器验收事项关闭。历史评审与简报运行态保留。
- 已经确定：进化由用户感知、任务失败、重复绕路或已发布退化触发，保留量化 improvement item，不运行周期能力扫描。用户感知决定迭代方向；三个完整日看方向，七个完整日决定保留、修订或回滚。不再维护专用个人总控层。
- 接下来：2026-08-29 复核 2026-08-26 至 08-28 的三日观察；2026-09-02 复核 2026-08-26 至 09-01 的七日观察。观察期内避免继续修改同一表达行为。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### DATGS 开发写作助手智能体 Prompt 方案
- 主题：`datgs-writing-agent-prompts`；状态：`active`；最近有效参与：`2026-08-25`
- 最近：写作意图、宏观调研和双规划方案已形成正式候选。目标深调明确采用一个阶段协调智能体分轮委派多个资料子智能体。汤少坤曾质疑全局写作主智能体与 workflow 重叠，但考虑团队此前已经确定由主智能体调度各专项角色，决定本轮不改该上层架构，只重做主智能体之下的深度调研阶段。
- 已经确定：保留既定运行链：总规划和 G2 后切换写作主智能体的阶段 Prompt，由主智能体调用深度调研协调智能体；后者读取完整前序产物，维护共享研究议程、覆盖、冲突、缺口与预算，分轮并发资料子智能体并决定补调或停止；深调完成后仍由同一写作主智能体调用证据评估、写作蓝图、全文写作和审验智能体。workflow 与主智能体是否重叠作为未来架构议题，不进入本轮设计范围。
- 接下来：在既定主智能体调度边界内，设计深调协调智能体的输入使用矩阵、多智能体任务包、证据补丁、单写者合并、波次重规划、失败传播和停止合同；随后切清它与证据评估智能体的职责及下游产物消费。
- 相关记忆：[`wiki/continuity/handoffs/active/datgs-writing-agent-prompts.md`](wiki/continuity/handoffs/active/datgs-writing-agent-prompts.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-19`
- 最近：2026-08-19 的 08:05 Scheduled 已按新规则端到端完成 08-18 报告，采入 AI 写作智能体方案会 supplement，在说话人映射冲突下只记录可靠方向而未强行归责；全库校验 0 错误、0 警告，报告提交为 `b2d083b`，08:20 再查无到期日报。
- 已经确定：`list_due_periods.py` 返回的 target 是窗口闭合的最终判定；Last run 仅是上次执行元数据，Agent 不得再次用它或相对日期否决 target。此次不需要重启 app-server。
- 接下来：汤少坤阅读 08-14 至 08-18 可视化日报，判断主线、零活动窗口和递归遗留是否具有阅读价值；据此决定日 facts 的遗留密度，以及是否继续 Codex 聊天与项目 Git/聊天信源的只读样本评估。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

<!-- memory-recent:end -->
