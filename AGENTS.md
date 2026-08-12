# LifeKernel 常驻记忆

## 长期记忆摘要

- 汤少坤是 LifeKernel 的所有者；本名是汤少坤，常用标识为 `Krual`、`Shaokun.Tang`。可以称呼 Krual，但不得把别名表述为本名。正式资料见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)。
- LifeKernel 用于管理汤少坤的生活、工作、关系与长期目标，并逐步形成接近 Jarvis 的个人助手。
- 回答应直接、务实、可执行；优先结合仓库中的权威资料，不确定时明确说明。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 稳定身份、偏好、人物、目标、项目、决定或经验 | [`wiki/index.md`](wiki/index.md) | 从索引渐进检索，不预加载整个 Wiki |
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
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-12`
- 最近：`datgs-backend` 已完整克隆到 Git 忽略的 `fayu_projects/datgs-backend`，当前与 Fayu 服务器 `develop` 提交一致。服务器现有的是官方通用 `aliyun` CLI 的 `devops` 命令组，不是 `dev-zapi/yunxiao-cli`。
- 已经确定：Fayu 外部项目长期放在 `fayu_projects/`，不放 `.lifekernel/` 也不进入 LifeKernel Git。`dev-zapi/yunxiao-cli` 尚未安装，安装或接入前另行确认。
- 接下来：在确定云效数据采集工具前，先判断复用官方 `aliyun devops` 还是安装用户熟悉的 `dev-zapi/yunxiao-cli`；项目代码分析直接使用 `fayu_projects/datgs-backend`。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`waiting`，保护；最近有效参与：`2026-08-12`
- 最近：汤少坤已明确反馈现有日报和周报“信息看不懂，也没心情看”。这证明当前产物作为面向本人的产品已失败：它把机器审计所需的完整性、技术上下文和不确定性全部暴露给用户，却没有先回答“与你有什么关系、要不要行动”。
- 已经确定：日、周、月、年均以周期目录作为边界，facts 和 analysis 用固定文件名区分；来源引用只用与 sources[].resource 一致的相对 CommonMark 内联链接，禁止脚注扩展；来源 DAG 与工作周口径不变。
- 接下来：用 08-11 和 W32 做两份一屏人话摘要，先验证汤少坤能否快速理解并愿意继续看；再改造 profile。原始 facts 保留给机器追溯，用户层默认只显示与本人的关系、需要的决定、最多三个行动和可忽略内容。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### LifeKernel 跨对话连续性设计
- 主题：`lifekernel-continuity-design`；状态：`completed`；最近有效参与：`2026-08-12`
- 最近：AGENTS.md 已重构为常驻记忆入口，分为长期记忆摘要、记忆地图和“最近”；continuity 生成器与 skill 已同步新语义并兼容旧 marker 迁移。
- 已经确定：AGENTS.md 只保留必须始终在场的摘要和路由；完整记忆位于 Wiki，“最近”维持容量 5、主题合并、有效参与刷新和最多 2 个保护位。
- 接下来：在新任务与真实使用中观察回想命中率、常驻体积和长期知识确认边界，再按证据调整摘要与轮转规则。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-continuity-design.md`](wiki/continuity/handoffs/active/lifekernel-continuity-design.md)

### 2026-07-28 起持续请假
- 主题：`current-leave-2026-07-28`；状态：`completed`；最近有效参与：`2026-08-12`
- 最近：2026-08-12 复工日自动简报已正确恢复常规工作排序并成功投递，请假状态不再影响当前优先级。
- 已经确定：休假模式只适用到 08-11；08-12 起个人总控恢复常规工作排序，不暂停每天 08:30 的本人简报。
- 接下来：无需继续跟进；仅在解释 07-28 至 08-11 的活动缺口或 08-11 简报误报时回顾本记录。
- 相关记忆：[`wiki/continuity/handoffs/active/current-leave-2026-07-28.md`](wiki/continuity/handoffs/active/current-leave-2026-07-28.md)

### LifeKernel 项目路径迁移
- 主题：`lifekernel-project-path-migration`；状态：`waiting`，保护；最近有效参与：`2026-08-01`
- 最近：仓库已迁移到 /home/Shaokun.Tang/Projects/LifeKernel，systemd 已加载新路径，等待首次定时运行验证。
- 已经确定：只保留大写 Projects 下的规范路径，不创建 projects 兼容软链接。
- 接下来：2026-08-02 03:00 后检查 lifekernel-report@day.service 结果和日志路径；成功后将本主题标记 completed。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-project-path-migration.md`](wiki/continuity/handoffs/active/lifekernel-project-path-migration.md)

<!-- memory-recent:end -->
