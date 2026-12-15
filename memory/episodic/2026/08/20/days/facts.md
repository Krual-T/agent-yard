---
type: Daily Fact Record
title: 2026-08-20 当日事实记录
description: 少坤继续评审写作助手方案，提出用 CommonMark 明确 Markdown 输出要求，并弄清测试环境前后端分开部署。邓采方已将文件链接格式写入 default Prompt，仍在排查 Sandbox 中的审计与双语规则冲突。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-20
  start: 2026-08-20 08:05:00+08:00
  end: 2026-08-21 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/20/days/facts.md
  title: 2026-08-20 当日事实记录（重写前全文）
---

# 2026-08-20 当日事实记录

## 文件链接在 Sandbox 里怎么表现

下午 DATGS 开发组讨论 Markdown 文件无法顺利跳转的问题。少坤分享 Codex baseline instructions，指出其中直接指定了 CommonMark，建议团队参考这种写法。邓采方接手跟进，晚间说已在 default Prompt 里加入文件链接格式，还在迭代测试。Sandbox 中的文件引用、审计和中英文设定可能互相冲突，跳转能否稳定生效仍待验证。

少坤在下午约半小时的视频会议期间提到 `langfuse`，陈泽稍后提出可以用 Rubric 做审验。会议没有逐字稿，两项建议怎样落实、是否进入首版都未明确。

## 写作助手方案进展

少坤在 20:14 编辑刘洋的《撰写方案简述》，22:35 再次打开。当时的方案列出八个智能体，按角色分配工具，由工具执行确定性校验，框架负责组装上下文，智能体之间传递论点骨架、素材条目等结构化产物。方案还列出了体裁层、可复用的前后端代码和需要新做的部分。缺少前一版对照，少坤当天改动的具体条目和首版验收范围仍不清楚。

## 测试与产品沟通

少坤向潘孝权询问测试环境的访问关系，得知前后端部署在不同环境。晚间他把测试会话发给邓采方，收到前端构建命令，尚无构建和部署结果。

少坤还主动约陈泽通话。当晚王震宇和陈泽分别查看了社会科学研究平台框架稿和《箴研 · 数智皮书快反研报平台》。通话内容未留下来，是否谈到了这些设计尚不清楚。

## 模型使用体验

少坤向陈泽转述同门的本地体验。单张 5090 能运行一个 27B 量化模型，可用于编程，支持多模态，上下文约 260K，思考较慢。陈泽另在开发群建议使用 `sol medium`，认为能力相近、速度更快且更省 token。少坤是否从前一天的 `high` 再次调档未知。

延伸阅读　[当日事实记录](/episodic/2026/08/19/days/facts.md)

[《2026-08-20 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/08/20/days/facts.md)
