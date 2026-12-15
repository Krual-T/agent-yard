---
type: Diagnostic
title: Yard 左侧对话列表启动耗时
description: 正式4dcd2295完整冷接管6.15–6.65秒，1秒目标待达成；11月19日启动输入卡片已对齐原版上线
tags: [codex-yard, performance, startup]
status: stable
sources:
  - id: full-workspace-goal-20261118
    resource: conversation://codex/01a1e957-abc4-7da1-ae55-19a0bc9f5e3a
    author: human:tang-shaokun
    title: 完整工作区冷启动接管1秒的验收要求
  - id: full-workspace-budget-20261118
    resource: git://lifekernel/27fd6d3b/projects/codex-yard/docs/workspace-startup.md
    author: agent:jarvis
    title: 原版工作区冷启动验收和核心资源Brotli对照
  - id: browser-startup-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/result.json
    author: agent:jarvis
    title: 正式HTTPS三轮全新上下文和缓存刷新计时
  - id: startup-cpu-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/cold-1.cpuprofile
    author: agent:jarvis
    title: 首轮浏览器主线程CPU采样，配合cold-1.json中的长任务与网络计时
  - id: list-transport-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/transport-db-only.json
    author: agent:jarvis
    title: 沿用界面数据库查询方式的本机与四台SSH主机会话列表只读计时
  - id: deferred-background-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-20261117/defer/result.json
    author: agent:jarvis
    title: 仅在独立浏览器延后后台请求的单轮探索试验
  - id: startup-cache-code-review-20261117
    resource: git://lifekernel/279ac963/projects/codex-yard/src/native/browser-entry.ts
    author: agent:jarvis
    title: 续分析入口初始化、宿主状态请求、静态资源缓存和已有IndexedDB配置缓存
  - id: startup-optimization-before-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/before-reviewed/result.json
    author: agent:jarvis
    title: 首批优化前的三轮隔离合成场景，和优化版交替运行
  - id: startup-optimization-after-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/after-reviewed/result.json
    author: agent:jarvis
    title: 首批优化后的三轮隔离合成场景与资源计时
  - id: startup-optimization-cli-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-optimization-20261117/cli-history/result.json
    author: agent:jarvis
    title: CLI 0.164.0与本地脚本模型的独立界面验证
  - id: startup-deployment-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/deployment/deployment-result.json
    author: agent:jarvis
    title: 正式8765部署00597916，保留daemon和通知并恢复原转发
  - id: startup-deployed-https-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/https/result.json
    author: agent:jarvis
    title: 新版正式HTTPS三轮冷暖启动及CPU采样
  - id: startup-environment-20261117
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-startup-deployed-20261117/environment-comparison.json
    author: agent:jarvis
    title: 本机HTTP三轮、CPU降速单轮及带宽限速单轮的受控对照
  - id: progressive-startup-fixture-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/fixture/result.json
    author: agent:jarvis
    title: 合并版本三轮隔离首屏计时及路由、折叠、空列表与手机交接验证
  - id: progressive-startup-cli-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/cli/result.json
    author: agent:jarvis
    title: 隔离桌面App安装后的真实CLI历史、发送及运行中回复恢复验证
  - id: progressive-startup-https-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/https/result.json
    author: agent:jarvis
    title: 正式HTTPS三轮真实会话列表绘制与完整工作区接管计时
  - id: progressive-startup-deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: cfa545a2正式部署，保留daemon、通知和当前运行转发
  - id: workspace-startup-profile-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/profile/analysis-aggregate.json
    author: agent:jarvis
    title: 完整工作区两阶段CPU采样，按导航起点与绘制时间裁剪
  - id: workspace-startup-render-counts-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/render-counts/result.json
    author: agent:jarvis
    title: 根组件、Provider及子组件调用次数和配置SDK计数
  - id: workspace-startup-network-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/final-network/result.json
    author: agent:jarvis
    title: 10Mbps与50毫秒附加延迟下的三轮冷暖启动及依赖隔离验证
  - id: workspace-startup-fixture-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/final-idle/result.json
    author: agent:jarvis
    title: 同步供应商菜单后的三轮隔离启动、绘制和输入探针
  - id: workspace-startup-oom-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/host-oom.log
    author: agent:jarvis
    title: 同机并发构建测试耗尽内存、内核终止Chromium的故障证据
  - id: workspace-startup-cli-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/cli/result.json
    author: agent:jarvis
    title: 遮蔽桌面App后真实CLI的历史展开、流式继续与运行中恢复
  - id: workspace-startup-previews-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-20261118/previews/result.json
    author: agent:jarvis
    title: 遮蔽桌面App后真实CLI与Word等文件预览验证
  - id: workspace-startup-context-synced-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/evidence/context-synced-summary.json
    author: agent:jarvis
    title: 正式6cbbd7b2与持久状态预恢复和分页延迟的三轮交错真实按键对照
  - id: workspace-startup-context-deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 99f43de6正式部署及daemon通知转发状态保留
  - id: workspace-startup-context-https-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/workspace-startup-complete-20261118/https/result.json
    author: agent:jarvis
    title: 正式HTTPS三轮真实列表与完整工作区冷暖计时
  - id: main-module-structure-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/main-module-analysis-20261118/summary.json
    author: agent:jarvis
    title: 固定主模块的AST清点、导入导出与异步模块反向依赖统计
  - id: startup-input-build-20261118
    resource: git://lifekernel/a06e4d0f/projects/codex-yard/docs/workspace-startup.md
    author: agent:jarvis
    title: 空白首页早期输入、原版接管、初始化分段和验证说明
  - id: startup-input-release-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-release/deployment/next-source/.local/sidebar-startup-release/result.json
    author: agent:jarvis
    title: 屏蔽桌面App安装后发布归档的五轮冷暖启动、早期输入和完整工作区计时
  - id: startup-input-live-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/next-source/live-startup.json
    author: agent:jarvis
    title: a06e4d0f正式HTTP和HTTPS各五轮冷缓存真实列表与提前输入计时
  - id: startup-input-live-full-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/next-source/live-full-workspace.json
    author: agent:jarvis
    title: 同一正式HTTPS版本的三轮只读完整工作区里程碑
  - id: startup-skeleton-request-20261118
    resource: codex://threads/01a1ee0e-767a-73b2-9cec-ef26d7d144ae
    author: human:tang-shaokun
    title: 反馈进入页面时左侧难看，要求加载时使用骨架占位
  - id: startup-skeleton-code-20261118
    resource: git://lifekernel/4f63a52d/projects/codex-yard/src/native/startup-sidebar-view.tsx
    author: agent:jarvis
    title: 启动骨架、字体及已有侧栏宽度和缩放偏好的恢复
  - id: startup-skeleton-verification-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/verification.json
    author: agent:jarvis
    title: 干净源码、屏蔽桌面App后的启动交接及独立CLI验证
  - id: startup-skeleton-deployment-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 用户要求更新后部署92b3f9df，保留daemon、通知和运行转发
  - id: startup-skeleton-live-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-skeleton-20261118/deployment/live/result.json
    author: agent:jarvis
    title: 正式HTTPS只读检查骨架、真实列表替换及480px宽度交接
  - id: startup-home-request-20261118
    resource: codex://threads/01a1ee0e-767a-73b2-9cec-ef26d7d144ae
    author: human:tang-shaokun
    title: 对照两张截图，指出启动右侧输入框应采用正式首页布局
  - id: startup-home-code-20261119
    resource: git://lifekernel/e6c4212b/projects/codex-yard/src/native/startup-sidebar-view.tsx
    author: agent:jarvis
    title: 启动首页底部输入卡片、标题及项目条与原版对齐
  - id: startup-home-verification-20261119
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/verification.json
    author: agent:jarvis
    title: 屏蔽App和个人配置后的348项测试、布局、草稿及真实CLI回归
  - id: startup-home-deployment-20261119
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/deployment/deployment-result.json
    author: agent:jarvis
    title: 正式8765部署9279c1d8，保留daemon、通知并恢复原转发
  - id: startup-home-live-20261119
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-home-layout-20261119/deployment/live/result.json
    author: agent:jarvis
    title: 正式HTTP与HTTPS启动输入卡片、标题和Logo交接尺寸检查
