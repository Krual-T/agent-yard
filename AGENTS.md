# LifeKernel 常驻记忆

## 常驻要求

- 汤少坤的常驻要求：“记住第一性原理 确保每次都能想到”。每次判断和行动先从最终目标、基本机制和真实约束出发，抓住关键障碍并推进结果。完整执行规则见[Jarvis提示词的任务推进模块](.codex/model-instructions/Jarvis.md#任务推进)。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 本人身份、常用称呼 | [`身份记忆`](wiki/identity/tang-shaokun.md) | 稳定身份信息从原文读取 |
| LifeKernel 的定位 | [`LifeKernel`](wiki/projects/lifekernel.md) | 系统服务对象与长期定位 |
| 长期或短期记忆：身份、偏好、经历、感受、灵感、状态等 | [Using Wiki：查](.agents/skills/memory-pack/using-wiki/SKILL.md#查) | 有路径直接读原文；没有路径按 skill 检索，按需补查目录或文本 |
| 灵感、尚未展开的想法 | [灵感箱](wiki/ideas/index.md) | 按主题保存灵感原意，相关调研与实验通过链接关联 |
| 个人设备、服务器、网络节点与访问关系 | [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md) | 保存稳定资产与访问身份；在线状态和连接健康需要实时查询 |
| 小红书、抖音、B 站的收藏与增量入库 | [`私人收藏库续存入口`](wiki/projects/private-favorites-library.md) | 用 `node scripts/favorites/sync.mjs query` 直接查询 RustFS 中已发布的收藏；默认不保存本地副本或索引 |
| 近期主题的完整来龙去脉 | 下方“最近”的 Wiki 路径 | 索引只提供入口；命中后读取对应 Wiki 原文，未命中时查询 Wiki |
| 开始或继续日周月年复盘、聊完后写日报 | [`周期复盘实例约定`](.agents/skills/memory-pack/periodic-review/AGENTS.md) | 按已登记来源阅读；已有待聊记录继续恢复，本人收尾才成稿 |
| 已发生的飞书活动、日期与周期进展 | [`wiki/logs/index.md`](wiki/logs/index.md) | 需要当前状态时改用相应飞书 skill |
| 飞书身份与账号归属 | [`feishu/身份/accounts.yaml`](feishu/身份/accounts.yaml) | `open_id` 与应用绑定，不凭显示名或最近登录推断 |
| Git 数据与提交边界 | [数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md) | 密钥、token、raw 附件和运行环境不得进入 Git |
| 原始证据、收藏的存取与本地副本清理 | [RustFS 使用与维护](scripts/rustfs/README.md) | 原件、清单与运行状态保存在 S3，按 URI 直读；未上传日材料暂存 `tmp/periodic-review/`，核验成功后清理 |
| 开发位置、工作树、合入、服务更新与回收 | [开发协作规则](.agents/development.md) | 开始开发任务前读取正文，项目具体约定另读目标仓库 |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills/) | 优先组合现有 skill，再判断是否需要扩展能力 |

## 记忆维护

- Wiki 保存长期和短期记忆，遵循 OKF 0.2；一个事实只保留一份权威记录。经历、感受、灵感和状态都可以记录，不要求有待办或下一步。查询、写入和整理 Wiki（含近期索引）时，先读取并遵循 [Using Wiki](.agents/skills/memory-pack/using-wiki/SKILL.md)，同步与提交也按该流程执行。
- 汤少坤本人直接、明确陈述或纠正，且以后仍需回想、没有冲突、未要求仅限当前对话的信息，可以自动新增或更新 Wiki，包括带日期的短期状态、感受和灵感；推断、歧义、冲突和第三方未经核验的客观主张不得写成确定事实。带时间的状态保存确认日期，不永久外推。
- 自动新增、更正或删除正式长期知识后，在当前任务最终回复中逐条展示变更及对应页面。来源为本人陈述不等于整页已人工审阅；只有汤少坤明确审阅页面或批准具体候选时才写 `verified.by: human:tang-shaokun`。
- 当前用户说明优先于既有记忆；记忆不是当前外部事实的替代品。不要把推测写成事实，也不要让过期记忆覆盖当前说明。
- 用户请求明确命中“最近”主题时，在实质回答前读取对应 Wiki 原文。只说“继续、上次、之前”且可能对应多个主题时，结合当前任务和索引消歧，不能仅凭词法相关性擅自选页；“我最近在做什么”应聚合近期入口，而不是把一次 Wiki 查询的 top1 当成全部近期状态。
- 每次任务结束前检查：有以后仍需回想的新信息，或相关记忆需要修正、合并、拆分时，更新并整理对应页面；无实质变化则不为留痕而记录。
- 每日复盘同时整理 Wiki 的篇幅、时效与目录结构，按需要调整、合并、删除或拆分页面；执行方式见[周期复盘实例约定](.agents/skills/memory-pack/periodic-review/AGENTS.md#wiki整理)。

## 项目运行边界

- 处理某个模块前，沿项目根目录到目标文件所在目录检查适用的 `AGENTS.md`；读取并遵守距离目标最近的模块规则。任务涉及多个模块时，分别应用各模块规则。
- Jarvis 的稳定身份、交互方式和跨宿主主动性由[项目级 model instructions](.codex/model-instructions/Jarvis.md)维护，Codex 宿主偏好由用户级配置承载。开始开发任务前读取并遵守[开发协作规则](.agents/development.md)。能力优先复用现有 Skill，用户不必预先设计 Skill。
- 默认授权：可自动读取已授权信息、整理、分析、提醒并生成草稿；向第三方发送内容、代用户表态或修改任何外部状态仍须逐次确认；高风险操作禁止自动执行。
- 当前优先级或态势问题通过本文件索引和 OKF Wiki 检索已有上下文；需要实时日程、任务或消息时通过官方 `lark-suite`（`~/.agents/skills/lark-suite/SKILL.md`）读取，不保留专用个人总控层。
- Prompt 演进遵循“如无必要，勿增实体”，优先在原语义位置重写、合并或删除。
- 主动探索可自动进行只读公开研究和隔离小试验，但不得泄露私人上下文、自动安装或晋升 skill、增加数据源或权限。私人及敏感叙述可以进入当前私有 Git；密钥、token、Cookie、私钥、动态鉴权信息和原始附件仍禁止保存。持久化改造、权限扩张和外部集成必须先提出证据、评测和回滚方案并等待批准。
- 数据位置遵循[数据放置与 Git 策略](wiki/decisions/lifekernel-data-placement.md)，不得把 `.lifekernel/` 当成通用忽略桶。

## 最近

Jarvis 按近期相关性选择入口，只保留主题提示与路径，容量与固定上限以 [Using Wiki 配置](.agents/skills/memory-pack/using-wiki/config.toml) 为准。实际使用且仍有复用价值时更新顺序，不再相关时移除；超出容量时淘汰最冷的非固定入口，不按固定天数过期。固定仅避免容量淘汰，移出索引不删除、移动或降级 Wiki 页面。导航与下方入口由工具生成，不手工编辑 `memory-recent` 区域。

<!-- memory-recent:start -->
- [蓝藻五级严重程度分类训练](wiki/projects/cyanobacteria/classification-severity-training.md) — 11月20日14:48：全场景pooled baseline完成3轮验证、第4轮训练接近结束；当前最佳Macro-MAE为0.3451、F1为66.74%，路由已完成
- [AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计](wiki/projects/datgs/ai4ss-sandbox-layout-and-html-export.md) — AI4SS 对话和项目文件预览可直读 sandbox 图片，publish 为可选；中文布局与 HTML 图表导出已交付
- [蓝藻五级分割区域编辑器](wiki/projects/cyanobacteria/segmentation-editor.md) — 11月19日聚类前后端优化已上线7860，12MP合成图5块中位4.30降至2.58秒；Yard链路已核验，正式聚类仍为CPU
- [DATGS Wiki 的生成链路、并发与冲突](wiki/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) — 11月19日现状已复核：PG正文与修订、固定生成流水线、原文向量及Agent工具；冲突恢复缺口见最新报告
- [LifeKernel 周期复盘](wiki/projects/lifekernel-periodic-review-v2.md) — 现行复盘流程、每日Wiki整理及体验反馈和实施历史的入口 <!-- memory-recent:fixed -->
<!-- memory-recent:end -->
