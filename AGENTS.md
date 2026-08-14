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

### 汤少坤个人经历与当前处境
- 主题：`tang-shaokun-personal-context`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：截至 2026-08-14，汤少坤是河海大学研一学生，在 Fayu 以大模型应用开发工程师岗位线上实习；学校研究方向大致是蓝藻相关的计算机视觉，当前主要项目为蓝藻水华图像自适应智能识别模型库及水华面积算法研发，核心动态选模机制称为 MAE。与邓采方自 2022-06-06 起交往至今。
- 已经确定：Fayu 是研一期间的线上实习，主要对导师和学校保密。可在 LifeKernel 私人分析和 Fayu 工作语境中使用；未经当次明确授权，不得写入导师或学校可见的消息、文档、汇报、申请与其他材料。
- 接下来：继续自然了解学业、实习、关系和生活如何共同影响当前状态；遇到可能跨越 Fayu 与学校边界的内容时，先判断接收方再生成或发送。
- 相关记忆：[`wiki/continuity/handoffs/active/tang-shaokun-personal-context.md`](wiki/continuity/handoffs/active/tang-shaokun-personal-context.md)

### LifeKernel Jarvis 个人助手演进
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：DSH `ui-conversation` 的 `one handle, one scope` 加载失败已修复：根 `conversation` 不再跨 `session`/`session-maybe` 挂载 `chatStore`，改由非 Slot store 的逐会话 active-view registry 传递 Composer currency。空白 Hero 与已有 Chat 会话均经真实浏览器验证无 Loader、Slot 或控制台错误；3080 已发布新 revision。
- 已经确定：active view 是视图路由状态，不应通过把严格会话 store 提升到常驻根壳来共享；同一 store handle 必须始终留在单一 scope。JARVIS 视图感知通过插件实例注册表桥接，原生 `session-maybe` Composer 语义保持不变。
- 接下来：由汤少坤刷新当前 DSH 页面确认错误消失；随后继续原计划的 JARVIS 通信场、imagegen 包级清单和统一配置卡视觉验收。升级 rc.6 前使用新增版本绑定补丁与测试重放或迁移上游等价契约。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-14`
- 最近：日报已采用编辑式个人复盘并只使用飞书证据。2026-08-14 汤少坤主动提供当日下午“审验调研和测试结果汇报”智能纪要，已存入当日本机 supplements；日采集现会把此类 Markdown 补充材料加入 manifest 的 draft_sources。
- 已经确定：日报不设固定问题、标题、数量或纳入清单；用户主动提供的当日材料可进入本机补充证据层，但必须保留来源和可靠性边界，AI 纪要不能写成独立验证结论。Codex 聊天与 Fayu 均未进入正式复盘链路。
- 接下来：先确认 08-14 正式日报读取了会议补充证据并保持团队/个人责任边界；同时仍需阅读验收 08-13 visual.html，再决定是否压缩递归遗留及试验 Codex 聊天增量回放。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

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

<!-- memory-recent:end -->
