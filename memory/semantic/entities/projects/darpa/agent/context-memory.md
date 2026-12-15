---
type: Note
title: "DARPA 对话容量与上下文整理"
description: "三分支交付：连续摘要、20,000 tokens用户原文、384000动态输出预算、双语Markdown与通用事件可见性"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: context-worktree-cleanup-20261023
    resource: command://ssh/fayu-dev-tsk/2026-10-23-datgs-worktree-cleanup
    author: agent:jarvis
  - id: context-compact-implementation-20261022
    resource: conversation://codex/01a162b3-6ca8-7990-93e7-782eec5044b8
    author: process:codex
  - id: owner-context-compact-rewrite-20261022
    resource: conversation://codex/01a16257-8f43-7b22-b9ac-33e7c43b1095
    author: human:tang-shaokun
  - id: darpa-context-compact-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50
    author: process:codex
  - id: datgs-context-compact-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/909
    author: process:codex
  - id: nanwang-context-compact-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/908
    author: process:codex
  - id: context-compact-evaluation-20261022
    resource: command://ssh/fayu-dev-tsk/2026-10-22-context-compact-validation
    author: system:jarvis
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
---

# DARPA 对话容量与上下文整理

截至2026-10-22，共享主、子助手使用 `ContextCompactMiddleware`，独立保留近期真实用户原文20,000 tokens，并连续更新一份内部摘要。最终补充已通过三个任务分支交付，DARPA !50、DATGS !909和南网 !908的平台状态均为已合并，目标分别为 `main`、远程 `develop` 和 `nanwang/develop`。开发服务和验证状态见下文。

## 当前实现

### 历史、用户原文与连续摘要

- 中间件使用现有 `AgentMiddleware`，复用模型调用、token计数、LangGraph状态和会话持久化。共享主、子助手均从实际装配入口启用。
- 从最近的真实用户消息向前选择20,000 tokens原文，再恢复时间顺序。每条消息保持原角色、原始标识和来源；内部摘要、应用上下文、工具输出和通知不占用真人预算。来源识别使用现有metadata，不能仅凭 `HumanMessage` 类型判断。
- 优先保留完整用户消息。文本预算边界保留带字符范围的末尾片段，完整原文仍进入摘要材料。最新多模态消息超额时明确失败并保留原状态；较早的超额多模态消息完整进入摘要。
- 当前执行必需的助手消息、工具调用与返回按原角色保留，调用与结果成对，重建后每条消息只出现一次。系统规则、人物soul、权限和工具定义继续由现有入口提供，全部计入最终容量。
- 首次整理生成摘要；再次整理明确提供 `previous_summary`、新增待摘要历史和保留消息，生成一份更新后的摘要。完整序列化材料，后续模型上下文只携带最新摘要，历史仍可经现有会话存储追溯。
- 摘要保留当前任务、有效条件、执行情况、依据与定位、后续处理，区分用户要求、助手建议、已确认决定和工具证据。数字与对象、指标、单位一起保存，被用户明确纠正的条件更新为当前值。
- 只有生成成功、摘要完整且新上下文满足容量后，才通过 `Overwrite` 一次性应用。异常、取消、空摘要、失败占位、容量不足或长度截断均保留原状态。

### 模型与容量

| 项目 | 摘要模型 | 输出预算 | 业务上下文触发 |
| --- | --- | --- | --- |
| DARPA | 现有 `deepseek/deepseek-flash` | 通用上限384000 tokens，按完整输入后的剩余容量计算实际值 | 应用预算256000 tokens，90%即230400触发 |
| DATGS develop | 现有 `deepseek/deepseek-flash` | 同上 | 沿用各业务模型70%触发 |
| 南网 develop | 本轮root主助手的实际模型；正式政策研究、调查研究默认自部署 `nanwang/deepseek-v4-pro` | 同上 | 沿用各业务模型70%触发 |

摘要输入优先保持完整，单次实际输出预算取384000与模型剩余容量的较小值。南网的混合模型和递归子助手继续使用同一root摘要模型，供应商路由及SSL保持既有配置。

