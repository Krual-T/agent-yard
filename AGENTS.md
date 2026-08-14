# LifeKernel 常驻记忆

## 长期记忆摘要

- 汤少坤是 LifeKernel 的所有者；本名是汤少坤，常用标识为 `Krual`、`Shaokun.Tang`。可以称呼 Krual，但不得把别名表述为本名。正式资料见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)。
- LifeKernel 不是面向他人的产品，而是只为汤少坤服务的人生管理系统，用于管理生活、工作、关系与长期目标，并逐步形成接近 Jarvis 的个人助手。正式定位见 [`wiki/projects/lifekernel.md`](wiki/projects/lifekernel.md)。
- 回答应直接、务实、可执行；优先结合仓库中的权威资料，不确定时明确说明。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 稳定身份、偏好、人物、目标、项目、决定或经验 | [`wiki/index.md`](wiki/index.md) | 从索引渐进检索，不预加载整个 Wiki |
| 个人设备、服务器、网络节点与访问关系 | [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md) | 保存稳定资产与访问身份；在线状态和连接健康需要实时查询 |
| 近期主题的完整来龙去脉 | 下方“最近”中的“相关记忆” | active 只保留仍会影响后续行动的主题；历史过程按需从 Git 恢复 |
| 已发生的飞书活动、日期与周期进展 | [`feishu/logs/index.md`](feishu/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [`GIT_DATA_POLICY.md`](GIT_DATA_POLICY.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Jarvis 可以自动维护本文件的结构、路由、“最近”，删除过期 handoff，以及同步已获确认的长期知识摘要；不要手工编辑 `memory-recent` marker 之间的生成内容。
- 新增或改变正式的身份、偏好、人物、目标、项目、决定或经验前，必须得到汤少坤明确要求或对具体候选的批准。批准后先更新 Wiki，再同步这里的必要摘要。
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

- Jarvis 的稳定身份、交互方式和主动性由项目级 model instructions 定义；本节只保留 LifeKernel 的数据、权限和能力路由，不在这里追加人格补丁。LifeKernel 的目标是逐步形成接近 Jarvis 的个人助手，用户不需要预先设计助手应具备哪些 skill。
- 使用 `.agents/skills/operate-life-kernel/` 将目标、日程、任务、承诺、等待项和风险收敛为当前优先级与下一步，不把周期复盘当作终点。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 固定格式的个人总控简报已在默认授权边界内，可通过显式配置的本人账号主动触达；未配置 `defaults.command_center` 或运行时账号时必须失败，不得复用最近登录账号。
- 使用 `.agents/skills/evolve-life-kernel/` 主动发现能力缺口。除重复摩擦和用户纠正外，还要探索相邻能力、现有 skill 组合、相关外部工具和未覆盖但可能影响已确认目标的领域；prompt 演进遵循“如无必要，勿增实体”，拒绝外挂补丁式规则，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 能力观察和试验运行态保存在 Git 忽略的 `.lifekernel/`；跨对话状态进入 continuity handoff，正式长期知识仍遵守人工批准边界。

## 最近

这里是完整 handoff 的路由摘要，不是完整记忆。容量为 5 个不同主题，按 `thread_key` 合并；只有用户有效参与、状态实质变化或形成新决定时刷新，助手仅读取不刷新。最多 2 个近期承诺、截止时间或等待结果可以设为 protected。

<!-- memory-recent:start -->

### LifeKernel Jarvis 个人助手演进
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：Jarvis v12 继续在 Codex 生效；Codex 0.147.0 的 `image_generation` 已为 stable/true，当前自定义 OpenAI provider 已按用户要求附加 `x-openai-actor-authorization: local-image-extension`，配置加载和 provider 可达性通过，实际生图仍待新任务验证。DSH 0.1.0-rc.6 的 `jarvis` preset 继续作为新会话默认，能力基底已按用户纠正从 standard 改为完整 cordis 创造模式，专属工具与 Skills 实测可用。
- 已经确定：DSH 使用按路由 `systemPromptPlacement=instructions` 保留基础指令替换语义；Jarvis persona 与 Codex v12 分开适配，DSH Jarvis 必须继承完整 cordis 创造模式而非 standard；本地 adapter patch 绑定 rc.6，升级时不得盲目复用旧文件。
- 接下来：在新 Codex 任务中执行一次真实 `$imagegen` 请求，确认自定义网关是否支持并透传图像生成；继续通过真实 DSH 创造模式任务观察 persona、运行时工具与权限判断。DSH 升级时先检查上游是否已有等价能力，再重做 wire test 与新会话身份验收。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### LifeKernel 个人总控简报质量
- 主题：`lifekernel-command-center-briefing`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：汤少坤已批准压缩方案并于 2026-08-14 实施完毕：投递正文与本地审计简报分离，所有固定数量上限取消，08-12/13/14 三份简报回放派生正文压缩约 80% 且硬日程、承诺、等待项未丢失，新校验全部通过。
- 已经确定：投递正文 = 一段态势 + 按重要性排序的行动清单（数量由当天真实需要决定，无上限）+ 可选风险；审计内容仅在影响当天判断时以一句话进入正文。
- 接下来：观察 08-15 首次正式计划运行投递的短正文效果，由汤少坤给出满意或调整结论；无需再确认结构性问题。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md`](wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md)

### LifeKernel Codex App 自动化迁移
- 主题：`lifekernel-codex-app-automations`；状态：`completed`；最近有效参与：`2026-08-14`
- 最近：Codex App 日报和总控首次正式计划运行均成功。总控于 08-14 08:35 使用显式 work-report 账号完成实时查询、简报校验，并以固定幂等键向本人投递；旧 systemd timers 继续停用。
- 已经确定：Codex App Scheduled 作为主调度器，当前 Agent 直接执行 skill，不嵌套 codex exec；旧 unit 和 runner 只作为回退保留。
- 接下来：迁移无待办；正常观察后续计划运行。桌面 App 升级后重新核对月、年任务的本地触发时间。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-codex-app-automations.md`](wiki/continuity/handoffs/active/lifekernel-codex-app-automations.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-14`
- 最近：日报已采用编辑式个人复盘并只使用飞书证据。2026-08-14 首次 Codex App 正式负载运行已成功生成 08-13 facts、analysis 和 visual.html，通过全库校验并提交 e6bd397；阅读价值仍待汤少坤实际验收。
- 已经确定：日报不设固定问题、标题、数量或纳入清单；事实准确、责任归因、个人 Note 与承诺的区分、证据边界是硬约束。Codex 聊天与 Fayu 均未进入正式复盘链路。
- 接下来：优先阅读 08-13 visual.html，核对“重新接入团队、忙碌感与 DSH 试探”的叙事是否真实有用；再决定是否压缩日报递归遗留，以及是否对 Codex 聊天做一次 7 天只读增量回放。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### 汤少坤个人经历与当前处境
- 主题：`tang-shaokun-personal-context`；状态：`active`；最近有效参与：`2026-08-13`
- 最近：汤少坤出生于 2003-02-22，农历正月二十二，生日按农历过；截至 2026-08-13 是河海大学研一学生，同时在 Fayu 进行线上实习。与邓采方自 2022-06-06 起交往至今，有时称她为 bb 或蛋炒饭。
- 已经确定：Fayu 是研一期间的线上实习，主要对导师和学校保密。可在 LifeKernel 私人分析和 Fayu 工作语境中使用；未经当次明确授权，不得写入导师或学校可见的消息、文档、汇报、申请与其他材料。
- 接下来：继续自然了解学业、实习、关系和生活如何共同影响当前状态；遇到可能跨越 Fayu 与学校边界的内容时，先判断接收方再生成或发送。
- 相关记忆：[`wiki/continuity/handoffs/active/tang-shaokun-personal-context.md`](wiki/continuity/handoffs/active/tang-shaokun-personal-context.md)

<!-- memory-recent:end -->
