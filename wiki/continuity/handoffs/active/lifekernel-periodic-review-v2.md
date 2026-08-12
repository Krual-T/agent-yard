---
type: Continuity Handoff
title: LifeKernel 周期复盘 v2 改造
description: 恢复日周月年复盘质量改造的原因、分层设计、实现状态和首次自动运行验证项
tags: [continuity, lifekernel, periodic-report]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-13T00:32:00+08:00
sources:
  - id: redesign-conversation
    resource: conversation://lifekernel/2026-08-01-periodic-review-redesign
    author: human:tang-shaokun
    last_modified: 2026-08-01
  - id: report-skill
    resource: ../../../../.agents/skills/generate-periodic-report/SKILL.md
    author: system:lifekernel
    last_modified: 2026-08-12
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: system:lifekernel
    last_modified: 2026-08-01
  - id: first-v2-day
    resource: ../../../../feishu/logs/days/2026/08/2026-08-01/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-02
  - id: second-v2-day
    resource: ../../../../feishu/logs/days/2026/08/2026-08-02/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-03
  - id: third-v2-day
    resource: ../../../../feishu/logs/days/2026/08/2026-08-03/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-04
  - id: latest-friday-v2-day
    resource: ../../../../feishu/logs/days/2026/08/2026-08-07/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-08
  - id: first-v2-week
    resource: ../../../../feishu/logs/weeks/2026/2026-W32/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-08
  - id: legacy-week-import
    resource: ../../../../feishu/logs/weeks/2026/2026-W26/facts.md
    author: process:lifekernel-legacy-import
    last_modified: 2026-08-12
  - id: visual-prioritization-conversation
    resource: conversation://lifekernel/2026-08-13-periodic-review-visual-prioritization
    author: human:tang-shaokun
    last_modified: 2026-08-13
x-lifekernel-continuity:
  thread_key: lifekernel-periodic-review-v2
  state: active
  protected: true
  last_engaged_at: 2026-08-13T00:32:00+08:00
  value:
    continuity: high
    durable: medium
    rationale: 复盘设计与首份 v2 工作周产物均已通过结构校验，仍待用户按 W26 预期检查信息密度和可用性；分层和 profile 决定可长期复用，但也能从 skill 和测试重建。
  card:
    current: 汤少坤不喜欢首次概念中的 UI 表述、临时 HTML 位置以及日报和周报混在同一页面。渲染链路已改为每个周期在自身目录生成独立 `visual.html`，旧集中目录和混合原型已清除。
    decision: 日报与周报必须保持页面和职责独立；可视化文件与同周期 `facts.md`、`analysis.md` 共置，不建立跨周期 HTML 总目录。UI 暂用中性周期标签和原文结构，不固化“只需接住”“为什么需要你看”等未经确认的判断式文案。
    next: 继续分别讨论日报和周报应表达什么及采用什么视觉语法；先从其中一个周期做真实样本，不再用切换控件把两者并置。
---

# Handoff

## 前因

汤少坤觉得当前 `feishu/logs/` 的日报和周报不如旧 `周报/2026-W26/本周分析.md`，尤其缺少每个主题的人物、事实、过程、影响、风险和下周行动。检查发现新流程共用一份通用 OKF 模板，上级聚合会压缩独立状态变化；07-31 已成功采集约 39 KB 的 `【Release/0731】` 正文，但 `extract_drafts.py` 没有消费 `raw_weekly_context.json`，因此完全没进日报和周报的证据链。

## 用户意图

在每日持续获取飞书消息的前提下，建立一套不同时间尺度各司其职的日、周、月、年个人复盘，帮助汤少坤理解自己的处境、保持跨时间连续性、形成判断并推动行动，同时保留当前 OKF 的可追溯性和自动化。LifeKernel 不是面向他人的产品，不以团队汇报或通用读者为目标。

## 关键演进

