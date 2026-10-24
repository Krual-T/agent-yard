# LifeKernel 已选自动复盘流程

本实例使用飞书、登记的本人对话和项目 PR 恢复经历。来源范围见 [Registry](../Registry.md)，实际参数见 [projects.json](../sources/projects.json)。公共阅读式复盘按 SKILL.md；本文件供既有自动化和历史待聊记录恢复使用。

## 每日来源与阅读单位

- 飞书沿用账号表的 `defaults.periodic_report` 和已登记对象。
- 本人对话读取本地 LifeKernel 及登记开发机的 DATGS 会话；默认读真实用户消息与每轮明确的 final，工具和 commentary 只按具体疑点回查。子线程中的 user 角色须核实实际主体。
- DATGS、DARPA 前端和后端的仓库组件通过本机 `yx` 读取 PR。配置使用 `git.collection_mode: pull_requests`；读取办法见 [PR 与 Git](../sources/git/README.md)。LifeKernel Git、DARPA Codex 会话及其他项目仍在范围外。
- 每个相关 PR 读取标题、说明、作者、源/目标分支、状态及窗口结束前最后一个版本的完整文本 diff。按仓库、PR 和源/目标版本识别重复内容；同一差异读一次。跨日版本未变时引用已读证据，更新时读新增差异并保留此前结论的来源。同步 PR 也登记状态，已由其他 PR 解释的相同变更沿用已有记录。
- 日常准备按 PR 组织工程变化。全分支逐提交历史读取仅用于用户明确要求的专项核查或旧证据回查。

## 准备、阅读与封存

1. 从 `daily_review.py plan` 取得闭合日期；执行 `collect_day.py --date D --prepare`，存在兼容事务时用 `--resume-only`。采集输出必须区分 prepared 与 sealed。
2. 阅读前查看每个来源的记录数、必读字节数和 PR 文件规模。按线程或 PR 依次阅读，体量超出上下文时按连续文件/hunk范围分段，保留原 ID、时间与来源。现有 source-plan 的 96KiB 默认输入上限只是分段工具；分片可由主任务直接读，不为每片建立一套子任务生命周期。
3. 完整读一次原文或最终 diff，同时写带来源的事件、已读位置和当天主题笔记。使用 [提取口径](prompts/project-dialogue-extraction.md) 与 [schema](project-dialogue-events.schema.json)。每片完成后 `seal_day.py --context PATH --accept-job ID` 校验引用、时间和结构。汇总使用已核实的事件与笔记，只回查影响结论的疑点；归档后核对路径和元数据即可。
4. 采集、提取和阅读覆盖分别照实记录。成功空来源可空输出；失败不能冒充空。需要显式终结的失败用 seal 的受控原因，保留成功证据。全部片段验收后执行最终 seal；覆盖不完整则保持 partial。
5. seal 后运行 `uv run scripts/archive_daily.py D`。它把 run、manifest、latest 和 archive 回执写入 S3并核验，成功后清理本地材料。用 `collect_day.py --date D --resume-only` 取得 S3 runtime；原已读笔记中的引用随同 run 映射到最终路径。归档失败保留现场，暂停 ready 与通知。
6. 按 [每日准备](instance-day-automation.md) 写 brief、ready 和通知。正式 facts/analysis 等本人明确收尾后按 [晚间流程](evening-review.md)生成。

默认由当前 Agent 直接完成阅读与归并。需要独立处理的材料确实超出当前上下文、且适用指令授权委派时才使用原生子任务；移交必要原文、口径与输出位置，汇总消费其带引用结论，疑点定点核查。日常准备不嵌套启动 codex exec 或其他自动化。

## 耗时与中断

