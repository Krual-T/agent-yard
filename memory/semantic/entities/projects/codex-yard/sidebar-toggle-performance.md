---
type: Diagnostic
title: Yard 左侧边栏开合与过渡动画
description: 11月21日19:07手机侧栏82%推开布局与跟手滑动已部署8765，线上开合、左右拖动及草稿保留验收通过
tags: [codex-yard, performance, sidebar, animation]
status: stable
sources:
  - id: mobile-sidebar-request-20261121
    resource: conversation://codex/01a1fda3-757e-7d91-a42d-3bf8d71d9ca0
    author: human:tang-shaokun
    title: 用手机截图说明侧栏应推开对话、扩大占比，并补充左右拖动手势要求
  - id: mobile-sidebar-implementation-20261121
    resource: git://lifekernel/337dca7a/projects/codex-yard/src/workspace/sidebar-gesture.ts
    author: agent:jarvis
    title: React手机侧栏保持正文宽度、82%展开、跟手拖动与距离速度判定
  - id: mobile-sidebar-validation-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/report.json
    author: agent:jarvis
    title: 320至767px的20项布局和触摸检查，以及同目录的隔离运行与真实CLI验收
  - id: mobile-sidebar-release-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/deployment/deployment-result.json
    author: agent:jarvis
    title: 19点07分发布337dca7a到正式8765，保留daemon和通知并恢复端口转发
  - id: mobile-sidebar-live-20261121
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-push-20261121/deployment/live-verification.json
    author: agent:jarvis
    title: 正式HTTPS当前对话的82%宽度、触摸拖动、草稿保留及桌面双栏验收
  - id: sidebar-jump-release-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-jump-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 22:57部署4b89a7a9/v37到正式8765，保留daemon和通知并恢复端口转发
  - id: sidebar-jump-implementation-20261118
    resource: git://lifekernel/84b46078/projects/codex-yard/src/native/sidebar-layout-renderer.ts
    author: agent:jarvis
    title: 同步Summary位移、主内容边框和原生帧调度后的动画终点测量
  - id: sidebar-jump-validation-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-jump-20261118/
    author: agent:jarvis
    title: 同轮基线回跳复现、缩放临界宽度追踪与干净源码验收
  - id: motion-release-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/deployment/deployment-result.json
    author: agent:jarvis
    title: 18点31分63721a4e部署正式8765，保留daemon与通知并恢复端口转发
  - id: motion-comparison-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/summary.json
    author: agent:jarvis
    title: 同一180会话负载的起步、运动中帧间隔及初始位移对照
  - id: motion-live-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-motion-start-20261118/result.json
    author: agent:jarvis
    title: 正式HTTP与HTTPS、首屏图标、首页及当前真实长对话开合验证
  - id: post-release-motion-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-frame-budget-20261118/summary.json
    author: agent:jarvis
    title: v29同源动画的首帧与位移起步复测、隔离实验及未发布状态
  - id: sidebar-live-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-deployment-20261118/result.json
    author: agent:jarvis
    title: 正式HTTP与HTTPS资源、阻断延迟资源的首屏文件夹及实际开合动画核验
  - id: startup-release-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/startup-input-after-sidebar/deployment/deployment-result.json
    author: agent:jarvis
    title: 14点03分a06e4d0f部署到正式8765，同时包含侧栏动画和首屏文件夹修复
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
    title: 侧栏开合卡顿、过渡动画和刷新时项目图标缺失反馈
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
  - id: followup-20261118
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-followup-20261118/summary.json
    author: agent:jarvis
    title: 用户录屏、正式运行版本、样式重算采样与图标验证的复核摘要
  - id: startup-icon-20261118
    resource: git://lifekernel/e1683836/projects/codex-yard/src/native/startup-sidebar-view.tsx
    author: agent:jarvis
    title: 轻量首屏改用与固定界面相同的文件夹SVG
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
---

# Yard 左侧边栏开合与过渡动画

