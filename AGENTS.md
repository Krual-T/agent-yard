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
| 近期主题的完整来龙去脉 | 下方“最近”中的“相关记忆” | active 是当前热区，archive 仍可检索 |
| 已发生的飞书活动、日期与周期进展 | [`feishu/logs/index.md`](feishu/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [`GIT_DATA_POLICY.md`](GIT_DATA_POLICY.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Jarvis 可以自动维护本文件的结构、路由、“最近”，以及已获确认的长期知识摘要；不要手工编辑 `memory-recent` marker 之间的生成内容。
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
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-13`
- 最近：已确认两个独立上游缺陷。直接原因是 Responses Lite 请求适配把已正确解析为替代项的自定义 `base_instructions` 清空顶层 `instructions` 后降级成普通 developer input，服务默认 Codex 基础层因此与 Jarvis 同时生效；另一个缺陷是共享 app-server 不消费线程级 `model_catalog`。当前全局关闭 Sol Lite 的 workaround 已在 Windows App 新任务验收为 NO。
- 已经确定：把全局 0.147.0 非 Lite 模型目录明确视为兼容 workaround，不视为根修。理想修复是在 Lite 协议/服务中保留自定义基础指令的替代语义；在服务端能力到位前，开源客户端应在 `BaseInstructionsProvenance::Custom` 时自动选择非 Lite，并让项目级模型目录真正参与线程模型解析。升级或上游修复后删除全局覆盖。
- 接下来：向 openai/codex 提交两个互相链接的 bug issue：主 issue 报告 Lite 把 `model_instructions_file` 从替代项转换为追加 developer item，导致两套身份叠加；独立 issue 报告共享 app-server 忽略线程/项目级模型目录，使 workaround 被迫扩大到全局。官方外部贡献实行邀请制，维护者邀请后再创建对应 PR。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### 汤少坤个人经历与当前处境
- 主题：`tang-shaokun-personal-context`；状态：`active`；最近有效参与：`2026-08-13`
- 最近：汤少坤出生于 2003-02-22，农历正月二十二，生日按农历过；截至 2026-08-13 是河海大学研一学生，同时在 Fayu 进行线上实习。与邓采方自 2022-06-06 起交往至今，有时称她为 bb 或蛋炒饭。
- 已经确定：Fayu 是研一期间的线上实习，主要对导师和学校保密。可在 LifeKernel 私人分析和 Fayu 工作语境中使用；未经当次明确授权，不得写入导师或学校可见的消息、文档、汇报、申请与其他材料。
- 接下来：继续自然了解学业、实习、关系和生活如何共同影响当前状态；遇到可能跨越 Fayu 与学校边界的内容时，先判断接收方再生成或发送。
- 相关记忆：[`wiki/continuity/handoffs/active/tang-shaokun-personal-context.md`](wiki/continuity/handoffs/active/tang-shaokun-personal-context.md)

### LifeKernel Codex App 自动化迁移
- 主题：`lifekernel-codex-app-automations`；状态：`waiting`，保护；最近有效参与：`2026-08-13`
- 最近：Codex App 当前 Agent 已完成一次总控直接执行：显式账号解析、飞书实时查询、简报生成与校验成功，并修复日报目录迁移后总控读不到前一日报的问题；当天已有旧投递，因此抑制重复发送，正式投递仍待 08-14 首次计划运行验收。
- 已经确定：Codex App Scheduled 作为主调度器，当前 Agent 直接执行 skill，不嵌套 codex exec；旧 unit 和 runner 只作为回退保留。
- 接下来：2026-08-14 03:01 后核对日报独立线程、飞书采集、报告校验和本地提交；08:31 后核对本人总控投递，成功后将本主题标记 completed。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-codex-app-automations.md`](wiki/continuity/handoffs/active/lifekernel-codex-app-automations.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-13`
- 最近：日报的编辑式个人复盘模型已进入周期 profile、自动运行 prompt 和 08-11 真实样本；事实层仍高召回，阅读层围绕个人主线、关系和转折自由成文。Prompt 备份也已按汤少坤的纠正从待跟进改为一次性 Note。
- 已经确定：日报不设固定问题、标题、顺序、数量或纳入清单，只以观察角度辅助判断；事实准确、责任归因、Note/承诺语义和证据边界是硬约束。当前只使用飞书，Fayu 继续延期。
- 接下来：由汤少坤阅读 08-11 的 visual.html 样本，判断它能否恢复这一天及信息之间的关系；再选一个包含本人主动记录的真实日期复测，并核对稳定的飞书记录入口。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### LifeKernel 跨对话连续性设计
- 主题：`lifekernel-continuity-design`；状态：`completed`；最近有效参与：`2026-08-12`
- 最近：AGENTS.md 已重构为常驻记忆入口，分为长期记忆摘要、记忆地图和“最近”；continuity 生成器与 skill 已同步新语义并兼容旧 marker 迁移。
- 已经确定：AGENTS.md 只保留必须始终在场的摘要和路由；完整记忆位于 Wiki，“最近”维持容量 5、主题合并、有效参与刷新和最多 2 个保护位。
- 接下来：在新任务与真实使用中观察回想命中率、常驻体积和长期知识确认边界，再按证据调整摘要与轮转规则。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-continuity-design.md`](wiki/continuity/handoffs/active/lifekernel-continuity-design.md)

<!-- memory-recent:end -->
