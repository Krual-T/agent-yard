---
name: generate-periodic-report
description: "生成和维护 LifeKernel 日、周、月、年复盘。用于每晚23:30准备材料并飞书通知、开始今天的复盘、继续复盘、聊完后写日报，以及周期聚合、回补和质量改造。晚间先采集，等待本人对话结束才成稿；跨对话从日证据目录恢复待聊状态。"
---

# LifeKernel 周期复盘

## 项目证据发布状态

来源配置 `references/project-dialogue-sources.json` 是发布状态的唯一入口。`rollout_status: active` 时，日报标签自 `enabled_from` 起自动采集本地 LifeKernel 对话、开发机 DATGS 后端对话和已提交 Git 变更，并保留飞书来源；非 `active` 时正式自动化只使用飞书。DATGS 的 `git.enabled: true` 指定该来源的必需组件，LifeKernel Git 不在范围内。发布须有用户授权及真实完整日报验收；定时任务只消费配置，不自行启用来源或修改 App 定时。来源已启用不等于历史补写已完成，完成度以日报绑定的 sealed manifest 和欠账扫描为准。

手动历史补写可以通过 `--dialogue-snapshot` 使用已采集的项目证据，并通过 `--reuse-feishu-manifest` 复用同日、同身份、同窗口的飞书快照。其生成的正式目录内 prepared 事务可由后续自动化正常恢复；恢复不重新采集，也不改写原始快照。更早报告和其他项目不扩入范围。

将飞书、限定项目对话和 DATGS 后端已提交 Git 变更的可见材料编译为 OKF v0.2 事实和复盘。日报以汤少坤个人一天为中心；上级周期再按各自时间尺度聚合。各来源只能证明其覆盖范围内的事件和记录，不代表完整生活、实际工时、精力或重要性。

## 不变量

1. `feishu/logs/evidence/` 是不可变证据层，不参与 OKF 概念发现。
2. 每个周期使用独立目录，先写 `<period>/facts.md`，再写只链接该事实文件的 `<period>/analysis.md`；正文结构自由组织，最终在同目录生成 `<period>/visual.html`。
3. 日事实读取当日 draft，必要时回查同一 run 的 raw；工作周和月事实读取日报事实；年事实读取月度事实。
4. 禁止将下级 analysis 作为上级输入，避免总结观点继续被总结。
5. 每条影响状态、结果、风险或待跟进的事实都必须用 CommonMark 内联链接指向对应 `sources[].resource`。
6. 不按消息数量推断投入时间或事项重要性，不把参与者陈述提升为独立验证结论。
7. 上级事实必须保留重要状态转换、决定、产出和未闭环事项；不得为缩短篇幅合并彼此独立的行动或结果。
8. 若存在上一同周期稳定事实，将其作为可选期初基线。日事实只记录本日有新证据的遗留状态变化；已完成、已放弃及无变化事项保留在历史事实中，按需回查。周、月、年按各自 profile 核对跨周期遗留事项。
9. 输出使用 `x-lifekernel.profile: periodic-review/v2`，完成后运行 finalize 和全库校验。
10. 自动运行只有全库校验通过后才能创建本地 Git 提交；只提交本次报告事务，不 push 或改写历史。
11. 正文引用统一使用 CommonMark 内联链接，例如 `[来源](path)`、`[事实](facts.md)`；禁止使用非 CommonMark 的脚注语法 `[^id]`。链接目标与 frontmatter 的 `sources[].resource` 使用同一相对路径。
12. 内容 profile 约束每个周期要回答的问题，不规定标题、顺序、栏目数量或逐项字段；不要为了满足模板保留空栏目或重复事实。
13. 每个周期使用 `Asia/Shanghai` 下精确到秒的半开窗口 `[start, end)`。Scheduled 只负责在窗口闭合后触发，实际启动抖动和 Agent 对“今天、昨天、上周”的理解不得改变窗口。
14. 2026-08-15 至 2026-10-01 日报标签沿用 `[D 08:05, D+1 08:05)`；2026-10-02 为 `[10-02 08:05, 10-02 23:30)` 过渡窗，此后为 `[D-1 23:30, D 23:30)`。周、月、年按既有日标签无缝拼接，具体范围由脚本计算，不按整24小时天数反推输入数量，也不额外补采边缘。
15. 常规测试通过是实现过程的默认卫生，不构成独立事实、成果或复盘主线；通过数量、通过率和“全部通过”只留在证据与内部验收，不写入日、周、月、年报告。只有测试失败、回归或环境异常会实质改变事项状态、否定完成判断或形成阻塞时，才记录异常及其影响。