## 手机推开布局与拖动手势（2026-11-21，已上线）

汤少坤提供手机截图，要求展开左栏时把对话整体向右推开、保持原宽，并将左栏从约占半屏扩大；随后补充可用手势拖动切换侧栏与对话。该要求用于手机侧栏。

实现`337dca7a`已合入本地`main`。React工作区在不超过767px的视口中使用82%屏宽的侧栏，对话、输入框与标题栏保持原宽平移；右侧留出18%的对话区域，点击可收回。界面跟随手指移动，松手按距离和速度展开、收起或回弹；按钮和Escape继续可用。竖向滚动、输入框编辑、长按选字和代码横滚保留原操作，草稿、阅读位置和侧栏DOM均保留。桌面沿用可调宽度的双栏布局。

屏蔽桌面App安装与个人Codex目录后，类型检查、474项自动化测试、20项手机布局与触摸检查、12项原侧栏检查，以及真实CLI `0.169.1`的会话与导航验收通过。手机检查覆盖320、402、600、767px、125%缩放与减少动态效果，页面异常为0；iPhone/Safari仍待真机验收。[模拟效果截图](../../../projects/codex-yard/.local/sidebar-push-20261121/402-open.png)和上述验收记录保存在项目私有运行目录。

19:07（UTC+8）将`337dca7a`部署到正式8765，网页进程为`450615`，保留CLI／daemon `0.169.1`、通知订阅与原运行中的端口转发。HTTP和HTTPS的入口及样式资源均与发布构建一致。正式HTTPS当前对话在402px的Chromium触摸模拟中，展开侧栏约329.6px，正文维持402px、输入框维持370px；右滑展开、左滑收回、露出区域点击收回均通过，草稿及会话路由保留。1440px桌面仍为可调宽度双栏，页面异常和模型消息提交均为0。[线上验收记录](../../../projects/codex-yard/.local/sidebar-push-20261121/deployment/live-verification.json)及[展开截图](../../../projects/codex-yard/.local/sidebar-push-20261121/deployment/live-mobile-open.png)可核对。

## 11月18日的原版开合与发布