1. 将共用 `okf-profile.md` 收缩为类型、来源层级和 frontmatter 契约，新增 `day-report.md`、`week-report.md`、`month-report.md`、`year-report.md` 四个内容 profile，由 SKILL 和各周期 prompt 路由。
2. 日报改为高召回事实账本；周报恢复“期初状态 -> 行动 -> 结果 -> 期末状态 -> 下周接续”的内容目标；月报关注趋势、反复问题和取舍；年报关注轨迹、转折、能力与经验候选。最初要求周主题逐项使用七字段，2026-08-12 已按用户决定退役该版式约束。
3. 日、周、月、年都可读取上一同周期稳定 facts 作为可选基线，用于标记遗留事项已完成、继续、放弃或待确认。
4. 周五采集会将固定周报入口和选中 Release 分别生成 draft。Release 保留完整可读快照；入口只有 `# Release` 时显式记为覆盖缺口。
5. `periodic-review/v2` 校验器继续检查 facts 主题的时间线、当前状态和周期来源层级，也允许且限定上一同周期 baseline；analysis 只校验非空、来源和 frontmatter，不再检查章节、顺序或周主题字段。历史 v1 报告继续按旧规则通过。
6. 日、周、月、年统一改为“周期目录 + 固定文件名”：例如 `days/2026/08/2026-08-11/facts.md` 与 `analysis.md`、`weeks/2026/2026-W32/facts.md` 与 `analysis.md`；索引停在周期目录的父层。
7. 正文来源从非 CommonMark 脚注扩展统一改为内联链接，链接目标必须与 frontmatter 的相对 `sources[].resource` 完全一致；analysis 使用 `[事实](facts.md)`，facts 直接链接证据、下级事实或基线。
8. 2026-08-12 汤少坤明确纠正上位定位：LifeKernel 是只为他服务的人生管理系统，不是产品。周期复盘因此不能以通用阅读、团队汇报或管理者消费为设计目标；团队活动只是其人生环境中的证据，只有在帮助他认识自身处境、判断、行动或长期连续性时才应进入面向他的复盘。
9. 2026-08-13 汤少坤进一步指出 Markdown 内容虽然很多，但无法分辨有用与无用，并表达更偏好通过可视化理解。用 08-11 日报和 W32 周报代入概念设计后，问题被明确为先做个人相关性和价值分诊，再做视觉表达：日报候选结构为“需本人接住的事 -> 影响判断的局势变化 -> 默认降噪内容”，周报候选结构为“本人直接相关主线 -> 各主题从问题到当前结果的轨迹 -> 跨主题判断”。该结构尚待用户反馈，未进入生成器。
10. 汤少坤否定了把日报与周报放在同一切换页面的表达方式，也不接受临时目录或集中可视化目录作为正式文件位置。实现已调整为每个周期目录内独立生成 `visual.html`；不再生成跨周期 HTML 总目录。首次概念中的判断式 UI 文案不作为设计基线。

## 已确认决定

- 来源 DAG 固定为：飞书 raw/draft -> 日 facts -> 周 facts 和月 facts -> 年 facts。任何 analysis 都不作为上级输入。
- 周报暂时保留周一至周五的工作周口径，因为当前周六 timer 和日期算法均以此为前提；自然周应作为独立迁移。
- 飞书消息数量不能用来推断工时、精力或重要性；团队进展不自动归因给汤少坤。
- 上期基线不是当前事实；本期无新证据时只能标记待确认。
- 不自动重写 W31 或正式 Wiki；历史回填和长期知识晋升需要汤少坤另行确认。
- 旧 W22-W26、W29-W30 的最终事实和分析及 W22 简报统一进入 `feishu/logs/weeks/2026/`；它们以 `legacy-import/v1` 标注，旧 `周报/` 仅保留 Git 忽略的 raw/drafts 等本机证据，不将历史成品冒充由日报聚合的 v2 周报。
- 每个周期使用独立目录，目录内固定使用 `facts.md` 和 `analysis.md`，可选附属最终产物使用语义文件名（当前只有历史 W22 的 `brief.md`）。
- 报告正文来源只使用 CommonMark 内联链接，不使用 `[^id]` 或 `[*^id*]`；本地来源必须使用相对路径并与 frontmatter 的 `sources[].resource` 完全一致。
- 日、周、月、年 analysis 的标题、顺序、栏目数量和表达方式自由；周期 profile 只保留内容目标，不为模板制造空栏目或重复事实。
- 可视化与正文生成解耦：同一渲染器读取任意 Markdown 分区，有二级标题时生成目录，没有时退化成完整正文；每份页面输出到自身周期目录的 `visual.html`，由 Git 忽略，不生成跨周期 HTML 总目录。
- 日报、周报、月报和年报都是汤少坤个人生命管理的内部工具，不是对团队或管理者的汇报，也不需要满足其他用户或市场的通用性。评价标准是它们是否改善汤少坤的自我理解、连续性、判断与行动。

## 当前状态

改造代码已在工作区完成，未创建 Git 提交（用户未要求提交）。22 项周期报告测试通过，`generate-periodic-report` skill 校验通过，现有 `feishu/logs/` OKF 全库校验为 0 错误、0 警告。使用真实 07-31 raw 在临时目录抽取后，Release draft 为 309 行且包含 DeepAgent、AlgoRAG 等正文。

