---
type: Note
title: "DARPA 开发机前后端联调环境"
description: "开发主机、工作树、构建入口与各技术主题的当前导航"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-development-location-policy-20261015
    resource: conversation://codex/01a13e13-0701-7523-84d9-051033eea512
    author: human:tang-shaokun
  - id: development-location-policy-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 开发机前后端联调环境

## 开发位置与工作树约定（2026-10-15）

汤少坤反馈 DARPA 开发经常误写本地副本，随后授权修改。DARPA 在 `fayu-dev-tsk`（用户 `tsk`）编辑、创建工作树、验证和提交；主工作区为 `/home/tsk/projects/darpa_fullstack`，后端是其下 `darpa_backend` 的独立 Git 仓库。本地副本仅供查阅，开发机不可达时报告阻塞；本人当前明确指定其他环境时按其指令执行。

新任务默认从目标仓库的 `develop` 创建 `dev/<任务名>` 分支。自行创建的工作树使用 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack`，后端工作树放在其中的 `darpa_backend`，分别由各自仓库创建。前后端需要共用 Skill、构建或测试入口时保留嵌套结构，当前任务已有工作树时复用。

本机 `/home/Shaokun.Tang/.codex/AGENTS.md` 和开发机 `/home/tsk/.codex/AGENTS.md` 保存通用开发规则及 DARPA 开发机规则入口；两台机器的 `config.toml` 均设置 `[desktop].git-branch-prefix = "dev/"`。开发机 fullstack 与后端的根 `AGENTS.md` 保存项目规则，提交分别为 `53108b6` 和 `75e0416`。配置解析、其余设置一致性、两份用户级规则一致性及文档提交门禁通过；后端两份主 Prompt 的原暂存修改保留。没有推送、部署或重启服务；跨任务遵循效果需从后续真实开发任务观察，不能据配置写入认定已消除误写。

规则变更的观察范围和恢复方式见[开发位置与分支命名改进项](../../improvements/items/development-location-and-branch-naming.json)。[本人授权](conversation://codex/01a13e13-0701-7523-84d9-051033eea512) [实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy)

## 构建与启动固定入口

在开发机 fullstack 根目录按 `service/README.md` 执行 `./service/frontend-build.sh && ./service/run.sh`。构建前停止脚本管理的正式前端，成功后重启后端并启动前端；单独重启后端用 `./service/backend-start.sh`。缺省前端 7000、后端 7006，同机 DATGS 的 6006 不属于 DARPA。日志、PID 与锁在受忽略的 `service/.run/`。

截至 2026-10-15 最后记录，数据库迁移为 `20261015_0051`，API 与 Taskiq 已就绪，7000 登录页、7006 文档及 OpenAPI 和本机访问入口 `http://100.92.227.64:15016/login` 返回 200。这是部署检查快照，后续运行状态应实时读取。随后 research 合并未重启服务，不能把源码 HEAD 等同运行内容。

## 分主题恢复

| 主题 | 权威记忆 |
| --- | --- |
| 资料交付、实体关系与知识库接入 | [业务与检索入口](darpa-benchmark-retrieval-model.md) |
| 对标应用、查询工具与上下文 | [benchmarking](darpa/agent/benchmarking.md) |
| 调研、写作与领域方法 | [调研与写作](darpa/agent/research-and-writing.md) |
| 主子智能体与消息队列 | [异步协作](darpa/agent/async-messaging.md) |
| 容量展示与压缩缺口 | [上下文整理](darpa/agent/context-memory.md) |
| 提问选项与手写回答 | [交互布局](darpa/agent/clarification-ui.md) |
| 思考模型、保存与前端隐藏 | [思考模型](darpa/agent/thinking-model.md) |
| Harness、资源与平行对话 | [Agent 架构](darpa/agent/architecture.md) |
| 模糊需求场景与 S01 评审 | [评测设计](darpa/agent/evaluation.md) |
| Taskiq 全面接管 | [后台队列](darpa/task-queue.md) |
| 选测与提交检查 | [测试治理](darpa/testing-governance.md) |
| Git 身份修复、旧提交映射与初始部署 | [开发历史](darpa/development-history.md) |

Git 历史于 2026-10-15 整理过，早期短提交号与分支名按历史记录理解，恢复旧工作前先查映射。开发机两份主 Prompt 的暂存修改及旧 Skill 的暂存删除属于其他工作，后续操作继续保留。
