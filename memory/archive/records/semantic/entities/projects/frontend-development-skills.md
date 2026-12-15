---
type: Integration Note
title: 前端开发 Skills 的选型与安装
description: Vercel 三件套与 Anthropic frontend-design 的本人选择、本机安装范围、上游版本与验证结果
tags: [skills, frontend, react, codex]
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe
    author: human:tang-shaokun
  - id: vercel-upstream
    resource: https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278
    author: vercel-labs
  - id: anthropic-upstream
    resource: https://github.com/anthropics/skills/tree/dbd4588f9e1033efb41dad4bef2f7947c8993d44
    author: anthropics
  - id: installation
    resource: command://codex/frontend-skills-install-verification/2026-10-16
    author: agent:jarvis
---

# 前端开发 Skills 的选型与安装

2026-10-16，汤少坤在讨论 DARPA 共用 Agent UI、工具抽象与开闭原则后，明确要求纳入并安装 Vercel 三件套及 Anthropic `frontend-design`。本次选择四个具体 skill，没有授权安装 SOLID 候选 `solidifier` 或完整 Impeccable 工具集。[本人要求](conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe)

## 安装范围

安装主机为 `Shaokun.Tang-ThinkPad`，用户为 `Shaokun.Tang`。四个 skill 保留上游内容，通过 Codex 自带 `skill-installer` 安装到 `/home/Shaokun.Tang/.codex/skills/`，由本机 Codex 识别为 `scope: user`。本次没有安装到 Fayu 开发机或其他设备，也没有修改 DARPA 代码。

| Skill 标识 | 安装目录名 | 用途 |
| --- | --- | --- |
| `vercel-composition-patterns` | `composition-patterns` | React 组件组合、复合组件、状态与 UI 解耦、可复用接口 |
| `vercel-react-best-practices` | `react-best-practices` | React/Next.js 请求、加载、渲染和性能实践 |
| `web-design-guidelines` | `web-design-guidelines` | 界面代码的无障碍、焦点、交互、动画及内容边界审查 |
| `frontend-design` | `frontend-design` | 视觉方向、字体、配色、布局与设计自评 |

前三项来自 `vercel-labs/agent-skills` 的 `skills/`，固定安装提交为 `063bee94c3f4df8453406c830b0a7df0f2860278`。最后一项来自 `anthropics/skills` 的 `skills/frontend-design`，固定安装提交为 `dbd4588f9e1033efb41dad4bef2f7947c8993d44`。第三方安装副本不进入 LifeKernel Git，来源和恢复信息由本页保存。

## 验证及使用边界

安装当日，四项均通过 Codex 自带的 `quick_validate.py` 格式检查。使用本机 Codex CLI `0.162.1` 启动独立 app-server，调用 `skills/list` 并强制刷新，四项均返回 `enabled: true`、`scope: user`，没有这四项的加载错误。该检查确认安装和发现成功，尚未在 DARPA 的真实开发任务中对照评估增益；没有重启正在运行的 Codex 服务。

`web-design-guidelines` 的上游规则要求每次审查获取最新 `vercel-labs/web-interface-guidelines/command.md`，所以固定 skill 安装版本不等于冻结其远程规则。React 19 与 Next.js 专属条目按实际项目版本使用；视觉规则仍服从本人要求和项目既有设计系统。

## 维护

升级前查看上游变化，按实际使用反馈决定是否更新。复现当前安装时，对以上仓库、路径和提交调用 `skill-installer/scripts/install-skill-from-github.py`；脚本拒绝覆盖已经存在的目录。需要回退或移除时，可先将对应安装目录移出技能搜索路径并保留可恢复副本，不影响 DARPA 应用数据。
