---
type: Diagnostic
title: Yard 左侧边栏开合与过渡动画
description: 11月18日12点10分随8fa87889上线；保留侧栏DOM、开合过渡和连点反转，已通过独立CLI和窄屏验证
tags: [codex-yard, performance, sidebar, animation]
status: stable
sources:
  - id: deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 12点10分随发送输入修复来源8fa87889上线正式8765，资源命名空间v27
  - id: combined-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/standalone/
    author: agent:jarvis
    title: 组合来源的333项测试、九项侧栏界面及七项真实CLI检查通过
  - id: request-20261118
    resource: codex://threads/01a1ec45-233f-7611-867f-b84a68a99537
    author: human:tang-shaokun
    title: 左侧边栏打开和关闭卡顿，并要求改善过渡动画
  - id: implementation-20261118
    resource: git://lifekernel/5fb327f8/projects/codex-yard/src/native/sidebar-motion.ts
    author: agent:jarvis
    title: 侧栏保留、布局适配和可反转过渡的已提交实现
  - id: standalone-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-toggle-20261118/standalone
    author: agent:jarvis
    title: 干净源码、屏蔽桌面App后的自动化、界面、真实CLI和标签页验证
  - id: comparison-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-toggle-20261118/final-comparison/summary.json
    author: agent:jarvis
    title: 最终版本新旧对照，每种操作各三次的计时
generated:
  by: agent:jarvis
---

# Yard 左侧边栏开合与过渡动画

2026-11-18，汤少坤反馈左侧边栏展开和收起都很卡，并追加要求改善过渡动画、让操作更顺滑。本轮实现保留普通开合时的侧栏组件，加入展开240ms、收起200ms的平移和淡入淡出；最终实现`5fb327f8`已合入本地`main`。12:10（UTC+8）随发送输入修复来源`8fa87889`上线正式8765，页面使用`/web-renderer-v27`；部署与后台保留情况见[发送修复记录](interaction-fixes-2026-11.md#发送后用户气泡延迟2026-11-18已上线)。

## 卡顿原因与实现

固定界面原先在收起后卸载侧栏，再次展开时重建聊天列表；原宽度动画还会持续改变正文布局。本次沿用固定界面快照`26.1013.40934`，由项目自己的TypeScript适配模块接入以下行为：

- 普通开合保留同一份侧栏DOM和滚动位置。收起时通过`inert`和`aria-hidden`退出键盘与辅助技术导航；悬停预览继续使用原浮层，保持单份侧栏。
- 开关时提交目标栏宽，随后使用Web Animations API对侧栏、正文和可用的标签条做`transform`过渡，侧栏叠加`opacity`。缓动为`cubic-bezier(0.22, 1, 0.36, 1)`，正文保持原始文字比例。
- 连点时读取当前画面的位移与透明度，从当前位置反向过渡。拖拽栏宽仍由原控件管理；窗口尺寸或减少动态效果偏好变化时取消当前过渡。
- 顶部开关按钮保持固定位置。正文动画只作用于内容视口；历史导航箭头在隐藏时保留位置，避免开关按钮随布局跳动、连点误触。
- 正文位移以输入框等实际内容为参照，保持居中消息和输入框在动画起点的位置；起始帧断言覆盖这一连续性。

这类改动采用FLIP动画的常见做法：先提交最终布局，再通过位移表现前后变化。相关浏览器原则见[web.dev动画指南](https://web.dev/articles/animations-guide)。固定快照的替换点有唯一匹配校验和解析测试，快照升级时需重新核对适配。

## 最终版本计时

基线`7b02f175`与最终候选`5fb327f8`使用独立浏览器页面、180条合成会话、5个项目、1440×900视口和原速CPU。首页与聊天页各预热一组，再测3次展开和3次收起。下表为每种操作3个样本的中位数，单位为毫秒，单元格按旧版→新版排列。

| 场景 | 正文首次位移 | 最长帧间隔 | 过渡完成 |
| --- | ---: | ---: | ---: |
| 首页展开 | 423.4→104.7 | 335.4→78.5 | 601.4→339.2 |
| 聊天页展开 | 421.2→100.3 | 335.8→77.1 | 570.9→334.1 |
| 首页收起 | 41.0→91.6 | 107.3→76.7 | 267.0→292.2 |
| 聊天页收起 | 60.9→106.4 | 110.5→78.7 | 272.9→307.3 |

计时通过逐帧读取输入框位置、栏宽和动画状态得到，最长帧间隔包括点击后的首帧等待。本轮减少了展开前的停顿和收起过程中的长帧。收起开始位移及完成时间有所增加，后续优化可继续采样状态同步提交阶段；本轮记录保留这一取舍。此前对`b3b7b9e3`的三轮交替对照保存在`comparison/`，最终起点连续性修正后的上述数据保存在`final-comparison/`。数据适用于本机的合成场景，正式数据量和设备负载需要另测。

## 验证范围

已从`b3b7b9e3`导出干净源码，在独立目录离线安装依赖，以Bubblewrap屏蔽`/opt`、`/usr/lib/chatgpt`、Codex个人配置与宿主状态后完成验证：

- `npm run typecheck`及`npm test`通过，共333项检查。
- 新增`npm run test:sidebar-toggle:ui`覆盖首页和聊天页重复开合、动画中间帧、按钮位置、四次快速反转、同一DOM复用、滚动位置、草稿、悬停预览、原生拖拽、键盘导航、减少动态效果，以及800px和402px视口。页面异常为0。
- Codex CLI实际版本为`0.169.1`，搭配本地脚本Responses模型。真实CLI下侧栏开合保留DOM、草稿和当前会话，历史展开、继续发送及运行中回复恢复通过；这轮没有使用私人账号或正式daemon。
- 原标签页、快捷键、草稿跨标签保留、刷新恢复和402px横向溢出检查通过。

最终实现`5fb327f8`再次通过App屏蔽环境下的类型检查、333项自动化检查及完整侧栏界面回归，包含动画起始位置断言；资源地址更新为`/web-renderer-v25`，与同期修复的旧缓存分开。真实CLI验证的源码来源为`b3b7b9e3`，后续修改集中在正文动画起点和资源缓存地址。

12:10发布的来源沿用上述最终侧栏实现。发布前的干净源码中，九项侧栏界面和七项真实CLI检查通过，覆盖实际开合、草稿保留和继续发送，页面异常为0；最终v27来源再次通过类型检查和333项自动化检查。证据见sources的组合验证与部署条目。

原始日志、截图和计时留在项目私有`.local/sidebar-toggle-20261118/`。计时使用合成会话，真实CLI验证单独进行。启动首屏的既有分析继续见[左侧对话列表启动耗时](sidebar-startup-performance.md)。