日常材料准备每次最多运行 30 分钟；从本次开始采集或恢复时计时，网络错误和无进展恢复各至多重试一次。阅读前发现巨型 PR 或批量档案时先报告体量，按文件连续处理。达到时限保存已读范围、已有概览和具体缺口，结束当前准备；未完整阅读的部分保留 pending，不能 accept 或 seal 为 complete，也不能自动续跑到通宵。已封存的 partial 可按实际覆盖通知；尚未封存时仅在当前任务报告断点，不发“准备好了”。以后恢复沿已读位置继续；只有用户明确要求专项深读时才使用另定的预算。

用户明确批准更换尚未封存事务的来源口径时，可以重建受影响的项目计划，复用同日同身份同窗口的飞书快照与已验收对话。旧项目计划和提取结果另存为可恢复的 superseded 材料，并记录此次替换；新 PR 的覆盖独立验收。sealed run、既有通知和本人补充保持原始绑定，不能改写历史覆盖。

## 证据与归因

`kind=git_pull_request` 记录 PR 快照及版本差异，历史 `git_commit` 仍可回读。`observed_git_change` 只用于实际读到且支持结论的完整可见 diff；分段结论限定在该段。PR 的状态来自 API 元数据，合入与部署分别判断，描述中的测试和完成声明保留陈述性质。保留全部作者，不将团队代码自动归给汤少坤，不从数量推断工时、质量或重要性。

精确使用 `Asia/Shanghai` 的半开 `day_window`。从 2026-10-02 起 D 覆盖前日23:30至本日23:30；更早窗口由脚本计算。PR 版本须早于窗口 end；采集时才看到的更新和状态注明实际观察时间，不能倒灌历史。读取失败、分页未完整、缺少 patch、图片不可读及无文档比较基线均保留缺口。

常规测试通过保留在证据层。报告只在失败、回归或环境异常改变状态时写其影响。建议、助手执行、本人决定与他人陈述分别归因。

## 存储、续聊与通知

正式正文与本人 `reflection.md` 在 `wiki/logs/`，准备现场在 `tmp/periodic-review/`，原件、提要、run、archive 和 review 状态在 S3 `data/daily_log/`。密钥和原始附件不进 Git。对象按 URI 直读，参见 [存储规则](../../../../scripts/rustfs/README.md)。不恢复整个归档做日常阅读；存储失败保留现场。

每日23:30准备完成后，按已有授权用 work-report bot 仅通知本人。读取官方 lark-suite 及 shared/im 指南，使用 `daily_review.py notify` 保存幂等回执。已通知不重发，等待本人不阻塞新日期，不循环轮询或自动收尾。

## 周、月、年与成稿

完整读取 [OKF 契约](okf-profile.md) 和对应 [日](day-report.md)、[周](week-report.md)、[月](month-report.md)、[年](year-report.md) profile。按变化与职责组织内容，采用 [变化与效果写法](../../write/ai-writing-rules/references/change-narratives.md)，不预写感受或机械填栏目。

自动周/月使用完整日报 facts，年使用月度 facts；下级 analysis 不作为上级输入。日常概览和手动回顾不要求先补齐下级报告。自动周期用 `prepare_period.py --period week|month|year`，窗口和目标以 `list_due_periods.py` 为准，不能用 Automation 的 Last run 再推一个运行日期。

正式日事实将 runtime.run_id 原样写入 `x-lifekernel.evidence_run`，CommonMark 内联引用与 sources.resource 一致；正式 analysis 只引用同周期 facts，profile 为 periodic-review/v2。各周期缺口和基线按实际材料保留，原始资料不写入正文。

本人收尾后执行 finalize 和 validate_bundle；周/月/年 finalize 传入本次 prepare 的 `--inputs`。只提交当前报告正文、本人补充及生成导航，不提交运行证据、不 push。校验失败说明具体旧页或本次问题，保持现场；既有未修复错误不妨碍已经授权的新日材料准备。

旧 systemd 包装脚本仅供人工排障，不用于 Codex App 内嵌套运行。历史回补范围和旧 run 覆盖从原 manifest 恢复，不从当前来源配置推定历史已完成。