07-31 日报和 W31 周报已于 2026-08-01 按旧 profile 生成。首份 v2 日报已于 2026-08-02 03:00 后处理 08-01 活动并以提交 `128402e` 入库，OKF 全库校验为 0 错误、0 警告。该日 manifest 为完整覆盖，但日历、妙记、任务和视频会议四份 draft 均为零记录，且没有群聊、私聊或文档内容 draft；产物正确地将上一日五项遗留标为待确认，因此验证了 v2 结构、来源边界和遗留状态逻辑。

第二份 v2 日报于 2026-08-03 处理 08-02 活动并以提交 `3afbda7` 入库，finalize 和 OKF 全库校验通过，结果为 0 错误、0 警告。该日完整 manifest 包含两条 DATGS开发组群消息和四类结构化来源零记录：报告将发版窗口安排与外部资料链接拆成独立主题，未把陈泽和揭熔阳的行动归因给汤少坤，对无正文链接明确保留上下文缺口，并将上一日五项遗留继续标为待确认。这验证了非零活动下的高召回、责任归因和缺口处理，但两条消息的样本仍不足以评价高活动日的信息密度。首份完整 v2 工作周报仍应为 W32。

第三份 v2 日报于 2026-08-04 处理 08-03 活动并以提交 `e91fb75` 入库，finalize 和 OKF 全库校验通过，结果为 0 错误、0 警告。该日完整 manifest 包含 19 条群消息、一条日历日程和一条视频会议记录；facts 独立保留八个主题，包括测试环境配置、意图澄清报错复现、`cx` 资源耗尽、agent 修正要求、会议与图片上下文缺口，并避免复制群聊明文凭据。上一日两个主题待办和五个更早遗留均被逐项分类，其中同步会因出现新日程与会议记录标为继续，其余六项因没有直接状态证据标为待确认。该样本验证了活动增加时的高召回、独立状态保留、责任归因和 analysis 压缩；下一验证重点收敛到 W32 周报。

2026-08-08 自动流程处理了 08-07 周五活动，日报以提交 `1f4b1b5` 入库，finalize 和 OKF 全库校验均通过，结果为 0 错误、0 警告。完整 manifest 包含 16 条群消息、一条日历、一条视频会议、可读的 373 行“【Release/0807】”快照，以及只有标题的固定周报入口；facts 将当天群聊事件与无历史 diff 的看板快照分开表述，独立保留 #664/#665、#666、同步会、DATGS 看板、AlgoRAG 孤儿任务和周报缺口六个主题。上一日主题及继承事项共 25 项，按 1 项已完成、6 项继续、18 项待确认分类，没有推定放弃或因相似描述误判闭环。该样本验证了周五 Release 证据、敏感字段不复述、基线遗留高召回和快照时间口径；W32 周报仍是七维度聚合质量的下一验证点。

2026-08-08 生成首份 v2 工作周报 W32，并以提交 `4e1b84e` 入库。facts 从 08-03 至 08-07 五份日报事实聚合出 11 个主题线程，保留 #657、#663、#664、#665、#666、SSE、`cx`、Sandbox、权限、AlgoRAG、同步会和固定周报入口等独立状态；W31 八个主题遗留均标为继续，没有凭本周沉默推定完成或放弃。analysis 只引用 W32 facts，为每个主要主题提供人物、事实、过程、影响、状态、风险和下一周期行动，并明确汤少坤只有 08-06 逻辑梳理请求这一项可见个人指派。finalize 和 OKF 全库校验均通过，结果为 0 错误、0 警告；当前还需汤少坤从实际使用角度判断密度和行动质量是否达到 W26 预期。

2026-08-12 完成旧周报成品归档迁移：W22-W26、W29-W30 共七周的最终事实和分析，以及 W22 简报，已从旧 `周报/` 移入 `feishu/logs/weeks/2026/`。迁移件保留原正文，补充 OKF frontmatter 和 `migrated_from`，facts 使用不可解析为本地文件的 `legacy://` 来源标识，analysis/brief 只引用同周 facts。校验器新增严格的 `legacy-import/v1` 分支，允许历史档案没有后来才建立的日 facts，同时拒绝它们混入普通 v2 来源 DAG；23 项测试和 OKF 全库校验均为 0 错误、0 警告。旧 `周报/` 现整体被 Git 忽略，只保留本机 raw/drafts 和附件。

