---
type: Weekly Analysis
title: 2026-W36 周分析
description: 2026-W36，写作助手进入前后端联调，少坤开始跟进 AI4SS，发现 Thread 文件隔离可能与项目共享 Sandbox 的预期冲突。文件导出两项修复已合入，附件下载转向按 ID 获取，部署和跨环境验证仍待完成。
tags:
- report
- weekly
- analysis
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
- resource: /archive/records/episodic/weeks/2026/2026-W36/analysis.md
  title: 2026-W36 周分析（重写前全文）
---

# 2026-W36 周分析

### 写作助手需要一次完整的长会话

少坤报告后端已跑通，9 月 1 日的 #722 集中交付统一 Runtime、九阶段状态机、正文版本管理和旧流程清理。他还细化阶段产物、补前端配置约定，并把审阅定为提出建议，避免系统自动反复返工。刘洋推进前端迁移、历史任务、批注导航与正文高亮等交互。

联调期间出现过后端漏合并、环境版本不一致和部署流水线连续失败。阶段中间文件原先决定不展示，随后又提出灵活退回。皮书 Skill 已有挂载说明，缺真实皮书质量结果。一次深调失败被怀疑触发内容风控，尚缺错误码、模型响应和对照样本。

我会先固定前后端提交和数据库版本，用同一个任务走完创建、澄清、规划、深调、正文 checkpoint、引用、附件、批注修订和历史恢复。这样才能把失败定位到具体阶段，再判断退回与中间文件展示该怎么改。

### AI4SS 的文件属于谁

少坤开始跟进 AI4SS 时，产品材料把研究域用于长期积累，项目承载具体研究，入口包括八类任务和自由对话。#733 却按 Thread 隔离 `uploads` 和 `workspace`，与同项目复用文件的预期有冲突。

少坤提出一个 Research Field 对应多个 Project，同一项目的 Thread 共用 Sandbox，正式成果归入项目 `outputs`。任务与能力的关系还需统一。决定修改还是回退 #733 前，最直接的检验是让两个 Thread 复用同一文件，逐项看权限、上下文继承和成果归属。

### 下载地址由谁决定

#726 修复 Word 加粗、Pandoc 和脚注 500，#729 用类型化 Profile 和服务统一导出，两项已合入。附件在域名与直接 IP、刚上传与刷新后表现不同，原因指向公开消息里保存了特定环境的 URL。团队决定只公开文件身份和元数据，由前端按 ID 下载。#731 尚缺合并、历史 URL 迁移和多环境复测。

通用 `view_image` 仍是评审稿，拟复用 Sandbox 权限，图片不进文本解析队列，单独处理计费和可观测性。模型价格、实现与评审结论都未定。

延伸阅读　[2026-W36 周事实记录](/episodic/weeks/2026/2026-W36/facts.md)

[《2026-W36 周分析》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W36/analysis.md)