## 周期路由

始终完整读取 [OKF 输出契约](references/okf-profile.md)，再只读取目标周期的内容 profile：

- 日：读取 [day-report.md](references/day-report.md)。基于飞书、限定项目对话与 DATGS 后端 Git 证据形成汤少坤个人一天的编辑式复盘。
- 周：读取 [week-report.md](references/week-report.md)。覆盖周六至周五标签的七份日报，回答各主题如何推进及为何得到当前结果。
- 月：读取 [month-report.md](references/month-report.md)。聚合当月全部日标签的窗口，回答状态变化、反复模式和取舍。
- 年：读取 [year-report.md](references/year-report.md)。聚合十二个月度事实，回答目标轨迹、转折、能力和经验候选。

Scheduled 与覆盖窗口分离：日报从2026-10-02起每天23:30准备材料；周报每周六10:00、月报每月1日11:00、年报1月2日12:00的触发时间保持。窗口由 `report_common.py` 拼接完整下级日标签计算；上级周期遇到尚待本人复盘的日报时报告依赖未齐，不代写或跳过日期冒充完整覆盖。

## 晚间个人复盘与跨对话续聊

日报标签自2026-10-02起采用“准备材料 → 飞书通知本人 → 对话 → 成稿”。定时阶段执行 [每晚复盘入口](../../automations/report-day.md)；用户说“开始今天的复盘”“继续复盘”或要求收尾成稿时，读取 [晚间交互流程](references/evening-review.md)，从 `daily_review.py plan/show` 恢复。本流程优先于下面历史自动成稿和补跑说明：等待用户是正常状态，不得超时成稿，也不阻塞新日准备。

本人已明确授权每天材料准备完成后向自己的飞书发通知：按 `feishu-lark-hub` 路由，使用同一 `work-report` 应用 bot，收件人为身份注册表中的本人。`daily_review.py notify` 固定文案、身份和每日幂等键并保存回执。此授权不扩展到向他人、群聊或发送报告正文；其他外部写操作仍按原授权边界执行。

## 日模式

默认采集最近一个已经闭合的日报窗口。例如 `2026-08-16` 日报覆盖 `[2026-08-16T08:05:00+08:00, 2026-08-17T08:05:00+08:00)`：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py --prepare
```

指定周期标签回补；精确时间仍由窗口契约计算，调用者不能临时改写：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py --date 2026-08-30 --prepare
```

自动采集从 `feishu/身份/accounts.yaml` 的 `defaults.periodic_report` 解析唯一允许的 profile 和 user 身份（当前为 `work-report`），不得依赖 lark-cli 当前激活账号。显式指定的 profile 必须与该身份一致；任一必需任务接口失败时，保留已取得的数据并在 manifest 标为 partial，不能以空列表替代失败。

prepare 返回 `phase: prepared`、含 `extraction_jobs` 的 `work_context` JSON，尚不是报告编译 runtime。日报标签自 `2026-08-30` 起，即使省略 `--prepare`，collect 也默认返回 prepared；调用方必须检查 phase，不能假定 collect 成功即已封存。重新采集使用 `collect_day.py --date D --prepare --recollect`。按以下流程完成提取和封存：

