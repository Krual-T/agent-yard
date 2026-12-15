---
type: Research Note
title: 日报新增信源影子观察（2026-09-08 至 10-08）
description: 保留新增项目信源的逐日语义审阅、归因问题与预算分片实测，状态截至 2026-10-08
tags: [lifekernel, periodic-review, evidence, source-expansion]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: source-rollout-request-20261008
    resource: conversation://codex/01a11a35-c982-7cd1-9f15-ba38024a2d35
    author: human:tang-shaokun
  - id: storage-cleanup-20261019
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
---

# 日报新增信源影子观察

本文保存 2026-09-08 至 10-08 的观察与续验记录，2026-10-19 从 `improvements/evidence/daily-report-source-expansion/observation.md` 迁入 Wiki。下文的 `pending-acceptance`、七日验收要求和未完成项描述当时状态；当前接入与发布状态以[周期复盘 v2 项目页](/semantic/entities/projects/lifekernel-periodic-review-v2.md)为准。记录中的旧 backfills 路径继续通过恢复链接指向 `tmp/periodic-review/`，不因正文迁移改写冻结证据。

- 观察发起：2026-09-08
- 对照窗口：2026-08-30 08:05 至 2026-09-06 08:05（Asia/Shanghai）
- 基线：现有飞书-only 正式日报
- 处理组：相同飞书快照 + LifeKernel Codex 对话 + DATGS backend Codex 对话及已提交 Git 变更
- 发布状态：`pending-acceptance`；影子结果通过七日语义验收前不进入自动日报

## 判断问题

1. 新信源是否补回飞书日报遗漏、但足以改变当天理解的独立主线或状态转折？
2. 新内容是否只是重复飞书已经记录的工作流水，导致篇幅增长但阅读价值不增？
3. 对话中的助手声明、Git 提交和团队行动是否被错误归因给汤少坤？
4. 事件时间是否严格落在日报窗口，是否把后续完成状态倒灌到当天？
5. 阅读层能否更快恢复“当天真正发生了什么、为什么重要、下一步自然是什么”？

## 聚合指标

- `missing_mainlines_recovered`：基线中不存在、处理组新增且有证据支持的独立主线数。
- `state_transitions_recovered`：补齐的决定、纠正、阻塞解除或结果转换数。
- `duplicate_or_low_value_additions`：与飞书重复或不改变理解的新增段落数。
- `attribution_or_time_errors`：抽查发现的责任归因或窗口归属错误数；发布要求为 0。
- `analysis_length_change_pct`：阅读层字符数变化，仅作为噪声提示，不直接代表质量。
- `source_coverage`：两项目七个来源日的 accepted/partial/failed 状态。

常规测试通过、数量和通过率不计入“补回主线”或“状态转换”，也不进入日报正文；只有失败、回归或环境异常实质改变状态时才计入异常影响。

三日只判断方向，七日用于决定是否启用、修订或放弃。最终判断仍需结合实际阅读体验，不能由篇幅或事件数量代替。

## 2026-10-08 续验记录（尚未发布）

本人在 `conversation://codex/01a11a35-c982-7cd1-9f15-ba38024a2d35` 再次明确要求接入两项项目来源。范围保持原合同：本地 LifeKernel Codex 对话，开发机 DATGS backend Codex 对话与已提交 Git；不加 LifeKernel Git、其他项目、设备或定时器。

真实 2026-10-05 冻结采集成功：LifeKernel 3 个对话、15 条默认正文、133 条标准化记录，提取27条statement事件；DATGS 对话和 Git 均成功为空。试采发现新夜间窗口把 job 日期误写成窗口起点前一天，已以日报标签显式构造 job ID，修复提交 `415bf07`。修复后的事务复用同一快照和同日飞书封存证据，位于 `feishu/logs/evidence/backfills/20261008-project-source-rollout-live/verified-bundle/`，run为`live-verified-2026-10-05`；两个job已accept，事务sealed complete，无采集/提取失败。complete不是语义零错误，见下述内部派发主体风险。初始错误标签事务保留，不用于验收；未刷新正式10-05待聊证据或成稿。

本轮七日原事务收口为10/14 jobs accepted、1 failed、3 pending：LifeKernel七日全部accepted；DATGS 08-30、08-31与09-05成功空来源accepted，09-01 failed，09-02/03/04未派发。08-30、08-31、09-05已sealed complete，09-01已sealed partial，其他prepared保留。没有编译完整影子日报，不能将这项进度当作七日完成或发布验收。

