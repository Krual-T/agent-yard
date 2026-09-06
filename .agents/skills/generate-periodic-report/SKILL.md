---
name: generate-periodic-report
description: "生成和维护 LifeKernel 飞书日、工作周、月、年周期复盘。日模式采集飞书证据并编译高保真事实；工作周、月、年模式按不同时间尺度聚合事实、追踪遗留状态并生成可追溯分析。用于自动日报、周报、月报、年报、周期回补、复盘质量改造和 OKF 汇报知识库维护。"
---

# LifeKernel 周期复盘

将飞书可见材料编译为 OKF v0.2 事实和复盘。日报以汤少坤个人一天为中心；上级周期再按各自时间尺度聚合。飞书只能证明其覆盖范围内的事件和记录，不代表完整生活、实际工时、精力或重要性。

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
14. 自 `2026-08-15T08:05:00+08:00` 起，日报边界固定为每天 08:05；周、月、年窗口由完整下级窗口无缝拼接，不额外访问飞书补采边缘。

## 周期路由

始终完整读取 [OKF 输出契约](references/okf-profile.md)，再只读取目标周期的内容 profile：

- 日：读取 [day-report.md](references/day-report.md)。基于飞书证据形成汤少坤个人一天的编辑式复盘。
- 周：读取 [week-report.md](references/week-report.md)。覆盖截至周六 08:05 闭合的连续七个日报窗口，回答各主题如何推进及为何得到当前结果。
- 月：读取 [month-report.md](references/month-report.md)。聚合每月 1 日 08:05 之间闭合的日报窗口，回答状态变化、反复模式和取舍。
- 年：读取 [year-report.md](references/year-report.md)。聚合十二个月度事实，回答目标轨迹、转折、能力和经验候选。

Scheduled 与覆盖窗口分离：日报在 08:05 后运行；周报窗口在周六 08:05 闭合、10:00 运行；月报窗口在每月 1 日 08:05 闭合、11:00 运行；年报窗口在每年 1 月 1 日 08:05 闭合、1 月 2 日运行。上级周期不访问飞书，只读取完整下级 facts。

## 日模式

默认采集最近一个已经闭合的日报窗口。例如 `2026-08-16` 日报覆盖 `[2026-08-16T08:05:00+08:00, 2026-08-17T08:05:00+08:00)`：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py
```

指定周期标签回补；精确时间仍由窗口契约计算，调用者不能临时改写：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py --date 2026-07-26
```

自动采集从 `feishu/身份/accounts.yaml` 的 `defaults.periodic_report` 解析唯一允许的 profile 和 user 身份（当前为 `work-report`），不得依赖 lark-cli 当前激活账号。显式指定的 profile 必须与该身份一致；任一必需任务接口失败时，保留已取得的数据并在 manifest 标为 partial，不能以空列表替代失败。

读取命令返回的 `manifest`、全部 `draft_sources`、可选 `baseline`、`facts_output` 和 `analysis_output`。证据不足时只回查同一 run 的 raw。周五采集还必须将团队周报入口和 Release 快照转换为 draft；缺失或内容不足写入覆盖缺口。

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

Codex App 的定时任务本身已经是 Agent 运行。定时运行不得调用 `run_codex_automation.sh`、`codex exec` 或其他嵌套 Agent 入口；应在当前运行中直接完成采集、编写、校验和提交。

周期目标必须由 `list_due_periods.py` 返回的 `now`、`targets` 和窗口契约决定。`targets` 是脚本对“窗口已经闭合”的最终判定；一旦周期出现在其中，后续 Agent 不得再根据 Automation 标头中的 `Last run`、提示里的相对日期、会话创建日期或自行推导的“运行日期”做第二次时间合法性判断。`Last run` 仅表示上一次执行时间，不是当前日期。若当前时间早于窗口 `end`，脚本本身不会把该周期列入 `targets`。

每次运行先检查 `feishu/logs/`，再列出应补周期：

```bash
git status --porcelain=v1 --untracked-files=all -- feishu/logs
uv run .agents/skills/generate-periodic-report/scripts/list_due_periods.py --period <day|week|month|year>
```

通常要求范围干净。唯一允许续跑的例外是：日报最早 target 已有与当前精确窗口完全一致、状态为 `complete` 或 `partial`、但尚未生成 facts/analysis 的证据事务。此时运行 `collect_day.py --date <target> --resume-only`；成功返回 runtime JSON 后继续编译，不重新访问飞书。其他未提交状态仍必须停止。

`targets` 按时间升序返回。逐个处理目标，每个目标都必须：

1. 日模式运行 `collect_day.py --date <target>`；其他模式运行 `prepare_period.py --period <period> --target <target>`。
2. 完整读取命令返回的 runtime JSON、`references/okf-profile.md`、对应内容 profile 和 `references/prompts/<period>.md`，在当前 Agent 中生成产物。
3. 运行 finalize 和全库校验。校验失败时停止，不处理后续目标。
4. 按周期 prompt 只暂存 `feishu/logs/` 范围并创建本地提交；提交后再次确认该范围干净，再处理下一个目标。

日报补跑覆盖已启动序列中的缺失和 partial，不只从最新完整日报的次日开始。partial 可以如实发布为 draft，并在提交后继续处理后续日期；它仍是欠账，下一次运行必须重新列入 targets。已发布 partial 的修复应重新采集，`--resume-only` 仅用于尚未发布产物的证据事务；不得把旧 partial 证据重复编译当作恢复完整覆盖。

`blocked` 表示从该周期起缺少完整下级事实。可以先完成它之前的 `targets`，随后必须报告阻塞并停止，不得跨越缺口。`skipped_initial_incomplete` 记录自动化启用前的初始化残缺周期，以及横跨 2026-08-15 新旧窗口契约、无法诚实声明精确覆盖的迁移周期。若 `targets` 为空，不修改仓库；报告当前无到期周期以及可能的 `blocked`。

## 旧调度回退入口

以下脚本保留给 systemd 回退和人工排障，不用于 Codex App 定时任务：

```bash
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh day
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh week
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh month
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh year
```

自动入口串行执行并要求 `feishu/logs/` 起始状态干净。旧周报的最终事实、分析和简报已迁入 `feishu/logs/weeks/`，`周报/` 只保留本机 raw/drafts 等历史证据，自动流程不改写它。
