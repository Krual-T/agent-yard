---
name: periodic-review
description: "陪伴并维护 LifeKernel 日、周、月、年的周期性复盘：恢复经历、形成理解，按本人意图展开交流并沉淀报告。用于每晚23:30准备材料并飞书通知、开始或继续复盘、聊完后成稿，以及周期聚合、回补和质量改造；跨对话从 S3 状态和 Wiki 本人补充恢复待聊进度。"
---

# 周期性复盘

## 项目证据发布状态

来源配置 `references/project-dialogue-sources.json` 是发布状态的唯一入口。`rollout_status: active` 时，日报标签自 `enabled_from` 起自动采集本地 LifeKernel 对话、开发机 DATGS 后端对话与 Git，以及 DARPA 前后端 Git，并保留飞书来源；非 `active` 时正式自动化只使用飞书。`git.enabled: true` 指定必需的 Git 组件；DARPA 两来源设置 `codex.enabled: false`，只采仓库变更，不扫描其 Codex 会话。LifeKernel Git 不在范围内。用户已明确授权的信源由助手完成真实采集、提取、归因及复盘接入检查后发布，不再等待用户重复批准或以历史补写未完无限延期；技术检查、体验反馈与本人收尾的责任见[晚间交互流程](references/evening-review.md)。定时任务只消费配置，不自行启用来源或修改 App 定时。来源已启用不等于历史报告已补入，完成度以日报绑定的 sealed manifest 和欠账扫描为准。

手动历史补写可以通过 `--dialogue-snapshot` 使用已采集的项目证据，并通过 `--reuse-feishu-manifest` 复用同日、同身份、同窗口的飞书快照。其生成的正式目录内 prepared 事务可由后续自动化正常恢复；恢复不重新采集，也不改写原始快照。更早报告和其他项目不扩入范围。

将飞书、限定项目对话及 DATGS 后端、DARPA 前后端已提交 Git 变更的可见材料编译为 OKF v0.2 事实和复盘。日报以汤少坤个人一天为中心；上级周期再按各自时间尺度聚合。各来源只能证明其覆盖范围内的事件和记录，不代表完整生活、实际工时、精力或重要性。

## 不变量

