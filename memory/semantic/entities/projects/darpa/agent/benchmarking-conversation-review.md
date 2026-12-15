---
type: Conversation Review
title: DARPA benchmarking 试用前对话清理
description: 对标镜鉴开放试用前，少坤决定清空当时的历史列表，我通过业务接口软删除了 `admin` 的 63 条主对话。执行时关联的 36 份评测答卷均已有收卷快照，评测内容和评审提交信息完整保留。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/benchmarking-conversation-review.md
  title: DARPA benchmarking 试用前对话清理（重写前全文）
- resource: "conversation://codex/01a15c68-6cc0-7581-b1fa-95937d134313"
  title: "DARPA benchmarking 试用前对话清理 · owner-request"
- resource: "git://darpa_backend/d37c5e1503e3/app/modules/agent/sessions/repositories/agent_session_thread_repository.py"
  title: "DARPA benchmarking 试用前对话清理 · application-source"
- resource: "git://darpa_backend/d37c5e1503e3/app/modules/user/identity.py"
  title: "DARPA benchmarking 试用前对话清理 · owner-visibility"
---

# DARPA benchmarking 试用前对话清理

少坤准备让别人试用对标镜鉴，先让我筛选已有对话。我最初建议留 10 条作样例、40 条供内部使用、软删除 13 条。少坤看过后认为候选样例的历史也有问题，决定把这批全部清掉。

我按事先列出的 63 个 ID 核对归属，全部属于 `admin`（用户 ID 1）的 `benchmarking/default` 主对话，主会话和后代都没有执行中的轮次。通过 test 业务接口逐条软删除后，未删除的对标主对话剩 0 条。test 与开发机共用 PostgreSQL，两边列表同时变化。此前已软删除的 8 条未动。

原链接无法再从正常历史入口打开，正文、附件和子对话仍在，恢复时可按原 ID 定位。初筛有 37 条历史被归为评测相关，执行时评测表实际关联 36 条，均已收卷。逐条比较后，快照及评审提交信息均未变化，读取答卷可直接使用快照。

当时 5 个评测批次、54 次尝试都由 `admin` 创建。评测接口要求管理员权限，对话归登录者所有。`eval` 是观测系统用于筛选轨迹和设置保留策略的环境标签。外部试用可另建普通账号，只能看到自己的对话，管理员还能查看其他活跃账号的对话。这次没有新建试用账号。

延伸阅读　[DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md) · [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md)

[《DARPA benchmarking 试用前对话清理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/benchmarking-conversation-review.md)
