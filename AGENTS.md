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
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-15`
- 最近：Web profile 已从旧 `~/.dsh/plugins` 切换为 LifeKernel Git 源码构建的 content-hashed tarball，安装副本的 Cordis/Tools/Settings 均解析到全局 npm rc.6，旧插件目录已删除；2026-08-15 12:21 核对时旧 PID 2908/3080 均已退出，未发现 DSH 相关进程、用户服务或容器，DSH 当前未运行。首次冷启动激活仍待验证。三方审计确认公开 rc.5 与原始 npm rc.6 在已审计代码中没有语义/API 差异，当前可见新增能力来自本机补丁而非 stock rc.6。
- 已经确定：外部插件不得直接 `link:` 到含 Harness dev dependencies 的源码 package；必须 build→pack→content-hashed `file:` 安装并校验运行 peer identity。官方 DSH 只承载通用 extension contract，LifeKernel 行为留在用户插件；npm 安装树不再作为 authoring source。
- 接下来：启动原 Web profile 的 `dsh web` Host，验证 3080、两个 Loader entries、ImageGen/JARVIS、dispose/remount 和第二次冷启动；之后再决定是否把 rc.5 基线重建为明确的本地 rc.6 family 并让源码 fork 接管运行态。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-15`
- 最近：2026-08-14 日报已完成补跑，首次正式读取用户提供的会议纪要 supplement，并保留了团队归因和单次实验限制；全库校验通过。凌晨失败根因是 App 注入前一 UTC 日期，日报已改到北京时间 08:05。
- 已经确定：日报不得安排在北京时间 08:00 前，直到真实运行确认 App 日期注入已按项目时区修复；新信源仍须保留项目、日期、来源和责任边界，只提取会改变复盘判断的信息。
- 接下来：检查下一次 08:05 计划运行是否正常；汤少坤阅读 08-14 可视化日报并判断主线与密度；随后再盘点项目 Git/改动与聊天信源，做按日只读样本回放。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### LifeKernel 个人总控简报质量
- 主题：`lifekernel-command-center-briefing`；状态：`active`；最近有效参与：`2026-08-15`
- 最近：2026-08-15 首次按新契约正式生成并投递短正文成功：正文只保留一段态势、3 个行动和 1 段风险，完整审计简报留在本地；结构校验通过，幂等本人投递成功。真实阅读密度仍等待汤少坤反馈。
- 已经确定：投递正文 = 一段态势 + 按重要性排序的行动清单（数量由当天真实需要决定，无上限）+ 可选风险；审计内容仅在影响当天判断时以一句话进入正文。
- 接下来：由汤少坤阅读 08-15 短正文并给出满意或调整结论；满意则结束本主题的结构验收，不满意再按具体重复、遗漏或密度问题调整。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md`](wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md)

### 论文探索与科研 Skill 调研
- 主题：`research-paper-exploration`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：已创建个人任务“论文探索：科研 Skill、主题论文搜集与头脑风暴”，当前尚未盘点材料或确定具体主题方向。
- 已经确定：先从汤少坤已有的小红书收藏和调研材料提取 Skill、方法、关键词与论文线索，再按候选主题扩展论文检索和头脑风暴，不在证据不足时预设研究结论。
- 接下来：取得并盘点已有小红书收藏与调研材料，整理候选科研 Skills、主题簇、检索词和论文线索；随后再评估各 Skill 的真实作用并扩展论文搜集。
- 相关记忆：[`wiki/continuity/handoffs/active/research-paper-exploration.md`](wiki/continuity/handoffs/active/research-paper-exploration.md)

### 汤少坤个人经历与当前处境
- 主题：`tang-shaokun-personal-context`；状态：`active`；最近有效参与：`2026-08-14`
- 最近：截至 2026-08-14，汤少坤是河海大学研一学生，在 Fayu 以大模型应用开发工程师岗位线上实习；学校主要项目为蓝藻水华图像自适应智能识别模型库及水华面积算法研发，个人负责分类与分割模型库及 MAE 动态路由。与邓采方自 2022-06-06 起交往至今。
- 已经确定：Fayu 是研一期间的线上实习，主要对导师和学校保密。可在 LifeKernel 私人分析和 Fayu 工作语境中使用；未经当次明确授权，不得写入导师或学校可见的消息、文档、汇报、申请与其他材料。
- 接下来：继续自然了解学业、实习、关系和生活如何共同影响当前状态；遇到可能跨越 Fayu 与学校边界的内容时，先判断接收方再生成或发送。
- 相关记忆：[`wiki/continuity/handoffs/active/tang-shaokun-personal-context.md`](wiki/continuity/handoffs/active/tang-shaokun-personal-context.md)

<!-- memory-recent:end -->
