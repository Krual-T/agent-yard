---
type: Note
title: "DARPA 测试与提交门禁"
description: "变更影响选测、Git 环境隔离和开发规则入口"
status: stable
generated:
  by: process:codex
sources:
  - id: testing-policy-audit-20261014
    resource: /episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
  - id: test-gate-repair-20261017
    resource: conversation://codex/01a1475e-d495-7011-82f8-8910e70fd187
    author: process:codex
  - id: owner-independent-testing-proposal-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
---

# DARPA 测试与提交门禁

## 2026-10-18 复盘提出的改进方向

回顾 16 日关于跳过测试的提问时，本人澄清想省掉的是“反复跑同一批测试”，并表示总觉得测试太死板。这是对重复运行和现有测试方式的体验反馈，不是要求仅凭预计通过就跳过未验证的受影响行为。[本人说明](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

同轮本人进一步提出：需要专门的智能体，以测试行业专家的视角分析应有哪些测试用例；它必须与写业务代码的智能体分开，再“用代码进行对抗”。这里记录本人明确提出的独立测试方向；具体角色载体、用例设计与裁决流程、重复结果复用机制尚未实施，不倒写成 16 日已经存在的机制，也不将本次复盘当作修改开发机门禁的执行指令。后续讨论的判断与依据见[第 14 条回答区](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W42.md#2026-10-18--14--预计测试会过是否足以跳过验证)。[本人说明](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

## 已实施规则与历史验证

2026-10-14，本人明确测试用于验证改动及其影响范围；AGENTS.md 承载开发规则或习惯，不重复 Skill；当前远程没有 CI，CI 仅在本地。本人授权“开始”后已实施：后端入口统一引用测试 Skill，模块保留架构约束；commit 保留暂存选测，push 按全部引用的累计差异选测，ci 保留本地完整回归。Skill 在 fullstack 原路径纳入版本管理，集中维护执行时机、自动／人工分工、范围扩大与停止条件。后端 `559d6a8`、`c33604a` 已合入默认工作区；fullstack `8fa2de1`、`51f5b1a` 保存规则与 Skill。真实提交门禁治理 44 passed、自动选中业务 5 passed；推送测试仅使用隔离的本地 bare 仓库。Git 环境隔离修复已保留并验证，异常测试工作区未合并。没有外部推送、部署或重启，没有跨调用结果缓存，commit／push 仍可能重叠执行。行业依据、恢复经过与实际验证边界见[测试指导与门禁修改记录](/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md)。

此前 10 月 13 日“push 执行完整回归”的安排已被上述累计引用差异选测替代。公共 PostgreSQL fixture 复用定义，各测试数据库保持独立；commit 与 push 仍可能有重叠检查，没有跨调用结果缓存。

Git Hook 测试必须清除真实仓库定位环境变量，否则临时仓库测试可能写到真实仓库；相关修复和身份配置残留处理见[历史修复与映射](/semantic/entities/projects/darpa/development-history.md)。实际开发按开发机 AGENTS.md 与测试 Skill 执行。

2026-10-17，本人确认将前端 5 项旧模拟 API 测试改为真实后端集成测试，遵循项目禁止 mock 的规则。Fullstack `4f8bd86c` 已合入开发机 `develop`：统一入口 `npm run test:agent` 包含 95 项本地测试和 5 项真实后端场景，本轮全部通过；后者使用正式 FastAPI、JWT、PostgreSQL、Redis、React 和 JSDOM，覆盖会话取消、编辑与回答迟到响应隔离、人物会话管理及发送目标。恢复校验需要 DeepSeek 配置，可通过 `DARPA_FRONTEND_TEST_ENV` 指定已有后端配置文件；仅使用其中的 DeepSeek 凭据，数据库等资源均独立。通过数据库锁暂停后台执行，证明范围为请求受理与会话状态，不包含模型生成质量。环境准备及命令以远程 `frontend/README.md` 为准，完整依赖使用 `uv sync --frozen --all-extras` 安装到独立测试环境。

后端 `9b35c638`、`b00a4169` 均已合入开发机 `develop`：修复 Alembic、测试资源、Git 忽略规则和脚本的测试关联，移除 4 个无人调用的旧 Celery 测试辅助脚本，worker 配置回归使用真实 Taskiq 启动与关闭，并补齐评测后续执行测试依赖的 `application_deployment` fixture。正式提交 Hook 与累计推送门禁均通过；累计检查范围为 `319b7f70..b00a4169`，结果为 48 项治理测试、1,748 项业务测试通过，1 项因缺少真实 PaddleOCR endpoint 和 API Key 跳过，33 项外部测试按规则排除。本轮没有执行远端推送；改动仅涉及测试、门禁和说明，没有重启开发服务。移除的辅助脚本可从 Git 历史恢复。