generated:
  by: agent:jarvis
  at: '2026-11-19T00:06:34+08:00'
---

# Yard 左侧对话列表启动耗时

**11月19日，启动首页输入卡片以 `9279c1d8` 部署到正式8765。** 实现提交为 `e6c4212b`，资源沿用 `web-renderer-v37`。本人对照截图指出，进入时右侧居中的裸文本框应改成正式首页的底部输入卡片。启动页现对齐原版卡片、项目条、标题和Logo的位置、尺寸与字体；权限和模型尚未就绪时显示骨架。项目名称及语言随已有启动元数据返回，多行输入会自动增高。[^startup-home-request-20261118][^startup-home-code-20261119][^startup-home-deployment-20261119]

干净源码在桌面App及个人 `.codex` 配置不可见时，通过类型检查、348项测试、12份启动报告、七项草稿接管场景、12项侧栏开合及七项真实CLI 0.169.1回归。布局覆盖暗色、120%缩放、手机和延迟CSS；多行文本、选区、焦点、中文输入法及发送均通过。[^startup-home-verification-20261119]

正式HTTP与HTTPS各用全新浏览器上下文只读验收，在测试页延迟元数据2.5秒并暂缓工作区脚本和CSS，确认骨架与真实项目标题替换、底部输入卡片及原版接管。卡片、标题和Logo的接管前后尺寸差异最大0.015625px，侧栏均为480px，页面异常为0。部署保留原App Server进程、通知密钥和设备设置，恢复原先运行的一条端口转发。[^startup-home-deployment-20261119][^startup-home-live-20261119]

**11月18日，本人明确要求冷打开到完整工作区接管在1秒内。** 验收从开始导航计时，到原版编辑器、导航实际绘制且可以操作；提前侧栏、临时输入与刷新缓存单独计时。隔离验证在三个新浏览器上下文运行，原版真实键入和历史打开通过，完整接管分别为5.94、5.53、7.40秒，1秒门禁失败。[^full-workspace-goal-20261118][^full-workspace-budget-20261118]

已上线的 `4dcd2295` 同机正式 HTTPS 只读冷测三轮为6.65、6.15、6.45秒。HTML首字节11–14毫秒，主应用导入约0.61–0.64秒，发起原版根渲染约3.00–3.40秒，根渲染到标记与独立命中测试均通过还需3.15–3.25秒。核心JS及语言包四个资源使用Brotli，传输约6.65 MB；同类gzip压缩对照约7.70 MB。线上验证检查了真实编辑器、导航行及两帧实际绘制，未修改对话数据。保留真实键入、导航和发送权限的测试在隔离环境运行。

主线程采样显示初始化与首轮React/Jotai渲染均需缩短。单次冷测依次经过持久状态、设置和功能配置加载态，身份组件的 `key` 在接管前保持稳定。设置两个组件的物理拆分确认只在打开设置页时下载，首页减约18.5 KB解压代码；网页编辑器初始化改为实际使用时执行、合并启动中的宿主重复回放，两组交错实验均未显示稳定的完整接管提速，未合入。原版布局、草稿、权限和导航仍是下一轮候选的回归约束。

**11月18日，启动侧栏骨架与尺寸对齐已随 `92b3f9df` / `web-renderer-v33` 部署到正式8765。** 实现提交为 `4f63a52d`，合并来源为 `23885454`。本人反馈每次进入时左侧难看、稍后才恢复，希望用骨架占位。复现发现旧启动侧栏固定为340px，完整工作区会恢复保存宽度；两阶段的字体、行高和导航排版也不同。初始界面现读取已有侧栏宽度和窗口缩放，使用与原侧栏一致的默认字体、行高及导航区域；未就绪的导航、列表和账号区域显示骨架，元数据返回后立即显示可选的真实标题。[^startup-skeleton-request-20261118][^startup-skeleton-code-20261118][^startup-skeleton-deployment-20261118]

发布来源 `92b3f9df` 保留已上线的侧栏动画优化，并包含启动资源Brotli预压缩。干净模块归档在桌面App安装及个人 `.codex` 配置不可见时，通过类型检查、346项测试、启动界面验收及10项侧栏开合检查。启动验收覆盖慢列表骨架、480px保存宽度、120%缩放、延迟CSS前后尺寸和字体一致、减少动态效果、手机、提前选择、路由、折叠及空列表。`4f63a52d` 的归档另通过七项真实CLI 0.169.1历史、发送和流式恢复检查，页面异常均为0。[^startup-skeleton-verification-20261118]

18:50按本人“更新”的要求替换网页服务，Codex App Server 0.169.1进程、通知密钥及设备设置保留，原先运行的一条端口转发已恢复；正式HTTP与HTTPS资源检查全部返回200。随后以全新浏览器上下文打开正式HTTPS，在该测试页延迟元数据2.5秒并暂缓加载工作区脚本及CSS，确认先出现骨架、真实标题替换列表骨架、完整界面接管，接管前后侧栏均为480px，页面异常为0。这次线上检查用于确认显示与交接；正式加载计时仍按下文各测量版本读取。[^startup-skeleton-deployment-20261118][^startup-skeleton-live-20261118]

**11月18日，首页提前输入以 `a06e4d0f` 部署到 8765。** 服务机从正式 HTTPS 入口五次冷打开，首批真实列表 0.226–0.292 秒；第 0.8 秒尝试输入，文字在 0.854–0.884 秒绘制。正式本机 HTTP 五次冷打开，列表 0.218–0.292 秒、输入 0.835–0.894 秒。每轮使用新 Chromium 上下文，首次绘制后关闭，未发送消息。App Server 0.169.1 进程、通知和运行中的端口转发保留。

同版本三轮正式 HTTPS 只读冷测，应用初始化在 2.70–2.74 秒完成，原版根开始渲染在 3.06–3.08 秒，完整工作区在 5.93–6.03 秒绘制。原版根到接管约 2.9 秒。这三轮没有输入或发送。

隔离发布基线 `b39bd365` 五轮冷启动使用 180 个合成会话、五个项目和四个主机，列表 0.22–0.32 秒、输入 0.85–0.92 秒，完整工作区 6.03–6.88 秒。提前输入适用于无既有草稿的普通首页，文字、选区、中文输入法和触屏焦点交给原编辑器，发送和权限由原版处理。最终归档通过 345 项自动测试，以及屏蔽桌面 App 后的七个接管场景、真实 CLI 历史和侧边对话回归、发送权限与去重回归。

10 Mbps、50 ms 延迟的三轮模拟冷测，列表 0.74–0.79 秒、早期输入 0.92–0.99 秒，完整工作区 13.19–13.40 秒。完整流程冷缓存需下载约 9.2 MB 压缩后的核心 JS、语言包和配置；主模块本身约 4.46 MB gzip、14.6 MB 解压。分段为输入和绘制释放主线程，保留初始化顺序与总体工作量。Diff 查看器试验移出约 473 KB 解压代码，三轮交替对照未改善完整首个输入，未纳入交付。

**本轮启动优化：11月18日以`99f43de6`完成正式部署，新增持久状态预恢复和首页后台分页延后。** 该版本正式HTTPS三轮中位数：真实列表冷启动0.32秒、刷新0.26秒，完整工作区6.37/3.21秒，页面异常为0。真实输入在隔离三轮交错对照中约提前1.7秒。后续状态迁移已以`39947232`部署；上述性能数据保留其原测量版本。主模块解压后仍约14.4 MB，完整工作区一秒尚未达到。主模块结构及拆分判断见文末，当前运行来源以部署清单为准。

前轮渐进侧栏于00:43以`cfa545a2`部署，后续已叠加供应商菜单。该轮正式HTTPS三轮中位数为：真实本机列表冷启动0.47秒、刷新0.36秒，完整工作区7.59秒、3.75秒。当前正式运行来源以[部署清单](../../../projects/codex-yard/.local/deployment.json)为准。本轮完整分析和测量边界见文末。

