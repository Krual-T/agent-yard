---
type: Deployment Assessment
title: DARPA 测试机发布记录
description: 最近已记录的10月24日发布及历史部署、发布前核查入口
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-06T23:09:00+08:00'
sources:
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/darpa/test-deployment-preflight.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
---

# DARPA 测试环境部署

## 记录时效与入口

本页最近一次发布记录为2026-10-24。部署版本、PID、健康与空闲状态均为当时观察；再次发布时按[开发环境入口](/semantic/entities/projects/darpa-dev-environment.md)及目标项目AGENTS实时核对。

- [10月测试机发布与排查历史](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md)
- [10月19日发布前检查快照](/archive/records/semantic/entities/projects/darpa/deployment/preflight-2026-10-19.md)

## 最近已记录的发布：2026-10-24，局长入口与人物头像已部署 test

按汤少坤要求，前端 PR [#37](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37) 与 [#38](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38) 已通过普通 merge 合入 main，两套前端均更新为 `ddc38db5adb785e8b4d42171e45855124cad599c`。发布批次为 `release-20261023T1820Z`，目标为 `darpa-test`（`root@123.56.234.128`）。本次只更新两套前端，后端继续运行上一批版本。

| 服务 | 实际 main 版本 | 运行位置与构建标识 | 入口 |
| --- | --- | --- | --- |
| 后端 | `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` | `/root/.darpa-deploy/releases/darpa-backend/2c2317f8de51-20261023T1600Z`；`darpa-backend.service` | [OpenAPI](http://123.56.234.128:6006/openapi.json) |
| 常规前端 | `ddc38db5adb785e8b4d42171e45855124cad599c` | `/root/darpa_frontend`；PM2 `darpa-frontend`；BUILD_ID `oU0LCOJcrzh_n9qu_k0aW` | [平行对话](http://123.56.234.128:5000/simulator/parallel/dialogue) |
| 演示前端 | `ddc38db5adb785e8b4d42171e45855124cad599c` | `/root/darpa_frontend_demo`；PM2 `darpa-frontend-demo`；BUILD_ID `7Ra4Xv-Z4jxIDuWg1kCgY` | [平行对话](http://123.56.234.128:51888/simulator/parallel/dialogue) |

### 本批发布与验收

两种生产构建均在 Fayu 独立任务工作树完成，test 接收构建制品与各自的运行依赖。发布使用既有服务锁、指定文件切换和失败恢复脚本；执行前确认没有其他同实例发布占用，active turns、pending jobs、处理中附件和文档、Agent owners 均为零，九个 Taskiq 队列的 pending／lag 均为零。

- 两套组织图页面均为 200，各 15 个 JS／CSS 资源通过；八张原始头像及八张 Next 优化头像分别通过。
- 七位非局长的直达地址均返回限制内容，局长地址返回聊天页面；两套认证 health、applications、threads API 正常。
- 使用真实浏览器确认两套均显示八人、七个原生 disabled 按钮和两个局长链接，八张头像均已加载。搜索 BTO 命中一人，演示版组织图内容未超出画布。常规版局长页面可进入，消息输入框、新建对话按钮和发送按钮均已显示。
- 后端保持 PID `3438131`、active、`NRestarts=0`；其他 PM2 服务保持原状态。本轮没有发起模型咨询。具体前端范围和工程验证见[平行对话记录](/semantic/entities/projects/darpa/agent/persona.md#当前前端范围2026-10-24)。

### 恢复材料与发布通知

最终审计目录为 `/root/.darpa-deploy/audit/release-20261023T1820Z/`，含 `acceptance-persona-frontends.json` 及发布前后运行快照。两套前端备份分别为 `/root/.darpa-deploy/backups/darpa-frontend/release-20261023T1820Z/`、`/root/.darpa-deploy/backups/darpa-frontend-demo/release-20261023T1820Z/`。上一业务稳定批次为 `release-20261023T1600Z`；中间批次 `release-20261023T1800Z` 的制品和备份继续保留。

开发机制品、脚本和构建日志位于 `/home/tsk/projects/darpa_fullstack/deploy/artifacts/release-20261023T1820Z/`，test 接收目录为 `/root/.darpa-deploy/incoming/frontends/release-20261023T1820Z/`。

Fayu 本次任务工作树已通过普通 `git worktree remove` 回收，来源分支 `user/tangshaokun/persona-director-ui` 与提交保留。两处 `.test-impact` 验证材料已迁至 `/home/tsk/projects/darpa_fullstack/.test-impact/persona-director-ui-20261024/` 下的 `fullstack/`、`frontend/`；回收前确认没有未交付内容、进程打开文件或容器挂载。

2026-10-24 02:48，已按本人授权，以用户身份在 ARPA & TW & US 群依次发送 PR #37 标题超链接与两条摘要，以及单独一条“已部署”；没有追加其他群消息。消息 ID 分别为 `om_x100b628e8e9ad8a0cd0399e93ae0e01`、`om_x100b628e8fd39ca0cf0e20f87e6a10b`。
