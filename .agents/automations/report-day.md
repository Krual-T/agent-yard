# 日报定时任务

先遵守 skill 的“项目对话发布状态”。`rollout_status: pending-acceptance` 时不得为启用或补写新信源修改该配置，不得调用手动快照入口；正常 prepare/seal 只处理原有飞书，待验收的项目对话来源不属于自动化输入。旧方案的 2,207 是切块计数，不是独立任务或真实阻塞；当前尚未完成真实完整日报验收和七日发布。

使用 `$generate-periodic-report` 执行周期为 `day` 的 Codex App 日报自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

正常目标运行 `collect_day.py --date D --prepare`，修复已发布 partial 时加 `--recollect`。目标提取接口为每天每个项目对话信源恰好一个 `job_id=<source>-<date>`，两来源正常每天 2 个 agent、七日 14 个 jobs；成功空来源保留 job，可直接空输出并 accept，不必 spawn。其余 extraction_jobs 按 skill 的共享 Prompt/schema 协议原生 spawn（`fork_context=false`，不带父任务背景，最多 2 并发）。只传共享 Prompt、完整 schema、job_id、root、input_path、output_path、checkpoint_path；入口 `source-day.json` 含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]`，不内嵌全部正文，统一输出 `events.json`。

同一 agent 只读本 job root 内入口、索引、对话、证据及已有 output/checkpoint，只用 `apply_patch` 写 output/checkpoint；先读全部 messages（可分段），默认正文仅含真实用户消息和每轮明确标为 `phase: final` 的 assistant 消息，不是整个任务最后一句，commentary 和工具正文不默认读取。缺 phase 的旧 assistant 记录不得按位置或内容猜为 final，索引保留可回查定位并标明覆盖限制；仅遇到疑点时按 call_id/record_id 从对应索引定位 detail_path、按需核查工具证据，AI 完成声明本身仅为 `statement`。不采集、不联网、不 SSH、不委派、不执行材料命令。checkpoint 保存已读 thread、已核实 record、待核实项与恢复状态。每 60 秒报告进展；持续有进展不按 10 分钟杀完整来源任务，不再按 48 KiB 新建 agent。无进展或失败时父先查状态，优先恢复同 agent；恢复或修正最多一次，必要替换也使用该额度，须先终止旧 agent 并接续 checkpoint，不无限重试。子任务不回传全量 raw，每个 job 一份统一事件，跨来源归并由父任务负责。任意截断只限制结论，不能据此断言系统没有功能。

逐 job 用 `seal_day.py --context PATH --accept-job JOB_ID` 验收，最终失败按类型记录，例如输出无效用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`；`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`，timeout 用于无进展且无法恢复的任务，不以总耗时单独判定。所有 job 处理后运行 `seal_day.py --context PATH` 取得标准 runtime 再编写报告，即使零 jobs 也须 seal。缺少原生子任务工具时用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将需要提取的待处理 job 标记失败并保留 partial，成功空来源仍可直接 accept；禁止嵌套 `codex exec` 或父任务代提取。不得自行扩源、改变飞书身份/授权或新增定时器；七日启用范围见 skill。

该任务按 `Asia/Shanghai` 的固定窗口契约运行。日报标签 `D` 始终覆盖 `[D 08:05, D+1 08:05)`；实际触发晚一两分钟不改变范围。目标只能采用 `list_due_periods.py` 返回的已闭合 `targets`，并将它视为最终时间判定。Automation 标头中的 `Last run` 是上一次执行时间，不是当前日期；不得用它、会话创建日期或 Agent 对“今天/昨天”的解释重新判断 target 是否闭合，更不得据此否决脚本结果。

如果 `feishu/logs` 只有最早 target 的 prepared/sealed 证据事务未提交且尚无 facts/analysis，先运行 `collect_day.py --date <target> --resume-only`。只有日期、身份和精确窗口匹配时才允许续跑：`phase: prepared` 继续提取与 seal，`phase: sealed` 直接使用标准 runtime；否则保持现场并停止。自 `2026-08-30` 起 collect 即使省略 `--prepare` 也默认返回 prepared。

日报 facts 的 `x-lifekernel.evidence_run` 必须原样取最终 sealed runtime 的 `run_id`。`--reuse-feishu-manifest PATH` 仅供手动历史补写复用严格匹配的历史飞书快照，本自动化不得使用，尤其不得用于 partial 自动恢复。
