---
type: Research Record
title: "DARPA 前后端同步远程 main"
description: "研究记录：DARPA 前后端同步远程 main；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-main-merge.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:41:35+08:00"
---

# DARPA 前后端同步远程 main

2026-10-13，按汤少坤要求，将前后端远程 `main` 合入开发机现有开发分支，供后续修改使用。仓库位于 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，后端为其下独立 Git 仓库 `darpa_backend`。

## 合并对象

| 仓库 | 原开发分支 | 合并前 HEAD | 本次远程 main |
| --- | --- | --- | --- |
| 前端 | `user/tangshaokun/20260918_opt_agent_chat_interactions` | `7998fa2` | `b881c4d` |
| 后端 | `user/tangshaokun/20260918_feat_knowledge_rag_agent` | `49b6f27` | `319b7f7` |

前端相对远程 main 有 21 个独有提交，远程有 66 个；后端分别为 28 个、20 个。这些是提交图差集数量，包含合并提交和已通过其他路径整合的历史，不能解释为全部新增功能数量。

前后端各创建 `codex/merge-main-20261013` 分支验证。前端工作区为 `.test-impact/merge-main-20261013`，后端工作区为 `.test-impact/worktrees/merge-main-20261013`。

最终前端合并提交为 `b7b1cd7`，后端为 `d23d46d`，均已通过 fast-forward 进入原开发分支。分别检查确认对应 `origin/main` 是当前 HEAD 的祖先，未 push。

## 合并处理

前端三处文本冲突涉及预算反演报告页、控制面板及阶段组件。保留远程新增报告目录页和 `/simulator/inverse/budget-deduction-process` 过程演示页，过程页与组件统一从 `data/demo/fy2027-mainlines.ts` 导入 `Phase`、`PHASE_ORDER`。解决 Next.js page 模块导出与页面迁移的冲突。合并提交 `b7b1cd7` 已通过 fast-forward 进入原开发分支。

后端 Git 自动合并无文本冲突，但人物顾问集成测试依赖知识库重构前的目录结构：

- Agent 测试无法访问已移至知识库测试目录的 PostgreSQL fixture。在 `tests/integration/agent/conftest.py` 显式复用三个现有 fixture。
- 人物知识库权限测试仍引用旧 `repository` 和 `agent_scope` 路径，改为 `knowledge.management.repository`、`knowledge.access.agent_scope`。

完整回归还暴露已有上传全流程测试只消费 `knowledge_core`，无法领取已改由 `knowledge_documents` 执行的文档任务。将测试 worker 订阅补为两条队列。这一行修复与独立 Taskiq 分支已有修复相同，没有引入其运行时代码。

两项真实 embedding 交付测试调用共享 `execute_delivery` 时漏传必需的 `identity_redis`。补齐 fixture 注入和四处调用参数，继续使用隔离 Redis 与实际队列处理逻辑。

原后端主提示词 `app/modules/agent/harness/prompts/default/zh/main.md` 和 `app/modules/knowledge/TODOS.md` 的既有暂存／未暂存内容保持原样。Taskiq 实验分支保持独立。

远程新增跟踪的前端根 `AGENTS.md` 与原先忽略的本地同名文件重叠。原本地文件备份于前端 `.test-impact/AGENTS.before-main-merge-20261013.md`，保留其内容并追加远程关于禁止无头浏览器截图的要求；工作区因此显示 `M AGENTS.md`，未将私人本地规则提交到团队仓库。

## 验证

- 前端 `pnpm install --frozen-lockfile --ignore-scripts` 成功；依赖同时同步到原开发目录。
- `API_URL=http://127.0.0.1:7006/api pnpm build` 成功，包含 TypeScript 与静态页面生成。
- `pnpm test:agent`：7 passed。
- 冲突文件及自动合并的 `frontend/lib/api.ts` ESLint：0 errors、7 warnings，均为未使用导入。
- 后端 `quality_gate.py commit --staged` 成功：治理 17 passed，unit／contract 908 passed、3 skipped、6 deselected。
- 6 项 external unit／contract 测试因缺少真实服务配置跳过。
- API 4 passed；人物顾问集成测试首次因 fixture 不可见失败，修复后 9 passed、1 个旧路径导入失败；修正路径后该项 1 passed。人物顾问 10 项均已验证。
- fixture 变更后 governance 与测试规则复查通过；后续导入路径改动的测试规则与 staged diff 检查通过。
- 知识库 integration 与 system 首轮 80 passed、1 skipped，随后上传全流程因测试 worker 缺少文档队列订阅失败。补齐后该项 1 passed。
- 续跑 14 passed、5 skipped，随后真实 embedding 交付测试因缺少 `identity_redis` 参数失败。补齐后两项真实 embedding 测试 2 passed（213.61 秒）。
- 其余 36 个文件集中续跑：201 passed、13 skipped（503.22 秒），包括知识库迁移、队列、检索、Wiki 与进程测试。
- 后端分段去重合计 **1,237 passed、28 skipped**。已失败项均修复并通过复测，未重复计入治理复查和失败复跑的已通过项。上述结果来自分段运行，跳过项仍未验证。

后端合入后，主提示词与 TODOS 分别和合并前副本逐字节比较一致，TODOS 的 staged diff 也与合并前一致；原 `M`／`AM` 状态保留。副本及 merge 输出位于后端 `.test-impact/merge-main-20261013-local/`。

测试使用隔离 PostgreSQL、Redis、Elasticsearch 和临时材料目录。真实 embedding 测试按现有 fixture 只读加载原仓库模型配置，调用真实模型服务；数据库、队列及对象目录仍指向测试资源。验证日志保留各仓库的 `.test-impact/`。

## 运行边界

本次没有 push、执行业务数据库迁移或重启服务。远程 main 包含 `2026-10-11_add_eri_baa_profile.sql`，为项目详情增加 PDF 与 profile 两张表；后续部署应核对目标数据库是否已具备这些表和数据。

远程 `dev.sh` 默认后端端口改为 6016。当前开发环境仍使用前端 7000、后端 7006；后续通过该脚本启动时须显式设置 `BACKEND_PORT=7006 FRONTEND_PORT=7000` 并指定 `prod`。