2026-08-12 根据汤少坤的明确要求完成存储与引用语法整顿。现有 17 个日报周期和 9 个周报周期已迁入各自周期目录，facts、analysis 统一为固定文件名，W22 简报保留为 `brief.md`；所有报告正文的 `[^id]` 脚注扩展均改为指向 `sources[].resource` 的相对 CommonMark 内联链接。生成器、日/周/月/年路径算法、运行 prompt、索引器和校验器已同步；校验器会拒绝扁平旧路径、bundle-root 本地来源和脚注式引用。25 项测试通过，W32 输入准备返回新路径且为 ready，全库校验为 0 错误、0 警告。此次整顿不改变事实和分析的内容语义、来源 DAG、历史 evidence 清单或工作周口径。

2026-08-12 对“日报、周报、月报、年报是否在做秀”进行了一次价值链审计。审计区分了三层：事实是否真实、分析是否形成选择、选择是否进入行动与验收。日、周产物在前一层表现良好，也被个人总控简报作为输入；但暂无证据显示周报被稳定消费，或个人与团队因报告中的下一步而改变优先级、责任与验收。08-11 日事实对 45 项基线待跟进分类为 0 完成、5 继续、40 待确认，说明系统擅长防止虚假闭环，却缺少过期、弃置和主动求证机制。月报与年报尚无实际产物，当前只能审计设计，不能审计价值。

汤少坤随后明确补充：现有日报和周报的信息看不懂，也没有心情看。这不再只是“是否改变过决策”的证据缺口，而是已确认的用户层失败。根因是产物以审计者和系统维护者为默认读者：技术主题、PR 编号、责任边界、重复的证据限定和大量待确认被同时呈现，用户必须自己完成优先级排序和个人相关性翻译。

一屏可视化原型首次暴露出错误跟进：它将“AGENTS.md Prompt 备份”列为需汤少坤确认的动作。汤少坤明确说明，该消息只是一次性个人 note，目的是便于自己以后检索，不需要任何后续。这证明用户层不能把“曾经发出且未有后续证据”等同于“未闭环承诺”；必须区分个人 note、需追踪承诺和普通信息流转。

对原型和定时运行路径进一步核对后确认：当前“工作决策雷达”是根据 08-11 日报和 W32 周报手工提炼、再将内容直接写入交互 HTML 的一次性原型，还没有接入周期报告生成器。视觉布局可以确定性复刻，但“什么与汤少坤相关”的语义分诊尚未通过规则、结构化契约和真实反馈验证。飞书 CLI 支持 bot 身份发送 Markdown post 和 interactive card，但不能原样发送 Codex HTML；应让同一份结构化决策数据分别渲染为 Codex HTML 和飞书卡片。

当前自动化还有两条彼此独立的路径：日、周、月、年报 timer 只生成 Git 中的 Markdown 产物，不向聊天投递；08:30 个人总控 timer 才会在 `feishu-self` 模式下用 bot 身份向本人发送。2026-08-12 08:34 的总控简报已被飞书回读确认存在于名为“汤少坤的飞书 CLI”的应用私聊中。该流程使用 `codex exec --ephemeral`，因此不持久化 Codex session，也不会出现在 Codex 聊天历史。

2026-08-12 汤少坤进一步确认不希望限制日报和周报格式，只要求能够可视化。周期 profile、运行 prompt 和 v2 校验器已同步：保留不同时间尺度的内容目标、facts 证据结构和来源 DAG，退役 analysis 固定标题、顺序及周主题七字段。新增确定性 `render_reports.py`，在 finalize 时把任意结构的 analysis 渲染为响应式页面和总目录；无二级标题时仍能显示完整正文，标题明确包含风险、行动、结果或决定时只做视觉标记，不改写内容。现有 17 份日报和 9 份周报共 26 份页面已回补到 Git 忽略的 `feishu/logs/evidence/visualizations/periodic-reports/`，桌面 1365px 和手机 390px 的 Chrome 截图检查均无溢出。27 项测试、skill 校验和 OKF 全库校验通过。

2026-08-12 在继续讨论日报和周报时，汤少坤明确指出“本项目不是一个产品，而是一个人生管理系统，只为我服务”。此前用“产品、用户、团队或管理者汇报”理解报告属于框架错误。今后周期复盘首先要说明它在汤少坤个人生命管理中的职责；外部团队信息只按与他的处境、选择、承诺和长期目标的关系进入复盘，不为完整呈现团队活动而存在。

