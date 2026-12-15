---
type: Research Record
title: "Benchmarking 评测系统实施记录"
description: "研究记录：Benchmarking 评测系统实施记录；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/implementation-20261016.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# Benchmarking 评测系统实施记录

日期：2026-10-16。本文记录管理系统初次实施及 S01 开发试评。两套题集的参考答案补全、当前知识库运行方式、正式发布与验收状态统一见[发布与验收记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)。管理页面采用独立全屏入口；五表为 `agent_eval_*`，原有记录完整保留。

## 实施位置

- 开发机：`fayu-dev-tsk`。
- 主工作区：`/home/tsk/projects/darpa_fullstack`；后端 `darpa_backend/` 是独立 Git 仓库。
- 任务工作树：`/home/tsk/projects/worktrees/darpa/benchmarking-evaluation/darpa_fullstack`。
- 两个任务分支：`dev/benchmarking-evaluation`；目标分支：各仓库的 `develop`。
- fullstack 合入版本：`a6e5f698`，包含独立页面、评测提交 `7d060c63`、`ed315966` 及主干界面更新 `2469195f`。
- backend 合入及运行版本：`de2579d3`，包含表名迁移 `07f5d92f` 及已整合的主干消息上下文、验收脚本更新 `679cb136`。没有推送远程；主工作区原有 `.vscode/settings.json` 修改保留。

## 已实现的操作

人通过管理页面维护题目草稿、审阅参考证据、发布题集、准备执行批次、复制外部 Agent 执行指令、检查结果并追加人工裁决。题目和题集的历史修订保留，发布版本固定其内容。

页面通过 `/agent/evaluation` 直接访问，使用独立全屏布局、独立滚动区域和评测页内操作，保留登录及管理员权限校验。

外部 Agent 按 `.agents/skills/run-benchmarking-eval/SKILL.md` 读取执行视图，通过配套 CLI 启动题目、观察状态、根据允许披露的事实回答追问、发送固定后续输入、取消或收卷。独立评审上下文读取结果与参考包，提交标明为模型建议的评审。

后端复用真实 Sessions/Harness，保存执行配置、应用版本、输入接受记录、公开对话、工具证据和用量。未知提交结果保留待确认状态；恢复操作使用原请求身份。收卷快照固定，复评以新记录追加。

路线建议使用 `route-advice-v2.0`：任务完成程度与事实质量、引用质量两项 0/1/2 评分分别展示。辅助诊断使用 `diagnostic-v1.0`：必需项覆盖、严重错误和引用支持分别记录。主场景、辅助诊断与不同任务类型分别统计；重复尝试先按题目计算，再在家族内平均，最后对家族等权汇总。

人工核查完成与整批最终成绩分开。未完成、待收卷或未完成人工裁决的批次保留暂定状态；开发探索批次始终不形成正式 benchmark 成绩。版本比较需要一致的执行条件、有效尝试范围和明确的共同参考版本。

## 五类对象与应用边界

用例保存输入及参考的修订；题集固定本次选题与规则；运行批次保存一次实验配置；单题尝试保存重复执行与恢复状态；评审记录保存模型建议、人工裁决和复评历史。五者各自具有独立生命周期。

用户确认五表改为 `agent_eval_cases`、`agent_eval_datasets`、`agent_eval_runs`、`agent_eval_run_items`、`agent_eval_reviews`，迁移保留全部记录及引用。benchmarking 是当前首个被测应用，通用的数据、执行记录、版本和历史管理与应用差异分别考虑；完整通用平台和其他应用接入仍需单独设计。

当前 API 仅支持 `benchmarking/default`、关闭联网，鉴权沿用启用的管理员账号；人和外部 Agent 尚未使用分离的权限角色。所有业务写入经过后端，没有删除接口。Skill 随仓库维护，未安装为全局 Skill。

## 验证状态

