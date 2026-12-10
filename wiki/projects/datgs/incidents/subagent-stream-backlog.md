---
type: Note
title: AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式
description: 核对三个产品入口的逐增量发布路径，复现并行交错使现有合批失效，对比 Pi、DeepSeek Harness 和 Codex CLI 的实际代码
tags: [datgs, ai4ss, subagent, streaming, harness, performance]
status: stable
sources:
  - resource: https://github.com/badlogic/pi-mono/tree/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9
  - resource: https://github.com/deepseek-ai/deepseek-harness/tree/da0d9842537f4ce472691d53ad9467eaa5a0b0a8
  - resource: https://github.com/openai/codex/tree/0f2f1d2c848b00d98373915bbeed986f4df56438
---

# AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式

2026-12-10 源码核查和离线回放。截图说三个并行子 Agent 共生成 107,610 个 output tokens，并出现约 19.5 分钟积压。**当前代码确实存在足以推迟子 Agent 公开结束、甚至拖住父模型下一步的串行瓶颈。AI4SS、箴研通用问答与写作、箴研独立审验均有可达路径。** 截图未提供会话、run 或 trace ID 及起止时间，无法把那一次的延迟归因到具体阶段，也无法用 token 总数推出发布条数。

## 哪些入口受影响

| 入口 | 核查版本与代码路径 | 判断 |
| --- | --- | --- |
| AI4SS 空间研究、写作 | `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend` 远端 develop `2b98b4a6`，`useResearchSpace.ts:449` 发送 Agent 消息，`startWriting.ts:41–58` 创建写作任务后发通用 Turn；后端 `datgs-backend` 远端 develop `805913cdde9a993ca2ecbd9e127fa93f46b59058`，`agent_session_api.py:284,658`、`agent_session_service.py:1732,2360` 进入共享协调器 | 子 Agent 的公开事件走同一通路。此次未把某个 AI4SS 线上入口绑定到一个部署版本 |
| 箴研 Agent 问答、智能撰写 | 同前端 `zy.ts:144,234–235` 的 `/chat/agent_chat`、`/chat/write`，经通用会话接口；生产机 `datgs-backend-prod:/root/datgs-backend` 的 gunicorn 工作目录和 Git HEAD `main@19b33bab4c53767135377b5be27377457a252bbc` 已核对，checkout 有同一路径 | 有风险。普通问答即使没开子 Agent，也有父文本增量的重发布，只省子 Turn 查询 |
| 箴研独立审验、批审及审验 Copilot | 前端 `zyreview.ts:145` 的 `/intelligent-review`。同生产机另一组 gunicorn 对应 `/root/zy-review-backend`，`main@66d1ddd5ee43`；`review_api.py:1093–1115,1595–1605`、`review/batch/worker.py:216` 创建 Turn，`agent_session_service.py:2605–2611` 进入自己的协调器；协调器 `:1065–1074,1444–1460` 和派发器 `:573–607` 都有同类路径，自己的 `harness/subagent_event_stream.py:61–113` 也有相同合批条件 | 有风险。审验运行时已从 DATGS develop 迁出；只修 DATGS 不会覆盖独立审验 |
| 箴研旧“深度智研”工作流 | `zy.ts:150` 的 `/autowrite/dashbord`，后端 `app/modules/autowrite/aw_flow_api.py:62,1285–1292` 走 Celery | 未走本报告定位的会话派发路径。该工作流性能需另测 |

线上只读核查了进程工作目录与 checkout 源码，没有读取环境密钥、修改代码/配置或重启服务。工作目录与版本是部署线索，未用发布记录验证每个 worker 的载入版本。

## 事件为什么会拖住父 Agent

下面的内部行号以 DATGS develop 为准，文件在 `app/modules/agent/` 下。

