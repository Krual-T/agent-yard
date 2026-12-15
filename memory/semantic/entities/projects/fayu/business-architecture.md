---
type: Note
title: Fayu 业务与系统架构整理
description: Fayu 的新写作、AI4SS 和审验经 Agent Session 使用 Runtime 与 Sandbox，量化库和知识库同时为工具提供业务能力。架构图保留少坤手调的整体布局，后续编辑需从云端现有画板局部展开。
tags:
- fayu
- datgs
- darpa
- architecture
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/business-architecture.md
  title: Fayu 业务与系统架构整理（重写前全文）
- resource: "conversation://lifekernel/2026-09-26-fayu-business-architecture"
  title: "Fayu 业务与系统架构整理 · architecture-user-direction"
- resource: "https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf"
  title: "Fayu 业务与系统架构整理 · architecture-document"
- resource: "https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf?blockId=doxcnzJSgn5jmpHBgFRL6ydVQHf"
  title: "主画板"
---

# Fayu 业务与系统架构整理

## 从业务看 Agent Harness

少坤将新写作、AI4SS、审验、量化库和知识库并列放在《Fayu 核心业务与 Agent 依赖》顶部。前三项依赖 Agent Session，Session 使用 Runtime 和 Sandbox。商务合规检查、AutoWrite 与既有问答仍依赖 AlgoFlow。标为弃用的报告、工具箱、既有问答与会话对应旧业务模块，新写作正文、运行时工具和 Agent Sessions 仍各有职责。DARPA 在自己的仓库实现 Knowledge 与 Harness，未放入这张主图。

## 一轮会话如何执行

在 DATGS `16796d0d` 中，Session 校验并绑定附件，解析调度依赖 RAGService。Runtime 取得附件名称、解析状态和可读路径，正文由工具按需读取。审验助手另有上下文准备流程。

Orchestrator 构造 `AssistantRuntimeContext`，由 AssistantManager 结合定义、ToolManager 和 SkillManager 解析 `AssistantBundle`，装入模型、Prompt、工具、Skill 与子角色。实际工具受白名单、知识库和量化库选择、联网开关等约束。Middleware 处理阶段限制、预算、摘要和重试。Checkpoint 保存执行图与中断状态。Session Coordinator 驱动 Projector，将公开 Cell 和 Turn 状态先存入 PostgreSQL，Redis 承担实时事件流。

Sandbox 独立提供存储、会话文件空间和 Docker 执行隔离。用户可见范围包括 `outputs/`、`sqldata/`、`uploads/` 和命令工作目录 `workspace/`。工具查量化库走 QT，结果可落入 Sandbox。知识检索走 RAGService，联网检索另有服务，发布产物还要上传对象并登记元数据。

## 维护主画板

少坤手调的 74 个节点经 Runtime 局部展开后形成 114 个可编辑节点。保留 Context 指向执行循环、背景外右侧的 RAGService 及其依赖线。六条交叉连线使用飞书原生跳线，普通 JSON 回读缺少该设置。继续编辑前先读取云端现图，局部修改后核对实际导出图片，旧生成脚本会覆盖手调布局。图中关系来自源码与业务讨论，生产启用及流量情况尚未核实。

[《Fayu 业务与系统架构整理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/business-architecture.md)