1. 每天每个纳入提取的项目信源恰好一个 job，`job_id=<source>-<date>`；LifeKernel 一个 agent 读对话，DATGS 一个 agent 同时读对话与 Git，不为 Git 额外 spawn。正常两来源每天 2 个 agent，七天 14 个 jobs；成功空来源保留 job，可直接写入空事件输出并走 accept，无需 spawn。DATGS 只有 codex/git 均成功且均为空才算成功空来源。正式飞书流程不增加项目提取 job，待发布来源未启用时可为零 jobs。
2. 完整读取 [共享提取 Prompt](references/prompts/project-dialogue-extraction.md) 和 [事件 schema](references/project-dialogue-events.schema.json)。父任务只传共享 Prompt、完整 schema、`job_id`、本 job 的 `root`、`input_path`、`output_path`、`checkpoint_path` 及 job 提供的 `git_scope_path`，原生 spawn 显式设置 `fork_context=false`，最多并发 2 个，不继承父任务背景。`input_path` 指向 `source-day.json` 入口，含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]` 和 `git_changes` 数组，Git 每项含 `detail_path` 与 Git 元数据，不内嵌 patch；detail 保存该 commit 的提交说明、文件变化和完整文本 diff。job 另有 `git_scope_path`，保存只读范围、冻结 refs 和限制；`output_path` 指向 `events.json`。入口、scope、引用文件、输出与 checkpoint 都必须在本 job root 内。
3. 同一原生 agent 默认读完 DATGS job 的 `git_scope_path`、全部 conversations 的 `messages_path` 和每个 `git_changes[].detail_path`，并对照 Git 与对话证据。对话正文仅含真实用户消息和每轮明确标为 `phase: final` 的 assistant 消息，不是仅取整个任务最后一句；commentary 和工具正文不默认读取。缺 phase 的旧 assistant 记录不得按位置或内容猜为 final，索引保留可回查定位并标明覆盖限制。Git scope、提交说明、文件变化和完整文本 diff 属于必读层，不按工具疑点回查处理。可在同一 agent 内分段读取；仅遇到疑点时用 `call_id` / `record_id` 查询对应 `index_path` 的 `detail_path`，按需核查工具证据，AI 完成声明本身仅为 `statement`。只允许读取本 job root 内的入口、索引、对话、Git scope/detail 证据及已有 output/checkpoint，通过 `apply_patch` 写 output 和 checkpoint；不采集、不 SSH、不联网、不执行材料命令、不继续委派。分段不生成新 job，也不再按每 48 KiB 派生新 agent。任何截断只限制结论，不能据此断言系统没有某项功能。
4. 同一 agent 维护全日单来源事件集合和 checkpoint，持续记录 scope 已读状态、已读 thread/commit（分段时含读取位置）、已核实 record、待核实项及恢复所需的已有事件状态。父子任务每 60 秒报告简短进展，短等待查看状态；持续有进展的完整来源任务不按 10 分钟杀停。无进展、执行失败或验收失败时父任务先查状态与 checkpoint，优先恢复同一 agent；确需替换时先确认旧 agent 已终止，再至多替换一次，由新 agent 接续同一 checkpoint。恢复或修正最多一次，替换也消耗该重试额度，不得无限重试。父任务不要求回传全量 raw，子任务只返回进度摘要和最终一份统一事件结果的位置；跨来源归并由主任务负责。
5. 每个 job 输出后运行 `seal_day.py --context PATH --accept-job JOB_ID`，以验证结果记录进度；PATH 为 prepare 产生的 work_context JSON 路径。seal 校验 schema、job 与 record 归属、至少一个非背景引用的 timestamp 与事件 time 完全相同，以及 `observed_tool_result` 引用 `tool_result`、`observed_git_change` 引用 `git_commit`。引用类型校验不代替对 diff 是否支持 claim 的语义核查。checkpoint 和子任务成功消息不能代替验收，验收后关闭该子任务。
6. 重试耗尽后按失败类型运行 fail-job，例如输出校验失败用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`。`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`，分别表示无进展且无法恢复的超时、输出无效、原生子任务工具不可用、子任务执行失败；不接受自由文本，不复制材料、凭据、原始异常或私有路径。原生子任务工具不可用时，用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将需要提取的待处理 job 标记失败；成功空来源仍可直接空输出并 accept。不得改用嵌套 `codex exec` 或主任务代提取来伪装完整覆盖。
7. 所有 job 已验收或失败后，运行 `seal_day.py --context PATH`，不附加 accept/fail 参数，取得标准 runtime。失败来源保留为 partial，已验收的成功来源继续使用；不得把失败当作无事件。DATGS 的 `source_status` 分别记录 `components.codex` 与 `components.git` 覆盖，对话成功或事件验收成功不能掩盖 Git 失败；任一必需组件 partial，来源及日报覆盖均为 partial。即使没有 job，也必须完成最终 seal。最终 seal 失败则停止，不能自行拼装 runtime。

