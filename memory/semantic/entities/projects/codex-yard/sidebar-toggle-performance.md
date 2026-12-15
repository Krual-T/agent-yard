---
type: Diagnostic
title: Yard 左侧边栏开合与过渡动画
description: Yard 桌面侧栏通过保留组件、减少同步样式重算和统一动画时钟改善开合，正文回跳来自 Summary 与主布局先后更新。手机采用占屏宽 82% 的跟手侧栏，展开时将对话整体向右推开。
tags:
- codex-yard
- performance
- sidebar
- animation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md
  title: Yard 左侧边栏开合与过渡动画（重写前全文）
- resource: "conversation://codex/01a1fda3-757e-7d91-a42d-3bf8d71d9ca0"
  title: "用手机截图说明侧栏应推开对话、扩大占比，并补充左右拖动手势要求"
- resource: "git://lifekernel/337dca7a/projects/codex-yard/src/workspace/sidebar-gesture.ts"
  title: "React手机侧栏保持正文宽度、82%展开、跟手拖动与距离速度判定"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/report.json"
  title: "320至767px的20项布局和触摸检查，以及同目录的隔离运行与真实CLI验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/deployment/deployment-result.json"
  title: "19点07分发布337dca7a到正式8765，保留daemon和通知并恢复端口转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/deployment/live-verification.json"
  title: "正式HTTPS当前对话的82%宽度、触摸拖动、草稿保留及桌面双栏验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-jump-20261118/deployment/deployment-result.json"
  title: "22:57部署4b89a7a9/v37到正式8765，保留daemon和通知并恢复端口转发"
- resource: "git://lifekernel/84b46078/projects/codex-yard/src/native/sidebar-layout-renderer.ts"
  title: "同步Summary位移、主内容边框和原生帧调度后的动画终点测量"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-jump-20261118/"
  title: "同轮基线回跳复现、缩放临界宽度追踪与干净源码验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/deployment/deployment-result.json"
  title: "18点31分63721a4e部署正式8765，保留daemon与通知并恢复端口转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/summary.json"
  title: "同一180会话负载的起步、运动中帧间隔及初始位移对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/result.json"
  title: "正式HTTP与HTTPS、首屏图标、首页及当前真实长对话开合验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-frame-budget-20261118/summary.json"
  title: "v29同源动画的首帧与位移起步复测、隔离实验及未发布状态"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-deployment-20261118/result.json"
  title: "正式HTTP与HTTPS资源、阻断延迟资源的首屏文件夹及实际开合动画核验"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/deployment-result.json"
  title: "14点03分a06e4d0f部署到正式8765，同时包含侧栏动画和首屏文件夹修复"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/deployment/deployment-result.json"
  title: "12点10分随发送输入修复来源8fa87889上线正式8765，资源命名空间v27"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/standalone/"
  title: "组合来源的333项测试、九项侧栏界面及七项真实CLI检查通过"
- resource: "git://lifekernel/5fb327f8/projects/codex-yard/src/native/sidebar-motion.ts"
  title: "侧栏保留、布局适配和可反转过渡的已提交实现"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-toggle-20261118/standalone"
  title: "干净源码、屏蔽桌面App后的自动化、界面、真实CLI和标签页验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-toggle-20261118/final-comparison/summary.json"
  title: "最终版本新旧对照，每种操作各三次的计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-followup-20261118/summary.json"
  title: "用户录屏、正式运行版本、样式重算采样与图标验证的复核摘要"
- resource: "git://lifekernel/e1683836/projects/codex-yard/src/native/startup-sidebar-view.tsx"
  title: "轻量首屏改用与固定界面相同的文件夹SVG"
- resource: "https://web.dev/articles/animations-guide"
  title: "web.dev动画指南"
---

# Yard 左侧边栏开合与过渡动画

少坤对侧栏的反馈包含三种不同现象，点击后迟迟不动、运动过程中掉帧、接近终点时正文又往回跳。排查时应分别测首次位移、运动中的帧间隔和越过终点的距离，并核对浏览器实际加载的资源版本。

## 桌面开合

固定 UI `26.1013.40934` 原先收起时卸载侧栏，展开要重建列表。Yard 保留同一份 DOM、滚动位置和草稿，先提交目标布局，再由 TypeScript 调用 `element.animate()`，让侧栏、正文和标签条共用时钟平移，侧栏同时淡入淡出。展开 240 毫秒，收起 200 毫秒，连点从当前位置反向播放。收起时立即隔离焦点、点击和辅助技术导航，运动结束再同步原生 `inert`，减少起步前的样式重算。

在 180 条合成会话、5 个项目、1440×900 视口下，`63721a4e` 与同轮基线各预热后测三次，聊天页展开首次位移中位数从 89.1 降至 42.0 毫秒，收起从 106.2 降至 50.8 毫秒。正式长对话单次展开仍等了 91.4 毫秒，部分帧也超过 60 Hz 的 16.7 毫秒预算。

少坤录屏里的回跳在栏宽 520px 时可复现。正文测完终点后，Summary 又启动位移弹簧。125% 缩放时，边框变化的延迟通知还会让可用宽度从 1535.1875 跨到 1536px，再次触发布局。`4b89a7a9` 同步更新 Summary、边框和内边距，等原生帧调度完成再测终点。100% 和 125% 缩放下，正文与输入框反向位移、过冲均测得 0px。

## 手机推开布局

按少坤的手机截图和手势要求，`337dca7a` 在不超过 767px 的视口中让侧栏占宽 82%，标题栏、正文和输入框保持原宽平移。右滑展开、左滑收回，松手按距离和速度决定停靠或回弹，点击露出的 18% 对话区域也可关闭。竖向滚动、选字、编辑和代码横滚保留原操作。

正式 HTTPS 的 Chromium 触摸模拟中，402px 视口展开约 329.6px，正文仍宽 402px，输入框仍宽 370px，草稿与会话路由保留。桌面继续使用可调宽双栏，iPhone Safari 尚缺真机验收。

[仓库记录《同步Summary位移、主内容边框和原生帧调度后的动画终点测量》](git://lifekernel/84b46078/projects/codex-yard/src/native/sidebar-layout-renderer.ts) · [对话《用手机截图说明侧栏应推开对话、扩大占比，并补充左右拖动手势要求》](conversation://codex/01a1fda3-757e-7d91-a42d-3bf8d71d9ca0)

延伸阅读　[Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) · [Yard 整体交互动效优化](/semantic/entities/projects/codex-yard/interaction-motion.md) · [Yard 左侧对话列表启动耗时](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)

[《Yard 左侧边栏开合与过渡动画》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md)
