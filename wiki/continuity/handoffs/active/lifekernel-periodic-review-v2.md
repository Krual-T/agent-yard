---
type: Continuity Handoff
title: LifeKernel 周期复盘 v2 改造
description: 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界
tags: [continuity, lifekernel, periodic-report]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-14T15:34:00+08:00
sources:
  - id: september-monthly-value-feedback
    resource: conversation://lifekernel/2026-10-02-monthly-report-value-feedback
    author: human:tang-shaokun
  - id: periodic-object-title-link-preference
    resource: conversation://lifekernel/2026-09-14-periodic-object-title-links
    author: human:tang-shaokun
  - id: daily-report-writing-rules-feedback
    resource: conversation://lifekernel/2026-09-14-daily-report-writing-rules
    author: human:tang-shaokun
  - id: daily-report-automation-prompt
    resource: ../../../../.agents/automations/report-day.md
    author: process:jarvis
  - id: routine-test-reporting-preference
    resource: conversation://lifekernel/2026-09-08-routine-test-reporting-preference
    author: human:tang-shaokun
  - id: project-source-observation-request
    resource: conversation://lifekernel/2026-09-08-project-source-observation
    author: human:tang-shaokun
  - id: datgs-git-source-correction
    resource: conversation://lifekernel/2026-09-06-datgs-git-source-correction
    author: human:tang-shaokun
  - id: project-dialogue-implementation-authorization
    resource: conversation://lifekernel/2026-09-06-project-dialogue-implementation
    author: human:tang-shaokun
  - id: project-dialogue-source-contract
    resource: ../../../../.agents/skills/generate-periodic-report/references/project-dialogue-sources.json
    author: process:jarvis
  - id: datgs-git-reader
    resource: ../../../../.agents/skills/generate-periodic-report/scripts/git_records.py
    author: process:jarvis
  - id: non-dsh-review-fix-authorization
    resource: conversation://lifekernel/2026-09-06-non-dsh-review-fixes
    author: human:tang-shaokun
  - id: periodic-regression-tests
    resource: ../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py
    author: process:jarvis
  - id: report-skill
    resource: ../../../../.agents/skills/generate-periodic-report/SKILL.md
    author: system:lifekernel
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: system:lifekernel
  - id: day-profile
    resource: ../../../../.agents/skills/generate-periodic-report/references/day-report.md
    author: process:codex
  - id: august-18-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/facts.md
    author: process:lifekernel-report
  - id: august-18-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md
    author: process:lifekernel-report
  - id: codex-chat-source-question
    resource: conversation://lifekernel/2026-08-13-codex-chat-review-source
    author: human:tang-shaokun
  - id: project-development-sources-request
    resource: conversation://lifekernel/2026-08-14-project-development-sources
    author: human:tang-shaokun
  - id: project-development-sources-task
    resource: feishu-task://fac4cd4f-3805-43d5-bf3a-f370cfb52ab9
    author: human:tang-shaokun
---

# LifeKernel 周期复盘 v2 改造

## 当前目标

周期复盘用于帮助汤少坤理解并收束已经发生的一天，而不是生成工作汇报或固定模板。事实层负责保真，阅读层负责恢复真正有分量的经历、关系与自然延续；周、月、年是否继续投入，由真实阅读价值决定。

## 已确认决定