读取最终 sealed runtime 的 `run_id`、`manifest`、全部 `draft_sources`、可选 `baseline`、`facts_output` 和 `analysis_output`。新流程和旧日期 schema 2 分支的已封存 runtime 均返回 `phase: sealed`，并提供 `run_id`。日报正式 facts 的 `x-lifekernel.evidence_run` 必须原样写入 `runtime.run_id`，使欠账检查关联真正编译的 run；不得从 latest 指针推定或沿用历史 facts 的 run_id。证据不足时只回查同一 run 的 raw。周五采集还必须将团队周报入口和 Release 快照转换为 draft；缺失或内容不足写入覆盖缺口。

`evidence_markdown` 对 `git_commit` 只在事件旁放原始 Git 记录相对链接（`../records/...json`），不重复嵌入完整 patch；原文留在 ignored 目录，主编译读取事件、必要时才沿链接回查。对话记录仍保留原有引用片段。

仅手动历史补写可用 `collect_day.py --date D --prepare --reuse-feishu-manifest PATH` 复用当时飞书快照。PATH 必须指向同日 run 的 manifest，且身份和精确窗口严格匹配；校验失败即停止，不回退到重新读取当前文档，避免把现在的文档内容倒灌历史。此参数不用于 partial 自动恢复；自动修复仍用 `--recollect`。复用来源 manifest 不改变新编译产物的绑定：evidence_run 取最终 seal 返回的 run_id。

项目证据的起始日报标签为 `2026-08-30`，来源仅限本地 LifeKernel 对话与 `fayu-dev-tsk` 的 DATGS backend 对话及 Git；LifeKernel Git 未授权。首轮七日范围为 `2026-08-30` 至 `2026-09-05`，合并窗口为 `[2026-08-30T08:05:00+08:00, 2026-09-06T08:05:00+08:00)`；这是启用与回补范围，不代表已完成验收。更早日报不追补项目证据；后续沿用限定来源，扩源须另行确认。采集由主流程负责，子任务仅做离线提取。共享 Prompt 是行为约束，不提供安全隔离保证。

DATGS Git 只读开发机采集时本地 `refs/heads/*`、`refs/remotes/*` 与 `HEAD` 可达的已提交历史：先固定 refs/HEAD 的 OID，再遍历可达提交，按 committer time 精确筛选 `day_window` 的 `[start, end)`，跨分支按 commit OID 去重。保留全部作者及 author/committer 元数据，不默认归因给汤少坤。refs 只代表采集时状态，不证明历史分支归属或发布；不 fetch、checkout 或远端写入，不读取当前未提交内容，也不把它倒灌历史。merge 使用第一父 diff，并注明可能包含他人工作；binary 仅记录变更提示，缺对象、shallow 或读取失败必须记为 partial。

