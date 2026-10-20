---
type: Integration Note
title: Codex 对话标题插件：图标偏好与运行维护
description: "语义图标偏好与本机 0.5.8 维护边界；2026-10-20 上游 PR #1 已按评审收紧为每检查点补救一次，57 项测试通过"
tags: [codex, plugin, titles, workflow]
status: stable
sources:
  - id: owner-request
    resource: conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b
    author: human:tang-shaokun
  - id: upstream
    resource: https://github.com/znbsf/codex-task-title-organizer/tree/50ee5fdeced03abe7a18da5db06aaf6e525d8739
    author: znbsf
  - id: installation
    resource: command://codex-task-title-organizer/install-verification/2026-10-10
    author: agent:jarvis
  - id: missed-title-diagnosis
    resource: conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc
    author: agent:jarvis
  - id: hooks-documentation
    resource: https://learn.chatgpt.com/docs/hooks
    author: OpenAI
  - id: stop-recovery-approval
    resource: conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc
    author: human:tang-shaokun
  - id: sqlite-state-approval
    resource: conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc
    author: human:tang-shaokun
  - id: multi-host-title-diagnosis
    resource: conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf
    author: agent:jarvis
  - id: installed-title-routing-code
    resource: command://codex-desktop/2026-10-18-title-host-routing
    author: system:local
  - id: owner-lab-dorm-title-comparison
    resource: conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf
    author: human:tang-shaokun
  - id: recent-five-stop-audit
    resource: conversation://codex/01a15227-d4ca-7fd2-9e5d-a9fe0aafc819
    author: agent:jarvis
  - id: tui-receipt-fix-approval
    resource: conversation://codex/01a15227-d4ca-7fd2-9e5d-a9fe0aafc819
    author: human:tang-shaokun
  - id: resumed-turn-confirmation-proposal
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: agent:jarvis
  - id: resumed-turn-fix-and-skill-prompt-approval
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: human:tang-shaokun
  - id: native-hook-name-diagnosis
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: agent:jarvis
  - id: native-title-hook-probe
    resource: command://codex-task-title-organizer/native-hook-name-probe/2026-10-19
    author: agent:jarvis
  - id: live-title-hook-refresh
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: agent:jarvis
  - id: main-agent-only-approval
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: human:tang-shaokun
  - id: side-chat-filter-fix
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: agent:jarvis
  - id: upstream-scope-fix-pr
    resource: https://github.com/znbsf/codex-task-title-organizer/pull/1
    author: agent:jarvis
  - id: upstream-combined-pr-request
    resource: conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe
    author: human:tang-shaokun
  - id: semantic-markers-approval
    resource: conversation://codex/01a15895-6918-7301-8ac6-fa0a30c23e53
    author: human:tang-shaokun
  - id: upstream-checkpoint-review
    resource: https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292399719
    author: znbsf
  - id: upstream-checkpoint-review-response
    resource: https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292715906
    author: agent:jarvis
---

# Codex 对话标题插件：图标偏好与运行维护

## 当前图标偏好

