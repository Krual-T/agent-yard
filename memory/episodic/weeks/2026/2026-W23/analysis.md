---
type: Weekly Analysis
title: 2026-W23 周分析（历史迁移）
description: 6 月 1 日至 5 日，少坤参与排查 RAG 故障，修复自动撰写回调，并推进取消重试、附件绑定和学术绘图。搜索解耦测试通过后仍受部署网络限制，附件和任务取消也缺跨环节回归结果。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W23
  start: 2026-06-01
  end: 2026-06-06
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W23/2026-W23/本周分析.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W23/analysis.md
  title: 2026-W23 周分析（历史迁移）（重写前全文）
---

# 2026-W23 周分析（历史迁移）

## 搜索在测试环境能跑，部署机还缺网络条件

少坤发现 RAG 服务故障后重启，随后定位到批量超时配置不合理。团队继续排查 VPN、TUN、外网搜索和国内搜索兜底。揭熔阳完成了 web search 从 AlgoRAG 解耦的测试，但 DATGS 服务器当时没有 VPN，未立即部署。复盘时我建议把超时配置、代理端口、TUN 策略和国内兜底放在同一次发布验证里。

## 自动撰写与附件都涉及任务归属

陈泽提出撰写回调统计问题，少坤当天反馈已修复，又提交取消重试、不同轮次互相干扰和 Celery 异步连接异常相关 PR。方案涉及任务轮次、锁和 guard task。还缺快速反复取消重试后的结果，尤其要看旧任务会不会改写新轮次、数据库轮次是否正确、Worker 能否继续接活。审验智能体也在周五进入待办。

附件上传成功后，Agent 仍可能读不到文件。已有会话的 `assistant_id` 会被覆盖，新会话则涉及临时 upload session 如何绑定。#540 处理助手标识一致性，#545 把附件绑定到用户消息并更新测试，#546 修复子智能体 Skill 未挂载到共享沙箱的问题。复验要分别走新对话先上传、旧会话追加、子智能体读取三条路径，同时看前端回显。

## 学术绘图和导出

少坤提交的 #546 已有合并反馈，包含 `academic-figure`、学术写作材料结构、仓库地图和异步反模式文档入口。陈泽要求去掉 R，少坤仍观察到 Python／R 并列输出，drawio 绘图也待补。团队还讨论了 Codex 重连、代理和 `supports_websockets`，尚无统一配置的验证结果。

#543 处理 Markdown 转 DOCX 的中文引号。流式 JSON 和工具调用则会因双引号未转义而解析失败，群里有即时修复反馈。撰写下载是否同样受影响、解析失败后能否自动修复，仍需分别复现。

同期长文档调研涉及 RAGFlow 分块与 overlap、Oxford 981 页 PDF、双服务器四端口 MinerU pipeline 和小 PDF 上传优化。缺少前一版文档和会议纪要，哪些方案最终采用仍不清楚。

延伸阅读　[2026-W23 周事实记录（历史迁移）](/episodic/weeks/2026/2026-W23/facts.md)

[《2026-W23 周分析（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W23/analysis.md)
