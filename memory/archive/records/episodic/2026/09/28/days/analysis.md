---
type: Daily Analysis
title: 2026-09-28 日分析
description: 基于 2026-09-28 当日事实记录形成的个人复盘
tags: [report, daily, analysis]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:33:24+08:00"
sources:
  - id: period-facts
    resource: /archive/records/episodic/2026/09/28/days/facts.md
    title: 2026-09-28 当日事实记录
x-lifekernel:
  period: day
  period_id: 2026-09-28
  start: "2026-09-28T08:05:00+08:00"
  end: "2026-09-29T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-09-28 日分析

这一天真正占据中心的，不是某个功能按计划向前推进，而是几次架构选择在真实流量和部署现场里迅速暴露代价。主 Agent、子 Agent 和写作角色的模型路由刚被统一，用户问答中断、并发容量和模型表现就接连出现问题，团队当晚又切回 DeepSeek。你没有把这次波动只当作一个临时故障：你明确意识到，模型切换会同时影响稳定性和写作质量，下一次不能再靠边跑边看完成评估。[事实](/archive/records/episodic/2026/09/28/days/facts.md)

这个判断并不意味着百炼路线毫无收获。你观察到写作的 AI 味有所减轻，也定位到了与既有写作测试一致的防御性表达问题；但主 Agent 的效果评估尚未结束，中断的具体根因又受截图和未转写材料限制。当天留下的可靠结论因此很克制：分层路由值得继续评估，当前切换缺少足以支撑上线的完整证据，服务端排队和退避只能作为待验证的稳定性措施。[事实](/archive/records/episodic/2026/09/28/days/facts.md)

另一条线更像一次典型的生产环境补洞。RAG server、executor 和 Paddle 的部署关系最初没有被说清，executor 又依赖手工配置，导致“代码已经有了”与“线上真正可用”之间出现断层。你把服务器职责重新拆开，承诺补部署，又为 DOC 文件增加转 DOCX、失败后转 PDF 的回退。但午夜前后审验仍被指出不支持 DOC，说明当天处理好的只是部分路径。这里暴露的长期问题不是某个格式分支，而是部署和产品边界缺少一张所有人都能据此判断的运行图。[事实](/archive/records/episodic/2026/09/28/days/facts.md)

相比之下，DARPA 的推进很小，却更扎实。会议取消后，你仍把项目目录、项目页、征集公告、特别通知、FAQ、Overview 和后续 chunk 的关系画成了一张入口图。它还不是正式方案，但把一批容易混在一起的材料先放进同一张结构图，已经为之后的数据工具或 Agent 入口提供了可以继续讨论的对象。[事实](/archive/records/episodic/2026/09/28/days/facts.md)

深夜，你开始接手南网的工作。你先直接指出信息不足，再通过语音和文档拿到首批系统、分支与测试线索，并同意在接下来两天一起处理。当前最需要优先核查的不是泛泛的功能体验，而是两个主 Agent 的意图澄清路径、专题调研入口，以及测试中已经暴露的政治表述问题。[事实](/archive/records/episodic/2026/09/28/days/facts.md)

当天的节奏也留下了一个不该被技术事项淹没的信号：模型中断、部署和文件兼容问题持续到晚间，你在二十点左右已经明确说自己很饿，却还在讨论并发、重试与上线。这里不需要推断工时或压力，只需承认一个事实：临时故障正在侵占最基本的生活节奏。它和“下次换模型要多评估”其实指向同一件事，即把风险前置，而不是继续用晚间补救消化白天没有完成的验证。[事实](/archive/records/episodic/2026/09/28/days/facts.md)