### 已完成的主任务语义审阅

- 08-30：新证据将“刚提交、应该已推送”收窄为四个本地提交、未发现远端分支包含最新 HEAD；同时保留迁移/schema drift 和规范问题造成的未闭环状态。旧已 sealed 事件中的常规测试通过信息仅供内部验收，编译时不复制进日报。
- 08-31：补回飞书分析完全遗漏的蓝藻论文入库、本人不能承担专业蓝藻复核的纠正，以及错误模式专家与 Oracle gap 建议。架构建议尚未冻结，健康照片相关判断不能成为确诊。DATGS 将本人提交与潘孝权、xin007-kong 的工作分开，保留公开合同回退而非直接声称前后端闭环。飞书分析将审阅概括为仅展示建议，但晚间对话进一步明确由主Agent串行调用reviewer与revision_reviser、至多一次不要求用户确认的返修且只有审阅返修可直接提交新Head；同日Git差异支持这一有限自动返修变化，编译要保留最终边界而非停在较早方案。
- 09-01 LifeKernel：补回蓝藻通用增强与 E1/E2 尚未训练的区分、本人对 MAE 毕设动摇及转向 Agent 候选调查、要求先看公开 benchmark/数据集并考虑导师认可与算力完成性的纠正；另有全球治理论文转换、发送和评阅。尚未定题，不把并行助手候选建议写成决定；转换/发送声明仍是 statement。
- 09-02 LifeKernel：补回本人质疑助手临时命名并擅称“采用 EDR”、Wiki-memory/元记忆研究、双草稿根因与版本时间线的纠正、撤回越界修改授权，以及未知历史耗时被显示为小于1秒但仍未修的状态。与飞书“两个草稿任务完成”存在范围差别，最终报告须保留调查纠正而不据任务状态断言全部历史问题消失。平行助手建议收敛为脉络，不逐条放大。
- 09-03 LifeKernel：补回部署前检故障、本人两项明确修复授权、恢复部署声明与 Squid 拉取超时限制，以及从 Humanizer 转为仅保留 ai-writing-rules 的明确选择和题材方法纠正。助手报告恢复主进程不等于全部 Sandbox 能力正常；脚本提交未推送保持 statement，待与同日 DATGS diff 对照。重复审阅意见不独立成为成果。
- 09-04 LifeKernel：补回 DATGS edit 大文件兜底对 writer 不可用、PDF 审阅坐标与 Markdown 锚点的区别、开发者 Wiki 只有候选而尚未应用，以及本人要求以 AI4SS 改动前 baseline 核对原项目制的纠正。尤其不能把“Task 仅用户点击才启动”当成旧后端不变量：最终调查声明是创建关联执行 Thread 就会推进状态；Research Field 也不是旧模型已有实体。图像设计与飞书主线重叠，保留实际授权、设计完成声明和未实施状态，不再展开每份并行建议。全部54事件均为 statement，没有把源码调查完成声明升级为工具观察。
- 09-05 LifeKernel：72条statement事件、18/18 conversations完整。补回个人能力与实习岗位调研，以及本人“学校南京江宁、求职仅南京/上海”的纠正；旧飞书分析只有设计、UI和模型交流，没有这条个人主线。另补回明确下周计划、AI4SS图示迭代中本人要求八类产出归档/去重成果区/默认对话框的决定，以及本机和开发机模型切换、CLI升级与fallback纠正。公司周报仍是草稿未发送，岗位薪资与在招状态只是当时助手调研声明，不能当当前招聘结论；支线收到主任务转发的纠正不等于汤少坤本人表态。未采纳课程、架构及岗位建议收敛处理，不把并行报告展开成阅读主线。

### DATGS 09-01 提取失败与发布决定

原agent经过唯一一次恢复后，完整读完29/29 conversations与10/15 commits，保存96条partial事件；仍有编号3、4、5、6、9的提交正文未读完，合计3,090,532字符。停止原因是本轮上下文额度不足，不是网络、采集失败或总耗时。未读提交的连续位置均为0，仅少量与已完整读过的diff section精确相同的段落得到复用；没有输出未读提交的observed_git_change。

恢复额度已耗尽，父任务没有再次恢复、替换或通过新job规避额度。已将job标为`agent_failed`，并将09-01事务sealed为partial：LifeKernel验收来源继续保留，DATGS partial输出仅作诊断、不进入已验收draft。manifest中DATGS codex/git组件complete仅指冻结采集成功，不表示事件提取成功；来源整体和当日覆盖均为partial。