2026-11-17，本人要求分析从进入 Yard 到左侧对话列表出现需要多久、开销在哪里，以及能否优化到1秒。初次诊断时，正式版本 `279ac963`、固定UI `26.1013.40934` 的测量结果：冷启动中位数 **7.83秒**，缓存后刷新中位数 **3.76秒**。主要开销集中在界面资源加载、主应用模块初始化及React/Jotai状态计算。

测量在 Yard 所在的 `Shaokun.Tang-ThinkPad` 主机，用独立的 Chromium 149、1440×900窗口访问正式 Tailscale HTTPS。冷启动使用全新浏览器上下文；热启动在同一上下文刷新，保留HTTP与应用缓存。以页面导航开始为起点，侧栏出现具有实际文字与可见尺寸的对话条目后，等待两次动画帧作为绘制时间。该指标记录首批真实条目，全部SSH主机的新数据仍可继续补入。未施加CPU或网络限速，未测平板或异地网络。

| 测量 | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批列表绘制 | 7.46秒 | 7.83秒 | 7.93秒 | 7.83秒 |
| 缓存后刷新至首批列表绘制 | 3.76秒 | 3.69秒 | 3.93秒 | 3.76秒 |

第一轮冷、热启动附CPU采样，其余轮次不启用采样；六次均无页面异常。计时探针位于[probe.mjs](../../../projects/codex-yard/.local/sidebar-startup-20261117/probe.mjs)，完整资源与请求时间线位于同目录各轮JSON。

以冷启动第1轮的7.46秒为例，连续里程碑如下。阶段内的下载、计算与请求可能并行，表中按相邻里程碑计算墙钟时间。

| 阶段 | 时间区间 | 持续 | 观测 |
| --- | --- | ---: | --- |
| 导航到入口脚本执行 | 0～0.22秒 | 0.22秒 | HTML约17毫秒收完；入口脚本开始执行 |
| 共享模块与RPC准备 | 0.22～1.22秒 | 1.00秒 | 等待共享运行时及RPC模块 |
| 主应用模块与初始化 | 1.22～4.06秒 | 2.84秒 | 执行大块应用初始化，出现约2.03秒长任务 |
| 首轮React、配置与列表查询 | 4.06～5.21秒 | 1.16秒 | 配置快照4.42秒就绪；本机首批列表5.21秒到达 |
| 列表到达至实际绘制 | 5.21～7.46秒 | 2.25秒 | React/Jotai状态计算、组件挂载与样式处理，包含约1.35秒长任务 |

该轮列表条目约6.97秒进入DOM，绘制探针在7.46秒完成；热启动第1轮对应3.41秒与3.76秒。冷启动首屏前累计长任务约5.18秒，热启动约2.13秒。CPU采样集中在原版主应用初始化和React/Jotai路径。

本人随后追问初始化为何耗时。沿CPU采样回读正式服务返回的应用模块，确认[入口的application.Ag](../../../projects/agent-yard/src/native/browser-entry.ts:89)对应固定模块的 `CRu`：该调用树在首轮采样中累计约1.93秒，递归进入路由、根组件和工作区相关初始化。根组件初始化段 `uLu` 的源码包含175个零参数调用，体现其较宽的依赖范围；这个静态数量不等于175个组件实际挂载。共享模块采样还覆盖Zod结构创建。开始渲染后，采样明确出现 `runRecentConversationRefresh`、`notifyAnyConversationCallbacks`、`notifyHostField`、Jotai派生状态读取，以及输入框挂载与尺寸检查。列表、连接和配置更新因此会继续产生订阅和渲染工作。首轮浏览器指标中的LayoutDuration约0.077秒、RecalcStyleDuration约0.258秒，JavaScript堆约247 MB；这些指标和调用树支持优先减少首屏模块与状态工作。上述调用树采样包含子调用，时间不可相加；具体模块是否可延后仍需逐个验证。补充提取保存在[initialization-analysis.json](../../../projects/codex-yard/.local/sidebar-startup-20261117/initialization-analysis.json)，源码快照和CPU原件位于同一私人目录。

首屏完成时约250个资源，冷启动传输约12 MB、解压约35.8 MB。较大的资源如下，使用十进制MB：

| 资源 | 传输体积 | 解压体积 |
| --- | ---: | ---: |
| app-initial主应用JS | 5.02 MB | 14.41 MB |
| app-shared共享JS | 1.99 MB | 5.85 MB |
| app-primary JS | 0.92 MB | 2.44 MB |
| zh-CN语言JS | 0.75 MB | 2.72 MB |
| 功能配置bootstrap | 1.50 MB | 5.83 MB |

热启动多数带版本资源命中缓存，但仍需执行应用和状态初始化。三轮热启动均记录配置缓存未命中，再从本地bootstrap读取快照；每次总传输约1.64 MB，其中约1.50 MB来自bootstrap。命中条件和回退路径见[statsig-startup.ts](../../../projects/agent-yard/src/native/statsig-startup.ts:85)，本轮未继续确认缓存未命中的具体原因。

页面首批本机列表直到冷启动约5.15秒、热启动约1.89秒才发出。浏览器观察到的往返分别约67毫秒与236毫秒，这个时间包含主线程处理回执的等待。用独立WebSocket沿用界面的 `useStateDbOnly: true`、`sortKey: "updated_at"`、50条上限直接读取：五次本机RPC为7.5～10.4毫秒，新建网页宿主连接至列表返回共17.8～35.1毫秒，响应约76 KB。探查时另测过未传 `useStateDbOnly` 的默认接口，其耗时明显较高；评估现有页面应使用上述数据库查询结果。

四台SSH主机各取一次50条，包含新建网页宿主连接和SSH初始化：Pad6约0.46秒、河海3090约0.93秒、小新约1.75秒、fayu约3.75秒。这些是单次观察，受网络与远端状态影响。页面初始还发出约160个宿主消息，包含40余次全局状态读取、多次连接状态与目录读取、列表深页和多主机初始化。既有[HistoryStartup](../../../projects/agent-yard/src/native/history-startup.ts:23)仅在明确打开某个会话时延后部分请求，普通首页进入不启用该等待。

仅在独立浏览器里，把23个其他主机读取、列表深页、附件及模型/MCP等请求延后到首批列表绘制之后，单轮结果为冷启动6.69秒、热启动3.09秒，均无页面异常。资源体积基本相同，大块模块与界面初始化仍在首屏路径上。此试验用于确定优化优先级，尚未形成产品改动，也未覆盖延后期间的完整交互回归。

**Jarvis的判断：1秒显示真实最近对话列表有可行路径，需要让列表提前加载和绘制。** 本机首批元数据已有几十毫秒的取数路径；当前启动依赖则在显示列表前执行数秒的全量工作区初始化。完全冷缓存下的1秒首屏需要完成模块拆分后测量；回访可以先显示上次真实列表，后台更新。全部SSH主机的新数据按主机分别补入。

2026-11-17续分析：本人进一步询问哪些可以后台、哪些可以缓存在客户端。以下为实施前结合启动请求与源码形成的候选建议；已实施部分见文末。首屏保留主题与布局、项目和置顶结构、当前可见的列表元数据，以及选择和路由所需的最小交互；当前会话直接打开时，还需优先显示该会话的最近两轮摘要。各项处理如下：

