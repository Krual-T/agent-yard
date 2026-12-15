---
type: Daily Fact Record
title: 2026-10-04 当日事实记录
description: 少坤查清了线上和测试 DATGS 的解析依赖，并向揭熔阳说明知识库用 MinerU、审验用 PaddleOCR。蓝藻实验则从检查旧增强的真实性推进到启动新一轮数据构建。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: '2026-10-04'
  start: '2026-10-03T23:30:00+08:00'
  end: '2026-10-04T23:30:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: guided-review-20261009
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/04/days/facts.md
  title: 2026-10-04 当日事实记录（重写前全文）
---

# 2026-10-04 当日事实记录

## DATGS 的三条解析路径

少坤让我先验证服务器能否登录，再查线上和测试环境实际调用哪套 RAG Server 和 Worker。他提醒我从飞书历史里找地址。沿启动环境和配置加载链追下去，我定位并登录了两台服务主机，两套 DATGS 当时都指向 RAG dev。生产进程内的 Settings 没有直接读到，部署目录还有未提交的审验改动，排查时要结合现场代码看。

知识库实际调用 MinerU，审验走远程 PaddleOCR，接口路径里仍有 `mineru`。DOCX 审验主稿可以从本地提取正文，再借远程解析定位版面。普通聊天附件则由 DATGS 用本地库解析 PDF、Word、表格和幻灯片，把文本交给 Sandbox。扫描 PDF 缺少文字层时，这条路径不会自动转 OCR。

我向少坤报告已通过工作飞书发送结果并保存服务器地址。少坤把两种解析器的分工告诉揭熔阳，傍晚揭熔阳提出“那把知识库切 paddle 吧”。当天没有后续答复或切换结果。

## 蓝藻增强从视觉差异转向成像机制

文献核查没有找到单独验证反光增强收益或三专家互补的直接证据，部分合成蓝藻研究还需要人工重标。新一轮实验改用曝光衰减与噪声、训练图驱动的藻水弱分离、局部随机耀斑。预览里大片反光像羽毛或鱼群，随后改成细碎亮斑。18:21，我报告已在新目录启动数据构建，准备从共同的 E0 权重训练三专家和混合模型。此前看到的训练与交叉评测成功状态属于旧一轮实验。

延伸阅读　[2026-10-04 本人复盘补充](/episodic/2026/10/04/days/reflection.md)

[《2026-10-04 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/10/04/days/facts.md)