2026-11-18，汤少坤反馈左侧边栏展开和收起都很卡，并追加要求改善过渡动画、让操作更顺滑。本轮实现保留普通开合时的侧栏组件，加入展开240ms、收起200ms的平移和淡入淡出；最终实现`5fb327f8`已合入本地`main`。12:10（UTC+8）随发送输入修复来源`8fa87889`上线正式8765，页面使用`/web-renderer-v27`；部署与后台保留情况见[发送修复记录](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#发送后用户气泡延迟2026-11-18已上线)。

14:03的`a06e4d0f`／v29发布已同时包含首轮开合动画和首屏文件夹SVG，16:09开始的复核确认两项均已生效。后续正式实例更新了发送和Summary功能；侧栏性能优化于18:31随`63721a4e`／v32发布，20:45又随`3096b160`更新为v36，部署记录见[整体动效页](/semantic/entities/projects/codex-yard/interaction-motion.md)。下文保留各轮当时的来源和测量。

## 录屏中的正文回跳与闪动（2026-11-18）

汤少坤在20:20录屏后要求排查并修复。逐帧查看时，侧栏收起阶段正文先向左超过终点，再向右回摆；展开也有同类抖动。原视频为1920×1012、30fps，仅用来定位可见现象，程序回归另在浏览器实际渲染帧后采样。

在1920×1012视口、180条合成会话和5个项目下，把侧栏拖宽至520px即可复现。侧栏先提交新宽度并测量正文终点，Summary／Outputs随后根据新宽度启动自己的内容位移弹簧，叠加到正文动画。基线`f59f5ec0`在同一回归中测到单帧反向9.58px、越过终点10.35px。

125%原生应用缩放还暴露了第二条路径：主内容边框已移除，原生ResizeObserver约67ms后才报告内边距变化。Summary收到的可用宽度从1535.1875变为1536，跨越布局阈值，再启动一次位移；只同步第一条路径时仍有约24.53px过冲。

修复在`62e26877`与`84b46078`中完成，固定vendor资源保持原样。侧栏提交期间直接更新Summary位移，同时在React布局阶段同步主内容边框与padding；等原生帧调度器完成派生值和样式写入后，再测量正文最终位置，播放同一时钟的平移和透明度过渡。快速反转会撤销旧测量任务，保留现有草稿、焦点隔离、拖拽和悬停行为。资源命名空间为`/web-renderer-v37`，已于22:57（UTC+8）随来源`4b89a7a9`部署到正式8765。

从`22957fdb`导出干净源码并离线安装依赖，在Bubblewrap中屏蔽桌面App安装与个人`~/.codex`后，构建、严格类型检查、347项自动测试、12项完整界面检查和7项真实CLI检查全部通过。CLI为`0.169.1`，使用临时Codex目录与loopback Responses模型，页面异常为0。

100%与125%缩放各连续开合6次，正文和输入框的反向位移、过冲均为0px，侧栏透明度无反向跳变。原有快速反转、拖拽、焦点／点击／右键隔离、草稿与同一DOM保留、悬停，以及800px、402px视口和减少动态效果检查继续通过。另留存125%缩放下四次开合的浏览器实际绘制帧与Summary宽度事件，确认延后的边框通知不再启动第二次位移。

正式HTTP与HTTPS均确认加载v37及两处布局适配。网页进程更新为`2742326`，Codex CLI／daemon `0.169.1`、通知密钥与设备设置保持原样，原运行中的端口转发已恢复。通过新的HTTPS浏览器会话打开本任务真实对话，把侧栏拖宽至520px，在100%与125%缩放下分别收起、展开一次：正文和输入框反向位移、过冲均为0px，透明度连续，侧栏保持同一DOM。测试发送的模型消息为0，页面异常为0，原开合、宽度和缩放状态已恢复；[线上验证结果](../../../projects/codex-yard/.local/sidebar-jump-20261118/deployment/online-result.json)可核对采样。

本次结果针对录屏中的运动连续性问题，既有起步耗时和长帧测量保留在下文；其余交互路径继续按[整体动效页](/semantic/entities/projects/codex-yard/interaction-motion.md)跟进。

## 第二轮优化与正式发布（2026-11-18）

本人继续要求开始优化后，先在独立工作树验证，再从当时正式版本`edf068f1`叠加本轮五个文件的改动，生成发布来源`63721a4e`。18:31（UTC+8）更新网页进程为2560831，保留CLI／daemon `0.169.1`、现有会话和通知设置，恢复原有运行中的端口转发。该次发布资源命名空间为`/web-renderer-v32`。本地`main`已合入实现，其同期未发布改动另用v33。

本轮保留侧栏在状态提交时的`inert`值，运动结束后再同步原生交互隔离。收起时`aria-hidden`立即将侧栏排除在辅助技术导航之外，捕获事件阻止点击、右键和焦点进入；展开完成后解除原生`inert`。缩放、减少动态效果或页面退出时立即收尾，快速反转从当前画面开始。

目标几何读取集中在创建动画前，侧栏原始宽度提前读取，重复状态判断改读原生开合状态。侧栏、正文和标签条共用播放时钟，缓动改为`cubic-bezier(0.2, 0, 0.2, 1)`，仍为展开240ms、收起200ms，文字保持原始比例。正文大部分节点继承的边框变量保持稳定，减少开合时无关正文的样式重算；原生Win32顶部渐隐的闭合圆角值在该元素上单独保留。

发布候选在屏蔽桌面App和个人配置的干净源码环境中通过类型检查、345项自动测试、10项侧栏界面检查，以及真实CLI `0.169.1`搭配loopback Responses模型的7项历史／草稿／发送检查。界面新增过渡中拒绝焦点、点击、右键，以及缩放和减少动态效果中断后的`inert`收尾检查；原有反转、悬停、拖拽、草稿、同一DOM、滚动位置和手机视口继续通过，页面异常为0。

下表使用180条合成会话、5个项目、1440×900视口、原速CPU，各操作3次并先预热。按同轮基线`f1d5e391`→发布候选`63721a4e`排列，时间单位ms：

| 场景 | 首次正文位移 | 运动中最长帧间隔 | 第一次采样到的位移（px） |
| --- | ---: | ---: | ---: |
| 首页收起 | 91.5→49.3 | 17.6→17.7 | 58.3→14.3 |
| 首页展开 | 139.2→56.1 | 29.2→17.0 | 49.6→11.1 |
| 聊天页收起 | 106.2→50.8 | 17.5→17.2 | 58.3→8.8 |
| 聊天页展开 | 89.1→42.0 | 28.9→25.4 | 49.7→2.2 |

数值为各操作3个样本的中位数，帧间隔来自主线程逐帧探针。全程最长间隔仍为49–62ms，包含动画停止后应用原生`inert`的工作。起步和部分运动帧仍高于60Hz约16.7ms的预算，后续继续按实际路径测量。

上线后HTTP和HTTPS资源、首页开合、当前真实长对话中的侧栏复用和原开合状态恢复均通过。正式长对话只测一次收起、一次展开，正文首次位移前的等待时间分别为56.8ms、91.4ms，与合成预热样本分别保留。阻断完整运行时和延迟CSS时，首屏16px文件夹SVG及继承描边仍正常。

## 第二轮优化前：起步延迟复测

同日上线后，汤少坤继续反馈动画不丝滑，并询问是否用TypeScript实现。控制逻辑位于`src/native/sidebar-motion.ts`，由TypeScript调用浏览器的`element.animate()`；浏览器负责`transform`和`opacity`的插值。语言选择之外，当前路径在开始播放前执行`flushSync`提交、读取`offsetWidth`和`getBoundingClientRect()`，会等待同步样式重算和布局。

在`84da8f9e`的隔离工作树复测；其侧栏动画与正式v29相同。屏蔽桌面App和个人配置，仍使用180条合成会话、5个项目、1440×900视口和原速CPU，每项3次。以下为中位数，单位ms：

| 场景 | 点击后首帧 | 首次正文位移 | 最长帧间隔 |
| --- | ---: | ---: | ---: |
| 首页收起 | 75.3 | 126.3 | 86.4 |
| 首页展开 | 78.1 | 92.1 | 78.1 |
| 聊天页收起 | 83.8 | 105.1 | 83.8 |
| 聊天页展开 | 77.3 | 105.1 | 77.3 |

起步等待仍明显超过60Hz屏幕约16.7ms的单帧预算。部分样本在起步后的下一帧也出现长间隔，沿用的快速减速曲线会让跳过的位移更明显。此前正式页验收确认的是动画触发、图标和功能行为，流畅度仍需继续优化。

本轮完成诊断和私有隔离实验，未修改正式代码或重启服务。屏外行使用`content-visibility:auto`的实验将展开时首次位移前的等待时间缩短到约74–76ms，仍保留明显等待，未作为修复交付。去除交互隔离属性的早期对照影响了依赖`panel.inert`的分支判定，其展开计时无效；源码已恢复。选择器统计仅用于定位样式开销，采集开销下的断言失败保留在证据中，不计为通过。后续优先减少起步路径中的同步工作，并分别验收首帧等待与播放期间的帧间隔。

## 整体交互动效反馈（2026-11-18）

汤少坤随后要求优化整体卡顿、缺少过渡和状态“闪现”的体验。反馈、首轮菜单／HTML显示模式／卡片修复及验证状态移至[整体交互动效优化](/semantic/entities/projects/codex-yard/interaction-motion.md)，本页继续维护侧栏的实现和计时。

## 反馈复核：正式版本、起步等待与首屏图标

2026-11-18中午，汤少坤补充6.17秒录屏，反馈仍卡顿，以及刷新后先出现的项目列表缺少正常文件夹图标。

复核开始时，正式实例的部署记录和实际HTTP资源均指向`0864987c`，资源前缀为`/web-renderer-v24`；实际返回的入口脚本不含`workbenchAnimateSidebar`，运行源码也没有`sidebar-motion.ts`。当时上一轮`5fb327f8`的侧栏保留和过渡动画尚未部署。录屏可见收起时正文移位、展开时列表出现；这次反馈对应旧的运行版本。本轮收尾时，发送输入修复发布将正式实例更新到`8fa87889`和v27，HTTP复核确认已包含动画，仍未包含本轮首屏文件夹修复。正式daemon是CLI `0.169.1`，与前端版本分别核对。

隔离环境对新版再次采样，180条合成会话、5个项目、1440×900视口下，一次聊天页展开的点击处理为74.4ms，其中55.2ms用于2225个元素的样式重算，随后开始位移动画。跟踪栈指向`workbenchAnimateSidebar`提交状态后的几何读取；额外的失效跟踪记录到`inert`、`aria-hidden`、侧栏状态属性和`:has()`关联规则引起的样式失效。这解释了上一轮仍有约100ms起步等待的一处主要开销。定位采样带有性能分析开销，速度对照继续采用下方多样本计时。后续优化应缩小状态变化影响的样式范围、减少动画起步前的同步重算，并保留收起后的键盘和辅助技术隔离。

首屏图标问题来自`startup-sidebar-view.tsx`直接用文字`▱`占位。该视图先显示真实列表元数据，完整界面接管后才使用文件夹图形。修复`e1683836`原位复用固定界面`FolderOpen`的SVG路径，设置16px尺寸、`currentColor`描边和独立样式；长项目名继续省略。图标随轻量首屏一起显示，无需等待工作区样式、字体或图标模块。

图标修复已通过类型检查和333项自动化检查。在屏蔽桌面App及个人Codex配置的环境中，阻断完整运行时及全部延迟CSS后，5个项目的文件夹仍可见，暗色描边正确；首屏接管、提前选中、直达路由、项目和分区折叠恢复通过。修正了该验证脚本的旧数据：折叠恢复使用后端项目ID。单轮冷启动列表约0.27秒、刷新约0.15秒，完整工作区分别约6.18秒、3.05秒；这些时间保留了首屏和完整界面的阶段差别。真实CLI `0.169.1`搭配loopback Responses模型验证开合、草稿保留、历史展开、继续发送和运行中回复恢复，页面异常为0。

图标修复已随14:03的正式发布上线。16:09开始的HTTPS页面验收中，阻断完整运行时与全部延迟CSS，首屏仍显示16px文件夹，描边正确继承文字颜色；释放资源后完整工作区正常接管，实际收起200ms、展开240ms，侧栏与正文均有过渡，开合后恢复初始状态且保留单份侧栏，页面异常为0。证据保存在私有`.local/sidebar-deployment-20261118/`。原始录屏抽帧、CPU与样式跟踪、图标截图及此前验证日志保存在`.local/sidebar-followup-20261118/`。

## 首轮卡顿原因与实现（历史）

固定界面原先在收起后卸载侧栏，再次展开时重建聊天列表；原宽度动画还会持续改变正文布局。本次沿用固定界面快照`26.1013.40934`，由项目自己的TypeScript适配模块接入以下行为：

- 普通开合保留同一份侧栏DOM和滚动位置。收起时通过`inert`和`aria-hidden`退出键盘与辅助技术导航；悬停预览继续使用原浮层，保持单份侧栏。
- 开关时提交目标栏宽，随后使用Web Animations API对侧栏、正文和可用的标签条做`transform`过渡，侧栏叠加`opacity`。缓动为`cubic-bezier(0.22, 1, 0.36, 1)`，正文保持原始文字比例。
- 连点时读取当前画面的位移与透明度，从当前位置反向过渡。拖拽栏宽仍由原控件管理；窗口尺寸或减少动态效果偏好变化时取消当前过渡。
- 顶部开关按钮保持固定位置。正文动画只作用于内容视口；历史导航箭头在隐藏时保留位置，避免开关按钮随布局跳动、连点误触。
- 正文位移以输入框等实际内容为参照，保持居中消息和输入框在动画起点的位置；起始帧断言覆盖这一连续性。

这类改动采用FLIP动画的常见做法：先提交最终布局，再通过位移表现前后变化。相关浏览器原则见[web.dev动画指南](https://web.dev/articles/animations-guide)。固定快照的替换点有唯一匹配校验和解析测试，快照升级时需重新核对适配。

## 首轮最终版本计时（历史）

基线`7b02f175`与最终候选`5fb327f8`使用独立浏览器页面、180条合成会话、5个项目、1440×900视口和原速CPU。首页与聊天页各预热一组，再测3次展开和3次收起。下表为每种操作3个样本的中位数，单位为毫秒，单元格按旧版→新版排列。

| 场景 | 正文首次位移 | 最长帧间隔 | 过渡完成 |
| --- | ---: | ---: | ---: |
| 首页展开 | 423.4→104.7 | 335.4→78.5 | 601.4→339.2 |
| 聊天页展开 | 421.2→100.3 | 335.8→77.1 | 570.9→334.1 |
| 首页收起 | 41.0→91.6 | 107.3→76.7 | 267.0→292.2 |
| 聊天页收起 | 60.9→106.4 | 110.5→78.7 | 272.9→307.3 |

计时通过逐帧读取输入框位置、栏宽和动画状态得到，最长帧间隔包括点击后的首帧等待。本轮减少了展开前的停顿和收起过程中的长帧。收起时首次位移前的等待时间及过渡完成所需时间有所增加，后续优化可继续采样状态同步提交阶段；本轮记录保留这一取舍。此前对`b3b7b9e3`的三轮交替对照保存在`comparison/`，最终起点连续性修正后的上述数据保存在`final-comparison/`。数据适用于本机的合成场景，正式数据量和设备负载需要另测。

## 验证范围

已从`b3b7b9e3`导出干净源码，在独立目录离线安装依赖，以Bubblewrap屏蔽`/opt`、`/usr/lib/chatgpt`、Codex个人配置与宿主状态后完成验证：

- `npm run typecheck`及`npm test`通过，共333项检查。
- 新增`npm run test:sidebar-toggle:ui`覆盖首页和聊天页重复开合、动画中间帧、按钮位置、四次快速反转、同一DOM复用、滚动位置、草稿、悬停预览、原生拖拽、键盘导航、减少动态效果，以及800px和402px视口。页面异常为0。
- Codex CLI实际版本为`0.169.1`，搭配本地脚本Responses模型。真实CLI下侧栏开合保留DOM、草稿和当前会话，历史展开、继续发送及运行中回复恢复通过；这轮没有使用私人账号或正式daemon。
- 原标签页、快捷键、草稿跨标签保留、刷新恢复和402px横向溢出检查通过。

最终实现`5fb327f8`再次通过App屏蔽环境下的类型检查、333项自动化检查及完整侧栏界面回归，包含动画起始位置断言；资源地址更新为`/web-renderer-v25`，与同期修复的旧缓存分开。真实CLI验证的源码来源为`b3b7b9e3`，后续修改集中在正文动画起点和资源缓存地址。

12:10发布的来源沿用上述最终侧栏实现。发布前的干净源码中，九项侧栏界面和七项真实CLI检查通过，覆盖实际开合、草稿保留和继续发送，页面异常为0；最终v27来源再次通过类型检查和333项自动化检查。证据见sources的组合验证与部署条目。

原始日志、截图和计时留在项目私有`.local/sidebar-toggle-20261118/`。计时使用合成会话，真实CLI验证单独进行。启动首屏的既有分析继续见[左侧对话列表启动耗时](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)。