- 每个周期目录保存 `facts.md`、`analysis.md` 和可重建的 `visual.html`。上级周期只读取下级 facts，analysis 不作为事实输入。
- Facts 保留事实、责任归因、状态和证据缺口；analysis 可以自由组织主线、转折和片段，不强制栏目或数量。
- 周期正文提及 PR、文档、任务等已有标题的对象时，以标题作为 CommonMark 链接文本直接表达事项内容；编号仅在需要追溯或区分时补充。Facts 的标题链接到对应证据来源，analysis 的标题链接到同周期 facts，避免让裸编号充当事项名称。[用户偏好](conversation://lifekernel/2026-09-14-periodic-object-title-links) [输出契约](../../../../.agents/skills/generate-periodic-report/references/okf-profile.md)
- 消息数量不能推断工时、精力或重要性；团队行动不能自动归因给汤少坤；来源未覆盖的活动只能记为未知。
- 个人 Note、普通信息和需要跟进的承诺必须区分；没有后续证据不能把 Note 自动变成未闭环任务。
- 2026 年 9 月 6 日修正日报遗留规则：只记录当日有新证据的状态变化；已完成、已放弃和无变化条目留在历史事实中，按需回查。影响当日理解的旧状态在相关主题就近引用，注明当前未核验；省略条目不表示事项已完成。日报没有独立变化时可省略“遗留事项状态”，周、月、年的跨周期核对合同保持不变。[修复授权](conversation://lifekernel/2026-09-06-non-dsh-review-fixes) [日规则](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- 当前正式采集仍只有飞书。2026 年 9 月 6 日汤少坤已批准实现本地 LifeKernel 与开发机 DATGS 后端的 Codex 对话接入，并要求最近七个闭合窗口补写；LifeKernel 包括有意义的个人规划、生活和研究讨论，不只限代码。未授权扩到 Claude、其他项目或设备；早先“不新增 Git”的范围已被后续纠正取代。[本次授权](conversation://lifekernel/2026-09-06-project-dialogue-implementation)
- 汤少坤随后指出日报必须包含 DATGS 后端 Git 变更，并明确要求接入后提交。DATGS 的对话与 Git 由同一个日子任务对照提取，不能拿聊天里的提交声明替代仓库变更证据；LifeKernel Git 不在新增范围内。[用户纠正及接入要求](conversation://lifekernel/2026-09-06-datgs-git-source-correction)
- Scheduled 只负责触发。周期目标和 `start/end` 以脚本 runtime JSON 为唯一判定，`Last run` 只是上一次执行元数据，Agent 不再进行第二次日期合法性判断。
- 2026 年 9 月 15 日汤少坤确认：LifeKernel Local Project 只作为 Scheduled 的长期运行容器，不在其中进行普通对话；日常对话继续使用 DT-Home remote project。自动化线程及其子任务继续由项目对话采集器排除，避免报告自我采集。
- 日报标签 `D` 覆盖 `[D 08:05, D+1 08:05)`；周、月、年由完整下级窗口组成。跨越 `2026-08-15 08:05` 新旧口径的周期保持 `skipped_initial_incomplete`，除非以后明确批准历史重建。
- 用户主动提供的可读材料可以进入相应日期的 `supplements/` 证据层，但仍需保留来源、AI 生成和责任归因边界。
- 2026 年 9 月 6 日汤少坤进一步确认：每天每信源一个原生子任务；默认只提取真实用户消息和每轮助手最终回复，不是整个任务仅最后一句。工具证据仅疑点按需核查，AI 完成声明仍为 statement。[本次授权](conversation://lifekernel/2026-09-06-project-dialogue-implementation)
- 2026 年 9 月 8 日汤少坤明确要求日报不再报告常规测试通过情况，因为测试通过是基本事实，不能表明其他信息。此后测试数量、通过率和“全部通过”只留在证据与内部验收，不作为事实、成果或复盘主线；只有失败、回归或环境异常实质改变状态、否定完成判断或形成阻塞时，才记录异常及影响。[用户要求](conversation://lifekernel/2026-09-08-routine-test-reporting-preference)

## 当前状态

- 2026 年 10 月 2 日，汤少坤反馈月报“内容好像都没啥用”。当前对照对象是 2026 年 9 月月报；尚未确认具体希望保留的月度阅读价值，也未授权修改月报规则或停用自动化。后续应先澄清价值问题，不把这次反馈直接解释为只需缩短篇幅或增加行动清单。[用户反馈](conversation://lifekernel/2026-10-02-monthly-report-value-feedback) [九月月分析](../../../../feishu/logs/months/2026/2026-09/analysis.md)
- 同次讨论中，汤少坤要求说明个人复盘下日、周、月、年的有价值信息及成熟方法论。当前研究候选为 GTD 的 Weekly Review 与 Horizons of Focus、Gibbs 经历反思、AAR 和 YearCompass；Jarvis 提出的职责分工为日保留经历与即时学习、周整理承诺与行动、月检查生活领域与方向、年回顾人生变化与长期选择。这是待讨论的设计建议，不是用户已确认的生成合同；应区分 AI 可恢复的事实与需要本人补充的体验、价值判断和选择。[讨论入口](conversation://lifekernel/2026-10-02-monthly-report-value-feedback)
- 汤少坤随后提供其他 AI 的回答作为参考，新增 KPT、GRAI、PDCA 和多维生活盘点候选；尚未表示采纳。后续讨论需要明确：情绪不因缺少即时行动而被过滤，工时和达成率依赖真实记录及事前目标，重复两周不能直接证明系统性原因，上层分析必须保留回查事实的能力。这些为 Jarvis 的修订建议，不是已发布规则。[参考讨论](conversation://lifekernel/2026-10-02-monthly-report-value-feedback)
- 2026 年 9 月 15 日已关闭 `Automation project no longer exists` 故障。根因是 LifeKernel 只保留为 remote project，而 App Scheduled 创建运行时只解析 Local Project 注册表。已通过 App 创建根目录为 `/home/Shaokun.Tang/Projects/LifeKernel` 的 Local Project `2ebc3c41-e57b-4f12-952a-728896320091`，并将日、周、月、年四项任务统一重绑；systemd 四个回退 timer 保持 disabled。15:27 的真实日报触发成功创建 Agent 线程 `01a0a3f6-e3dc-7940-a55e-eab52eede828`，完成 `2026-09-14` 飞书证据采集、封存、报告生成、全库校验和本地提交 `e6cd5b9`；运行状态为 `PENDING_REVIEW`，`list_due_periods.py --period day` 已返回空 targets。Local Project 作为自动化基础设施长期保留，普通对话继续放在 remote project。
- 2026 年 9 月 14 日确认并修复项目迁移后的自动化路由故障：日报、周报、月报和年报仍指向旧 LifeKernel 项目 ID `51cedb43-9f98-49cf-8c28-4767b5caf1b8`，调度器记录触发时间后无法创建有效 Agent 运行。四项外部 Automation 配置已统一改为新项目 ID `bf8a87b8-d62b-41cb-8a43-7cada908debf`，本机数据库监听已同步。09-09 至 09-13 五份日报和 2026-W37 周报已顺序采集、封存、生成、全库校验并分别提交；日、周 `list_due_periods.py` 均已返回空 targets。日报提交为 `6230b19`、`04f52ea`、`3e89178`、`d870252`、`684fcf6`，周报提交为 `f8013f5`。
- 日报入口已按汤少坤要求做最小写作组合：继续由 `generate-periodic-report` 主导周期事实与结构，编写日报时同时使用 `ai-writing-rules`；没有追加句式黑名单或重复风格规则。初步回补对比以 09-01 至 09-08 的 8 份旧 analysis 和 09-09 至 09-13 的 5 份新 analysis 为样本：目标对照结构从 20 次、13.32 次/万字降为 0，命中文档从 8/8 降为 0/5，命中标题从 4/28 降为 0/11。新样本只有 6,182 字，日期主题和篇幅不等，当前结论只支持“目标句式已明显受控”；是否持续改善整体阅读价值仍需后续真实自动日报观察。[用户要求](conversation://lifekernel/2026-09-14-daily-report-writing-rules) [日报入口](../../../../.agents/automations/report-day.md)
- 2026 年 9 月 8 日汤少坤要求观察新增信源后日报是否更好用。已启动同窗口影子对照，不先把篇幅或事件数量当作价值：基线为现有飞书-only 正式日报，处理组复用相同飞书快照并加入 LifeKernel Codex 对话、DATGS backend Codex 对话及已提交 Git；观察补回主线、状态转换、重复噪声、归因/时间错误和阅读层长度。当前 `rollout_status` 仍为 `pending-acceptance`，没有改变自动日报。
- 影子对照已完成并封存 2026-08-30、2026-08-31 两个来源日。08-30 新证据纠正了飞书版对提交和推送状态的模糊表述：存在 4 个本地提交，但未发现远端分支包含最新 HEAD，并暴露仍未解决的集成与规范问题。08-31 LifeKernel 对话补回了飞书日报完全遗漏的蓝藻论文入库、场景专家路线纠正和 Oracle gap go/no-go 判断；DATGS 对话与 Git 又补充了 Writing 运行时、公开合同回退和真实提交内容。方向上新增信源明显提高主线恢复与状态准确性，不是单纯增加流水。
- 同一对照也确认了发布前必须控制的噪声：未被用户采纳的助手建议、与用户当天行动无直接关系的第三方提交、外部研究转述和敏感健康材料不能因为“有记录”就自动进入阅读主线。当前只完成两天，尚不足以替代三日方向和七日发布验收；剩余 2026-09-01 至 2026-09-05 的来源日仍待完整提取和语义检查。
- 恢复影子事务时发现快照已位于 `feishu/logs/evidence/backfills/`，而 prepared context 保留 `.lifekernel` 本机路径；`seal_day.py` 对 resolved context 与未 resolved staging 的比较会误报“not an incomplete transaction”。已改为比较 resolved staging，并明确忽略 `.lifekernel/` 本机运行态；186 项周期复盘测试通过，提交为 `20bfafa`。
- DATGS Git 读取与同日任务、事件校验、封存和欠账检查已接入。实现采用开发机采集时冻结的本地 heads/remotes 与 HEAD 可达提交，按 committer time 半开窗口归日、跨分支按 commit OID 去重、保留全部作者；merge 对第一父 diff，不把他人工作归给用户。不 fetch、不改远端、不纳入未提交工作区或倒灌历史。`observed_git_change` 必须引用完整采到的 diff，不等于测试通过、合入或部署。旧对话-only 事务需重采，Git 读取失败不会被对话成功掩盖。
- 最新隔离快照为 `feishu/logs/evidence/backfills/20260906-dialogue-git-v1/`，覆盖 2026-08-30 至 2026-09-05。开发机 Git 2.43.7 实测成功，遍历 3,816 个提交、冻结 579 个 refs，窗口内 87 个去重提交的文本 diff 全部采集完整，Git 无失败或缺口；逐日为 2、23、15、26、11、10、0 个。两项目七日仍为 14 个 jobs；原始 Git 证据 11,839,398 字节，仅留报告域的忽略证据目录。Codex 读取也成功，仍保留 71/77 项原有上下文诊断。本次未提取这套新快照的全部事件、未封存或发布七日新报告，`rollout_status` 仍为 `pending-acceptance`。
- Git 接入后的完整回归为 182 项通过（含 25 项 Git 读取器测试）；正式报告全库校验 0 错误、0 警告。原始提交和 patch 未进入 LifeKernel Git，正式日报未被本轮采集覆盖。
- 2026 年 9 月 8 日已关闭日报连续失败：09-04 项目信源回补经复核后从 `draft` 收口为 `stable`，随后顺序补齐 09-06、09-07；`list_due_periods.py --period day` 已返回空 targets，全库校验 0 错误、0 警告。09-07 与 09-08 两次 Scheduled 的直接根因是 09-04 回补遗留的未提交 `feishu/logs/` 改动，提交后又被 `draft` 状态持续列为最早欠账，并非飞书接口或项目新信源采集失败。修复提交为 `4098203`、`1bd0ac2`、`7c5adf4`。
- 本次补跑另发现两项历史回补会串线的时间语义问题并修复：Drive 搜索命中只证明当前用户在窗口内执行过操作，结果元数据的最新编辑者/更新时间可能属于窗口外的他人后续修改；任务的采集时完成状态也可能发生在日报窗口结束后。草稿现在分别保留搜索窗口证据，并将窗口后完成时间明确标注，避免倒算为当日事件；185 项周期复盘回归通过。代码提交为 `c51bed6`、`353f6e7`。
- 本轮已修复任务接口失败被当作成功、后续完整日报掩盖中间 partial/缺失，以及采集 profile 未强制绑定 `defaults.periodic_report` 三个实现问题。使用隔离回归验证错误传播、缺口重发现和账号边界；不把测试结果外推为既有报告曾受损。[测试](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- 已按新规则整理 09-05 facts：移除无变化继承区，把两项影响当日判断的历史边界放回对应主题；当日事实、来源、analysis、原始证据及更早日报保留。新的自动生成阅读价值尚需真实使用反馈。[09-05 日事实](../../../../feishu/logs/days/2026/09/2026-09-05/facts.md)
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。W33 已因迁移期窗口不完整跳过。
- 已实现限定来源标准库解析、单日单来源 job、共享提取 prompt/schema、prepare/accept/fail/seal 事务、来源失败与续跑合同、facts 的 evidence_run 绑定及回退入口适配。默认阅读层改为用户消息＋每轮明确标记的 final；缺 phase 的旧消息保留回查定位并披露覆盖限制。开发机通过现有 SSH 只读执行解析器，无远端安装或文件写入。
- 代码阶段本地提交为 `0017761`；周期复盘测试共 132 项通过（既有 43、解析器 46、批次与事务 43），正式 bundle 校验 0 错误、0 警告。测试不等于全量语义验收，未 push。
- 单日单来源及用户＋final 修订已通过 145 项回归，代码提交 `d972bd8`，未 push。此前的 `user-final-v4` 隔离输入两源读取成功，共 14 个来源日 jobs，默认正文合计 2,661,596 字节；真实记录使用 `final_answer`，解析器统一为 `final`，保留 179/368 条最终回复。v3 尚未兼容该标记，不可用于提取。v4 用于阶段验收，其后又补了同文 commentary/final 镜像去重、缺 phase 诊断封存和 Git 证据，因此已被 `dialogue-git-v1` 取代。
- 发布状态为 `pending-acceptance`，不是已完成接入。七日范围固定为 2026-08-30 至 2026-09-05。首版快照曾取得 5,078 与 12,989 条标准化记录、约 79 MiB 正文，形成 2,207 个批次；这是初版真实盘点，不作为稳定吞吐保证。2026-09-08 将首版及三个中间版本移入系统回收站，只保留当前 `dialogue-git-v1`，原始材料、批次及事件继续不进入 Git。
- 只执行了两个真实提取批次：09-05 LifeKernel 的 `codex-lifekernel-0001` 与 09-04 DATGS 的 `codex-datgs-backend-0001`，分别提取 3 和 10 条事件；引用及结构验收通过。发现截断工具输出不能支持“系统不存在某能力”的绝对断言，样本已收紧为可见片段范围并重新验收。两个批次不代表完整日报或七日语义验收。
- 最新口径另完成 v4 的 08-30 LifeKernel 完整来源日提取：读完 10 个任务的 34 条用户/final 消息，生成 51 条事件，结构与引用验收通过；父任务抽查用户纠正、助手建议及工具结果，补齐三个观察事件对应的调用引用后重新 accept。checkpoint/output 留在该 job 忽略目录，子任务已关闭。其余来源日仍待提取；未封存当天事务，不代表完整日报或七日发布已完成。
- 旧方案 2,207 是人为切块数量，不再作为工作量阻塞；两源七天为 14 个来源日 jobs。未封存七日新事务、未覆盖正式日报或刷新上级报告。新来源发布闸关闭时，原有飞书自动化继续运行，触发时间未改变。手动隔离补写复用各日身份与窗口匹配的不可变飞书快照，避免当前文档倒灌历史。

## 未决事项

- 08-14 至 08-18 的报告能否快速恢复当天主线；零活动窗口是否仍有阅读价值。
- 新的状态变化式日 facts 能否减少阅读噪声，同时保留当日主线及必要的历史边界。
- 周报在个人生命管理中的独立职责，以及月报、年报是否值得继续四级并行。
- 用户＋每轮 final 的默认阅读口径已确定，仍需完成真实来源日语义验收，检查决定、归因与缺口是否准确保留。
- 哪个飞书会话或载体适合作为本人主动记录入口，现有采集能力能否稳定取得正文。

## 下一步

1. 使用最新 `dialogue-git-v1` 输入继续 2026-09-01 至 2026-09-05 的来源日提取；先完成连续三日方向判断，再完成七日语义验收。编译时优先纳入改变当天理解的个人决定、纠正、阻塞、结果和 Git 可见状态；过滤常规测试通过、未采纳建议、无关第三方提交和不改变主线的重复流水。
2. 在后续真实日报阅读中继续确认：无变化事项不逐日复制，关键变化和证据缺口仍完整；`ai-writing-rules` 能持续减少机械对照表达且不损伤事实密度、判断边界和个人复盘价值；若来源部分失败，应如实标为 partial 并继续留在补跑目标中。
3. 七日项目证据达到发布条件后，才将 `rollout_status` 从 `pending-acceptance` 改为 `active`，随后从启用后的下一个完整日报窗口观察三日方向与七日体验；不新增定时器。当前 09-06、09-07 补跑仍是飞书-only，不能因影子结果方向正面就宣称新信源已经正式启用。
4. 根据真实阅读结果评估新遗留规则，并判断周、月、年各自是否具有独立消费价值。

## 资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-18 日事实`](../../../../feishu/logs/days/2026/08/2026-08-18/facts.md)
- [`08-18 日分析`](../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
