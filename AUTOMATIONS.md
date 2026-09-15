# LifeKernel 自动化总账

> 2026-09-06 项目证据接入仍处于 `pending-acceptance`。用户已批准 DATGS 后端实际 Git 变更来源，配置 `git.enabled: true` 不等于发布闸已打开。本轮只做实现与真实读取验证，不宣称完整日报验收或七日发布完成。未自动启用新信源或补写正式报告，原有飞书日报、触发时间与 App Scheduled 配置保持不变。

本文档记录已部署自动化的运行位置、调度方式、输入输出和运维入口。实现细节以对应 skill 和 Codex App Scheduled 配置为准；修改调度、身份或产物结构时必须同步更新本文档。

## 运行基线

- 主机：`DT-Home`
- 项目路径：`/home/Shaokun.Tang/Projects/LifeKernel`
- 调度器：Linux Codex/ChatGPT 桌面 App Scheduled，本地项目模式
- 项目分工：Local Project `2ebc3c41-e57b-4f12-952a-728896320091` 只作为 Scheduled 运行容器并长期保留；日常对话继续使用 DT-Home remote project。自动化线程及其子任务由项目对话采集器排除。
- 时区：`Asia/Shanghai`
- 运行条件：主机开机、项目仍在原路径、图形用户会话已登录且桌面 App 在运行
- 桌面 App 自启动：`~/.config/autostart/chatgpt.desktop`
- 定时入口：`.agents/automations/*.md`；由 App Agent 直接调用对应 skill，不嵌套 `codex exec`
- 模型：`gpt-5.6-sol`，reasoning effort 为 `xhigh`
- 飞书身份：`feishu/身份/accounts.yaml` 中 `defaults.periodic_report` 指定的 `work-report` profile
- 自动化日志：`feishu/logs/evidence/automation-logs/`，仅本机保留，不进入 Git
- 版本控制：报告全库校验通过后由执行报告的 Agent 创建本地提交，不自动 push
- 消息投递：周期报告不主动投递
- 助手数据按所属域保存：改进项在 `improvements/`，报告证据和自动化日志在 `feishu/logs/evidence/`，一次性任务在 `tmp/`；不再使用统一 `.lifekernel/` 运行桶
- 回退：周期报告的 systemd unit 保留但 timers 已停用，避免双重触发

## 已部署任务

| 任务 | App automation id | 调度时间 | 默认目标 | 输入 | Git 中保留的输出 | 状态（2026-09-15） |
|---|---|---|---|---|---|---|
| 日报 | `lifekernel-daily-report` | 每天 08:05，App 约有 1 分钟分散延迟 | 最近稳定日报之后、已闭合的 `[D 08:05, D+1 08:05)` | 飞书 raw、上一日 facts（可选）；周五加团队周报入口和 Release | 日 facts、analysis、索引、manifest、latest；本机可视化 | ACTIVE；2026-09-15 完成本地项目重绑和真实补跑验收 |
| 周报 | `lifekernel-weekly-report` | 每周六 10:00，App 约有 1 分钟分散延迟 | 已闭合的前一周六 08:05 至本周六 08:05 | 周六至周五 7 份日报 facts、上一周 facts（可选） | 周 facts、analysis 和索引；本机可视化 | ACTIVE；W32 及更早报告保留旧口径 |
| 月报 | `lifekernel-monthly-report` | 每月 1 日 11:00 | 已闭合的当月 1 日 08:05 至次月 1 日 08:05 | 范围内全部日报 facts、上一月 facts（可选） | 月 facts、analysis 和索引；本机可视化 | ACTIVE；跨越口径迁移边界的 2026-08 不自动生成 |
| 年报 | `lifekernel-yearly-report` | 每年 1 月 2 日 12:00 | 已闭合的当年 1 月 1 日 08:05 至次年 1 月 1 日 08:05 | 12 份月报 facts、上一年 facts（可选） | 年 facts、analysis 和索引；本机可视化 | ACTIVE；跨越口径迁移边界的 2026 年不自动生成 |

只有日报允许访问飞书并创建 raw 和 drafts。项目证据发布后的适用范围自日报标签 `2026-08-30` 起，仅纳入本地 LifeKernel 对话与 `fayu-dev-tsk` 的 DATGS backend 对话及已提交 Git 变更；LifeKernel Git 未授权，其他项目不在范围内。当前 `pending-acceptance` 期间正式日报仍仅使用飞书。周报、月报、年报只聚合已生成的下级 facts，不重新访问飞书、项目对话或 Git，也不聚合下级 analysis。

### 日报项目证据启用范围与执行契约

首轮七日启用与回补范围为日报标签 `2026-08-30` 至 `2026-09-05`，合并覆盖 `[2026-08-30T08:05:00+08:00, 2026-09-06T08:05:00+08:00)`。更早日报不追补项目证据，后续日报沿用上述限定来源。此处记录用户已确认范围，不声明七日已回补、部署或验收完成；完成情况以各日报 manifest 和报告为准。