2026-08-13 汤少坤确认当前 Markdown 产物的核心阅读障碍是无法判断哪些内容有用、哪些没用，并表达可视化偏好。对现状复核表明，现有 `render_reports.py` 只根据 Markdown 二级标题分区并做风险、行动、结果和决定的视觉标记，仍然等权保留原始分析，不能替用户完成价值判断。已基于 08-11 日报和 W32 周报制作一份会话内概念：日报只突出一项本人明确承诺、三项局势变化，并把团队 PR 细节、重复证据限定及个人 Note 降噪；周报突出唯一可见个人主线，并用主题轨迹表达共同问题“变更快于验证”。概念中的具体分诊属于设计假设，尚未得到汤少坤确认，也未修改正式产物或生成链路。

汤少坤随后明确不喜欢该概念的 UI 表述和 HTML 放置位置，并质疑日报、周报为何混杂。已纠正实现边界：`render_reports.py` 现在把每份报告生成到同周期目录的 `visual.html`，例如 `days/2026/08/2026-08-11/visual.html` 和 `weeks/2026/2026-W32/visual.html`；删除集中式 HTML 目录、跨周期总目录及临时混合原型。页面只标识自身周期，不提供日报/周报切换。重建 26 份历史页面后，27 项测试和 OKF 全库校验均通过；HTML 继续由 Git 忽略，可随时重建。

## 未决事项

- 可视化目前是本机 HTML 阅读层，不进行语义改写；它解决浏览与导航，不保证原始分析本身足够简洁。需用后续真实阅读反馈判断是否还需要压缩内容。
- 需决定用户层的默认投递面：保留早间总控作为唯一入口，还是将日报和周报的可视化入口或卡片主动投递。不应在未确认阅读价值前同时增加多条提醒。
- 是否继续每日把所有待跟进递归搬入下一日，还是让日事实只记录新证据，由个人总控维护少量活跃承诺与等待项，尚未决定。
- 月报与年报尚无产物；在验证月度取舍能否产生实际决定之前，是否值得继续四级并行尚未决定。
- 当前 Codex 运行环境无法连接用户级 systemd bus，不能在本次任务中核对 timer 状态；代码和产物时间已独立验证。
- 是否用 v2 回填 W31，以及是否将工作周迁移为周一至周日自然周，尚未决定。
- 日级与周级复盘各自在个人生命管理中承担什么职责，以及它们与早间总控、承诺追踪和长期记忆如何分工，尚未重新定义。
- 首次“行动焦点 + 局势变化 + 降噪层 / 个人主线 + 主题轨迹”的混合 UI 原型已被否定，不能作为后续样式基线；其中“先分诊再可视化”的问题判断仍可继续检验。
- 语义分诊尚无正式结构化契约。必须能区分明确个人承诺、个人 Note、仅供知情的团队背景、影响本人判断的风险和纯证据限定，并保留不确定性，不能用简单关键词或未出现后续消息来判断。

## 下一步

1. 分开讨论日报与周报：先选一个周期，用真实样本确认它需要帮助汤少坤看见什么，以及适合的视觉表达和语言风格。
2. 再为另一周期单独设计，不共享页面、不预设同一信息架构；确认后定义各自最小语义分诊契约。
3. 用真实样本离线评测误报和漏报，并明确 facts、analysis、早间总控、承诺追踪和长期记忆的分工；通过后才接入自动投递。

## 深入资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`OKF 输出契约`](../../../../.agents/skills/generate-periodic-report/references/okf-profile.md)
- [`周期报告可视化渲染器`](../../../../.agents/skills/generate-periodic-report/scripts/render_reports.py)
- [`周复盘 profile`](../../../../.agents/skills/generate-periodic-report/references/week-report.md)
- [`日采集器`](../../../../.agents/skills/generate-periodic-report/scripts/collect_day.py)
- [`draft 抽取器`](../../../../.agents/skills/generate-periodic-report/scripts/extract_drafts.py)
- [`OKF 校验器`](../../../../.agents/skills/generate-periodic-report/scripts/validate_bundle.py)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`2026-W32 周事实记录`](../../../../feishu/logs/weeks/2026/2026-W32/facts.md)
- [`2026-W32 周分析`](../../../../feishu/logs/weeks/2026/2026-W32/analysis.md)
- [`2026-W26 历史周事实记录`](../../../../feishu/logs/weeks/2026/2026-W26/facts.md)
- [`2026-08-02 当日事实记录`](../../../../feishu/logs/days/2026/08/2026-08-02/facts.md)
- [`2026-08-03 当日事实记录`](../../../../feishu/logs/days/2026/08/2026-08-03/facts.md)
