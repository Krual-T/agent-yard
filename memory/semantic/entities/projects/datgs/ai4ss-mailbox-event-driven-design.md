---
type: Technical Design
title: AI4SS 消息盒子按轮次接续设计
description: 'AI4SS 消息盒子改由消息入库和轮次完整结束两个事件推动，按线程领取下一条输入，移除了每个 API worker 的两秒全库扫描。PR #973 合入 `develop@72e42226` 并部署到 5006，434 个不同的定向回归用例通过。'
tags:
- work
- datgs
- ai4ss
- agent-runtime
- mailbox
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md
  title: AI4SS 消息盒子按轮次接续设计（重写前全文）
- resource: "conversation://codex/01a1a0cf-92af-7443-af16-ac936193fb30"
  title: "2026-11-03明确immediate与after_current两种消息，要求轮次结束接续；随后质疑独立补偿进程，要求直接参考Pi、DSH、Codex简化"
- resource: "git://datgs-backend/f336d72d88bcda778cacf744faed5b577bfbaf3b"
  title: "开发机origin/develop固定基线；本设计核查的Session、Mailbox、运行协调、仓储及测试"
- resource: "git://datgs-backend/995ea6f45c5c970c1844bf6fba169dd318d4f526"
  title: "2026-11-04事件驱动接续实现；关停准备清理、原子收尾及真实PG/Redis测试"
- resource: "git://datgs-backend/adee1968d5dae4754b7696118ebf22cd32451659"
  title: "2026-11-04显式取消允许重试部分收尾，保留权限和停止证据校验"
- resource: "git://datgs-backend/8d211597846d27280ef7ab9bc12ac20c536dfa17"
  title: "2026-11-04恢复回归等待完整收尾任务，193项非CLI通过"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/973"
  title: "按消息和轮次事件接续消息盒子；PR973已合入develop@72e42226"
- resource: "git://codex/966932124/codex-rs/tui/src/chatwidget/turn_runtime.rs"
  title: "Codex CLI完成事件触发下一条排队输入"
- resource: "https://github.com/earendil-works/pi/blob/b06c1f2cf1dea6af8748ddeee18c23587d2cb7c6/packages/agent/src/agent-loop.ts"
  title: "Pi在任务准备结束时检查follow-up并继续外层循环"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent-loop/src/agent.ts"
  title: "11月3日核查DSH轮次循环与inbox检查"
---

# AI4SS 消息盒子按轮次接续设计

### 消息何时进入模型

少坤把追加输入分成两类。挂有 mailbox 的运行在下一次模型调用前读取 `immediate`，`after_current` 留作后续轮次的初始输入。普通根线程 v2 有些入口没有挂 mailbox，这类运行完成时解除未采用消息的轮次绑定，交给下一轮消费。`delivered` 表示消息已经进入模型输入，回答仍可能失败。

少坤提出参考 Pi、DSH 和 Codex 简化调度。三者都在轮次推进或完成时检查后续输入。DATGS 复用 `AgentSessionService` 和协调器已有的 successor 回调，省去了独立补偿进程和全库扫描。

### 两个触发点怎样配合

消息入库并退出线程修改锁后，服务尝试启动该线程。待处理输入改为 `immediate` 也会触发尝试，撤回只改消息状态。旧运行退出并释放领域资源后，`finish_run` 在同一个 PostgreSQL 事务里确认已采用消息、在 `completed` 时解绑剩余输入、写终态并清空 `active_run_id`。事务失败时这些变化一起回滚。发布结束事件、结束 Redis 执行段并释放旧 owner 后，再尝试接下一轮。

入队先完成，旧运行收尾时会再查队列。收尾先完成，入队方会再查。两个 API 同时尝试时，`claim_next_turn` 在锁内复核运行资格和待启动轮次，只有一方能领取。关停时在创建运行任务前再检查一次 `closing`，已取得的准备资源和租约须清理。

### 异常退出后的恢复

重启、打开页面和读取历史都不会自动执行积压消息。无旧运行占用时，重发同一 `msg_id` 也能触发幂等领取。有遗留占用时，先确认执行器和外部工具停止、完成领域清理，再用 `recover_agent_session_run.py` 收尾。脚本登记清理声明，不启动队列。暂停或取消走 `continue_turn`，失败走 `retry_turn`，等待输入走 `resume_turn`。

共用会话数据库的 API 实例须全部停用旧扫描，并共用 Redis 实例、逻辑库和键前缀。此次部署检查通过了四个 worker 和 5000 代理。回归使用真实 PostgreSQL、Redis 和 LangGraph，未做负载压测或真实模型调用。

[仓库记录《开发机origin/develop固定基线；本设计核查的Session、Mailbox、运行协调、仓储及测试》](git://datgs-backend/f336d72d88bcda778cacf744faed5b577bfbaf3b) · [仓库记录《2026-11-04事件驱动接续实现；关停准备清理、原子收尾及真实PG/Redis测试》](git://datgs-backend/995ea6f45c5c970c1844bf6fba169dd318d4f526)

延伸阅读　[LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 消息盒子按轮次接续设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md)