1. `harness/subagent_event_stream.py:63–115,125–152` 包住 LangChain 事件流。现有合批只接收无额外字段、无工具调用切片、非空字符串的纯文本，同一模型 run 相邻才合并，100 ms 或 512 字符即发，遇到不同 run 或其他事件先冲刷。本机制自 11 月 5 日已有，11 月 27 日调整了关闭行为。
2. `harness/presentation/event_projector.py:205–212,242–291` 从模型流的 `chunk.text` 生成可见 `cell_delta`，部分事件为空或被投影吞掉。当前共享链路未把独立推理增量直接投影成公开 delta；带 `additional_kwargs` 的 chunk 即使附带可见文本也不合批。截图“所有模型事件、每个 token 都上重锁”的口径不精确。
3. `sessions/agent_session_run_coordinator.py:1060–1069,1436–1452` 串行 await 每条**已投影的公开事件**。子事件逐条查最新 Turn 是否仍活跃（`sessions/repositories/agent_session_repository.py:1011–1022`），父事件直接派发。两者都进入 `sessions/public_event_dispatcher.py:207–271,392–446,573–607`：校验执行者、拿根会话 Redis 锁、PG 对根行加锁并递增 fence（写入代号）、查询 active runs、Redis 初始化/校验/追加/完成/释放。嵌套 `publish_session` 复用当前同根 lease，不是第二轮完整事务。通常不止截图粗列的 Redis 调用数，具体受恢复和 segment 状态影响。
4. `CellDeltaEvent` 不进正式 Cell StoreSink，仍然做第 3 步的根行写和其他 IO。`sessions/repositories/session_publication_repository.py:58–68,117–142` 的 active-runs 查询逐层遍历会话树；`public_event_dispatcher.py:327–358` 及 `sessions/session_event_store.py:94–129` 还在内存和 Redis 反复拼接长消息前缀供恢复，Redis 每次也做 JSON 解码、编码。长消息可能放大 CPU 和内存复制开销，尚未做剖析。
5. **公开事件消费是当前父继续的实际关卡。** `harness/subagent_event_stream.py:18–54,125–152` 在 spawn 工具终态回调等待确认，协调器处理完对应公开事件、请求下一条才放行；`harness/presentation/event_projector.py:219–239` 将子 Turn 结束和父工具结果放在该边界。增量拥塞会拉长“子模型已经结束 → 工具回调释放 → 父模型重启”的间隔。根会话 Turn 总收尾也在读完整个流之后。公开工具卡累计耗时源于子 Turn 的 `duration_ms` 和（`sessions/repositories/public_cell_repository.py:292–297`），不能直接当模型供应商生成耗时。

### 离线回放

从固定提交经 `git show` 读取 `_coalesce_text_events`，以最小 `AIMessageChunk` 替身运行原函数；每组预备 30,000 条、每条 8 字符，验证各 run 文本总量和 model-end 顺序。未调用真实模型或业务 PG、Redis、SSE。

| 输入顺序 | 输入 chunk | 合批输出的文本事件 |
| --- | ---: | ---: |
| 单 run，连续纯文本 | 30,000 | 469 |
| 三 run，各 10,000 条，按 A 块、B 块、C 块顺序 | 30,000 | 471 |
| 三 run，严格 A、B、C 轮转 | 30,000 | 30,000 |
| 单 run，纯可见文本另带额外字段 | 30,000 | 30,000 |

这验证了“并发使合批失效”的触发条件和上限，不代表实际并发一定严格轮转，也不代表回放输出条数会原样成为公开事件。按截图假设的 10–15 ms/条，3 万条的总串行服务时间约 5–7.5 分钟；19.5 分钟需要约 7.8–11.7 万条，或者 3 万条平均约 39 ms。实际尾部积压还取决于生成与消费的重叠、锁等待、PG 连接池、前缀增长和其他工作；10–15 ms 本轮未实测。

## 三个 Harness 的实际代码

| Harness | 增量和正式历史 | 父任务什么时候继续 | 慢消费者边界 |
| --- | --- | --- | --- |
| Pi coding-agent 随仓示例 | 独立子进程 `--mode json -p --no-session`；子 stdout 仍逐条输出 JSON，父解析后只拿 `message_end` 更新结果。打开普通会话持久化时，`message_end` 才追加完整消息到本地 JSONL | 并行工具最多同时跑 4 个，等全部子进程 close 汇总 | stdout 管道有显式背压；慢读、同步 JSON 解析或扩展回调仍会影响执行 |
| DeepSeek Harness 原生 spawn/fork | 每个子会话独立；chunk 在内存组装并发临时帧，模型尝试结束才写完整消息或失败记录，内含紧凑的分段流；默认 JSONL 每会话约 200 ms 批写 | spawn 返回启动回执；子会话 idle 后尝试 flush、清理，再向父收件箱发完成消息；headless 另等子树结算 | Web 按会话订阅、独立连接入队；慢读会造成队列积压和显示滞后。最终刷盘可拖慢交付 |
| Codex CLI/本地 App Server | 子任务有独立线程。文本、推理和计划 delta 排除在本地 rollout（会话历史日志）持久策略之外；仍可经内存通路发给 App Server 客户端。正式历史经后台写者和有界队列 | spawn 返回子线程身份；V2 等父邮箱/输入活动，V3 正常成功由 worker 自报，调度信号不依赖客户端逐字消费 | 本地持久入口先拿每线程写者锁，过滤后才决定是否写；客户端事件通道无界，正式历史写队列满时仍有背压 |

### 固定版本的代码入口

