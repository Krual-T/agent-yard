# LifeKernel 每日复盘准备

每天北京时间23:30按实际 AGENTS、Registry 和 [实例流程](instance-automation.md)准备 Wiki 草稿。使用 ai-writing-rules 写清事实、解释和未知。

1. 在项目根运行 `uv run .agents/skills/memory-pack/periodic-review/scripts/daily_review.py plan`。默认只返回最近一个闭合日的日期、窗口、文档路径和状态；明确指定日期时加 `--date D`。已有待聊或待整理记录用 `show --date D` 续接，已完成的不重复处理，不自动回补停顿日期。
2. 按 Registry 先读取相关 Wiki 与历史状态，再按具体缺口定点回查。同时按[实例约定的Wiki整理](../AGENTS.md#wiki整理)浏览全库结构、篇幅与时效线索，完成本日相关主题的调整、去重、过期状态更新及目录拆分。默认不调用 `collect_day.py`、`source_day.py` 或逐片 accept/seal；这些工具用于历史封存证据处理。记录实际读过的页面、事件日期、此前判断、拟讨论的变化与原因，以及尚未覆盖的内容。
3. 在 plan 返回的 `document` 路径写普通 OKF `Note`，`status: draft`，含 `title`、`description`、`sources`。正文写明窗口、初步分析、本人已有陈述和待区分的问题，事实与助手判断分开。有Wiki整理时简述调整并链接到相应页面。使用 [分析办法](review-guide.md)，保留此前改进的后续证据；这份草稿也是之后续聊和成稿的同一页。
4. 用 `daily_review.py ready --date D --document <plan返回的路径>` 保存 `awaiting_user`。可带实际 `--thread-id`。该入口验证本日 Wiki 草稿及引用，保存文档指针和 `selected` 阅读范围，不要求全量采集 run。已有历史记录保持其原绑定，不能用新草稿替换。
5. 按 Using Wiki 同步并提交本日草稿，确认正文与状态可恢复。读取 lark-suite 及相应消息指南后，用 `daily_review.py notify --date D` 按原授权仅通知本人；失败保留未发送状态，成功不重发。
6. 在当前对话给出日期、经历概览、对变化的初步解释和具体缺口。准备好后结束本轮运行，等本人择时回来；不代本人收尾、不循环等待。

本人回来后按 [个人复盘流程](evening-review.md)更新同一 Wiki 页，明确收尾后再 finish、整理正文、publish。遇到来源不可读或材料不足，保留有用分析与具体缺口；不将读取所有原始信源作为草稿可用的前提。
