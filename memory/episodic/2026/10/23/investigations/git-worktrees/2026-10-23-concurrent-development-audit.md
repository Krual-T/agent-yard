---
type: Audit
title: DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口
description: DARPA 的 PDF 集成在共享 develop 上触发了尚未进入 main 的容器测试，环境修复随即阻塞 token 和人物任务。我按少坤要求退出未完成的 cherry-pick，保留了工作文件和暂存区，拆分环境修改仍待处理。
tags:
- darpa
- git
- worktree
- collaboration
- testing
- pr
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-concurrent-development-audit.md
  title: DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口（重写前全文）
- resource: "conversation://codex/01a168b2-e43a-7e42-ac19-ee5d65a76453"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · repository-audit-request"
- resource: "conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · request"
- resource: "conversation://codex/01a16619-3780-70d0-970f-b15e2b68e1a9"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · pdf-thread"
- resource: "conversation://codex/01a166ad-2f0d-7592-818c-3a42bb767fc0"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · token-thread"
- resource: "conversation://codex/01a167b4-ba98-7ce0-83c6-6fe806430e2a"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · persona-thread"
- resource: "git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md"
  title: "DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口 · general-rules"
---

# DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口

傍晚，PDF、模型 token 预算和八位人物三个任务都在独立工作树开发，却先后卡在同一个共享 `develop`。PDF 后端提交 `de38db32` 在来源分支通过了宿主机测试，集成时先遇到行为目录冲突。解决冲突后，提交 Hook 又启动 Docker，一轮测试有 14 项失败，多处提示需要 Pandoc 3.8.2 或更高版本。随后修复挂载、字体和文档工具又遇到下载 TLS 和安装路径问题。token 任务一直等待，人物任务也无法更新共享服务。

少坤指出 `main` 尚未采用测试容器。我重新抓取两仓确认，后端 `main` 的 Hook 直接用宿主 `uv`，本地 `develop` 才通过 `scripts/test.sh` 运行同一个门禁。Git 共享的是 Hook 路径，每棵工作树执行自己检出的脚本。独立 PR 规则也还没同步到远端项目文件。

晚间复核时，PDF #33/#55、token #56、人物 #34/#57 已进入各自的 `main`。共享后端仍停在 `ab766f46`，11 个未提交文件中，5 个属于已交付的 PDF 工作，6 个属于容器修复。前端另有容器说明和编辑器设置。直接继续提交会混入两项工作。我先保存前端 `4492e822`、后端 `a54e4f5e` 两份快照，20:51 按少坤要求执行 `git cherry-pick --quit`，确认 HEAD、工作文件和暂存区均未改变。

模拟把 `main` 合入旧 `develop` 时，前后端分别有 3 和 11 个文件冲突。我建议在隔离工作树准备组合验收版本，把环境修复交还独立主题，共享工作区只承担短时间的串行集成。独立 PR 可以通过 `PR_ENV_FILE` 复用主仓库配置，用 `GIT_REPO_DIR` 指向任务工作树，无需改走 `refs/for`。此次没有整理余下文件、重启服务或确认运行版本。

延伸阅读　[DARPA 开发流程改造方案：依赖复用与独立 PR](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)

[《DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-concurrent-development-audit.md)
