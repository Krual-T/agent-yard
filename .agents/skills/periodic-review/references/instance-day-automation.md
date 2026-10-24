# LifeKernel 每晚个人复盘准备

每天北京时间23:30使用 periodic-review 准备材料，完成后通知本人，聊天收尾后再成稿。先读本 Skill 的 AGENTS、Registry、[实例流程](instance-automation.md)、[晚间流程](evening-review.md)和[日 profile](day-report.md)；提要用 ai-writing-rules。

## 准备与通知

1. 检查 `wiki/logs/` 状态，保留其他任务修改；运行 `uv run .agents/skills/periodic-review/scripts/daily_review.py plan`。只处理 prepare 中尚未准备的闭合日期。awaiting_user 保留等待，已有通知不重发；旧 legacy_targets 和旧日报补证不自动扩入本轮。
2. 按实例流程读取飞书、登记的本人对话和 yx PR。复用已读材料和断点；PR 读窗口结束前最终版本的完整 diff，每份差异读一次。collect 返回 prepared 时完成实际阅读、事件输出与 accept，再 seal；sealed 后归档并取得 S3 runtime。未完整阅读或存储失败照实保留，不标完整。
3. 使用已核实的主题笔记和事件写 `tmp/periodic-review/daily_log/YYYY/MM/DD/review/brief.md`；已读事件和原文无需在归档后全文重读。提要先恢复当天的主要经历、选择和变化，再列值得聊的内容及理由。本人已说的感受按原意带回，候选可为空。来源引用映射到已归档 run，具体疑点才回查。
4. 运行 `daily_review.py ready --date D`，可带实际 thread-id。它要求已归档 run，上传 brief、固定证据并保存 awaiting_user。上传失败保留现场。
5. 读取 lark-suite、lark-shared 和 lark-im 指南，再运行 `daily_review.py notify --date D`。沿用2026-10-02授权：work-report bot 仅通知本人，不发正文、原件或群消息。保存幂等回执，不改身份和渠道。
6. 核对本日 run、archive、review 与通知持久化结果。准备阶段无需 Git 元数据提交。validate_bundle 发现旧页问题时如实列出，保留本日已完成的准备状态，不将本次新日期陷入旧日报修复。
7. 在当前对话直接给出日期、简短概览、推荐话题及理由、实际缺口和通知结果。结束运行等待本人，不自动归档对话。单次材料准备遵守实例流程的30分钟时限，未封存时明确展示断点。

## 用户回来以后

用 daily_review.py plan/show 恢复本人选择的日期，先读 brief 和已有 reflection；按晚间流程交流、保存本人补充。本人明确收尾后才 finish、写正式 facts/analysis、finalize、校验并提交。
