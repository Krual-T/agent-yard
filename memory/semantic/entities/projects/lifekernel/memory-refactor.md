---
type: Note
title: Mneme 记忆系统重构方案
description: Mneme 重构首先解决开发实例误选，让项目用途、仓库副本和现场核验共同决定操作位置。v0.5.1 在隔离样例中验证了检索、并发写入、恢复和部分会话注入能力，也暴露了改写问法漏检与新旧摘要并存的问题。
tags:
- lifekernel
- memory
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/memory-refactor.md
  title: Mneme 记忆系统重构方案（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/severity-research.md"
  title: "蓝藻水华严重程度的研究问题"
- resource: "/episodic/2026/10/03/experiments/cyanobacteria/segmentation/MATCHED_RUN_STOPPED.md"
  title: "步数实验已停止"
- resource: "https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md#6-links-and-paths"
  title: "Mneme 记忆系统重构方案 · OKF 0.3 §6"
- resource: "https://modelcontextprotocol.io/docs/develop/build-server"
  title: "Mneme 记忆系统重构方案 · MCP"
- resource: "https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md"
  title: "Mneme 记忆系统重构方案 · OKF 0.3"
- resource: "https://developers.openai.com/codex/hooks/"
  title: "Codex Hooks 文档"
- resource: "https://developers.openai.com/codex/app-server/"
  title: "Mneme 记忆系统重构方案 · Codex App Server"
- resource: "conversation://codex/01a271eb-9831-72c1-87e2-5710d4b382d8"
  title: "少坤在设计讨论中的要求"
---

# Mneme 记忆系统重构方案

## 为什么从 DATGS 开始

过去搜索“DATGS 开发机 仓库”，南网独立环境排在第一。少坤说“继续开发 DATGS 后端”时，先看会话是否已绑定任务，否则从项目入口找默认开发副本。明确提到南网才选客户环境。有多个匹配目标或指令与会话冲突时，列出差异再确认。

工作区内的 `datgs-backend` 和 `datgs-frontend` 各有 Git 根。设备页提供访问方式，仓库页列远端和副本，工作环境页指定组件、执行入口与目标分支，部署页另写运行位置和版本。写入前核对主机、Git 根、远端、工作树和实际分支。源码已检出仍可能缺依赖与服务，重启权限也要另查。

## 检索与恢复怎样实现

v0.5.1 采用 OKF 0.3，Markdown 是原文，SQLite 全文索引和反向链接可重建。页面由包内路径定位，改名后旧路径永久指向新页。每个获准读取的知识包单独提供 MCP 服务。`mneme_search` 默认返回前三条稳定且未过期的候选，`mneme_read_page` 读原文和版本，`mneme_backlinks` 查引用，可写模式下用 `mneme_save_pages` 整批保存。

保存时在包锁内复核 SHA-256，将原稿和拟写内容的摘要值写入 `.mneme-pending.json`，再逐页原子替换。中断时暂停读取，恢复时发现第三方修改就保留现场。直接编辑和外部同步仍需另验。

## 隔离试验留下的结论

ThinkPad 上通过 39 项测试和 55 个子用例。递归改名后重建索引，23 处内部引用的目标、片段和回链一致。17 页样例中，六个明确开发请求都在前两位找到实例，“上次客户单独开的那份代码在哪”漏检。向量检索留待同题比较召回、误选、耗时和成本后决定。

Codex CLI 0.177.3 和 App Server 的模拟请求都收到改期后的周五摘要，同时保留旧的周三摘要。动态信息需要标明来源、版本和替代关系，行动前重读正文。桌面端和真实模型的选择效果当时仍待验证。

旧 Wiki 向 Mneme 切换的方案要求分批比较原文、仅迁移结构版和中文审校版，每批审校覆盖率 100%，同一范围只保留一个写入入口。回退前先反向合并新增内容，保留 Git 历史和 RustFS 原件。现行记忆由 Mneme 维护。

延伸阅读　[DATGS 南网独立开发环境](/semantic/entities/projects/datgs/nanwang/worktree.md) · [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md) · [Mneme · Jarvis 的递归记忆系统](/semantic/entities/projects/lifekernel/memory-architecture.md) · [白山智能撰写 UI 设计参考](/semantic/entities/projects/datgs/writing-ui-design.md)

[《Mneme 记忆系统重构方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/memory-refactor.md)