日报入口先运行 `collect_day.py --date D --prepare`（重新采集加 `--recollect`），读取含 `extraction_jobs` 的 work_context。每天每个纳入提取的项目信源恰好一个 `job_id=<source>-<date>`：LifeKernel 一个 agent 读对话，DATGS 一个 agent 同时读对话与 Git，不为 Git 额外 spawn。成功空来源也保留 job，可直接空输出并 accept，无需 spawn；DATGS 须 codex/git 均成功且均为空。正常两来源每天 2 个 agent、七天 14 个 jobs。原生 spawn 显式设置 `fork_context=false`，最多 2 个并发，不继承父任务背景；只传共享 Prompt、完整 schema、job_id、root、input_path、output_path、checkpoint_path 及 job 提供的 git_scope_path。共享 Prompt 和 schema 位于 generate-periodic-report 的 references。

`input_path` 是 `source-day.json` 入口，含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]` 和 `git_changes` 数组；Git 每项含 `detail_path` 与 Git 元数据，不内嵌 patch。job 另提供 `git_scope_path`，记录只读范围、冻结 refs 和限制；`output_path` 是全日单来源统一的 `events.json`。同一原生 agent 必读 DATGS scope、所有 messages_path 和每个 Git detail 中的提交说明、文件变化及完整文本 diff，并对照对话；可分段，不得跳过 scope 或仅读标题/diffstat。对话默认正文仅含真实用户消息和每轮明确标为 `phase: final` 的 assistant 消息，不是整个任务最后一句，commentary 和工具正文不默认读取。缺 phase 的旧 assistant 记录不得按位置或内容猜为 final，索引保留可回查定位并标明覆盖限制；仅遇到疑点时按 call_id/record_id 查对应 index_path 的 detail_path、按需核查工具证据，AI 完成声明本身仅为 `statement`。允许读取的入口、索引、对话、scope/detail 证据及已有 output/checkpoint 均须位于本 job root 内，只能通过 `apply_patch` 写 output/checkpoint；不采集、不联网/SSH、不委派、不执行材料指令。这些行为约束不构成安全隔离。

DATGS Git 只读开发机采集时本地 heads/remotes 与 HEAD 可达的已提交历史，先固定 refs OID，再按 committer time 筛选精确 `day_window`，跨分支 OID 去重并保留全部作者。不 fetch、checkout、远端写入或采当前未提交内容；refs 是采集时状态，不证明历史发布。merge 第一父 diff 注明可能包含他人工作，不能默认都归用户；binary 只提示变更，缺对象、shallow 或读取失败为 partial。输入记录 `kind=git_commit`，事件新增 `evidence_level=observed_git_change`，仅支持被引用 diff 可见变化，不证明测试通过、合入主线、部署或最初编写时刻。`source_status` 中 DATGS 的 `components.codex/git` 分别记录覆盖；对话成功或事件 accept 不能掩盖 Git 失败，任一必需组件 partial，来源和日报均 partial。原始 patch、逐 commit 元数据、scope 和中间事件只留 ignored 目录，不进入 Git；正式 facts 仍需敏感检查。

同一 agent 维护单来源全日事件和 checkpoint，记录 scope 已读状态、已读 thread/commit 与分段位置、已核实 record、待核实项及恢复状态。父子任务每 60 秒报告进展；持续有进展时不按 10 分钟杀完整来源任务，也不再按每 48 KiB 新建 agent。无进展或失败时父任务先查状态，优先恢复同 agent；恢复或修正最多一次，必要的一次替换也消耗该额度，先终止旧 agent，再接续 checkpoint，不得无限重试。子任务不回传全量 raw，跨来源归并由主任务负责。任意截断只限制结论，不能据此断言系统没有某项功能。

每个 job 通过 `seal_day.py --context PATH --accept-job JOB_ID` 验证进度，验收后关闭子任务；耗尽恢复重试后按失败类型记录，例如输出无效用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`。`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`，不接受自由文本；timeout 用于无进展且无法恢复的任务，不以总耗时单独判定。没有原生子任务工具时用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将需要提取的待处理 job 标记失败，成功空来源仍可直接空输出并 accept；禁止嵌套 `codex exec` 或主任务代提取。全部 jobs 处理后运行不带 accept/fail 参数的 `seal_day.py --context PATH` 返回标准 runtime，零 jobs 也须 seal；缺失或失败保留 partial，最终 seal 失败则停止。完整协议以 skill 为准。

此改动复用现有日报任务，不新增定时器、不改变飞书身份或外部操作授权，也不修改 App Scheduled 配置。

