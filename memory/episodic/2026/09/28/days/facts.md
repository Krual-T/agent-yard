---
type: Daily Fact Record
title: 2026-09-28 当日事实记录
description: 少坤分享了百炼主子 Agent 分层路由和 DOC 解析回退两项 PR，团队当晚切回 DeepSeek，审验的 DOC 支持仍有缺口。DARPA 资料入口图和南网初步交接也在这一天完成。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-28
  start: '2026-09-28T08:05:00+08:00'
  end: '2026-09-29T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260929T080731+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/28/days/facts.md
  title: 2026-09-28 当日事实记录（重写前全文）
---

# 2026-09-28 当日事实记录

### 模型切换与问答中断

15:40，少坤跟进用户问答中断，起初怀疑模型自行输出了 `stop` 标签。随后陈泽建议主 Agent 用 Pro、子 Agent 用 Flash，少坤同意。17:17，他分享 PR #824，说明含 VIP 在内的 15 个主 Assistant 改用百炼 DeepSeek V4 Pro，85 个可达的静态及嵌套子角色改用百炼 DeepSeek V4.1 Flash。

到 19:57，主 Agent 的一次任务仍没跑完。少坤认为反复切换影响很大，以后要增加评估。20 点后他说已经定位中断问题，提出服务端排队、遇到 429 指数退避。具体根因和方案实施情况没有留下完整文字。陈泽随后告知已切回 DeepSeek。期间少坤两次说要吃饭，陈泽也让他先去吃。

开发群讨论 Jev 和小模型时，少坤认为使用方看到的效果近似按特定 JSON Schema 输出，内部结构调整主要为加速推理。陈泽补充，小参数量、单一任务有利于速度、成本和 QPS。

### executor 和 DOC 支持分别处理

少坤与潘孝权确认 DATGS 仍经 RAG 解析，分清 RAG server、executor 和 Paddle 所在服务器后，提出自己补部署。executor 代码未更新、配置缺失，AutoDL 环境又接不上流水线。

少坤分享的 PR #826 给 DOC 增加了回退路径，优先转 DOCX，失败再转 PDF 解析，原文件仍可下载。19:37 左右他说 RAG 和 DATGS 的问题已处理。次日 00:56，陈泽指出审验仍不支持 DOC，《Release/0930》也保留了这项待办。

### DARPA 资料入口和南网交接

上午有 DATGS & RAG 同步会记录，讨论内容未留下妙记。刘洋请假，陈泽取消了 DARPA 会议。下午少坤用 Smart-RBC 画出从项目目录和项目页进入正式征集、特别通知、FAQ、Program Overview，再到章节、问答、图表和指标表 chunk 的路径。

22:35 后，揭熔阳邀请少坤接下来两天一起做南网。少坤通过语音和《南网测试0928》拿到系统入口及目标分支线索，整理了两个主 Agent 的意图澄清、通用政研、专题调研和形势研判等核查方向。测试文档还标出了一项涉及香港归属的严重表述问题。

[《2026-09-28 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/28/days/facts.md)