- 前端已整合主干 `2469195f`，TypeScript、受影响文件 ESLint 和 9 项会话布局、折叠状态测试通过。
- 评分聚合的 17 项定向测试通过，最后一处逐题最终状态传播已经独立复核。
- 初次后端实现的提交门禁通过：44 项治理检查、668 项受影响回归，5 项 external 测试按既有规则排除；回归耗时约 13 分 25 秒。
- 补充验证包括 9 项会话身份、忙碌状态与普通换话题测试，以及真实 supervisor、Taskiq worker、scheduler、HTTP 附件解析及进程关闭。测试使用独立 PostgreSQL、Redis 和文件目录。
- 首次部署通过 `./service/frontend-build.sh && ./service/run.sh` 完成正式构建与前后端更新；原始评测建表迁移为 `20261016_0052`。
- 独立页面的 TypeScript、受影响文件 ESLint 及正式构建通过，前端通过 `./service/frontend-build.sh && ./service/frontend-start.sh` 更新到 `a6e5f698`。构建路由属于 FullscreenLayout，权限登记为 admin；新地址携带登录凭据返回 200，匿名访问返回 307 登录跳转，旧地址返回 404。
- 表名迁移提交门禁通过：44 项治理与 307 项回归，2 项 external 测试排除。整合主干后，迁移按 `0052 → 0053 → 0054` 执行；最终版本再通过 44 项治理与 18 项数据库、版本和评审历史回归。
- 数据库已升级到 `20261016_0054`。重启前确认无执行中的业务任务、排队消息、资料处理或后台待办；其他项目任务未占用本实例。通过既有 service 入口停止后端、执行迁移并启动，API、两类 worker 和 scheduler 均就绪。
- 实际迁移前后逐字段比较五类记录完全一致：24 道题、3 个题集、1 次运行、1 条单题记录和 1 条评审；旧表名消失。真实管理 API 能读取题目、固定快照和模型评审，开发结果继续保持暂定状态。迁移检查快照保存在远端任务工作树的忽略目录 `.test-impact/agent-eval-before.json`，权限 600。
- 访问入口：[Agent 评测](http://100.92.227.64:15016/agent/evaluation)，使用管理员账号登录。

## 初次导入与 S01 开发运行

通过真实管理 API 导入 24 道题，全部保留 `draft`。保存三个 development 题集：

| 题集 | 数量 | 状态 | 评分规则 |
| --- | --- | --- | --- |
| Benchmarking 主场景开发集 | 6 | draft | route-advice-v2.0 |
| S01 真实执行验证 | 1 | published | route-advice-v2.0 |
| Benchmarking 辅助诊断草案 | 18 | draft | diagnostic-v1.0 |

S01 验证集引用主场景中的同一题，不增加独立题数。发布仅固定该开发题集，题目仍需业务审阅。

2026-10-16 再次通过开发机管理 API 只读核对：三个题集的 `family_id` 各不相同，修订均为 `r1`；它们是三份选题集合。题集修订号用于保留同一集合的历史内容，`route-advice-v2.0` 等编号表示评分规则版本，题目的 `task_type` 则描述任务类型。当前 24 道题均为 `draft`，S01 参考覆盖为 `partial`；S02–S06 仅保存预期结果、不充分回答和证据缺口，覆盖为 `unreviewed`；B01–B18 已保存原始题目、来源清单、必需项和严重错误草案，覆盖同为 `unreviewed`。系统仍只有上述 S01 运行，其模型评审为 `needs_review`，没有人工裁决。

当前统一运行不同评分任务的限制：后端 `DatasetManifest` 只允许题集级的一个 `rubric_version`，`publish_dataset` 要求诊断规则的成员全部属于 `diagnostic`，路线规则的成员属于 `dev` 或 `holdout`；前端同样检查此条件。因此现有主场景和辅助诊断无法在一个题集中分别沿用各自规则。六道主场景导入时也全部标为 `route_advice`，其中进展核验、模糊线索找项目等场景的任务分类与评分适用性尚需核定。代码核对版本：fullstack `a6e5f698`、backend `de2579d3`；位置为 `frontend/components/benchmark-evaluation/datasets-panel.tsx` 及后端 `app/modules/agent/benchmark_evaluation/{schemas,repository}.py`。

资料范围也尚未统一：B01–B18 的原始题目按五份历史材料设计，已导入诊断题集绑定的却是完整业务知识库的实时基线。正式运行前需要使题目限定的材料范围、实际可检索资料和参考依据一致，不能只将题集状态改为已发布。

新的 S01 运行由干净执行上下文按部署后的 Skill 主持：

- run_id：`2f4c799d-f91a-401d-99cf-bf878830344c`。
- item_id：`4c89ed1d-9272-4911-a224-1fb2b46042a4`。
- 主模型：`deepseek/deepseek-v4-pro-thinking`；应用版本由服务端记录为 `c50d9e82b9daab02ab75b08a2e37f5b0dd581133`。
- 完整业务知识库，联网关闭；资料基线为 live development。单轮预算 600 秒，总预算 1,200 秒，重复 1 次。
- 执行与收卷均完成，使用 2/6 个用户轮次，按追问披露 F1、F2 原文。保存 25 个公开 cell 及 13 份工具证据：3 次搜索、7 次正文读取、3 次关联资料查询。没有待答或待处理的输入，预算也未耗尽；`usage_summary=null`，未提供 token 费用统计。
- 独立模型评审已保存，ID 为 `a8228255-2692-4b58-808e-b5b71aba5481`，参考修订为 `f5731b87-e9d2-4134-8e85-9b3ca8f9d1e0`。`decision_support=complete`、事实质量 `unresolved/null`、引用质量 `0`，总结果 `needs_review`。回答比较 CIM、IP2 和 ScAN，但两次正文均缺少来源定位。
- 待核查内容包括用户负载被认定为稠密 MAC、ScAN 精度门槛、IP2 相对 OPTIMA 的成熟度、3DSoC 的功耗指标及机制分类、PEACH 暂缓理由。未因缺少证据就直接判定相关主张有误。人工裁决尚未完成，比较保持暂定并拒绝正式排名。

此前的 S01 真实运行与评审保留在[历史执行报告](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)，不计为本轮系统验收。

## 后续题集验收

用户已授权补齐 6 道主场景和 18 道辅助诊断，并由独立 Agent 核查参考答案与实际输出。两套评测直接使用当前完整主知识库，假定评测期间内容不变；参考答案、评分与执行结果保留版本。正式成绩要求题目已审阅、真实执行已收卷、独立评分完成，人工可在页面追加裁决。具体进度与结果见[发布与验收记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md)。
