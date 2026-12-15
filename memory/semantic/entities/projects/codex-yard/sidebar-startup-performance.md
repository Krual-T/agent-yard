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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-startup-performance.md
  title: Yard 左侧对话列表启动耗时（重写前全文）
- resource: "conversation://codex/01a1e957-abc4-7da1-ae55-19a0bc9f5e3a"
  title: "完整工作区冷启动接管1秒的验收要求"
- resource: "git://lifekernel/27fd6d3b/projects/codex-yard/docs/workspace-startup.md"
  title: "原版工作区冷启动验收和核心资源Brotli对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/result.json"
  title: "正式HTTPS三轮全新上下文和缓存刷新计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/cold-1.cpuprofile"
  title: "首轮浏览器主线程CPU采样，配合cold-1.json中的长任务与网络计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/transport-db-only.json"
  title: "沿用界面数据库查询方式的本机与四台SSH主机会话列表只读计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/defer/result.json"
  title: "仅在独立浏览器延后后台请求的单轮探索试验"
- resource: "git://lifekernel/279ac963/projects/codex-yard/src/native/browser-entry.ts"
  title: "续分析入口初始化、宿主状态请求、静态资源缓存和已有IndexedDB配置缓存"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/before-reviewed/result.json"
  title: "首批优化前的三轮隔离合成场景，和优化版交替运行"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/after-reviewed/result.json"
  title: "首批优化后的三轮隔离合成场景与资源计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/cli-history/result.json"
  title: "CLI 0.164.0与本地脚本模型的独立界面验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/deployment/deployment-result.json"
  title: "正式8765部署00597916，保留daemon和通知并恢复原转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/https/result.json"
  title: "新版正式HTTPS三轮冷暖启动及CPU采样"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/environment-comparison.json"
  title: "本机HTTP三轮、CPU降速单轮及带宽限速单轮的受控对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/fixture/result.json"
  title: "合并版本三轮隔离首屏计时及路由、折叠、空列表与手机交接验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/cli/result.json"
  title: "隔离桌面App安装后的真实CLI历史、发送及运行中回复恢复验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/https/result.json"
  title: "正式HTTPS三轮真实会话列表绘制与完整工作区接管计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/deployment/deployment-result.json"
  title: "cfa545a2正式部署，保留daemon、通知和当前运行转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/profile/analysis-aggregate.json"
  title: "完整工作区两阶段CPU采样，按导航起点与绘制时间裁剪"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/render-counts/result.json"
  title: "根组件、Provider及子组件调用次数和配置SDK计数"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/final-network/result.json"
  title: "10Mbps与50毫秒附加延迟下的三轮冷暖启动及依赖隔离验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/final-idle/result.json"
  title: "同步供应商菜单后的三轮隔离启动、绘制和输入探针"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/host-oom.log"
  title: "同机并发构建测试耗尽内存、内核终止Chromium的故障证据"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/cli/result.json"
  title: "遮蔽桌面App后真实CLI的历史展开、流式继续与运行中恢复"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/previews/result.json"
  title: "遮蔽桌面App后真实CLI与Word等文件预览验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/evidence/context-synced-summary.json"
  title: "正式6cbbd7b2与持久状态预恢复和分页延迟的三轮交错真实按键对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/deployment/deployment-result.json"
  title: "99f43de6正式部署及daemon通知转发状态保留"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/https/result.json"
  title: "正式HTTPS三轮真实列表与完整工作区冷暖计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/main-module-analysis-20261118/summary.json"
  title: "固定主模块的AST清点、导入导出与异步模块反向依赖统计"
- resource: "git://lifekernel/a06e4d0f/projects/codex-yard/docs/workspace-startup.md"
  title: "空白首页早期输入、原版接管、初始化分段和验证说明"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-release/deployment/next-source/.local/sidebar-startup-release/result.json"
  title: "屏蔽桌面App安装后发布归档的五轮冷暖启动、早期输入和完整工作区计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/next-source/live-startup.json"
  title: "a06e4d0f正式HTTP和HTTPS各五轮冷缓存真实列表与提前输入计时"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/next-source/live-full-workspace.json"
  title: "同一正式HTTPS版本的三轮只读完整工作区里程碑"
- resource: "git://lifekernel/4f63a52d/projects/codex-yard/src/native/startup-sidebar-view.tsx"
  title: "启动骨架、字体及已有侧栏宽度和缩放偏好的恢复"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/verification.json"
  title: "干净源码、屏蔽桌面App后的启动交接及独立CLI验证"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/deployment/deployment-result.json"
  title: "用户要求更新后部署92b3f9df，保留daemon、通知和运行转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/deployment/live/result.json"
  title: "正式HTTPS只读检查骨架、真实列表替换及480px宽度交接"
- resource: "git://lifekernel/e6c4212b/projects/codex-yard/src/native/startup-sidebar-view.tsx"
  title: "启动首页底部输入卡片、标题及项目条与原版对齐"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/verification.json"
  title: "屏蔽App和个人配置后的348项测试、布局、草稿及真实CLI回归"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/deployment/deployment-result.json"
  title: "正式8765部署9279c1d8，保留daemon、通知并恢复原转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/deployment/live/result.json"
  title: "正式HTTP与HTTPS启动输入卡片、标题和Logo交接尺寸检查"
- resource: "https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setCPUThrottlingRate"
  title: "Chrome DevTools协议"
- resource: "https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-emulateNetworkConditionsByRule"
  title: "按请求模拟网络条件"
- resource: "https://web.dev/learn/performance/understanding-the-critical-path"
  title: "关键渲染路径"
- resource: "https://web.dev/learn/performance/code-split-javascript"
  title: "JavaScript按需拆分"
- resource: "https://web.dev/learn/pwa/serving"
  title: "缓存优先并后台更新"
- resource: "https://developer.chrome.com/blog/use-scheduler-yield"
  title: "分拆主线程长任务"
- resource: "https://react.dev/reference/react/useSyncExternalStore"
  title: "React对外部Store的说明"
- resource: "https://react.dev/reference/react/lazy"
  title: "Yard 左侧对话列表启动耗时 · React lazy"
- resource: "https://react.dev/warnings/invalid-hook-call-warning#duplicate-react"
  title: "React对独立副本的约束"
- resource: "https://react.dev/reference/react/Suspense"
  title: "局部Suspense边界"
- resource: "https://esbuild.github.io/api/#splitting"
  title: "esbuild代码分割"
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

[《Yard 左侧对话列表启动耗时》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)
