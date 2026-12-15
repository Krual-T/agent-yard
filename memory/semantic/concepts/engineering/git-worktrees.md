---
type: Research Report
title: Git worktree 最佳实践与当前开发流程诊断
description: 少坤要求并行开发的每个主题独立向最终目标分支提 PR，整批发布后的代码与固定验收版一致。工作树负责隔离源码，依赖复用和共享服务需要另行设计。
tags:
- git
- worktree
- docker
- codex
- development
- skills
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/git-worktrees.md
  title: Git worktree 最佳实践与当前开发流程诊断（重写前全文）
- resource: "conversation://lifekernel/2026-10-22-worktree-practices"
  title: "Git worktree 最佳实践与当前开发流程诊断 · owner-request"
- resource: "git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md"
  title: "Git worktree 最佳实践与当前开发流程诊断 · current-development-rules"
- resource: "https://git-scm.com/docs/git-worktree"
  title: "Git worktree 最佳实践与当前开发流程诊断 · git-worktree"
- resource: "https://git-scm.com/docs/gitworkflows"
  title: "Git worktree 最佳实践与当前开发流程诊断 · git-workflows"
- resource: "https://learn.chatgpt.com/docs/environments/git-worktrees"
  title: "Git worktree 最佳实践与当前开发流程诊断 · codex-worktrees"
- resource: "https://learn.chatgpt.com/docs/environments/local-environment"
  title: "Git worktree 最佳实践与当前开发流程诊断 · codex-environments"
- resource: "https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md"
  title: "Git worktree 最佳实践与当前开发流程诊断 · superpowers-worktrees"
- resource: "https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md"
  title: "Git worktree 最佳实践与当前开发流程诊断 · superpowers-finishing"
- resource: "https://worktrunk.dev/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · worktrunk"
- resource: "https://github.com/max-sixty/worktrunk/blob/main/skills/worktrunk/SKILL.md"
  title: "Git worktree 最佳实践与当前开发流程诊断 · worktrunk-skill"
- resource: "https://docs.docker.com/build/cache/optimize/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · docker-cache"
- resource: "https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · docker-layers"
- resource: "https://docs.docker.com/compose/how-tos/file-watch/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · docker-watch"
- resource: "https://docs.docker.com/compose/how-tos/project-name/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · docker-project-name"
- resource: "https://docs.docker.com/reference/compose-file/volumes/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · docker-volumes"
- resource: "https://docs.astral.sh/uv/guides/integration/docker/"
  title: "Git worktree 最佳实践与当前开发流程诊断 · uv-docker"
- resource: "https://git-scm.com/docs/git-merge"
  title: "Git worktree 最佳实践与当前开发流程诊断 · git-merge"
- resource: "https://git-scm.com/docs/git-diff"
  title: "Git worktree 最佳实践与当前开发流程诊断 · git-diff"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48"
  title: "Git worktree 最佳实践与当前开发流程诊断 · backend-pr48"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49"
  title: "Git worktree 最佳实践与当前开发流程诊断 · backend-pr49"
- resource: "https://docs.astral.sh/uv/guides/integration/docker/#intermediate-layers"
  title: "uv Docker 指南"
- resource: "https://git-scm.com/docs/git-merge#_true_merge"
  title: "Git worktree 最佳实践与当前开发流程诊断 · Git merge"
- resource: "https://github.com/Sylearn/wtflow/blob/main/SKILL.md"
  title: "Git worktree 最佳实践与当前开发流程诊断 · wtflow：worktrunk-workflows"
- resource: "https://github.com/obra/superpowers/issues/2397"
  title: "Git worktree 最佳实践与当前开发流程诊断 · Issue #2397"
- resource: "https://worktrunk.dev/merge/"
  title: "官方 merge 说明"
- resource: "https://worktrunk.dev/remove/"
  title: "remove 说明"
- resource: "https://worktrunk.dev/hook/"
  title: "官方 hook 说明"
- resource: "https://worktrunk.dev/step/#wt-step-copy-ignored"
  title: "copy-ignored 说明"
---

# Git worktree 最佳实践与当前开发流程诊断

## 让每个 PR 能单独选择合入

DARPA 旧流程要求从 `develop` 创建主题并持续吸收它的更新，后开的分支自然继承其他主题。后端下载 PR #48 就带上了上下文整理及验证记录。它与 `develop` 发往 `main` 的 #49 同记合并结果 `9a47873b`，实际进入 `main` 的还有资料读取性能改动和测试资源清理。该批随后整体撤销，判断功能是否仍在目标分支要看实际代码和差异。

少坤选定的做法是从最新远端目标 F（DARPA 当时为 `main`）创建 `user/tangshaokun/*`，各主题直接向 F 提 PR，只同步 F。开发和审阅可以并行，合入同一目标依次进行。只有真实代码依赖才要求前置能力先发布。`develop` 用于组合验收。

如果 A、B 的冲突只在 `develop` 上解决，两个原分支都不会带上解决结果。A 先合入 F 后，由 B 同步最新 F，在 B 上完成兼容修改。按实际合并方式重新组合候选、复验并固定验收提交 T。期间 F 再变化就重新对齐。整批合完执行 `git diff --exit-code <T> <main-sha> --`，无差异且退出码为 0 即可确认跟踪文件一致，无需提交 SHA 相同。

## 工作树与运行环境分开管理

并行写入者各用独立目录，同一任务的反馈复用原工作树。只读研究无需新建，串行小改动可使用独占目录。Fayu 当时根盘使用率达 99%，此前清理 73 个工作树登记后整盘净增约 32.2 GiB 可用空间。临时目录曾被共享 Squid 挂载，也曾保存业务数据。回收前要检查进程、挂载、忽略文件和独有提交，由创建方或宿主管理工具回收。

少坤不接受每个工作树重复下载安装和配置。我建议常驻一套 `develop` 联调验收环境，任务按需启动前后端容器。包缓存减少下载，依赖镜像层命中可跳过安装，统一入口注入配置。源码同步避开 `node_modules`，分别隔离构建产物、端口、挂载、数据库写入和队列消费。独立 PR 规则已同步到 LifeKernel、DARPA 和 `generate-pr`，Docker 方案尚未实施，耗时和容量收益未测。

延伸阅读　[DARPA 开发流程改造方案：依赖复用与独立 PR](/semantic/entities/projects/lifekernel/development/development-workflow-design.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA 并发 PR 范围整理与回退后重提](/episodic/2026/10/22/darpa-pr-scope.md) · [Fayu 开发机磁盘容量排查与清理](/semantic/entities/infrastructure/fayu-storage-capacity.md)

[《Git worktree 最佳实践与当前开发流程诊断》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/git-worktrees.md)
