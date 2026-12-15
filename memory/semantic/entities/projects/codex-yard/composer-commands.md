---
type: Engineering Note
title: Yard 输入区命令与加号菜单
description: Yard 的 React 输入区补齐了斜杠命令、技能、插件和文件夹上传。长草稿默认在视口高度的 25% 内滚动，可向上展开到最多 60%，并为发送按钮及其他控件留出空间。
tags:
- codex-yard
- composer
- commands
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/composer-commands.md
  title: Yard 输入区命令与加号菜单（重写前全文）
- resource: "conversation://codex/01a20cd8-dfa6-71e1-a47c-87fb88738c1f"
  title: "反馈输入区缺少斜杠命令与加号功能，要求开发完自动部署"
- resource: "git://lifekernel/a05dd96efd6ae1e06a96b142cfd9cc8ea82ba506/projects/codex-yard/"
  title: "共享命令菜单、原生技能参数、文件夹上传、首发Plan与加载时序修复"
- resource: "git://lifekernel/3335d31cc1e729b49565c6af094abfe08cfbe784/projects/codex-yard/"
  title: "按原版拆分Add与斜杠菜单，复用图标和样式变量并改用键盘验收草稿"
- resource: "conversation://codex/01a2112d-fa73-7252-973c-ebcd5f55519a"
  title: "反馈长内容使对话输入区异常增高，要求核对并对齐原版处理"
- resource: "git://lifekernel/f4f7aa68/projects/codex-yard/src/workspace/workspace.css"
  title: "恢复原版编辑区高度上限与内部滚动，移走消息容器的固定留白并保留紧凑输入布局"
- resource: "git://lifekernel/bcc64a797f0adba4d7ee6da274ae81522215795d/projects/codex-yard/src/workspace/composer.tsx"
  title: "按后续要求添加灰色双向斜箭头、向上展开与收起及剩余空间限制"
---

# Yard 输入区命令与加号菜单

## 命令与附件各有入口

少坤发现 Yard 缺少 `/` 命令，加号里的 Files and folders 也只能选普通文件。React 输入区当时尚未接入命令和技能发现。我按桌面 App `26.1013.40934` 分开实现两套菜单。加号沿用 Add 分组，提供多文件、文件夹内文件和可用的 Goal 入口，已安装插件另列。斜杠菜单把图标、标题、灰色说明放在同一行，技能与插件分组显示。上下键选择，Enter 或 Tab 确认，Escape 关闭，输入法组字期间避免误触。

Plan 和 Chat 切换协作模式，Compact 调用后端压缩，Init 先填入可编辑的请求。技能按主机和项目目录发现，以富文本引用插入，草稿和排队消息保留路径，发送时传原生 `skill` 参数。项目设置迟到并改变目录时，只刷新技能列表，保留菜单和输入，丢弃旧目录回包。新对话还没有历史文件时，首条 Plan 消息复用创建时返回的设置。

## 长草稿怎样保留阅读空间

在 493px 高的视口里，同一份 80 行草稿曾把 React 编辑区撑到 1600px，原版只有 123.25px。关键是限制 ProseMirror 外层高度并让它内部滚动。消息容器上下共 65px 的固定留白也移到内容层，让低视口里的消息区能收缩。

默认上限为 `25dvh`。出现滚动条时，发送按钮旁显示灰色双向斜箭头。展开时底边不动，上限为 `60dvh`，还要扣除标题栏、通知和附件占用的空间。原编辑器和撤销记录保留，清空后恢复默认，紧凑问答布局隐藏按钮。

`bcc64a79` 部署到 8765 前，通过 CLI `0.169.1`、546 项测试和 12 组输入区检查。正式 HTTP、HTTPS 页面在 780×493 下均从 123.25px 展开到约 295.8px，收起后清空回到 44px。390×460 保留 Full access 提示时只能从 115px 展到约 130.8px。窄屏用 Chromium 模拟，未测手机软键盘。验收替换草稿要用全选、退格和键盘输入，直接清空 DOM 曾留下 `/compact`。

[仓库记录《恢复原版编辑区高度上限与内部滚动，移走消息容器的固定留白并保留紧凑输入布局》](git://lifekernel/f4f7aa68/projects/codex-yard/src/workspace/workspace.css) · [仓库记录《按后续要求添加灰色双向斜箭头、向上展开与收起及剩余空间限制》](git://lifekernel/bcc64a797f0adba4d7ee6da274ae81522215795d/projects/codex-yard/src/workspace/composer.tsx)

[《Yard 输入区命令与加号菜单》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/composer-commands.md)
