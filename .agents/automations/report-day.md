# 日报定时任务

先遵守 skill 的“项目对话发布状态”。`rollout_status: pending-acceptance` 时不得为启用或补写新信源修改该配置，不得调用手动快照入口；正常 prepare/seal 只处理原有飞书，待验收的 Codex 批次不属于自动化输入。

使用 `$generate-periodic-report` 执行周期为 `day` 的 Codex App 日报自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

正常目标运行 `collect_day.py --date D --prepare`，修复已发布 partial 时加 `--recollect`。对 work_context 中的 extraction_jobs 按 skill 的共享 Prompt/schema 协议原生 spawn（`fork_context=false`，最多 2 并发），每批独立关闭、每次尝试 10 分钟超时、最多重试 1 次。逐批用 `seal_day.py --context PATH --accept-job JOB_ID` 验收，最终失败按类型记录，例如输出无效用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`；`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`。所有 job 处理后运行 `seal_day.py --context PATH` 取得标准 runtime 再编写报告。缺少原生子任务工具时用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将待提取 job 标记失败并保留 partial，禁止嵌套 `codex exec`。不得自行扩源、改变飞书身份/授权或新增定时器；七日启用范围见 skill。

该任务按 `Asia/Shanghai` 的固定窗口契约运行。日报标签 `D` 始终覆盖 `[D 08:05, D+1 08:05)`；实际触发晚一两分钟不改变范围。目标只能采用 `list_due_periods.py` 返回的已闭合 `targets`，并将它视为最终时间判定。Automation 标头中的 `Last run` 是上一次执行时间，不是当前日期；不得用它、会话创建日期或 Agent 对“今天/昨天”的解释重新判断 target 是否闭合，更不得据此否决脚本结果。

如果 `feishu/logs` 只有最早 target 的 prepared/sealed 证据事务未提交且尚无 facts/analysis，先运行 `collect_day.py --date <target> --resume-only`。只有日期、身份和精确窗口匹配时才允许续跑：`phase: prepared` 继续提取与 seal，`phase: sealed` 直接使用标准 runtime；否则保持现场并停止。自 `2026-08-30` 起 collect 即使省略 `--prepare` 也默认返回 prepared。

日报 facts 的 `x-lifekernel.evidence_run` 必须原样取最终 sealed runtime 的 `run_id`。`--reuse-feishu-manifest PATH` 仅供手动历史补写复用严格匹配的历史飞书快照，本自动化不得使用，尤其不得用于 partial 自动恢复。