原“完整来源日同一agent + 恢复至多一次”协议无法承载真实长diff。此前仅区分上下文续读与失败重试的建议，已被用户2026-10-08的纠正取代：必须提前规划上下文并拆分Git与对话，不能一次性读取。原sealed partial不改，09-02/03/04 DATGS原事务未继续派发。

### 内部派发消息的主体归因风险

10-05事件[0]将记录`codex-lifekernel:01a10ad0-9923-7dd3-8468-27d9dcfefa69:7`的论文只读精查任务提取为`actor: user`、`kind: decision`。同run的records/index保留`parent_thread_id: 01a0fac0-7f86-7822-99f5-0c241cd486cd`；原始session_meta明确`source.subagent.thread_spawn`、depth=1、agent_nickname=Ampere。文本为子任务限制并转述“用户要……”，不能直接当作汤少坤亲自发出的决定。原始父派发调用尚未定位，不凭此推导本人完整授权范围。

定点代码回查：codex_records.py保存原始消息role与parent，但source_day.py生成的messages.md只标user/assistant，未展示父子来源；shared Prompt以实际主体为准，却未明确内部派发区别。09-05也已发现支线收到主任务纠正却标user的事件。因此结构accept不能证明语义归因正确，需在新事务重新提取该类事件，不能改写sealed输出。

现已在默认阅读层显示已有parent来源，Prompt区分派发/转述与本人表态，validator拒绝仅child user支持的本人statement，真人继承消息需直接来源。没有按parent全删子线程；合成回归已过，10-05真实语义重新提取仍待完成，发布开关未改。

### 2026-10-08 预算分片协议实测

已在现有source_day/prepare/accept/seal上实现扁平多job，Git和对话分开，按线程/消息和提交/文件/hunk尽量打包；超大单记录拆连续text_range，不丢字、不改原record_id/time。默认必读96KiB UTF-8bytes，另留Prompt/schema16、工具回查24、输出24、推理32KiB；保守token上界，不声称精确计数，小宿主可用project-input-bytes下调。每片独立checkpoint/output，source-plan校验全量必读原文覆盖、jobs齐全和真实文件字节预算。完整refs仅存档，scope摘要保留除refs外原字段；主编译draft不用巨大原文，分批读事件、短引用与链接。

真实09-01同冻结快照的新隔离prepared run：`20261008-context-budget-v2/bundle/.../.incomplete-context-bounded-2026-09-01`。全量必读覆盖通过，59 jobs：LifeKernel对话2、DATGS对话8/Git49，最大必读98,304bytes。第一次plan校验因read_text将CRLF转LF误报，已原字节比较并newline=""写入，混合换行回归覆盖；初版现场保留在context-budget-v1，没有丢字。

本轮只选最大Git片0032及LifeKernel对话片0002试提取，不把计划覆盖当实际读完。Git0032已完整读必读98,304bytes，覆盖原commit1,933,790字符中的[723819,806887)共83,068字符，checkpoint连续覆盖、scope已读且无本片读取缺口；提取1条observed_git_change，父任务以可见coordinator删除hunk函数名、原作者/committer及第一父merge元数据核查后accept。结论仅涉及片内删除的内容，不推断功能消失、测试或部署，不归用户个人产出。对话片因当前Agent线程名额满、无法spawn/followup已标agent_unavailable；其余57片pending，共1 accepted/1 failed/57 pending。原生工具不可用不由父代读/伪造空events，prepared保留，未seal或编译完整日报。后续须在可用原生Agent环境完成新预算协议语义验收，不能用同job改名规避failed状态。当前代码回归221通过，正式bundle0错误/0警告，仅内部验收。

协议实现及续存提交c7461b5。提交瞬间并行任务向共享index暂存具身实验记忆、热缓存与导航，实际commit混入该主题；这些不属于复盘实现或验收结果，已如实告知，不回退其内容、不自动重写历史、不push。后续提交须隔离路径或index，不以一次staged检查保证没有并行竞争。

目前结论：新增来源改善事件与状态恢复的方向成立，但七日发布验收失败，来源开关继续 `pending-acceptance`。2026-10-02 至 10-07 已通知的 awaiting_user 事务不重采、不刷新、不重复通知、不自动成稿。
