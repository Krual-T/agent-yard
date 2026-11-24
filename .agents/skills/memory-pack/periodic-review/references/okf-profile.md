# LifeKernel OKF 输出契约

本文件仅用于既有封存证据报告及明确要求的历史处理。新的 Wiki 阅读式复盘按 [实例流程](instance-automation.md)与 [分析办法](review-guide.md)执行，使用普通 Note，不要求下述全来源采集或下级报告完整性合同。

`wiki/journal/` 是统一 `wiki/` OKF v0.2 bundle 中的周期报告目录。正式 facts、analysis 和本人 reflection 全文在此维护；原始证据、run manifest、latest、archive 与 review 状态归入 RustFS 的 `data/daily_log/YYYY/MM/DD/`，不参与知识概念发现、不进入 Git、不留常驻本地副本。上传前材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，核验成功后清理，失败保留现场。`data/...` 是 `lifekernel` 桶中的对象 key，不要求本地同名目录；已归档来源在 `sources[].resource` 和正文使用同一个 S3 URI。

2026-10-19迁移早期报告时，来源元数据中仅精确到日期的 `last_modified: YYYY-MM-DD` 改名为附加字段 `last_modified_date`，原日期值与精度保留。OKF标准字段 `last_modified` 只保存原本就有的带时区时间戳；不能补造零点或用采集时间替代来源修改时间。报告正文和 sealed manifest 不作此字段转换。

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

项目证据先按上下文预算分片，再逐片验收：source-plan.json将对话与Git分开，按线程/消息或提交/文件/hunk打包，超大记录以连续text_range拆分，不丢原文。每job默认必读96KiB UTF-8 bytes，另留Prompt/schema、推理、回查和输出空间；小宿主通过prepare的project-input-bytes参数下调。小单组件/空来源可保留source-date，其余为source-date-component-sequence，任务数随体量变动。input仍为source-day.json，只列本片conversations或git_changes、预算及原始record_id/time/range；git_scope_path指含范围限制的refs摘要，完整refs留原证据层。每片独立output/checkpoint，子Agent只读本job全部可见必读层，工具仅按疑点定点回查，不读取其他片或完整巨commit。checkpoint记录已读范围（无事件也记）和待核查项，不进入events/schema或facts。seal核对计划jobs及原文连续覆盖，结构通过仍不替代语义验收。

成功空来源也保留 job，可直接空输出并 accept；失败、未读完或未验收来源不能用空结果声明完整覆盖。DATGS 的 `source_status` 分别保存 `components.codex` 与 `components.git`，DARPA 前后端各自仅保存 `components.git`；只有所有启用组件均成功且均为空才可视为成功空来源。Git 失败不能被对话成功或事件 accept 掩盖；任一必需组件 partial，来源与日报均 partial。父任务负责跨来源归并，保留各来源引用、冲突和缺口，不要求子任务回传全量 raw。任意截断只限制可支持的结论，不能据此断言系统没有某项功能。来源配置为 `active` 时，从 `enabled_from` 起执行正式项目证据采集；其他状态仅使用飞书。`git.enabled: true` 不单独打开发布闸，来源启用也不代表历史报告已补入。该来源发布合同不改变定时；晚间复盘调度按2026-10-02的新授权执行。

默认messages含user角色记录与每轮明确final，但role不代表本人身份。子Agent内部派发/转述不能当作汤少坤决定，继承真人消息需原始直接来源支持；未知不强归本人。commentary/工具只按疑点回查，缺phase不猜final；助手完成声明仍statement。

主编译只分批读事件draft，不重新全量读原文。evidence_markdown为Git和对话放相对原记录/分片链接，Git不嵌patch，对话引用最多1200字符；展示限幅不表示原证据缺失。draft量大时按预算逐批整理有引用的主题/时间线，再合并主线，保留反向纠正、冲突、主体与证据强度；仅疑点回查具体record/range。正式facts继续按sources.resource引用对应draft。

Git 输入记录的 `kind=git_commit` 不改变事件 `kind` 的既有枚举。事件 `evidence_level` 增加 `observed_git_change`，须引用已实际读取且支持 claim 的 `git_commit` diff，且至少一条引用满足 `git.patch_complete=true`；仅有提交说明而 diff 读取失败时，元数据可作为 `statement` 并保留 partial，不能当作已观察代码差异。`observed_tool_result` 仍须引用相应 `tool_result`。事件 `time` 原样匹配至少一条非背景引用记录的 `timestamp`，Git 记录使用 committer time。Git 观察只证明被引用 diff 可见的变化，不证明测试通过、合入主线、部署或最初编写时刻；提交说明中的声称不能代替 diff。保留全部作者与提交者的归因边界，不默认归给用户；merge 第一父 diff 注明可能包含他人工作。

patch_complete描述原采集完整，不表示某个提取job含整份提交；有text_range时观察仅限实际可见文件/hunk，不支持推断其他分片不存在功能或整commit完成。某片失败使对应组件、来源与日报partial；组件collection_status与extraction_status分开，不把冻结采集成功等同于提取成功。

Git 覆盖限定为开发机 DATGS 后端、DARPA 前后端三个配置仓库的本地 heads/remotes、入口 HEAD 与全部已登记 worktree HEAD 可达的已提交历史，包含游离 HEAD。先固定 OID，再按精确 `day_window` 的 `[start, end)` 筛选 committer time，同仓库跨分支与工作树按 OID 去重。refs 是采集时状态，不是历史发布证据；不 fetch、checkout、远端写入，不采当前未提交内容。binary 只记录变更提示，缺对象、shallow 或读取失败记为 partial。LifeKernel Git 与 DARPA Codex 会话不在范围内；首轮日期保持 `2026-08-30` 至 `2026-09-05`。原始 patch、逐 commit 元数据与中间事件仅留 ignored 目录，不进入 Git；正式 facts 必须继续检查敏感信息。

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

新sealed manifest用 `required_sources` 固定该run采集时的来源清单，bundle校验按这一清单核对source_status；旧manifest未存该字段时沿用其实际登记的来源。启用新信源不使原来飞书范围内合法的报告失效，也不改写旧sealed证据。欠账扫描仍按当前来源合同检查覆盖，将历史待补与结构无效分开。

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

重要事实必须用 CommonMark 内联链接指向对应 `sources[].resource`。已归档证据使用 S3 URI，Wiki 正文与未归档材料使用相对路径，正文目标与 frontmatter 完全相同。校验器核对日、run、原清单和补充来源归属，并批量 stat 已引用对象；常规检查不下载原件。引用基线时明确说明该状态来自上期；需要引用且本期无新证据的旧状态注明当前待确认，不得写成仍然有效的当前事实。日报的“遗留事项状态”是可选节，仅承载尚未在当日主题中说明的、有新证据的状态变化；省略无变化条目不表示事项已完成。周、月、年继续按各自 profile 核对跨周期遗留事项。禁止 `[^id]` 等脚注扩展语法。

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
