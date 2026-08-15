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
| 日报 | `lifekernel-daily-report` | 每天 08:05，App 约有 1 分钟分散延迟 | 最近稳定日报之后至昨天 | 飞书 raw、上一日 facts（可选）；周五加团队周报入口和 Release | 日 facts、analysis、索引、manifest、latest；本机可视化 | ACTIVE；08-15 已避开 App 日期上下文的 UTC 跨日边界，08-14 日报完成补跑 |
| 周报 | `lifekernel-weekly-report` | 每周六 10:00，App 约有 1 分钟分散延迟 | 最近稳定周报之后的完整工作周 | 5 份日报 facts、上一工作周 facts（可选） | 周 facts、analysis 和索引；本机可视化 | ACTIVE；W32 已由旧调度成功生成 |
| 月报 | `lifekernel-monthly-report` | 每月 1 日 11:00 | 尚未生成且日报完整的自然月 | 当月全部日报 facts、上一月 facts（可选） | 月 facts、analysis 和索引；本机可视化 | ACTIVE；7 月初始化数据缺失，不自动补写 |
| 年报 | `lifekernel-yearly-report` | 每年 1 月 2 日 12:00 | 尚未生成且 12 份月报完整的自然年 | 12 份月报 facts、上一年 facts（可选） | 年 facts、analysis 和索引；本机可视化 | ACTIVE；下一次为 2027-01-02 12:00 |

只有日报允许访问飞书并创建 raw 和 drafts。周报、月报、年报只聚合已生成的下级 facts，不重新访问飞书，也不聚合下级 analysis。

各周期使用独立 report profile：日报保留高召回事实账本，并基于飞书证据形成汤少坤个人一天的编辑式复盘；周报恢复主题因果链，月报关注趋势、反复问题和取舍，年报关注长期轨迹、转折和经验候选。Profile 只定义分析方向和真实性边界，不规定正文标题和字段。每次 finalize 后，analysis 会渲染为同周期目录中的 `visual.html`；页面不进入 Git。上一同周期 facts 只用于核对遗留事项；本期没有新证据时必须标记“待确认”，不得假定仍然有效。

App 任务通过错峰调度避免正常重叠；月报和年报分别从旧调度的 10:00 调整到 11:00 和 12:00。任务开始时 `feishu/logs/` 必须没有未提交改动；否则任务停止并保留现场。日报从最近稳定事实之后逐日补齐；上级周期只处理下级事实完整的目标，遇到中间缺口会停止。App 本身不保证离线补触发，因此补偿逻辑位于报告 skill 中。

日报不得安排在北京时间 08:00 之前。2026-08-15 03:01 的真实运行表明，Codex App 当时按 UTC 日期向 Agent 注入了 2026-08-14，而本地脚本已按 `Asia/Shanghai` 进入 2026-08-15；系统日期优先级导致 Agent 将正确的到期目标误判为未来日期。08:05 调度确保 UTC 与北京时间已经处于同一自然日，同时保留约 25 分钟供 08:30 的个人总控等待最新日报。升级 App 后若确认日期注入已按项目时区工作，可重新评估是否提前。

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

### 2026-08-15 日报被跨时区日期上下文阻断（已修复）

- 触发时间：2026-08-15 03:01（Asia/Shanghai）
- 数据影响：2026-08-14 飞书证据采集成功，但 Agent 在报告生成前停止；没有生成 facts、analysis 或提交
- 根因：`list_due_periods.py` 和 `collect_day.py` 按本机 `Asia/Shanghai` 正确识别 2026-08-15，并选择完整自然日 2026-08-14；Codex App 注入给 Agent 的系统日期仍是 UTC 对应的 2026-08-14，Agent 因系统日期优先而误判脚本越界
- 处理：原采集现场保存在 `.lifekernel/quarantine/lifekernel-daily-report/20260815T030217+0800/`；日报调度从 03:00 改为 08:05，避开 UTC 跨日边界；2026-08-14 日报随后按正式链路补跑
- 验证：补跑必须完成采集、finalize、全库校验和范围受控本地提交；下一次 08:05 计划运行继续验证调度修复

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

2026 年 7 月的周期汇报从 07-26 才开始生成日报，缺少 07-01 至 07-25。App 补偿逻辑将 7 月标为 `skipped_initial_incomplete`，不会把它记录为完整月报，也不会阻止从第一份输入完整的自然月开始生成月报。
