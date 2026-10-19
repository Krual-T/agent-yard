# 晚间个人复盘

## 恢复与对话

用户可以回到当晚自动化对话，也可以在任意 LifeKernel 对话里说“开始今天的复盘”“继续复盘”。在项目根运行：

```bash
uv run .agents/skills/periodic-review/scripts/daily_review.py plan
uv run .agents/skills/periodic-review/scripts/daily_review.py show --date YYYY-MM-DD
```

指定日期优先；跨午夜延续已准备的日期。没有明确日期时，结合当前对话和待聊记录选择最近的相关日期；多个可能目标才澄清日期。材料缺失如实说明，未闭合窗口不能提前采集并声明完整。

读取返回的 `review.brief` S3 来源、已有 Wiki `reflection.md` 和需要核查的资料。开场先带本人回忆：说明正在回看哪一天，用具体经历和状态变化还原当天概览，再按实际内容给出值得聊的话题与理由；没有值得展开的话题时，概览本身即可。可给出有证据的观察，但把判断与本人感受分开，不为每个话题凑出“未明之处”。有合适切入点时推荐并说明理由，由本人选择、纠正、补充或跳过；不要用一句泛问代替当天概览，也不要把提要只藏在存储中。多日回看先按日给出简短线索，再围绕本人选择的主线展开，不把积累日期变成必须逐项完成的作业。

已在Codex日常对话中说过的经历、感受与决定先恢复并带回，不要求本人重讲。对话证据尚未整理或缺失时，明确是哪一天、哪个来源以及会漏掉什么，由助手完成可用材料的恢复，不能用“没有验收”要求本人重复授权或代做技术检查。材料完整只指明确列出的来源范围，不代表完整人生记录。

回应先把本人补充与已知经历连起来，给出有依据的理解。提问前判断：不同回答会怎样改变对这段经历的理解，或帮助本人展开他想聊的内容？说不出具体价值就不问。记录没写感受、成果尚无评价或话题尚未轮到，都不足以单独构成提问理由；未知可以保留，不推断本人感受，也不请本人逐项确认助手总结。能从来源恢复的由助手恢复。值得问时围绕具体事件、取舍、反复卡点或本人想展开的体验，一次只问一个焦点；愉快、平常和无须处理的经历同样可以有价值，不要求产生行动。

例如，已知本人整理了项目进度并明确下一重点，仅缺少主观评价时，不补问“是不是更清楚了”；概括这次梳理形成了什么即可。本人说“下一个”表示继续交流，不要求照候选表问下一题：重新判断剩余内容，有值得回看的就带入，没有就简短整理并停下来。话题表是线索，不是待完成问卷。

本人说“只是灵感”“不是主线”“没什么挂心的”或结束某个话题时，按其原意收束，更新话题轻重；不把技术细节丰富当作本人重视，不从陌生或未完成预设焦虑、压力及必须解决的待办。已有其他对话正在处理的具体工作，复盘恢复截至目标日的状态与实际体验，不自行转成技术咨询。可以据材料指出矛盾与提出解释，清楚区分助手判断和本人感受，避免让本人在助手编出的情绪选项间选择。感受无需先具备“建设性”，也不要求 KPT/GRAI 每栏都有答案。更正优先于推断，建议与实际决定分开，不从记录空缺证明未完成，不从消息数量推断工时或重要性。话题结束或助手无进一步问题不等于整日收尾；成稿仍按本人明确意图执行。

准备状态保存在 `s3://lifekernel/data/daily_log/YYYY/MM/DD/review/manifest.json`，依次为 `awaiting_user`、`ready_to_write`、`completed`。这是可更新的交接元数据，与不可变采集 run manifest 分开，不留常驻本地副本、不进入 Git。提要先写入 `tmp/periodic-review/daily_log/YYYY/MM/DD/review/brief.md`，`ready` 上传提要与状态并清理 tmp 后才允许通知；它要求证据 run 已归档，调用前先 seal、archive 并重新取得 S3 runtime。本人补充全文直接保存到 `wiki/logs/days/YYYY/MM/YYYY-MM-DD/reflection.md`，进入 Wiki 和 Git。旧日等待不阻塞新日准备，不因超时、沉默或暂离自动成稿；不持续 sleep 或启动另一个定时器等用户。