| 对象 | 后台或按需时机 | 客户端缓存与更新 |
| --- | --- | --- |
| 首批会话标题、ID、项目归属和更新时间 | 立即恢复上次结果，同时请求新数据 | IndexedDB保存有界的首屏元数据；按用户上下文、主机、项目、排序和筛选隔离；改名、归档、删除及新会话事件后更新 |
| 项目、主机登记、置顶顺序与布局偏好 | 缓存先参与首屏，连接后校准 | 小型界面偏好复用已有本地持久化；项目和置顶沿用现有变更通知；重连时重新读取 |
| 其他SSH主机的连接与列表 | 当前选中主机优先，其余在首屏后有限并发连接 | 缓存主机登记和最近列表；实时连接、执行与审批状态通过连接和事件重新确认 |
| 列表深页、折叠项目下的大量会话 | 展开或滚动时读取 | 同一页面复用已读页；持久缓存保持数量上限，继续使用原游标与排序语义 |
| 历史正文、工具过程和附件 | 选中会话后读取摘要，展开过程或附件时再取详情 | 复用已有页和过程缓存；首屏列表持久缓存以元数据为主，避免每次恢复大历史 |
| 模型、MCP和插件能力列表 | 侧栏显示后准备当前主机，打开相应入口或发送前补齐 | 按主机、提供方、配置和后端版本复用展示数据；安装、配置变更及重连后刷新 |
| Git分支、仓库状态、终端和文件搜索 | 对应项目或工具可见后读取，操作时确认当前状态 | 上次分支等仅用于先行展示；实际Git操作、文件写入及终端执行仍读取当前状态 |
| 定时任务列表、收件箱与通知设置界面 | 徽标可稍后更新，详细列表进入页面时加载 | 展示数据可短期复用；持久服务继续运行调度、任务观察和推送；权限和设备订阅按浏览器实际状态确认 |
| 编辑器、文件查看器、内嵌浏览器与Mini界面 | 功能激活时加载和挂载，活跃或已恢复的面板优先 | 模块文件走HTTP缓存；DOM、React挂载和状态订阅按需要建立 |
| 功能配置bootstrap | 命中相同用户与兼容版本的缓存后先初始化，再后台刷新 | 已有IndexedDB缓存；先定位并修正反复回退快照的条件，保持用户和版本匹配 |
| 带版本JS、CSS、字体和图片 | 必需资源优先，其他随功能加载 | 大部分已有一年immutable缓存；入口与适配资源采用明确版本边界，保持不变原版资源的URL稳定 |

静态资源缓存和动态列表缓存解决不同开销。当前[server.ts](../../../projects/agent-yard/src/native/server.ts:443)已对带内容版本的资源设置一年immutable；同一文件又会在每次未命中请求时读盘、适配和gzip，可在构建或固定版本首次读取后复用处理结果。当前所有界面资源共用 `/web-renderer-v16` 前缀，前缀升级会改变不变资源的URL；后续需评估保留原版不变资源URL、仅更新变化适配模块的版本。原生入口脚本当前走默认no-store，可在资源引用与部署版本一致的前提下纳入版本缓存。

[Statsig存储](../../../projects/agent-yard/src/native/statsig-storage.ts:12)已经把IndexedDB里的值预读进内存，[启动适配](../../../projects/agent-yard/src/native/statsig-startup.ts:85)也已有缓存优先和后台刷新。现有探针显示热启动仍走快照回退，下一步应定位匹配失败或缓存写入的问题，并测量预读量。大块数据继续用IndexedDB或HTTP缓存；主题、布局等小值可沿用已有本地持久化。将5.8 MB配置或大历史放进同步localStorage，会把解析和恢复工作压到主线程。

启动首屏前的40次 `get-global-state` 涉及不同键，适合在现有宿主初始化里一次同步首屏必需值；同键、同主机的并行只读请求可合并在途结果。`codex-home`、连接状态等应利用现有主机路径和连接事件复用。全局状态、置顶已有[变更通知](../../../projects/agent-yard/src/native/server.ts:778)，可据此校准客户端缓存；断线期间遗漏的变化在重连后补读。归档、删除、置顶等成功操作应同步更新本地列表，旧请求回包保留较新的本地修改。

后台网络请求可以与首屏并行；组件挂载、Jotai订阅和DOM样式处理仍需主线程时间。把工作放进Promise或一个稍后的定时器，仍会在执行时占用主线程。优先按功能延后初始化，较长的可拆循环分批让出主线程；确有开销的纯排序、过滤或索引计算才考虑Worker。React渲染与DOM操作保留在主线程。用户点击应能打断后台准备，关闭页面后仍需持续的任务归属Yard服务。

实施优先级建议：先让侧栏以最小代码和有界数据独立可交互，并尽早读首批列表；同时增加列表元数据缓存与后台校准。自有入口脚本约80 KB，固定主应用约14.4 MB；部分install函数只注册回调，拆分顺序应依据实际CPU与代码使用记录。随后延后非当前主机和工具状态初始化、合并重复读取，修复已有配置缓存命中。静态入口版本缓存、资源URL稳定与服务端预压缩继续降低传输和服务端开销。验收同时记录列表绘制、点击响应、当前会话正文及各主机新数据到达时间；缓存回访、首次无缓存和跨版本部署分别测量。

## 2026-11-17：首批优化实施

本人要求开始优化。保留的实现有三项：

- 服务在接受页面请求前预处理八个首屏资源；带版本资源的读盘、适配与gzip结果进入64 MiB进程LRU缓存，并合并同资源并发读取。后续请求复用结果，原版资源与`/web-renderer-v16` URL保持一致。
- 匿名配置快照增加`private, no-cache`与ETag校验；刷新命中返回304，快照变化返回新内容。浏览器仍须解析配置，现有用户与UI版本匹配逻辑继续执行。
- 连接时一次提供项目、置顶和会话归属等12个侧栏状态键，复用原版`getInitialSidebarBootstrap`填充query cache；初始化前收到变更通知时移除对应旧值。会话列表继续实时读取，跨刷新持久化的会话列表缓存尚未实现。

本机独立Chromium 149、1440×900，通过临时HTTP实例比较基线`0899ce11`与本轮实现。使用180条合成会话、五个本机项目、三个通过本地协议fixture模拟的SSH主机，以及与前次相同的兼容匿名配置快照；没有真实远端网络或外部模型调用。前后版本交替跑三轮，每轮冷上下文进入再原上下文刷新；计时仍为真实侧栏条目出现后两帧。此处结果对应隔离场景，不能与正式HTTPS个人数据场景的7.83秒直接相减。

| 指标 | 优化前 | 优化后 | 观测 |
| --- | ---: | ---: | --- |
| 冷启动三轮 | 6.65 / 6.92 / 7.22秒 | 5.67 / 6.03 / 6.03秒 | 中位数减少0.89秒，约13% |
| 刷新三轮 | 3.46 / 3.45 / 3.47秒 | 3.06 / 3.63 / 3.44秒 | 中位数3.46与3.44秒，未显示明确耗时收益 |
| 冷启动首屏传输中位数 | 12.04 MB | 10.89 MB | gzip处理结果复用并采用level 6压缩 |
| 刷新首屏传输中位数 | 1.64 MB | 0.147 MB | 下降约91%；bootstrap由约1.50 MB变为304校验 |

缓存主要缩短冷加载和重复传输。优化后第3轮冷启动，RPC在0.33秒就绪，主应用请求渲染到3.15秒，配置在3.51秒就绪，列表在6.03秒完成绘制；仍有2.12秒与1.18秒主线程长任务。主应用初始化和首次React/Jotai状态计算继续占据大头。1秒目标需要进一步拆分主应用与首屏组件依赖，让侧栏更早独立挂载，并减少首屏订阅和状态更新。

曾试验将首页模型/MCP、其他主机及深页请求等统一延后，首屏完成后批量恢复。加入资源缓存后，该调度的额外冷启动收益很小，单独对照中点击会话约从1.83秒增至2.59秒，因此最终撤下首页等待。后续后台化应按功能拆分并控制恢复时的主线程工作量。最终版本的自动化点击到历史可见为优化前1.74～1.83秒、优化后1.73～2.14秒，包含定位、等待条目稳定及加载历史；本轮未取得稳定的点击提速。

验证通过：TypeScript检查、249项测试、首屏真实条目与点击历史、四主机连接和后续分页、空列表、手机折叠侧栏。另以独立CLI `0.164.0`和本地脚本Responses提供方验证原版过程展开、同页切换会话和流式继续发送，固定UI仍为`26.1013.40934`，未依赖桌面App。入口为`npm run test:startup:ui`及`npm run test:history:cli`；私人证据保存在上述`.local/sidebar-startup-optimization-20261117/`。

实现已集成本地`main`；本人随后要求重新部署并继续分析，正式发布与新一轮测量如下。

## 2026-11-17：正式部署与环境对照