DARPA容量百分比使用正常请求实际输入量除以230400，最高显示99%；摘要调用用量不覆盖正常对话容量，模型原始容量元数据保持原义。[容量要求](conversation://lifekernel/2026-10-15-darpa-context-percentage)

### 双语Markdown与可见性

摘要指令和摘要前言独立以中英文Markdown管理，经 `ModelContextFactory.render_prompt_resource()` 渲染；主、子装配传入运行语言。DARPA当前产品运行语言为中文，同时提供英文资源；DATGS与南网按现有 `runtime_language` 选择。

| 项目 | Prompt目录 | 每种语言的资源 |
| --- | --- | --- |
| DARPA | `app/modules/agent/harness/prompts/shared/{zh,en}/` | `context_compaction.md`、`context_summary.md` |
| DATGS、南网 | `server/agent_runtime/prompts/default/{zh,en}/` | `context_compaction.md`、`context_summary.md` |

首次摘要和连续更新使用同一份独立指令，根据是否存在 `<previous-summary>` 处理历史。材料按角色组织，历史提问与指令作为摘要材料处理。摘要前言说明历史已经整理，并标明最新用户输入和执行输入，使模型能够接续当前请求。

保存摘要复用 **`ModelContextFactory.hidden_human_message()`**，附加 `lc_source=summarization`、`source_kind=system`、摘要偏移和输入标识等metadata。摘要模型调用也携带 **`user_visible=False`**，由 `Projector` 在入口统一过滤不可见事件，覆盖最终消息构造之前的模型输出。`lc_source` 继续用于来源识别和计费分类。

既有 `context_compaction` running/completed/failed/cancelled事件继续提供进度和刷新恢复。后续模型节点确认摘要已进入图状态后才发布completed；内部摘要及生成过程不进入公开聊天消息。

## 三个PR与固定版本

| 项目 | 任务分支 → 目标 | 已推送来源 | PR |
| --- | --- | --- | --- |
| DARPA | `user/tangshaokun/20261022_feat_context_compact` → `main` | `41ae2c1e489616a0068c83f870f39686890ce959` | [!50](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50) |
| DATGS | `user/tangshaokun/20261022_feat_context_compact` → 远程 `develop` | `ab32cf17c435a1a281cd20b542ab1cffee382a25` | [!909](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/909) |
| 南网 | `user/tangshaokun/20261022_feat_nanwang_context_compact` → `nanwang/develop` | `d3b20a4cd326e1a9fa056265378f4bb98a524ad4` | [!908](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/908) |

DATGS按本人要求直接从工作分支向远程develop提审，没有合入正在重构的本地develop。南网保持独立目标分支。三个PR读回的来源和目标正确，平台状态均为 `MERGED`、`NO_CONFLICT`。本任务执行了推送及PR创建、更新，未执行远端合并操作。

DARPA任务使用过工作树 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/context-compact-pr/darpa_fullstack/darpa_backend`，已于 2026-10-23 清理回收，分支和提交保留。测试报告及 Git 外运行材料现位于开发机 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/context-compact-pr/darpa_backend/`。本人要求摘要分支在Git历史上独立，因此从远端 `main@63ffe396393b0585579815b0fa1a7ff85ca097f7` 重新创建同名任务分支，只迁入摘要成果，形成一个提交 `41ae2c1e`。相对main的18个文件全部属于上下文整理及配套资源、文档和测试。已通过带明确旧提交校验的推送更新原PR !50。

来源提交的直接父提交就是上述main基线。平台随后将!50合入main，实际合并提交为 `e65253552a423b0619f62fdd6ba848cf276df63d`，两个父提交分别为 `63ffe396` 与 `41ae2c1e`；全部受跟踪文件经比对均与摘要来源提交中的对应文件一致。旧分支 `5c1c4704` 保存在本地 `user/tangshaokun/20261022_context_compact_backup`，原任务分支额外的整合提交保留在备份中。开发机develop已包含同样的摘要实现，新提交中的摘要实现、装配和测试经逐文件比对与既有版本一致；本次Git历史整理未改变共享develop的文件内容，也不以整个develop作为PR来源或文件一致性标准。

DATGS提审基线为 `98fbb3aec0585d1d2da82ea8a868b28e7037d77d`，南网提审基线为 `07c05f2b372458a9765424bca6b0ad742503cce9`。远端来源提交已逐一核对。

## 验证结果与限制

**最终双语Markdown和通用可见性版本**：三个项目均完成实际模块导入、中英文指令与前言的现有渲染器验证，以及差异检查。DARPA基于main重建独立提交后，`tests/unit/agent/test_context_compact.py` 的23项测试通过，日志为 `.test-impact/context-compact-isolated-history-unit.log`。本人明确允许跳过测试门禁，最终提交和推送按该要求执行；此前累计DARPA push门禁中途终止，未计为通过。最终Prompt语义未重新执行完整回归。

以下结果均发生在最终双语Prompt和通用可见性修改之前，保留其对应范围：

| 项目 | 已有验证证据 | 失败、未执行与范围限制 |
| --- | --- | --- |
| DARPA Flash版本 | 状态测试23项、真实摘要/公开回复external用例1项通过；真实Flash评估完成三次连续整理、内存checkpoint恢复、有效条件与来源保真、Winchell第一人称、长工具、真实截断/取消/连接失败。真实 `git ls-files` 为37563 tokens，上下文估算122659→38342；请求输出上限384000。precommit为857 passed、35 skipped、17 deselected，治理48项通过；工作区整合后定向122 passed、4 skipped。 | 内存checkpoint不代表完整业务持久化恢复；完整长会话、全部人物/供应商及账务写库未验收。跳过和排除项不计为通过。 |
| DATGS | 目标测试52项、真实Flash摘要/公开回复1项通过；fast为1978 passed、4 failed，4项均在原始目标分支复现。规则14个PROMPT001也在原始目标分支复现。 | API组309 passed、11 failed、1 error，失败尚未归因；integration-core未执行。完整业务会话及账务写库未验收。 |
| 南网 | 整理、root模型传播与供应商/SSL共55项通过，既有子助手失败隔离3项通过。 | 真实南网网关、完整业务会话及账务写库未验收，分支没有完整治理门禁入口。 |

最早独立中间件 `3c6d62db` 和验收说明 `8cfa3f2f` 曾使用真实 `deepseek/deepseek-v4-pro` 验证三轮摘要、内存checkpoint恢复与失败保护，并完成48项治理、929项关联回归；该初始版本曾重启开发后端。以上记录不替代最终版本验证。

日志、真实请求、摘要、回答和事件原存于各任务工作树受忽略的 `.test-impact/context-compact-*`。2026-10-23 回收后，DARPA 证据位于 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/context-compact-pr/`，DATGS 与南网证据位于 `/home/tsk/projects/datgs-backend/.test-impact/worktree-archive-20261023/` 的相应主题子目录。原始版本证据另在主后端 `.test-impact/context-compact-20261022/`；DATGS 基线证据仍在 `/home/tsk/projects/datgs-backend/.test-impact/context-compact-rule-baseline/`。

**开发服务状态**：摘要实现此前已进入开发机后端develop，本次仅重建独立PR历史；没有操作其他任务正在修改的共享develop。本任务尚未重启运行最终版本的开发服务，服务占用情况尚未确认。DATGS和南网按PR审阅方式交付，没有更新相应服务。

2026-10-23 已核对三个交付来源进入各自远端目标并回收工作树，分支与证据保留。DATGS 的旧摘要工作树另保存了未提交现场快照，恢复入口见[开发机回收记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。最早 `dev/context-compact` 的任务工作树也已回收，分支和提交保留。

## 2026-10-15至18日交互与问题依据

- 本人于2026-10-17要求压缩时提示等待时长，消息区running显示“正在整理前面的对话 · 可能需要几分钟”。前端提交 `45b88cfe` 已合入develop，详见[调试台后续改造](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md#调试台历史筛选与简洁地址2026-10-17-后续改造)。
- 发送按钮旁显示容量圆环，浮层为“本次对话记忆”“已用 XX%”“内容较多时会自动整理”。用量为零或为空时隐藏。`agent_sessions_thread.context_usage` 保存 `input_tokens` 和 `context_limit_tokens`；后端按阈值计算百分比，主、子助手分别保存，迟到的旧请求不覆盖新快照。
- 原实现基于 `langchain 1.4.0`、`langchain-core 1.6.3` 的 `SummarizationMiddleware.trim_tokens_to_summarize=4000`，只把旧消息末尾约4K tokens送给模型，却以摘要替换整个旧区间。早期要求与上一份摘要可能缺席。独立中间件完整提供材料和上一份摘要，覆盖这一实现机制问题；具体业务会话损失尚未判定。
- 2026-10-18补15日复盘时，本人回应此前是否遇过忘记早期要求：“还没 darpa我没有深度使用 比较少遇到这个问题”。截至该次回应，本人未深度使用DARPA，也未提供与上述机制明确对应的实际经历。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)
- 2026-10-15百分比版本通过后端44项治理、529项相关回归，前端容量用例、类型检查、ESLint和构建通过；聊天回归24项通过、2项既有切换会话脚本失败，修改前同样复现。未做浏览器交互验收。该次服务API与Taskiq就绪，前端和API入口返回200。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation)

## 开发入口

- DARPA开发机：`tsk@fayu-dev-tsk`，主后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`。遵循fullstack、后端及目标模块的 `AGENTS.md`，服务入口为fullstack的 `service/`。
- DARPA中间件：`app/modules/agent/harness/middleware/context_compact.py`，主、子装配：`orchestrator.py`。说明为 `docs/experience/context-compaction.md`，真实模型评估入口为 `scripts/evaluate_context_compact.py`。
- DATGS 与南网原任务工作树已回收；继续修改时分别从最新远端 `develop`、`nanwang/develop` 创建主题工作树，原来源分支见上方交付表。
- 原摘要修复工作树 `persona-context-memory` 已在 2026-10-23 回收，分支与证据保留，见[工作树总盘点](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)。人物资料开发仍见[平行对话开发现状](/semantic/entities/projects/darpa/agent/persona.md)。
