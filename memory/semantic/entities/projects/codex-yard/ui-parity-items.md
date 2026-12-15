---
type: Engineering Note
title: Yard 原生对齐修复 Items
description: Yard 原生对齐首批 44 项中有 43 项验收并上线本机 8765，Item 41 仍缺 TeX 转 PDF 的宿主编译服务。补充的 Item 45 已随 49f0f2fb 上线，解决了桌面文件面板收窄后目录与正文无法并存的问题。
tags:
- codex-yard
- implementation
- ui
- parity
- items
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/ui-parity-items.md
  title: Yard 原生对齐修复 Items（重写前全文）
- resource: "conversation://codex/01a20442-0e33-7c43-b9bb-8e033dc84b7e"
  title: "本人要求全部记为item并开始持续推进"
- resource: "conversation://codex/01a211b1-e81e-7031-9db2-d5f220128ed4"
  title: "更正参考为Codex App，指出右侧树与左侧文件正文缺失，要求排查原版复刻和字体细节"
---

# Yard 原生对齐修复 Items

少坤在 Yard 讨论中说的“原版”指 Codex App，历史 Yard 用于回归比较。这轮固定对照 App `26.1013.40934` 和 CLI `0.169.1`，范围排除 Changes。首批交付合入 `main@3ffcfd1a`，通过 535 项测试及隐藏桌面 App 和个人配置后的独立验收，部署到 ThinkPad 的 8765，共享 CLI 保持运行。

## 对话与文件怎样保持连续

首页首条输入在正式回执前持续可见，发送失败保留草稿。空侧聊首次发送才创建，切换父对话、重载和结果未知时保留输入并防重复。全宽与分栏切换保留返回入口、焦点和输入目标。Summary 按主机与会话补全来源和产物，支持超过 16 个文件、生成图片和部分失败重试。

少坤追加的消息块消失问题，在真实 CLI 上由 Stop Hook 触发。同一轮有两段 `final_answer`，完成通知和分页摘要却只含末段。修复后完成通知只更新状态、错误和时间，历史按 ID 合并并保留已显示正文与顺序。冷启动展开 Work 时补回旧回复，收起后仍可见。六组浏览器验证中两段各出现一次、顺序正确。

Plan、压缩提示、审批、Hook、模型改路、侧栏状态、分组及重排也已接入。附件主点击预览，下载单列。XLSX/PPTX 支持保存、冲突恢复及导出 PDF，Word 可将选区、页码和评论带入草稿。CSV、TSV、XLSM、IPYNB 已验收，TeX 暂用可搜索源码。

## 桌面窄面板仍要保留文件树

初验漏掉了宽窗口内的窄面板。1280px 桌面把文件区压到 399px 时，旧逻辑因面板小于 520px 切成手机布局。`49f0f2fb` 改用整个窗口小于 768px 判断，桌面左正文右目录，手机用浮层。复用原版树核心、12px 箭头、蓝色开关、可选路径和文件名标签，字体为 system-ui 13px/400，行高 28px、间距 5px。560 项测试及线上宽桌面、399px 面板和 390px 深色窄屏复验通过。

[对话《更正参考为Codex App，指出右侧树与左侧文件正文缺失，要求排查原版复刻和字体细节》](conversation://codex/01a211b1-e81e-7031-9db2-d5f220128ed4)

延伸阅读　[对话、侧栏、文件审查结论与隔离复现](/semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md)

[《Yard 原生对齐修复 Items》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/ui-parity-items.md)
