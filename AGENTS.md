# LifeKernel 常驻记忆

## 常驻要求

- 汤少坤的常驻要求：“记住第一性原理 确保每次都能想到”。每次判断和行动先从最终目标、基本机制和真实约束出发，抓住关键障碍并推进结果。完整执行规则见[活动Jarvis提示词的任务推进模块](.codex/model-instructions/latest.instructions.md#任务推进)。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 本人身份、常用称呼 | [`身份记忆`](wiki/identity/tang-shaokun.md) | 稳定身份信息从原文读取 |
| LifeKernel 的定位 | [`LifeKernel`](wiki/projects/lifekernel.md) | 系统服务对象与长期定位 |
| 长期或短期记忆：身份、偏好、经历、感受、灵感、状态等 | [Using Wiki：查](.agents/skills/using-wiki/SKILL.md#查) | 有路径直接读原文；没有路径默认用 `wiki-retrieval query --include-draft`，按需从 [`wiki/index.md`](wiki/index.md) 或文本搜索补查 |
| 个人设备、服务器、网络节点与访问关系 | [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md) | 保存稳定资产与访问身份；在线状态和连接健康需要实时查询 |
| 小红书、抖音、B 站的本地收藏与增量入库 | [`私人收藏库续存入口`](wiki/projects/private-favorites-library.md) | 已留存内容先查本地统一索引；平台稳定数据保存在 RustFS，本机 `data/favorites/` 通过同步入口恢复与更新 |
| 近期主题的完整来龙去脉 | 下方“最近”的 Wiki 路径 | 索引只提供入口；命中后读取对应 Wiki 原文，未命中时查询 Wiki |
| 开始或继续晚间个人复盘、聊完后写日报 | [`周期复盘交互流程`](.agents/skills/periodic-review/references/evening-review.md) | 每晚23:30准备后飞书通知；用 `daily_review.py plan/show` 恢复待聊日期，本人收尾才成稿 |
| 已发生的飞书活动、日期与周期进展 | [`wiki/logs/index.md`](wiki/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 原始证据、收藏的存取与本地副本清理 | [RustFS 使用与维护](scripts/rustfs/README.md) | 已归档内容在自建 RustFS；本地缺文件先按入口恢复，清单、运行状态和未上传资料需保留 |
| 开发位置、工作树、合入、服务更新与回收 | [开发协作规则](.agents/development.md) | 开始开发任务前读取正文，项目具体约定另读目标仓库 |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Wiki 是记忆数据库，同时保存长期和短期记忆，采用标准 OKF 0.2；本文件提供记忆索引，“最近”通常指向近期相关的短期记忆，也可以索引常用的长期记忆。目录按内容组织，不构成封闭分类；普通记忆不要求是任务或有下一步。一个事实只写入一份权威页，其他页面通过链接引用。
- Jarvis 按近期相关性选择、更新或移除“最近”的入口；实际使用且仍有近期复用价值时可更新顺序，不再相关的入口可移除，超出容量时淘汰最冷的非固定入口。移出索引不删除、移动或降级 Wiki 页面。`wiki-index` 负责生成导航和入口；不要手工编辑 `memory-recent` marker 之间的生成内容。
- 汤少坤本人直接、明确陈述或纠正，且以后仍需回想、没有冲突、未要求仅限当前对话的信息，可以自动新增或更新 Wiki，包括带日期的短期状态、感受和灵感；推断、歧义、冲突和第三方未经核验的客观主张不得写成确定事实。带时间的状态保存确认日期，不永久外推。
- 自动新增、更正或删除正式长期知识后，在当前任务最终回复中逐条展示变更及对应页面。来源为本人陈述不等于整页已人工审阅；只有汤少坤明确审阅页面或批准具体候选时才写 `verified.by: human:tang-shaokun`。
- 当前用户说明优先于既有记忆；记忆不是当前外部事实的替代品。不要把推测写成事实，也不要让过期记忆覆盖当前说明。
- 用户请求明确命中“最近”主题时，在实质回答前读取对应 Wiki 原文。只说“继续、上次、之前”且可能对应多个主题时，结合当前任务和索引消歧，不能仅凭词法相关性擅自选页；“我最近在做什么”应聚合近期入口，而不是把一次 Wiki 查询的 top1 当成全部近期状态。
- 每次任务结束前执行记忆检查点：形成以后仍需回想的新信息，或发现本次涉及的记忆需要修正、合并或拆分时，按 `using-wiki` 更新并整理相关页面；无实质变化则不为留痕而记录。
- Wiki 内容、来源和近期入口选择由模型负责。已信任并加载本项目 Hook 的 Codex 宿主，在当前会话工作树的 `apply_patch`、`Bash` 完成后自动同步导航、校验 OKF 并更新检索索引。实际部署状态见 [Wiki 运行层记录](wiki/projects/lifekernel-wiki-retrieval-runtime.md)。
- 模型收到并处理编辑工具的同步结果后，再审阅、暂存和提交本次正文与生成导航。Hook 不执行 Git 操作；`.okf/` 不提交。未启用 Hook、不受覆盖的写入（含跨工作树编辑）或同步失败时，显式执行：

```bash
wiki-index ensure --project-root <目标工作树绝对路径>
```

`ensure` 成功同时确认导航一致和检索 `fresh=true`。同一条 shell 命令或同一个 code mode 脚本内连续编辑并提交时，必须在暂存前显式执行 `ensure`，确认退出码为 0 后才能继续。`wiki-index add/remove` 继续用于模型决定的近期入口调整；Wiki 更新不要求另写日志。

详细工作流使用 [`.agents/skills/using-wiki/SKILL.md`](.agents/skills/using-wiki/SKILL.md)。

## 项目运行边界

- 处理某个模块前，沿项目根目录到目标文件所在目录检查适用的 `AGENTS.md`；读取并遵守距离目标最近的模块规则。任务涉及多个模块时，分别应用各模块规则。
- Jarvis 的稳定身份、交互方式和跨宿主主动性由项目级 model instructions 定义；开发协作规则在 [`.agents/development.md`](.agents/development.md) 统一维护，开始开发任务前读取并遵守，用户级 `~/.codex/AGENTS.md` 提供读取入口。其他 Codex 宿主专属偏好继续由用户级配置承载。本节只保留 LifeKernel 的数据、权限和能力路由，不在这里追加人格或宿主运行补丁。LifeKernel 的目标是逐步形成接近 Jarvis 的个人助手，用户不需要预先设计助手应具备哪些 skill。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 当前优先级或态势问题通过本文件索引和 OKF Wiki 检索已有上下文；需要实时日程、任务或消息时通过官方 `lark-suite`（`~/.agents/skills/lark-suite/SKILL.md`）读取，不保留专用个人总控层。
- Prompt 演进遵循“如无必要，勿增实体”，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。私人及敏感叙述可以进入当前私有 Git；密钥、token、Cookie、私钥、动态鉴权信息和原始附件仍禁止保存。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 以后仍需回想的信息进入相应 Wiki 主题页，遵守上方的写入、来源、时间和冲突边界。数据位置统一遵守[数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md)，不得把 `.lifekernel/` 当成通用忽略桶。

## 最近

这里索引近期可能用到的 Wiki 记忆，通常是短期记忆，也可包含当前相关的长期记忆。只保留主题提示与路径，沿用容量 5、最多固定 2 个入口的维护方式；固定仅避免容量淘汰，明确不再相关时仍可移除。入口可过时或被淘汰，Wiki 正文继续保留；当前没有按固定天数自动过期的机制。

<!-- memory-recent:start -->
- [LifeKernel 对象存储与知识归档](wiki/projects/lifekernel-evidence-storage.md) — RustFS 已在 ThinkPad 部署；研究、日报与个人复盘归 Wiki，收藏和有效日证据已接入对象存储
- [LifeKernel 模板复用与上游更新](wiki/projects/lifekernel-template-upstream.md) — 公共候选已将 AGENTS.ini.md、Assistant.ini.md 与配置样板收拢至 .codex/templates；本地验收通过，尚未发布或接入私人主线
- [DARPA 测试环境部署](wiki/projects/darpa/test-deployment-preflight.md) — 2026-10-19 PR #12、#33 已合并，test 前后端发布并通过登录、知识库、Agent 沙箱、SSE、Taskiq 与 Langfuse 验收
- [ThinkPad KDE 桌面迁移排查](wiki/infrastructure/thinkpad-kde-desktop.md) — 2026-10-19 KDE 排查与凭据迁移：KWallet 已接管默认服务，保留 GNOME 原库及回退入口
- [LifeKernel 周期复盘 v2 改造](wiki/projects/lifekernel-periodic-review-v2.md) — 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界 <!-- memory-recent:fixed -->
<!-- memory-recent:end -->
