# LifeKernel OKF 输出契约

`feishu/logs/` 是 OKF v0.2 bundle 根；`evidence/` 是来源存储，不参与概念发现。

## 类型与来源层级

| Period | Facts type | Analysis type | Facts primary inputs |
|---|---|---|---|
| day | `Daily Fact Record` | `Daily Analysis` | 当日 draft/raw；2026-10-02起加本人复盘对话 |
| week | `Weekly Fact Record` | `Weekly Analysis` | 周六至周五的 7 份日报 facts |
| month | `Monthly Fact Record` | `Monthly Analysis` | 月初边界之间的全部日报 facts |
| year | `Yearly Fact Record` | `Yearly Analysis` | 年初边界之间的 12 份月报 facts |

事实可以额外引用一份上一同周期稳定 facts 作为 `period-baseline`。Analysis 必须只有一个 source，即同周期 facts。

## Facts frontmatter

```yaml
---
type: Weekly Fact Record
title: 2026-W31 周事实记录
description: 2026-W31 飞书活动中提取的可追溯事实
tags: [report, weekly, work]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-08-01T10:00:00+08:00
sources:
  - id: day-0725
    resource: ../../../days/2026/07/2026-07-25/facts.md
  - id: period-baseline
    resource: ../2026-W30/facts.md
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-25T08:05:00+08:00
  end: 2026-08-01T08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
---
```

仅在必需输入成功读取时使用 `status: stable` 和 `coverage: complete`。输入部分失败时使用 `status: draft` 和 `coverage: partial`。只有汤少坤明确人工复核后才可增加 `verified`。

项目证据按单日单来源验收：每天每个纳入提取的信源恰好一个 `job_id=<source>-<date>`。LifeKernel 一个 agent 读对话；DATGS 一个 agent 同时读对话与 Git，不额外 spawn。`input_path` 为 `source-day.json`，入口含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]` 和 `git_changes` 数组；Git 每项含 `detail_path` 与 Git 元数据，不内嵌 patch，detail 保存该 commit 的提交说明、文件变化和完整文本 diff。job 另有 `git_scope_path`，保存只读范围、冻结 refs 和限制；`output_path` 为一份统一 `events.json`。同一 agent 在本 job root 内必读 DATGS scope、全部 messages 和每个 Git detail，对照 Git 与对话，再按 call_id/record_id 从对应索引定位 detail_path、按需核实工具证据；独立 checkpoint 保存 scope 已读状态、已读 thread/commit 及分段位置、已核实 record、待核实项和恢复状态，不进入事件 schema 或正式 facts。

成功空来源也保留 job，可直接空输出并 accept；失败、未读完或未验收来源不能用空结果声明完整覆盖。DATGS 的 `source_status` 必须分别保存 `components.codex` 与 `components.git` 的覆盖，只有两组件均成功且均为空才可视为成功空来源。Git 失败不能被对话成功或事件 accept 掩盖；任一必需组件 partial，来源与日报均 partial。父任务负责跨来源归并，保留各来源引用、冲突和缺口，不要求子任务回传全量 raw。任意截断只限制可支持的结论，不能据此断言系统没有某项功能。来源配置为 `active` 时，从 `enabled_from` 起执行正式项目证据采集；其他状态仅使用飞书。DATGS 的 `git.enabled: true` 不单独打开发布闸，来源启用也不代表七日历史补写已完成。该来源发布合同不改变定时；晚间复盘调度按2026-10-02的新授权执行。

默认 messages 正文只含真实用户消息和每轮明确标记的 assistant final；commentary 与工具正文只在疑点核查时回读。缺 final 标记的旧消息保留索引定位及覆盖限制，不按位置猜测。AI 最终回复中的完成声明仍是 statement。

主编译的 `evidence_markdown` 在 Git 事件旁链接原始记录（`../records/...json`），不重复嵌入完整 patch；原文保留在 ignored 目录，主任务默认读事件、必要时才回查。对话仍采用原有引用片段；正式 facts 按既有 `sources[].resource` 契约引用对应证据 draft。

Git 输入记录的 `kind=git_commit` 不改变事件 `kind` 的既有枚举。事件 `evidence_level` 增加 `observed_git_change`，须引用已实际读取且支持 claim 的 `git_commit` diff，且至少一条引用满足 `git.patch_complete=true`；仅有提交说明而 diff 读取失败时，元数据可作为 `statement` 并保留 partial，不能当作已观察代码差异。`observed_tool_result` 仍须引用相应 `tool_result`。事件 `time` 原样匹配至少一条非背景引用记录的 `timestamp`，Git 记录使用 committer time。Git 观察只证明被引用 diff 可见的变化，不证明测试通过、合入主线、部署或最初编写时刻；提交说明中的声称不能代替 diff。保留全部作者与提交者的归因边界，不默认归给用户；merge 第一父 diff 注明可能包含他人工作。

Git 覆盖限定为 DATGS 开发机采集时本地 heads/remotes 与 HEAD 可达的已提交历史，先固定 refs OID，再按精确 `day_window` 的 `[start, end)` 筛选 committer time，跨分支 OID 去重。refs 是采集时状态，不是历史发布证据；不 fetch、checkout、远端写入，不采当前未提交内容。binary 只记录变更提示，缺对象、shallow 或读取失败记为 partial。LifeKernel Git 未授权；首轮日期保持 `2026-08-30` 至 `2026-09-05`。原始 patch、逐 commit 元数据与中间事件仅留 ignored 目录，不进入 Git；正式 facts 必须继续检查敏感信息。

### 日事实的证据 run 绑定

日报 facts 必须在 `x-lifekernel` 中增加 `evidence_run`，值为最终 sealed runtime 的 `run_id` 原值：

```yaml
x-lifekernel:
  period: day
  # 其他既有字段照常保留
  evidence_run: "<runtime.run_id>"