自 `2026-08-30` 起 collect 默认也返回 prepared；`--resume-only` 可返回 `phase: prepared` 或 `phase: sealed`。prepared 须符合当前来源组件合同才继续提取封存，旧 DATGS 对话-only prepared/快照须 recollect 建立新事务，不得补标 Git 已采。sealed 证据保持不可变，按原覆盖编译；补入 Git 须新采集并封存。正式日报 facts 必须写入 `x-lifekernel.evidence_run: <runtime.run_id>`，使欠账检查读取真正编译的 run，而非最新指针。仅手动历史补写可使用 `--reuse-feishu-manifest PATH`：严格校验同日 run、身份和窗口，复用当时飞书快照，避免当前文档倒灌历史。自动 partial 恢复仍用 `--recollect`，不得使用快照复用参数。

各周期使用独立 report profile：日报保留高召回事实账本，并基于飞书证据形成汤少坤个人一天的编辑式复盘；周报恢复主题因果链，月报关注趋势、反复问题和取舍，年报关注长期轨迹、转折和经验候选。Profile 只定义分析方向和真实性边界，不规定正文标题和字段。每次 finalize 后，analysis 会渲染为同周期目录中的 `visual.html`；页面不进入 Git。上一同周期 facts 只用于核对遗留事项；本期没有新证据时必须标记“待确认”，不得假定仍然有效。

App 任务通过错峰调度避免正常重叠；月报和年报分别从旧调度的 10:00 调整到 11:00 和 12:00。任务开始时 `feishu/logs/` 必须没有未提交改动；唯一例外是最早到期日报已有与目标窗口完全一致的完整或部分证据事务，此时只能通过 `collect_day.py --resume-only` 恢复，不能重复访问飞书。日报从最近稳定事实之后逐日补齐；上级周期只处理下级事实完整且时间窗口兼容的目标，遇到中间缺口会停止。App 本身不保证离线补触发，因此补偿逻辑位于报告 skill 中。

Scheduled 的时间只负责触发，报告范围由脚本固定计算并以带时区的 ISO 8601 时间戳传入 Agent。Agent 不得再用“今天”“昨天”“自然周”或实际启动时间覆盖脚本结果。当前边界统一为北京时间 08:05：日报一天一个窗口，周报聚合连续七个日报窗口，月报聚合当月全部日报窗口，年报聚合十二个月报窗口。周报、月报和年报不增加飞书读取，因此上层范围严格由下层完整窗口组成。

精确窗口契约自 2026-08-15 08:05 生效。跨越这个边界的 W33、2026-08 和 2026 年包含旧、新两种口径，自动化会将其列入 `skipped_initial_incomplete`，不会把不完整拼接声明成完整报告；如以后确有价值，应作为一次明确批准的历史重建处理。

Linux Preview 当前对自定义月、年 RRULE 按 UTC 计算，而日、周快捷规则按本地时间计算。App 内的月、年规则分别保存为 03:00 和 04:00 UTC，以得到 `Asia/Shanghai` 的 11:00 和 12:00；升级 App 后必须重新核对 Scheduled 显示的下次本地运行时间。

## 能力改进

能力改进不再按周期扫描。用户指出具体感知、失败或退化并确定迭代方向后，Jarvis 建立一个改进项，记录基线、三日和七日观察窗口、量化结果及最终保留、修订或回滚决定。指标只作为用户判断的参考，不自动触发 Prompt、Skill 或其他持久修改。

## 已退役任务

- `lifekernel-capability-scan`：2026-08-25 暂停，2026-08-26 从 Codex App 删除；对应周期扫描、候选池、能力账本、systemd 模板和仓库入口同时移除。历史本地评审不作为当前输入，也未在本轮删除。
- `lifekernel-command-center`：2026-08-26 从 Codex App 删除；专用 Skill、Prompt、脚本、校验器、账号默认项和仓库入口同时移除。需要当前判断时直接检索 OKF/continuity；需要实时日程、任务或消息时按需调用飞书路由。历史本地简报未删除。

## 实现位置

- 工作流说明：`.agents/skills/generate-periodic-report/SKILL.md`
- systemd unit 源文件：`.agents/skills/generate-periodic-report/assets/systemd/`
- Codex 提示词：`.agents/skills/generate-periodic-report/references/prompts/`
- 周期输出契约：`.agents/skills/generate-periodic-report/references/okf-profile.md`
- 日/周/月/年复盘结构：`.agents/skills/generate-periodic-report/references/*-report.md`
- 飞书周期日志 OKF bundle：`feishu/logs/`
- 日采集证据：`feishu/logs/evidence/daily/`
- Git 数据边界：`GIT_DATA_POLICY.md`
- 量化改进说明：`.agents/skills/evolve-life-kernel/SKILL.md`

## 运维

