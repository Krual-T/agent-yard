---
type: Diagnostic
title: Yard 整体交互动效优化
description: 少坤觉得 Yard 操作卡顿，尤其在状态切换时像“闪现”。首轮优化补齐了菜单、HTML 模式切换和新标签页的动效，并修复了侧栏开合时正文抖动的问题。
tags:
- codex-yard
- animation
- interaction
- performance
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/interaction-motion.md
  title: Yard 整体交互动效优化（重写前全文）
- resource: "git://lifekernel/7692c999/projects/codex-yard/src/native/app-menu-renderer.ts"
  title: "菜单生命周期、HTML模式保留与新标签页反馈的首轮实现"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/interaction-motion-20261118/standalone/"
  title: "干净源码在屏蔽App与个人Codex配置后的自动测试、界面及真实CLI验收"
- resource: "https://www.radix-ui.com/primitives/docs/guides/animation"
  title: "Radix的CSS动画及延迟卸载机制"
---

# Yard 整体交互动效优化

少坤谈到 60Hz 动画时，关注从操作到画面开始变化要等多久、运动过程中是否连贯，以及状态切换有没有自然过渡。60Hz 每帧约 16.7ms，评估 Yard 的流畅度要把起动等待、运动中的帧间隔和收尾时的布局变化分开看。

### 让交互过程连贯

菜单打开用 160ms 淡入并移动 4px，关闭用 100ms 淡出。原先外层 Portal 提前卸载，截断了退出动画。改由 Radix 的 Content 自身控制卸载，触发按钮自行处理开关，退出途中重新打开也不会被上一次外部点击关闭。原有定位、键盘导航和焦点恢复都保留。

HTML 预览和源码用短暂的透明度过渡。各模式首次访问时创建，保留到文件标签关闭，往返时网页交互状态和编辑器都还在。隐藏的一侧用 `inert` 和 `aria-hidden` 隔离。新标签页卡片悬停时背景过渡 100ms，按下移动 1px，释放或取消后复位。新增动效共用 `cubic-bezier(.2,0,.2,1)`，遵循系统及应用内的减少动态效果设置。

### 侧栏开合时正文为什么回跳

少坤的录屏暴露了两处问题。侧栏与 Summary 的位移叠加，125% 缩放下主内容边框又晚一步更新，触发第二次布局切换。修复随 `4b89a7a9`／v37 部署到正式 8765，100% 和 125% 缩放的开合均通过复验。

在 180 条合成会话、5 个项目、1440×900 视口、CPU 原速下，预热后每项测三次。收起／展开到正文首次移动的中位数，首页为 45.6／46.2ms，聊天页为 57.7／56.1ms。运动中最长帧间隔的中位数为 17.0–17.4ms，计入收尾后为 50.0–58.9ms。这轮缺少同期基线，面板、列表展开等路径及实际设备上的表现仍待核对。

[仓库记录《菜单生命周期、HTML模式保留与新标签页反馈的首轮实现》](git://lifekernel/7692c999/projects/codex-yard/src/native/app-menu-renderer.ts)

延伸阅读　[Yard 左侧边栏开合与过渡动画](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md)

[《Yard 整体交互动效优化》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/interaction-motion.md)
