---
type: Decision Record
title: DATGS 开发分支与交付约定
description: 前后端日常开发统一以 develop 为基线和 PR 目标；记录11月10日误用 main 的原因与纠正
tags: [datgs, development, branches, workflow]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-11T00:02:20+08:00
sources:
  - id: owner-develop-default-20261110
    resource: conversation://codex/01a1c625-7d3b-7eb1-a050-3367741ec789
    author: human:tang-shaokun
    title: 所有 DATGS 开发默认合并到 Develop
  - id: workspace-rules
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md
    title: DATGS 工作区开发规则
  - id: codeup-repositories-and-prs-20261110
    resource: command://yx/2026-11-10-datgs-branches-and-pr-targets
    author: agent:jarvis
    title: 两仓默认分支、近期 PR 状态及开发机 Git 历史核对
  - resource: https://help.aliyun.com/zh/yunxiao/developer-reference/updatechangerequest-update-merge-request-basic-information
    title: 云效 UpdateChangeRequest 支持更新标题和描述
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045
    title: 四个专报体裁后端 develop PR
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411
    title: 四个专报体裁前端 develop PR
---

# DATGS 开发分支与交付约定

2026-11-10，汤少坤明确纠正：**所有 DATGS 开发默认合并到 `develop`**。适用前端与后端；实际分支名为小写 `develop`。主题工作树从最新 `origin/develop` 创建，PR 明确指定目标 `develop`；后续合并按已有授权执行。使用 `main` 作为本次目标须有用户明确指令。[本人纠正](conversation://codex/01a1c625-7d3b-7eb1-a050-3367741ec789)

执行入口为开发机的 [DATGS 工作区规则](ssh://fayu-dev-tsk/home/tsk/projects/datgs/AGENTS.md)，通用流程见 [LifeKernel 开发协作规则](../../../.agents/development.md)。前后端仓库分别位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend` 和 `datgs-backend`。

## 11月10日偏差与原因

实时核对云效，两仓的 `defaultBranch` 都是 `main`。工作区规则和后端根级规则此前没有明确日常开发目标；前端没有根级 `AGENTS.md`。10月23日的通用规则修改又使用了 `origin/main` 示例、将 develop 与本地分支一起列为非默认基线，并将“develop 集成”列为按需执行。执行时把仓库默认分支当作任务目标，造成反复选错；项目已有多次向 develop 交付的历史，任务开始和创建 PR 前应据此落实项目约定。

本次核实到三轮偏差：

| 任务 | main 目标 | 已核实的处理 |
| --- | --- | --- |
| Agent 连接验活、回答收藏 | 后端 PR1030、前端 PR1401 实际合入 main | PR1031、PR1402 已合并撤回；分别重提 develop PR1032、PR1403 |
| Fayu Service Hub 只读运行接口 | 后端 PR1033 目标 main | 已关闭，替代 PR1034 已合入 develop |
| 四个专报体裁 | 后端 PR1044、前端 PR1408 初始目标 main | 两个旧单已关闭；后端重提 PR1045，前端由原开发会话重提 PR1411，服务端确认两者目标均为 develop，待审未合并 |

此后通用规则按项目确认 F，使用 `origin/<F>` 说明基线；DATGS 的开发入口明确前后端以 develop 交付。仓库默认分支与任务交付目标分别读取，PR 目标以服务端最终状态核实。

本次还实测发现：`yx pr edit --base develop` 返回成功后，原 PR 的目标仍为 main。CLI 向更新接口传入了 `targetBranch`；[官方接口](https://help.aliyun.com/zh/yunxiao/developer-reference/updatechangerequest-update-merge-request-basic-information)列出的可更新字段为标题和描述。因此采用原来源分支新建 develop PR、核实目标后关闭旧单。重提时已检查来源相对最新 develop 的完整文件清单：后端34个文件、前端4个文件，均属于专报任务；本会话没有合并或部署产品代码。
