---
name: generate-periodic-report
description: "生成 LifeKernel 飞书日、周、月、年汇报。日模式采集飞书 raw 并编译为可追溯 OKF 事实与分析；周、月、年模式只聚合已生成的下级事实，不重新访问飞书。用于自动日报、周报、月报、年报、缺失周期回补和 OKF 汇报知识库维护。"
---

# LifeKernel 周期汇报

将飞书活动编译为可追溯的 OKF v0.2 知识文件。只允许日模式访问飞书和创建 raw；周、月、年只能读取已生成的事实文件。

## 核心规则

1. 将 `feishu/logs/evidence/` 作为不可变证据层，将 `feishu/logs/` 其余部分作为独立的 OKF 日志 bundle；校验和索引必须排除 `evidence/`。
2. 事实和分析分离。先写 `<period>-facts.md`，再让分析文件只引用同周期事实文件。
3. 周和月直接聚合日报事实；年聚合月度事实。禁止聚合下级 `analysis.md`。
4. 每条重要事实必须使用与 `sources[].id` 对应的 Markdown 脚注。
5. 不把未验证的推断写成事实；缺失输入或采集失败必须在覆盖说明中列出。
6. 所有输出完成后运行 `finalize_period.py`，再运行全库校验。
7. 日采集固定使用 `feishu/身份/accounts.yaml` 指定的 `work-report` profile 和 user 身份；不得依赖 lark-cli 当前激活账号。
8. 自动运行时，只有全库校验通过后才能按对应 prompt 创建本地 Git 提交；只提交本次报告事务，不 push 或改写历史。

## 日模式

默认在凌晨执行，采集前一个完整自然日：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py
```

指定日期回补：

```bash
uv run .agents/skills/generate-periodic-report/scripts/collect_day.py --date 2026-07-26
```

如需显式覆盖 profile，使用 `--lark-profile`；自动任务不得覆盖 `work-report`。

命令输出 JSON 运行上下文。读取其中的 `manifest`、`draft_sources`、`facts_output` 和 `analysis_output`：

1. 读取 manifest 确认采集范围、当前用户、覆盖状态和失败数据源。
2. 读取全部 `draft_sources`；证据不足时回查同一 run 的 raw。
3. 按 `references/okf-profile.md` 写日报事实和日报分析。
4. 用实际使用的 draft 构造 `sources`，不要机械列入未读取文件。
5. 完成后运行：

```bash
uv run .agents/skills/generate-periodic-report/scripts/finalize_period.py \
  --facts <facts_output> --analysis <analysis_output>
```

周五日期的日采集会额外获取团队周报入口与 Release 快照，仍然保存在该日证据目录。

## 周、月、年模式

准备一个已完成周期的输入：

```bash
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period week
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period month
uv run .agents/skills/generate-periodic-report/scripts/prepare_period.py --period year
```

默认目标：

- 周：周六或周日运行时取当前周一至周五；工作日运行时取上一工作周。
- 月：上一个自然月。
- 年：上一个自然年。

也可用 `--target` 指定 `YYYY-WNN`、`YYYY-MM` 或 `YYYY`。命令在输入缺失时返回非零，不允许绕过；先用日模式或下级周期模式补齐。

读取命令输出的全部 `inputs`，按主题合并跨日或跨月事实，然后写 `facts_output` 和 `analysis_output`。上层 `sources[].resource` 使用 OKF bundle 根路径，例如 `/days/2026/07/2026-07-26-facts.md`。

## 汇总要求

事实文件按主题组织，每个主题包含：

- 时间线
- 当前状态：已完成、推进中、阻塞、待确认或已转交
- 结果或产出
- 待跟进
- 对应来源脚注

分析文件包含总览、主要进展、风险与阻塞、协作观察和下一周期建议。每个重要判断必须引用事实文件中的主题或事实，不得直接引用 raw。

## 校验与导航

```bash
uv run .agents/skills/generate-periodic-report/scripts/validate_bundle.py
```

`finalize_period.py` 会验证两个输出、重建各级 `index.md`，并更新根 `log.md`。不要手工维护生成的索引。

## 自动运行

Linux 定时入口：

```bash
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh day
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh week
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh month
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh year
```

指定周期回补时传入第二个参数：

```bash
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh day 2026-07-30
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh week 2026-W31
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh month 2026-07
.agents/skills/generate-periodic-report/scripts/run_codex_automation.sh year 2025
```

定时器模板位于 `assets/systemd/`。先手工完成一次日模式和周模式，再启用 timers。

自动入口会串行执行所有周期，并要求 `feishu/logs/` 在运行开始前没有未提交改动。Agent 在生成、finalize 和全库校验通过后，按照周期 prompt 检查并提交本次报告事务。手工调用采集或准备脚本本身不会自动提交。

## 参考

- 输出契约和模板：`references/okf-profile.md`
- Codex 定时提示词：`references/prompts/`
- 旧 `周报/` 目录只作为历史资料保留，不在自动流程中改写。
