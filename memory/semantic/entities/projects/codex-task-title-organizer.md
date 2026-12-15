---
type: Integration Note
title: Codex 对话标题插件：标题格式、侧栏主题与运行维护
description: '11月22日澄清短标题仅用于Side chats；主对话保留项目字段，本机0.5.9+local.20261122.1已热加载且三个Hook受信任'
tags:
- codex
- plugin
- titles
- workflow
status: stable
sources:
- id: title-format-preference-20261122
  resource: conversation://codex/01a20275-6812-7710-9968-c8e380b874b1
  author: human:tang-shaokun
  title: 澄清Side chats独立于左侧列表与主对话，短标题仅省略子对话的项目字段；批准信任本机三个Hook
- id: title-format-implementation-20261122
  resource: git://codex-task-title-organizer/81486ed
  author: agent:jarvis
  title: 恢复主对话项目字段，Skill与Hook按持久化Side chats区分标题格式
- id: title-format-runtime-20261122
  resource: file:///home/Shaokun.Tang/.local/state/codex-task-title-organizer/deploy-20261122-sidechat-format/verified.json
  author: agent:jarvis
  title: 本对话实际后端热加载、三个Hook受信任及新版Skill识别回执
- id: title-plugin-deployment-20261121
  resource: command://codex-plugin/2026-11-21-local-and-dcf-wsl-install
  author: agent:jarvis
  title: 本机实际宿主热加载、星曜WSL原生CLI安装与独立API验收
- id: sidebar-topic-preference-20261121
  resource: conversation://codex/01a1fc22-ff42-7583-b886-1ef01744c2b6
  author: human:tang-shaokun
  title: 标题字段顺序与独立侧栏主题讨论
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/codex-task-title-organizer.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
generated:
  by: agent:jarvis
  at: '2026-11-22T13:23:32.279Z'
---

# Codex 对话标题插件：标题格式、侧栏主题与运行维护

## 记录导航

现行标题格式与本机部署见下节，11月21日的字段方案和部署保留为历史基线；后文标注2026-10-20的安装与上游状态保留当时记录，上游PR的后续状态需实时回查。10月18—20日的故障、修复与阶段验证移至[Hook修订历史](/semantic/entities/projects/codex-task-title-organizer/hook-history.md)。

## 当前标题格式与本机部署（2026-11-22）

本人明确这里的“侧边聊天”指主对话旁边打开的 **Side chats 子对话**。Side chats 标题采用 `图标 任务短句`，省略独立项目字段与分隔符；主对话继续采用 `图标 项目｜任务短句`。两种格式均使用下方语义图标表，短句保留具体动作、对象和必要条件。Side chats 右侧标签和父对话 Summary 使用同一份子对话标题；左侧聊天列表与侧栏分组是另一个概念。

本轮起初在 `e54354a` 将短格式错误扩展到所有对话；收到本人纠正后，以 `main@81486ed` 恢复主对话规则，仅对已由当前指令或既有 `attachedToThreadId` 元数据确认的持久化 Side chats 使用短格式。子智能体与临时对话继续跳过；Side chats 维持父子归属并跳过侧栏路由。61项测试及Skill格式校验通过，原生CLI安装 `0.5.9+local.20261122.1`，8个安装文件与源码一致。

在 `thread/loaded/list` 确认本对话属于实际活动后端后，以原生 `config/batchWrite` 热加载。沿用本人“确认，信任本机新版三个 Hook”的范围授权，核对修正版三个Hook的命令、匹配器、超时和事件均与已审阅版本一致，仅更新这三项信任值；复查全部为 `enabled=true, trustStatus=trusted`，`skills/list` 识别修正版路径。未重启服务、批量改历史标题或同步星曜；星曜仍沿用下方11月21日版本。

执行命令、工具匹配器和2/4/10检查点保持现有定义。修正版安装配置与回执保存在 `/home/Shaokun.Tang/.local/state/codex-task-title-organizer/deploy-20261122-sidechat-format/`，本轮最初安装备份仍在同级 `deploy-20261122-title-format/`；回退通过原生CLI恢复旧包并按实际内容核对信任值。

## 侧栏主题与主对话字段（2026-11-21）

