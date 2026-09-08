---
type: Decision Record
title: LifeKernel 数据按所有权与生命周期放置
description: 取消 .lifekernel 通用忽略桶，按持久价值、业务所有权、可重建性和凭据风险决定目录与 Git 边界
tags: [decision, lifekernel, data, git, runtime, storage]
aliases: [LifeKernel 本地数据规则, .lifekernel 整理决定]
keywords: [data placement, git policy, local state, cache, evidence, artifacts, tmp]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-09-08T12:18:24+08:00
sources:
  - id: data-placement-correction
    resource: conversation://lifekernel/2026-09-08-local-data-placement
    author: human:tang-shaokun
---

# LifeKernel 数据按所有权与生命周期放置

2026 年 9 月 8 日，汤少坤指出 `.lifekernel/` 已堆积大量用途不明的目录，并要求重新判断为什么数据放在那里、为什么不进入 Git。LifeKernel 因此取消“只要不进 Git 就放入 `.lifekernel`”的默认做法。

## 当前决定

- 小型、持续有用、难以可靠重建、需要跨设备恢复或审计且不含凭据的数据，默认进入当前私有 Git。私人属性和工具生成属性都不能单独成为排除理由。
- 正式知识、决定和跨对话任务状态继续进入 `wiki/`；结构化业务数据进入自己的业务目录，不伪装成 Wiki。
- 周期报告原始证据归 `feishu/logs/evidence/`，模块构建产物归所属模块，实验室附件归 `projects/lab/`，一次性工作归 `tmp/`，可重建工具归 XDG cache，机器本地备份归 XDG data。
- 密钥、token、Cookie、私钥和可重放鉴权材料始终禁止进入 Git；持续增长的大型原始附件和可重建运行环境也不进入。
- `.lifekernel/` 已彻底删除，且不再列入 `.gitignore`；若它被意外重新创建，Git 状态应直接暴露这一回退。

## 首轮迁移

- 私人收藏来源快照、manifest、生成器和研究队列迁入 Git 跟踪的 `data/favorites/`；派生索引和视图保持忽略。
- 已确认的改进项与聚合 JSON 快照迁入 Git 跟踪的 `improvements/`；原始实验材料和 HTML 看板保持忽略。
- 日报项目对话回补快照迁入 `feishu/logs/evidence/backfills/`；四份已被新口径取代的 2026-09-06 中间快照移入系统回收站。
- AnyDoc 安装迁入 XDG cache，DATGS Wiki 镜像迁入 XDG data，蓝藻论文导入暂存迁入对应 `projects/lab/` 目录。
- 旧总控简报、运行日志、草稿、验证截图和一次性 DATGS Wiki 工作副本集中到 `tmp/legacy-lifekernel/`，明确为待清理材料，不再继续增长。
- DSH 构建包迁入 `dsh-extensions/.artifacts/`；2026 年 9 月 8 日通过仓库安装器重写当前 Web profile，使其直接引用模块 artifact，随后删除兼容链接和 `.lifekernel/`。历史 DSH 切换备份改为引用备份自带的 `profile-artifacts/`，不再依赖项目目录。
- 根目录 `output/` 中可长期审计的系统提示词重建稿迁入 `research/system-prompts/`，空的 ImageGen 输出目录随之删除；无项目消费者的 `config/mcporter.json` 直接删除，不迁入 `tmp/`。

具体判断矩阵和提交边界以项目根 `GIT_DATA_POLICY.md` 为准。