每当本人给出实质补充、纠正或选择后，用 `apply_patch` 更新当日 Wiki draft `reflection.md`，带 OKF frontmatter（`type: Note`、标题、说明和来源）：只保留本人已说内容、真实 `conversation://...` 来源、实际陈述时间及已确认事项；有必要时记录交流停在哪里。不要等收尾才保存，不再依赖本地 `dialogue.md`。恢复时同时读取该页与 S3 brief，避免换对话后丢失补充或重复提问；“未聊完”不产生待办，S3 manifest 仍保持 `awaiting_user`。

向本人解释进度时，同时核对 S3 manifest 和 Wiki reflection：待聊区分“尚未开始”和“已有补充、未收尾”；ready_to_write称“已收尾，待整理”，completed称“报告已完成”。收尾后主动回执具体日期和报告链接；中断则说明停在哪一步。来源覆盖缺口另列，不把提取完成与个人复盘完成混成一个状态。本人只需自然表达这一日期可以收尾，无需固定口令、填表或回答全部话题。

## 可见结果与验收责任

用户已授权的信源由助手接入、提取和核查，不要求再次批准同一范围。技术验收由助手负责：真实闭合日的材料能采集、分片提取、按来源追溯，归因和日期正确，缺失如实显示，并能进入实际show/提要；失败由助手定位和修复。完整历史补写单独跟踪，不作为新日期使用的无限前置门槛。

体验验收直接使用真实一天的概览与候选话题：本人能否认出当天主线、发现遗漏或误读、理解推荐话题的理由。本人可以直接指出“漏了什么”“这条不重要”“这个值得聊”，助手据此修订；没有反馈不等于体验通过，也不暂停已授权采集。明确区分信源接入、体验反馈、本人收尾和报告校验四件事。日常运行无需让本人理解job、manifest或内部测试数量。

## 本人收尾后成稿

本人表达“可以写了”“聊完了”“今天先到这”等明确结束本次复盘的意图后执行。普通闲聊结束或暂离不自动表示授权成稿；必要时自然确认一句。本人明确要求跳过聊天直接成稿时，记录这一选择及没有主观补充的边界。

1. 用 `apply_patch` 补齐已及时保存的 `wiki/logs/days/YYYY/MM/YYYY-MM-DD/reflection.md`，补入真实收尾来源和同意收尾的原意；此前没有补充时按同样格式新建。保留 OKF frontmatter（`type: Note`、标题、说明、来源，未经逐页审阅为 `status: draft`）、实际陈述时间、真实 `conversation://...` 来源、本人经历与感受、事实纠正和真实决定。只保留与本日有关的语义，不复制全量聊天或密钥；助手建议不得写成已采纳。窗口后的回述注明陈述时间，所描述事件归属本日，不伪造事件时间。
2. 运行以下命令；`finish` 只在实际收尾或本人明确要求跳过之后调用，定时任务不能替本人作决定：

```bash
uv run .agents/skills/periodic-review/scripts/daily_review.py finish \
  --date YYYY-MM-DD --conversation conversation://codex/ACTUAL-THREAD-ID --closed-by-user
uv run .agents/skills/periodic-review/scripts/daily_review.py show --date YYYY-MM-DD
```

