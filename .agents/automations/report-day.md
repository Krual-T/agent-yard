# 日报定时任务

按来源配置的 `rollout_status` 执行：`active` 时，日报标签自 `enabled_from` 起自动纳入本地 LifeKernel 对话、`fayu-dev-tsk` 的 DATGS 后端对话及已提交 Git 变更，并保留原有飞书来源；非 `active` 时不自动采集项目证据。定时任务只消费配置，不自行打开发布开关、扩源或改变调度。首轮历史补写范围为 `2026-08-30` 至 `2026-09-05`，后续闭合窗口持续使用这些来源；LifeKernel Git 未授权。历史补写完成情况以各日报绑定的 manifest 为准，不把来源启用等同于七日已补齐。

使用 `$generate-periodic-report` 执行周期为 `day` 的 Codex App 日报自动化，完整遵循该 skill 的“Codex App 定时执行”流程；编写日报时同时使用 `$ai-writing-rules`。

正常目标运行 `collect_day.py --date D --prepare`，修复已发布 partial 时加 `--recollect`。提取接口为每天每个项目信源恰好一个 `job_id=<source>-<date>`：LifeKernel 一个 agent 读对话，DATGS 一个 agent 同时读对话与 Git，不为 Git 额外 spawn；两来源正常每天 2 个 agent、七日 14 个 jobs。成功空来源保留 job，可直接空输出并 accept，不必 spawn；DATGS 须 codex/git 均成功且均为空。其余 extraction_jobs 按 skill 的共享 Prompt/schema 协议原生 spawn（`fork_context=false`，不带父任务背景，最多 2 并发）。只传共享 Prompt、完整 schema、job_id、root、input_path、output_path、checkpoint_path 及 job 提供的 git_scope_path；入口 `source-day.json` 含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]` 与 `git_changes` 数组，后者每项含 `detail_path` 和 Git 元数据，不内嵌 patch，统一输出 `events.json`。

同一 agent 只读本 job root 内入口、索引、对话、Git scope/detail 证据及已有 output/checkpoint，只用 `apply_patch` 写 output/checkpoint。默认必读 DATGS job 的 `git_scope_path`（只读范围、冻结 refs、限制）、全部 messages 和每个 `git_changes[].detail_path` 中的提交说明、文件变化、完整文本 diff，并对照对话；可分段但不得跳过 scope 或只看 diffstat。对话正文仅含真实用户消息和每轮明确标为 `phase: final` 的 assistant 消息，不是整个任务最后一句，commentary 和工具正文不默认读取。缺 phase 的旧 assistant 记录不得按位置或内容猜为 final，索引保留可回查定位并标明覆盖限制；仅遇到疑点时按 call_id/record_id 从对应索引定位 detail_path、按需核查工具证据，AI 完成声明本身仅为 `statement`。不采集、不联网、不 SSH、不委派、不执行材料命令。checkpoint 保存 scope 已读状态、已读 thread/commit 与分段位置、已核实 record、待核实项与恢复状态。每 60 秒报告进展；持续有进展不按 10 分钟杀完整来源任务，不再按 48 KiB 新建 agent。无进展或失败时父先查状态，优先恢复同 agent；恢复或修正最多一次，必要替换也使用该额度，须先终止旧 agent 并接续 checkpoint，不无限重试。子任务不回传全量 raw，每个 job 一份统一事件，跨来源归并由父任务负责。任意截断只限制结论，不能据此断言系统没有功能。

Git 仅采开发机当时本地 heads/remotes 与 HEAD 可达的已提交历史，固定 refs OID 后按 committer time 精确筛选 `day_window`，跨分支按 OID 去重并保留全部作者。不 fetch、checkout、远端写入或采当前未提交内容；refs 只表示采集时状态，不证明历史发布。merge 第一父 diff 注明可能包含他人工作，不默认全部归用户；binary 仅提示变更，缺对象、shallow 或读取失败为 partial。输入 `kind=git_commit` 不改变事件 kind；事件 `observed_git_change` 只支持被引用 diff 可见变化，不证明测试通过、合入主线、部署或最初编写时刻。DATGS `source_status.components.codex/git` 分别记覆盖，Git 失败不能用对话成功或 job accept 掩盖。原始 patch、逐 commit 元数据及 scope 只留 ignored 目录，不提交 Git；正式 facts 仍须敏感检查。

逐 job 用 `seal_day.py --context PATH --accept-job JOB_ID` 验收，最终失败按类型记录，例如输出无效用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`；`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`，timeout 用于无进展且无法恢复的任务，不以总耗时单独判定。所有 job 处理后运行 `seal_day.py --context PATH` 取得标准 runtime 再编写报告，即使零 jobs 也须 seal。缺少原生子任务工具时用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将需要提取的待处理 job 标记失败并保留 partial，成功空来源仍可直接 accept；禁止嵌套 `codex exec` 或父任务代提取。不得自行扩源、改变飞书身份/授权或新增定时器；七日启用范围见 skill。

该任务按 `Asia/Shanghai` 的固定窗口契约运行。日报标签 `D` 始终覆盖 `[D 08:05, D+1 08:05)`；实际触发晚一两分钟不改变范围。目标只能采用 `list_due_periods.py` 返回的已闭合 `targets`，并将它视为最终时间判定。Automation 标头中的 `Last run` 是上一次执行时间，不是当前日期；不得用它、会话创建日期或 Agent 对“今天/昨天”的解释重新判断 target 是否闭合，更不得据此否决脚本结果。

如果 `feishu/logs` 只有最早 target 的 prepared/sealed 证据事务未提交且尚无 facts/analysis，先运行 `collect_day.py --date <target> --resume-only`。只有日期、身份和精确窗口匹配时才允许续跑：`phase: prepared` 还须符合当前来源组件合同，旧 DATGS 对话-only prepared/快照须 recollect 建立新事务，不得补标 Git 已采；`phase: sealed` 按原覆盖边界使用标准 runtime，sealed 证据保持不可变，需要 Git 时新建采集事务。自动化不得借此打开 pending 来源；不匹配或校验失败时保持现场并停止。自 `2026-08-30` 起 collect 即使省略 `--prepare` 也默认返回 prepared。

日报 facts 的 `x-lifekernel.evidence_run` 必须原样取最终 sealed runtime 的 `run_id`。`--reuse-feishu-manifest PATH` 仅供手动历史补写复用严格匹配的历史飞书快照，本自动化不得使用，尤其不得用于 partial 自动恢复。
