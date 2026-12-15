---
type: Method
title: 确认子目录所属的 Git 仓库
description: 跨组件交付前，在实际执行主机上分别确认各工作目录所属的 Git 根和当前分支，再与交付目标核对。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/check-git-root.md
  title: 确认子目录所属的 Git 仓库（重写前全文）
---

# 确认子目录所属的 Git 仓库

目录名很容易让人误判提交该落在哪个仓库。一次项目核对中，DARPA 后端有独立仓库，Agent Yard 和 Mneme 虽然是两个组件，却共享同一个 Git 根。

在实际执行主机上进入准备修改的目录，运行 `git rev-parse --show-toplevel` 查看仓库根目录，再用 `git branch --show-current` 确认当前分支。把操作目录、Git 根、分支和预期交付目标放在一起核对。涉及两个组件就分别检查一次，确认哪些修改应一起交付、哪些要分仓处理。

延伸阅读　[Agent Yard](/semantic/entities/projects/agent-yard.md) · [DARPA](/semantic/entities/projects/darpa.md) · [Mneme](/semantic/entities/projects/mneme.md) · [跨项目开发位置核对](/episodic/2026/12/15/projects.md)

[《确认子目录所属的 Git 仓库》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/check-git-root.md)
