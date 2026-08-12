# LifeKernel 自动化总账

本文档记录已部署自动化的运行位置、调度方式、输入输出和运维入口。实现细节以对应 skill 和 systemd unit 为准；修改调度、身份或产物结构时必须同步更新本文档。

## 运行基线

- 主机：`DT-Home`
- 项目路径：`/home/Shaokun.Tang/Projects/LifeKernel`
- 调度器：用户级 systemd
- 时区：`Asia/Shanghai`
- 离线补触发：所有 timer 均设置 `Persistent=true`
- 无人登录运行：systemd user linger 已启用
- 周期报告入口：`.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh`
- 个人总控入口：`.agents/skills/operate-life-kernel/scripts/run_command_center.sh`
- 能力探索入口：`.agents/skills/evolve-life-kernel/scripts/run_evolution_scan.sh`
- 飞书身份：`feishu/身份/accounts.yaml` 中 `defaults.periodic_report` 指定的 `work-report` profile
- 自动化日志：`feishu/logs/evidence/automation-logs/`，仅本机保留，不进入 Git
- 版本控制：报告全库校验通过后由执行报告的 Agent 创建本地提交，不自动 push
- 消息投递：个人总控已通过 `work` 账号对应的 bot 向汤少坤本人投递；第三方消息仍需逐次确认
- 助手运行态：`.lifekernel/`，保存个人总控简报、能力观察、探索报告和自动化日志，不进入 Git

## 已部署任务

| 任务 | systemd timer | 调度时间 | 默认目标 | 输入 | Git 中保留的输出 | 状态（2026-08-01） |
|---|---|---|---|---|---|---|
| 日报 | `lifekernel-report-day.timer` | 每天 03:00 | 前一个完整自然日 | 飞书 raw、上一日 facts（可选）；周五加团队周报入口和 Release | 日 facts、analysis、索引、manifest、latest；本机可视化 | 07-31 日报已生成；首份 v2 日报预计于 2026-08-02 03:00 生成 |
| 周报 | `lifekernel-report-week.timer` | 每周六 10:00 | 当周周一至周五 | 5 份日报 facts、上一工作周 facts（可选） | 周 facts、analysis 和索引；本机可视化 | W31 已按旧 profile 生成；首份完整 v2 周报预计为 W32 |
| 月报 | `lifekernel-report-month.timer` | 每月 1 日 10:00 | 上一个自然月 | 当月全部日报 facts、上一月 facts（可选） | 月 facts、analysis 和索引；本机可视化 | timer 已启用；7 月初始化数据缺失，08-01 任务预计拒绝生成 |
| 年报 | `lifekernel-report-year.timer` | 每年 1 月 2 日 10:00 | 上一个自然年 | 12 份月报 facts、上一年 facts（可选） | 年 facts、analysis 和索引；本机可视化 | timer 已启用，下一次为 2027-01-02 10:00 |

只有日报允许访问飞书并创建 raw 和 drafts。周报、月报、年报只聚合已生成的下级 facts，不重新访问飞书，也不聚合下级 analysis。

各周期使用独立 report profile：日报优先高召回和次日接续，周报恢复主题因果链，月报关注趋势、反复问题和取舍，年报关注长期轨迹、转折和经验候选。Profile 只定义分析目标，不规定正文标题和字段。每次 finalize 后，analysis 会渲染到 `feishu/logs/evidence/visualizations/periodic-reports/`，总入口为该目录的 `index.html`；页面不进入 Git。上一同周期 facts 只用于核对遗留事项；本期没有新证据时必须标记“待确认”，不得假定仍然有效。

所有报告周期共享一把运行锁，避免同时重建索引或提交。任务开始时 `feishu/logs/` 必须没有未提交改动；否则任务停止并保留现场，等待人工处理。

## 个人助手任务

| 任务 | systemd timer | 默认调度 | 输入 | 运行态输出 | 当前状态（2026-08-11） |
|---|---|---|---|---|---|
| 个人总控简报 | `lifekernel-command-center.timer` | 每天 08:30 | 最新日报、active handoff、实时日程、本人未完成任务、最新能力探索 | `.lifekernel/briefings/` | 已将 `defaults.command_center` 设为 `work`，首份实时简报于 22:35 通过 bot 投递给本人；timer 已启用，下一次为 2026-08-12 08:30 |
| 能力探索 | `lifekernel-evolution.timer` | 每周日 20:00 | 最近 14 天分析、active handoff、installed skills、能力观察账本 | `.lifekernel/evolution/` | Skill、脚本和 unit 模板已完成；首轮扫描和遗留分诊只读回放通过结构性指标，等待安装 timer |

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

## 运维命令

在 DT-Home 用户会话中执行：

```bash
# 查看调度状态和下次运行时间
systemctl --user list-timers --all | rg lifekernel-report

# 查看某个任务及其最近日志
systemctl --user status lifekernel-report@day.service
journalctl --user -u lifekernel-report@day.service -n 100 --no-pager

# 手工执行一个周期
systemctl --user start lifekernel-report@day.service
systemctl --user start lifekernel-report@week.service

# 暂停或恢复某个调度
systemctl --user disable --now lifekernel-report-day.timer
systemctl --user enable --now lifekernel-report-day.timer
```

修改仓库中的 unit 后，将文件安装到 `~/.config/systemd/user/`，再执行：

```bash
systemctl --user daemon-reload
systemctl --user restart lifekernel-report-day.timer
```

## 故障记录

### 2026-07-28 至 2026-07-31 日报连续失败（已修复）

- 触发时间：每天 03:00，共失败 4 次
- 数据影响：2026-07-27 至 2026-07-30 日报未按时生成
- 根因一：账号的 app ID 和 open ID 均匹配，但 lark-cli 返回已验证且可自动刷新的 `needs_refresh`；旧代码只接受 `ready`
- 根因二：修复身份预检后，任务接口返回 `items: null`，旧采集代码直接迭代导致异常
- 修复：只在账号匹配且 `available=true`、用户和整体校验均为 `verified=true` 时接受 `needs_refresh`；将任务 `items: null` 规范化为空列表
- 验证：本地和 DT-Home 共 13 项测试通过；2026-07-27 至 2026-07-30 已在 DT-Home 顺序补跑；OKF 全库校验为 0 错误、0 警告
- 处理状态：已修复，等待 2026-08-01 03:00 正式 timer 再次验证

排障时不得通过删除身份校验来绕过账号保护；应允许 lark-cli 的安全自动刷新流程，并继续校验 app ID、open ID 和最终可用状态。

## 待处理初始化缺口

2026 年 7 月的周期汇报在 07-26 才开始生成日报。月报严格要求完整自然月的日报 facts，因此当前缺少 07-01 至 07-25；07-31 将由 08-01 03:00 日报任务生成。在补齐历史日报或明确允许首月采用部分覆盖前，`lifekernel-report-month.timer` 于 08-01 10:00 会因输入不完整而拒绝生成，不能将其记录为一份完整月报。
