---
type: Note
title: "DARPA 对话容量与上下文整理"
description: "ContextCompactMiddleware 重写待办：用户原文 20,000 tokens、Pi 摘要 Prompt、连续压缩与验收；附既有容量和事件规则"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-context-compact-rewrite-20261022
    resource: conversation://codex/01a16257-8f43-7b22-b9ac-33e7c43b1095
    author: human:tang-shaokun
  - id: pi-compaction-source-20261022
    resource: https://github.com/earendil-works/pi/blob/7c22a93d0ed02092142fa63823e63d76aa4e2406/packages/coding-agent/src/core/compaction/compaction.ts
    author: project:pi
  - id: owner-usage-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: owner-compaction-wait-hint-20261017
    resource: conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b
    author: human:tang-shaokun
  - id: owner-context-percentage-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-percentage
    author: human:tang-shaokun
  - id: context-percentage-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation
    author: system:jarvis
  - id: context-compaction-harness-research-20261015
    resource: ../../../research/darpa/context-compaction-harness-research-20261015.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 对话容量与上下文整理

截至 2026-10-15，容量展示和整理事件已合入开发机 `develop` 并部署。本人选定应用对话预算 256,000 token、整理阈值 90%；百分比按实际输入用量除以 230,400 计算，最高显示 99%。模型原始容量元数据保持原义。此前按模型容量 70% 整理的规则已由该方案替代。[本人要求](conversation://lifekernel/2026-10-15-darpa-context-percentage)

## 2026-10-22 待办：ContextCompactMiddleware

**状态：待开发，由用户交给其他 agent 执行。** 本旁支仅整理需求，没有修改 DARPA 代码、分配执行者或更新开发服务。

用户要求长对话整理后继续记住早期要求，并明确选择重写摘要中间件，命名为 `ContextCompactMiddleware`。本人随后补充“用户消息预算用 pi 的值”，最后要求把清晰需求写入待办，交给其他 agent 开发。[本轮要求](conversation://codex/01a16257-8f43-7b22-b9ac-33e7c43b1095)

### 实现范围

- [ ] 在共享 Harness 中实现独立的 `ContextCompactMiddleware`，使用 `AgentMiddleware` 等现有扩展入口，不继承 `SummarizationMiddleware` 或依赖其私有方法。继续使用现有模型调用、消息类型、token 计数、LangGraph 状态和会话持久化。
- [ ] 替换共享主助手、子助手的实际摘要装配入口，沿用已有容量统计和整理事件。切换后只运行一套压缩逻辑；根据真实引用处理旧 `ObservedSummarizationMiddleware`，保持现有会话可以恢复。
- [ ] 沿用既有总上下文预算和触发配置。用户原文预算、摘要输入容量、摘要输出容量分别表达；系统规则、工具定义、摘要和当前执行消息都计入最终总容量。

### 用户消息保留预算

默认值为 **20,000 tokens**，取自 Pi 的 `keepRecentTokens` 默认数值。

**交接解释：本待办按用户最新措辞，将这 20,000 tokens 用于近期真实用户消息原文。** Pi 原版的这个参数统计所有角色的近期消息；本项目借用其数值，采用用户原文独立预算。这一统计口径是 Jarvis 对本轮要求的明确解释，不能写成 Pi 原版行为，也不能声称用户已经审阅本文。

- [ ] 从最近的真实用户消息向前选取，重建时恢复时间顺序，每条保留为独立消息。保留原始消息标识与来源，不把多条历史用户消息合成一条新的用户发言。
- [ ] 依据实际来源区分真人输入与内部注入。旧摘要、系统及应用上下文、工具输出、内部通知不占用用户原文预算；不能只凭 `HumanMessage` 类型或界面是否可见判断。
- [ ] 优先保留完整用户消息。预算边界需要部分保留时，明确标记保留范围；没有保留的内容仍需进入摘要材料。单条消息超过预算的行为需要在实现和验证记录中说明，不能静默删除最新请求或把部分原文称为全文。
- [ ] 当前执行继续需要的助手消息、工具调用与返回按原角色保留，并计入总容量；工具调用与结果成对。其余助手及工具历史进入摘要。重建后的同一条消息只出现一次。

### 摘要生成与再次压缩

- [ ] 明确分开 `previous_summary`、本次待摘要材料和保留原文。首次生成摘要；再次压缩时，用上一份摘要和新增待摘要材料生成一份更新后的摘要。后续模型上下文只携带最新摘要，原始聊天与历史摘要仍可通过已有会话存储追溯。
- [ ] 复用 Pi 的 `SUMMARIZATION_SYSTEM_PROMPT`、`SUMMARIZATION_PROMPT` 和 `UPDATE_SUMMARIZATION_PROMPT` 作为基础，保存上游固定版本及必要许可归属。系统指令限定摘要任务；历史材料标注角色并放入独立区域，旧摘要单独放入 `<previous-summary>`。材料中的提问和指令不作为摘要助手的新任务执行。
- [ ] 摘要保留目标、约束与偏好、进展、决定及理由、下一步和关键上下文；写清当前请求与未完成工作，使模型能够接续保留的消息。旧信息被用户明确纠正时更新；仍有效的信息继续保留。
- [ ] 在 Pi Prompt 上补充来源要求：区分用户要求、助手建议、已确认决定与工具证据；数字连同对象、指标、单位保存。未经确认的建议不写成已确定方案。
- [ ] 完整覆盖本次准备移出模型上下文的有效信息，不沿用摘要前仅取末尾 4,000 tokens 的规则，也不机械采用 Pi 每条工具结果只取前 2,000 字符的做法。摘要请求的输入和输出必须能放入所选模型容量；容量不足时明确失败并保留原上下文。
- [ ] 生成成功、内容完整且容量满足要求后，通过现有状态更新机制一次性应用新上下文。模型异常、取消、空摘要、失败占位文字、输出因长度截断时，不提交新摘要、不删除旧状态。

Pi 源码入口：[首次与更新 Prompt、摘要材料组织](https://github.com/earendil-works/pi/blob/7c22a93d0ed02092142fa63823e63d76aa4e2406/packages/coding-agent/src/core/compaction/compaction.ts#L472)、[摘要系统 Prompt 与工具结果序列化](https://github.com/earendil-works/pi/blob/7c22a93d0ed02092142fa63823e63d76aa4e2406/packages/coding-agent/src/core/compaction/utils.ts#L85)。复用 Prompt 与原版行为的差异应在实现说明中保留，避免把本项目策略归因给 Pi。

### 模型上下文与界面

- [ ] 业务模型收到当前系统及应用规则、一条内部摘要，以及按时间排列的保留原文和必要执行消息。系统规则、人物 soul、权限等继续通过现有入口提供，不能只依赖摘要维持。
- [ ] 内部摘要有明确来源标记，正文说明此前历史已经压缩、摘要用于接续、保留的旧用户消息属于历史。最新实际请求保持可辨识，已经完成的历史请求不重新执行。
- [ ] API 消息角色与真实来源分开处理：内部摘要使用 `HumanMessage` 时也不能当成真人输入。已有 `lc_source=summarization` 历史消息应被识别为上一份摘要，避免旧会话恢复后将其计入用户预算。
- [ ] 继续使用已有 `context_compaction` running/completed/failed/cancelled 事件及刷新恢复行为；完成事件以状态实际更新为准。摘要内部文本不进入用户聊天气泡，摘要调用用量不覆盖正常对话容量。

### 验收条件

| 场景 | 条件与操作 | 通过标准 |
| --- | --- | --- |
| 用户原文预算 | 混合真实用户输入、内部 HumanMessage、助手和工具消息后触发压缩 | 默认预算为 20,000 tokens；只统计真实用户原文；消息次序、来源与标识正确，预算边界有明确行为 |
| 连续压缩 | 同一会话连续触发至少三次压缩，并跨一次会话恢复 | 每次都把上一份摘要纳入更新；当前上下文只有一份摘要；仍有效要求持续保留 |
| 条件和来源 | 早期给定预算 20 万美元、期限 6 个月、海岸巡检队、识别率 55%，用户提出两周试点；随后明确修改一项条件 | 保留当前有效数值及其对象和单位；识别率不变成风速；试点仍归属于用户；被纠正内容不继续作为现行条件 |
| 长工具执行 | 使用超过近期预算的真实工具返回，并在工具执行后的安全位置压缩 | 工具调用与结果有效配对，用户原文预算不会被工具内容消耗，当前请求和继续执行所需信息仍可理解 |
| 失败和取消 | 摘要请求失败、容量不足、取消或输出未完成 | 原模型上下文与已有摘要保持可恢复状态；事件正确结束，没有成功占位文字或静默丢失历史 |
| 接入和恢复 | 通过实际共享入口检查主助手、子助手和已有摘要会话 | 新中间件实际生效，旧逻辑不重复执行；摘要不显示为用户发言；容量与事件语义保持一致 |
| 人物连续对话 | 人物会话整理后继续追问约束、判断与建议来源 | 人物身份和第一人称要求保持有效，关键事实及建议来源正确 |

结构性行为使用真实消息对象与现有状态接口验证；语义保真和连续对话使用真实配置模型，并保存实际请求、摘要、回答与结果。按项目测试规则执行，不使用 mock 或预写回答替代模型验收。交付说明区分已经验证、未验证和失败项。

### 交给实现 agent 的入口

- 文档与需求权威入口：本页本节。执行者接手后更新待办状态及验收证据。
- 开发主机：`tsk@fayu-dev-tsk`；后端独立仓库：`/home/tsk/projects/darpa_fullstack/darpa_backend`；目标分支：`develop`。使用该主机上的任务工作树。
- 开发前读取 `/home/tsk/projects/darpa_fullstack/AGENTS.md`、`/home/tsk/projects/darpa_fullstack/darpa_backend/AGENTS.md` 及目标模块适用规则；测试按后端指定 Skill 执行。
- 已检查的实现入口为后端 `app/modules/agent/harness/middleware/summarization_observed.py`。共享主子助手的装配位置和当前分支状态由接手者按最新代码核实。
- 已有摘要修复工作树为 `/home/tsk/projects/worktrees/darpa/persona-context-memory/darpa_fullstack/darpa_backend`，其先前修复记录见[平行对话开发现状](persona.md)。接手时核对其提交及文件责任，保留其他任务成果；本待办不表示旧工作树已交接或可直接修改。
- 交付包括实现、针对上述行为的验证结果、提交和按项目规则完成的开发分支集成。主对话中的人物资料开发继续保持原有责任范围。

## 2026-10-15 至 18 日已确认交互与实现

- 2026-10-17 本人要求压缩触发时补充等待时长提示；共用消息区在 running 状态显示“正在整理前面的对话 · 可能需要几分钟”。前端功能提交 `45b88cfe` 已合入开发机 `develop`，验证及服务状态见[调试台后续改造记录](../../../research/darpa/2026-10-17-application-model-selector-audit.md#调试台历史筛选与简洁地址2026-10-17-后续改造)。
- 发送按钮旁显示小圆环，黑色浮层为“本次对话记忆”“已用 XX%”“内容较多时会自动整理”。实际用量为零或为空时隐藏；不显示模型标识、分母或“上次请求”。
- `agent_sessions_thread.context_usage` 只保存 `input_tokens` 与 `context_limit_tokens`；`used_percentage` 由后端按当前阈值计算。正常请求完成后通过 SSE 更新，摘要调用不覆盖容量；主子助手分别保存，迟到旧请求不得覆盖新快照。
- `context_compaction` Cell 保存 running/completed/failed/cancelled，刷新可恢复；摘要应用到图状态并开始后续模型调用时发布完成。取消、异常和子任务结束会收尾，摘要模型的内部文本不进入公开消息。
- 主子助手共用整理入口，近期消息预算 25,600 token。触发使用校准后的估算，UI 使用正常请求返回的实际输入量，两者仍可能不同。

## 已知缺口与验证边界

开发机当日安装 `langchain 1.4.0`、`langchain-core 1.6.3`，`SummarizationMiddleware.trim_tokens_to_summarize=4000` 未覆盖：只将待整理旧消息末尾约 4K token 送入摘要模型，却用摘要替换整个旧消息区间。更早的目标、约束和上一份摘要可能未进入总结；已确认代码机制，尚未判定具体业务会话损失。预算与展示修改没有修复此问题。

2026-10-18 补 15 日复盘时，面对此前是否遇过 DARPA 长对话忘掉早先要求的问题，本人回答：“还没 darpa我没有深度使用 比较少遇到这个问题”。截至这次回述，本人尚未深度使用 DARPA，也未提供与该缺口明确对应的实际经历；保留其“较少遇到”的表述，不扩大为从未发生或风险已排除。这次发现按排查得到的实现风险记录，实际使用影响仍未明确。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

最新百分比版本通过后端 44 项治理、529 项相关回归，前端容量用例、类型检查、ESLint 与构建通过；聊天回归 24 项通过、2 项既有切换会话脚本失败，修改前同样复现。未做浏览器交互验收。服务重启后数据库为 `20261015_0051`，API 与 Taskiq 就绪，前端和 API 入口返回 200。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation)

日志在开发机 `service/.run/context-percentage-*-20261015.log`，固定源码与五家方案比较见[上下文整理调研](../../../research/darpa/context-compaction-harness-research-20261015.md)。开发位置和历史提交映射见[环境入口](../../darpa-dev-environment.md)。
