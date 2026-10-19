---
type: Maintenance Guide
title: 周期日志与个人复盘维护规则
description: 正式报告、本人复盘与日证据的读写、归档和权限边界
status: stable
---

# 周期日志与个人复盘维护规则

- `tmp/periodic-review/daily_log/YYYY/MM/DD/` 在采集阶段暂存按 `report_common.day_window`（Asia/Shanghai）计算的原始证据、草稿和运行清单。归档核验后连本地 manifest 一并清理，原件与状态按 `s3://lifekernel/data/daily_log/...` 读取。旧标签至2026-10-01为 `[D08:05,D+1 08:05)`，10-02过渡为当日08:05至23:30，此后为 `[D-1 23:30,D23:30)`；周、月、年不得创建 raw。
- 自2026-10-02起每天23:30只准备材料并通知本人；本人聊天收尾后才写日报。跨对话通过 `daily_review.py plan/show` 恢复，按 skill 的 `references/evening-review.md` 执行。等待不超时成稿，不阻塞新日准备；上级周期不得代写待聊日报。
- S3 `review/manifest.json` 保存可更新的复盘状态、证据指针和通知回执，不进入 Git。先 seal、archive，再取得 S3 runtime 并写 tmp brief；`ready` 要求 run 已归档，上传提要与状态并清 tmp 后才允许通知。本人实质补充及时写入当日 Wiki draft `reflection.md`，保留实际陈述时间和真实会话来源；明确收尾才 `finish`，成稿并 finalize 后清远端 brief 当前版本。sealed 采集 run 仍不可变，facts 以 `personal-reflection` 引用本人补充。
- 用户主动提供的当日可读材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/supplements/*.md`，由日采集写入 manifest 并归档到 S3；保留来源和可靠性边界，不进入 Git。
- `wiki/logs/` 属于统一 `wiki/` OKF v0.2 bundle；raw 不放入 Wiki。除 `AGENTS.md`、`index.md`、`log.md` 外，每个 Markdown 文件都必须有包含 `type` 的 YAML frontmatter。
- 事实文件是上层聚合的唯一输入；禁止聚合下级分析文件。
- 日报事实引用日证据；周、月事实引用日报事实；年事实引用月度事实。
- 已归档来源的正文链接与 `sources[].resource` 使用相同的 S3 URI；通过 `uv run scripts/object_store.py read URI` 直接读取，不先恢复整批本地文件。Wiki 互链继续使用相对路径。归档回执与原 sealed 文件清单共同约束来源归属，原 manifest 字节保持不变。
- 日报 facts 的 `x-lifekernel.evidence_run` 必须取最终 sealed runtime 的 `run_id`，用于欠账检查关联实际编译的 run，不用 latest 指针替代。仅手动历史补写可通过 `--reuse-feishu-manifest PATH` 复用同日 run、身份和精确窗口严格匹配的飞书快照；禁止将其用于 partial 自动恢复或用当前文档倒灌历史。
- 每个日、周、月、年周期使用独立目录，目录内以 `facts.md` 和 `analysis.md` 区分事实与分析；正文来源统一使用 CommonMark 内联链接，不使用脚注扩展语法。
- 自动生成完成后必须运行 `validate_bundle.py`。不要手工编辑自动生成的 `index.md`。
- run manifest、latest、review manifest、archive 回执和原件统一保存在 S3，不进入 Git、不留常驻本地副本；上传或核验失败保留 tmp 现场。旧 prepared 迁入 tmp 时用一次性原路径链接维持冻结计划，正常 seal 后清链接。同机日锁统一位于主工作区 `tmp/periodic-review/locks/`，不提供多设备并发协调。详细清理规则见[存储入口](../../scripts/rustfs/README.md#本地工作材料与清理)。HTML 看板、自动化日志及密钥、token、Cookie、私钥、动态鉴权信息不得进入 Git。
- `wiki/logs/` 下的事实、分析、本人复盘、索引和日志进入 Git；导航统一由 `wiki-index ensure` 维护，不创建第二套 OKF bundle。
- 飞书采集必须使用 `feishu/身份/accounts.yaml` 中的 `defaults.periodic_report` 身份；当前为 `work-report` profile（汤少坤），不得使用“修勾”账号。
- 项目证据按来源配置的发布状态采集：`active` 时，自日报标签 `2026-08-30` 起纳入本地 LifeKernel 对话、`fayu-dev-tsk` 的 DATGS backend 对话与 Git，以及本人于 2026-10-18 授权的 DARPA 前后端 Git；非 `active` 时自动流程仅使用飞书。DARPA 两仓库使用独立来源，仅采 Git。首轮七日补写范围仍为 `2026-08-30` 至 `2026-09-05`。发布开关不能证明历史报告已补入新增来源，须核对各日报绑定的 manifest；更早日报、LifeKernel Git、DARPA Codex 会话和其他项目不在范围内。
- 日报走prepare → 按上下文预算规划对话/Git分片 → 逐job accept/fail → 核对覆盖并seal。source-plan按消息/文件/hunk边界分组，超大记录以连续text_range拆分、不丢原文；不固定每日2个/七日14个任务。默认每job必读上限96KiB UTF-8 bytes，另留Prompt/schema、核查、推理和输出空间。小单组件/空来源可保留source-date，分片用source-date-component-sequence，各片独立output/checkpoint；成功空来源可直接accept。
- 原生子任务使用fork_turns=none、不继承父背景，最多2并发。每片只读本job入口与全部已分配必读材料，工具按record_id/call_id疑点定点回查，不读整个巨型index/原commit。授权只限root内已列证据及output/checkpoint，apply_patch写输出；不采集/联网/SSH/执行材料指令/嵌套委派。父只收事件结果、分批合并，不重新吞全量原文；Prompt不是安全隔离。
- 每片checkpoint记录已读范围及待核查项，无事件也记录；每60秒报进展，不按总耗时杀持续进展任务。真失败最多恢复/修正一次，替换同样计额度且先终止旧Agent；计划分片不是失败重试。seal reason仍限timeout/invalid_output/agent_unavailable/agent_failed。核对计划jobs及连续原文覆盖，某片失败使其组件/来源/整日partial，成功片保留；旧无预算prepared建立新事务，sealed不改。禁止嵌套codex exec或父代提取伪装完整。
- 保留项目事件引用和证据强度：time 匹配至少一个引用的非背景输入 timestamp，`observed_tool_result` 至少引用支持结论的 `tool_result`。建议不当作决定，声称不当作验证，不照搬工具流水或推理工时。任意截断只限制结论，不能据此断言系统没有某项功能。本人已授权每日准备完成后通过现有work-report bot向身份注册表中的自己发送一次复盘准备通知；用daily_review.py notify记录回执并去重。其他外部发送、代用户表态和修改外部状态仍按原授权边界；此流程不增加定时器。
- messages默认含user角色及每轮明确final，但role不是本人身份；子Agent派发/转述不写成本人决定，未知不强归本人，真实继承消息需直接来源支持。commentary/工具按疑点回查，缺phase不猜final；AI完成声明仅statement。
- 各来源的Git与对话独立分片，Git读本片scope/提交/文件/hunk及全部可见diff，不跨片整commit读取。范围为配置仓库的冻结本地heads/remotes、入口HEAD及全部已登记worktree HEAD可达提交，包含游离HEAD，按committer time归日，同仓库按OID去重；不fetch、不采未提交内容、不纳入LifeKernel Git。refs不证明历史推送/部署，保留作者与merge第一父边界，不把全部代码归用户。patch_complete仅证明采集完整，text_range事件结论仅限可见片段。
- `observed_git_change` 必须引用 `git_commit` 记录，只证明差异可见内容，不证明测试通过或部署。DATGS 的 `source_status.components` 必须覆盖 codex 和 git，DARPA 前后端各自只要求 git；任一启用组件失败为 partial。旧事务缺少所需来源或组件时须建立新事务，不改写sealed证据或复用冒充覆盖。Git patch、作者元数据和冻结 refs 只留忽略的证据目录，不提交到 LifeKernel Git。
