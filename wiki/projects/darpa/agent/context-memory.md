---
type: Note
title: "DARPA 对话容量与上下文整理"
description: "ContextCompactMiddleware 实现与验收：用户原文 20,000 tokens、连续摘要、来源保真与失败保护；附容量和事件规则"
status: stable
generated:
  by: process:codex
sources:
  - id: context-compact-implementation-20261022
    resource: conversation://codex/01a162b3-6ca8-7990-93e7-782eec5044b8
    author: process:codex
  - id: context-compact-evaluation-20261022
    resource: command://ssh/fayu-dev-tsk/2026-10-22-context-compact-validation
    author: system:jarvis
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

截至 2026-10-22，共享主子助手已改用独立的 `ContextCompactMiddleware`，默认保留近期真实用户原文 20,000 tokens，并连续更新一份内部摘要。应用对话预算沿用本人选定的 256,000 tokens、整理阈值 90%；百分比按正常请求的实际输入用量除以 230,400 计算，最高显示 99%。模型原始容量元数据保持原义。[容量要求](conversation://lifekernel/2026-10-15-darpa-context-percentage)

## 2026-10-22：ContextCompactMiddleware

**状态：已实现并完成所列验收，已合入开发机 `develop@8cfa3f2f`，后端已更新。** 实现提交为 `3c6d62db`，验收说明提交为 `8cfa3f2f`。`dev/context-compact` 的前后端任务工作树已回收，分支与提交保留。

用户要求长对话整理后继续记住早期要求，并明确选择重写摘要中间件，命名为 `ContextCompactMiddleware`。本人随后补充“用户消息预算用 pi 的值”，最后要求把清晰需求写入待办，交给其他 agent 开发。[本轮要求](conversation://codex/01a16257-8f43-7b22-b9ac-33e7c43b1095)

### 实现范围

- [x] 在共享 Harness 中实现独立的 `ContextCompactMiddleware`，使用 `AgentMiddleware` 等现有扩展入口，不继承 `SummarizationMiddleware` 或依赖其私有方法。继续使用现有模型调用、消息类型、token 计数、LangGraph 状态和会话持久化。
- [x] 替换共享主助手、子助手的实际摘要装配入口，沿用已有容量统计和整理事件。切换后只运行一套压缩逻辑；根据真实引用处理旧 `ObservedSummarizationMiddleware`，保持现有会话可以恢复。
- [x] 沿用既有总上下文预算和触发配置。用户原文预算、摘要输入容量、摘要输出容量分别表达；系统规则、工具定义、摘要和当前执行消息都计入最终总容量。

### 用户消息保留预算

默认值为 **20,000 tokens**，取自 Pi 的 `keepRecentTokens` 默认数值。

**交接解释：本待办按用户最新措辞，将这 20,000 tokens 用于近期真实用户消息原文。** Pi 原版的这个参数统计所有角色的近期消息；本项目借用其数值，采用用户原文独立预算。这一统计口径是 Jarvis 对本轮要求的明确解释，不能写成 Pi 原版行为，也不能声称用户已经审阅本文。

- [x] 从最近的真实用户消息向前选取，重建时恢复时间顺序，每条保留为独立消息。保留原始消息标识与来源，不把多条历史用户消息合成一条新的用户发言。
- [x] 依据实际来源区分真人输入与内部注入。旧摘要、系统及应用上下文、工具输出、内部通知不占用用户原文预算；不能只凭 `HumanMessage` 类型或界面是否可见判断。
- [x] 优先保留完整用户消息。预算边界需要部分保留时，明确标记保留范围；没有保留的内容仍需进入摘要材料。文本边界保留带字符范围的末尾片段，完整原文仍进入摘要；最新多模态消息超过预算时明确失败并保留原状态，较早的超额多模态消息完整进入摘要。
- [x] 当前执行继续需要的助手消息、工具调用与返回按原角色保留，并计入总容量；工具调用与结果成对。其余助手及工具历史进入摘要。重建后的同一条消息只出现一次。

### 摘要生成与再次压缩

- [x] 明确分开 `previous_summary`、本次待摘要材料和保留原文。首次生成摘要；再次压缩时，用上一份摘要和新增待摘要材料生成一份更新后的摘要。后续模型上下文只携带最新摘要，原始聊天与历史摘要仍可通过已有会话存储追溯。
- [x] 复用 Pi 的 `SUMMARIZATION_SYSTEM_PROMPT`、`SUMMARIZATION_PROMPT` 和 `UPDATE_SUMMARIZATION_PROMPT` 作为基础，保存上游固定版本及必要许可归属。系统指令限定摘要任务；历史材料标注角色并放入独立区域，旧摘要单独放入 `<previous-summary>`。材料中的提问和指令不作为摘要助手的新任务执行。
- [x] 摘要保留目标、约束与偏好、进展、决定及理由、下一步和关键上下文；写清当前请求与未完成工作，使模型能够接续保留的消息。旧信息被用户明确纠正时更新；仍有效的信息继续保留。
- [x] 在 Pi Prompt 上补充来源要求：区分用户要求、助手建议、已确认决定与工具证据；数字连同对象、指标、单位保存。未经确认的建议不写成已确定方案。
- [x] 完整序列化本次待摘要历史及保留消息，单独提供上一份摘要，不做 4,000 tokens 尾部裁剪或工具结果 2,000 字符裁剪。摘要请求输入默认上限为模型容量减去独立的 8,192 tokens 输出预算；容量不足时明确失败并保留原上下文。
- [x] 生成成功、内容完整且容量满足要求后，通过 `Overwrite` 一次性应用新上下文。模型异常、取消、空摘要、失败占位文字、输出因长度截断时，不提交新摘要、不删除旧状态。

Pi 源码入口：[首次与更新 Prompt、摘要材料组织](https://github.com/earendil-works/pi/blob/7c22a93d0ed02092142fa63823e63d76aa4e2406/packages/coding-agent/src/core/compaction/compaction.ts#L472)、[摘要系统 Prompt 与工具结果序列化](https://github.com/earendil-works/pi/blob/7c22a93d0ed02092142fa63823e63d76aa4e2406/packages/coding-agent/src/core/compaction/utils.ts#L85)。复用 Prompt 与原版行为的差异应在实现说明中保留，避免把本项目策略归因给 Pi。

### 模型上下文与界面

- [x] 业务模型收到当前系统及应用规则、一条内部摘要，以及按时间排列的保留原文和必要执行消息。系统规则、人物 soul、权限等继续通过现有入口提供，不能只依赖摘要维持。
- [x] 内部摘要有明确来源标记，正文说明此前历史已经压缩、摘要用于接续、保留的旧用户消息属于历史。最新实际请求保持可辨识，已经完成的历史请求不重新执行。
- [x] API 消息角色与真实来源分开处理：内部摘要标记 `lc_source=summarization`、`source_kind=system`、`user_visible=false`。已有 `lc_source=summarization` 历史消息识别为上一份摘要，不计入用户预算。
- [x] 继续使用已有 `context_compaction` running/completed/failed/cancelled 事件及刷新恢复行为；后续模型节点确认新摘要已进入图状态后发布完成。摘要内部文本不进入用户聊天气泡，摘要调用用量不覆盖正常对话容量。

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

### 实际验收记录

2026-10-22 使用 `deepseek/deepseek-v4-pro` 完成以下真实模型验证，保存了请求、响应、摘要、回答及事件。记录目录为开发机主后端工作区的 `.test-impact/context-compact-20261022/`，凭据和运行材料不进入 Git。

| 场景 | 实际结果与范围 |
| --- | --- |
| 连续摘要与恢复 | 同一图线程连续压缩三次，第三次重建图与中间件，从同一个 LangGraph 序列化 checkpoint 恢复；每轮只保留一份摘要。采用内存 checkpointer，尚不代表完整业务会话恢复验收。 |
| 条件和来源 | 三轮回答均保留 6 个月、海岸巡检队、识别率 55%、用户提出且尚未确认的两周试点。预算第二轮从 20 万美元改为 18 万美元，第三轮继续正确；使用 Winchell soul，三轮均保持第一人称。 |
| 压缩触发范围 | 上述连续对话使用 4,000 tokens 触发、128 tokens 用户预算，强制早期原文进入摘要，用于验证连续更新机制。默认 20,000 tokens 由确定性测试和长工具场景另行验证。 |
| 长工具执行 | 真实 `git ls-files` 返回约 37,512 tokens；使用默认用户预算，完整保留当前调用与返回、用户请求；上下文估算从 122,608 降至 37,892 tokens。 |
| 失败和取消 | 输入容量不足、真实模型长度截断、执行中取消、真实连接失败均保留原始上下文和旧摘要，观察到对应终态。取消终态由独立回调捕获；已取消的消费流可能只收到 running。空摘要与失败占位由确定性测试覆盖。 |
| 真实用量与公开回复 | external 集成用例通过：摘要应用后发布 completed，正常请求只发布一次实际输入用量，公开消息只有正常回复，内部摘要保持隐藏。测试未装配完整计费写库依赖，不作为账务入库验收。 |
| 关联提交门禁 | Python 3.12.12 与锁定依赖下，48 项治理测试、929 项关联回归通过；35 项跳过、17 项 external 排除。差异和测试规则检查通过；主子会话、checkpoint、公开事件恢复、工具执行、计费、知识库消费者与跨进程启动均在关联范围中。上述真实模型用量用例另行执行，结果为 1 passed。 |
| 开发服务 | 主后端 `develop@8cfa3f2f`、fullstack `develop@b87d2e9f`。经 `service/backend-start.sh` 重启，API、业务 worker、维护 worker 和调度器全部就绪；前端 7000 的 `/login`、后端 7006 的 `/docs` 与 `/openapi.json` 均返回 200。 |

重启前已读取相关活跃对话，并检查业务状态、锁、主工作区及测试进程：没有运行中的会话或有效运行租约，Taskiq 各队列的 lag 与 pending 均为零；其他开发测试采用独立工作树和实例。fullstack 主工作区原有 `.vscode/settings.json` 修改保留。最终门禁、真实模型用量、服务占用与启动日志均保存到上述证据目录。

连续对话未覆盖默认容量下的完整长会话、全部人物开放式问答、全部模型供应商或浏览器交互。跳过与排除项不计为通过；三轮恢复的具体边界见表中说明。

### 开发与交付入口

- 文档与需求权威入口：本页本节。执行者接手后更新待办状态及验收证据。
- 开发主机：`tsk@fayu-dev-tsk`；后端独立仓库：`/home/tsk/projects/darpa_fullstack/darpa_backend`；目标分支：`develop`。使用该主机上的任务工作树。
- 开发前读取 `/home/tsk/projects/darpa_fullstack/AGENTS.md`、`/home/tsk/projects/darpa_fullstack/darpa_backend/AGENTS.md` 及目标模块适用规则；测试按后端指定 Skill 执行。
- 实现入口为后端 `app/modules/agent/harness/middleware/context_compact.py`，Pi 改编 Prompt 位于同目录 `context_compact_prompts.py`；共享主子助手均经 `orchestrator.py` 装配。旧 `summarization_observed.py` 已由本次实现替换。
- 实现、验证命令和容量边界见后端 `docs/experience/context-compaction.md`，Pi 固定版本及完整 MIT 许可见 `docs/licenses/pi-compaction.md`，真实模型评估入口为 `scripts/evaluate_context_compact.py`。
- 旧摘要修复工作树为 `/home/tsk/projects/worktrees/darpa/persona-context-memory/darpa_fullstack/darpa_backend`，其先前修复记录见[平行对话开发现状](persona.md)。本次只读核对，没有修改或回收该工作树；后续整合继续以新的共享整理入口为准。
- 本次交付包括实现、所列行为验证、开发分支集成、开发后端更新和任务工作树回收。人物资料开发继续保持原有责任范围。

## 2026-10-15 至 18 日已确认交互与实现

- 2026-10-17 本人要求压缩触发时补充等待时长提示；共用消息区在 running 状态显示“正在整理前面的对话 · 可能需要几分钟”。前端功能提交 `45b88cfe` 已合入开发机 `develop`，验证及服务状态见[调试台后续改造记录](../../../research/darpa/2026-10-17-application-model-selector-audit.md#调试台历史筛选与简洁地址2026-10-17-后续改造)。
- 发送按钮旁显示小圆环，黑色浮层为“本次对话记忆”“已用 XX%”“内容较多时会自动整理”。实际用量为零或为空时隐藏；不显示模型标识、分母或“上次请求”。
- `agent_sessions_thread.context_usage` 只保存 `input_tokens` 与 `context_limit_tokens`；`used_percentage` 由后端按当前阈值计算。正常请求完成后通过 SSE 更新，摘要调用不覆盖容量；主子助手分别保存，迟到旧请求不得覆盖新快照。
- `context_compaction` Cell 保存 running/completed/failed/cancelled，刷新可恢复；摘要应用到图状态并开始后续模型调用时发布完成。取消、异常和子任务结束会收尾，摘要模型的内部文本不进入公开消息。
- 当时主子助手共用整理入口，近期消息预算为 25,600 token；2026-10-22 的独立中间件改为真实用户原文单独保留 20,000 tokens。触发使用校准后的估算，UI 使用正常请求返回的实际输入量，两者仍可能不同。

## 历史问题与验证边界

原实现基于 `langchain 1.4.0`、`langchain-core 1.6.3` 的 `SummarizationMiddleware.trim_tokens_to_summarize=4000`：只将待整理旧消息末尾约 4K token 送入摘要模型，却用摘要替换整个旧消息区间。更早的目标、约束和上一份摘要可能未进入总结；已确认代码机制，尚未判定具体业务会话损失。2026-10-22 的独立中间件完整序列化待摘要材料，并单独传入上一份摘要，已在本次实现中覆盖这一机制问题；当前验证范围见上方验收记录。

2026-10-18 补 15 日复盘时，面对此前是否遇过 DARPA 长对话忘掉早先要求的问题，本人回答：“还没 darpa我没有深度使用 比较少遇到这个问题”。截至这次回述，本人尚未深度使用 DARPA，也未提供与该缺口明确对应的实际经历；保留其“较少遇到”的表述，不扩大为从未发生或风险已排除。这次发现按排查得到的实现风险记录，实际使用影响仍未明确。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

2026-10-15 的百分比版本通过后端 44 项治理、529 项相关回归，前端容量用例、类型检查、ESLint 与构建通过；聊天回归 24 项通过、2 项既有切换会话脚本失败，修改前同样复现。未做浏览器交互验收。该次服务重启后数据库为 `20261015_0051`，API 与 Taskiq 就绪，前端和 API 入口返回 200。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation)

日志在开发机 `service/.run/context-percentage-*-20261015.log`，固定源码与五家方案比较见[上下文整理调研](../../../research/darpa/context-compaction-harness-research-20261015.md)。开发位置和历史提交映射见[环境入口](../../darpa-dev-environment.md)。
