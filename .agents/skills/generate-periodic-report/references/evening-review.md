# 晚间个人复盘

## 恢复与对话

用户可以回到当晚自动化对话，也可以在任意 LifeKernel 对话里说“开始今天的复盘”“继续复盘”。在项目根运行：

```bash
uv run .agents/skills/generate-periodic-report/scripts/daily_review.py plan
uv run .agents/skills/generate-periodic-report/scripts/daily_review.py show --date YYYY-MM-DD
```

指定日期优先；跨午夜延续已准备的日期。没有明确日期时，结合当前对话和待聊记录选择最近的相关日期；多个可能目标才澄清日期。材料缺失如实说明，未闭合窗口不能提前采集并声明完整。

读取返回的 `review.brief` 和需要核查的资料，围绕有分量的变化、经历、感受、代价和选择聊天。每次从一个真实切入点开始，不机械发问卷，不要求 KPT/GRAI 每栏都有答案。本人日常聊天里已表达的信息可以复用，不要求再填表；感受无需先具备“建设性”。更正优先于助手推断，建议与实际决定分开，不从记录空缺证明未完成，不从消息数量推断工时或重要性。

准备状态保存在 `evidence/daily/YYYY/MM/D/review/manifest.json`，依次为 `awaiting_user`、`ready_to_write`、`completed`。这是可更新的轻量交接元数据，与不可变采集 run manifest 分开。`brief.md`、聊天续存 `dialogue.md` 和最终本人补充 `reflection.md` 留在同一 review 目录并忽略，不进入 Git。旧日等待不阻塞新日准备，不因超时、沉默或暂离自动成稿；不持续 sleep 或启动另一个定时器等用户。

每当本人给出实质补充、纠正或选择后，用 `apply_patch` 更新 `review/dialogue.md`：只保留本人已说内容、实际来源对话与时间、当前未聊完的问题和已确认事项。不要等收尾才保存。恢复时同时读取该文件与brief，避免换对话后丢失补充或重复提问；“未聊完”不产生待办，manifest仍保持awaiting_user。

## 本人收尾后成稿

本人表达“可以写了”“聊完了”“今天先到这”等明确结束本次复盘的意图后执行。普通闲聊结束或暂离不自动表示授权成稿；必要时自然确认一句。本人明确要求跳过聊天直接成稿时，记录这一选择及没有主观补充的边界。

1. 用 `apply_patch` 写该日 `review/reflection.md`：记录实际陈述时间、真实的 `conversation://...` 来源、本人补充的经历与感受、事实纠正、真实决定及同意收尾的原意。只保留与本日有关的语义，不复制全量聊天或密钥；助手建议不得写成已采纳。窗口后的回述注明陈述时间，所描述事件归属本日，不伪造事件时间。
2. 运行以下命令；`finish` 只在实际收尾或本人明确要求跳过之后调用，定时任务不能替本人作决定：

```bash
uv run .agents/skills/generate-periodic-report/scripts/daily_review.py finish \
  --date YYYY-MM-DD --conversation conversation://codex/ACTUAL-THREAD-ID --closed-by-user
uv run .agents/skills/generate-periodic-report/scripts/daily_review.py show --date YYYY-MM-DD
```

3. `show` 返回 `ready_to_write` 编译上下文，保留原采集 `run_id`，并在 `draft_sources` 追加 `personal-reflection`。不改写 sealed manifest，不重新采集当前文档倒灌当天。完整阅读材料和本人补充，按日 profile 写正式 facts/analysis。
4. Facts 保持原 `evidence_run`，必须引用 `personal-reflection` 的相对 resource；本人回述、体验与选择保留主体和陈述时间，保留原采集覆盖。Analysis 只引用 facts，从实际经历、本人理解和选择出发组织，不机械复制提要。对话结束不表示本人已审阅成稿，不能据此写 `verified.by: human`。
5. 执行 `finalize_period.py --facts ... --analysis ...` 和 `validate_bundle.py`，校验通过后提交本次报告、生成索引/日志及该日 review manifest。校验器会阻止未收尾、证据 run 不一致或未引用本人补充的新日期日报。finalize 成功将状态改为 `completed`。写作中断保留 `ready_to_write`，后续用原资料恢复，不要求重新聊。

周/月/年只消费已生成、覆盖符合合同的下级 facts；等待本人时不产生占位 facts 或 analysis，不能用占位内容解除上层阻塞。人类体验可以作为“本人表示”的事实进入上层，助手的假设不得沿周期升级成事实。

## 修复采集缺口

已经聊完并发布的partial仍为证据欠账。定时入口在准备新日后，可按原有 `collect_day.py --date D --prepare --recollect` 协议重采并seal；一次仍不完整就保存新证据并停止该日修复，不无限重试。完整后运行 `daily_review.py refresh-evidence --date D` 显式切换到新的完整run，保留原reflection、收尾来源和通知回执，并回到ready_to_write。用show重新编译并finalize，不要求本人重聊、不再通知。原报告在重编译前保持原样；不得仅修改coverage或旧manifest来宣称完整。写作中断恢复原ready_to_write，完整facts先写出来也不算finalize已完成，上级周期继续等待。

## 通知与失败

2026-10-02 本人明确授权：每天23:30准备材料，准备好后通过飞书通知本人，回来聊天并收尾后写报告。通知使用现有 `work-report` 应用 bot，收件人从同一身份注册表解析，不沿用最近登录账号。

按 `feishu-lark-hub` → `lark-shared`/`lark-im` 的入口读取操作说明后运行 `daily_review.py notify --date D`；支持 `--dry-run` 预览。保存成功回执，每日幂等键固定，重复执行不重复催促；失败保留未发送，有限重试并如实报告。通知只包含日期、准备状态和回到 Codex LifeKernel 聊天的说明，不包含原始材料或报告正文。