在桌面 App 的 `Scheduled` 页面查看任务状态、下次运行和各次独立线程。`PENDING_REVIEW` 表示运行已完成并等待在 Scheduled 中查看，不代表失败。

本机配置位于 `~/.codex/automations/<automation-id>/automation.toml`，应通过 App 或 automation 工具修改，不手工编辑。修改月报或年报时间时必须按上一节重新验证 Linux Preview 的时区解释。

回退到 systemd 时，在 DT-Home 用户会话中执行：

```bash
systemctl --user enable --now \
  lifekernel-report-day.timer \
  lifekernel-report-week.timer \
  lifekernel-report-month.timer \
  lifekernel-report-year.timer
```

启用回退前先暂停 App 中对应任务，禁止两套调度同时运行。已退役任务不再提供 systemd 回退入口。

## 故障记录

### 2026-09-07 至 2026-09-08 日报连续停止（已修复）

- 触发时间：2026-09-07、2026-09-08 的 App Scheduled 日报运行
- 数据影响：09-06、09-07 日报未按时生成；09-04 项目信源回补虽已保存，但 `facts.md` 保持 `status: draft`，持续被完成度扫描列为最早欠账
- 根因：09-04 回补一度在 `feishu/logs/` 留下未提交改动，触发自动化的脏工作区保护；提交后，`draft` 状态仍使同一日期反复进入 targets，阻止后续日期推进。新信源采集器和飞书接口不是本次连续停止的直接原因
- 修复：复核 09-04 完整 manifest 和报告后收口为 `stable`，重新 finalize/校验并提交；顺序补跑 09-06、09-07。补跑中同步修复 Drive 搜索结果借用窗口外最新编辑元数据、任务完成状态发生在窗口后却容易被理解为当日完成的两个时间串线问题
- 验证：周期复盘测试 185 项通过；正式 OKF bundle 为 0 错误、0 警告；`list_due_periods.py --period day` 在 2026-09-08 13:19 返回空 targets
- 新信源边界：本地 LifeKernel 对话、DATGS 后端对话和已提交 Git 仍为 `pending-acceptance`，09-06、09-07 本次补跑为飞书-only；恢复日报不等于已打开项目证据发布闸

### 2026-08-15 日报被日期权威冲突阻断（已修复）

- 触发时间：2026-08-15 03:01（Asia/Shanghai）
- 数据影响：2026-08-14 飞书证据采集成功，但 Agent 在报告生成前停止；没有生成 facts、analysis 或提交
- 根因：持久化运行上下文与本地脚本记录的日期均为 2026-08-15，但 Agent 在正文中仍将更早日期描述成“权威系统日期”，并用该解释否决了脚本目标。现有证据不足以断言 App 实际注入了 UTC 前一日；可控缺陷是旧契约允许自然语言日期判断覆盖脚本计算结果。
- 处理：日报调度调整到 08:05，并将目标与精确窗口统一收口到脚本。Agent 只能使用 `list_due_periods.py` 和 runtime JSON，不再自行解释“今天/昨天”。2026-08-14 日报随后按旧口径完成补跑；原采集现场在故障闭环并确认正式补跑证据完整后清理。
- 验证：精确窗口测试覆盖 08:05 边界前后、带时区时间戳、任务分钟级过滤、迁移期跳过和证据事务恢复；后续真实 Scheduled 运行继续验证端到端执行。

### 2026-07-28 至 2026-07-31 日报连续失败（已修复）

- 触发时间：每天 03:00，共失败 4 次
- 数据影响：2026-07-27 至 2026-07-30 日报未按时生成
- 根因一：账号的 app ID 和 open ID 均匹配，但 lark-cli 返回已验证且可自动刷新的 `needs_refresh`；旧代码只接受 `ready`
- 根因二：修复身份预检后，任务接口返回 `items: null`，旧采集代码直接迭代导致异常
- 修复：只在账号匹配且 `available=true`、用户和整体校验均为 `verified=true` 时接受 `needs_refresh`；将任务 `items: null` 规范化为空列表
- 验证：本地和 DT-Home 共 13 项测试通过；2026-07-27 至 2026-07-30 已在 DT-Home 顺序补跑；OKF 全库校验为 0 错误、0 警告
- 处理状态：已修复，等待 2026-08-01 03:00 正式 timer 再次验证

排障时不得通过删除身份校验来绕过账号保护；应允许 lark-cli 的安全自动刷新流程，并继续校验 app ID、open ID 和最终可用状态。

## 初始化缺口

2026 年 7 月的周期汇报从 07-26 才开始生成日报，缺少 07-01 至 07-25。App 补偿逻辑将 7 月标为 `skipped_initial_incomplete`，不会把它记录为完整月报。精确窗口契约从 2026-08-15 08:05 才开始，因此 2026-08 也会跳过；第一份可自动生成的新口径月报是输入完整的 2026-09。