汤少坤确认侧栏分组主题独立于对话标题，围绕当前问题组织，不必按固定领域分类得很细，也不要求等于标题中的某一段。[本人确认](conversation://codex/01a1fc22-ff42-7583-b886-1ef01744c2b6)

同轮本人选定主对话保留图标、项目和最后的任务描述字段，目标格式为 `图标 项目｜任务短句`；11月22日进一步明确Side chats使用上节短格式。任务短句应完整、清晰地陈述任务要做什么，并关注动词、宾语、名词及其限定、主语等语法成分，使任务含义明确。独立领域、工作类型和固定的“对象：目的”拆分退出生成规则。

Jarvis据此将生成规则写为：使用具体动作和明确对象，补齐必要范围、条件或目标；执行者影响含义时写出主语，其余情况使用自然且无歧义的省略。该规则与此前已认可的执行顺序调整一起修改到本机市场源码，提交 `ad988a9`。

本人随后认可标题方案，并要求继续敲定侧栏逻辑。Jarvis按上述目标制定并写入源码：

- 分组名使用简短、可复用的主题名词短语，按实际问题或目标归组，项目用于必要消歧；同一主题容纳相关讨论、实现和验证。
- 明确目的分组或配置映射优先；其余情况保留仍合适的当前分组，再按语义复用已有分组，使用其实际名称和ID。复用不要求与标题词语相同，也不要求配置前缀或名单匹配。
- 现有分组无法容纳且能形成可复用主题时，才在已配置的新建权限、允许名单和数量上限内创建新组；主题或目的分组不明确时保持原位置。
- 自动归组保持共享分组名稳定；对话主线实质变化时调整它的归属，单纯切换工作阶段继续留在原主题。已有分组改名作为本人明确要求的单独操作处理。

侧栏规则提交为 `b1990a5`，61项现有回归及Skill格式校验通过。源码位于 `/home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer` 的 `main`，后续按本人要求同步安装，当日部署见下节。本轮没有执行真实侧栏分组操作。

## 部署基线（2026-11-21核实）

本人要求同步本机插件，并把同一插件及个人设置复制安装到DCF星曜。源码提交 `0689e88` 将本轮标题、侧栏与执行顺序调整打包为 `0.5.9+local.20261121`；61项回归、Skill格式校验通过。两端均使用原生插件CLI安装，缓存中的8个插件文件与提交源码逐字节一致。

| 宿主 | 用户与市场目录 | 加载与验证 |
| --- | --- | --- |
| LifeKernel本机 / DT-Home | `Shaokun.Tang`；`/home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer` | CLI `0.169.1`；通过实际活动宿主的 `thread/loaded/list` 确认本对话属于该进程，再以 `config/batchWrite` 精确信任三个Hook并热加载；当前对话的 `hooks/list` 返回新版路径、启用且受信任，新版Skill已识别 |
| DCF星曜 Ubuntu WSL | `clingmoon`；`/home/clingmoon/.local/share/codex-marketplaces/codex-task-title-organizer` | CLI `0.171.0`；直接使用 `/home/clingmoon/.codex/packages/app-server-daemon/current/bin/codex` 安装；独立短暂app-server核验三个Hook启用且受信任、新版Skill已识别，验证进程已退出 |

星曜Windows的命令入口会转发到上述WSL环境；本次只在这套已确认的实际CLI链安装，没有改动独立的Windows原生插件存储。星曜未发现活动任务宿主，因此未做既有会话热加载，也未重启服务；下次启动WSL Codex会话时读取新安装。安装验证没有创建测试对话或批量改名历史标题。

星曜的 `/home/clingmoon/.codex/AGENTS.md` 仅合并本页所述标题图标偏好，原有 `luna-setup` 协作指令保留。没有复制本人的其他用户指令、凭据、会话或插件计数状态。检查点沿用 `2,4,10`；两端自动侧栏分组仍默认关闭，启用时按已确定的独立问题主题规则执行。

回滚材料：本机 `/home/Shaokun.Tang/.local/state/codex-task-title-organizer/deploy-20261121-124955/` 保留原版市场归档及旧Hook信任值；星曜 `/home/clingmoon/.local/state/codex-task-title-organizer-install/20261121T045438.062586Z/` 保留安装前配置和用户指令，文件权限为 `0600`。本机可用原市场归档重新通过插件CLI安装旧版；星曜首次安装的退出入口是原生CLI移除本插件及其市场，再按备份恢复本次偏好与具体Hook配置，保留之后新增的其他设置。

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

ThinkPad 上的标题图标偏好由 [LifeKernel 根 `AGENTS.md`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/AGENTS.md#记忆与操作底线) 声明，适用于读取该工作区指令的会话。插件格式、2/4/10 检查点、成功回执及 Stop 规则由 Skill 和 Hook 维护。要在这个工作区恢复插件默认样式，移除根 `AGENTS.md` 的对应偏好；历史标题如需恢复，可按此表逆向替换。

偏好最初通过本机 / DT-Home 用户级 `/home/Shaokun.Tang/.codex/AGENTS.md` 部署，使用插件已有的自定义标记机制；2026-11-21 又按本人要求复制到上述星曜 WSL 用户配置。10 月 20 日当次安装为 `0.5.8+local.20261020`，当前版本见上节。Fayu 用户级配置未随这两次操作变更。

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

## 安装与上游状态（2026-10-20核实）

截至 2026-10-20 09:40，本机已安装 `0.5.8+local.20261020`，补齐临时侧聊过滤，只维护持久主会话标题。0.5.7 只识别了子智能体，侧聊没有相同身份字段，仍会触发提醒；本轮已刷新承载已确认侧聊的实际宿主，尚未观察该用户侧聊后续的完整交互。此前在 0.5.6 上刷新实际宿主后，已观察到 RustFS 与公共 T0 的真实成功回执入库、Stop 正常结束。相关修复、验证和生效边界见文末记录。

同日按本人要求，将本地通用修复汇总到插件上游的同一份 [PR #1](https://github.com/znbsf/codex-task-title-organizer/pull/1)，包含作用范围过滤、App/TUI 工具兼容、成功确认与 Stop 兜底、SQLite 状态生命周期和升级说明。晚间按维护者反馈追加 `93e6903`，将自动补救收紧为每个实际发出的检查点最多一次；当前共 3 个提交、10 个文件，本地 57 项测试通过。GitHub CI 待维护者批准运行，PR 待继续审阅；本机安装继续使用上述 0.5.8，尚未应用这次补救边界调整。

2026-10-10，汤少坤要求完整接入调研中的第一个项目 `znbsf/codex-task-title-organizer`，同时接入 Fayu 开发机。明确采用原版先用一段时间，从使用感受中判断需要哪些个性化，不先按 Jarvis 的设想简化或重写规则。本次没有约定试用结束日期，也没有创建定期维护任务。[本人要求](conversation://codex/01a1251f-54db-77f1-b81a-ad4e2f9d6a0b)

## 初次安装范围（2026-10-10核实）

2026-10-10 安装验证时，两边 Codex CLI 均为 `0.156.0`，插件 ID 均为 `codex-task-title-organizer@codex-task-title-organizer`，版本为 `0.5.0+codex.20260902073352`，对应上游提交 `50ee5fdeced03abe7a18da5db06aaf6e525d8739`。

| 宿主 | 用户 | 市场来源 |
| --- | --- | --- |
| LifeKernel 本机 / DT-Home | `Shaokun.Tang` | `/home/Shaokun.Tang/.local/share/codex-marketplaces/codex-task-title-organizer`，保留上游 Git checkout |
| Fayu 开发机 `fayu-dev-tsk` | `tsk` | GitHub `znbsf/codex-task-title-organizer`，`main` 分支，由 Codex 管理市场副本 |

本机 GitHub Git TLS 连接在直接访问和代理访问下均失败，因而从开发机复制其已拉取的完整原版 checkout，再按上游支持的本地市场方式安装。两边安装缓存与各自原版插件目录逐文件比较一致，源码没有改动。安装位置均位于各用户的 `.codex/plugins/cache/codex-task-title-organizer/codex-task-title-organizer/` 下。

已通过 Codex 原生插件安装命令启用插件。Jarvis 审查实际 Hook 命令及脚本后，通过 `hooks/list` 和 `config/batchWrite` 为这两个具体 Hook 写入当前定义的信任记录，再核验为 `enabled: true`、`trustStatus: trusted`。未放开其他 Hook；这属于本人本次完整接入请求的实施范围，不代表以后自动安装其他插件。

## 原版行为（初次安装）

- 默认第 2、4、10 次被插件观察到的用户输入产生标题检查提醒，后续检查按上下文是否发生实质变化决定是否改名。
- 标题格式保留 `标记 领域｜项目或仓库｜工作类型｜具体对象：目的或症状`，默认使用上游颜色块。
- 保留 `UserPromptSubmit` Hook 与精确匹配标题工具的 `PostToolUse` 观测器。
- 侧栏分组路由默认关闭；没有创建自定义配置、个人优先级映射或批量重命名历史对话。
- 插件规则由其安装包内的 `organize-codex-task-titles` Skill 维护，不复制进 LifeKernel 提示词。

## 验证与使用边界

2026-10-10 两边各运行上游自带的 23 项测试，全部通过；独立 app-server 的 `skills/list` 均识别到启用的 `codex-task-title-organizer:organize-codex-task-titles`，无技能加载错误。`hooks/list` 确认两个 Hook 均启用且受信任。

当前对话已按插件原版规则调用原生标题工具，成功改为 `🟫 Codex｜LifeKernel｜接入｜标题插件：本机与开发机试用`。这是一次实际标题写入验证，不等于自动检查节点已经在真实聊天中触发。

通过常驻 daemon proxy 进行额外只读核验时，两边的 `initialize` 均超时，未据此判断活动会话已热加载。没有重启或中断正在使用的 Codex 服务。按上游安装说明，刷新或重启客户端后用新对话开始试用；后续真实聊天中观察第 2 轮提醒和标题变化，确认自动链路实际表现。

## 维护与退出

查看安装状态：`codex plugin list --marketplace codex-task-title-organizer --json`。两边都可以运行以下命令卸载本插件：

```bash
codex plugin remove codex-task-title-organizer@codex-task-title-organizer
```

卸载不自动恢复已经改过的标题。以后升级前先检查原版试用反馈；本机市场是本地 checkout，需要先更新其上游源码，不能假定本地市场刷新会自动执行 Git 拉取。设备身份与访问方式见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。
