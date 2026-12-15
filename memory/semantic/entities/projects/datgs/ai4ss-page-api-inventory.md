---
type: Research Report
title: AI4SS 新页面模块与 API 清单
description: AI4SS 新页面的后端盘点显示，研究领域、项目、任务线程、执行历史、资源和共享文件已有可复用接口。候选方案采纳、批量作业、文稿版本、审验问题和领域里程碑等仍缺独立的业务状态与管理接口。
tags:
- ai4ss
- datgs
- api
- frontend
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-page-api-inventory.md
  title: AI4SS 新页面模块与 API 清单（重写前全文）
- resource: "conversation://codex/01a17b42-b401-7250-91d5-d4c46cc775ec"
  title: "新页面按模块与 API 开展；旧页面适配退出当前范围"
- resource: "conversation://codex/01a17b47-d51c-70e2-b6f0-ef0daaf86e16"
  title: "2026-10-27 新页面后端源码盘点；主控从授权宿主的本对话最终回复取回"
- resource: "https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb"
  title: "AI4SS 任务交互与字段设计，主控读取 revision 1745"
---

# AI4SS 新页面模块与 API 清单

### 新页面从哪里接入

少坤将工作范围定为全新 AI4SS 页面，旧页面适配退出这次讨论。我按任务交互文档 revision 1745 和后端 `develop@17ecc5e6` 区分了已注册的接口与页面仍需表达的业务状态。这次做了源码核对，未运行接口测试或真实研究任务。

研究任务本身就是会话线程。先在 `/research-domains/{domain_id}/projects/{research_project_id}/tasks` 创建任务，再带已有 `thread_id` 调用 `POST /agent-sessions/turns`。任务资源修改和删除应走 Research 入口，分别保留冻结检查和子线程递归删除。领域 `revision`、资源 `resource_version`、项目 `version` 独立校验。领域忙碌可能返回 `409 RESEARCH_DOMAIN_BUSY`，项目归档后保留历史，停止新建任务和启动运行。

当时启用的项目类型均为 v1。`general_research` 只支持 `free_chat`，`academic_paper` 支持规划、综述、研究设计、知识加工、实证分析、撰写、审验和润色，统一路由到 `ai4ss_academic`。项目有进度和阻塞原因，任务的运行状态从会话读取。助手完成一次工具调用后，页面仍需另行表达方案是否采纳、批次是否完成、审验问题是否解决。

### 实时显示与历史恢复

SSE 提供 `cell_state`、`cell_delta`、`stream_end`，事件 ID 用于续传，查询参数 `cursor` 优先于 `Last-Event-ID`。`type=all` 扩展到后代线程。遇到 `410 stream_expired`，用 `/turns` 恢复各轮当前 revision，或用 `/execution-tree` 读取子智能体历史。Research 响应带业务包装，核心执行与历史返回裸对象，部分通用接口即使 HTTP 200 也须检查业务状态。

### 资源与文件

领域可选知识库、量化库和联网搜索。同项目任务共享附件额度，部署有效值由 `GET /agent-sessions/upload-limits` 返回。`d229f33e` 的装配默认值为每次 10 个、单文件 20 MiB、空间共 10 个及 200 MiB，统计附件，排除 Agent 生成文件。

当时已有检索、库级图谱、文件读取下载和 `publish_artifact`。领域检索方案、保存结果集、知识网络、用户编辑与版本管理、成果清单及领域 Todo 仍缺专门接口。首批页面选取哪些模块尚未确定。

[AI4SS 任务交互与字段设计，主控读取 revision 1745](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb) · [对话《新页面按模块与 API 开展；旧页面适配退出当前范围》](conversation://codex/01a17b42-b401-7250-91d5-d4c46cc775ec)

延伸阅读　[AI4SS 初期范围与架构讨论](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md) · [当前开发范围、目录命名与后续讨论安排](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss-development-plan.md)

[《AI4SS 新页面模块与 API 清单》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-page-api-inventory.md)
