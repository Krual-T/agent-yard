---
type: Continuity Handoff
title: LifeKernel 周期复盘 v2 改造
description: 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界
tags: [continuity, lifekernel, periodic-report]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-19T08:20:32+08:00
sources:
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
- 消息数量不能推断工时、精力或重要性；团队行动不能自动归因给汤少坤；来源未覆盖的活动只能记为未知。
- 个人 Note、普通信息和需要跟进的承诺必须区分；没有后续证据不能把 Note 自动变成未闭环任务。
- 2026 年 9 月 6 日修正日报遗留规则：只记录当日有新证据的状态变化；已完成、已放弃和无变化条目留在历史事实中，按需回查。影响当日理解的旧状态在相关主题就近引用，注明当前未核验；省略条目不表示事项已完成。日报没有独立变化时可省略“遗留事项状态”，周、月、年的跨周期核对合同保持不变。[修复授权](conversation://lifekernel/2026-09-06-non-dsh-review-fixes) [日规则](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- 当前正式采集仍只有飞书。2026 年 9 月 6 日汤少坤已批准实现本地 LifeKernel 与开发机 DATGS 后端的 Codex 对话接入，并要求最近七个闭合窗口补写；LifeKernel 包括有意义的个人规划、生活和研究讨论，不只限代码。未授权扩到 Claude、其他项目或设备；早先“不新增 Git”的范围已被后续纠正取代。[本次授权](conversation://lifekernel/2026-09-06-project-dialogue-implementation)
- 汤少坤随后指出日报必须包含 DATGS 后端 Git 变更，并明确要求接入后提交。DATGS 的对话与 Git 由同一个日子任务对照提取，不能拿聊天里的提交声明替代仓库变更证据；LifeKernel Git 不在新增范围内。[用户纠正及接入要求](conversation://lifekernel/2026-09-06-datgs-git-source-correction)
- Scheduled 只负责触发。周期目标和 `start/end` 以脚本 runtime JSON 为唯一判定，`Last run` 只是上一次执行元数据，Agent 不再进行第二次日期合法性判断。
- 日报标签 `D` 覆盖 `[D 08:05, D+1 08:05)`；周、月、年由完整下级窗口组成。跨越 `2026-08-15 08:05` 新旧口径的周期保持 `skipped_initial_incomplete`，除非以后明确批准历史重建。
- 用户主动提供的可读材料可以进入相应日期的 `supplements/` 证据层，但仍需保留来源、AI 生成和责任归因边界。
- 2026 年 9 月 6 日汤少坤进一步确认：每天每信源一个原生子任务；默认只提取真实用户消息和每轮助手最终回复，不是整个任务仅最后一句。工具证据仅疑点按需核查，AI 完成声明仍为 statement。[本次授权](conversation://lifekernel/2026-09-06-project-dialogue-implementation)

## 当前状态

- DATGS Git 读取与同日任务、事件校验、封存和欠账检查已接入。实现采用开发机采集时冻结的本地 heads/remotes 与 HEAD 可达提交，按 committer time 半开窗口归日、跨分支按 commit OID 去重、保留全部作者；merge 对第一父 diff，不把他人工作归给用户。不 fetch、不改远端、不纳入未提交工作区或倒灌历史。`observed_git_change` 必须引用完整采到的 diff，不等于测试通过、合入或部署。旧对话-only 事务需重采，Git 读取失败不会被对话成功掩盖。
- 最新隔离快照为 `.lifekernel/experiments/project-dialogue/20260906-dialogue-git-v1/`，覆盖 2026-08-30 至 2026-09-05。开发机 Git 2.43.7 实测成功，遍历 3,816 个提交、冻结 579 个 refs，窗口内 87 个去重提交的文本 diff 全部采集完整，Git 无失败或缺口；逐日为 2、23、15、26、11、10、0 个。两项目七日仍为 14 个 jobs；原始 Git 证据 11,839,398 字节，仅留忽略目录。Codex 读取也成功，仍保留 71/77 项原有上下文诊断。本次未提取这套新快照的全部事件、未封存或发布七日新报告，`rollout_status` 仍为 `pending-acceptance`。
- Git 接入后的完整回归为 182 项通过（含 25 项 Git 读取器测试）；正式报告全库校验 0 错误、0 警告。原始提交和 patch 未进入 LifeKernel Git，正式日报未被本轮采集覆盖。
- 截至 2026 年 9 月 8 日，09-04 已用 `project-sources-release-20260906-0904` 补入飞书、LifeKernel 对话、DATGS 后端对话与已提交 Git，并于 11:44 以提交 `ec9651f` 保存；全库校验仍为 0 错误、0 警告。但该 facts 被标为 `status: draft`，因此完成度扫描仍把 09-04 视为欠账；09-06、09-07 也尚未生成。09-07 与 09-08 两次 Scheduled 均因这项回补留下的 `feishu/logs/` 未提交改动触发脏工作区保护而停止，未进入采集；这不是飞书接口或项目新信源采集失败。11:44 的提交已消除脏工作区阻塞，但 `draft` 状态仍需处理后再顺序补跑。
- 本轮已修复任务接口失败被当作成功、后续完整日报掩盖中间 partial/缺失，以及采集 profile 未强制绑定 `defaults.periodic_report` 三个实现问题。使用隔离回归验证错误传播、缺口重发现和账号边界；不把测试结果外推为既有报告曾受损。[测试](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- 已按新规则整理 09-05 facts：移除无变化继承区，把两项影响当日判断的历史边界放回对应主题；当日事实、来源、analysis、原始证据及更早日报保留。新的自动生成阅读价值尚需真实使用反馈。[09-05 日事实](../../../../feishu/logs/days/2026/09/2026-09-05/facts.md)
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。W33 已因迁移期窗口不完整跳过。
- 已实现限定来源标准库解析、单日单来源 job、共享提取 prompt/schema、prepare/accept/fail/seal 事务、来源失败与续跑合同、facts 的 evidence_run 绑定及回退入口适配。默认阅读层改为用户消息＋每轮明确标记的 final；缺 phase 的旧消息保留回查定位并披露覆盖限制。开发机通过现有 SSH 只读执行解析器，无远端安装或文件写入。
- 代码阶段本地提交为 `0017761`；周期复盘测试共 132 项通过（既有 43、解析器 46、批次与事务 43），正式 bundle 校验 0 错误、0 警告。测试不等于全量语义验收，未 push。
- 单日单来源及用户＋final 修订已通过 145 项回归，代码提交 `d972bd8`，未 push。最新隔离输入为 `.lifekernel/experiments/project-dialogue/20260906-user-final-v4/`：两源读取成功，共 14 个来源日 jobs，默认正文合计 2,661,596 字节。真实记录使用 `final_answer`，解析器统一为 `final`，保留 179/368 条最终回复。v3 尚未兼容该标记，不可用于提取；旧快照不改写。原始读取仍报告 71/77 项上下文诊断，包含恢复回退和压缩，不等同于来源失败。v4 用于隔离验收；其后补了同文 commentary/final 镜像去重和缺 phase 诊断封存修复，正式发布前须用最终解析器建立新快照。
- 发布状态为 `pending-acceptance`，不是已完成接入。七日范围固定为 2026-08-30 至 2026-09-05，首版隔离快照位于 `.lifekernel/experiments/project-dialogue/20260906-v1/`。两源取得 5,078 与 12,989 条标准化记录、约 79 MiB 正文，形成 2,207 个批次；这是初版真实盘点，后续解析修正后须重新盘点，不作为稳定吞吐保证。原始材料、批次及事件不进入 Git。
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

1. 先判断 09-04 项目信源回补是否已经达到正式验收标准；达到则将 facts 从 `draft` 收口为 `stable` 并重新 finalize/校验，未达到则保留 draft 并完成缺失验收。随后顺序补跑 09-06、09-07，避免 09-04 持续占据最早 target。
2. 在下一次真实日报生成与阅读中确认：无变化事项不再逐日复制，关键变化和证据缺口仍完整；若来源部分失败，应如实标为 partial 并继续留在补跑目标中。
3. 根据真实阅读结果评估新遗留规则，并判断周、月、年各自是否具有独立消费价值。
4. 继续项目对话接入时，先读取来源配置、共享提取 prompt、解析器及隔离 `backfill.json` 恢复状态；不要把七日 prepared 或 13 条样本事件当成正式日报已完成。首版快照包含后来发现的解析缺口，发布前要用修正后的解析器重新准备，不能静默改原快照。
5. Git 接入实现与真实读取已完成；使用最新 dialogue-git-v1 输入完成七日对话＋Git 事件提取、内容验收和按日发布，不能复用对话-only 的旧验收冒充新版完整覆盖；之后刷新受影响的已发布上级周期。只有这些验收具备发布条件时才将 `rollout_status` 改为 `active`；不新增定时器。

## 资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-18 日事实`](../../../../feishu/logs/days/2026/08/2026-08-18/facts.md)
- [`08-18 日分析`](../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
