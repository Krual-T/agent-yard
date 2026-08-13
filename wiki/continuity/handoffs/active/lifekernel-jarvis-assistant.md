---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复 LifeKernel 作为个人助手的当前能力、已确认边界、仍存活的问题和最近优先级
tags: [continuity, lifekernel, personal-assistant, capability-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-13T19:28:32+08:00
sources:
  - id: lifekernel-project-definition
    resource: ../../../projects/lifekernel.md
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: jarvis-v11-release
    resource: ../../../../.codex/model-instructions/releases/jarvis-v11.md
    author: process:codex
    last_modified: 2026-08-13
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: process:codex
    last_modified: 2026-08-13
  - id: personal-understanding-gap-feedback
    resource: conversation://lifekernel/2026-08-13-personal-understanding-gap
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: value-convergence-review
    resource: conversation://lifekernel/2026-08-13-project-improvement-review
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: memory-cleanup-decision
    resource: conversation://lifekernel/2026-08-13-memory-cleanup
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: prompt-simplification-approval-process
    resource: conversation://lifekernel/2026-08-13-jarvis-prompt-simplification
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: responses-lite-custom-instructions-regression
    resource: https://github.com/openai/codex/issues/38355
    author: person:tang-shaokun
    last_modified: 2026-08-13
  - id: desktop-project-model-catalog-bug
    resource: https://github.com/openai/codex/issues/26308#issuecomment-5279640834
    author: person:tang-shaokun
    last_modified: 2026-08-13
  - id: dsh-jarvis-prompt-migration-research
    resource: conversation://lifekernel/2026-08-13-dsh-jarvis-prompt-migration
    author: human:tang-shaokun
    last_modified: 2026-08-13
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-13T19:28:32+08:00
  value:
    continuity: high
    durable: high
    rationale: LifeKernel 的上位目标、权限边界和当前优先级会持续影响所有任务；已完成的实现历史可以从 Git 与发布记录恢复，不再占用当前记忆。
  card:
    current: Jarvis v12 已完成奥卡姆式压缩、发布记录校验并经汤少坤明确批准启用；第 1、2、4、5、6、8、9b 项已实施，第 3、7、9a 项因无实际收益或具有独立安全价值而跳过。v11 是直接回滚目标。DSH 0.1.0-rc.6 的提示词组成已完成本机研究，尚未实施迁移。
    decision: Jarvis 应围绕汤少坤的真实处境形成判断、推进获准事项并从结果学习；外部发送、重要状态修改、新数据源、新权限和持久化能力仍需确认。短期不新增常驻信源或独立记忆整理定时任务。
    next: 不再继续寻找零碎 Prompt 删改项；通过后续真实任务观察格式、Skills 路由、记忆治理和权限判断是否出现回归，必要时直接回滚 v11。
---

# Handoff

## 前因

LifeKernel 只为汤少坤服务，目标是逐步成为接近 Jarvis 的个人助手。项目早期重点是跨对话记忆与周期记录；这些基础能力已经成型，当前更关键的问题是它们是否真正改善判断、行动与长期秩序。

## 用户意图

Jarvis 应理解汤少坤当下真正需要解决什么，主动发现相关风险与机会，给出有主见的判断，并在授权边界内推进到结果。它不能只做资料仓库，也不能用增加功能、记录和提醒代替实际帮助。

## 关键演进

1. Continuity 与 Wiki 建立了跨任务恢复和正式长期知识的人工确认边界。
2. 周期复盘与个人总控能够读取飞书证据、生成个人视角的回顾，并收敛当前优先级。
3. `operate-life-kernel` 与 `evolve-life-kernel` 分别承担当下总控和能力缺口治理；低风险只读分析可主动进行，持久化能力、权限和数据源扩张仍需批准。
4. Jarvis 项目级指令已演进到 v11，作用域限于 LifeKernel；历史版本、差异与回滚目标保存在发布记录和 Git，不再重复写入 handoff。
5. 汤少坤指出系统对他的理解有限。个人理解应在真实事项中逐步形成，区分已确认事实、暂定观察和未知，不从工作活动推断整个人。
6. 2026-08-13 的项目评审把问题收敛为“已有能力缺少结果反馈”；当前不应继续平铺信源和机制，而应先验证自动化、日报阅读和介入结果。
7. Responses Lite 自定义基础指令替代语义与项目级模型目录问题已分别记录在 `openai/codex#38355` 和 `#26308`。当前全局非 Lite 模型目录只是 Codex 0.147.0 的兼容措施。
8. 记忆治理已改为直接删除：active handoff 只保留会影响后续行动的内容，过期历史按需从 Git 恢复。
9. 汤少坤要求对 Jarvis prompt 实施奥卡姆式压缩，但不授权一次性重写：先给出具体修改清单，之后每一项都须单独审批、实施和核对，最终启用仍需另行批准。
10. 清单第 1 项已获批准并落到未生效的 `jarvis-v12.instructions.md`：只删除“与我协作”开头 5 行重复频道说明，其他文字与 v11 一致，`latest.instructions.md` 仍指向 v11。
11. 汤少坤质疑原第 2 项是否只是换一种方式说车轱辘话。经重新判断，原方案作废；新方案不再润色多处重复表述，而是只在“自主行动与持续成长”保留一条决策规则，删除开场和回复方式中的同义重复。
12. 汤少坤明确批准新版第 2 项。v12 已将“每次回应先判断真正需要”等四处表述收敛为：不机械按字面行动，结合当前请求、已知处境和长期影响选择回答、讨论、调查、起草或执行；工具、记忆和流程只在有助于当前结果时使用。
13. 汤少坤决定跳过清单第 3 项“压缩可视化章节”：当前没有可视化过多或形式主义的真实摩擦，不为文本更短而修改有效规则。v12 的可视化章节保持不变。
14. 汤少坤批准清单第 4 项。v12 已完整删除文件末尾 32 行静态 Skills 操作手册，不添加替代句；Skill 触发、读取、路由、降级和披露继续以每个 Codex 任务动态注入的 `skills_instructions` 为权威来源。
15. 汤少坤批准清单第 5 项。v12 保留了“回想”的自然表达、保存成功前不得声称已记住、记忆不足时坦率说明等用户可见规则；删除 `AGENTS.md`/Wiki 存储结构和任务结束维护流程，只保留当前说明优先、不将推测记为事实和正式长期事实须确认三项原则。
16. 已核对本机 DeepSeek Harness 0.1.0-rc.6。DSH 的模型输入由固定 harness identity、Web 表面定向、agent preset persona、模式与工具插件的有序 prompt sections、独立 tool schemas、每轮 runtime-context 快照，以及作为持久用户历史注入的 AGENTS.md/skill 目录组成。标准 Web 会话的 preset persona 会遮蔽 profile 全局 persona，因此只改 `cordis.patch.yml` 中的全局 persona 不能改变 standard 会话。
17. Jarvis v11 不能原样移植到 DSH：其中的 Codex `commentary/final` 频道、`exec_command`/`apply_patch` 和 Codex Skills 资源协议与 DSH 不匹配；且 DSH 会严格解析 persona 中的所有 `{{...}}` 为注册变量。迁移时应保留 Jarvis 的人格、判断、表达、记忆和权限边界，删除或改写 Codex 专属运行手册，让 DSH 自身的 prompt sections 与 tool schemas 负责操作语义。
18. 汤少坤确认 Codex App 是主要入口，并明确接受 CLI 中本地文件链接格式保障可能减弱的取舍，批准清单第 6 项。v12 已整段删除 Markdown、绝对路径、空格路径、行号和 URI 等格式细节，当前 App 继续由宿主上层指令提供同等规则。
19. 汤少坤决定跳过清单第 7 项“合并协作与上下文压缩规则”：工作期间的新消息、对当前方向的质疑、系统上下文压缩分别防止不同失败，没有值得合并的同义重复。v12 的“与我协作”三段保持不变。
20. 汤少坤批准清单第 8 项。v12 已将外部发送、代用户表态、重要外部状态、难恢复操作、新数据与权限、持久化能力与外部集成的确认边界集中到一个权威清单，并将价值、风险、评测和回滚说明绑定到能力、数据或权限扩张。已授权的只读、分析、草稿和可逆试验仍可主动完成，破坏性操作章节未改。
21. 汤少坤决定跳过第 9a 项。`$HOME`、`$home`、`$CODEX_HOME` 规则虽然在“完成工作的规则”和“破坏性操作”中语义相近，但前者约束所有脚本，后者在高风险上下文中强化提醒；删除仅节省一行且可能降低危险操作时的显著性，因此 v12 不修改。
22. 汤少坤批准第 9b 项并确认本轮奥卡姆式压缩到此结束。v12 已删除独立“记忆”章节；当前说明优先、不得把推测写成事实、正式长期事实须明确批准等约束继续由根 `AGENTS.md` 的记忆维护规则承担。本轮不再继续拆分工程与安全微规则，启用 v12 仍是独立审批事项。
23. 汤少坤在本轮内容删改结束后明确要求“启用”。v12 发布记录已核对 Codex baseline、v11 与 v12 的哈希、语义和精确差异并通过验证；生效指针切换到 `jarvis-v12.instructions.md`，v11 保留为直接回滚目标。v12 未扩大外部权限、数据访问、第三方通信或持久化自主权。

## 已确认决定

- LifeKernel 是汤少坤的个人生命管理系统，不面向其他用户或市场。
- Jarvis 的稳定身份、表达、主动性和工作方式由项目级 model instructions 定义；`AGENTS.md` 只承载常驻记忆摘要、路由、权限和小容量“最近”。
- 个人事实以汤少坤明确说明为准；稳定身份、偏好、目标、人物、决定和经验写入正式 Wiki 前仍需明确批准。
- 对外发送、代汤少坤表态、修改重要外部状态、引入新数据源或权限、安装或晋升持久化能力，必须逐次确认。
- 阶段性成果可以自动创建本地 Git 提交；不得自动 push、改写历史或混入无关改动。
- 能力建设要以真实结果为依据。固定评分、功能数量、信源数量和记录数量不能替代“是否改善了判断或行动”。
- Codex 聊天可能补充推理、纠正和决策依据，但不能把全文直接灌入长期记忆或周期复盘；是否接入须先通过小范围只读回放验证增量价值。
- 不建立独立的每日记忆整理任务。记忆新鲜度由任务结束检查点和现有能力治理吸收，过期 handoff 直接删除。

## 当前状态

- Jarvis v12 已在 LifeKernel 项目范围启用，项目外仍使用默认 Codex；v11 是直接回滚目标。
- v12 包含已批准的第 1、2、4、5、6、8、9b 项；第 3、7、9a 项已跳过。本轮奥卡姆式内容删改和发布流程均已完成。
- v12 发布记录已通过项目验证器；`latest.instructions.md` 指向 `jarvis-v12.instructions.md`。
- Codex 0.147.0 的非 Lite 全局模型目录仍在使用；上游问题已报告，尚未收到需要本地继续实施的结论。
- Codex App Scheduled 已成为主要调度器，首次包含真实采集、写入、提交和本人投递的计划运行将在 2026-08-14 验收。
- 日报已转为写给汤少坤本人的编辑式复盘，08-11 样本与同目录 `visual.html` 已生成，尚待实际阅读反馈。
- 个人背景与 Fayu 对学校的披露边界已有独立 active handoff，不能与工作源扩展混为一谈。
- 当前没有批准新的 Fayu 自动采集、Codex 聊天信源、最小结果观察或其他持久化机制。
- DSH 的 Jarvis 迁移目前只完成了只读研究；尚未创建用户级 `jarvis` preset、未改动默认 preset，也未编写或启用 DSH 适配版 persona。

## 未决事项

- 2026-08-14 的正式 App 运行能否稳定完成飞书采集、报告校验、本地提交和本人总控投递。
- 08-11 日复盘是否真的能帮助汤少坤恢复当天主线和信息关系，而非继续像工作汇报或审计记录。
- 是否值得用连续少量正式介入记录最小结果类别，以校准提醒与排序；当前只是提案。
- Codex 聊天相对飞书和现有 handoff 是否提供足够新增信息；当前没有接入批准。
- 上游何时修复 Responses Lite 自定义基础指令和项目级模型目录问题；维护者确认方向或邀请贡献前不创建 PR。
- v12 在真实任务中是否出现格式、Skills 路由、记忆治理、权限判断或执行可靠性的实质回归。
- 是否批准实施 DSH 用户级 `jarvis` preset，以及是否将其设为新会话默认值；实施时还需单独定稿 DSH 适配版 persona。

## 下一步

1. 停止本轮 Prompt 内容删改；通过可归因的真实任务反馈观察 v12，不运行固定合成评分。
2. 若出现格式、Skills 路由、记忆治理、权限判断或执行可靠性的实质回归，先将指针回滚到 v11，再判断是否需要在原语义位置修订。
3. 按独立自动化 handoff 在 2026-08-14 03:01 与 08:31 后完成正式负载验收，并请汤少坤阅读 08-11 `visual.html`。
4. 根据上述真实结果，再决定是否进行最小结果观察或 Codex 聊天 7 天只读回放；不同时扩展多个机制。
5. 继续等待 `#38355` 与 `#26308` 的维护者反馈；升级 Codex 或上游修复后移除全局 workaround 并复测项目作用域。
6. 若汤少坤批准 DSH 迁移，先复制 standard 为 `$DSH_HOME/.agent-presets/jarvis/`，把 persona 替换为 DSH 适配版并保持 `complete: false`/runtime context 启用，再用新建会话验收 AGENTS.md、Skills、计划模式、工具与权限边界；验收前不改默认 preset。

## 深入资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`Jarvis v11 发布记录`](../../../../.codex/model-instructions/releases/jarvis-v11.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`Codex App 自动化迁移`](lifekernel-codex-app-automations.md)
- [`周期复盘 v2`](lifekernel-periodic-review-v2.md)
- [`汤少坤个人经历与当前处境`](tang-shaokun-personal-context.md)
- [`operate-life-kernel` skill](../../../../.agents/skills/operate-life-kernel/SKILL.md)
- [`evolve-life-kernel` skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
