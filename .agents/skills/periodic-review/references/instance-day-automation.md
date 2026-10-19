# LifeKernel 每晚个人复盘准备

这是本实例现有自动日报的执行说明，来源与个人约定见本 Skill 的 AGENTS.md；采集和提取细节见 [实例自动流程](instance-automation.md)。


每天北京时间 23:30 启动。使用 `$periodic-review`，先读取本 Skill 的实际 AGENTS、[晚间复盘流程](evening-review.md)与[日报写法](day-report.md)。本任务负责准备材料和飞书通知；正式日报由本人对话结束后生成。编写提要或报告时使用 `$ai-writing-rules`。

## 准备与通知

先检查 `wiki/logs/` 的 Git 状态。正常从干净范围开始；若上次中断，仅当变更全部可归属于目标日已记录的本人补充或未完成成稿事务时恢复。不得混入用户其他修改，也不得因存在半份facts就把写作视为已经完成。准备元数据持久化到 S3，不进入 Git；tmp 采集现场与 Wiki 写作事务分别恢复，不为等待聊天创建元数据提交。

1. 在项目根运行 `uv run .agents/skills/periodic-review/scripts/daily_review.py plan`。按返回的 `prepare` 逐日准备；`awaiting_user` 保留等待，不重采、不代聊、不超时生成报告，也不妨碍新日期。`legacy_targets` 是迁移前欠账，仅报告，不在本轮冒充个人复盘处理。已经 `ready_to_write` 的日期可按交互收尾流程恢复中断的写作；先读该日实际对话来源，不能把状态当作本人已审阅成稿。
2. 对每个新目标按[实例自动流程](instance-automation.md)执行 collect_day.py prepare → 预算规划的对话/Git分片原生提取 → 逐片accept/fail → 覆盖核对及seal。采集暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`。不得一次读取整个来源日的对话与Git；主任务也分批读事件，不重新灌入原文。未完成事务只在日期、身份、窗口及预算合同匹配时resume-only；旧无预算事务建立新事务，不改sealed。读取发布配置，不自动启用pending信源；权限、失败处理和归因遵循实例自动流程。seal失败不发“准备好了”。seal成功后运行 `uv run scripts/archive_daily.py D`，将 run、原 manifest、latest 和独立的 archive 回执保存到 S3，核验回执及远端对象后连本地 manifest 一并清理。随后运行 `collect_day.py --date D --resume-only` 重新取得来源路径已映射为 S3 URI 的 runtime；归档失败保留 tmp 现场并报告，不把存储失败写成采集partial，也不发通知。
3. 读更新后的 sealed runtime、全部 `draft_sources` 及必要基线；S3 来源用 `uv run scripts/object_store.py read 's3://...'` 按需读取，不恢复整 run 或创建常驻原件缓存。draft 内相对 raw/records 链接以该 draft 的 S3 路径为基址解析，只回查同一 run 的必要文件。在 `tmp/periodic-review/daily_log/YYYY/MM/DD/review/brief.md` 写材料提要：先还原当天的主要经历与变化，再按晚间交互流程选择值得聊的内容并说明理由，保留关键资料引用与真实缺口。候选可以为空，不为每项经历补一个问题或“未明之处”；已在日常聊天说过的先恢复，不预写个人感受。提要是待聊材料，上传后清理本地 tmp，不作为正式 facts/analysis。
4. 运行 `daily_review.py ready --date D`，有当前线程 ID 时可加 `--thread-id`。它要求正式 run 已归档，将 brief 上传 S3、固定证据 run 并持久化 `awaiting_user`，成功后清理本地 tmp，重复执行不替换证据。未归档时先完成第 2 步，`ready` 不代为归档；上传或状态保存失败则保留现场且不通知。当天完整/partial 覆盖照实保留；通知可说明缺口，不能夸称完整。
5. 先读取 `$lark-suite`，再按入口读取 `lark-shared`、`lark-im` 的 `GUIDE.md`，然后运行 `daily_review.py notify --date D`。2026-10-02 本人明确授权每日准备完成后的飞书通知：用现有 `work-report` 应用的 bot 身份，仅发给同一身份注册表内的汤少坤。文案由脚本固定为准备完成、Codex LifeKernel 对话入口、聊完才写日报；不发送报告正文、私人材料或群消息。该明确授权无需每天再问。发送失败保留未通知状态并报告，使用同一天的幂等键重试，不无限重试，不改换账号或渠道。
6. `awaiting_user` 中尚未通知的日期可以重试通知；已有发送回执的不重复提醒。`partial_reports` 在完成新日准备后按晚间交互流程的“修复采集缺口”处理：完整重采并归档后显式refresh-evidence，保留 Wiki 本人补充、不再通知，随后重编译；一次仍失败就保留现场并停止该日修复。完成准备后校验 bundle，确认 run manifest、latest、archive、review 状态及通知结果已持久化到 S3；这些记录、提要、raw 和 token 均不提交 Git。上传或核验失败保留 tmp 现场，不提前清理、不标记失败步骤为成功；仅产生准备状态时无需 Git 提交。
7. 在本次自动化对话里直接呈现日期、当天概览及有价值的候选话题，有合适切入点时说明推荐理由；同时简要说明来源缺口和飞书发送结果。不能只给“材料已准备好”和一个泛问，把有用内容藏在brief里。然后结束运行，等待本人选择或补充；不要用sleep、循环轮询或新定时器等待用户，不得自动归档这条复盘对话。

## 用户回来以后

用户可能在该自动化对话或另一个 LifeKernel 对话里说“开始今天的复盘”“继续复盘”。读取 `daily_review.py plan`，按指定日期或最近的待聊日期运行 `daily_review.py show --date D`；跨午夜仍使用已准备的日期，有多个可能目标时只澄清日期，不重采材料。

按晚间交互流程先展示当天概览和候选话题，再结合本人补充给出有依据的理解；已在日常聊天中说过的先恢复。本人每次实质补充及时写入 Wiki draft `reflection.md`，保留真实会话和陈述时间，不等收尾、不依赖本地 dialogue。追问由具体且重要的信息缺口触发，不要求每轮提问或逐项聊完；本人认为轻微、无须处理或已聊完的话题及时收束。没有值得追问的就整理已知内容，不预设压力或生成待办。更正优先于推断；单个话题结束、普通闲聊、暂离和沉默不表示整日收尾。

当本人表达“聊完了”“可以写了”“今天先到这”等明确收尾意图后，按[晚间流程](evening-review.md)的交互收尾步骤补齐 Wiki 本人回述、实际决定与收尾来源，执行 `finish --closed-by-user`，再编写正式 facts、analysis、可视化并校验提交 Wiki 正文与导航。finalize 将状态置为 completed 后清除远端 brief 当前版本及其指针。只有明确要求跳过交流直接成稿时，才记录这一选择及缺少主观补充的边界；不能由定时任务自行作此决定。

## 时间与权限

从日报标签 2026-10-02 起改为当晚复盘：首日窗口为 `[2026-10-02 08:05, 2026-10-02 23:30)`，衔接已生成旧日报；之后标签 D 为 `[D-1 23:30, D 23:30)`。迁移前历史窗口保持原样。实际启动晚几分钟不改变窗口，23:30 后的活动进入下一日；对话中对已覆盖经历的回述可以补充本日，并记录实际陈述时间。

采集使用身份注册表中的 `work-report` user 身份，通知使用同应用 bot 身份。授权仅限给本人发送复盘准备通知，其他外部写操作沿用原有授权规则。此任务复用现有日报自动化，不新增定时器、不嵌套 `codex exec`、不改变周月年触发时间。