Git 输入记录使用 `kind=git_commit`；事件 `evidence_level=observed_git_change` 仅支持被引用 diff 可见的变化，不证明测试通过、合入主线、部署或最初编写时刻。提交说明中的完成声明仍须区分于 diff 观察；Git 事件时间是 committer time。原始 patch、逐 commit 元数据、对话及中间事件保留在 ignored 证据/实验目录，不进入 Git；正式 facts 仍须检查敏感信息，不能照搬原始材料中的凭据。

用户主动提供、且希望进入某日复盘的可读材料，保存到 `feishu/logs/evidence/daily/YYYY/MM/YYYY-MM-DD/supplements/*.md`。该目录属于本机证据层、不进入 Git；日采集会把其中的 Markdown 文件追加到 `draft_sources`。补充材料必须保留来源、时间和可靠性边界，不得把 AI 纪要或参与者陈述改写成独立验证事实。

## 工作周、月、年模式

```bash
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period week
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period month
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period year
```

也可用 `--target` 指定 `YYYY-WNN`、`YYYY-MM` 或 `YYYY`。`inputs` 缺失或无效时必须先回补，不得绕过。可选 `baseline` 缺失不阻止生成，但必须在覆盖说明中披露无法核对跨周期遗留事项。

按主题聚合时使用稳定主题含义，而不是只按标题字面匹配。事实时间线允许去除完全重复的状态播报，但必须保留：

- 状态发生变化的节点；
- 关键决定及理由；
- 独立产出、验证或失败；
- 负责人、期限和交接变化；
- 尚未闭环或从基线继承的事项。

## 完成与校验

```bash
uv run .agents/skills/generate-periodic-report/scripts/finalize_period.py \
  --facts <facts_output> --analysis <analysis_output>
uv run .agents/skills/generate-periodic-report/scripts/validate_bundle.py
```

`finalize_period.py` 会校验产物、重建索引、更新 `feishu/logs/log.md`，并将 analysis 确定性渲染为同一周期目录中的 `visual.html`。日报和周报各自拥有独立页面，不生成跨周期 HTML 总目录。HTML 是可重建的本机运行态，不进入 Git，不要手工维护。

手工重建全部历史可视化：

```bash
uv run .agents/skills/generate-periodic-report/scripts/render_reports.py --all
```

渲染器不依赖固定章节：有二级标题时生成目录并按原文分区，没有二级标题时退化成完整正文。标题中明确出现风险、行动、结果或决定语义时只改变视觉标记，不重写或推断报告内容。

## Codex App 定时执行

Codex App 的定时任务本身已经是 Agent 运行。新日期日报按晚间流程准备、通知并等待本人，收尾后另行编写、校验和提交；历史日报及周月年按下方批量流程成稿。仅允许按日模式协议创建原生事件提取子任务；禁止调用 `run_codex_automation.sh`、嵌套 `codex exec` 或其他外部 Agent 入口。子任务不采集、不联网、不 SSH、不继续委派。复用原定时器和采集身份；除本人已授权的每日准备通知外，其他外部操作保留原授权边界。

周期目标必须由 `list_due_periods.py` 返回的 `now`、`targets` 和窗口契约决定。`targets` 是脚本对“窗口已经闭合”的最终判定；一旦周期出现在其中，后续 Agent 不得再根据 Automation 标头中的 `Last run`、提示里的相对日期、会话创建日期或自行推导的“运行日期”做第二次时间合法性判断。`Last run` 仅表示上一次执行时间，不是当前日期。若当前时间早于窗口 `end`，脚本本身不会把该周期列入 `targets`。

每次运行先检查 `feishu/logs/`，再列出应补周期：

```bash
git status --porcelain=v1 --untracked-files=all -- feishu/logs
uv run .agents/skills/generate-periodic-report/scripts/list_due_periods.py --period <day|week|month|year>
```