2026-10-20，汤少坤确认以后统一使用下表，并授权按历史标题已有颜色替换开头图标。此前讨论过的放大镜评审、试管测试等方案均由最终选择取代；“实验”是本人澄清的笔误，正式类别为“验证、测试”。[本人确认](conversation://codex/01a15895-6918-7301-8ac6-fa0a30c23e53)

| 工作类型 | 使用图标 | 历史颜色 |
| --- | --- | --- |
| 分析、诊断 | 🤔 | 🟥 |
| 修复、实现 | 🛠️ | 🟦 |
| 验证、测试 | 🩺 | 🟩 |
| 交付、同步 | 🚀 | 🟪 |
| 审查、评审 | 📝 | 🟧 |
| 文档、汇报 | 🖊️ | 🟨 |
| 环境、工具、自动化 | ⚙️ | 🟫 |

偏好通过本机 / DT-Home 用户级 `/home/Shaokun.Tang/.codex/AGENTS.md` 部署，使用插件已有的自定义标记机制。本会话已收到更新后的用户级指令；新会话读取该指令后采用此表，已有会话再次读取后按此表维护。插件的格式、2/4/10 检查点、成功回执及 Stop 规则继续由原 Skill 和 Hook 维护，安装版本保持 `0.5.8+local.20261020`。Fayu 的用户级配置本次未变更。恢复插件默认样式时移除用户级文件中的“Codex 标题图标偏好”节；历史标题如需恢复，可按此表逆向替换。

偏好适用于全部标题生成与改名：App 的初始短标题使用同一图标表，保留短标题格式；插件检查点再按完整格式整理。此前“使用 `organize-codex-task-titles` 时”的限定已于同日修正，依据见下节。

本次迁移只按已有颜色替换标题首个标记，保留后续文字。正在运行的其他对话与没有颜色标记的标题跳过；不改变置顶、归档或分组状态。

当日通过 App 任务工具扫描 96 条：未归档最近 50 条、5 条置顶，以及本机全部 41 条归档。38 条历史标题迁移成功并通过重新列表确认；当前对话另按实际工作改为 `⚙️ Codex｜codex-task-title-organizer｜配置｜语义图标：默认切换与历史标题迁移`。跳过 3 条仍在运行的其他对话及 52 条没有颜色标记的标题。2 条归档对话改名返回 `no rollout found for thread id`，未重试或修改归档状态：

- [Worktree 直提 PR：规则解耦与冲突控制](conversation://codex/01a157b9-466b-7812-884d-d304e2e3f662)；
- [角色设定：兼容性与规则冲突](conversation://codex/01a14354-47b4-7f31-9ed9-40ea64cee363)。

未归档列表接口每次最多返回 50 条普通任务，且未提供翻页参数；更早的未归档任务未被本次遍历。上述数量是此次可列出范围的结果，不代表全部历史任务均已迁移。

### 2026-10-20 初始标题仍使用颜色

本人指出 `🟥 排查 DARPA 执行错误` 仍使用颜色。App 任务工具确认[该对话](conversation://codex/01a159aa-5843-7a00-8009-df655b234e10)仍在首个执行回合，没有标题整理 Skill 或改名工具调用记录。本次按已授权的颜色映射将其改为 `🤔 排查 DARPA 执行错误`，原生工具返回对应对话 ID 和目标标题。

本机 App `26.1013.40934` 的安装代码确认，初始标题由独立的 `thread_title` 临时会话生成，关闭插件与 Hook；主会话的标题插件默认到第 2 次用户输入才触发。最初写入的用户级偏好只限定“使用标题整理 Skill 时”，没有明确覆盖这条初始生成路径。现已在原位置改为适用于全部 Codex 标题生成，保留 2/4/10 节奏、插件代码及 App 安装包。没有读取 App 数据库或会话文件，也没有向目标对话发送消息。

这次已验证点名标题的实际改名；对规则范围的修正不等于已观察到下一条新对话的自动初始标题，后续仍应以真实生成结果确认。不能仅凭这条红色标题断言用户级规则没有加载，或把插件未到检查点误写成插件改名失败。

## 当前安装与上游状态

截至 2026-10-20 09:40，本机已安装 `0.5.8+local.20261020`，补齐临时侧聊过滤，只维护持久主会话标题。0.5.7 只识别了子智能体，侧聊没有相同身份字段，仍会触发提醒；本轮已刷新承载已确认侧聊的实际宿主，尚未观察该用户侧聊后续的完整交互。此前在 0.5.6 上刷新实际宿主后，已观察到 RustFS 与公共 T0 的真实成功回执入库、Stop 正常结束。相关修复、验证和生效边界见文末记录。

同日按本人要求，将本地通用修复汇总到插件上游的同一份 [PR #1](https://github.com/znbsf/codex-task-title-organizer/pull/1)，包含作用范围过滤、App/TUI 工具兼容、成功确认与 Stop 兜底、SQLite 状态生命周期和升级说明。晚间按维护者反馈追加 `93e6903`，将自动补救收紧为每个实际发出的检查点最多一次；当前共 3 个提交、10 个文件，本地 57 项测试通过。GitHub CI 待维护者批准运行，PR 待继续审阅；本机安装继续使用上述 0.5.8，尚未应用这次补救边界调整。

2026-10-10，汤少坤要求完整接入调研中的第一个项目 `znbsf/codex-task-title-organizer`，同时接入 Fayu 开发机。明确采用原版先用一段时间，从使用感受中判断需要哪些个性化，不先按 Jarvis 的设想简化或重写规则。本次没有约定试用结束日期，也没有创建定期维护任务。[本人要求](conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b)

## 已安装范围

2026-10-10 安装验证时，两边 Codex CLI 均为 `0.156.0`，插件 ID 均为 `codex-task-title-organizer@codex-task-title-organizer`，版本为 `0.5.0+codex.20260902073352`，对应上游提交 `50ee5fdeced03abe7a18da5db06aaf6e525d8739`。

| 宿主 | 用户 | 市场来源 |
| --- | --- | --- |
| LifeKernel 本机 / DT-Home | `Shaokun.Tang` | `/home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer`，保留上游 Git checkout |
| Fayu 开发机 `fayu-dev-tsk` | `tsk` | GitHub `znbsf/codex-task-title-organizer`，`main` 分支，由 Codex 管理市场副本 |

本机 GitHub Git TLS 连接在直接访问和代理访问下均失败，因而从开发机复制其已拉取的完整原版 checkout，再按上游支持的本地市场方式安装。两边安装缓存与各自原版插件目录逐文件比较一致，源码没有改动。安装位置均位于各用户的 `.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/` 下。

已通过 Codex 原生插件安装命令启用插件。Jarvis 审查实际 Hook 命令及脚本后，通过 `hooks/list` 和 `config/batchWrite` 为这两个具体 Hook 写入当前定义的信任记录，再核验为 `enabled: true`、`trustStatus: trusted`。未放开其他 Hook；这属于本人本次完整接入请求的实施范围，不代表以后自动安装其他插件。

## 原版行为

- 默认第 2、4、10 次被插件观察到的用户输入产生标题检查提醒，后续检查按上下文是否发生实质变化决定是否改名。
- 标题格式保留 `标记 领域｜项目或仓库｜工作类型｜具体对象：目的或症状`，默认使用上游颜色块。
- 保留 `UserPromptSubmit` Hook 与精确匹配标题工具的 `PostToolUse` 观测器。
- 侧栏分组路由默认关闭；没有创建自定义配置、个人优先级映射或批量重命名历史对话。
- 插件规则由其安装包内的 `organize-codex-task-titles` Skill 维护，不复制进 LifeKernel 提示词。

## 验证与使用边界

2026-10-10 两边各运行上游自带的 23 项测试，全部通过；独立 app-server 的 `skills/list` 均识别到启用的 `codex-task-title-organizer:organize-codex-task-titles`，无技能加载错误。`hooks/list` 确认两个 Hook 均启用且受信任。

当前对话已按插件原版规则调用原生标题工具，成功改为 `🟫 Codex｜LifeKernel｜接入｜标题插件：本机与开发机试用`。这是一次实际标题写入验证，不等于自动检查节点已经在真实聊天中触发。

通过常驻 daemon proxy 进行额外只读核验时，两边的 `initialize` 均超时，未据此判断活动会话已热加载。没有重启或中断正在使用的 Codex 服务。按上游安装说明，刷新或重启客户端后用新对话开始试用；后续真实聊天中观察第 2 轮提醒和标题变化，确认自动链路实际表现。

## 2026-10-18 多轮对话后仍漏改的排查

汤少坤反馈部分对话经过多轮交互仍保留普通标题，并提供 `DT-Home / LifeKernel` 侧栏截图。`DT-Home` 是本机的回环 SSH 入口，不能因显示名不同就推断另一台主机漏装插件。[设备与访问](../infrastructure/devices-and-access.md)

当日只读检查确认本机 CLI 为 `0.162.1`，插件仍为上述原版版本且启用；独立 app-server 的 `hooks/list` 返回两个 Hook 均为 `enabled: true`、`trustStatus: trusted`，无加载错误。本次真实对话收到默认第 2 轮的开发者提醒，随后原生标题工具成功返回当前对话 ID 与标题 `🟥 Codex｜LifeKernel｜排查｜自动标题：多轮对话仍漏改`。这些结果确认当前对话的提醒与写入链路可用，不能替代其他对话的逐条核验。[排查记录](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

已安装脚本 `title_turn_trigger.py` 的逻辑及纯内存复现实验确认：

- 计数单位是插件观察到的唯一 `turn_id`；相同 ID 的额外输入不增加计数。安装前的历史轮次不回溯计入。
- `_handle_user_prompt` 发出提醒时立即记录 `fired_thresholds`，下一新轮次清空上轮待观察记录；它不根据标题是否写入成功补发提醒。
- 模拟 30 个不同轮次且始终不调用标题工具，提醒只出现在第 2、4、10 轮；第 11～30 轮无提醒，最终完成观测数为 0，也没有待处理记录。
- 第 10 轮的提示只要求项目、工作类型、对象或目的发生实质变化时改名，没有要求补齐此前一直未规范化的标题。因此前两个节点漏执行后，主题不变的对话还可能在最后节点跳过。
- `PostToolUse` 仅记录匹配的工具调用已完成，不读取响应确认改名成功。用带错误结果的合成事件调用观测函数，仍会记录完成；这符合原版对“完成观测”的定义，不能将该字段解释为成功次数。[官方 Hook 语义](https://learn.chatgpt.com/docs/hooks#posttooluse)

上述实验已证明原版存在漏执行后的恢复缺口，能够解释“继续聊很多轮仍不改名”。截图各条对话具体属于未触发、模型跳过、回合中断还是工具失败，本次未逐条取得证据；不把机制复现写成每条对话的确定根因。另有待核实的工具名适配点：插件只匹配 `mcp__codex_app__set_thread_title`，当前代码模式暴露的是 `codex_app__set_thread_title`；展示名差异不足以证明真实 Hook 事件漏记。

初步建议是保留第 2/4/10 轮节奏，在后续用户输入时有限补试。诊断阶段只修改了当前对话标题；随后汤少坤选择改用下面的 Stop 兜底方案。

## 2026-10-18 已批准的 Stop 兜底

汤少坤明确要求“就改 stop 吧”，并询问如何检查标题是否已改。按该方向在本机插件市场仓库创建 `dev/title-stop-fallback` 工作树，完成后提交 `cda04bf` 并快进合入该仓库的 `main`。本机 / DT-Home 通过原生插件命令升级为 `0.5.1+local.20261018`；Fayu 安装本次未变更，仍按前述原版维护。[本人选择与实施](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

- `PostToolUse` 只处理标题工具的原生名称和 MCP 名称。输入必须指向当前 Codex 对话；结果无错误、返回 `threadId` 等于 Hook 的 `session_id`、返回 `title` 等于提交值时，才记录 `title_write_confirmed: true`。支持工具原生 JSON 回执及 MCP 的结构化结果、单段 JSON 文本结果。
- 检查的是调用当时目标标题已被设置，提交相同标题也算完成。不会扫描侧栏或比较旧标题，也不能据此保证之后没人覆盖标题。标题输入和输出只在内存比较，不写入插件状态；不读取聊天内容。
- 首个配置节点到达后，首次命名尚未确认，或之后明确尝试更新但回执失败时，`Stop` 让当前回合补做一次。用 `stop_hook_active` 和已补做回合的匿名标识防止重复续跑；仍未确认时给出提示并结束。已有成功记录且本轮允许跳过细化时，不强迫改名。
- 保留第 2/4/10 轮正常提醒。旧版完成观测不冒充成功回执，因此旧对话即使已超过 10 轮，恢复使用后仍可补做一次确认；不会扫描或唤醒闲置对话。用户中断后，到下一实际交互回合再处理。

验证：32 项单元及打包命令测试全部通过，覆盖失败回执、错误任务 ID、错误标题、MCP 包装、续跑上限、中断恢复、旧状态升级、关闭配置和原有侧栏路由；Skill 格式校验通过。安装缓存与已提交插件目录逐文件一致。独立 app-server 的 `hooks/list` 确认三个 Hook 均启用、受信任并指向新版本。新增 Stop 与更新后的精确匹配器按本次明确修改请求完成审查和原生信任配置，没有放开其他 Hook。

生效边界：常驻 daemon 的版本查询返回 `0.162.1`，但通过其 proxy 发送 `initialize` 的只读查询仍超时，未确认当前进行中的对话已经热加载新定义。本次没有重启 daemon 或中断活动对话；不能把安装验证或合成回放当作真实聊天中 Stop 自动补做已验收。后续实际交互先观察，必要时刷新客户端；如需重启，仍先检查其他任务占用。

快速回退可通过原生配置将 `hooks.state."codex-task-title-organizer@codex-task-title-organizer:hooks/hooks.json:stop:0:0".enabled` 设为 `false`，保留正常检查和已写标题。原版源码仍保留在 `50ee5fd`；恢复整个原版时注意旧版不认识 v6 状态，会重新计数。量化追踪流程已退役，旧改进项已按本人要求删除，见[退役记录](lifekernel-evolution-effectiveness.md)；插件自身继续使用与维护。

## 2026-10-18 SQLite 状态与最终收尾

在讨论“第 10 轮检查后应清掉状态，但删除整份记录会让下一轮重新计数”后，汤少坤明确要求“用 SQLite 实现吧”。据此继续在本机既有工作树实施，提交 `6d47478` 并快进合入插件仓库 `main`，安装版本升级为 `0.5.2+local.20261018`。Fayu 本次仍未变更。[本人选择与实施](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

- 运行状态改存 `PLUGIN_DATA/title-state.sqlite3`，是插件自有数据库，不读写 Codex 的数据库。`sessions` 表一段对话一行，列为 `session_key`（沿用对话 ID 的 SHA-256）、`done`、`state_json`；过程状态仍只含匿名回合标识、小型计数与确认标记。SQLite 事务替代每对话一个 JSON 和锁文件。
- 保留默认 2/4/10 检查。中间节点允许跳过无变化的细化；最后一个配置节点必须写入一次目标标题，即使文字不变也取得成功回执。进入最终节点时清除早期的成功标记，旧回合延迟返回的回执不能冒充最终确认。
- 最终节点或之后的补做取得当前回合成功回执后，原子写入 `done = 1, state_json = NULL`，清掉过程数据。以后该对话的 Hook 直接返回，不继续计数、更新状态或重发提醒；修改检查节点也不重新激活完成记录。失败的最终检查保留状态，按已有 Stop 上限在本回合或后续实际交互中恢复。
- 旧版 v2～v6 JSON 在对应对话下次触发 Hook 时单次导入，保留已累计轮数与已发提醒。已超过末次节点的旧状态需要一次新的成功确认。SQLite 入库后优先，旧 JSON 与锁文件保留作回退依据，不再由新版写入；没有扫描闲置对话。新对话不再生成独立 JSON 或锁文件。
- 数据库被占用或损坏时跳过本次维护，不覆盖或重置已有数据库。完成标记长期保留，避免把老对话误当新对话；SQLite 复用释放的空间，不在每次 Hook 上运行整库压缩。

验证：41 项测试全部通过，覆盖多对话隔离、并发及重复事件计数、最终确认后不重启、最终失败续补、延迟回执、旧 JSON 迁移、配置缩短、数据库锁占用与损坏，以及原有路由和回执校验。Skill 校验通过，安装缓存与提交文件一致；独立 app-server 的 `hooks/list` 返回三个 Hook 均启用、受信任且指向 0.5.2。没有修改 Hook 命令或扩张信任配置。本轮仍未将当前常驻对话的实际加载、真实第 10 轮收尾当作已验收，也未重启服务。

存储回退可从 `cda04bf` 重新安装 0.5.1 JSON 版本。旧 JSON 快照仍在，但不能恢复 SQLite 期间新增的进度；新对话或无旧快照的对话会重新计数。回退不恢复旧标题。关闭 Stop 仍可用上一节的精确配置，但只停补做，不撤销 SQLite 存储与完成标记。

## 2026-10-18 Stop 反馈的可见性

汤少坤随后提供截图，询问为何新增 Stop 后出现一整段英文“钩子反馈”，此前没有显示。截图文字与 0.5.2 的 Stop `reason` 一致，下方出现模型续跑后的标题确认回复。这证明截图所示对话实际触发过 Stop 补做；同轮本会话也收到了 0.5.2 的第 10 轮最终检查指令，确认此处已加载新版提醒。尚未据此验证 SQLite 成功回执入库和完成标记，不把 UI 中模型的成功声明当成数据库验收。[本人截图与本轮上下文](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

已核对官方行为：普通 `UserPromptSubmit` 的 `additionalContext` 作为开发者上下文注入；`Stop` 返回 `decision: block` 时，Codex 将 `reason` 转为新的续跑提示，作为用户消息驱动模型继续。截图中的可见反馈由这一路径产生。`suppressOutput` 当前仅解析、尚未实现，不能承诺加该字段即可隐藏。之前的实现只验证了恢复逻辑，未评估长篇内部指令出现在界面上的影响。[官方 Stop 说明](https://learn.chatgpt.com/docs/hooks#stop) · [通用输出字段](https://learn.chatgpt.com/docs/hooks#common-output-fields)

汤少坤随后明确要求“改”。按已说明的方向将可见反馈缩为“请按标题整理技能补做当前对话的标题确认，完成后结束。”；失败提示改为“标题确认未完成，本轮不再重试。”。详细限制保留在已有 Skill 的当前对话模式，并在 Skill 描述中明确“标题整理技能”对应这一能力；成功后要求直接结束，不再单独播报标题维护结果。反馈仍然可见，没有使用未实现的隐藏参数。[本人批准与实施](conversation://codex/01a14dd4-a512-79f1-9548-e74b8946aafc)

提交 `fdcd09f` 已快进合入插件仓库 `main`，本机安装版本为 `0.5.3+local.20261018`。41 项测试与 Skill 校验通过，安装文件与提交一致；独立 app-server 确认三个 Hook 均启用、受信任且指向 0.5.3。没有改动 SQLite 状态或检查节奏。实际续跑时的短反馈显示与模型停止额外播报仍待后续交互观察；Fayu 未更新。仅回退文案可重新安装 `6d47478` 的 0.5.2，沿用同一 SQLite 状态。

## 2026-10-18 本地与 DT-Home 同时匹配导致标题失败

本次当前对话调用 `set_thread_title`，省略 `threadId` 后仍返回 `Ambiguous Codex thread id`，匹配宿主为 `local` 和 `remote-ssh-codex-managed:DT-Home`，未取得标题写入成功回执。当前 `ssh -G DT-Home` 确认目标仍是本机用户经 `localhost:22` 回连；两个入口共用会话的用途与历史见[设备与访问](../infrastructure/devices-and-access.md)。[实际报错](conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf)

本人随后补充：在实验室使用时自动改名正常，回宿舍对话时出现问题。结合已确认的设备关系，Jarvis 的解释是：实验室 App 的 `local` 指向实验室 Windows，`DT-Home` 指向宿舍 Linux，此会话通常只在后者命中；宿舍 App 的 `local` 与回环 SSH 的 `DT-Home` 都能读到同一份宿舍会话，因此触发多宿主歧义。这个解释与宿舍实测错误吻合；本轮未现场核验实验室客户端版本和调用结果，不将其写成两端对照测试已经完成。[本人观察](conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf)

只读检查已安装 App `26.1007.21434` 的 `/usr/lib/chatgpt/resources/app.asar`，在 `webview/assets/app-initial-ed5807835d97.js` 中确认：标题工具 schema 没有 `hostId`，标题处理函数 `FNi` 调用宿主解析函数 `YW` 时只传 `scope`、`threadId`；`YW` 已支持 `preferredHostId`，但未收到它时会跨已连接宿主查找，同一 ID 多处可读就抛出上述错误。因此这是此版本 App 标题工具未传递宿主造成的消歧缺口，重复改名或只调整标题插件规则不能消除它。[代码核验](command://codex-desktop/2026-10-18-title-host-routing)

同一安装包的侧栏手动改名动作会使用条目的 `hostId`，或界面解析出的宿主，直接调用对应 manager 的 `setThreadTitle`，不经过上述跨宿主查找再写入的路径。可将手动改名作为临时办法；本次只验证实现，没有操作 UI，不记为实际改名成功。修复自动标题应让 App 标题动作沿用调用宿主，或暴露并传递明确的宿主参数；当前未修改 App、插件或连接配置。应保留本人为两地接续会话而配置的 DT-Home 入口，不把删除连接、拆分会话目录当作已验证修法。

## 2026-10-19 最近五条对话的重复 Stop 排查

本人反馈标题 Hook 一直要求修改标题。本次按 `list_threads` 返回顺序取排查对话之前的五条，包含仍在进行的 WPS 更新；不是最近五条已完成对话，也不是按创建时间重新排序。先用对话工具核对回合，再只读提取这五条记录中的标题工具回执与 `HookPrompt`，并查询插件自有 SQLite 状态。[本次排查](conversation://codex/01a15227-d4ca-7fd2-9e5d-a9fe0aafc819)

| 对话 | 标题写入成功次数 | Stop 补做次数 | 结果 |
| --- | --- | --- | --- |
| [更新 WPS](conversation://codex/01a15226-27ca-72d0-a020-467352bc9bea) | 0 | 0 | 检查快照时仍在进行，不能据此验收完整链路 |
| [🟨 写作｜LifeKernel｜撰写与核对｜党课心得：主题及500字篇幅](conversation://codex/01a1521a-55db-7e73-940d-67da16e5bad6) | 1 | 0 | `codex_app` 回执已确认，下一轮没有补做 |
| [🟦 KDE｜LifeKernel｜迁移｜KWallet 接管密码与应用凭据](conversation://codex/01a151c3-6752-7112-99b4-34a27ea1fa26) | 6 | 4 | 四个已完成回合都触发 Stop；成功写入后仍被催改 |
| [🟫 Linux｜LifeKernel｜配置｜KDE 电源策略：插电合盖不休眠](conversation://codex/01a151cc-721c-76b1-9d07-f9a18eec6694) | 2 | 2 | 首次补做后写入成功，下一轮仍重复补做 |
| [🟥 存储｜LifeKernel｜设计评估｜Wiki 与 MinIO：划分记忆和采集证据](conversation://codex/01a14fec-38ae-7a52-b97c-f9382b450ae6) | 3 | 2 | 续跑回合的两次成功回执未确认；下一用户回合成功恢复 |

成功次数依据工具返回的当前 `threadId`、目标 `title` 与 `isError: false` 核实，包括重复写入同一标题，不等于标题实际发生变化的次数。三条对话合计出现八次 Stop 补做，其中包含首次尚未写标题时的正常兜底，不能把八次全部算作无必要的重复。

已确认两处实现缺口：

1. **漏识别 `codex_tui`。** 0.5.3 的 `hooks.json` 匹配器为 `^(mcp__)?codex_app__set_thread_title$`，脚本 `TITLE_TOOL_NAMES` 也仅接受 `codex_app` 的两个名称。KWallet 与电源设置的八次成功写入都来自 `codex_tui`；数据库中两条对话的 `title_write_confirmed` 仍为 `false`，完成观测数均为 0。Stop 从首个检查点起检查这个标记，因此下一轮继续补做；每回合最多一次的限制不能阻止跨回合重复。
2. **把最近用户输入回合当作唯一有效活动回合。** MinIO 对话在中断后进入新的续跑回合，该回合有两次有效 `codex_app` 回执，但不在插件的 `seen_turns` 中。`_handle_title_tool_completion` 要求回执回合等于 `seen_turns[-1]`，因此将其拒收。下一次普通用户输入被记录后，同样格式的成功回执可以确认。检查时该对话已为 `title_write_confirmed: true`。这与曾出现的多宿主歧义不同：本次这些调用都有成功回执。

用已安装 0.5.3 的函数，在内存中重放上述十二份实际回执，并按数据库中可核对的顺序还原相应回合前缀：八份 `codex_tui` 回执被工具名检查拒收；两份续跑回执被回合检查拒收；党课与 MinIO 最后一次回执成功确认。仅在内存中将 `codex_tui` 事件改为已支持的工具名，或为续跑补齐当前回合，均可确认。实验没有修改已安装脚本、真实回执或插件数据库。

上述回放使用了实际工具返回值，但 Hook 事件的 `tool_name` 是按对话可见名称构造的，没有采集宿主实际传入的名称；因此它能验证脚本内的分支，不能证明真实 `PostToolUse` 已匹配。这项验证缺口在下方 0.5.6 原生实验中得到确认并补齐。

诊断建议是在 Hook 匹配器和脚本白名单中同时支持实际的 `codex_tui` 标题工具，并正确识别中断续跑的活动回合，同时保留拒收旧回合延迟回执的保护。默认 2/4/10 节奏和 SQLite 存储无需因这两个缺口调整。诊断阶段尚未实施修复；当时的测试只覆盖 `codex_app` 工具名，未覆盖没有新用户输入的续跑确认。随后本人仅批准第一项，实施如下。

## 2026-10-19 已修复 codex_tui 回执漏记

汤少坤明确表示“第一个可以修复”，并要求解释第二个问题。本次仅修复 `codex_tui` 回执识别；中断续跑的回合判定仍保留原状。[本人范围确认](conversation://codex/01a15227-d4ca-7fd2-9e5d-a9fe0aafc819)

复用本机 `dev/title-stop-fallback` 工作树，提交 `68fef19` 并快进合入插件市场仓库 `main`。`hooks.json` 匹配器改为 `^(mcp__)?codex_(app|tui)__set_thread_title$`，脚本白名单同步支持两种工具及其 MCP 前缀形式。没有放宽当前对话、目标标题和成功回执校验；保留 schema 7、2/4/10 节奏和最终完成标记。

先在旧版运行新增回归，复现八种 TUI 回执组合被拒收及两个工具名无法匹配。修改后 42 项测试全部通过，包含通过 `codex_tui` 补做成功后第 3～9 轮不再触发 Stop、第 10 轮仍需确认并正常清理过程状态，以及不匹配其他工具或相似后缀名称。

通过原生插件 CLI 将本机安装升级为 `0.5.4+local.20261019`，缓存与已提交源码逐文件一致。审查修改后的精确匹配器与原命令后，只通过原生 `config/batchWrite` 更新该 `PostToolUse` Hook 的信任记录；独立 app-server 的 `hooks/list` 确认三个 Hook 均启用、受信任、无加载错误，路径均指向 0.5.4。未修改 Fayu 安装。没有重启活动 Codex，尚未实测正在进行的旧对话是否热加载，也未把单元测试当作新的真实 `codex_tui` 对话验收。

回退可从 `fdcd09f` 恢复并安装 0.5.3，重新审查旧匹配器；两版使用相同 SQLite schema，回退无需删除已有状态，但会重新带回 `codex_tui` 漏记问题。

## 2026-10-19 续跑回合确认方案（讨论记录）

本人随后询问第二个问题准备如何解决。Jarvis 核对 `68fef19` 插件基线及可读的 Codex Hook 调用源码后，提出将用户输入计数与标题结果确认分开：`UserPromptSubmit` 继续维护 2/4/10 检查节奏；`PostToolUse` 校验当前对话、工具结果和目标标题后，按回合暂存最近一次写入的成功或失败；由 `Stop` 携带的实际 `turn_id` 选择本回合结果，再更新确认状态。正常回合与中断续跑统一使用这个确认时机。[方案讨论](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

具体场景是 A 中断后续跑为 B：B 写入成功时先记下 B 的结果，`Stop(B)` 到来即确认并结束，不再要求重复写标题。A 的迟到回执只属于 A，不能替 B 完成最终检查。同一回合若先成功后失败，以最近一次结果为准；Stop 必须先处理本回合结果，再决定是否沿用之前已确认的标题、是否补做。只有真正缺少所需成功确认时才沿用一次 Stop 兜底。

当时的独立只读审阅支持这一机制，建议去掉普通回合的即时确认分支，并将最终 `done` 统一放到 Stop 确认后落库。暂存结果按匿名回合标识隔离，复用现有 64 条上限与 SQLite `state_json`、事务；无需新增 Hook、表、依赖或保存标题正文。后续实施保留了末次检查之前的即时确认，以免新用户消息在 Stop 之前打断回复时丢失已成功的首次改名；最终完成标记仍只在 Stop 写入，具体如下。

该方案讨论时尚未编码。后续本人批准“改名工具已经调用成功，Stop 就应该直接放行”，实施与验证见下方 0.5.5 记录。

## 2026-10-19 当前对话缺少工具时反复补做

本人随后提供当前对话截图，反馈每次回复后仍出现标题补做提示。该对话连续两次 Stop 续跑都因没有可调用的 `set_thread_title` 而未执行改名；本轮再次查询可用工具目录，标题工具和工具发现入口均未提供。这是当前会话的能力状态，不推断其他对话或宿主也缺少工具。[截图与本轮排查](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

核对已安装 0.5.4 的 `_handle_stop`：首个检查点之后，成功标记仍为假时，`stop_hook_active` 与 `stop_recovery_turn_token` 只限制同一回合的一次补做。下一次用户输入产生新回合后，旧的补做标记不阻止再次返回 `decision: block`。工具缺席导致始终没有成功回执，因此反复出现“请补做”与“无可用工具”的组合；当前实现没有跨回合的失败停止条件。

这与前述“工具已成功调用，但续跑回执被拒收”是两个独立问题。Jarvis 前一轮回复未明确区分当前对话缺工具的情况，解释不充分，并建议增加跨回合补做上限。本人随后明确本次只改成功调用后的放行与提示词，因此 0.5.5 保留原重试次数规则；没有关闭 Hook 或写入虚假的成功标记。

## 2026-10-19 已实施成功放行与技能链接提示（0.5.5）

本人明确要求“改名工具已经调用成功，Stop 就应该直接放行，不再要求补做”，并将提示从“请按标题整理技能补做当前对话的标题确认，完成后结束。”改为“根据现在的上下文执行”加上 `codex-task-title-organizer:organize-codex-task-titles` 的 Markdown Skill 链接。[本人批准](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

本机复用 `dev/title-stop-fallback` 工作树，提交 `86ba387` 与链接格式修订 `d0918d4`，均已快进合入插件市场仓库 `main`。通过原生插件 CLI 安装为 `0.5.5+local.20261019`。

- `PostToolUse` 校验当前对话、无错误回执与目标标题一致后，保存该回合最近一次成功或失败结果，最多 64 条。续跑回合不再因缺少对应 `UserPromptSubmit` 而被拒收。
- `Stop` 先处理实际结束回合的结果，再判断是否补做；成功直接放行。同一回合的后一次失败仍须补做，不同回合的迟到结果不能替代当前最终检查。末次检查之前也即时更新确认标记，保留首次成功后被新用户消息打断的已有行为。
- 默认 2/4/10 节奏、每回合一次补做、成功回执校验和 SQLite schema 7 保留；最终 `done = 1, state_json = NULL` 在 Stop 确认后写入。新增过程字段兼容旧 v7 状态，不保存标题正文。
- 新提示严格采用本人给出的链接写法，Skill 路径从运行脚本所在插件目录生成，指向当前安装的 0.5.5；没有把本机路径或旧 0.5.4 版本写死到公共源码。

新增续跑回归先在 0.5.4 上复现 8 个失败组合。最终 48 项测试全部通过，覆盖 App/TUI、普通与补做续跑、交错回执、同轮成功与失败顺序、成功后被用户输入打断、最终状态清理、旧状态兼容和隐私边界。安装缓存与合入源码逐文件一致；独立 app-server 的 `hooks/list` 确认三个 Hook 均启用、受信任、指向 0.5.5 且无加载错误，`skills/list` 识别到新版 Skill。命令及匹配器未变，不需要新增信任配置。

当前会话仍未提供改名工具，因此未做真实改名调用验收；没有重启活动 Codex，当前进行中的对话是否热加载尚未确认。Fayu 安装未变更。回退可恢复并安装 `68fef19` / 0.5.4，保留数据库及其完成标记；旧版会忽略新增暂存字段，并重新带回续跑回执漏记问题。

## 2026-10-19 实际 Hook 工具名漏匹配（0.5.6）

本人再次提供 DARPA 对话截图，追问为何仍提醒执行。只读核对目标对话 `01a1530a-e55d-7c30-851d-4392e34547d9`：已有 7 次成功改名、4 次 Stop 补做。截图对应回合在北京时间 16:01:25 返回当前对话 ID 与目标标题，16:01:53 又被要求补做，16:02:08 再次成功。插件自有数据库却没有任何标题工具完成观测或结果，`title_write_confirmed` 仍为假。这次成功调用已发生，0.5.5 的新提示也已生效，原因不是缺工具或旧版本未加载。[反馈与排查](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

本机已安装的 Codex CLI `0.162.1` 通过独立 app-server、临时会话、本地模拟 Responses 服务和动态标题工具实测：

- 代码模式调用名为 `codex_app__set_thread_title`，`PostToolUse.tool_name` 实际为 `codex_appset_thread_title`，没有中间两个下划线。直接动态工具调用和代码模式内层调用均如此。
- `tool_response` 是包含 `threadId` 与 `title` 的 JSON 字符串，现有回执解析器可以处理；遗漏发生在 matcher 与脚本工具名白名单。
- 原生对照均将检查点临时设为 `1`，只使用临时插件数据目录。0.5.5 收到一次成功改名后仍补做：Stop 执行两次，最终状态未确认。0.5.6 同样收到一次成功回执后，Stop 只执行一次并写入 `done = 1, state_json = NULL`，没有补做。实验没有调用远端模型、修改真实对话标题或补写真实插件状态。[原生验证](command://codex-task-title-organizer/native-hook-name-probe/2026-10-19)

本机工作树提交 `a109ff2` 并快进合入市场仓库 `main`，通过原生插件 CLI 安装 `0.5.6+local.20261019`。仅在 matcher 和白名单增加 `codex_appset_thread_title`、`codex_tuiset_thread_title`，保留原有 App/TUI 与 MCP 名称；没有扩大成任意后缀匹配。成功回执校验、2/4/10 节奏、schema 7 和本人要求的技能链接话术保持原规则。

新增回归先在旧版复现四个失败组合，修改后 49 项测试通过，覆盖实际工具名、JSON 字符串回执、首次与最终确认，以及下一回合不再补做。缓存文件与合入源码一致。审查匹配器后，通过原生 `config/batchWrite` 仅更新该 `PostToolUse` 的精确信任记录；独立 app-server 确认三个 Hook 均启用、受信任、无加载错误，标题 Skill 指向 0.5.6。

没有重启活动 Codex，也没有向 DARPA 对话发送消息；原生验证使用独立临时会话，不等于该活动对话已热加载。历史漏记的回执不会自动回填，旧对话需要新版观察到下一次真实成功调用后才能确认。Fayu 安装未改。回退可恢复并安装 `d0918d4` / 0.5.5，重新审查旧匹配器；无需删除 SQLite，但会重新带回本次漏匹配。

## 2026-10-19 活动宿主刷新与真实对话验收

本人继续反馈 RustFS 与公共 T0 两条对话仍反复要求执行标题 Skill。只读检查确认两者已显示 0.5.6 的 Stop 提示，且日志存在成功的 `DynamicToolCall`：`namespace = codex_app`、`tool = set_thread_title`、`status = completed`、`success = true`，返回当前对话 ID 与提交标题。然而插件自有数据库没有对应成功记录，`title_write_confirmed = false`。[反馈与本轮排查](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

例如，RustFS 在北京时间 19:15:22 成功改名，19:15:49 又收到 0.5.6 的补做提示，19:15:56 再次成功。公共 T0 在 17:02:37 成功后，17:03:17 也被补做。仅用“仍在运行旧插件”或“未调用改名工具”不能解释这些记录。此前独立 app-server 的测试和 `hooks/list` 没有覆盖活动线程的实际监听状态。

本轮通过 `/home/Shaokun.Tang/.codex/app-server-control/app-server-control.sock` 接入本机实际运行的 app-server，`thread/loaded/list` 确认两条目标对话均由该进程承载。这个 Unix socket 使用 **WebSocket 握手与帧协议**，不能直接写入逐行 JSON；此前 proxy 初始化超时不能据此判定服务不可用。临时诊断程序仅用本机回环端口桥接 Unix socket，结束后关闭自己的连接。

审阅本机 Codex 源码确认，`config/batchWrite` 的 `reloadUserConfig = true` 会遍历该进程已加载的线程，刷新运行配置并重建 Hook。此前信任配置的刷新请求发给了独立验证进程。本次改向实际活动宿主发送 `{"edits": [], "reloadUserConfig": true}`，返回 `status = ok`，配置版本保持不变；没有修改配置正文或重启 Codex。

随后等待两条对话正常工作，通过真实工具回执、回合结束事件与插件数据库共同验收，时间均为北京时间：

| 对话 | 刷新后成功调用 | 后续回合结束 | 插件状态 |
| --- | --- | --- | --- |
| RustFS：`01a152cf-812f-7530-a02c-e6d77ce2e485` | 19:41:42 | 19:41:47，成功后无补做提示 | `done = 1, state_json = NULL`，完成该对话标题维护 |
| 公共 T0：`01a152f9-d962-7362-9c29-f3a212fa38a1` | 19:43:41 | 19:43:50，成功后无补做提示 | `prompt_count = 8, title_write_confirmed = true`，保留第 10 轮正常检查 |

刷新不会回填历史漏记回执，因此两条对话在此次成功调用之前各补做了一次；关键变化是随后的真实成功终于被记录并由 Stop 接受。刷新前没有取得活动线程内部 Hook 快照，因此无法进一步区分旧 matcher 与旧信任快照各自的影响；本次已经确认实际宿主刷新使两条对话的成功监听与 Stop 放行恢复。

此次运行配置修复没有新增插件代码、修改重试上限、关闭 Hook、手工写入完成状态或改动 Fayu 安装，也没有向目标对话发送消息。安装说明以 `fef3527` 合入市场仓库 `main`，补充升级后在承载目标任务的实际 app-server 刷新，并以真实工具成功回执和后续 Stop 验收。此阶段版本维持 0.5.6；随后按本人新增范围要求升级如下。

## 2026-10-19 仅对主智能体生效（0.5.7）

本人补充“要注意只对主智能体生效”。核对宿主源码与 Hook 输入 schema：线程式子智能体的普通 `UserPromptSubmit`、`PostToolUse` 事件带 `agent_id`、`agent_type`，结束事件使用 `SubagentStop`。插件原本未注册 `SubagentStop`，但会把子智能体的输入和回执当作普通任务处理。[本人要求](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

0.5.7 在脚本入口按原生身份字段跳过子智能体事件，位置早于配置读取与 SQLite 打开：不计数、不发提醒、不记录回执、不修改已有状态。标题 Skill 同时明确只由主智能体运行，子智能体即使继承到检查点或 Stop 提醒也跳过。主智能体的 2/4/10 检查、成功放行和提示话术保留。

新增两项回归先在旧实现复现默认角色、探索角色创建状态，以及已有子线程状态被更新的问题；修改后全部 51 项测试通过，Skill 校验通过。独立原生 app-server 的临时主会话调用模拟标题工具后，Stop 仅执行一次，临时数据库为 `done = 1, state_json = NULL`，确认主智能体未被误过滤。子智能体分支以原生字段的事件回放验证，没有为测试启动实际子智能体任务；前节两条真实对话验收发生于 0.5.6。

提交 `949e26b` 已合入本机市场仓库 `main`，原生插件 CLI 安装 0.5.7，缓存与源码一致。三个 Hook 的命令及 matcher 未变，实际宿主返回它们均启用、受信任并指向 0.5.7；19:53 对同一活动宿主再次执行空编辑的配置热刷新，返回成功。Fayu 安装保持原状。回退可在本机恢复并安装 `fef3527` / 0.5.6，再刷新实际宿主；已有标题与 SQLite 完成标记保留，但会失去子智能体过滤。

## 2026-10-20 补齐侧边临时聊天过滤（0.5.8）

本人反馈“这 hook 好像还是会在侧边聊天触发”，继续沿用“只对主智能体生效”的要求。桌面 App 创建侧边聊天时使用 `ephemeral: true` 的临时分支，不带线程式子智能体的 `agent_id`、`agent_type`；它结束时仍触发普通 `Stop`。0.5.7 仅过滤子智能体身份，因此遗漏侧聊。上一节原生探针使用的也是临时会话，只证明当时没有被子智能体分支过滤，未覆盖持久主会话与侧聊之间的区别。[本人反馈与排查](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

实际活动宿主的原生只读 API 确认会话 `01a15493-f086-7b80-83ee-67df43807248` 为 `ephemeral = true, path = null`。插件自有数据库却已为其记录 `prompt_count = 2`、`fired_thresholds = [2]`、未确认标题和 Stop 补做标记。宿主 Hook schema 与本地原生实验共同确认：临时会话的 `transcript_path` 为 `null`，持久会话有记录路径。没有读取临时会话正文；原生 API 明确不支持读取它的持久回合历史。

本机任务分支提交 `7530f00` 已快进合入插件市场仓库 `main`，并通过原生插件 CLI 安装为 `0.5.8+local.20261020`。脚本在打开配置或数据库之前跳过 `transcript_path` 为 `null` 或缺失的事件，保留原有子智能体过滤。三类事件均不计数、不记回执、不发提醒；旧版已经创建的侧聊状态也不会再更新或导致补做。只判断宿主元数据，不读取或保存路径及聊天内容。Skill 同时要求侧聊跳过继承的标题维护提醒；持久主会话的成功放行、2/4/10 节奏和技能链接话术保留。

新增回归在旧版复现后，全部 54 项测试通过，Skill 格式校验通过。在隔离 app-server 中使用本地模拟模型和真实临时会话，将检查点临时设为 1：0.5.7 不调用标题工具时仍续跑补做，模型请求与 Stop 均为 2 次；0.5.8 同场景只请求 1 次、Stop 只执行 1 次且不创建插件数据库。另一路模拟成功标题回执的原生实验确认 `PostToolUse` 也被跳过。主会话检查与成功回执行为由现有单元测试覆盖。这些实验没有唤醒用户侧聊、修改真实标题或写入真实插件状态。

安装缓存与合入源码逐文件一致。北京时间 09:40，确认目标侧聊仍在 Unix daemon 的 `thread/loaded/list` 后，对该实际宿主执行 `config/batchWrite` 的空编辑刷新，返回 `status = ok`；三个 Hook 均启用、受信任，定义指向 0.5.8。Hook 命令与 matcher 未变，不需要新信任记录。另一个承载当前主对话的 stdio app-server 未确认刷新；没有重启活动 Codex，也不把独立原生验证或此次刷新表述成所有进程及用户侧聊的完整验收。Fayu 安装未改。

回退可恢复并安装 `949e26b` / 0.5.7，再刷新实际宿主；无需删除 SQLite，但会重新带回临时侧聊触发问题。

## 2026-10-20 向插件上游提交 PR

本人提出“给官方提个 pr 怎么样”，最初以 `4d01fff` 向插件维护者仓库提交范围过滤修复，包含 4 个文件，28 项测试通过。本人随后指出尚有其他改动，最终明确选择“合在 PR1……比较省心”。因此扩展原 PR，没有创建额外 PR，也没有改写已经发布的提交。[本人请求与范围选择](conversation://codex/01a152a7-b4cb-7202-b7f8-fea814aa0ebe)

[PR #1：Verify title writes and recover missed checks in persistent main tasks](https://github.com/znbsf/codex-task-title-organizer/pull/1) 以维护者 `main` 的 `50ee5fd` 为基线，来源是本人公开 fork `Krual-T/codex-task-title-organizer` 的 `dev/upstream-title-scope`。首次汇总追加 `e7a9d82` 后共 2 个提交、10 个文件，状态 `OPEN`、非草稿；后续评审修改见下节。

- **执行范围与工具兼容**：只处理持久主会话，跳过子智能体和临时侧聊；支持 App/TUI、MCP 和原生扁平工具名，并校验当前对话 ID、目标标题和无错误结果。
- **成功确认与 Stop 恢复**：实际结束回合的成功回执直接放行，兼容无新用户输入的续跑。首次提交在缺确认或写入失败时每轮最多补做一次，后续评审按下节收紧到检查点。保持默认 2/4/10 节奏，末次检查即使文字相同也需确认。
- **状态与升级**：使用插件自己的 SQLite，懒导入旧 JSON 并保留回退快照；最终成功后仅留完成标记。安装说明补充 Hook 信任审查及承载实际任务的 app-server 配置刷新。

公开补丁保留上游 `0.5.0+codex.20260902073352` 版本号，变更统一写入 `Unreleased`；提示采用英文并保留动态生成的直接 Skill 链接。没有发布本地版本标签、私人历史或本机路径。原 PR 的单个子智能体身份字段覆盖保留，并补充普通 Stop 事件过滤。

完整分支在本机 Linux / Python 3.12.3 上通过全部 54 项测试、编译、Skill 校验及 `git diff --check`。隔离 app-server 的两条临时侧聊实验分别不调用、调用一次模拟标题工具，均不生成插件状态且只执行一次 Stop；持久主会话行为由单元测试覆盖。本轮没有更新本机安装、修改 Fayu 或重启活动 Codex。

当时的 [test 工作流](https://github.com/znbsf/codex-task-title-organizer/actions/runs/39358744066) 为 `action_required`，等待维护者批准运行。后续处理评审继续使用 `/home/Shaokun.Tang/Projects/worktrees/codex-task-title-organizer/title-upstream-pr`，分支 `dev/upstream-title-scope`，跟踪 `fork/dev/upstream-title-scope`。该工作树保留用于尚未合入的 PR；原计划拆分 PR 的 `title-upstream-series` 工作树没有改动或外发成果，已回收，分支保留。

## 2026-10-20 按上游评审限制检查点补救

北京时间 21:48，维护者反馈：缺少改名工具时，“每轮最多补一次”仍会在下一轮继续催促，建议把自动补救限制为每个检查点一次，失败后正常结束，等待后续检查点或手动触发，并复用已有状态。[维护者回复](https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292399719)

按本人“看着处理一下”的要求，在既有 PR 工作树追加并推送 `93e6903`。仅在实际发出检查点时重置已有 `stop_recovery_turn_token`，一次补救后维持已消耗状态；结合现有待观察与已观察检查点记录，限制 Stop 只在该检查点内补救，防止配置变更把已过去的检查点补发。没有新增状态字段或调整 schema。

缺少工具、失败回执和续跑更换回合 ID 都不会刷新补救额度；普通后续回合保持静默，到下一检查点才可再补一次。被用户新输入中断的检查点也等下一检查点。手动改名的成功回执仍可确认，末次检查点之后的手动成功仍会清理详细状态并保留完成标记；旧任务超过末次检查点后也改为等待手动确认。

新增回归先在旧实现复现 8 个失败组合，最终 Linux / Python 3.12.3 的全部 57 项测试、编译、Skill 校验及 `git diff --check` 通过。README、配置说明、Skill 和 Hook 描述已同步；PR 正文已更新，并[回复维护者](https://github.com/znbsf/codex-task-title-organizer/pull/1#issuecomment-6292715906)。最新 [test 工作流](https://github.com/znbsf/codex-task-title-organizer/actions/runs/39435820106) 为 `action_required`，等待维护者批准运行；不能据此声称远端 CI 已通过。

本次只更新待审阅的公开 PR，未合并上游、更新本机插件安装或修改 Fayu。PR 工作树继续保留，用于后续评审。

## 维护与退出

查看安装状态：`codex plugin list --marketplace codex-task-title-organizer --json`。两边都可以运行以下命令卸载本插件：

```bash
codex plugin remove codex-task-title-organizer@codex-task-title-organizer
```

卸载不自动恢复已经改过的标题。以后升级前先检查原版试用反馈；本机市场是本地 checkout，需要先更新其上游源码，不能假定本地市场刷新会自动执行 Git 拉取。设备身份与访问方式见[设备与访问](../infrastructure/devices-and-access.md)。
