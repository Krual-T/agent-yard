---
type: Diagnostic
title: Yard 整体交互动效优化
description: 11月18日22:57已部署4b89a7a9/v37；首轮动效与侧栏正文回跳修复均已上线，线上两种缩放开合通过
tags: [codex-yard, animation, interaction, performance]
status: stable
sources:
  - id: request-20261118
    resource: codex://threads/01a1ee17-5444-7f91-bff3-32ffade5be4b
    author: human:tang-shaokun
    title: 60Hz动画标准、整体卡顿和状态闪现反馈，并要求开始优化
  - id: implementation-20261118
    resource: git://lifekernel/7692c999/projects/codex-yard/src/native/app-menu-renderer.ts
    author: agent:jarvis
    title: 菜单生命周期、HTML模式保留与新标签页反馈的首轮实现
  - id: validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/interaction-motion-20261118/standalone/
    author: agent:jarvis
    title: 干净源码在屏蔽App与个人Codex配置后的自动测试、界面及真实CLI验收
generated:
  by: agent:jarvis
  at: "2026-12-15T19:38:38+08:00"
---

# Yard 整体交互动效优化

2026-11-18，汤少坤在讨论60Hz动画的帧节奏、起动延迟和运动连续性后，反馈Yard整体感觉“卡卡的”，很多地方缺少交互细节，在他预期应有动画的状态切换处直接变化，像“闪现”，并要求开始优化。

本轮实现提交为`7692c999`，经`787a04fb`合入本地`main`，初版资源命名空间为`/web-renderer-v35`。工作在独立主题工作树完成；20:45 随侧边对话自主命名修订 `3096b160` 部署到正式 8765，该次资源命名空间为 `/web-renderer-v36`，[部署证据](../../../projects/codex-yard/.local/sidechat-self-title-20261118/deployment/deployment-result.json)可核对实际来源。菜单、HTML显示模式和新标签页卡片是本轮已处理的范围；面板、列表展开与其他内容切换后续继续逐项核对。已有[侧栏开合计时与实现](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md)单独维护。

## 录屏追加反馈

汤少坤随后提供侧栏开合录屏，指出正文会抖动、闪一下，并要求排查修复。已复现并修正侧栏与Summary位移叠加，以及125%缩放下主内容边框晚更新造成的二次布局切换；实现、对照数据和验证结果统一维护在[侧栏开合记录](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md#录屏中的正文回跳与闪动2026-11-18)。本轮修复已于22:57（UTC+8）随`4b89a7a9`／v37部署到正式8765，线上100%与125%缩放的开合验证通过。

## 首轮改动

- 菜单打开使用160ms淡入与4px位移，关闭使用100ms淡出。保留原生定位、触发按钮、键盘导航和焦点恢复。
- 固定界面的菜单Portal外层先于内部动画卸载，截断退出过程。适配改为由Content自身的Presence控制卸载；触发按钮的点击由自身开关处理，避免退出过程中重开后又被旧的外部点击关闭。
- HTML预览与源码改用短透明度过渡。各模式首次访问后保留到文件标签关闭，返回预览保留页面交互，返回源码保留同一编辑器；未访问的模式按需创建。隐藏模式使用`inert`和`aria-hidden`隔离交互。
- 新标签页卡片补充100ms悬停背景与按下1px位移，释放或取消按下后回到原位；更多工具按钮也使用短背景过渡。
- 新增反馈共用100ms／160ms时长与`cubic-bezier(.2,0,.2,1)`缓动，尊重系统和应用内的减少动态效果设置。

菜单沿用[Radix的CSS动画及延迟卸载机制](https://www.radix-ui.com/primitives/docs/guides/animation)。固定资源保持原样，适配位于项目自己的TypeScript模块。

## 验证与边界

从`7692c999`导出干净源码、离线安装依赖，在Bubblewrap中屏蔽`/opt`、`/usr/lib/chatgpt`与个人`~/.codex`。类型检查与347项自动测试通过。界面使用固定资源`26.1013.40934`与匿名配置快照；真实后端使用独立Codex CLI `0.169.1`、临时Codex目录和loopback Responses模型。

完整工作区已验证菜单开合中间帧、退出中重开、焦点恢复、系统与应用减少动效、卡片按下与取消、平板布局、标签页快捷键、草稿和刷新恢复。真实CLI的HTML预览验证交互状态与编辑器保留、快速切换、隐藏内容隔离及iframe沙箱。上述检查中发现的页面异常为0处。

侧栏的10项回归通过，覆盖反转、拖拽、隐藏后的点击／焦点／右键隔离、滚动与草稿、悬停预览、800px和402px视口。180条合成会话、5个项目、1440×900视口和原速CPU下，每项3次并先预热：首页收起／展开的首次正文位移中位数为45.6／46.2ms，聊天页为57.7／56.1ms；运动中最长帧间隔的中位数为17.0–17.4ms，包含收尾的全程最长间隔中位数为50.0–58.9ms。这是本轮候选的回归采样，未做同轮基线对照。

60Hz每帧约16.7ms。后续继续覆盖剩余交互路径和实际设备，并分别减少起动等待、播放中的长帧和状态硬切。
