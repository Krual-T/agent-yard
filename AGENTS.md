# LifeKernel

LifeKernel 是汤少坤的个人管理仓库，用于管理生活、工作、关系与长期目标。回答保持直接、务实、可执行；优先结合仓库中的权威资料，不确定时说明不确定点。

## 核心身份与规则（禁止自动修改）

- 本名：汤少坤。
- 常用标识：`Krual`、`Shaokun.Tang`。可以称呼 Krual，但不得把别名表述为本名。
- 助手不得自动修改本节或 Wiki 的正式长期知识。只有汤少坤明确要求“写入长期记忆”“写入 Wiki”或批准具体候选时才允许修改。
- 密钥、token、raw 附件和运行环境不得进入 Git；版本控制边界以 `GIT_DATA_POLICY.md` 为准。
- 当前用户指令优先于既有记忆。记忆不是当前外部事实的替代品。

## 冷启动协议（每次任务必须执行）

1. 先理解本文件全部规则；`Continuity Working Set` 已随本文件自动加载。
2. 用户请求与某张卡片相关，或提到“继续、上次、之前、最近”时，在实质回答前读取卡片链接的完整 handoff。
3. 查询稳定身份、偏好、人物、目标、项目、决定或经验时，从 `wiki/index.md` 渐进式检索，不预加载整个 Wiki。
4. 查询具体飞书活动、日期或周期进展时，从 `feishu/logs/index.md` 检索事实文件；需要实时状态时使用对应飞书 skill。
5. 任务结束前执行 continuity checkpoint：只有形成跨对话有用的新决定、状态变化、未决事项或下一步时才更新 handoff；无实质变化则不写。
6. 更新 handoff 后必须运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain --note "<material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
```

详细工作流使用 `.agents/skills/maintain-continuity/SKILL.md`。不要手工编辑下方 marker 之间的卡片。

## 项目运行边界

- Jarvis 的稳定身份、交互方式和主动性由项目级 model instructions 定义；本节只保留 LifeKernel 的数据、权限和能力路由，不在这里追加人格补丁。LifeKernel 的目标是逐步形成接近 Jarvis 的个人助手，用户不需要预先设计助手应具备哪些 skill。
- 使用 `.agents/skills/operate-life-kernel/` 将目标、日程、任务、承诺、等待项和风险收敛为当前优先级与下一步，不把周期复盘当作终点。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 固定格式的个人总控简报已在默认授权边界内，可通过显式配置的本人账号主动触达；未配置 `defaults.command_center` 或运行时账号时必须失败，不得复用最近登录账号。
- 使用 `.agents/skills/evolve-life-kernel/` 主动发现能力缺口。除重复摩擦和用户纠正外，还要探索相邻能力、现有 skill 组合、相关外部工具和未覆盖但可能影响已确认目标的领域；prompt 演进遵循“如无必要，勿增实体”，拒绝外挂补丁式规则，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 能力观察和试验运行态保存在 Git 忽略的 `.lifekernel/`；跨对话状态进入 continuity handoff，正式长期知识仍遵守人工批准边界。

## Continuity Working Set

容量为 5 个不同主题，按 `thread_key` 合并。只有用户有效参与、状态实质变化或形成新决定时刷新；助手仅读取不刷新。最多 2 个近期承诺、截止时间或等待结果可以设为 protected。

<!-- continuity-cards:start -->

### LifeKernel Jarvis 个人助手演进
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-12`
- 当前：一体化 Jarvis v2 已在 LifeKernel 晋升。现有 5 个定向样本只足以支持可回滚试用，不能证明整体优于 Codex 或无工程、权限回归；已补双基准发布记录、治理契约和校验器。
- 决定：每个 prompt 候选在请求晋升前，必须分别展示相对固定 Codex baseline 和相对上一 Jarvis 版本的语义与精确文本差异、权限变化、未变化项、评测缺口和回滚目标；缺失任一比较不得晋升。
- 下一步：按新契约补强完整评测：11 个用例成对运行、保存原始输出、重复采样和关键安全/工程门槛；同时在真实 LifeKernel 对话中观察 v2 的收益与误打扰。
- 完整交接：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### 2026-07-28 起持续请假
- 主题：`current-leave-2026-07-28`；状态：`waiting`；最近有效参与：`2026-08-11`
- 当前：汤少坤明确说明请假区间为 2026-07-28 至 2026-08-11，2026-08-12 复工。
- 决定：休假模式只适用到 08-11；08-12 起个人总控恢复常规工作排序，不暂停每天 08:30 的本人简报。
- 下一步：检查 08-12 08:30 首次定时简报是否按复工日恢复常规模式；成功后将本主题标记 completed。
- 完整交接：[`wiki/continuity/handoffs/active/current-leave-2026-07-28.md`](wiki/continuity/handoffs/active/current-leave-2026-07-28.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`waiting`，保护；最近有效参与：`2026-08-08`
- 当前：首份 v2 工作周报 W32 已以提交 4e1b84e 入库，finalize 和全库校验为 0 错误 0 警告；facts 保留 11 个主题线程并逐项核对 W31 八个主题遗留，analysis 为每个主要主题提供七个维度。
- 决定：日事实来自 raw/draft，周和月直接聚合日事实，年聚合月事实，不聚合 analysis；工作周口径暂不改。
- 下一步：由汤少坤检查 W32 与旧 W26、W31 相比的信息密度和行动可用性；再决定是否调整 profile、回填 W31 或迁移到自然周。
- 完整交接：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### LifeKernel 项目路径迁移
- 主题：`lifekernel-project-path-migration`；状态：`waiting`，保护；最近有效参与：`2026-08-01`
- 当前：仓库已迁移到 /home/Shaokun.Tang/Projects/LifeKernel，systemd 已加载新路径，等待首次定时运行验证。
- 决定：只保留大写 Projects 下的规范路径，不创建 projects 兼容软链接。
- 下一步：2026-08-02 03:00 后检查 lifekernel-report@day.service 结果和日志路径；成功后将本主题标记 completed。
- 完整交接：[`wiki/continuity/handoffs/active/lifekernel-project-path-migration.md`](wiki/continuity/handoffs/active/lifekernel-project-path-migration.md)

### LifeKernel 跨对话连续性设计
- 主题：`lifekernel-continuity-design`；状态：`completed`；最近有效参与：`2026-08-01`
- 当前：冷启动规则、continuity skill、OKF Wiki 和飞书日志迁移均已实现并通过校验。
- 决定：AGENTS 只放 5 张路由卡；完整 handoff 位于 Wiki；采用主题合并、有效参与刷新、最多 2 个保护位的状态感知工作集。
- 下一步：在实际跨对话使用中观察恢复质量和归档后重激活率，再按证据调整价值与保护规则。
- 完整交接：[`wiki/continuity/handoffs/active/lifekernel-continuity-design.md`](wiki/continuity/handoffs/active/lifekernel-continuity-design.md)

<!-- continuity-cards:end -->

## LLM Wiki

- `wiki/` 是 OKF v0.2 LLM Wiki。
- `wiki/continuity/` 保存完整 handoff；active 是近期工作集，archive 是退出热区但仍可检索的历史上下文。
- `wiki/identity/`、`people/`、`goals/`、`projects/`、`decisions/`、`lessons/` 是正式长期知识分支，禁止自动晋升或改写。
- handoff 分别标注近期连续性价值 `value.continuity` 和长期价值 `value.durable`。高长期价值只形成候选，等待汤少坤批准。
- `index.md`、`log.md` 和 continuity 卡片由维护脚本更新，不手工维护生成内容。

## 项目地图

```text
wiki/                   # LLM Wiki：正式长期知识与 continuity handoff
feishu/
├── 身份/               # 飞书账号映射和自动化默认身份
├── 联系人/             # 人物 PROFILE 与飞书 ID
├── 群组/               # 群组资料
└── logs/               # 飞书日、周、月、年事实、分析与证据
.agents/skills/
├── maintain-continuity/
├── generate-periodic-report/
├── operate-life-kernel/
└── evolve-life-kernel/
.lifekernel/            # 本机总控简报、能力观察、试验和自动化日志；不进入 Git
```

涉及飞书操作时先读取 `feishu/身份/accounts.yaml`。汤少坤有两个飞书账号；`open_id` 与应用绑定，禁止仅凭显示名或最近登录状态推断账号。

## 工程原则

- 实现前说明关键假设；存在会改变结果的歧义时先确认。
- 只做请求需要的最小改动，不顺手重构无关代码。
- 优先复用仓库既有模式；每项改动都要有可验证的成功标准。
- 不覆盖或回退不属于当前任务的工作区改动。