```

自2026-10-02起，日 facts 还必须引用已结束对话的 `personal-reflection` 来源；其 `resource` 取 `daily_review.py show` 追加的记录。等待本人期间不生成正式 facts/analysis。对话补充与可变 review manifest 分开保存，不改 sealed 采集 manifest；结束对话不等于本人审阅报告。

此字段标识本份日事实实际编译的证据 run，供欠账检查定位对应 manifest；complete、partial、续跑和手动历史补写均须填写。不要根据 latest 指针猜测，不沿用上一版 facts 的值；使用 `--reuse-feishu-manifest PATH` 时，也应填新 seal 返回的 run_id，而非被复用的历史飞书 run_id。runtime 缺少 run_id 时停止编译。旧日报缺少该字段时不能凭最新 run 补写，须核对实际编译证据后再处理。

该字段只要求写入日报 facts；analysis 仍只引用本周期 facts，周、月、年仍按下级 facts 聚合，不虚构单一采集 run。

恢复 prepared 时还须匹配来源组件合同；旧 DATGS 对话-only prepared 或快照缺少 Git 采集覆盖，必须 recollect 建立新事务，不能给旧数据补标 Git complete。sealed 证据保持不可变，按原合同和覆盖解释；需要 Git 的新报告绑定新采集并 seal 的 run，不改写旧 run 或沿用其完成状态冒充新合同覆盖。

## Facts body

```markdown
# <周期>事实记录

> 时间范围: YYYY-MM-DD HH:MM ~ YYYY-MM-DD HH:MM（不含结束时刻，Asia/Shanghai）
> 生成时间: YYYY-MM-DD HH:MM

## 主题: <主题名>

### 时间线
- **MM-DD HH:MM** | <地点> | <人物>: <事实>。[来源](<相对来源路径>)

### 当前状态
- 状态: <已完成、推进中、阻塞、待确认或已转交>
- 结果或产出: <结果>
- 待跟进: <待办或“无明确待跟进”>

## 遗留事项状态

## 零散事实

## 数据覆盖与缺口
```

重要事实必须用 CommonMark 内联链接指向对应 `sources[].resource`，链接目标与 frontmatter 使用同一个相对路径。引用基线时明确说明该状态来自上期；需要引用且本期无新证据的旧状态注明当前待确认，不得写成仍然有效的当前事实。日报的“遗留事项状态”是可选节，仅承载尚未在当日主题中说明的、有新证据的状态变化；省略无变化条目不表示事项已完成。周、月、年继续按各自 profile 核对跨周期遗留事项。禁止 `[^id]` 等脚注扩展语法。

正文提及 PR、文档、任务等已有标题的对象时，优先将标题作为 CommonMark 链接文本，直接表达事项内容；编号只在追溯或区分对象确有需要时放在标题后补充。Facts 的标题链接指向对应 `sources[].resource`，analysis 的标题链接指向同周期 `facts.md`。例如 `[修复管理员可见写作任务无法访问](facts.md)（PR #763）`，避免用 `PR #763` 单独充当事项名称。

常规测试通过及其数量、通过率不进入任何周期的 facts 或 analysis，也不能作为成果、质量或重要性的代理。原始测试记录仍可供内部校验；只有失败、回归或环境异常实质改变事项状态、否定完成判断或造成阻塞时，报告才保留异常及其影响。

## Analysis frontmatter

```yaml
---
type: Weekly Analysis
title: 2026-W31 周分析
description: 基于 2026-W31 周事实记录形成的工作复盘
tags: [report, weekly, analysis]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-08-01T10:00:00+08:00
sources:
  - id: period-facts
    resource: facts.md
    title: 2026-W31 周事实记录
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-25T08:05:00+08:00
  end: 2026-08-01T08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
---
```

Analysis 的每项重要判断都通过指向 `facts.md` 的 CommonMark 链接回到同目录事实记录；链接文本可以使用具体事项标题，也可以使用“事实”等上下文标签。对应周期 report profile 只定义分析目标和应回答的问题，不规定标题、顺序、栏目数量或逐项字段；正文可以按当前内容自由组织。

`x-lifekernel.start` 和 `x-lifekernel.end` 必须保留带时区的 ISO 8601 时间戳，采用左闭右开区间 `[start, end)`。Scheduled 的实际启动时间只负责触发，不得替代或平移运行时上下文给出的覆盖窗口。

`finalize_period.py` 会把 analysis 渲染为同一周期目录中的 `visual.html`，与 `facts.md`、`analysis.md` 放在一起。每份日报、周报、月报和年报分别生成自己的页面，不生成混合多个周期的 HTML 总目录。渲染器只依赖 Markdown 本身：有二级标题时生成分区和目录，无二级标题时显示完整正文，因此可视化不构成新的正文格式约束。