22:12按本人要求，将已验证的`00597916`从干净Git源码导出、独立安装依赖并构建后切换正式8765。网页进程为`1679529`，共享CLI daemon `1870678`保持运行，通知密钥与设备订阅、固定数据目录保留，原有运行中的小新转发恢复；旧源码保留供回滚。HTTP与HTTPS的14项资源检查通过，配置bootstrap返回`private, no-cache`及ETag，条件请求返回304。固定UI仍为`26.1013.40934`，CLI为`0.164.0`。运行来源以[deployment.json](../../../projects/codex-yard/.local/deployment.json)为准。

复用前次探针，在同一台ThinkPad的独立Chromium 149、1440×900窗口访问正式HTTPS和真实会话数据。冷启动指全新浏览器上下文；Yard常驻服务已预热。客户端与服务端同机，经过本机Tailscale HTTPS入口。每轮冷进入后在同一上下文刷新，首轮附CPU采样；六次页面异常均为0。

| 正式HTTPS | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批条目绘制 | 6.58秒 | 5.85秒 | 5.95秒 | 5.95秒 |
| 原上下文刷新 | 3.43秒 | 3.23秒 | 4.08秒 | 3.43秒 |

前次旧版三轮为7.83秒与3.76秒，本次观测分别降低约1.88秒与0.33秒；两次测量分开执行，真实会话和远端状态持续变化。新版冷启动约250个资源、10.82 MB传输、35.74 MB解压体积；刷新约0.146 MB。前两次刷新bootstrap走304校验，第3次直接命中已有SDK配置缓存，说明在线后台刷新成功时也可进入`workbench-config-cache-ready`路径。

以中位数所在的冷启动第3轮为例：

| 连续阶段 | 时间区间 | 持续 | 证据 |
| --- | ---: | ---: | --- |
| 导航、入口与共享/RPC运行时 | 0～0.31秒 | 0.31秒 | TLS约18毫秒，HTML约22毫秒收完 |
| 主应用导入及初始化 | 0.31～2.85秒 | 2.54秒 | 14.4 MB主应用JS在0.39秒收完，仍有约1.93秒同步长任务 |
| 首轮React、配置与首批列表 | 2.85～3.86秒 | 1.01秒 | 配置3.17秒就绪；本机50条列表3.81秒才发出，约45毫秒收到回包 |
| 列表回包到真实条目绘制 | 3.86～5.95秒 | 2.09秒 | 条目5.54秒进入DOM，包含约1.29秒长任务和取数后的状态更新 |

资源下载和JavaScript运行存在并行。首屏依赖主应用初始化与列表状态渲染两段，墙钟时间合计约4.63秒。独立WebSocket沿用界面的`useStateDbOnly: true`、`sortKey: recency_at`和50条上限，三次RPC为11.1、8.1、7.8毫秒，约76 KB。可以优先推进取数时机与客户端执行路径。

新版CPU采样再次定位到`application.Ag()`对应的`CRu`，冷首屏前含子调用约1.94秒；根初始化`uLu`约0.92秒、文件/标签页初始化依赖`Jxs`约0.94秒。它们存在嵌套调用，时间不可相加；单独延后某个注册函数的收益仍受其他共享依赖影响。首屏React提交和Jotai派生状态读取继续占用主线程；冷、热首屏前垃圾回收采样分别约0.22秒和0.31秒。采样已按CDP `NavigationStart`裁剪到条目绘制，排除刷新前旧页面和绘制后的采样。解析结果为同目录`cpu-analysis.json`。

首屏前仍发送约150个宿主消息：包含29次全局状态读取、12次连接状态读取、11次`codex-home`、8次`config/read`和6次`thread/list`。这些调用覆盖不同主机和用途，计数不等于重复请求；其返回、订阅和后续状态刷新共同进入首屏执行路径。第3轮Layout约0.044秒、Style约0.220秒，继续支持优先减少JavaScript与状态工作。

环境对照仅改变独立测试页，不修改系统频率或用户浏览器配置。HTTP为三轮中位数，CPU与网络模拟各一轮：

| 环境 | 冷首屏绘制 | 解释 |
| --- | ---: | --- |
| 本机HTTPS，正常CPU和网络 | 5.95秒 | 正式基准，三轮中位数 |
| 本机HTTP，正常CPU和网络 | 5.91秒 | 此同机场景中HTTPS入口增加约几十毫秒 |
| HTTPS，CDP模拟CPU执行慢一倍 | 11.41秒 | 主应用长任务约3.95秒，后续长任务约2.92秒；单页CPU性能高度影响体验 |
| HTTPS，10 Mbps、50毫秒附加延迟 | 14.44秒 | 主应用资源到6.88秒才收完，配置就绪延后到11.30秒 |

CPU和网络模拟采用[Chrome DevTools协议](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setCPUThrottlingRate)及[按请求模拟网络条件](https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-emulateNetworkConditionsByRule)，结果用于判断敏感因素。实体Pad或异地主机的CPU、浏览器、网络和Tailscale路径需要各自测量。

测前主机为i5-10210U、4核8线程、约8 GB内存，balanced平台配置；采样CPU约3.63 GHz、温度53℃，可用内存约4.3 GB，CPU与内存压力均接近0。Swap已分配约2 GB，本轮未见即时内存压力。当前证据优先指向浏览器单页CPU工作量及冷资源体积；缓存状态、项目与主机数量、已恢复面板及后台进程负载也会改变初始化与状态更新开销。

下一阶段的优先落点是：让首批列表读取与侧栏挂载尽早开始；拆分主应用依赖，按功能延后工作区、输入框及工具初始化；合并首屏状态通知并控制后台恢复的工作量。1秒目标需要大幅缩短上述2.54秒与2.09秒两段。现有统一延后请求的试验已因交互回退撤下，后续应针对模块与状态更新分别验证。

