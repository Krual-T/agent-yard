# LifeKernel 自动化总账

本文档记录已部署自动化的运行位置、调度方式、输入输出和运维入口。实现细节以对应 skill 和 Codex App Scheduled 配置为准；修改调度、身份或产物结构时必须同步更新本文档。

## 运行基线

- 主机：`DT-Home`
- 项目路径：`/home/Shaokun.Tang/Projects/LifeKernel`
- 调度器：Linux Codex/ChatGPT 桌面 App Scheduled，本地项目模式
- 时区：`Asia/Shanghai`
- 运行条件：主机开机、项目仍在原路径、图形用户会话已登录且桌面 App 在运行
- 桌面 App 自启动：`~/.config/autostart/chatgpt.desktop`
- 定时入口：`.agents/automations/*.md`；由 App Agent 直接调用对应 skill，不嵌套 `codex exec`
- 模型：`gpt-5.6-sol`，reasoning effort 为 `xhigh`
- 飞书身份：`feishu/身份/accounts.yaml` 中 `defaults.periodic_report` 指定的 `work-report` profile
- 自动化日志：`feishu/logs/evidence/automation-logs/`，仅本机保留，不进入 Git
- 版本控制：报告全库校验通过后由执行报告的 Agent 创建本地提交，不自动 push
- 消息投递：个人总控已通过 `work` 账号对应的 bot 向汤少坤本人投递；第三方消息仍需逐次确认
- 助手运行态：`.lifekernel/`，保存个人总控简报、能力观察、探索报告和自动化日志，不进入 Git
- 回退：systemd unit 和旧 runner 保留，但 timers 已停用，避免双重触发

## 已部署任务

| 任务 | App automation id | 调度时间 | 默认目标 | 输入 | Git 中保留的输出 | 状态（2026-08-15） |
|---|---|---|---|---|---|---|
| 日报 | `lifekernel-daily-report` | 每天 08:05，App 约有 1 分钟分散延迟 | 最近稳定日报之后、已闭合的 `[D 08:05, D+1 08:05)` | 飞书 raw、上一日 facts（可选）；周五加团队周报入口和 Release | 日 facts、analysis、索引、manifest、latest；本机可视化 | ACTIVE；精确窗口契约自 2026-08-15 08:05 生效 |
| 周报 | `lifekernel-weekly-report` | 每周六 10:00，App 约有 1 分钟分散延迟 | 已闭合的前一周六 08:05 至本周六 08:05 | 周六至周五 7 份日报 facts、上一周 facts（可选） | 周 facts、analysis 和索引；本机可视化 | ACTIVE；W32 及更早报告保留旧口径 |
| 月报 | `lifekernel-monthly-report` | 每月 1 日 11:00 | 已闭合的当月 1 日 08:05 至次月 1 日 08:05 | 范围内全部日报 facts、上一月 facts（可选） | 月 facts、analysis 和索引；本机可视化 | ACTIVE；跨越口径迁移边界的 2026-08 不自动生成 |
| 年报 | `lifekernel-yearly-report` | 每年 1 月 2 日 12:00 | 已闭合的当年 1 月 1 日 08:05 至次年 1 月 1 日 08:05 | 12 份月报 facts、上一年 facts（可选） | 年 facts、analysis 和索引；本机可视化 | ACTIVE；跨越口径迁移边界的 2026 年不自动生成 |

只有日报允许访问飞书并创建 raw 和 drafts。周报、月报、年报只聚合已生成的下级 facts，不重新访问飞书，也不聚合下级 analysis。

各周期使用独立 report profile：日报保留高召回事实账本，并基于飞书证据形成汤少坤个人一天的编辑式复盘；周报恢复主题因果链，月报关注趋势、反复问题和取舍，年报关注长期轨迹、转折和经验候选。Profile 只定义分析方向和真实性边界，不规定正文标题和字段。每次 finalize 后，analysis 会渲染为同周期目录中的 `visual.html`；页面不进入 Git。上一同周期 facts 只用于核对遗留事项；本期没有新证据时必须标记“待确认”，不得假定仍然有效。

App 任务通过错峰调度避免正常重叠；月报和年报分别从旧调度的 10:00 调整到 11:00 和 12:00。任务开始时 `feishu/logs/` 必须没有未提交改动；唯一例外是最早到期日报已有与目标窗口完全一致的完整或部分证据事务，此时只能通过 `collect_day.py --resume-only` 恢复，不能重复访问飞书。日报从最近稳定事实之后逐日补齐；上级周期只处理下级事实完整且时间窗口兼容的目标，遇到中间缺口会停止。App 本身不保证离线补触发，因此补偿逻辑位于报告 skill 中。

Scheduled 的时间只负责触发，报告范围由脚本固定计算并以带时区的 ISO 8601 时间戳传入 Agent。Agent 不得再用“今天”“昨天”“自然周”或实际启动时间覆盖脚本结果。当前边界统一为北京时间 08:05：日报一天一个窗口，周报聚合连续七个日报窗口，月报聚合当月全部日报窗口，年报聚合十二个月报窗口。周报、月报和年报不增加飞书读取，因此上层范围严格由下层完整窗口组成。

