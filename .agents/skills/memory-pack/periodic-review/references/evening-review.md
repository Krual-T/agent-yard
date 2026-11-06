# 个人复盘与续聊

## 恢复记录

先按当前对话和 Wiki 中的接续位置确定目标日期；用户指定日期优先，跨午夜继续原日期。用户只说“继续”时先找已有草稿和本人补充，不能用最新日期覆盖尚未聊完的日期。来源与日期仍无法区分时才澄清。

在项目根用 `uv run .agents/skills/memory-pack/periodic-review/scripts/daily_review.py show --date D` 恢复日状态。返回 `document` 时读取该 Wiki 页；返回 `review.brief` 时按下方历史流程读取原 brief 和 reflection。尚无状态时用 `plan --date D` 取得日期、窗口和文档路径，按每日准备写草稿；普通手动跨日回顾可直接使用合适的 Wiki Note，无须补建逐日状态。

## 分析与交流

按 [分析办法](review-guide.md)将经历和此前状态连接起来，先呈现有依据的变化判断、可能机制与关键未知。问题用于区分解释或改变行动，一次聚焦一个重要缺口。本人已说的内容从记录恢复，不逐条要求确认，不用“你怎么看”代替初步分析。

本人回应后更新判断：将其补充与已有事实对照，说明维持或修正的理由，再决定深入还是带入下一个有价值的主题。本人说“下一个”表示继续交流；结束某个话题不等于结束整场复盘。不预设感受或动机，不把助手建议写成本人决定。

新 Wiki 复盘在同一 `review.md` 中及时保存本人补充、更正和选择，保留实际陈述时间与真实 `conversation://` 来源。事实、助手分析、本人反馈和已采纳改进明确归因。记下下次接续位置，不把沉默或离开写成收尾。可复用的方法更新已有主题 Wiki，复盘页引用该处。

## 新 Wiki 复盘的收尾

本人明确表示可以写、聊完了，或直接要求报告后执行：

1. 更新同一 `review.md`，记录真实收尾会话与本人原意，保留重要事实、分析理由、改进及验证约定。建议尚未采纳时照实说明；需要后续观察的判断继续保留不确定性。
2. 运行 `daily_review.py finish --date D --conversation conversation://实际会话 --closed-by-user`。它要求文档包含收尾来源，并将状态变为 `ready_to_write`。这条命令只能在真实收尾后调用。
3. 整理该页为 `status: stable` 的普通 `Note`，使用 ai-writing-rules 和 Using Wiki 校验来源、日期、归因与导航；`stable` 不代表本人逐页审阅，不自动写 `verified.by: human`。
4. 执行 `daily_review.py publish --date D`。程序验证文档、收尾记录与稳定状态后标为 `completed`；不要求封存证据 run，不生成占位 facts/analysis。
5. 按 Using Wiki 提交本次正文与必要的主题知识更新，回执日期和文件链接。若整理或提交中断，沿原文档与状态继续。

验收关注复盘是否带来对自身变化的新理解，以及明确的保留、停止或新增做法及验证方式。格式正确、程序检查通过和列出候选话题都不代表用户体验已经通过。

## 历史封存报告的恢复与成稿

本节只适用于 `show` 返回原 `evidence_manifest` 的日期。原状态、run、窗口、本人补充与通知回执继续绑定，不转换为新 Wiki 文档模式。分析与提问仍采用上面的质量要求。

- 读取返回的 S3 brief、实际需要的已归档证据和当日 Wiki `reflection.md`；按 URI 直读，不恢复整 run。本人新补充及时进入 reflection，保留陈述时间和来源。
- 历史准备事务尚未 ready 时，依原来源合同完成必要的 accept/seal 与归档。使用 `uv run scripts/archive_daily.py D` 核验归档，取得原 S3 runtime 后写 tmp brief，再执行不带 `--document` 的 `daily_review.py ready --date D`。此入口仍要求该日已封存并归档的 run。
- 明确收尾后先保存 reflection，再调用 `finish --date D --conversation conversation://实际会话 --closed-by-user`。由 `show` 取得编译上下文，保留原 `run_id` 和 `personal-reflection` 来源。
- 按 [旧 OKF 报告契约](okf-profile.md)与对应 report profile 写 facts/analysis，执行 `finalize_period.py` 和 `validate_bundle.py`。facts 保持原证据绑定，analysis 引用同周期 facts。finalize 完成后清理远端 brief 当前版本；不更改历史 sealed run。
- 历史周、月、年封存聚合使用原 `prepare_period.py` 与 `--inputs` 合同；新阅读式周、月、年按 [实例流程](instance-automation.md)，不等待这些旧报告补齐。

## 修复采集缺口

历史补旧日报仍暂停。用户明确要求修复已有封存报告时，为相同身份和窗口建立新事务，保留原 sealed run、本人补充与通知回执。已授权冻结材料可以复用；不得用当前文档冒充当时状态。新事务完整归档后执行 `daily_review.py refresh-evidence --date D`。

待聊日期先更新 tmp brief，刷新后仍为 awaiting_user；已收尾日期保留收尾来源，刷新后为 ready_to_write，再编译并 finalize，不要求重聊、不重复通知。失败保留原绑定，不手改 coverage 宣称完整。具体来源读取仍遵守 Registry 的允许范围。

## 通知与存储

日待聊状态与通知回执仍在 S3 `review/manifest.json`，只读恢复失败时停止相关状态写入，不把不可读当成尚未准备。新 Wiki 复盘引用 `document`，历史模式引用 run 和 brief；两种模式都使用同一每日通知幂等键。

通知沿用实际 AGENTS 中的既有授权，通过 `daily_review.py notify --date D` 向 work-report 身份表登记的本人发送。实际发送前读取 lark-suite 的对应说明。只发准备状态和返回提示，不发报告正文或原件；失败保留可重试状态，已成功的不重发。验证任务只 dry-run 或使用隔离存储，不触发真实通知。

原件、run 与归档清单遵守 [存储入口](../../../../../scripts/rustfs/README.md)，正式 Wiki 内容与本人补充进入 Git。当前日期等待本人不阻塞新日期；不自动收尾、不循环等待。