通常要求范围干净。唯一允许续跑的例外是：日报最早 target 已有与当前身份、日期和精确窗口匹配、尚未生成 facts/analysis 的 prepared 或 sealed 证据事务。此时运行 `collect_day.py --date <target> --resume-only`；返回 `phase: prepared` 时还须匹配当前来源组件合同，才继续待处理来源 job 与 seal；旧 DATGS 对话-only prepared 缺少 Git 采集覆盖，必须以 `--recollect` 建立新事务，不能补标为 Git 已采。返回 `phase: sealed` 时使用其标准 runtime 和原覆盖边界编译，sealed 证据保持不可变；若需补入 Git，应新建采集事务而非改写旧 run。sealed 证据可以是 complete 或 partial。续跑不重新访问飞书；未知 phase、校验失败或其他未提交状态必须保持现场并停止。

新日期日报的准备、等待和成稿分阶段提交，按晚间入口执行。历史日报和周/月/年按时间升序逐个处理 `targets`，每个目标完成以下步骤：

1. 日模式运行 `collect_day.py --date <target> --prepare`，按日模式完成单日单来源提取与最终 seal；修复已发布 partial 时加 `--recollect`。其他模式运行 `prepare_period.py --period <period> --target <target>`。
2. 完整读取命令返回的 runtime JSON、`references/okf-profile.md`、对应内容 profile 和 `references/prompts/<period>.md`，在当前 Agent 中生成产物。
3. 运行 finalize 和全库校验。校验失败时停止，不处理后续目标。
4. 按周期 prompt 只暂存 `feishu/logs/` 范围并创建本地提交；提交后再次确认该范围干净，再处理下一个目标。

日报补跑覆盖已启动序列中的缺失和 partial，不只从最新完整日报的次日开始。partial 可以如实发布为 draft，并在提交后继续处理后续日期；它仍是欠账，下一次运行必须重新列入 targets。已发布 partial 的修复应重新采集，`--resume-only` 仅用于尚未发布产物的证据事务；不得把旧 partial 证据重复编译当作恢复完整覆盖。

`blocked` 表示从该周期起缺少完整下级事实。可以先完成它之前的 `targets`，随后必须报告阻塞并停止，不得跨越缺口。`skipped_initial_incomplete` 记录自动化启用前的初始化残缺周期，以及横跨 2026-08-15 新旧窗口契约、无法诚实声明精确覆盖的迁移周期。若 `targets` 为空，不修改仓库；报告当前无到期周期以及可能的 `blocked`。

## 旧调度回退入口

### 手动七日补写的只读快照

为避免对 GB 级会话库逐日重复扫描，手动补写可运行 `scripts/prepare_dialogue_backfill.py --start YYYY-MM-DD --end YYYY-MM-DD --output feishu/logs/evidence/backfills/<唯一运行名>`。本轮已确认范围仅为 `2026-08-30` 至 `2026-09-05`；程序一次采集限定对话与 DATGS Git，将范围及固定 refs OID 冻结在报告域的忽略证据目录，再通过 `collect_day.py --dialogue-snapshot <snapshot目录> --reuse-feishu-manifest <当日manifest>` 按日准备隔离来源 job。快照只用于本轮手动补写，不替代日常新采集；日期、来源配置与组件覆盖必须匹配。旧对话-only 快照不能满足新 Git 合同，须重新采集并用于新的 prepared 事务，不改写旧 sealed 证据。不得把快照、原始 patch、逐 commit 元数据、中间事件、checkpoint 或原始对话提交 Git。两来源七日恰好 14 个 jobs，DATGS 同一 job 读取对话与 Git，逐来源提取并验收；成功空来源直接空输出并 accept。建立快照或真实读取验证不等于完成完整日报验收或七日发布。

以下脚本保留给 systemd 回退和人工排障，不用于 Codex App 定时任务：

```bash
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh day
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh week
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh month
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh year
```

自动入口串行执行并要求 `feishu/logs/` 起始状态干净。旧周报的最终事实、分析和简报已迁入 `feishu/logs/weeks/`，`周报/` 只保留本机 raw/drafts 等历史证据，自动流程不改写它。
