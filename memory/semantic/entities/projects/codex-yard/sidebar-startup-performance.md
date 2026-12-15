---
type: Diagnostic
title: Yard 左侧对话列表启动耗时
description: Yard 已能在同机冷启动一秒内显示真实本机对话并接受首页输入，少坤要求的完整工作区一秒接管仍未实现。主要耗时集中在原版主模块初始化、首次 React 渲染和状态更新。
tags:
- codex-yard
- performance
- startup
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/codex-yard/sidebar-startup-performance.md
  title: Yard 左侧对话列表启动耗时（重写前全文）
---

# Yard 左侧对话列表启动耗时

少坤最初问的是进入 Yard 后多久能看到左侧对话，后来把验收目标定为从冷导航开始，到原版编辑器和导航实际绘制且可操作，整个过程不超过一秒。首批真实列表、提前输入、完整接管和缓存刷新要分开计时。

## 为什么列表可以先出来

在 ThinkPad 同机访问正式 Tailscale HTTPS、服务已预热、Chromium 使用全新上下文的条件下，`279ac963` 三轮首批列表绘制中位数为 7.83 秒，缓存刷新为 3.76 秒。首轮直到 5.15 秒才发出本机列表请求，收到数据后又花了 2.25 秒绘制。沿用界面的数据库查询直接取 50 条，本机 RPC 只需 7.5～10.4 毫秒。

因此我把首屏侧栏独立挂载，实时读取未归档的本机近期会话元数据，允许提前选择，正文、分页和其他 SSH 主机数据随后补入。无既有草稿的普通首页可提前输入，原编辑器接收文字、选区、焦点和中文输入法状态，继续负责发送与权限。`a06e4d0f` 正式 HTTPS 五轮冷测，列表在 0.226～0.292 秒显示，第 0.8 秒尝试输入，文字在 0.854～0.884 秒绘制。`9279c1d8` 上线时，启动页已恢复保存的侧栏宽度与缩放，未就绪区域显示骨架，底部输入卡片、项目条、标题和 Logo 与原版对齐。

## 完整接管还慢在哪里

`4dcd2295` 正式 HTTPS 三轮冷接管为 6.65、6.15、6.45 秒。导航后约 0.61～0.64 秒完成主应用导入，3.00～3.40 秒才发起根渲染，随后还需 3.15～3.25 秒。模拟 10 Mbps、额外延迟 50 毫秒时，提前输入版本完整冷启动达 13.19～13.40 秒。

固定 UI `26.1013.40934` 的主模块解压约 14.4 MB，971 个动态导入目标中有 425 个又静态引用主模块。单独延后文件或设置入口收益不稳定，集中恢复后台请求还会拖慢点击。持久状态提前恢复、首页后续分页延至绘制后 1.5 秒，在隔离交错测试中让首次真实输入约提前 1.7 秒。

继续优化应沿共享依赖拆分功能，缩小首轮 Provider 和会话订阅范围，分批发布远端状态。固定快照缺少原始 TSX 和 source map，真正减小下载量还需恢复模块关系。此前全量重建因体验差距按少坤要求停止，局部拆分应同时测接管、首次使用延迟及草稿、权限、导航和流式恢复。

[仓库记录《启动首页底部输入卡片、标题及项目条与原版对齐》](git://lifekernel/e6c4212b/projects/codex-yard/src/native/startup-sidebar-view.tsx)

延伸阅读　[Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) · [Codex Yard 已停止的 React 迁移](/semantic/entities/projects/codex-yard/react-migration-2026-10.md)

[《Yard 左侧对话列表启动耗时》的完整记录和引用](/archive/records/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)
