---
type: Research Record
title: DARPA PR 内容覆盖审阅
description: 首次审阅 DARPA 两份 PR 时，我从 925 项净文件差异中梳理出前端 7 个、后端 8 个职责主题，并重点核对了 Agent 分层、异步通信和用户中途输入的实际行为。疑似漏项主要出在文案，未提交实验和旧 stash 保留原状。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md
  title: DARPA PR 内容覆盖审阅（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/pr-20261017/review.md"
  title: "DARPA PR 内容覆盖审阅 · original-research-record"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11"
  title: "前端 PR #11"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32"
  title: "后端 PR #32"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/fullstack.md?versionId=26262a79-66e3-4dc7-b0d6-bb13bee644a8"
  title: "前端文案"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/backend.md?versionId=bae0dc1c-5285-4a45-b998-cd16aa4bb8a2"
  title: "后端文案"
---

# DARPA PR 内容覆盖审阅

## 从净差异中找出值得讲的变化

少坤让我检查两份 DARPA PR 有没有遗漏。审阅时，前端 `4e52c12e` 相对 `b881c4d4` 有 102 条提交、157 个差异文件，后端 `17161a73` 相对 `319b7f70` 有 171 条提交、768 个差异文件。我用完整清单确定主题，再读容易漏掉或说错的实现。远程基线虽在 10 月 12 日，未发布工作从 9 月 25 日就已开始。

前端分为共享会话、应用入口、知识库、评测、执行观察、开发服务和工程维护。后端分为 Agent 架构、Harness、Application、Sessions、知识库、评测、运行基础设施和工程验证。问询、稿件检查、模型重试、上下文容量和文件交付都放回各自职责下展开。

远程后端早已有三层目录。真正变化的是业务上下文交由应用的 `ContextBuilder` 按角色和可用工具提供，Harness 负责授权、装配与执行，Sessions 保存和分发状态。通用调研方法归 Harness，科技项目分析归对标应用。知识库处理文档队列和模型并发，跨模块后台调度归 Taskiq。

## 容易被一句“支持异步协作”省掉的细节

子会话独立执行，同一会话树内主子双向、同级之间都能通信。`immediate` 在下次模型调用前采用，`after_current` 等当前轮结束，闲置助手收到排队消息后可启动新轮次。等待可选任一或全部任务，也可被新消息或超时打断。取消覆盖后代，完成或失败会通知父助手并附可用的结果文件入口。

用户运行中普通发送默认排队，点“引导”把同一条消息改为即时投递。界面先显示“待查看”，checkpoint 确认采用后沿用原消息 ID 展示正文。编辑须先撤回成功，再恢复文字、附件和已有草稿。停止后，尚未公开的未采用即时输入仍可编辑或重发。

旧分支与 stash 的主要能力已在待提版本中，未提交实验没有一并带入。发布前两端快进至 `4f8bd86c`、`6d55497d`。前端通过 95 项本地测试和 5 个真实后端场景，后端通过 48 项治理检查、1,748 项业务测试，跳过 1 项、排除 33 项 external。#11 和 #32 已创建并发给少坤，尚未合并。

延伸阅读　[DARPA 前后端 PR 发布记录与主题来源](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md)

[《DARPA PR 内容覆盖审阅》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md)
