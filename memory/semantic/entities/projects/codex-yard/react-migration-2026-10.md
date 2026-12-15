---
type: Note
title: Codex Yard 已停止的 React 迁移
description: '2026 年 10 月的 Yard 全量 React + TypeScript 重建通过了独立运行和 1,822 项测试，但部署后少坤认为操作体验与原版快照差距太大。按他的要求，PR #6 已关闭，迁移工作树已回收，正式服务恢复原版快照。'
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/react-migration-2026-10.md
  title: Codex Yard 已停止的 React 迁移（重写前全文）
---

# Codex Yard 已停止的 React 迁移

这次迁移的目标是让 Yard 的前端源码可以独立维护，同时保留原来的功能、数据和操作体验。少坤没有要求改版。最初几批在原版编译 JS 中替换指定组件，沿用原 React、状态和宿主。后来目标扩大到由自有 React + TypeScript 接管启动入口、页面树、路由、状态和交互，删除整个 `vendor/codex-app/`，保留 Codex CLI／daemon 作为外部协议后端。少坤另行决定停用 Mini/Pets，保留草稿和状态，独立临时侧聊继续保留。

### 技术验收遗漏了什么

少坤追问界面是否与以前一样时，我起初把变化概括为异常恢复提示。实际将原版 `bf1ac091` 与候选 `a766cca6` 放在同一 Chrome、1280×900、相同项目和回复下对照，发现正常页面已经变了。侧栏从 340px 缩到 260px，紧凑输入卡变成常驻多行表单，首页、标题、搜索、Goal 区块和消息正文也有差异。部署版虽已把侧栏恢复到 340px，少坤实际使用后仍觉得与原版“差距太大了”。其余体验差异和性能瓶颈当时没有逐项定位。

最终候选 `b9b12ed8` 在隐藏桌面安装的干净环境中完成离线安装、构建、启动和 12 项工具配置检查，分发包共 682 个文件，快照文件为零，完整测试 1,822 项全部通过。真实 CLI `0.164.0` 验证使用本地脚本供应商，SSH 为同机回环。候选曾部署到正式 8765，PR #6 随后关闭，未合入 Yard `main`。

### 再做同类迁移时

应该在替换页面结构之初就固定原版对照场景，逐项比较首页、已有对话、输入、侧栏、窄屏和实际操作过程。功能测试之外还要观察断线时的请求量。早期一个通过 1,821 项测试的候选，在远端不可用时曾积压 80,999 个请求和 21,815 个 IndexedDB 事务。

这轮还遇到独立 Manager 会话的交接消息停在队列里。少坤要求我直接负责收尾，改用当前对话的子智能体协助。判断交接是否生效，要看执行轮次实际收到的输入和交付内容。

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-task-workbench.md)

[《Codex Yard 已停止的 React 迁移》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/react-migration-2026-10.md)
