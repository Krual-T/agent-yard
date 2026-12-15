---
type: Note
title: DARPA 10月测试机发布历史
description: DARPA 测试机在 2026 年 10 月完成了 Taskiq 切换、知识文件持久化和三次前后端联合发布。期间排查的两次 Agent 故障，一次源于目录尚未创建，另一次暴露了工具异常会中断整轮对话的问题。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/deployment/release-history-2026-10.md
  title: DARPA 10月测试机发布历史（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/darpa/test-deployment-preflight.md"
  title: "DARPA 10月测试机发布历史 · original-record-1"
- resource: "http://123.56.234.128:6006/openapi.json"
  title: "DARPA 10月测试机发布历史 · OpenAPI"
- resource: "http://123.56.234.128:5000/login"
  title: "登录入口"
- resource: "http://123.56.234.128:51888/simulator"
  title: "演示入口"
- resource: "conversation://codex/01a15c5c-a491-77c3-8c3a-51b83c5fdb22"
  title: "核查会话"
- resource: "conversation://codex/01a159aa-5843-7a00-8009-df655b234e10"
  title: "本人要求"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39"
  title: "后端 PR #39：工具失败反馈模型并保持 Agent 继续执行"
- resource: "conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115"
  title: "发布会话"
- resource: "conversation://codex/01a1530a-e55d-7c30-851d-4392e34547d9"
  title: "沙箱配置要求"
---

# DARPA 10月测试机发布历史

## 三次联合发布

`darpa-test` 的常规前端、演示前端和后端分别使用 5000、51888、6006 端口。三次发布固定的 `main` 版本如下。

| 发布批次 | 前端 | 后端 | 数据库版本 |
| --- | --- | --- | --- |
| `release-20261019T0850Z` | `1249476d` | `d37c5e15` | `20261018_0058` |
| `release-20261021T1533Z` | `84042136` | `005bb554` | `20261020_0059` |
| `release-20261023T1600Z` | `f7f211ef` | `2c2317f8` | `20261022_0060` |

首次升级时，少坤授权在旧队列排空后备份并清空 Redis 70／71／72，分别供 broker、结果后端和缓存使用。Celery 停用，systemd 通过 `app.sh run` 管理 API 和 Taskiq。沙箱单进程创建并发为 5，全局会话额度为 10，空闲未释放的会话仍占额度，运行容器上限 25、预警 20。知识文件和运行数据移入 `/root/.darpa-deploy/shared/`。

三次联合发布均沿用已有数据库版本。切换前检查活跃回合、后台任务、文档处理及九个 Taskiq 队列，依次切换后端、演示前端、常规前端。旧 release、systemd unit 和两套前端连同运行依赖分别保留，恢复时可整套切回。

## 验收与故障判断

三批均查过知识文件下载、检索、83 条公开反演记录及详情九问。首批还跑通真实 Bash、SSE、Taskiq 清理和 Langfuse 观测。第二批验证了 DOCX 转 PDF。末批确认八位人物配置已交付，未做模型回答、视觉或全量回归验收。

首批的两个前端共用 Agent 和后端。演示版允许匿名看页面，实际对话仍需登录。一次 Bash 报错来自 `ls` 访问尚未创建的“调研”目录，退出码为 2，随后任务正常完成，Docker 无异常。

AIQ 对话中，模型两次传错 Amendment 04 的 UUID，`KnowledgeDomainError` 中断整轮并取消并行读取。少坤发送“继续”后读取成功。修复覆盖 37 个工具，主、子助手共用 `ToolErrorMiddleware`，普通失败向模型返回简短原因，保留授权、提问中断和主动取消，写入不自动重试。主、子助手均通过真实模型恢复测试，修复随第二批上线。

延伸阅读　[DARPA PR 43 前后 37 个工具返回信息完整性审查](/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md) · [DARPA develop 新增改动 PR（2026-10-19）](/episodic/2026/10/19/delivery/darpa/pr-20261019/README.md) · [DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md) · [DARPA 平行对话：愿景、人物包与开发现状](/semantic/entities/projects/darpa/agent/persona.md)

[《DARPA 10月测试机发布历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/deployment/release-history-2026-10.md)
