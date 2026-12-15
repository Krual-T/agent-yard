---
type: Technical Reference
title: Collaboration 子智能体工具契约
description: 原研究版本的六项子智能体工具声明与适用边界
tags: [lifekernel, reference, curation]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T19:50:12+08:00"
sources:
  - id: original-record
    resource: git://lifekernel/6ebf7279fe18c0cf689ccd5dd94a1489c9b20698/wiki/research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    author: project:lifekernel
---

# Collaboration 子智能体工具契约

本页分拆自[研究概览](/semantic/concepts/codex/protocol/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，保留原研究的版本、时间和证据边界；2026-11-06 仅整理文档位置。

## 6. 当前 collaboration 子智能体工具契约

这是本轮运行环境提供的工具命名空间，准确名称与App目录、App Server RPC分开。主控转交的声明与本会话当前schema一致。下面列出的六项都是当前存在的入口；`CollabAgentTool` 中额外的历史枚举不是新暴露函数。

当前环境最多4个并发槽位（包含root），Agent共享文件系统。这是本次运行约束，不是所有Codex安装的固定上限。用户／适用AGENTS或skill明确要求委派时才spawn；本轮仅盘点，没有spawn。默认权限和模型行为仍受宿主与调用规则约束。

参数说明未注明默认值时，本页不推断其默认值；除list_agents样本外，各工具的完整返回字段、错误对象和枚举未实测。描述中的“返回状态／名称／通知”不提升为具体JSON字段。

### 6.1 `collaboration.spawn_agent`

用途：在当前Agent树下为明确子任务建立新Agent，随后由父Agent收取结果；子Agent可继续委派。

```ts
type SpawnAgentArgs = {
  task_name: string;       // 必填；lowercase letters、digits、underscores
  message: string;         // 必填；初始纯文本任务
  agent_type?: string;     // 角色覆盖；省略使用default；本轮可用default/explorer/worker/technical_design_reviewer
  fork_turns?: string;     // 仅all或none；默认all
  model?: string;          // 可选覆盖；只有fork_turns:"none"可配合使用
  reasoning_effort?: string; // 可选覆盖；只有fork_turns:"none"可配合使用
};
```

`agent_type`、`fork_turns`、model、reasoning_effort的结构类型为string；角色、fork值和模型支持范围来自描述及运行规则，不伪称原JSON Schema的enum。继承全历史的Agent保持父模型／推理强度；覆盖只在用户、适用AGENTS或skill明确指定时使用。all/none之外的值不受支持。task_name的长度上限未声明。

本轮模型覆盖目录为gpt-6.1-sol、gpt-6-astra、gpt-6.1-terra、gpt-6-sol、gpt-6-luna；前四者支持low/medium/high/xhigh/max/ultra，luna支持low/medium/high/xhigh/max，具体默认值分别依环境声明：sol/terra为low，astra/gpt-6-sol为medium，luna为low。不将这些运行中可选值写成固定产品模型清单。当前任务没有请求覆盖或spawn。

成功语义：说明确认会提供可寻址Agent id／canonical task name，最终答复会交付父Agent；完整返回对象和示例未知。新Agent在父路径下，例如`/root/review`（**命名示意，未创建**）。已有父子关系与用户可见独立chat的thread关系分别维护。

副作用：开始模型与工具执行，可能读写共享文件。busy/并发容量不足、重名、非法role等错误字段尚无样本。执行worker必须限定文件所有权、告知存在其他协作者并保留他人修改；这些是调用指令要求。

### 6.2 `collaboration.followup_task`

```ts
type FollowupTaskArgs = { target: string; message: string };
```

两项必填；target为spawn得到的Agent id或canonical task name，且必须是现有非root目标；无默认值、长度限制或额外枚举声明。

用途与状态：给现有Agent追加任务；空闲时触发新一轮，运行中则在采样消息边界尽快送达，或待在途工具完成后送达。它可能让原本空闲的Agent开始执行，属于修改型动作。成功返回、找不到目标、已退出状态和发送回执格式未采样；不补JSON示例。

### 6.3 `collaboration.send_message`

```ts
type SendMessageArgs = { target: string; message: string };
```

两项必填，target接受已有Agent的相对或canonical task name；无默认。说明要求消息使用正常文字和空格，因为人类可能读到。

用途与状态：向现有Agent排消息，尽快送达，**不触发新的turn**。这与followup_task的空闲唤起不同，不能仅凭“消息成功”判定目标开始工作。副作用为Agent间消息写入；完整回执、空闲／关闭／不存在目标的错误格式未采样。没有threadId、hostId、模型覆盖或显式interrupt参数。

### 6.4 `collaboration.interrupt_agent`

```ts
type InterruptAgentArgs = { target: string };
```

target必填；为已有Agent id或canonical task name。说明确认打断当前turn（若有），返回previous status；Agent仍可接受后续任务和消息。具体返回字段名、空闲目标是否产生记录、错误对象均未知；本轮未执行。interrupt不等于永久关闭，也没有已完成任务自动重跑语义。

### 6.5 `collaboration.list_agents`

```ts
type ListAgentsArgs = { path_prefix?: string };
```

path_prefix可选；省略列当前root树的live agents。前缀不能以斜杠结尾，没有分页或返回条数参数。

只读实测已给出`agents:[{agent_name:"/root",agent_status:"running"}]`及不命中前缀时`agents:[]`。这是本工具实际返回字段；agent_status的完整工具级enum未声明，不能把协议层CollabAgentStatus的七个值直接规定为本工具enum。非法前缀和其他错误未采样。

### 6.6 `collaboration.wait_agent`

```ts
type WaitAgentArgs = {
  timeout_ms?: number; // 默认30000；范围10000–3600000，单位ms
};
```

用途：等待任一live Agent的mailbox update，包括排队消息和final-status通知；新用户输入也会提早结束。说明明确该调用**不直接返回消息正文**，而给出哪些Agent有更新、用户插入或超时的摘要；消息／最终答复另由宿主投递。

它没有targets、cursor或afterRevision参数，等待范围是当前Agent树。该timeout约束与App.wait_threads不同。没有执行等待来采样，因此摘要的字段名、超时／中断／空树结构未知。调用不会自行完成、关闭或继续子任务；长等待需遵守当前会话过程更新要求。
