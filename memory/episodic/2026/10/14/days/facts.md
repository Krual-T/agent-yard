---
type: Daily Fact Record
title: 2026-10-14 日事实记录
description: 14 日，少坤推动 benchmarking 从业务讨论进入实际试用，要求评测模糊需求下的内容质量。Taskiq 完成接管准备但尚未切换，另有 ES 容量核查、Langfuse 采集接入、开发环境维护及科研资料整理。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: '2026-10-14'
  start: '2026-10-13T23:30:00+08:00'
  end: '2026-10-14T23:30:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20261014T233235+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/14/days/facts.md
  title: 2026-10-14 日事实记录（重写前全文）
---

# 2026-10-14 日事实记录

### 对标应用与评测

少坤把 Chat 定位为开发测试中的通用信息获取和知识加工工具，另设 benchmarking，配专属 Skill 和固定知识库。用户可以没有己方方案、指标或已知项目，按需获得问答、局部分析或报告。联网可选，默认值未定。种子题改为真实的模糊需求，由 Codex Skill 通过工具与应用交互，先做试判样板，暂不评页面操作。当天有练习回答和独立试判，尚无业务成绩。

按开发助手回报，分组搜索、显式关联查询、只读分块、按行阅读 `parsed.md` 和来源导航已合入 `develop`。服务内部可访问，外部直连超时。thinking 已部署，思考内容保存但固定隐藏。各应用负责业务上下文、Harness 负责通用装配的改动已合入未重启。少坤试了三个对话，都觉得回答质量不高。澄清面板多次调整后，模型生成的“其他（我来说明）”仍与系统入口重复，缺浏览器验收。

### 队列、容量与观测

Taskiq 隔离实验达到十并发，正式上限仍为五。助手报告已修复取消被完成覆盖和索引重试耗尽仍在处理的问题，接管准备已提交。Celery 尚未排空，正式切换须再征得少坤确认。

陈泽请少坤协助了解 ES 扩容申请。prod 约 84.7 万有效向量，向量内存约 0.939 GB，其中 DARPA 约 0.693 GB，另有单索引 1 GB 限制。按 30 天、无弹性、不含磁盘估算，2 CU 加 2 GB 每月约 484.27 元，4 CU 约 748.80 元。工单和扩容结果未确认。Langfuse 排查发现 I/O 拥堵且 DARPA 尚未采集。助手报告升级至 4.59.0 后已有模型、检索和阅读轨迹，卡顿是否改善待查。

### 开发维护与交流

本地 Git hook 环境变量泄漏曾破坏任务工作树历史，助手报告已恢复配置并在干净工作树重做。开发机代理改为默认直连，`proxy` 只设环境变量。Lark CLI 升至 1.0.98，保留 hub 统一入口，尚需重启 Codex。少坤还从收藏找到 Research Starter Kit，要求转成 Skill，并打开郭兰哲的《如何找论文？》。

18 日补聊时，少坤补充了对标的三项要求“专业性、严谨性、事实依据”，也说明了 OKR 的维护成本顾虑和 Codex 在执行决策、拓展思路、发现盲区上的作用。

延伸阅读　[2026-10-14 本人复盘补充](/episodic/2026/10/14/days/reflection.md) · [2026-10-13 日事实记录](/episodic/2026/10/13/days/facts.md)

[《2026-10-14 日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/10/14/days/facts.md)