3. `show` 返回 `ready_to_write` 编译上下文，保留原采集 `run_id`，并在 `draft_sources` 追加 `personal-reflection`。不改写 sealed manifest，不重新采集当前文档倒灌当天。完整阅读材料和本人补充，按日 profile 写正式 facts/analysis。
4. Facts 保持原 `evidence_run`，必须引用 `personal-reflection` 的相对 resource；本人回述、体验与选择保留主体和陈述时间，保留原采集覆盖。Analysis 只引用 facts，从实际经历、本人理解和选择出发组织，不机械复制提要。对话结束不表示本人已审阅成稿，不能据此写 `verified.by: human`。
5. 执行 `finalize_period.py --facts ... --analysis ...` 和 `validate_bundle.py`，校验通过后提交本次 facts、analysis、reflection 及生成索引/日志；review manifest 只在 S3 保存。校验器会阻止未收尾、证据 run 不一致或未引用本人补充的新日期日报。finalize 将状态改为 `completed` 后清除远端 brief 当前版本及其指针，历史版本不在此步骤批量清除。写作中断保留 `ready_to_write`，后续用原资料恢复，不要求重新聊；存储或清理失败如实报告并保留可重试状态。

日证据封存后运行 `uv run scripts/archive_daily.py YYYY-MM-DD`，把被正式 facts、review 或 latest 引用的 sealed run 写入对象存储。S3 `archive.json` 记录归档结果，独立于采集 complete/partial；核验回执与远端对象后连本地 manifest 一并清理，失败保留 tmp 现场，不改变采集覆盖或本人收尾状态。`show` 从 S3 回执和原 manifest 返回 draft 来源，并批量核验对象元数据。用 `uv run scripts/object_store.py read 's3://...'` 直接阅读；draft 内的相对 raw/records 引用以其 S3 路径为基址解析，只回查同一 run 的必要文件。缺对象或存储离线时停止本次读取，保留复盘状态；不恢复整 run 或写常驻缓存。本人 reflection 和期初基线仍从 Wiki 读取。完整位置、锁与迁移清理规则见[存储入口](../../../../scripts/rustfs/README.md#本地工作材料与清理)。

周/月/年只消费已生成、覆盖符合合同的下级 facts；等待本人时不产生占位 facts 或 analysis，不能用占位内容解除上层阻塞。人类体验可以作为“本人表示”的事实进入上层，助手的假设不得沿周期升级成事实。

## 修复采集缺口

尚在awaiting_user的日期补入已授权Codex来源时，在 tmp 日根创建新事务，可用冻结对话快照和同日 `--reuse-feishu-manifest` 保留当时飞书内容，完成提取、seal 和 archive 后更新 tmp brief，再执行 `daily_review.py refresh-evidence --date D`。新run必须完整、同日同窗口同身份且保留已有来源；切换后仍awaiting_user，Wiki 本人补充和 S3 通知回执保留，不重发通知、不修改旧sealed证据。失败保留原绑定并报告具体缺口，不能把独立实验目录的complete当作已接入正式复盘。

已经聊完并发布的partial仍为证据欠账。定时入口在准备新日后，可按原有 `collect_day.py --date D --prepare --recollect` 协议重采并seal；一次仍不完整就保存新证据并停止该日修复，不无限重试。完整后先 archive，再运行 `daily_review.py refresh-evidence --date D` 显式切换到新的完整run，保留原reflection、收尾来源和通知回执，并回到ready_to_write。用show重新编译并finalize，不要求本人重聊、不再通知。原报告在重编译前保持原样；不得仅修改coverage或旧manifest来宣称完整。写作中断恢复原ready_to_write，完整facts先写出来也不算finalize已完成，上级周期继续等待。

## 通知与失败

2026-10-02 本人明确授权：每天23:30准备材料，准备好后通过飞书通知本人，回来聊天并收尾后写报告。通知使用现有 `work-report` 应用 bot，收件人从同一身份注册表解析，不沿用最近登录账号。

按官方 `lark-suite` 入口读取 `references/lark-shared/GUIDE.md`、`references/lark-im/GUIDE.md` 后运行 `daily_review.py notify --date D`；支持 `--dry-run` 预览。保存成功回执，每日幂等键固定，重复执行不重复催促；失败保留未发送，有限重试并如实报告。通知只包含日期、准备状态和回到 Codex LifeKernel 聊天的说明，不包含原始材料或报告正文。
