# LifeKernel 常驻记忆

## 长期记忆摘要

- 汤少坤的常驻要求：“记住第一性原理 确保每次都能想到”。每次判断和行动先从最终目标、基本机制和真实约束出发，抓住关键障碍并推进结果。完整执行规则见[活动Jarvis提示词的任务推进模块](.codex/model-instructions/latest.instructions.md#任务推进)。
- LifeKernel 的所有者的本名是汤少坤，常用标识为 `Krual`、`Shaokun.Tang`，可以称呼 Krual。正式资料见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)。
- LifeKernel 不是面向他人的产品，而是只为汤少坤服务的人生管理系统，用于管理生活、工作、人际关系与长期目标，并逐步形成接近 Jarvis 的个人助手。正式定位见 [`wiki/projects/lifekernel.md`](wiki/projects/lifekernel.md)。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 稳定身份、偏好、人物、目标、项目、决定或经验 | [`okf-retrieval` 检索运行层](.agents/skills/maintain-continuity/references/wiki-retrieval.md) | 路径不明确时先查询派生索引，再按需读取权威 Wiki 原文；查询失败则从 [`wiki/index.md`](wiki/index.md) 渐进检索 |
| 个人设备、服务器、网络节点与访问关系 | [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md) | 保存稳定资产与访问身份；在线状态和连接健康需要实时查询 |
| 小红书、抖音、B 站的本地收藏与增量入库 | [`私人收藏库续存入口`](wiki/continuity/handoffs/active/private-favorites-library.md) | 已留存内容先查本地统一索引；最新收藏按浏览器实读增量补齐，来源快照在 `data/favorites/` |
| 近期主题的完整来龙去脉 | 下方“最近”的 Wiki 路径 | 缓存卡只提供入口；命中后读取对应 Wiki 原文，未命中时查询 Wiki |
| 开始或继续晚间个人复盘、聊完后写日报 | [`周期复盘交互流程`](.agents/skills/generate-periodic-report/references/evening-review.md) | 每晚23:30准备后飞书通知；用 `daily_review.py plan/show` 恢复待聊日期，本人收尾才成稿 |
| 已发生的飞书活动、日期与周期进展 | [`feishu/logs/index.md`](feishu/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [`GIT_DATA_POLICY.md`](GIT_DATA_POLICY.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Jarvis 可以自动维护本文件的结构、路由和“最近”热缓存；缓存淘汰只删除卡片，不删除、移动或降级 Wiki 页面。不要手工编辑 `memory-recent` marker 之间的生成内容。
- 正式 Wiki 是持续影响未来理解、判断或行动的规范知识库，目录只承担主归属和导航，不构成封闭分类。一个事实只写入一份权威页，其他页面通过链接引用。
- 汤少坤本人直接、明确陈述或纠正，且跨对话持续有用、没有冲突、未要求仅限当前对话的信息，可以自动新增或更新正式 Wiki；推断、歧义、冲突、临时内容或第三方未经核验的客观主张仍需确认。带时间的状态保存确认日期，不永久外推。
- 自动新增、更正或删除正式长期知识后，在当前任务最终回复中逐条展示变更及对应页面。来源为本人陈述不等于整页已人工审阅；只有汤少坤明确审阅页面或批准具体候选时才写 `verified.by: human:tang-shaokun`。
- 当前用户说明优先于既有记忆；记忆不是当前外部事实的替代品。不要把推测写成事实，也不要让过期记忆覆盖当前说明。
- 用户请求明确命中“最近”主题时，在实质回答前读取对应 Wiki 原文。只说“继续、上次、之前”且可能对应多个主题时，结合当前任务和缓存消歧，不能仅凭词法相关性擅自选页；“我最近在做什么”应聚合缓存卡，而不是把一次 Wiki 查询的 top1 当成全部近期状态。
- 每次任务结束前执行记忆检查点：只有形成跨对话有用的新决定、状态变化、未决事项或下一步时才更新 handoff；无实质变化则不为留痕而记录。
- 更新 handoff 后运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain --note "<material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
okf-retrieval sync --wiki-root wiki
```

`maintain` 生成 Wiki 导航、更新日志和热缓存，`check` 检查这些 LifeKernel 路由是否同步；`sync` 会先执行完整 OKF 校验，再更新派生 SQLite 索引并返回 freshness，无需重复运行 `validate` 和 `status`。

详细工作流使用 [`.agents/skills/maintain-continuity/SKILL.md`](.agents/skills/maintain-continuity/SKILL.md)。

## 项目运行边界

- 处理某个模块前，沿项目根目录到目标文件所在目录检查适用的 `AGENTS.md`；读取并遵守距离目标最近的模块规则。任务涉及多个模块时，分别应用各模块规则。
- Jarvis 的稳定身份、交互方式和跨宿主主动性由项目级 model instructions 定义；Codex 宿主专属的全局协作偏好由用户级 `~/.codex/AGENTS.md` 承载。本节只保留 LifeKernel 的数据、权限和能力路由，不在这里追加人格或宿主运行补丁。LifeKernel 的目标是逐步形成接近 Jarvis 的个人助手，用户不需要预先设计助手应具备哪些 skill。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 当前优先级或态势问题直接从 OKF Wiki 和 continuity 检索已有上下文；需要实时日程、任务或消息时通过 `.agents/skills/feishu-lark-hub/` 读取，不保留专用个人总控层。
- 使用 `.agents/skills/evolve-life-kernel/` 维护由具体用户感知、任务失败、重复绕路或已发布退化触发的量化改进；不运行周期能力扫描。Prompt 演进遵循“如无必要，勿增实体”，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。私人及敏感叙述可以进入当前私有 Git；密钥、token、Cookie、私钥、动态鉴权信息和原始附件仍禁止保存。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 已确认的量化改进项与聚合快照保存在 Git 跟踪的 `improvements/`，原始实验材料留在其忽略的 `evidence/`；跨对话工作状态进入 continuity handoff，正式长期知识遵守上方的条件自动写入、来源、时间和冲突边界。数据位置统一遵守 `GIT_DATA_POLICY.md`，不得把 `.lifekernel/` 当成通用忽略桶。

## 最近

这里是 Wiki 页面入口的热缓存，不是事实摘要或独立记忆。容量为 5；真实使用页面时可升温，超出容量只移除最冷卡片。最多 2 个页面可固定，固定只影响缓存淘汰，不影响 Wiki 生命周期。

<!-- memory-recent:start -->
- [河海硕士学业与蓝藻项目规划](wiki/continuity/handoffs/active/hhu-masters-research-planning.md) — 恢复硕士培养约束、蓝藻项目交付与 Agent 论文选题探索的独立行动线
- [LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](wiki/continuity/handoffs/active/lifekernel-wiki-retrieval-runtime.md) — 恢复 OKF 检索运行层、LifeKernel 记忆路由和 DATGS 开发者 Wiki 的当前状态
- [LifeKernel Jarvis 个人助手演进](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md) — 恢复当前 Jarvis 版本、演进原则、观察承诺和需要显式授权的后续工作
- [DATGS 写作 Assistant 统一 Agent Runtime 重构](wiki/continuity/handoffs/active/datgs-writing-agent-prompts.md) — 恢复写作 Assistant 统一会话架构、阶段中间件、中文 Workspace、正文 checkpoint 与当前验证状态
- [LifeKernel 周期复盘 v2 改造](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md) — 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界 <!-- memory-recent:fixed -->
<!-- memory-recent:end -->
