# LifeKernel 常驻记忆

## 长期记忆摘要

- 汤少坤是 LifeKernel 的所有者；本名是汤少坤，常用标识为 `Krual`、`Shaokun.Tang`。可以称呼 Krual，但不得把别名表述为本名。正式资料见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)。
- LifeKernel 不是面向他人的产品，而是只为汤少坤服务的人生管理系统，用于管理生活、工作、关系与长期目标，并逐步形成接近 Jarvis 的个人助手。正式定位见 [`wiki/projects/lifekernel.md`](wiki/projects/lifekernel.md)。
- 回答应直接、务实、可执行；优先结合仓库中的权威资料，不确定时明确说明。

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 稳定身份、偏好、人物、目标、项目、决定或经验 | [`okf-retrieval` 检索运行层](.agents/skills/maintain-continuity/references/wiki-retrieval.md) | 路径不明确时先查询派生索引，再按需读取权威 Wiki 原文；查询失败则从 [`wiki/index.md`](wiki/index.md) 渐进检索 |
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

### DATGS 开发写作助手智能体 Prompt 方案
- 主题：`datgs-writing-agent-prompts`；状态：`active`；最近有效参与：`2026-08-24`
- 最近：写作意图、宏观调研和双规划方案已形成正式候选。2026-08-24 已核对当前 Write V6 深调实现并完成一轮公开研究：现实现是按 argument 分片、有界并行、严格材料校验的取材器，但缺少研究问题驱动的自适应检索、证据更新、缺口/冲突判断、重规划和补调闭环。学术、OpenAI、Anthropic、智谱、Kimi 与开源实践共同表明，可靠自主调研的核心是持续更新的证据—缺口—下一步循环；多智能体只适合可并行且依赖较弱的方向。
- 已经确定：汤少坤明确判断当前深度调研不可用，决定先重新调研和设计，不以现有实现作为目标约束。目标主链仍为：意图识别 → 宏观调研 → 总规划 → G2 → 深度调研 → 证据分析与评估 → 写作蓝图 → 一次性全文写作 → 全文审验与修订 → 交付。研究计划应是可修订的研究议程，不是不可变化的任务清单；深调负责足以驱动下一步检索的局部相关性、来源质量、冲突和覆盖判断，证据评估负责跨材料的全局综合与结论裁决。
- 接下来：先形成深度调研的方法论、阶段边界、最小产物、动态停止条件、并行策略和失败交接设计，再由产物反推完整 Prompt；随后用通用长文、内参专报和高歧义官方文章验证覆盖、证据可追溯性、冲突处理、终止和下游可消费性。
- 相关记忆：[`wiki/continuity/handoffs/active/datgs-writing-agent-prompts.md`](wiki/continuity/handoffs/active/datgs-writing-agent-prompts.md)