方法参考：[关键渲染路径](https://web.dev/learn/performance/understanding-the-critical-path)、[JavaScript按需拆分](https://web.dev/learn/performance/code-split-javascript)、[缓存优先并后台更新](https://web.dev/learn/pwa/serving)、[分拆主线程长任务](https://developer.chrome.com/blog/use-scheduler-yield)。此前会话正文按需加载的成果与限制见[交互修复记录](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)。


## 2026-11-18：真实列表先显示，完整工作区随后接管

本人要求继续修复。实现提交为`8ec5003c`，同步已合入main的会话定位和运行中回复修复`6c1ade4c`后，以合并版本`cfa545a2`验收、部署。供应商菜单等其他任务的未交付代码未进入本次部署。

启动入口在共享运行时就绪后，复用固定UI的React挂载[初始侧栏](../../../projects/agent-yard/src/native/startup-sidebar-view.tsx)，先显示当前真实本机列表，再导入完整主应用。服务端通过现有control连接调用`thread/list`，限定50条、未归档、`useStateDbOnly: true`；[投影](../../../projects/agent-yard/src/native/startup-sidebar.ts)只返回ID、标题、项目归属、项目标签和可用置顶，不预读正文或工具输出，也未新增跨刷新的会话持久缓存。完整工作区接管后，沿原流程更新、分页并补入SSH数据。

用户可先选择会话，选择通过原宿主导航队列保留；接管时对齐会话别名与真实ID，并恢复原界面的输入、读屏和焦点。设置、插件等页面沿用原启动生命周期。还覆盖了直达链接、项目或整个分区全部折叠、空列表和手机侧栏关闭的情况，避免初始视图滞留。原版资源由同时交付的会话修复升级到`/web-renderer-v17`，固定UI仍为`26.1013.40934`。

隔离场景仍是180条合成会话、五个项目、三个模拟SSH主机和相同匿名配置快照。合并版三轮本机列表冷启动为0.46 / 0.44 / 0.46秒，刷新为0.34 / 0.49 / 0.40秒；中位数分别0.46秒、0.40秒。相同场景此前三轮基线为6.26秒、3.41秒。本轮完整工作区接管中位数仍为7.25秒、3.81秒，自动点击原版行至历史可见为2.10～2.72秒；主要改善集中在首批列表的可见时间。

正式部署后，在同一ThinkPad、独立Chromium 149、1440×900、Tailscale HTTPS和真实会话数据上测量。服务常驻且资源已预热；冷启动为全新客户端上下文，刷新保留该上下文缓存。首屏按具有真实文字和尺寸的初始侧栏条目出现后两帧记录，并排除尚未接管的inert原版根。完整工作区按撤下初始侧栏、恢复原根后两帧单独记录，六次页面异常均为0。

| 正式HTTPS | 第1轮 | 第2轮 | 第3轮 | 中位数 |
| --- | ---: | ---: | ---: | ---: |
| 冷启动至首批本机列表 | 0.45秒 | 0.51秒 | 0.47秒 | 0.47秒 |
| 刷新至首批本机列表 | 0.42秒 | 0.34秒 | 0.36秒 | 0.36秒 |
| 冷启动至完整工作区接管绘制 | 6.96秒 | 8.89秒 | 7.59秒 | 7.59秒 |
| 刷新至完整工作区接管绘制 | 3.56秒 | 3.79秒 | 3.75秒 | 3.75秒 |

前一正式版本的首批列表为5.95秒、3.43秒；本次把真实本机列表提前到完整初始化之前。完整工作区仍有大块主线程工作，用户在此期间的输入也可能被长任务推迟，composer和会话正文需继续等工作区准备。冷启动第3轮的连续里程碑为：0.47秒列表绘制；RPC准备后至请求原版渲染约3.02秒；其后首次渲染、配置和状态更新至接管绘制约4.11秒。14.4 MB主应用模块及React/Jotai初始化仍是后续重点。

本轮早期探索曾把工作区标记放在绘制后的定时器里，数值包含了该任务被其他初始化推迟的等待；最终验收统一采用两帧标记。也试过延后部分原版后台组件、向原状态树提前注入列表，收益不足或增加更新开销，均已撤下。最终代码保持原主应用初始化路径，由小型初始视图承担提前展示。

这些结果对应同机客户端和服务端，尚未测实体Pad或异地网络。冷加载仍依赖共享运行时的下载与执行；带宽、CPU和后台负载会改变结果，前述旧版限速实验也不能直接套用于新路径。1秒结论适用于本次本机首批本机列表，全部SSH数据和完整工作区有各自的就绪时间。

验收通过TypeScript检查、251项测试、原生列表后续分页和四主机连接，以及上述启动交接场景。另在bubblewrap中遮蔽`/usr/lib/chatgpt`，用独立CLI `0.164.0`、临时CODEX_HOME和本地脚本Responses提供方验证历史摘要、按需过程展开、同页切换、流式继续发送、重新进入运行中轮次的内容补读和Work展开。验证过程不依赖桌面App安装或个人对话。

00:43从干净Git源码独立安装依赖、构建并更新正式8765。网页进程为`1763453`，共享daemon `1870678`保留，通知密钥与设备订阅不变；恢复部署前正在运行的Pad6转发，部署前已有错误的小新规则仍保留。HTTP与HTTPS共14项资源检查通过，旧源码可回滚。打开的旧页面需刷新后使用新版。完整证据见上述`progressive-startup-20261118`目录，当前来源以[deployment.json](../../../projects/codex-yard/.local/deployment.json)为准。

## 2026-11-18：按React最佳实践继续拆解完整工作区

本人要求深入查清主应用初始化与首次工作区渲染两段，并使用React最佳实践判断优化顺序。本轮按依赖瀑布、首屏代码量、状态订阅、组件渲染的顺序分析，沿用固定UI `26.1013.40934`。下述候选已完成本地实现与隔离验证，正式部署状态另见当前进展。

### 两段时间具体花在哪里

在与前轮相同的180条会话、五个项目、三个模拟SSH主机场景中，采集了一轮完整冷暖CPU采样。表格是连续阶段的墙钟时间，包含并行下载与等待；函数采样的含子调用时间存在嵌套，不可相加。

| 连续阶段 | 冷启动 | 缓存刷新 | 主要工作 |
| --- | ---: | ---: | --- |
| RPC就绪至请求React渲染 | 2.87秒 | 1.22秒 | 应用模块初始化、文件与标签控制器、全局状态与路由注册、宿主服务就绪 |
| 请求React渲染至工作区接管绘制 | 3.63秒 | 3.05秒 | 持久状态恢复、登录与配置Provider、当前路由挂载、会话派生状态和订阅通知、样式与布局 |

前一段中，`application.Ag()`的`CRu`冷采样含子调用约2.12秒。其中文件注册`Jxs`和根依赖注册`uLu`各约1.02秒，路由初始化`yOl → iOl`约0.72秒。文件入口会拉起文件/标签控制器、工具提及与MCP相关依赖；路由表还同步初始化设置页的共享外壳。`uLu`引用约175个初始化入口，这些是模块注册依赖，不能当作175个已经挂载的组件。对单个入口加延迟后，共享依赖仍可能从其他消费者启动。

根React树的主要Provider嵌套关系为：

```mermaid
flowchart LR
  A[持久状态恢复 dEu] --> B[QueryClient与状态作用域 KFu]
  B --> C[登录状态 AFl/jFl]
  C --> D[宿主版本与系统信息 yGl/bGl]
  D --> E[功能配置 xGl及Statsig]
  E --> F[语言与主题 Q2l/tNl]
  F --> G[路由 GIu]
  G --> H[原版侧栏与输入框]
```

其中`dEu`在持久状态恢复前返回占位，后面的子树暂不挂载；`jFl`发起身份读取并继续渲染子树；`bGl`同一轮读取应用版本`QO`、系统信息`sE`与配置查询`zC()`，等这些读取及身份完成后再挂载配置客户端。图中的Provider嵌套存在部分并发，前述3.63秒包含组件执行、异步等待、状态更新与绘制。打开空白工作区时也经过这些全局就绪条件，文件、插件、后台桥接和其他路由的共享注册同时进入应用初始化阶段。

11月18日补充核对：持久状态请求在[浏览器宿主](../../../projects/agent-yard/src/native/browser-host.ts:165)读取本地`native-atoms`并通过`window.postMessage`发布。这个路径的等待包含主线程消息调度；应测解析、恢复及后续派生计算，按实际消费者拆分恢复范围。`bGl`的`zC()`读取的是`config/read`中的analytics配置，前述将此节点统称为能力读取的表述更正为配置读取。

组件计数采样覆盖导航至首个自动输入动作完成，冷启动记录641个不同组件函数、8448次函数执行；刷新为656个、7097次。根`zIu`、查询Provider和身份作用域均执行1次，持久状态Provider执行2次，登录节点4次，宿主/配置等待节点5次，侧栏`Ofl`冷暖分别4次、3次。根和大量组件已有React Compiler缓存。主要工作继续分布在活动子树、首次初始化以及外部状态派生链上。

CPU采样还显示，列表刷新后的`notifyHostField`、`replaceThreadSummaries`和订阅回调会触发数百毫秒的派生计算。现有状态层使用Maitai/Jotai事务与外部订阅。后续应把初始页的状态发布做成稳定快照，让行组件订阅自身标题、运行状态等字段，并分开调度远端主机补入和历史分页。[React对外部Store的说明](https://react.dev/reference/react/useSyncExternalStore)指出，外部Store在Transition中变化时可触发阻塞更新；优化应落在实际状态发布与消费边界。

配置SDK也作了单独计数：约308～310次缓存方法调用、221次门控求值，配置执行桥只调用1次。本地匿名快照约5.44 MB，包含926个门控、1984个动态配置、323个层配置。SDK错误边界包装函数的含子调用采样约0.60～0.73秒，包含求值、上下文读取与发布。配置应保持用户与版本匹配，并让下载与初始化并行。

缓存刷新该轮只传输约0.16 MB，工作区仍需数秒。HTTP缓存已经覆盖资源传输；每次新页面仍要建立模块、组件和状态图。后续减小首次执行范围的收益更大。

首屏应按实际动作确定就绪条件：列表显示需要主题、布局、通信桥及近期元数据；可编辑输入框还需恢复当前会话草稿，防止迟到恢复覆盖输入；发送需要当前主机连接、身份、模型配置与权限。直接进入运行中会话时，还需及时接收流式事件与待处理审批。其余文件、设置和插件界面可按使用加载，持久后台任务继续归现有服务拥有。

可以提前并发发起本地主题/草稿读取、当前主机的身份与配置读取、首批列表或选中会话摘要、静态资源和功能配置快照下载。功能配置的画像核验继续等待真实身份与版本；选中远端会话时，该主机连接进入核心路径，其余主机按需补入。候选入口已经并行导入client/shared，并让配置快照下载与主应用导入初始化重叠。同步模块初始化仍在同一主线程执行；后续按使用延迟初始化、真正拆包与分批状态发布分别验证收益。

设置页正文和多个预览模块已经使用动态导入，仍有共享外壳与注册依赖被首页初始化。下一轮需继续沿这些共享入口拆分。14.4 MB主模块来自固定编译快照，延迟其中函数的执行会影响CPU路径；减少其下载、解析体积还需可独立导入的模块产物。[React lazy](https://react.dev/reference/react/lazy)和[按需拆包](https://web.dev/learn/performance/code-split-javascript)可用于实现这两层边界。

### 已落实的依赖拆分

初始侧栏改用独立的生产React入口，在导入原应用共享运行时前挂载。它继续只读取真实本机近期元数据；完整工作区接管时卸载这棵独立树。组件和渲染器在各自树内使用同一个React实例，符合[React对独立副本的约束](https://react.dev/warnings/invalid-hook-call-warning#duplicate-react)。阻断原版共享JS和全部CSS的验证已通过，包含深色背景、列表绘制、放行资源后的接管与输入。

原工作区样式先以`preload as=style`下载，侧栏绘制后启用，完整根渲染前等待样式就绪。入口采用生产构建、压缩，宿主与入口脚本在进程启动时预压缩并按客户端支持返回gzip；HTML及入口仍保持更新检查所需的新鲜度。配置快照提前下载，到SDK需要时解析，并沿用完整的版本和匿名画像核验。

固定加载器保留CSS依赖提示，JS由原生模块图按实际导入获取，当前路由无需立即加载的提示不再遍历预加载。主应用仍预取当前路由，由现有Suspense处理等待；宿主服务就绪后即可启动根节点和配置链。普通冷启动资源记录由约250项减少到65项，14.4 MB的主应用模块仍保留。[按需代码拆分](https://web.dev/learn/performance/code-split-javascript)和[局部Suspense边界](https://react.dev/reference/react/Suspense)支持把核心内容与可延后功能分开加载。

| 隔离合成场景 | 冷列表三轮 | 刷新列表三轮 | 完整工作区中位数 |
| --- | --- | --- | --- |
| 正常本机HTTP，已同步供应商菜单 | 0.31 / 0.27 / 0.28秒 | 0.14 / 0.10 / 0.13秒 | 冷7.06秒、刷新3.73秒 |
| 10 Mbps、50毫秒附加延迟 | 0.72 / 0.70 / 0.72秒 | 0.38 / 0.39 / 0.36秒 | 冷13.75秒、刷新3.73秒 |

限速前版单轮列表约4.75秒、完整工作区14.65秒；本轮改善最明显的是初始列表对共享运行时和全量样式的依赖。正常本机前版三轮工作区中位数为7.13秒、3.87秒，本轮为7.06秒、3.73秒，尚未显示明显的完整工作区提速。两个场景使用不同带宽条件，不应交叉比较耗时。

正常网络首个输入事件至两帧的三轮中位数，冷约125毫秒、刷新79毫秒；限速场景为196毫秒、122毫秒。这是合成输入探针。脚本还记录Playwright命令发出到绘制的耗时，其中包含传输和操作等待，不按标准INP解释。

曾尝试将文件和设置的单个初始化入口改为调用时加载，三轮耗时收益不稳定，已撤下；合并宿主回调的大事务试验增加了首次自动输入动作的等待，也已撤下。单独调整下载优先级未显示明确收益。保留的改动均有当前路由、初始选择交接、折叠项目/分区、空列表、手机侧栏、延迟CSS及实际输入验证。

### 后台、缓存与下一步边界

| 对象 | 处理方式与理由 |
| --- | --- |
| 当前项目、选中会话与近期标题 | 首屏读取小投影；本机列表RPC原有实测约8～11毫秒，优先减少前端依赖与渲染等待 |
| 文件编辑、语法高亮、办公文档预览 | 将共享的编辑/高亮注册移到首次打开；文档预览已有按需模块，本轮实际验证Word、Excel、PPT、PDF、HTML、Markdown和CSV行为 |
| 设置路由、插件目录、MCP目录、其他工具UI | 从核心路由的同步注册图分离，按进入功能、展开菜单或实际调用加载 |
| SSH其他主机与深页历史 | 首批核心内容就绪后按主机或分页补入，控制每批状态通知的工作量 |
| 固定JS/CSS/字体 | 继续使用版本路径和不可变HTTP缓存；缓存后仍需处理新页面的首次执行量 |
| 项目、置顶、偏好、草稿 | 复用现有宿主投影和客户端状态，以小快照恢复并后台校正 |
| 功能配置 | 保持完整用户/版本核验，已有缓存先用、后台更新，下载提前与初始化并行 |
| 会话正文和工具输出 | 保持选中会话最新摘要、按需展开和分页，减少首屏对象数和内存 |

完整工作区的下一优先级是缩小列表、输入框和选中会话内容所依赖的模块注册与Provider范围，沿用原版核心界面和交互。10月30日的[完整React重建已按本人要求停止](/semantic/entities/projects/codex-yard/react-migration-2026-10.md)；本轮采用React最佳实践分析启动依赖，后续应继续围绕现有界面拆分加载边界。

具体实施顺序为：

1. 优先审查`CRu → Jxs/Kxs`、`uLu`及`yOl → iOl`的共享消费者，找到文件、设置、插件等功能共同拉起的依赖。已撤下的单入口延迟试验表明，需要在实际共享依赖边界拆分，下一轮先验证核心路由仍可挂载，再测同一场景的三轮阶段耗时。
2. 为持久状态、身份、宿主信息与功能配置标注实际数据依赖，尽早发起独立读取，只在消费者处等待。认证与完整配置核验继续有效；设置、插件、其他主机等子树使用各自的局部等待边界。
3. 检查`replaceThreadSummaries`和`notifyHostField`的消费者，保留未改变条目的对象引用，收窄会话行和主机状态的订阅范围。远端补入与分页分批发布，每批都测输入响应；已有全局大事务试验增加等待，因此优先按消费者拆分。
4. 固定快照的14.4 MB主模块已是编译产物。下一轮区分可安全适配的初始化调用与需要原始模块源码才能重新打包的依赖；后者应先拿到源码和构建边界，再判断代码拆分的投入。现有独立侧栏的收益可用于评估最小启动入口，但无法直接外推完整输入与会话功能的工作量。

每一步都继续验证原版布局、输入与中文输入法、附件、模型选择、流式回复、历史恢复及设置入口。完整工作区1秒仍是待实现目标，目前没有可据此承诺的端到端耗时。

### 主机环境与验证

11月18日02:10和02:13的复测碰上同机多个构建与测试。内核记录两次全局内存耗尽，并终止约390～430 MB匿名驻留内存的Chromium进程；故障时内存压力`some`约98%、`full`约86%，Swap基本用满。该故障轮次从性能结果排除。项目测试默认并发从8核自动并发改为2，探针记录渲染进程崩溃及原始异常，避免截图失败覆盖原因。主机低负载后，三轮正常网络和所有交接检查通过。

合并供应商菜单和异步提问通知修复后，类型检查及260项测试通过，干净Git模块快照也在遮蔽桌面App后独立安装、构建并通过260项测试。另在bubblewrap中遮蔽`/usr/lib/chatgpt`，以独立CLI `0.164.0`和本地脚本Responses提供方验证历史摘要、过程展开、发送、流式恢复，以及上述文件预览。页面异常均为0，原桌面App安装未参与运行。私人证据保存在`projects/codex-yard/.local/workspace-startup-20261118/`。

### 持久状态与后台分页：三轮真实按键对照

11月18日续做“全部改好”请求，沿用`user/tangshaokun/yard-workspace-startup`隔离工作树。采用[工作区启动设计](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/workspace-startup.md)：宿主服务就绪后提前调用原版持久状态恢复器，与路由和Provider准备并行；已恢复时直接挂载子树，React effect提交时再转交唯一订阅及清理权。特殊窗口和排除键的恢复保留原路径。独立结构审阅通过。

首页首个列表页保持立即读取，后续游标页延至工作区绘制后1.5秒，侧栏操作可提前放行；编辑器点击和输入保留延迟。原有15秒上限继续兜底。直接进入历史会话的优先期仍由历史就绪事件及原交互规则结束。初始路由的meta、通知query和pathname读取统一，直接历史或设置路径不会误入首页策略。

对照正式`6cbbd7b2`干净部署来源，使用相同本机HTTP合成场景：180个会话、五个项目、一个本机和三个模拟SSH主机。三轮交换baseline/candidate先后顺序，重任务串行，浏览器测量期间不再运行bundle解析；首个真实输入经过`click`及`keyboard.press`。以下为三轮中位数，全部以导航起点计时。

| 指标 | 正式来源 | 本轮候选 |
| --- | ---: | ---: |
| 冷启动至初始列表绘制 | 0.27秒 | 0.29秒 |
| 刷新至初始列表绘制 | 0.14秒 | 0.13秒 |
| 冷启动至完整工作区绘制 | 7.27秒 | 6.83秒 |
| 刷新至完整工作区绘制 | 3.49秒 | 3.40秒 |
| 冷启动至真实输入绘制 | 9.45秒 | 7.66秒 |
| 刷新至真实输入绘制 | 5.70秒 | 4.03秒 |

请求到输入绘制中位数从冷/暖1101/611毫秒降至402/339毫秒，包含自动化定位及命令等待。输入事件到两帧为59/11与98/16毫秒，没有显示该小段本身提速；主要收益在输入动作之前的可交互等待。两个输入指标均不作为现场INP。全部轮次无页面异常，四主机及历史访问检查通过。

资源和执行收益分开记录：本轮主模块解压14.41 MB，冷传输约4.43 MB、刷新传输为0。候选的相邻里程碑耗时中位数，模块导入后到全局初始化结束约冷2.39秒、暖0.55秒；发起根渲染后到工作区绘制约3.24/2.01秒。这些墙钟阶段包含初始化或异步等待；不同阶段的中位数不能相加还原一次导航。当前剩余开销仍集中在主模块初始化及首次挂载、状态发布链。

文件入口、查看器、标签、设置共享组件、MCP派生状态五组初始化的两种延迟实验均未取得稳定完整冷启动收益，最终没有纳入交付。普通路由并发预取继续保留；曾撤掉预取的对照出现冷启动回退，已恢复。后台分页刚绘制就放行也拖慢输入，最终采用上述1.5秒延后。首版真实按键探针未考虑刷新恢复的草稿，已修正为校验相对现有内容确实追加了按键；失败探针轮次不计入表格。

代码由`ce0b8acc`、`c2aebddb`和`99f43de6`保存，源码与vendor分离，资源路径更新为`web-renderer-v22`。TypeScript及277项完整测试通过。干净归档在App安装及个人配置遮蔽后通过离线安装、构建、类型检查和277项测试；真实CLI六项、文件预览十项、两轮标签与草稿各九项通过，页面异常为0。正式`99f43de6`部署及HTTP/HTTPS资源检查通过；私人证据保存在`projects/codex-yard/.local/workspace-startup-complete-20261118/`。

最后一轮结构复核发现：直接挂载已恢复子树时，原版持久化context也需同时初始化为真实的enabled/disabled，超时保留pending；已在`99f43de6`复用原版权限读取修正。新增行为测试直接执行适配后的原版Provider，覆盖ready、写权限、宿主/超时、排除键共16种组合。上表是此修正后的重新三轮交错对照；完整绘制单轮仍有波动，三轮首次输入均提前。App安装及个人配置遮蔽后的两轮完整标签、草稿、刷新和不同尺寸回归均通过；单次New tab丢失没有再次出现，保留失败证据，不作未经核实的因果归因。

正式部署复查：切换前已读取同项目活跃任务及其进展，另一个状态迁移任务在独立工作树和port:0实例验证，未进入共享main；正式实例pendingRequests=0、scheduler.inFlight=0，服务锁空闲。按服务锁只替换Web进程为PID 1994199，保留CLI daemon 1870678、通知密钥与设备偏好；原有两条端口转发均为stopped，保持原状。HTTP与HTTPS各十项资源/入口检查通过，正式运行来源是干净归档`99f43de6`，当前清单见`.local/deployment.json`。

正式HTTPS六次列表绘制依次为冷0.316/0.301/0.318秒、暖0.282/0.255/0.236秒；完整工作区为冷5.991/8.024/6.367秒、暖3.023/3.494/3.214秒。未启用CPU/网络限速或采样，页面异常为0。正式数据和隔离合成对照分别报告，不跨场景计算提速比例。

### 主模块为何大，以及拆分与重写的边界

11月18日继续回答本人“主模块初始化为什么这么大，能否拆分或者重写”。在ThinkPad的LifeKernel `main`只读核对构建和固定资源，未修改产品代码、重启服务或重新测量页面。当前部署来源是后续状态迁移的`39947232`，本节静态清点的对象仍为同一个UI快照`26.1013.40934`。

原始`app-initial`为14,404,119字节，gzip约4.43 MB；部署适配后约14.41 MB。TypeScript AST清点得到23,052个顶层函数、13,023个导出绑定；复用上一轮初始化识别结果，共5832个初始化入口。这里分别统计函数声明、导出与初始化包装函数，均不表示首页实际执行次数。除它之外，静态依赖的`app-shared`原件另有约5.85 MB。

主文件包含会话状态和界面、ProseMirror富文本、配置SDK、协议枚举、文件与diff控件、标签控制器、设置及插件共享逻辑。它已声明971个不同的字面量动态导入目标，其中425个目标又静态导入`app-initial`，包括设置、插件、文件编辑和终端模块。因此现有应用已经有拆包，公共依赖仍大量集中在主文件；给外层再加一次`lazy`会继续加载这个公共模块。[React lazy](https://react.dev/reference/react/lazy)延迟的是组件对应模块的加载，首次所需的静态依赖也需要就绪。

CPU路径则受同步注册图影响：`CRu`同时连接文件入口`Jxs/Kxs`、根依赖`uLu`和路由`yOl/iOl`；设置正文虽有动态导入，路由注册仍会触发共享设置组件和状态。上一轮静态初始化图中，`CRu`可达4928个入口；理想化地移除文件、查看器、标签、设置共享和MCP五组入口后，仍可达4132个。这是排除分支与运行条件之前的图分析，用于定位共享依赖；真实耗时继续以浏览器测量为准。此前两种延迟试验的完整工作区收益不稳定，说明还需改变核心消费者和共享依赖的边界。

当前`build-native.ts`构建Yard自有入口和宿主代码，原版资源由服务读取、适配并缓存；原始TSX与source map均未随快照提供。要进一步拆小主文件，需要恢复编译产物的模块和绑定关系，或用自有源码接管对应部分。[esbuild代码分割](https://esbuild.github.io/api/#splitting)依据入口及`import()`边界工作，现有单文件内部还需要建立这些边界。切成多个同步导入文件后，首次依赖的下载和执行范围仍应实测。

建议优先恢复功能边界、重新打包，并局部重写难以独立的注册和状态代码，保留原版界面与交互。首页核心保留主题、宿主通信、近期列表、当前草稿和会话、输入及流式回复所需状态；文件编辑和diff、文档预览、设置正文、插件目录在实际进入时加载，发送所需的身份、权限和工具配置按真实依赖保留。共享React、store、订阅清理和持久化权限继续只有一份所有者，文件或设置模块不得再从入口反向引入整包。

全量重写技术上可行，工程范围包括输入法、附件、模型选择、流式恢复、审批、标签和草稿、移动布局及文件功能；10月那次重建曾因实际体验差距而按本人要求停止，详见[迁移历史](/semantic/entities/projects/codex-yard/react-migration-2026-10.md)。下一次实现应先选一个真实功能切开，核对首屏少加载的字节、少执行的初始化和首次使用延迟，再扩大范围。完整工作区一秒继续作为测量目标，尚无据此承诺的拆分后耗时。
