---
type: Note
title: DATGS 后端目录重构与 develop 融合
description: 2026-10-26 后端三轮本地重构已在独立分支融合最新 develop，记录实际来源、验证与交付状态
tags: [work, datgs, backend, refactor]
status: stable
generated:
  by: agent:jarvis
sources:
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/worktrees/datgs/backend-layout?ref=c4d682ebb6919f963d8d8d5cad04021669bb1d29
    title: DATGS 后端融合工作树、Git 提交与测试日志
---

# DATGS 后端目录重构与 develop 融合

## 2026-10-26 确认状态

汤少坤授权先整理后端重构分支、融合远端增量并完成回归。

- 开发机：`fayu-dev-tsk`。
- 工作树：`/home/tsk/projects/worktrees/datgs/backend-layout`。
- 分支：`user/tangshaokun/20261026_refactor_backend_layout`。
- 基线：远端 `develop@764f857020e114f81217069bebafcc9a19737659`；融合前比重构分叉基线新增 21 个提交。
- 合并提交：`c4d682ebb6919f963d8d8d5cad04021669bb1d29`；两个父提交为 `764f8570` 和 `4dfe9618`。采用普通 merge，保留三轮重构历史。
- 原主工作区仍为 `develop@4dfe9618`；原有四个未跟踪脚本保持原样。

## 已完成范围

三轮原始重构分别是：`ee24caa5` 将入口、基础设施和业务领域迁入 `app/`；`57916fb1` 收拢 chat/review/write/ai4ss 应用并改用工具对象、子角色定义类直接引用；`4dfe9618` 统一主/子助手目录、真实 `prompt_paths` 和配置归属。

本次解决目录迁移与远端增量的冲突，保留上下文压缩、用户原文来源标记、皮书审验 V2 与发现裁决、PPT/POTX、五月专业版权限下线和旧 checkpoint 恢复。Prompt 与 Skill 原文按新归属迁移。

这次工作处理后端目录与增量融合。AI4SS 4.0 的空间与知识网络需求仍需另行实现。

## 验证与交付

- 完整提交门禁：71 项治理测试、2085 项单元/Server/非外部合同测试通过。
- 普通集成回归：177 项通过。
- 应用导入与演示文稿部署脚本：22 项通过；按项目门禁的 120 秒时限运行。
- 旧 checkpoint 反序列化和续写、双语 Prompt 路径、助手模型路由、PPT Skill 递归装配已在回归范围内。
- API 全量回归：324 项通过、14 项失败。14 项均已在原始远端 `764f8570` 的隔离环境复现相同原因；本次融合未发现新增回归。
- 存量 API 失败集中在三个文件：`test_review_excluded_extra.py` 1 项、`test_review_dynamic_risk_evidence.py` 4 项均为审验完成状态预期 `False`、实际 `True`；`test_review_tasks.py` 9 项为三个审验助手的报告 PDF 缺少测试期望的 `c1`。这些问题尚未修复，API 门禁仍为失败。
- 当前只有本地主题分支和合并提交；尚未推送、提 PR、合入远端或更新共享服务。

测试日志位于工作树 `.test-impact/reports/backend-layout-*.log`。基线验证采用 detached `764f8570`、独立虚拟环境与 Testcontainers，未复制生产 `.env`；对照日志随工作树测试报告保留。
