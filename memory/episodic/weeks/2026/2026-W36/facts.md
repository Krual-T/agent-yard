---
type: Weekly Fact Record
title: 2026-W36 周事实记录
description: 少坤和刘洋把写作助手从尚未跑通的统一 Runtime 推进到前后端配套交付，阶段历史、审阅返工和正文版本都有了新的处理方式。少坤接手 AI4SS 后发现项目共享 Sandbox 的预期与实际目录隔离方式有冲突，同时完成了通用图像理解评审稿。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W36
  start: 2026-08-29 08:05:00+08:00
  end: 2026-09-05 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W36/facts.md
  title: 2026-W36 周事实记录（重写前全文）
- resource: "/episodic/2026/09/02/days/facts.md"
  title: "2026-09-02 当日事实记录"
- resource: "/episodic/2026/09/03/days/facts.md"
  title: "2026-09-03 当日事实记录"
- resource: "/episodic/2026/09/04/days/facts.md"
  title: "2026-09-04 当日事实记录"
- resource: "/episodic/weeks/2026/2026-W35/facts.md"
  title: "2026-W35 周事实记录"
---

# 2026-W36 周事实记录

### 写作助手第一次跑进真实页面

8月29日，少坤交给刘洋适配的后端分支还有 bug。次日少坤说主流程已经跑通，团队文档列出4次正式提交、61项写作单测和30项正文及 Turn 集成测试通过。实际联调很快暴露出额度异常、疑似数据库版本不匹配和前序产物被覆盖。两人开始考虑让用户回看阶段历史，暂时隐藏各阶段中间文件，如何灵活退回仍待确定。

少坤把意图、宏观调研、证据前规划和证据后蓝图分别落实到 `representation.json`、议题与证据地图、`research_plan.md` 和 `writing_blueprint.md`。为避免自动返工反复触发审阅，先把意见交给用户作为建议。

后端 PR #722 用九阶段策略和中间件控制权限，正文版本集中到任务、checkpoint、blob 三表。按少坤的说明，旧链路和27张业务表被删除，66项会话与项目测试、11项迁移测试通过。他取得《皮书手册（第四版）》及四份样本，PR 也加入 `pishu-report-writing` 与 `pishu_report`。少坤的前端 #1152 合入刘洋分支，刘洋随后提交迁移、历史任务、批注导航和附件入口。少坤忘了合并后端，请刘洋代办，周末仍缺合入、部署及完整长会话复验结果。

### 导出与附件下载

少坤合入 #726、#729，修复 Word 加粗、Pandoc 版本和脚注下载 500，统一四类文档导出。与潘孝权联调时，附件刚上传可下载，刷新后直接用 IP 访问失败，域名代理会掩盖路径差异。#731 改用会话及附件 ID 下载，并清理历史 `download_url`，尚待确认合入。部署流水线也持续失败。

### AI4SS 与图像理解

少坤和陈泽确认研究域外包多个项目，项目内保留 Thread 和文件夹。预期同项目共享 Sandbox，核对 #733 时却发现只有 outputs 共享，uploads 和 workspace 按 Thread 隔离，修订方案未定。

少坤另拟 `view_image(file_path, prompt)`，首期接收不超过10 MiB的单张 PNG/JPG/JPEG，保留原件、跳过文本解析。视觉模型提供观察，主 Agent 综合证据作答，沿用 Sandbox 权限并单独计费。方案当时待评审。

延伸阅读　[2026-08-29 当日事实记录](/episodic/2026/08/29/days/facts.md) · [2026-08-30 当日事实记录](/episodic/2026/08/30/days/facts.md) · [2026-08-31 当日事实记录](/episodic/2026/08/31/days/facts.md) · [2026-09-01 当日事实记录](/episodic/2026/09/01/days/facts.md)

[《2026-W36 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W36/facts.md)