1. 正式报告与本人复盘全文归 `wiki/logs/`；日证据归档到 RustFS 的 `data/daily_log/YYYY/MM/DD/runs/<run_id>/`，sealed run 不可变且不参与 OKF 概念发现。run manifest、latest、archive 和 review 状态保存在 S3，不进入 Git、不留常驻本地副本；采集暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，上传核验成功后清理。详细规则见[存储入口](../../../scripts/rustfs/README.md#本地工作材料与清理)。
2. 每个周期使用独立目录，先写 `<period>/facts.md`，再写只链接该事实文件的 `<period>/analysis.md`；正文结构自由组织，最终在同目录生成 `<period>/visual.html`。
3. 日事实读取当日 draft，必要时回查同一 run 的 raw；工作周和月事实读取日报事实；年事实读取月度事实。
4. 禁止将下级 analysis 作为上级输入，避免总结观点继续被总结。
5. 每条影响状态、结果、风险或待跟进的事实都必须用 CommonMark 内联链接指向对应 `sources[].resource`。
6. 不按消息数量推断投入时间或事项重要性，不把参与者陈述提升为独立验证结论。
7. 上级事实必须保留重要状态转换、决定、产出和未闭环事项；不得为缩短篇幅合并彼此独立的行动或结果。
8. 若存在上一同周期稳定事实，将其作为可选期初基线。日事实只记录本日有新证据的遗留状态变化；已完成、已放弃及无变化事项保留在历史事实中，按需回查。周、月、年按各自 profile 核对跨周期遗留事项。
9. 输出使用 `x-lifekernel.profile: periodic-review/v2`，完成后运行 finalize 和全库校验。
10. 自动运行只有全库校验通过后才能创建本地 Git 提交；只提交本次报告事务，不 push 或改写历史。
11. 正文引用统一使用 CommonMark 内联链接，例如 `[来源](s3://lifekernel/data/...)`、`[事实](facts.md)`；禁止使用非 CommonMark 的脚注语法 `[^id]`。链接目标与 frontmatter 的 `sources[].resource` 完全相同：已归档证据用 S3 URI，Wiki 正文及未归档材料用相对路径。
12. 内容 profile 约束每个周期要回答的问题，不规定标题、顺序、栏目数量或逐项字段；不要为了满足模板保留空栏目或重复事实。
13. 每个周期使用 `Asia/Shanghai` 下精确到秒的半开窗口 `[start, end)`。Scheduled 只负责在窗口闭合后触发，实际启动抖动和 Agent 对“今天、昨天、上周”的理解不得改变窗口。
14. 2026-08-15 至 2026-10-01 日报标签沿用 `[D 08:05, D+1 08:05)`；2026-10-02 为 `[10-02 08:05, 10-02 23:30)` 过渡窗，此后为 `[D-1 23:30, D 23:30)`。周、月、年按既有日标签无缝拼接，具体范围由脚本计算，不按整24小时天数反推输入数量，也不额外补采边缘。
15. 常规测试通过是实现过程的默认卫生，不构成独立事实、成果或复盘主线；通过数量、通过率和“全部通过”只留在证据与内部验收，不写入日、周、月、年报告。只有测试失败、回归或环境异常会实质改变事项状态、否定完成判断或形成阻塞时，才记录异常及其影响。

## 周期路由

始终完整读取 [OKF 输出契约](references/okf-profile.md)，再只读取目标周期的内容 profile：

- 日：读取 [day-report.md](references/day-report.md)。基于飞书、限定项目对话与已配置仓库的 Git 证据形成汤少坤个人一天的编辑式复盘。
- 周：读取 [week-report.md](references/week-report.md)。覆盖周六至周五标签的七份日报，回答各主题如何推进及为何得到当前结果。
- 月：读取 [month-report.md](references/month-report.md)。聚合当月全部日标签的窗口，回答状态变化、反复模式和取舍。
- 年：读取 [year-report.md](references/year-report.md)。聚合十二个月度事实，回答目标轨迹、转折、能力和经验候选。

复盘涉及项目能力或工作成果变化时，同时读取[变化与效果的写法](../write/ai-writing-rules/references/change-narratives.md)：按职责或能力组织主题，保留具体变化、关键机制及其带来的能力，并区分初衷、实现状态与实际观察结果。将这些信息写入对应周期的因果叙述；来源范围、个人归因和常规测试记录的处理仍遵循本 Skill，生活经历与个人感受按本人原意表达。

Scheduled 与覆盖窗口分离：日报从2026-10-02起每天23:30准备材料；周报每周六10:00、月报每月1日11:00、年报1月2日12:00的触发时间保持。窗口由 `report_common.py` 拼接完整下级日标签计算；上级周期遇到尚待本人复盘的日报时报告依赖未齐，不代写或跳过日期冒充完整覆盖。

## 晚间个人复盘与跨对话续聊

日报标签自2026-10-02起采用“准备材料 → 飞书通知本人 → 对话 → 成稿”。定时阶段执行 [每晚复盘入口](../../automations/report-day.md)；用户说“开始今天的复盘”“继续复盘”或要求收尾成稿时，读取 [晚间交互流程](references/evening-review.md)，从 `daily_review.py plan/show` 恢复。本流程优先于下面历史自动成稿和补跑说明：等待用户是正常状态，不得超时成稿，也不阻塞新日准备。

本人已明确授权每天材料准备完成后向自己的飞书发通知：按官方 `lark-suite` 入口读取 `lark-shared`、`lark-im` 指南，使用同一 `work-report` 应用 bot，收件人为身份注册表中的本人。`daily_review.py notify` 固定文案、身份和每日幂等键并保存回执。此授权不扩展到向他人、群聊或发送报告正文；其他外部写操作仍按原授权边界执行。

## 日模式

默认采集最近一个已经闭合的日报窗口。例如 `2026-08-16` 日报覆盖 `[2026-08-16T08:05:00+08:00, 2026-08-17T08:05:00+08:00)`：

```bash
uv run .agents/skills/periodic-review/scripts/collect_day.py --prepare
```

指定周期标签回补；精确时间仍由窗口契约计算，调用者不能临时改写：

```bash
uv run .agents/skills/periodic-review/scripts/collect_day.py --date 2026-08-30 --prepare
```

自动采集从 `feishu/身份/accounts.yaml` 的 `defaults.periodic_report` 解析唯一允许的 profile 和 user 身份（当前为 `work-report`），不得依赖 lark-cli 当前激活账号。显式指定的 profile 必须与该身份一致；任一必需任务接口失败时，保留已取得的数据并在 manifest 标为 partial，不能以空列表替代失败。

prepare 返回 `phase: prepared`、含 `extraction_jobs` 的 `work_context` JSON，尚不是报告编译 runtime。日报标签自 `2026-08-30` 起，即使省略 `--prepare`，collect 也默认返回 prepared；调用方必须检查 phase，不能假定 collect 成功即已封存。重新采集使用 `collect_day.py --date D --prepare --recollect`。按以下流程完成提取和封存：

上下文目标默认以192KiB保守byte/token上界规划：必读96KiB，Prompt/schema16KiB、定点回查24KiB、输出24KiB、推理32KiB。这是工作预算，不代表宿主实际token计数；还须扣除系统指令和工具包装。宿主更小或上下文已占用时，在新prepare通过`--project-input-bytes N`降低必读预算，不在读到一半才拆，也不修改冻结计划。长线程/单条diff的后续片缺少完整上下文时先保留局部证据与不确定性，不能补造整条结论；父任务在事件合并阶段恢复跨片时间线。

1. 先规划上下文，再提取：prepare按必读材料体量生成source-plan.json及有界jobs，对话与Git分开。对话优先线程/消息边界，Git优先提交/文件/hunk边界；超大单条消息或diff以连续text_range拆分，不丢原文。小型单组件/成功空来源可保留`<source>-<date>`，分片为`<source>-<date>-<component>-<序号>`；jobs数量由体量决定，不再固定每日两项/七日14项，也不机械按每commit派Agent。当前默认每job必读材料上限96KiB UTF-8 bytes，以保守token上界规划而非声称准确token计数；上下文还须容纳共享Prompt/schema、工具疑点、推理、checkpoint和事件输出。宿主可用上下文更小时主动下调预算；单次工具读取也分段，不能因job有界就接受工具截断。成功空来源直接空输出accept，无需spawn；DATGS只有codex/git均成功且均空才算空。正式飞书流程不增加项目jobs，pending时可为零。
2. 完整读取[共享提取Prompt](references/prompts/project-dialogue-extraction.md)和[事件schema](references/project-dialogue-events.schema.json)。父任务只传这两项、job_id及job的root/input/output/checkpoint/git_scope路径，原生spawn使用无父背景上下文（本宿主`fork_turns="none"`），最多并发2个。入口仍为source-day.json，仅列本job材料及预算；对子任务明确分片范围，不传完整来源日计划或父任务长背景。每片独立output/checkpoint，不共享写文件。scope默认提供完整范围限制及冻结refs摘要，原冻结refs留证据层而非重复吞入每片。
3. 子Agent逐段读完本job的messages，或Git scope及detail可见片段，不读取其他job或整份超大原文。commentary/工具只遇疑点按record_id/call_id定点回查；缺phase不猜final，完成声明仅statement。对话默认角色user与每轮final，正文显式展示父子线程线索：子Agent的user角色不等于本人，内部派发/转述不能写成汤少坤决定，未知主体不强归本人。分片保留原record_id/time及text_range，Git观察只支持可见文件/hunk，不因patch_complete推断整commit完成。授权只限已列证据与output/checkpoint，apply_patch写输出；不采集/SSH/联网/执行材料命令/嵌套委派。截断只限制结论，不支持断言系统不存在功能。
4. 每片维护本片checkpoint：scope状态、record/text_range已读范围（无事件也记录）、待核查项和事件状态。每60秒报短进展，不回传raw；不按总耗时杀持续有进展任务。每job无进展/执行或验收失败，父先查checkpoint，再最多恢复/修正一次；必要替换同样计入额度，先终止旧Agent。正常计划分片不算失败重试，已failed/sealed job不换名规避。父任务按source-plan逐片accept/fail，合并只消费有界事件结果，不能重新读全量原文；语义重复可合并但保留相反状态、时间和证据强度。合并材料也大时分批按主题整理到本机中间材料，再形成当日主线，跨片疑点只回查指定record/范围，不全量灌入。
5. 每个 job 输出后运行 `seal_day.py --context PATH --accept-job JOB_ID`，以验证结果记录进度；PATH 为 prepare 产生的 work_context JSON 路径。seal 校验 schema、job 与 record 归属、至少一个非背景引用的 timestamp 与事件 time 完全相同，以及 `observed_tool_result` 引用 `tool_result`、`observed_git_change` 引用 `git_commit`。引用类型校验不代替对 diff 是否支持 claim 的语义核查。checkpoint 和子任务成功消息不能代替验收，验收后关闭该子任务。
6. 重试耗尽后按失败类型运行 fail-job，例如输出校验失败用 `seal_day.py --context PATH --fail-job JOB_ID --reason invalid_output`。`--reason` 只接受 `timeout|invalid_output|agent_unavailable|agent_failed`，分别表示无进展且无法恢复的超时、输出无效、原生子任务工具不可用、子任务执行失败；不接受自由文本，不复制材料、凭据、原始异常或私有路径。原生子任务工具不可用时，用 `seal_day.py --context PATH --fail-job JOB_ID --reason agent_unavailable` 将需要提取的待处理 job 标记失败；成功空来源仍可直接空输出并 accept。不得改用嵌套 `codex exec` 或主任务代提取来伪装完整覆盖。
7. 所有job均验收或失败后运行最终seal。封存先核对source-plan的jobs清单、预算与每条必读原文连续范围无遗漏/重复；结构覆盖不代替子Agent读完及语义核查。某片失败使对应组件、来源及整日partial，成功片仍可用，不把失败当空。DATGS分别记录codex/git采集与提取覆盖，对话成功不能掩盖Git失败。即使零job也seal；seal失败停止，不自行拼runtime。

读取最终 sealed runtime 的 `run_id`、`manifest`、全部 `draft_sources`、可选 `baseline`、`facts_output` 和 `analysis_output`。新流程和旧日期 schema 2 分支的已封存 runtime 均返回 `phase: sealed`，并提供 `run_id`。日报正式 facts 的 `x-lifekernel.evidence_run` 必须原样写入 `runtime.run_id`，使欠账检查关联真正编译的 run；不得从 latest 指针推定或沿用历史 facts 的 run_id。证据不足时只回查同一 run 的 raw。周五采集还必须将团队周报入口和 Release 快照转换为 draft；缺失或内容不足写入覆盖缺口。

每次 seal 成功后运行 `uv run scripts/archive_daily.py YYYY-MM-DD`，按正式 facts、review 和 latest 的实际引用归档 sealed run，将原 manifest、latest 和独立的 `archive.json` 回执持久化到 S3。核验回执及远端对象后，连本地 manifest 一并清理。随后用 `collect_day.py --date YYYY-MM-DD --resume-only` 重新取得编译 runtime；已准备的复盘使用 `daily_review.py show`。两者将成功归档的 draft 映射成 S3 URI，不能继续读取归档前 runtime 中已释放的本地路径。归档失败保留 tmp 现场并报告，不把存储失败写成采集 partial，不改变复盘状态。旧 sealed manifest 内的路径由读取入口映射，禁止为了搬家改写 manifest。旧 prepared 迁入 tmp 时保留一次性原路径链接，使冻结原文与字节预算有效，正常 seal 后清链接；尚未完成的分片不上传为 sealed 证据。

晚间准备按 `seal → archive → 取得 S3 runtime → 写 tmp brief → ready → notify` 执行。正式 `wiki/logs/` 的 `ready` 只接受已归档 run，上传提要、保存 S3 review 状态并清理 tmp 后才允许通知；它不代替 `archive_daily.py`。同机工作树共用主工作区 `tmp/periodic-review/locks/` 下的日锁，不提供多设备并发协调。

读取 S3 来源使用 `uv run scripts/object_store.py read 's3://...'`，内容经 stdout 直接进入当前阅读上下文；不为日常回查恢复整个 run 或创建持久缓存。draft 内的 raw/records 相对链接，以该 draft 的 S3 路径为基址解析，保留同一 run 范围并只取实际需要的文件。`show` 和全库校验批量读取对象元数据，缺对象或存储故障时保留状态并报告。新采集把日根已有归档补充、所选历史 run 内的补充和 tmp 日根中的新增稿冻结到新事务的 `supplements/`；显式 reused run 优先于 latest，同名本地新稿优先于归档。其他旧 run 不混入，旧归档保持原样。

`evidence_markdown` 对 `git_commit` 只在事件旁放原始 Git 记录相对链接（`../records/...json`），不重复嵌入完整 patch；原文留在 ignored 目录，主编译读取事件、必要时才沿链接回查。对话记录仍保留原有引用片段。

仅手动历史补写可用 `collect_day.py --date D --prepare --reuse-feishu-manifest PATH` 复用当时飞书快照。PATH 必须指向同日 run 的 manifest，且身份和精确窗口严格匹配；校验失败即停止，不回退到重新读取当前文档，避免把现在的文档内容倒灌历史。此参数不用于 partial 自动恢复；自动修复仍用 `--recollect`。复用来源 manifest 不改变新编译产物的绑定：evidence_run 取最终 seal 返回的 run_id。

项目证据的起始日报标签为 `2026-08-30`。来源为本地 LifeKernel 对话、`fayu-dev-tsk` 的 DATGS backend 对话及 Git，以及该开发机 `/home/tsk/projects/darpa_fullstack` 和其独立后端仓库 `darpa_backend` 的 Git。DARPA 两个仓库由本人于 2026-10-18 授权接入；不新增 DARPA Codex 会话或 LifeKernel Git。首轮七日范围仍为 `2026-08-30` 至 `2026-09-05`，这是历史回补范围，不代表已完成验收。已封存证据不改写，旧日报是否包含新增来源按绑定的 manifest 判断，补入需建立新事务。更早日报不追补项目证据；其他扩源须另行确认。采集由主流程负责，子任务仅做离线提取。共享 Prompt 是行为约束，不提供安全隔离保证。

Git 只读各配置仓库采集时本地 `refs/heads/*`、`refs/remotes/*`、入口 `HEAD` 和该仓库全部已登记 worktree 的 HEAD 可达的已提交历史，包含游离 HEAD。先固定这些 OID，再按 committer time 精确筛选 `day_window` 的 `[start, end)`，同一仓库跨分支与工作树按 commit OID 去重；前后端分别采集。保留全部作者及 author/committer 元数据，不默认归因给汤少坤。refs 与工作树登记只代表采集时状态，不证明历史分支归属或发布；不 fetch、checkout 或远端写入，不读取当前未提交内容，也不把它倒灌历史。独立 clone、已删除工作树仅残留在 reflog 的提交不自动纳入。merge 使用第一父 diff，并注明可能包含他人工作；binary 仅记录变更提示，缺对象、shallow 或读取失败必须记为 partial。

Git 输入记录使用 `kind=git_commit`；事件 `evidence_level=observed_git_change` 仅支持被引用 diff 可见的变化，不证明测试通过、合入主线、部署或最初编写时刻。提交说明中的完成声明仍须区分于 diff 观察；Git 事件时间是 committer time。原始 patch、逐 commit 元数据、对话及中间事件保留在 ignored 证据/实验目录，不进入 Git；正式 facts 仍须检查敏感信息，不能照搬原始材料中的凭据。

用户主动提供、且希望进入某日复盘的可读原件，暂存到 `tmp/periodic-review/daily_log/YYYY/MM/DD/supplements/*.md`；日采集会把其中的 Markdown 文件追加到 `draft_sources`，成功归档后清理本地暂存。补充材料必须保留来源、时间和可靠性边界，不得把 AI 纪要或参与者陈述改写成独立验证事实。本人在复盘对话中的实质补充及时写入 Wiki draft `reflection.md`，按晚间流程保留真实会话与陈述时间，不另留本地 dialogue 作为交接依据。

## 工作周、月、年模式

```bash
uv run .agents/skills/periodic-review/scripts/prepare_period.py --period week
uv run .agents/skills/periodic-review/scripts/prepare_period.py --period month
uv run .agents/skills/periodic-review/scripts/prepare_period.py --period year
```

也可用 `--target` 指定 `YYYY-WNN`、`YYYY-MM` 或 `YYYY`。`inputs` 缺失或无效时必须先回补，不得绕过。可选 `baseline` 缺失不阻止生成，但必须在覆盖说明中披露无法核对跨周期遗留事项。

`prepare_period.py` 将本次聚合输入暂存到 `tmp/periodic-review/aggregation/<period>/<period_id>/<run_id>/inputs.json`。保留它返回的 `runtime.manifest`，finalize 时用 `--inputs` 原样传入；成功后只清理本次 inputs 和空目录，保留其他准备结果，不维护聚合 latest 指针。

按主题聚合时使用稳定主题含义，而不是只按标题字面匹配。事实时间线允许去除完全重复的状态播报，但必须保留：

- 状态发生变化的节点；
- 关键决定及理由；
- 独立产出、验证或失败；
- 负责人、期限和交接变化；
- 尚未闭环或从基线继承的事项。

## 完成与校验

```bash
uv run .agents/skills/periodic-review/scripts/finalize_period.py \
  --facts <facts_output> --analysis <analysis_output>
uv run .agents/skills/periodic-review/scripts/validate_bundle.py
```

上面的 finalize 命令适用于日报；周、月、年须传入本次 prepare 返回的 `runtime.manifest`：

```bash
uv run .agents/skills/periodic-review/scripts/finalize_period.py \
  --facts <facts_output> --analysis <analysis_output> --inputs <runtime.manifest>
```

`finalize_period.py` 会校验产物、重建索引、更新 `wiki/logs/log.md`，并将 analysis 确定性渲染为同一周期目录中的 `visual.html`。日报和周报各自拥有独立页面，不生成跨周期 HTML 总目录。HTML 是可重建的本机运行态，不进入 Git，不要手工维护。

手工重建全部历史可视化：

```bash
uv run .agents/skills/periodic-review/scripts/render_reports.py --all
```

渲染器不依赖固定章节：有二级标题时生成目录并按原文分区，没有二级标题时退化成完整正文。标题中明确出现风险、行动、结果或决定语义时只改变视觉标记，不重写或推断报告内容。

## Codex App 定时执行

Codex App 的定时任务本身已经是 Agent 运行。新日期日报按晚间流程准备、通知并等待本人，收尾后另行编写、校验和提交；历史日报及周月年按下方批量流程成稿。仅允许按日模式协议创建原生事件提取子任务；禁止调用 `run_codex_automation.sh`、嵌套 `codex exec` 或其他外部 Agent 入口。子任务不采集、不联网、不 SSH、不继续委派。复用原定时器和采集身份；除本人已授权的每日准备通知外，其他外部操作保留原授权边界。

周期目标必须由 `list_due_periods.py` 返回的 `now`、`targets` 和窗口契约决定。`targets` 是脚本对“窗口已经闭合”的最终判定；一旦周期出现在其中，后续 Agent 不得再根据 Automation 标头中的 `Last run`、提示里的相对日期、会话创建日期或自行推导的“运行日期”做第二次时间合法性判断。`Last run` 仅表示上一次执行时间，不是当前日期。若当前时间早于窗口 `end`，脚本本身不会把该周期列入 `targets`。

每次运行先检查 `wiki/logs/`，再列出应补周期：

```bash
git status --porcelain=v1 --untracked-files=all -- wiki/logs
uv run .agents/skills/periodic-review/scripts/list_due_periods.py --period <day|week|month|year>
```

通常要求报告正文范围干净；已有修改只有明确属于目标日已记录的本人补充或未完成成稿事务时才能恢复，不混入其他修改。tmp 采集事务和 S3 状态不属于 Git 提交范围。日报最早 target 已有与当前身份、日期和精确窗口匹配、尚未生成 facts/analysis 的 prepared 或 sealed 事务时，运行 `collect_day.py --date <target> --resume-only`；返回 `phase: prepared` 时还须匹配当前来源组件合同，才继续待处理来源 job 与 seal；旧 DATGS 对话-only prepared 缺少 Git 采集覆盖，必须以 `--recollect` 建立新事务，不能补标为 Git 已采。返回 `phase: sealed` 时按日模式完成归档、重新取得 S3 runtime，再用原覆盖边界编译；sealed 证据保持不可变，若需补入 Git，应新建采集事务。sealed 证据可以是 complete 或 partial。续跑不重新访问飞书；未知 phase、校验失败或归属不明的正文修改须保持现场并停止相关写作。

新日期日报的准备状态保存在 S3，本人补充与成稿按晚间入口进入 Wiki 和 Git，不为等待聊天创建元数据提交。历史日报和周/月/年按时间升序逐个处理 `targets`，每个目标完成以下步骤：

1. 日模式运行 `collect_day.py --date <target> --prepare`，按日模式完成单日单来源提取、最终 seal、归档并重新取得 S3 runtime；修复已发布 partial 时加 `--recollect`。其他模式运行 `prepare_period.py --period <period> --target <target>`。
2. 完整读取命令返回的 runtime JSON、`references/okf-profile.md`、对应内容 profile 和 `references/prompts/<period>.md`，在当前 Agent 中生成产物。
3. 运行 finalize 和全库校验；周、月、年 finalize 传入 `--inputs <runtime.manifest>`，只清理本次 prepare 的 inputs 和空目录，保留其他准备结果。校验失败时停止，不处理后续目标。
4. 按周期 prompt 只暂存本次 `wiki/logs/` 正文和生成导航并创建本地提交；提交后再次确认该范围干净，再处理下一个目标。run manifest、latest、archive、review 状态均由 S3 持久化，不加入 Git。

日报补跑覆盖已启动序列中的缺失和 partial，不只从最新完整日报的次日开始。partial 可以如实发布为 draft，并在提交后继续处理后续日期；它仍是欠账，下一次运行必须重新列入 targets。已发布 partial 的修复应重新采集，`--resume-only` 仅用于尚未发布产物的证据事务；不得把旧 partial 证据重复编译当作恢复完整覆盖。

`blocked` 表示从该周期起缺少完整下级事实。可以先完成它之前的 `targets`，随后必须报告阻塞并停止，不得跨越缺口。`skipped_initial_incomplete` 记录自动化启用前的初始化残缺周期，以及横跨 2026-08-15 新旧窗口契约、无法诚实声明精确覆盖的迁移周期。若 `targets` 为空，不修改仓库；报告当前无到期周期以及可能的 `blocked`。

## 旧调度回退入口

### 手动七日补写的只读快照

为避免对GB级会话库逐日重复扫描，手动补写可用scripts/prepare_dialogue_backfill.py的start/end/output参数冻结快照。确认范围仅2026-08-30至09-05；collect_day.py通过dialogue-snapshot及reuse-feishu-manifest复用同日身份/窗口匹配证据，在新事务按体量规划组件分片。旧无预算prepared或对话-only快照不满足新提取/Git合同，保留现场并建立新事务，不改sealed。原始patch、refs、元数据、checkpoint、分片及对话均不提交Git。jobs数量由实际预算决定，不再固定14项；逐片验收后核对来源覆盖，成功空片直接accept。采集或结构覆盖通过不等于完整日报语义验收与发布。

以下脚本保留给 systemd 回退和人工排障，不用于 Codex App 定时任务：

```bash
.agents/skills/periodic-review/scripts/run_codex_automation.sh day
.agents/skills/periodic-review/scripts/run_codex_automation.sh week
.agents/skills/periodic-review/scripts/run_codex_automation.sh month
.agents/skills/periodic-review/scripts/run_codex_automation.sh year
```

自动入口串行执行并要求 `wiki/logs/` 起始状态干净。旧周报的最终事实、分析和简报已迁入 `wiki/logs/weeks/`；原 `周报/` 的本机 raw/drafts 等历史证据已归档到 `data/legacy/weekly_log/`，标记为 legacy，自动流程不改写它。归档位置与回查边界见 [Wiki 数据策略](../../../wiki/decisions/lifekernel-data-placement.md#2026-年-10-月-19-日旧周报证据标记为-legacy)。
