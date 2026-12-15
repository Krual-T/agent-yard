---
type: Note
title: DATGS 后端目录重构与 develop 融合
description: DATGS 后端目录重构通过 PR 916 合入 develop，保留了远端业务增量和旧会话恢复能力。审验回归暴露的 14 项失败来自过时的测试预期，修订后全部通过，开发机预览已关闭。
tags:
- work
- datgs
- backend
- refactor
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/backend-layout-refactor.md
  title: DATGS 后端目录重构与 develop 融合（重写前全文）
---

# DATGS 后端目录重构与 develop 融合

## 重构完成了什么

后端将入口、基础设施和业务领域迁入 `app/`，收拢 chat、review、write、ai4ss 应用。主、子助手定义与 Prompt 同包，配置明确归属，工具和子角色直接引用对象或定义类，`prompt_paths` 按实际加载顺序声明。

重构期间远端 `develop` 新增了 21 个提交。我用普通 merge 将 `764f8570` 与三轮重构的末次提交 `4dfe9618` 合成 `c4d682eb`，保留上下文压缩、用户原文标记、皮书审验 V2、发现裁决、PPT/POTX、五月专业版权限下线和旧 checkpoint 恢复。测试修订后，PR 916 合入 `develop@17ecc5e6`，受跟踪文件与来源 `e4ffa336` 一致。

## 审验完成与证据充分是两个判断

首轮 API 测试 324 项通过、14 项失败，在隔离的原始 `develop@764f8570` 上复现了完全相同的失败。5 项误把证据受限当作未完成。覆盖完整且无执行失败时，`insufficient_evidence` 可以计为完成，证据状态照常保留，`failed` 仍算未完成，声称已核实或已反驳却缺少证据的候选仍须拒绝。另 9 项要求 PDF 展示内部逐项清单，实际逐项结论和依据保留在 API 与 Markdown，PDF 展示摘要和状态。

修订三份 API 测试和行为合同后，治理 71 项、快速组 2085 项、API 338 项、普通集成 177 项全部通过。应用导入及演示文稿部署脚本另通过 22 项。

## 后续开发从哪里接续

与 DARPA `2c2317f8` 比较时，DATGS 的共享层仍直接处理部分业务策略，异步子任务邮箱、工具异常反馈、写入后引用检查、工具详情分页及上下文整理状态的公开与恢复仍有差异。AI4SS 4.0 空间与知识网络也在此次交付之外。

少坤要求将两个独立主仓库移入 `fayu-dev-tsk:/home/tsk/projects/datgs/`，旧入口保留软链接。预览曾跑通全部 10 个 Celery 队列，随后按要求停服、回收两棵工作树，释放 `5000/5006/5555`。前端代理配置 PR 1285 当时仍待合并。后端主仓库 `.test-impact/reports/retired-backend-layout-20261026/` 留有测试报告、日志和需替换工作树路径的启动脚本。

[仓库记录《后端重构 PR 916 合入 develop 后的版本》](git://datgs-backend/17ecc5e66716cd468dabeeea8f411d7410626dd5) · [对话《2026-10-26 要求收拢 DATGS 前后端目录，随后关闭预览服务并回收两个工作树》](conversation://codex/01a177ca-dc7d-7270-99cb-eb640b49fc6c)

延伸阅读　[DARPA 近期改动迁移到 DATGS 的评估](/semantic/entities/projects/darpa/2026-10-22-datgs-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DATGS 后端目录重构与 develop 融合》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/backend-layout-refactor.md)