- **Pi**： [启动参数和父端过滤](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L386-L476)、[管道收尾](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L498-L537)、[并行 join](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/examples/extensions/subagent/index.ts#L797-L834)、[子进程逐条输出与背压](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/src/modes/print-mode.ts#L80-L95)、[标准会话的 message_end 持久化](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/packages/coding-agent/src/core/agent-session.ts#L1232-L1256)。同仓 Pi p2 的设计不同：有独立子 conversation 与后台 Reporter，[按 submission 结算后给父发消息](https://github.com/badlogic/pi-mono/blob/7f3e4fa79fa9bfd1432c0b98b0d6d87e2330c4b9/apps/p2/plugins/subagents/tools.ts#L147-L213)。
- **DSH**： [模型流和消息落库](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/core/agent-loop/src/agent.ts#L461-L565)、[紧凑编码](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/llm/llm/src/assistant-stream.ts#L98-L126)、[默认 JSONL 批写](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/session/session-persistence-jsonl/src/storage.ts#L271-L318)、[spawn 回执](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/subagent/tool-subagent/src/index.ts#L350-L358)、[终结与父通知](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/subagent/subagent/src/manager.ts#L1173-L1358)、[Web 按会话订阅](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/api/session-controller/src/web/controller.ts#L32-L76)、[连接队列](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/api/session-controller/src/history/listener.ts#L229-L275)。这里比较的是原生子 Agent，不含外接 Codex/Claude 插件。
- **Codex**： [独立子线程](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/agent/control/spawn.rs#L945-L956)、[持久策略排除 delta](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/rollout/src/policy.rs#L234-L243)、[每线程过滤与入队](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/thread-store/src/local/live_writer.rs#L538-L554)、[256 项后台写队列](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/rollout/src/recorder.rs#L1008-L1016)、[客户端实时通知](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/app-server/src/bespoke_event_handling.rs#L1007-L1018)、[独立事件队列](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/session/mod.rs#L832-L833)、[等待](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/tools/handlers/multi_agents_v2/wait.rs#L51-L105)、[父通知的版本区分](https://github.com/openai/codex/blob/0f2f1d2c848b00d98373915bbeed986f4df56438/codex-rs/core/src/agent/control/completion.rs#L95-L130)。普通子 Agent 与 Guardian 审查的刷盘/私有观察器条件不同。

## 修复和验证顺序

1. **先把等待分开量。** 在模型适配器记最后有效 chunk、模型结束、spawn 工具结果就绪；在协调器记投影出队时间、delta 发布完成、子终态持久化、completion barrier 放行和父下一次模型开始。按同一 run 采样记录 raw/合批/公开 delta 数、年龄和队列深度、根锁等待、PG/Redis 分段耗时；用户仍看到运行时，对比最后 SSE 发出和客户端收到。计数和时长就够，不复制推理内容或完整状态到 Langfuse。原截图若补时间或 run ID，再按此查原事件。
2. **短期用现有合批入口修交错。** 可先按模型 run 缓存已投影文本，保留 100 ms/512 字符作为第一组试验参数；不同 run 的无关 delta 不互相冲刷，同 cell 的终态、取消/revision 切换要清理或按顺序冲刷。先核对 UI/游标是否依赖跨 cell 的细粒度全局顺序；有这种依赖时保留顺序合同，先考虑有界批次内一次获取根 lease、顺序追加或 Redis pipeline。缓存子 Turn 活跃状态若要做，应按 run/turn/revision 限定生命周期，随暂停和终态失效；单用 thread_id 常驻缓存容易把旧事件接进新运行。
3. **长期降低展示与状态提交的耦合。** 正式消息、工具/Turn 终态继续走 PG 发布协议；纯文本增量复用 Redis 实时流，按有界批次完成附带 run/owner/revision/generation 的原子追加与校验。Redis 恢复、删除/暂停、版本切换和重连需要明确的失效和补齐策略，不能直接绕开锁和校验。让父继续等待的是子终态的可靠提交，不要求 UI 已逐条追上；继续保留子 Turn 提交先于父使用工具结果的约束。独立审验按自己的仓库同样验收。
4. **同场景对照后再发布。** 用可控模型流分别重放 1 路连续、3 路交错、带额外字段的 chunk，再加慢浏览器、断线重连、Redis 恢复、取消/改版和长消息。对比公开增量数、PG 事务数、生成结束到父继续的 p50/p95、恢复后最终文本、队列峰值。原比例若不能显著压低尾延迟，用分段指标判断下一步去改合批、PG 路径、Redis 前缀或终态关卡。

三份外部源码在 LifeKernel 的 `tmp/subagent-stream-research/{pi,dsh,codex}`，本次离线脚本与输出为同目录的 `replay.py`、`replay.txt`，均不入 Git。没有执行外部 Harness、业务压测或修复部署。