### LifeKernel Jarvis 个人助手演进
- 主题：`lifekernel-jarvis-assistant`；状态：`active`；最近有效参与：`2026-08-24`
- 最近：小红书、抖音和 B 站收藏已迁入本机 Git 忽略的 `.lifekernel/favorites/` 私人内容库，2026-08-24 快照和 625 条去重统一索引已验证。首个专题已定位并核验 `firecrawl/pdf-inspector`。LifeKernel 现新增项目级 `read-local-documents` Skill，固定本地 AnyDoc 0.2.3，可把 Office、OpenDocument、RTF、EPUB、CSV 和文本型 PDF 转为 Markdown；代表性格式、损坏文件、无文本 PDF 和无联网转换均已验证。
- 已经确定：收藏长期作为本机候选情报库保存，不整批进入 Wiki，也不继续占用 drafts。文档读取能力只在 LifeKernel 项目启用，原文件保持不变，默认输出临时 Markdown；不全局安装、不上传云端、不自动升级 AnyDoc。扫描版或图片型 PDF 明确转入单独 OCR 判断，PDF 结果仍需检查中文编码、表格和阅读顺序。任何浏览器外部状态修改仍须逐次确认。
- 接下来：在真实本地文档任务中观察 `read-local-documents` 的中文、复杂版面、图表和公式保真度，必要时用 pdftotext、pdfinfo 或 LibreOffice 交叉检查；OCR、云解析或 AnyDoc 升级另行批准。若继续推进 PDF 专题，再用约 30 份脱敏 PDF 对照 PyMuPDF、`pdf-inspector 1.17.0` 与 MinerU。另行决定是否清理 Claude 与 OpenClaw 的额外 Skill；v16 行为与 DSH rc.8 切换继续按原边界跟踪。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md`](wiki/continuity/handoffs/active/lifekernel-jarvis-assistant.md)

### LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki
- 主题：`lifekernel-wiki-retrieval-runtime`；状态：`active`；最近有效参与：`2026-08-23`
- 最近：截至 2026-08-23，Fayu DATGS Wiki 已在提交 `0eaac57f55f6` 建立 `document-validity/` 分类体系，用 `valid`、`invalid`、`needs-review` 记录文档在明确 scope、核验时间和代码基线下的有效性；正式路径 validate 14 文档、0 错误/0 警告，索引 fresh，两个中英文查询均将分类合同排在首位。Wiki 与 DATGS 父仓库均干净，Wiki仍无远端。
- 已经确定：DATGS 文档有效性不复用 Wiki 页面的治理 `status`，统一写入 `x-datgs.document_validity.verdict`；证据不足或关联实现变化时归入 `needs-review`，不得被迫判为 valid/invalid。判定变化时移动同一记录并更新 verdict，由 Git 保留历史；首版范围仍只覆盖 agent_runtime/agent_sessions 相关文档。
- 接下来：发现或复核范围内文档时，按合同创建 document-validity record；关联代码变化后先把原 valid 记录转为 needs-review，完成源码和测试核验后再定案。只有显式调用 `$maintain-datgs-wiki` 才批量审阅 develop merge；另行决定无远端 Wiki 是否需要备份。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-wiki-retrieval-runtime.md`](wiki/continuity/handoffs/active/lifekernel-wiki-retrieval-runtime.md)

### LifeKernel 周期复盘 v2 改造
- 主题：`lifekernel-periodic-review-v2`；状态：`active`，保护；最近有效参与：`2026-08-19`
- 最近：2026-08-19 的 08:05 Scheduled 已按新规则端到端完成 08-18 报告，采入 AI 写作智能体方案会 supplement，在说话人映射冲突下只记录可靠方向而未强行归责；全库校验 0 错误、0 警告，报告提交为 `b2d083b`，08:20 再查无到期日报。
- 已经确定：`list_due_periods.py` 返回的 target 是窗口闭合的最终判定；Last run 仅是上次执行元数据，Agent 不得再次用它或相对日期否决 target。此次不需要重启 app-server。
- 接下来：汤少坤阅读 08-14 至 08-18 可视化日报，判断主线、零活动窗口和递归遗留是否具有阅读价值；据此决定日 facts 的遗留密度，以及是否继续 Codex 聊天与项目 Git/聊天信源的只读样本评估。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md`](wiki/continuity/handoffs/active/lifekernel-periodic-review-v2.md)

### LifeKernel 个人总控简报质量
- 主题：`lifekernel-command-center-briefing`；状态：`active`；最近有效参与：`2026-08-15`
- 最近：2026-08-15 首次按新契约正式生成并投递短正文成功：正文只保留一段态势、3 个行动和 1 段风险，完整审计简报留在本地；结构校验通过，幂等本人投递成功。真实阅读密度仍等待汤少坤反馈。
- 已经确定：投递正文 = 一段态势 + 按重要性排序的行动清单（数量由当天真实需要决定，无上限）+ 可选风险；审计内容仅在影响当天判断时以一句话进入正文。
- 接下来：由汤少坤阅读 08-15 短正文并给出满意或调整结论；满意则结束本主题的结构验收，不满意再按具体重复、遗漏或密度问题调整。
- 相关记忆：[`wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md`](wiki/continuity/handoffs/active/lifekernel-command-center-briefing.md)

<!-- memory-recent:end -->