精确窗口契约自 2026-08-15 08:05 生效。跨越这个边界的 W33、2026-08 和 2026 年包含旧、新两种口径，自动化会将其列入 `skipped_initial_incomplete`，不会把不完整拼接声明成完整报告；如以后确有价值，应作为一次明确批准的历史重建处理。

Linux Preview 当前对自定义月、年 RRULE 按 UTC 计算，而日、周快捷规则按本地时间计算。App 内的月、年规则分别保存为 03:00 和 04:00 UTC，以得到 `Asia/Shanghai` 的 11:00 和 12:00；升级 App 后必须重新核对 Scheduled 显示的下次本地运行时间。

## 个人助手任务

| 任务 | App automation id | 默认调度 | 输入 | 运行态输出 | 当前状态（2026-08-14） |
|---|---|---|---|---|---|
| 个人总控简报 | `lifekernel-command-center` | 每天 08:30，App 约有 1 分钟分散延迟 | 最新日报、active handoff、实时日程、本人未完成任务、最新能力探索 | `.lifekernel/briefings/` | ACTIVE；08-14 首次计划运行已完成显式账号解析、实时查询、生成校验和本人幂等投递 |
| 能力探索 | `lifekernel-capability-scan` | 每周日 20:00，App 约有 1 分钟分散延迟 | 最近 14 天分析、active handoff、installed skills、能力观察账本 | `.lifekernel/evolution/` | ACTIVE；只生成本机探索报告，不自动晋升能力 |

个人总控自动读取使用显式配置账号的 user 身份；本人简报投递使用同一应用下的 bot 身份和该账号对应的 `open_id`。若未设置 `feishu/身份/accounts.yaml` 的 `defaults.command_center` 或 `LIFEKERNEL_ASSISTANT_ACCOUNT`，流程必须失败，禁止按显示名或最近登录状态推断。`LIFEKERNEL_ASSISTANT_DELIVERY` 默认为 `preview`；当前本机运行配置已设为 `feishu-self`，同一固定类型的本人触达无需逐次批准。

能力探索可以自动读取授权资料、记录简短能力信号、研究不含私人上下文的公开问题并在隔离目录做小试验。它不能自动安装或晋升 skill、修改依赖、增加权限或数据源；这些动作必须先给出证据、基线、评测和回滚方案并等待批准。

## 实现位置

- 工作流说明：`.agents/skills/generate-periodic-report/SKILL.md`
- systemd unit 源文件：`.agents/skills/generate-periodic-report/assets/systemd/`
- Codex 提示词：`.agents/skills/generate-periodic-report/references/prompts/`
- 周期输出契约：`.agents/skills/generate-periodic-report/references/okf-profile.md`
- 日/周/月/年复盘结构：`.agents/skills/generate-periodic-report/references/*-report.md`
- 飞书周期日志 OKF bundle：`feishu/logs/`
- 日采集证据：`feishu/logs/evidence/daily/`
- Git 数据边界：`GIT_DATA_POLICY.md`
- 个人总控说明：`.agents/skills/operate-life-kernel/SKILL.md`
- 能力探索说明：`.agents/skills/evolve-life-kernel/SKILL.md`

## 运维

在桌面 App 的 `Scheduled` 页面查看任务状态、下次运行和各次独立线程。`PENDING_REVIEW` 表示运行已完成并等待在 Scheduled 中查看，不代表失败。

本机配置位于 `~/.codex/automations/<automation-id>/automation.toml`，应通过 App 或 automation 工具修改，不手工编辑。修改月报或年报时间时必须按上一节重新验证 Linux Preview 的时区解释。

回退到 systemd 时，在 DT-Home 用户会话中执行：

```bash
systemctl --user enable --now \
  lifekernel-report-day.timer \
  lifekernel-report-week.timer \
  lifekernel-report-month.timer \
  lifekernel-report-year.timer \
  lifekernel-command-center.timer
```

启用回退前先暂停 App 中对应任务，禁止两套调度同时运行。能力探索的 systemd unit 只保存在仓库模板中，从未安装到用户 unit 目录。

## 故障记录

### 2026-08-15 日报被日期权威冲突阻断（已修复）

- 触发时间：2026-08-15 03:01（Asia/Shanghai）
- 数据影响：2026-08-14 飞书证据采集成功，但 Agent 在报告生成前停止；没有生成 facts、analysis 或提交
- 根因：持久化运行上下文与本地脚本记录的日期均为 2026-08-15，但 Agent 在正文中仍将更早日期描述成“权威系统日期”，并用该解释否决了脚本目标。现有证据不足以断言 App 实际注入了 UTC 前一日；可控缺陷是旧契约允许自然语言日期判断覆盖脚本计算结果。
- 处理：原采集现场保存在 `.lifekernel/quarantine/lifekernel-daily-report/20260815T030217+0800/`；日报调度调整到 08:05，并将目标与精确窗口统一收口到脚本。Agent 只能使用 `list_due_periods.py` 和 runtime JSON，不再自行解释“今天/昨天”。2026-08-14 日报随后按旧口径完成补跑。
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
