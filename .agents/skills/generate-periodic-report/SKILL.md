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
8. 若存在上一同周期稳定事实，将其作为可选期初基线，逐项标明遗留事项已完成、继续、放弃或待确认。
9. 输出使用 `x-lifekernel.profile: periodic-review/v2`，完成后运行 finalize 和全库校验。
10. 自动运行只有全库校验通过后才能创建本地 Git 提交；只提交本次报告事务，不 push 或改写历史。
11. 正文引用统一使用 CommonMark 内联链接，例如 `[来源](path)`、`[事实](facts.md)`；禁止使用非 CommonMark 的脚注语法 `[^id]`。链接目标与 frontmatter 的 `sources[].resource` 使用同一相对路径。
12. 内容 profile 约束每个周期要回答的问题，不规定标题、顺序、栏目数量或逐项字段；不要为了满足模板保留空栏目或重复事实。

## 周期路由

始终完整读取 [OKF 输出契约](references/okf-profile.md)，再只读取目标周期的内容 profile：

- 日：读取 [day-report.md](references/day-report.md)。基于飞书证据形成汤少坤个人一天的编辑式复盘。
- 工作周：读取 [week-report.md](references/week-report.md)。覆盖周一至周五，回答各主题如何推进及为何得到当前结果。
- 月：读取 [month-report.md](references/month-report.md)。直接聚合自然月日报事实，回答状态变化、反复模式和取舍。
- 年：读取 [year-report.md](references/year-report.md)。聚合十二个月度事实，回答目标轨迹、转折、能力和经验候选。

当前 `week` 是与周六 timer 配套的工作周，不含周末。周末日报仍进入月报。若要切换自然周，应作为独立调度迁移同时修改日期算法、timer 和已有周期定义。

## 日模式

默认采集前一个完整自然日：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py
```

指定日期回补：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py --date 2026-07-26
```

自动采集固定使用 `feishu/身份/accounts.yaml` 指定的 `work-report` profile 和 user 身份，不得依赖 lark-cli 当前激活账号。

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

日报在 `Asia/Shanghai` 固定安排于 08:05 或更晚。2026-08-15 的真实运行表明，App 在北京时间凌晨可能仍向 Agent 注入前一 UTC 日期；系统日期会压过本机脚本的正确本地日期，导致完整的昨日目标被误判为未来周期。若要把日报提前到 08:00 之前，必须先用一次真实计划运行确认 Agent 系统日期、本机时间和 `list_due_periods.py` 的 `today` 一致。

每次运行先确认 `feishu/logs/` 没有未提交改动，再列出应补的周期：

```bash
git status --porcelain=v1 --untracked-files=all -- feishu/logs
uv run .agents/skills/generate-periodic-report/scripts/list_due_periods.py --period <day|week|month|year>
```

`targets` 按时间升序返回。逐个处理目标，每个目标都必须：

1. 日模式运行 `collect_day.py --date <target>`；其他模式运行 `prepare_period.py --period <period> --target <target>`。
2. 完整读取命令返回的 runtime JSON、`references/okf-profile.md`、对应内容 profile 和 `references/prompts/<period>.md`，在当前 Agent 中生成产物。
3. 运行 finalize 和全库校验。校验失败时停止，不处理后续目标。
4. 按周期 prompt 只暂存 `feishu/logs/` 范围并创建本地提交；提交后再次确认该范围干净，再处理下一个目标。

`blocked` 表示从该周期起缺少完整下级事实。可以先完成它之前的 `targets`，随后必须报告阻塞并停止，不得跨越缺口。`skipped_initial_incomplete` 只记录自动化启用前的初始化残缺周期，不要求自动回补。若 `targets` 为空，不修改仓库；报告当前无到期周期以及可能的 `blocked`。

## 旧调度回退入口

以下脚本保留给 systemd 回退和人工排障，不用于 Codex App 定时任务：

```bash
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh day
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh week
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh month
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh year
```

自动入口串行执行并要求 `feishu/logs/` 起始状态干净。旧周报的最终事实、分析和简报已迁入 `feishu/logs/weeks/`，`周报/` 只保留本机 raw/drafts 等历史证据，自动流程不改写它。
