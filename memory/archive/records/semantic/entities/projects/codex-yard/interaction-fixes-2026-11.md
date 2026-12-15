---
type: Note
title: Codex Yard 11月交互与宿主修复
description: 11月22日正式8765已更新至8a7e25e8，长文本卡片与Side chats短标题生效；新建对话刷新后的草稿恢复已补齐，桌面与窄屏线上验收通过
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:45:58+08:00"
sources:
- id: new-chat-switch-feedback-20261129
  resource: conversation://codex/01a22792-c07e-7f61-a21c-990564a155de
  author: human:tang-shaokun
  title: 反馈新建对话发出首条消息后马上切走，偶尔找不到该对话
- id: long-text-paste-deployment-20261122
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/long-text-paste-20261122/deployment/refresh-release/deployment-result.json
  author: agent:jarvis
  title: 正式8765最终部署8a7e25e8，HTTP与HTTPS资源一致，原共享daemon、通知、转发及四项任务20条历史保留
- id: long-text-paste-live-validation-20261122
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/long-text-paste-20261122/deployment/live-smoke.json
  author: agent:jarvis
  title: 正式桌面HTTP与390px HTTPS均通过5000字符粘贴、精确原文、短请求保留、刷新与移回验证，无模型请求及页面异常
- id: long-text-paste-home-draft-repair-20261122
  resource: git://lifekernel/8a7e25e8/projects/codex-yard/
  author: agent:jarvis
  title: 依据线上复现调整附件恢复时机，屏蔽App后的真实CLI与OpenSSH通过含新建对话刷新在内的10项界面验收
- id: long-text-paste-implementation-20261122
  resource: git://lifekernel/e447a1e0/projects/codex-yard/
  author: agent:jarvis
  title: 长文本卡片、本机与SSH复用传输、用户请求标记及两种界面的统一Side chats指令
- id: long-text-paste-validation-20261122
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/long-text-paste-20261122/delivery.json
  author: agent:jarvis
  title: main合入413ec373，App不可用时494项测试及长文本、Side chats各9项真实CLI界面验收通过
- id: long-text-paste-research-20261122
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/long-text-paste-research-20261122/result.json
  author: agent:jarvis
  title: Chromium隔离页面验证当前React长文本粘贴及既有文本附件传输
- id: long-text-paste-reference-20261122
  resource: git://lifekernel/88c0649f/projects/codex-yard/vendor/codex-app/26.1013.40934/webview/assets/app-initial-a68277f60b93.js
  author: project:codex-yard
  title: 原版长文本粘贴阈值、托管文件及用户请求语义的静态证据
- id: workspace-pages-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/source-pages-20261121/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署369c3a46，HTTP与HTTPS资源通过，线上四类页面无刷新切换，原任务和历史保留
- id: workspace-pages-react-20261121
  resource: git://lifekernel/369c3a46/projects/codex-yard/src/workspace/entry.tsx
  author: agent:jarvis
  title: 日程、设置、插件和技能迁入React工作区，保留聊天与终端并使用应用内导航
- id: workspace-pages-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/source-pages-20261121/validation.json
  author: agent:jarvis
  title: 屏蔽桌面App的干净源码通过448项测试、八项页面检查、实际CLI日程与十项插件检查
- id: message-navigation-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-navigation-20261121-958000a6/deployment
  author: agent:jarvis
  title: 正式8765首发26a56964，随后组合发布369c3a46；两版八种真实会话布局验收通过
- id: message-navigation-react-20261121
  resource: git://lifekernel/958000a6/projects/codex-yard/src/workspace/message-navigation.tsx
  author: agent:jarvis
  title: React对话区复刻用户消息钢琴键导航，按实际左侧留白适配右栏和缩放
- id: message-navigation-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-navigation-20261121-958000a6
  author: agent:jarvis
  title: 干净提交源码屏蔽桌面App后，448项测试、132轮界面回归及真实CLI导航验证通过
- id: pad6-live-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-notification-20261121/pad6
  author: agent:jarvis
  title: Pad6真机发送键与浮动键盘截图，最终全幅键盘避让尚未完成真机验收
- id: mobile-safe-area-repair-20261121
  resource: git://lifekernel/bd0e87c6/projects/codex-yard/src/native/visual-feedback.ts
  author: agent:jarvis
  title: 依据Pad6诊断页报告的32px底部安全区补齐高度计算，436项测试及七项移动通知验收通过
- id: mobile-notification-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-notification-20261121/safe-area-deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署43f018e0，HTTP与HTTPS资源通过，保留共享daemon、通知订阅及原运行转发
- id: chrome-edge-to-edge-safe-area
  resource: https://developer.chrome.com/docs/css-ui/edge-to-edge
  author: organization:google
  title: Chrome官方底部系统遮挡与safe-area-inset-bottom处理说明
- id: mobile-notification-repair-20261121
  resource: git://lifekernel/c7825d6a/projects/codex-yard
  author: agent:jarvis
  title: React入口补齐可视区域、通知路由就绪与已读排序接线，编辑器处理软键盘发送并保留触摸后的运行圆圈
- id: mobile-notification-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-notification-20261121/validation
  author: agent:jarvis
  title: 433项测试、六项移动通知检查、真实CLI双页面已读同步，以及追发和编辑消息回归
- id: pad6-input-feedback-20261121
  resource: conversation://codex/01a1fbdd-1d32-7690-b752-b80e3d00d071
  author: human:tang-shaokun
  title: 反馈Yard中键盘只能换行，并截图指出键盘遮挡输入框底部
- id: pad6-input-diagnosis-20261121
  resource: command://local/2026-11-21-yard-pad6-input-readonly-diagnosis
  author: agent:jarvis
  title: 对照正式6948a2c3源码与8765实际资源，确认新入口未调用移动适配且编辑器缺少发送键声明
- id: thinking-order-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/thinking-order-20261121/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人要求更新后正式8765部署fab9199b，保留共享后端、通知与运行中的转发，正式HTTPS页面及刷新检查通过
- id: thinking-order-feedback-20261121
  resource: conversation://codex/01a1fbc6-30d0-7261-9e23-371a59cdfade
  author: human:tang-shaokun
  title: 截图反馈用户消息与Thinking显示顺序异常
- id: thinking-order-implementation-20261121
  resource: git://lifekernel/fab9199b/projects/codex-yard
  author: agent:jarvis
  title: 新轮乐观消息固定在发送时上一轮之后，正式消息按客户端ID接替
- id: thinking-order-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/thinking-order-20261121/
  author: agent:jarvis
  title: 修复前后截图、432项测试、13项浏览器回归及真实CLI发送与刷新验收
- id: parity-final-feedback-20261121
  resource: conversation://codex/01a1e957-abc4-7da1-ae55-19a0bc9f5e3a
  author: human:tang-shaokun
  title: 指定修复异步提问与图片编辑细节，完成SSH验收后结束本批，不开启目标模式
- id: parity-final-implementation-20261121
  resource: git://lifekernel/6948a2c35cee087c964750c6bb594299e8f69e00/projects/codex-yard
  author: agent:jarvis
  title: 异步问题状态与回复对齐、图片菜单与引导及滚轮导航，合入同期独立工具改动
- id: parity-final-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/parity-final-20261121/deployment/
  author: agent:jarvis
  title: App不可用时430项测试，7组异步问题、16组图片编辑、9组真实SSH及12组追发检查
- id: parity-final-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/parity-final-20261121/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署6948a2c3并恢复网页入口，共享daemon保留，8764维持关闭
- id: parity-final-publication-20261121
  resource: https://github.com/Krual-T/codex-yard/commit/c2bd0d75415adf5b23181032534e0ee9f4c9d802
  author: agent:jarvis
  title: 独立仓库main同步38份Yard文件变化，模块目录树一致，未带入LifeKernel
- id: image-editor-implementation-20261121
  resource: git://lifekernel/b165e4790bad94e9b591ebd1b360c72d0f151c38/projects/codex-yard
  author: agent:jarvis
  title: 按固定原版接通生成图片编辑、Canvas评论、蒙版、比例与现有发送链路
- id: image-editor-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/react-image-editor-20261121/deployment/
  author: agent:jarvis
  title: 屏蔽桌面App的固定源码420项测试、13组图片编辑交互及正式HTTPS只读检查
- id: image-editor-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/react-image-editor-20261121/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765更新至b165e479，保留共享daemon、通知与两条转发，8764维持关闭
- id: image-editor-publication-20261121
  resource: https://github.com/Krual-T/codex-yard/commit/4a990c93e83a24fd504ba110dc8f577df6383b25
  author: agent:jarvis
  title: 独立仓库main同步19份Yard文件，目录树与固定模块相同，GitHub CI通过
- id: react-parity-feedback-20261121
  resource: conversation://codex/01a1e957-abc4-7da1-ae55-19a0bc9f5e3a
  author: human:tang-shaokun
  title: 要求修复Goal、用量、设置、侧栏、发送与Summary，并授权部署8765及单独发布Yard
- id: react-parity-implementation-20261121
  resource: git://lifekernel/20c57a251acaaac10b6b735dcd4a5b4c859e7c1b/projects/codex-yard
  author: agent:jarvis
  title: React工作区交互和Summary对齐，合入同期main后部署的固定项目源码
- id: react-parity-deployment-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/react-parity-20261121/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署20c57a25，保留后端通知与两条转发，关闭旧8764
- id: react-parity-validation-20261121
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/react-parity-20261121/deployment/
  author: agent:jarvis
  title: 干净固定源码414项测试、隔离浏览器验收及正式HTTPS只读检查
- id: react-parity-publication-20261121
  resource: https://github.com/Krual-T/codex-yard/commit/616093d7f01190cc90b15163437ef29ba9f9d9bc
  author: agent:jarvis
  title: 独立仓库main发布完整Yard模块，未导入LifeKernel，GitHub CI通过
- id: react-follow-up-feedback-20261120
  resource: conversation://codex/01a1e957-abc4-7da1-ae55-19a0bc9f5e3a
  author: human:tang-shaokun
  title: 指出追发消息被排到turn开头、Ctrl+Enter反向发送与异步问题面板异常
- id: react-follow-up-implementation-20261120
  resource: git://lifekernel/926de75dc486981724a4729fc62d1b1ccbd54e16/projects/codex-yard/src/workspace/turn-timeline.ts
  author: agent:jarvis
  title: 按原版恢复时间线、异步问题交互与工具卡片状态，修复长标题标签间距
- id: react-follow-up-validation-20261120
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/worktrees/codex-yard/full-workspace-startup/projects/codex-yard/.local/preview-8764/verification.json
  author: agent:jarvis
  title: React预览8764运行926de75d，真实HTTPS读取、资源一致性与转发恢复通过
- id: mobile-input-deployment-20261120
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-input-20261120/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765部署be566695，保留后端、通知和转发，正式HTTPS两档手机尺寸检查通过
- id: mobile-input-publication-20261120
  resource: https://github.com/Krual-T/codex-yard/commit/0d432db094195d9d42fbbfd4c09311643cfb12f7
  author: agent:jarvis
  title: 独立GitHub仓库同步28份文件，包含Yard全部已合入改动，CI通过
- id: mobile-input-feedback-20261120
  resource: conversation://codex/01a1f68e-2463-7ea3-8d96-b00e4c1fdaf5
  author: human:tang-shaokun
  title: 手机顶部显示异常、输入消息后页面放大，并要求考虑iPhone 15和17屏幕大小
- id: mobile-input-validation-20261120
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/mobile-input-20261120/
  author: agent:jarvis
  title: 输入字号与键盘高度修复，九档触屏52项检查及App不可用时独立CLI验证
- id: hooks-review-online-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/hooks-recovery-20261119/deployment/online-public/result.json
  author: agent:jarvis
  title: 正式HTTPS脚本配合隔离真实CLI，通过审批窗口、加载失败提示、草稿保留与刷新后批准验收
- id: hooks-review-deployment-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/hooks-recovery-20261119/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式8765更新至005d3d82，HTTP与HTTPS资源检查通过，后端通知和两条转发保留
- id: hooks-review-recovery-20261119
  resource: git://lifekernel/f2c8c088/projects/codex-yard/src/native/browser-entry.ts
  author: agent:jarvis
  title: 复用原生提示组件，为动态组件加载失败提供主动刷新入口
- id: hooks-review-recovery-validation-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/hooks-recovery-20261119/
  author: agent:jarvis
  title: 屏蔽桌面App和个人配置后的普通测试与真实CLI审批、加载失败及刷新恢复验收
- id: hooks-review-feedback-20261119
  resource: conversation://codex/01a1f237-6a18-7160-809d-9897b4f3e228
  author: human:tang-shaokun
  title: 反馈Review hooks按钮点击无反应，刷新后确认三项待审批提示消失
- id: hooks-review-diagnostic-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/hooks-review-20261119/result.json
  author: agent:jarvis
  title: 线上Hooks信任状态、旧资源404与隔离弹窗加载失败及刷新恢复对照
- id: optimistic-attachments-online-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/optimistic-attachments-20261119/online-public/result.json
  author: agent:jarvis
  title: 正式HTTPS提供的v39资源配合独立后端通过九项发送界面回归
- id: optimistic-attachments-deployment-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/optimistic-attachments-20261119/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人明确要求部署后正式8765切换至44559f9c与v39，保留后台、通知与两条转发
- id: optimistic-attachments-request-20261119
  resource: conversation://codex/01a1eaad-e102-7d00-83e4-146ee4ad64da
  author: human:tang-shaokun
  title: 反馈乐观消息遗漏图片和PDF，确认图片缩略图与文件卡片即可
- id: optimistic-attachments-implementation-20261119
  resource: git://lifekernel/bbd99b00/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 准备气泡复用原生图片缩略图和文件卡片，补充附件独立发送
- id: optimistic-attachments-validation-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/optimistic-attachments-20261119/
  author: agent:jarvis
  title: 旧版缺少附件的失败现场、独立界面及真实CLI附件发送验收
- id: sidebar-web-links-request-20261119
  resource: conversation://codex/01a1f1b7-6fe1-7d52-8e45-1c9110c7768e
  author: human:tang-shaokun
  title: 要求蓝色链接默认右栏与Tailscale自动转发，强调创建关闭时机、异常兜底及冲突时随机换映射
- id: tailscale-previews-implementation-20261119
  resource: git://lifekernel/2b1ff3dc/projects/codex-yard/src/native/development-previews.ts
  author: agent:jarvis
  title: 按需HTTPS预览、随机映射冲突重试、原始地址恢复及前台Serve生命周期
- id: tailscale-previews-validation-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/tailscale-previews-20261119/
  author: agent:jarvis
  title: 独立设计复审、普通测试、真实Tailscale与屏蔽桌面App后的CLI浏览器验收
- id: sidebar-web-links-validation-20261119
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidebar-links-20261119/
  author: agent:jarvis
  title: 350项普通测试与屏蔽桌面App后的独立CLI浏览器验收
- id: send-composer-mirror-online-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-followup-20261118/online-public/result.json
  author: agent:jarvis
  title: 使用正式HTTPS返回的v31脚本和隔离后端复测七项发送场景，输入清空、消息顺序及队列检查通过
- id: send-composer-mirror-fix-20261118
  resource: git://lifekernel/885bb4c5/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 已显示准备气泡时隐藏同一消息的原生只读输入镜像，保留真实编辑器与原生提交状态
- id: send-composer-mirror-baseline-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-followup-20261118/baseline-click/result.json
  author: agent:jarvis
  title: 延迟配置读取复现旧版输入框再次显示已发送原文，输入为空断言失败
- id: send-composer-mirror-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-followup-20261118/standalone-combined/
  author: agent:jarvis
  title: 合并Summary调整后的干净源码屏蔽App与个人配置，345项测试、七项发送界面及七项独立CLI检查通过
- id: send-composer-mirror-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-followup-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 17点24分正式8765更新至edf068f1及v31，保留共享后端与通知并恢复原运行中转发
- id: send-composer-clear-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 12点10分正式8765更新至8fa87889及v27，保留后端和通知并恢复原运行中转发
- id: send-composer-clear-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-clear-20261118/standalone/
  author: agent:jarvis
  title: 屏蔽App和个人配置的干净源码中验证输入立即清空、后续草稿保留、恢复重试及独立CLI
- id: send-composer-clear-fix-20261118
  resource: git://lifekernel/c453554a/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 截取本次提交的编辑器内容后立即清空输入，沿用原生草稿保留、恢复及消息提交
- id: send-bubble-label-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-label-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 10点38分部署0864987c和v24资源，移除发送附带状态并恢复原有运行中转发
- id: send-bubble-label-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-label-20261118/standalone/
  author: agent:jarvis
  title: 干净源码屏蔽App后的七项发送界面与六项独立CLI验证，准备气泡截图仅有原文
- id: send-bubble-label-removal-20261118
  resource: git://lifekernel/0864987c/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 按本人要求移除准备气泡下方的正在发送附带文案，保留立即显示原文及既有顺序与队列处理
- id: send-bubble-order-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-order-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 按既有重新部署授权于10点09分更新正式8765至4d73d0ec，v23资源、后端与通知保留检查通过
- id: send-bubble-order-fix-20261118
  resource: git://lifekernel/5e476d5a/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 准备气泡进入原消息列表并排在运行中轮次之前，队列与运行中跟进沿用原生路径
- id: send-bubble-order-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-order-20261118/standalone/send-ui-combined/result.json
  author: agent:jarvis
  title: 干净源码屏蔽App后的七项发送界面验收，覆盖提前Thinking及队列等待不产生气泡
- id: send-bubble-order-cli-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-order-20261118/standalone/cli-combined/result.json
  author: agent:jarvis
  title: 独立CLI与本机脚本提供方验证真实发送交接、历史展开和运行中重入
- id: send-bubble-order-baseline-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/send-order-20261118/baseline-order/result.json
  author: agent:jarvis
  title: 相同夹具在旧版源码中复现Thinking排在用户消息之前的顺序断言失败
- id: send-bubble-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-optimism-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 本人授权重新部署后正式8765切换至6cbbd7b2，保留共享后端、通知订阅与转发状态
- id: send-bubble-online-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-optimism-20261118/deployment/online-verification.json
  author: agent:jarvis
  title: 正式HTTPS消息原文58毫秒出现，服务端单条消息与临时会话中断归档核对
- id: send-bubble-fix-20261118
  resource: git://lifekernel/7969c4e6/projects/codex-yard/src/native/message-submission-renderer.ts
  author: agent:jarvis
  title: 点击发送后在异步准备前显示原生用户气泡，按同一消息ID交接并沿用原生失败恢复
- id: send-bubble-fix-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-optimism-20261118/fix-verification/result.json
  author: agent:jarvis
  title: 发送、恢复等待、配置等待、切换取消及失败重试的隔离界面验收
- id: send-bubble-cli-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-optimism-20261118/real-cli/result.json
  author: agent:jarvis
  title: 干净源码屏蔽App安装后的真实CLI发送气泡及流式回复验收
- id: send-bubble-feedback-20261118
  resource: conversation://codex/01a1eaad-e102-7d00-83e4-146ee4ad64da
  author: human:tang-shaokun
  title: 反馈本人发送气泡延迟、Thinking与队列顺序，要求移除附带状态，随后截图指出输入框仍残留已发送原文
- id: send-bubble-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/message-optimism-20261118/result.json
  author: agent:jarvis
  title: 当时部署源码9242ec6c的隔离界面复验，确认已有乐观显示及会话恢复阻塞气泡的路径
- id: live-history-online-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-live-scroll-20261118/online/online-result.json
  author: agent:jarvis
  title: 正式HTTPS运行中summary无助手文本时自动补回进度，Work收放及已完成对话进入底部通过
- id: live-history-deployment-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/progressive-startup-20261118/deployment/deployment-result.json
  author: agent:jarvis
  title: 修复随组合版本cfa545a2部署正式8765，HTTP和HTTPS检查通过并保留后台通知和转发
- id: live-history-feedback-20261118
  resource: conversation://lifekernel/2026-11-18-yard-scroll-and-active-history
  author: human:tang-shaokun
  title: 反馈进入Yard对话偶尔停在顶部，以及运行中summary遗漏已完成文本而Work无法展开
- id: live-history-implementation-20261118
  resource: git://lifekernel/6c1ade4c/projects/codex-yard/src/native/conversation-history-renderer.ts
  author: agent:jarvis
  title: 普通进入定位最新内容，运行中补读最近一页并支持原生Work展开剩余过程
- id: live-history-validation-20261118
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-live-scroll-20261118/validation.json
  author: agent:jarvis
  title: 类型检查、249项测试、15项界面检查及屏蔽App安装后的真实CLI运行中重入验收
- id: silent-turn-recovery-production-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/current-client-services-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 长等待提示与轻量续接随当前客户端转发版本279ac963上线，正式资源使用v16
- id: silent-turn-recovery-implementation-20261117
  resource: git://lifekernel/e9ce639c/projects/codex-yard/src/native/turn-progress.ts
  author: agent:jarvis
  title: 按实际进展显示长等待与后端重试，复用停止操作并生成省略图片数据的续接草稿
- id: silent-turn-recovery-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/request-stall-recovery-20261117/turn-progress/result.json
  author: agent:jarvis
  title: 243项普通测试、固定界面的长等待与恢复操作，以及隔离CLI的历史与续聊验证
- id: silent-turn-recovery-diagnosis-20261117
  resource: file:///home/Shaokun.Tang/.codex/logs_2.sqlite
  author: agent:jarvis
  title: 当日只读核查模型HTTP超时与请求大小；原始运行日志不进入Git
- id: lazy-turn-history-online-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/lazy-history-20261117/online/online-result.json
  author: agent:jarvis
  title: 正式HTTPS两轮summary、原生Work按轮展开与重复展开缓存通过，保持现有组合部署
- id: large-file-upload-implementation-20261117
  resource: git://lifekernel/38a85eeb/projects/codex-yard/src/native/files.ts
  author: agent:jarvis
  title: 普通附件上限64 MiB，原始字节暂存和SSH二进制复制避开Base64消息限制
- id: large-file-upload-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/large-file-upload-20261117/evidence/result.json
  author: agent:jarvis
  title: 干净源码屏蔽App安装，240项测试与64 MiB本机和真实OpenSSH文件复制验收
- id: large-file-upload-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/large-file-upload-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 组合版本8f1cc11a更新正式服务，保留后端通知和转发，线上64 MiB上传下载校验通过
- id: lazy-turn-history-implementation-20261117
  resource: git://lifekernel/2d798316/projects/codex-yard/src/native/conversation-history-renderer.ts
  author: agent:jarvis
  title: 首屏两轮summary，复用原生Worked折叠组件按轮读取过程，资源版本v15
- id: lazy-turn-history-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/lazy-history-20261117/report.md
  author: agent:jarvis
  title: 干净源码导出的无App验收、240项测试、三轮full对照与真实CLI协议验证
- id: app-server-paginated-items-docs
  resource: https://learn.chatgpt.com/docs/app-server#list-thread-turns
  title: app-server的summary轮次投影和按turnId分页读取item协议
- id: browser-panel-cleanup-implementation-20261117
  resource: git://lifekernel/1e9798fe96193ceab4e188515870c74030855173/projects/codex-yard/src/native/new-tab-renderer.ts
  author: agent:jarvis
  title: 删除右栏Chrome模式栏，空白标签统一为新标签页并按网页状态显示地址栏
- id: browser-panel-cleanup-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-panel-cleanup-20261117/evidence/browser/result.json
  author: agent:jarvis
  title: 独立CLI的九组浏览器验收与240项测试通过
- id: browser-panel-cleanup-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/browser-panel-cleanup-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 组合版本上线，HTTP与HTTPS资源、后端、通知和转发核对通过
- id: file-paste-feedback-20261117
  resource: conversation://codex/01a1e75c-03a6-7f93-8edf-b20502c3a9ca
  author: human:tang-shaokun
  title: 反馈Yard普通文件似乎无法粘贴，图片可以粘贴
- id: file-paste-implementation-20261117
  resource: git://lifekernel/a3a70587/projects/codex-yard/src/native/file-attachment-renderer.ts
  author: agent:jarvis
  title: 浏览器文件上传后交回原附件管理器，保留原待处理状态、对话代次和SSH传输
- id: file-paste-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/file-paste-20261117/evidence/result.json
  author: agent:jarvis
  title: 无App安装环境下，两个独立真实CLI后端的文件粘贴、拖入、发送、失败和对话切换验收
- id: prompt-rail-source-20261117
  resource: git://lifekernel/a2d4017a/projects/codex-yard/vendor/codex-app/26.1013.40934/webview/assets/local-conversation-thread-a5549d2fbc3c.js
  author: agent:jarvis
  title: 固定客户端的导航目录、预览缓存与点击定位实现，结合app-initial及navigation-rail资源核对
- id: prompt-rail-capture-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/online-result.json
  author: agent:jarvis
  title: 已有正式HTTPS只读验收抓包，包含三轮full正文和每页上限一百轮的notLoaded目录请求
- id: client-web-implementation-20261117
  resource: git://lifekernel/a2d4017a/projects/codex-yard/src/browser-reuse/webview.tsx
  author: agent:jarvis
  title: 右栏默认由访问端iframe渲染，沿用原标签与地址栏，保留显式Chrome连接
- id: client-web-validation-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/client-web-20261117/evidence/
  author: agent:jarvis
  title: 隐藏桌面App后的真实CLI网页验收与双Chrome实例回归
- id: client-web-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/client-web-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 网页服务诊断异常后的恢复、新版资源核对及通知和转发保留
- id: pad-new-tab-request-20261117
  resource: conversation://codex/01a1e2fe-cee9-7aa1-979e-46e7a7470ea4
  author: human:tang-shaokun
  title: 参照最新版App源码同步右栏，排除Changes，并反馈Pad仍显示旧UI
- id: pad-new-tab-fix-20261117
  resource: git://lifekernel/aba757df/projects/codex-yard/src/native/new-tab-renderer.ts
  author: agent:jarvis
  title: 补齐空白右栏与浏览器新标签页适配，更新资源命名空间为v11
- id: pad-new-tab-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/new-tab-pad-20261117/deployment/deployment-result.json
  author: agent:jarvis
  title: 正式服务切换与后端、通知订阅和现有转发保留记录
- id: history-latency-request-20261116
  resource: conversation://codex/01a1e451-31e7-7163-8674-c6c7ca031ec9
  author: human:tang-shaokun
  title: 反馈会话历史加载慢，同意修复与部署，并明确本次优化必须完全保持原UI
- id: history-loading-implementation-20261116
  resource: git://lifekernel/ff00383f/projects/codex-yard/src/native/conversation-history-renderer.ts
  author: agent:jarvis
  title: 保持原过程组件与展开方式，优先读取最近三轮完整历史
- id: history-loading-validation-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-history-20261116/native-ui-20261117/
  author: agent:jarvis
  title: 原UI的请求阻塞对照、同页切换、翻页和过程展开，以及无App环境的真实CLI续聊验收
- id: history-loading-deployment-20261117
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/deployment-result.json
  author: agent:jarvis
  title: 本人授权后的正式部署、原UI恢复与后端、通知订阅和转发保留检查
- id: history-latency-diagnosis-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/history-latency-20261116/report.md
  author: agent:jarvis
  title: 本机独立浏览器的启动请求与历史分页耗时诊断，尚未修改产品代码
- id: html-preview-request-20261116
  resource: conversation://codex/01a1e43a-a774-7740-89b4-244cfa4bd953
  author: human:tang-shaokun
  title: 反馈完整可视化链接拒绝连接及gallery.html预览超过大小限制，要求一并修复
- id: html-preview-implementation-20261116
  resource: git://lifekernel/79a1c073/projects/codex-yard/src/native/local-html-preview.ts
  author: agent:jarvis
  title: 本机HTML链接通过Yard读取，并将HTML文件预览上限统一到64MiB
- id: html-preview-validation-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/html-preview-20261116/ui-result.json
  author: agent:jarvis
  title: 屏蔽桌面App后以独立CLI和真实22MB聚类页验收两种入口及页面交互
- id: html-preview-https-implementation-20261116
  resource: git://lifekernel/2bad450d/projects/codex-yard/src/native/server.ts
  author: agent:jarvis
  title: 正式HTTPS请求使用明确父地址，本机请求保留原同源规则
- id: html-preview-deployment-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/html-preview-20261116/deployment-https/deployment-result.json
  author: agent:jarvis
  title: 本人授权更新后的正式部署、完整HTML字节及转发恢复记录
- id: markdown-images-request-20261116
  resource: conversation://codex/01a1e347-3fb1-74d2-904d-a8f53d2e2e22
  author: human:tang-shaokun
  title: 截图反馈Yard无法渲染Markdown引用图片
- id: markdown-images-implementation-20261116
  resource: git://lifekernel/2c62ac32/projects/codex-yard/src/native/file-preview-renderer.ts
  author: agent:jarvis
  title: Markdown图片接入Yard文件传输并保留所选主机
- id: markdown-images-validation-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-images-20261116/
  author: agent:jarvis
  title: 隐藏桌面App后的本机与SSH路由夹具验收，以及原文24张PNG逐图检查
- id: markdown-images-deployment-20261116
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/markdown-images-20261116/deployment/
  author: agent:jarvis
  title: 本人授权更新后的正式部署与原文27张PNG在线验收
- id: original-record-1
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/agent-task-workbench.md
  author: project:lifekernel
- id: document-preview-request-20261115
  resource: conversation://codex/01a1de68-26bd-7263-b50e-5be267878179
  author: human:tang-shaokun
  title: 反馈Yard无法预览Word，并要求排查PDF、Office、HTML与Markdown
- id: document-preview-implementation-20261115
  resource: git://lifekernel/1708d280/projects/codex-yard/README.md
  author: agent:jarvis
  title: 大文档HTTP读取与HTML原生文件标签适配
- id: document-preview-validation-20261115
  resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/file-previews-20261115/
  author: agent:jarvis
  title: 隐藏桌面App后的独立CLI与浏览器验收、截图及测试结果
---

# Codex Yard 11月交互与宿主修复

## 首发后立即切换（2026-11-29）

本人反馈，新建对话发出首条消息后马上切走，偶尔找不到该对话。旧 React 工作区收到创建回执时会再次检查用户是否还在新建页；切走后，Yard 跳过 `turn/start`，后端只留下侧栏不展示的空预热对话。隔离回归扣住创建回执，切到旧对话后再放行，复现了首条消息未发出的时序。[^new-chat-switch-feedback-20261129]

修复 `94fe4d71` 已合入本地 `main`。发送使用点击时选定的项目，切换页面只改变是否自动打开新对话。确认成功后侧栏显示新对话；后端明确拒绝时提示失败并保留草稿。Chromium 里 4 项隔离回归通过；真实 CLI `0.169.1` 与本机测试模型通过 3 项，三条首发各到模型一次，刷新可读。正式 ThinkPad 8765 未更新。[修复前回执](../../../projects/codex-yard/.local/new-chat-send-race/baseline/result.json) · [浏览器回归](../../../projects/codex-yard/.local/new-chat-send-race/fixture/result.json) · [真实 CLI 回归](../../../projects/codex-yard/.local/new-chat-send-race/cli/result.json)

[^new-chat-switch-feedback-20261129]: [本次用户反馈](conversation://codex/01a22792-c07e-7f61-a21c-990564a155de)。

## 长文本粘贴与Side chats标题（2026-11-22，已部署8765）

本人要求接入原版App的长文本粘贴卡片，复用Yard上传及SSH通道，补齐预览、移回输入框和草稿恢复，并保留粘贴内容作为用户请求的标记。源码提交为`961b784e`、`0c3d6a9e`和`e447a1e0`，通过`413ec373`合入本地`main`。本人随后要求“更新”，正式8765于11月22日21:58（北京时间）最终运行`8a7e25e8`，包含新建对话草稿恢复补修。

React编辑器以JavaScript字符串长度5,000为阈值接管纯文本粘贴，生成`Pasted text.txt`并走既有`useComposerAttachments()`、`stageComposerFile()`和本机HTTP/SSH通道。卡片显示预览与字符数，支持下载、移除、失败重试；25,000字符以内可完整移回输入框，追加到已有短请求后并保留换行及撤销。上传完成的卡片及短请求可在刷新后恢复；上传、恢复读取和会话切换均检查当前归属，迟到结果不会写入其他草稿，读取失败保留原卡片与请求。

发送时用`# Files pasted by the user:`保留粘贴身份，纯粘贴附加`Pasted text contains the user's request.`；普通文档、粘贴和用户短请求可以同时发送。协议提交文件路径，文件全文由目标执行主机读取，历史展示、编辑、队列及Windows工具交接保留粘贴身份。原版阈值与序列化取自固定资源`26.1013.40934`的静态代码；此前隔离试验曾确认旧React入口将4,999、5,000和6,000字符全部直接插入编辑器，本轮已补上缺失处理。

Side chats创建时的命名指令同时覆盖固定参考界面与当前React工作区，复用同一段指令。本人确认的子对话和主对话标题约定见[标题插件记录](/semantic/entities/projects/codex-task-title-organizer.md#当前标题格式与本机部署2026-11-22)。子对话继续复用常驻改名工具，父子关系、父标题和关闭后任务生命周期保持原有机制。

屏蔽`/usr/lib/chatgpt`和`/opt`中的桌面App后，构建、类型检查及494项测试通过。独立CLI`0.169.1`、本机脚本Responses提供方、Chromium及临时真实OpenSSH服务通过9项长文本检查，覆盖阈值、UTF-8与换行、刷新、失败重试、纯粘贴及混合发送、移回失败、迟到结果和390px布局。当前React界面另通过9项Side chats检查：三次模型工具调用只改当前子对话，父标题保持原样，关闭重开、嵌套子对话后台完成及Yard/App Server重启后均可恢复。两组页面异常均为0，未调用个人模型账户。证据保存在`projects/codex-yard/.local/long-text-paste-20261122/`；固定旧界面的完整页面验收仍需其匿名功能配置快照，本轮运行验收使用当前React工作区。回退按上述主题提交恢复代码，数据格式继续使用现有附件与草稿存储。

首次发布`413ec373`后，线上新建对话页复验发现刷新后卡片未恢复：文件及短请求仍在浏览器草稿中，但首页异步载入已选项目时清空了附件上下文，原恢复逻辑只在编辑器挂载时执行。补修`8a7e25e8`将附件恢复独立出来，等待目标项目就绪，并随附件归属变化同步。新增“已选项目的新建对话刷新”回归后，屏蔽App目录的真实CLI与临时OpenSSH共10项长文本界面检查通过，类型检查及494项测试再次通过。

修复版从固定提交导出并在App目录不可见时独立构建，持既有部署锁串行更新。正式HTTP和Tailscale HTTPS首页及四个发布资源均为200，资源与构建逐字节一致；独立浏览器在1280px HTTP和390px HTTPS实测5,000字符卡片、预览与字符数、完整下载、短请求保留、刷新恢复及移回全文全部通过，页面异常为0，未创建对话或发送模型请求。共享daemon2220244及CLI`0.169.1`、原数据目录、通知密钥与两台设备设置、主机登记及原运行转发均保留；四项ACTIVE定时任务和全部20条历史前后逐项一致。正式网页进程718459，运行源码为上述证据目录的`deployment/refresh-release/next-source/`，须在服务使用期间保留；当前版本以模块`.local/deployment.json`为准。

## 日程、设置和插件迁入React工作区（2026-11-21）

本人反馈点击新增的Scheduled入口会刷新页面，随后要求设置等页面统一到新版。此前会话区已使用React源码，Scheduled、Settings、Plugins和Skills路由仍跳回固定旧渲染器。提交`369c3a46`将四类页面接入同一React工作区，侧栏、命令搜索、Ctrl/Cmd+,、前进和后退均使用应用内导航。切换页面时保留原聊天DOM、草稿、流式会话和终端，返回原会话继续复用；直接打开页面也使用新版入口。宠物独立小窗继续复用固定原版资源。[^workspace-pages-react-20261121]

设置保留15个分类，接入原有外观偏好、输入行为、通知、模型供应商、配置读写、用户指令、归档恢复、SSH登记、Chrome配对、Pets、插件、MCP和Hooks接口。外观修改即时作用于工作区，并可跨窗口同步。Git、Environments和Worktrees按Yard实际能力展示项目路径及配置文件入口，明确自动创建或清理工作树、桌面Git发布尚未接入。插件页面支持市场登记、搜索、安装、详情、启停和卸载，技能支持查看和启停；日程保留任务编辑、暂停、立即执行、运行记录、会话跳转和结果不明时的核查解除。

干净导出最终源码并屏蔽`/usr/lib/chatgpt`和`/opt`后，类型检查和448项测试通过。八项页面检查覆盖设置保存及后端拒绝、15类页面单文档切换、SSH登记、插件和技能操作、终端及草稿保留、直接刷新恢复和手机布局。实际CLI`0.169.1`配合临时配置及本机脚本模型提供方通过七项日程检查，并通过十项插件生命周期检查；插件验证未发出模型请求。普通页面切换未加载固定旧渲染器JS，页面异常为0。手机截图复查发现的顶部按钮遮挡也已修正并加入界面断言。[^workspace-pages-validation-20261121]

11月21日12:38（北京时间），正式8765从`26a56964`切换至`369c3a46`，网页进程284300，运行源码为上述私人证据目录的`deployment/next-source/`。本次在钢琴键导航的线上复验结束后，持共享锁串行更新；共享CLI daemon2220244及`0.169.1`版本、原数据目录、通知配置和主机登记保留。HTTP与Tailscale HTTPS的首页和关键资源均通过核对；正式页面再次确认日程、15个设置分类、插件和技能使用同一文档，未加载旧渲染器JS，页面异常为0。四项任务继续为ACTIVE，任务定义与全部19条历史逐项比较一致；本轮未手动触发真实任务。部署和线上证据均在上述目录的`deployment/`，运行版本以模块`.local/deployment.json`为准。[^workspace-pages-deployment-20261121]

## Pad 6 输入、通知跳转与运行圆圈（2026-11-21，已部署8765）

本人反馈Pad 6的Yard输入法只能换行，并提供横屏截图：键盘顶部截住了输入框底部工具栏。通过已有SSH与DroidBridge只读检查，确认当前默认输入法为豆包，浏览器为Android Chrome 157。诊断时正式8765为`6948a2c3`，启用自有React工作区。[^pad6-input-feedback-20261121][^pad6-input-diagnosis-20261121]

键盘避让的缺口在工作区入口：旧`src/native/browser-entry.ts`会调用`installMobileInput()`，根据`VisualViewport`更新可视高度；新`src/workspace/entry.tsx`没有接入该调用。正式页面保留了依赖`data-workbench-mobile-viewport`的样式，但实际`/workbench-entry.js`不含对应属性与高度变量的更新逻辑，工作区仍使用`100svh`，键盘弹出后输入区无法完整跟随剩余可视区域。[^pad6-input-diagnosis-20261121]

发送方面，`src/workspace/composer.tsx`使用多行`contenteditable`编辑器，缺少`enterkeyhint="send"`，提交只监听React的`onKeyDownCapture`。修复接入既有移动适配，声明软键盘发送动作，并把Enter提交接到ProseMirror的按键处理，覆盖Android通过DOM变更生成的Enter；中文组合输入保留选词语义，Shift+Enter继续换行。[^pad6-input-diagnosis-20261121][^mobile-notification-repair-20261121]

本人随后要求修改并部署，并反馈通知无法跳转、点开对话后进行中的圆圈消失，还要求复查后端状态归属与左侧排序。通知点击已由宿主接收并确认，但新React入口漏发路由就绪信号，导致待跳转目标留在宿主队列；现已在安装导航监听后通知宿主，覆盖页面启动前收到的点击，并保留切换前的草稿。圆圈消失来自侧栏在hover或focus时隐藏运行图标的CSS，触屏会保留该状态；已移除隐藏规则，等待输入时也保留运行圆圈和提示。状态与排序复核见[后端状态归属](/semantic/entities/projects/codex-yard/thread-state-ownership.md#react工作区接线复核2026-11-21)。[^pad6-input-feedback-20261121][^mobile-notification-repair-20261121]

源码修复提交`c7825d6a`，通过`eb62a8ae`合入本地main。首轮上线后，真实Pad 6的豆包键盘已显示“发送”；工具栏仍有遮挡，临时诊断页确认浏览器报告32px底部安全区。追加修复`bd0e87c6`将该安全区从可视高度中扣除，并让根节点与应用缩放后的框架使用同一高度。隔离验收在修复前复现工具栏越界，修复后通过。临时诊断服务已停止。[^mobile-notification-repair-20261121][^mobile-safe-area-repair-20261121][^chrome-edge-to-edge-safe-area]

最终类型检查和436项测试通过；屏蔽桌面App与个人Codex配置后，七项移动通知检查覆盖启动前点击、同页跳转和草稿保留、可视区域与底部安全区避让、Android DOM Enter与组合输入、运行圆圈和跨页排序。真实CLI `0.169.1`另通过六项双页面状态同步检查；13项追发与消息编辑回归通过，页面异常为0。真实Pad6已显示“发送”，最终版本下浮动键盘和输入框底部按钮可见；全幅键盘避让尚未完成最终真机验收。未发送真实测试消息，发送与组合输入行为的自动验收使用隔离页面。[^mobile-notification-validation-20261121][^mobile-safe-area-repair-20261121][^pad6-live-validation-20261121]

正式8765最终更新为`43f018e0`，包含此前已合入的定时任务修复。固定源码在桌面App与个人配置不可见时独立构建，HTTP与HTTPS的主页及四个发布资源检查通过。共享daemon2220244与CLI `0.169.1`保留，通知密钥、订阅与偏好核对一致，原运行中的一条转发恢复，8764继续关闭。本轮未向公开仓库推送。[^mobile-notification-deployment-20261121]

## 新轮消息与Thinking顺序（2026-11-21，已部署8765）

本人截图中，上一轮回复下方先显示 `Thinking`，新发出的用户消息被排在其后。隔离界面通过先发送空的 `turn/started`、暂缓请求回复和历史回读，复现了相同顺序：乐观消息原来总是追加到当前轮次列表末尾，晚到的新轮次通知会占据它前面的位置。[^thinking-order-feedback-20261121][^thinking-order-validation-20261121]

修复 `fab9199b` 在发送时保存上一轮的位置，让普通发送和图片编辑的乐观消息保持在该轮之后、随后到达的处理状态之前。正式用户消息仍按客户端消息ID接替临时消息；追发继续按当前活动项定位。源码已合入本地 `main`。[^thinking-order-implementation-20261121]

类型检查及432项普通测试通过。屏蔽桌面App安装目录后，13项浏览器回归覆盖通知先到、回执先于请求回复、确认去重、追发位置、刷新、队列和拒绝后草稿恢复；页面错误为0。另以隔离的真实CLI `0.169.1` 和本机脚本提供方完成编辑器发送、用户消息在Thinking上方、最终回复及刷新后无重复消息四项检查，未调用个人模型账户。修复前后截图与报告保存在验证目录。[^thinking-order-validation-20261121]

本人随后明确要求“更新”。11月21日10:18，正式8765从 `6948a2c3` 更新至 `fab9199b`：固定源码在桌面App安装目录不可用时独立构建，HTTP与HTTPS的页面和脚本、样式资源均通过检查；共享Codex后端进程保持运行，通知订阅与原本运行中的一条转发保留，8764继续关闭。正式HTTPS页面只读验收确认本对话用户消息显示一次且位于本轮活动之前，刷新后仍无重复，页面错误为0。本轮未向公开仓库推送。[^thinking-order-deployment-20261121]

## React 工作区对齐（2026-11-21，已部署8765）

本人要求优先完整对齐原版功能和UI，性能随后处理，Changes暂缓。本批反馈覆盖追发位置与乐观发送、Ctrl+Enter、异步问题、标签栏、Goal与用量、设置跳转、左栏拖动及对话滚动条；最后要求Summary各组可收起，超过3项默认收起，展开最多半屏并在组内滚动。[^react-parity-feedback-20261121]

当前实现按固定原版 `26.1013.40934` 的代码、样式与协议核对，源码合入 `20c57a25`：

- Summary的Sources、Side chats与Subagents使用同一开合组件。未手动操作时，3项以内展开，超过3项自动收起；手动选择在后续数量、标题和运行状态更新中保留。展开内容限高半个可视屏幕，超出组内滚动；Sources箭头沿用原版SVG、尺寸与间距，保留新增和View all入口。
- 发送时先记录消息ID与当前活动位置、清空输入并显示本地气泡，再等待身份、恢复会话和发送回执；服务端记录按同一ID接替且去重。追发穿插在发送时的工作过程，刷新后保持顺序；明确失败时恢复原内容并保留新草稿，结果不明时保留待确认状态。Ctrl/Cmd+Enter双向切换Steer与Queue，队列保持在正文之外。
- 异步问题继续使用原版复合问题ID与回答信封，支持多题、自由输入、跳过、重开、修改与失败恢复。工具标签恢复原版图标、内部关闭按钮、238像素宽度、紧邻新增按钮，以及按住Ctrl/Meta后显示的快捷键提示。无Markdown标记的空行也正确分段。
- 左栏支持240—520像素拖动、方向键调整、双击恢复340像素并保存宽度，调整时保留编辑器实例。对话滚动容器铺满面板，正文单独保持居中宽度，滚动条跟随与右栏的分割线。
- 设置使用正确的渲染器入口，普通导航和浏览器前进后退均可切换，无需手动刷新。Goal接入真实读取、设置、清除与状态通知，支持六种状态、右栏富文本编辑、草稿保留及长目标附件。上下文用量按最近请求占用计算，遵守既有显示开关；账户额度按真实返回显示并在打开资料菜单时刷新。[^react-parity-implementation-20261121]

干净固定源码通过类型检查与414项普通测试；隔离浏览器通过Summary阈值、手动状态保持、半屏滚动与窄屏、发送前置显示和确认去重、时间线刷新、快捷键与异步问题、侧栏拖动与草稿、Goal与真实协议额度、设置导航及前进后退检查，页面异常为0。正式HTTPS只读检查通过Goal与输入区显示、当前9个Side chats默认收起及展开限高、设置进入与返回；未发送真实消息或修改真实Goal。线上本次未显示账户额度组，额度与上下文显示条件在隔离协议夹具中验证。[^react-parity-validation-20261121]

11月21日00:09（UTC+8），正式8765部署 `20c57a25`，网页进程4176360，共享daemon2220244与CLI `0.169.1`保留；通知、五个主机登记、调度器以及两条原运行中的转发均保留。HTTP与Tailscale HTTPS入口JS、CSS及宿主脚本返回200且与固定源码产物一致；旧8764已关闭。运行源码位于证据目录的 `next-source/`，不得当作临时验收文件清理。此前 `926de75d` 于11月20日只部署预览8764，本次成果已进入正式8765。[^react-parity-deployment-20261121][^react-follow-up-validation-20261120]

公开仓库 `Krual-T/codex-yard` 的main随后正常快进到 `616093d7`，新增41份文件变化，目录树与这批Yard模块完全一致，未导入LifeKernel历史、Wiki、配置或运行数据。[GitHub CI](https://github.com/Krual-T/codex-yard/actions/runs/44770104472)通过。后续图片编辑交付见下文。[^react-parity-publication-20261121]

### 生成图片编辑与Canvas（2026-11-21，已部署8765）

沿用原版 `26.1013.40934` 的组件、样式和协议证据，补齐生成图片的单图与Canvas视图切换、跨轮图片汇总、缩略图、多选、下载、缩放、点击评论、移除区域及撤销重做、去背景和五档宽高比。图片编辑继续使用原对话的编辑器实例，布局移动保留普通草稿、附件和编辑历史；评论按图片顺序和归一化坐标提交，移除区域提交原尺寸黑白蒙版。生成图附件直接进入图片输入，普通文件继续走既有附件协议。[^image-editor-implementation-20261121]

空闲时图片编辑沿用 `turn/start` 的 `image_edit` 标记；运行中沿用既有Steer或Queue，不额外中断当前轮次。复用乐观发送和消息ID去重，上传与明确发送失败保留可恢复内容；回执不明时保留待确认状态并等待正式事件接替。打开面板后持续读取当前历史与实时流，修复了结果写入历史后仍显示旧加载占位的问题，新生成图片可在同一图片条目中接替占位。[^image-editor-implementation-20261121]

固定源码合入 `b165e479`，从干净模块导出并屏蔽 `/usr/lib/chatgpt`、`/opt` 后，通过类型检查、420项普通测试和13组隔离图片编辑交互。交互检查覆盖评论与实际提交顺序、蒙版字节、草稿与编辑器保留、Steer/Queue、上传与发送拒绝、回执不明、实时生成交接及上传期间切换会话，页面异常为0；此前普通图片展示与12组追发回归也通过。图片交互使用隔离协议后端，没有调用真实模型生成图片，SSH图片编辑路径尚未验证。正式HTTPS只读复核通过Goal、输入区、侧栏拖动入口、9个Side chats默认收起与展开限高、设置进入与返回，未发送真实消息或修改Goal。[^image-editor-validation-20261121]

11月21日01:47（UTC+8），正式8765部署 `b165e479`，网页进程11890，运行目录为本批证据下的 `next-source/`。共享daemon2220244、CLI `0.169.1`、五个主机登记、通知和调度器保留，两条原运行中的转发恢复，8764继续关闭；HTTP及正式HTTPS的入口与三个发布资源均检查通过。独立GitHub main已快进到 `4a990c93`，19份文件变化，目录树与固定Yard模块相同，未导入LifeKernel内容，[CI](https://github.com/Krual-T/codex-yard/actions/runs/44786464872)通过。[^image-editor-deployment-20261121][^image-editor-publication-20261121]

上述初版遗留的图片首次使用引导、上下文菜单、缩略轨道滚轮交互及SSH图片编辑验证，已在下批完成。Changes继续暂缓；本批按本人明确范围收尾。

### 异步提问与图片交互收尾（2026-11-21，已部署8765）

本人反馈异步问题按钮无反应、“其他”输入删除首字时清空全文，以及提交后引用式问答显示与原版不符；指定连同图片右键菜单、首次引导、缩略图滚轮切换和SSH传输异常验收一起完成，完成后结束本批，不再开启目标模式。[^parity-final-feedback-20261121]

异步问题已将自由输入与选中选项分别保存，修复删除后恰好与选项文字相同时输入区被清空的问题；中文输入法组合期间的Enter保持编辑。选项点击在180毫秒反馈等待中遇到轮次结束仍会提交，失败保留多题草稿并可重试，重复点击只提交一次。已结束的问题可从历史重开，保留原版问题复合ID和回答信封，按当前对话状态启动新轮或追发。回复按原版放入普通用户气泡，每组上方显示灰色单行问题，下方显示答案，恢复省略、行距和组间距。[^parity-final-implementation-20261121]

图片菜单接入单图、Canvas和缩略图，沿用原版样式、操作顺序及宿主支持条件；新标签预览保留图片所属主机，支持复制地址、复制图片、添加到对话及下载。首次使用引导按原版触发与持久化，关闭面板后仍可再次看到未处理的引导。缩略图轨道支持累计滚轮滚动量、行/页滚动单位和方向键，保持边界、选中位置与动画；未保存评论会阻止切图，原编辑器、草稿和附件保留。[^parity-final-implementation-20261121]

干净模块屏蔽 `/usr/lib/chatgpt` 与 `/opt` 后通过类型检查；合入同期main的独立工具与共享后端文档后，最终430项普通测试全通过。另通过7组异步问题、16组图片编辑、9组SSH图片编辑及12组追发交互检查，页面异常为0。SSH验收使用临时密钥、独立OpenSSH服务和实际SSH文件命令，覆盖同名不同内容的本机/远程图片、下载、图片与蒙版上传、Steer/Queue、上传和发送失败、同会话ID跨主机切换以及远程侧对话状态隔离。消息后端使用两个隔离协议夹具，未调用真实模型生成图片，未修改个人SSH配置，验收资源已清理。固定原版UI为 `26.1013.40934`，正式CLI为 `0.169.1`。[^parity-final-validation-20261121]

正式8765更新至 `6948a2c3`，网页进程54548，共享daemon2220244及五个主机登记保持，通知设备数量和调度器核对正常。首次部署脚本等待旧进程退出超过45秒；旧网页随后自然退出，已使用原环境文件和固定数据目录启动目标版本，恢复原先仍在运行的一条转发。另一条转发在部署前已报错，重启后为停止状态。HTTP与正式HTTPS的入口、JS、CSS及宿主脚本均返回200并与固定源码产物一致，8764继续关闭。正式HTTPS只读复核通过对话输入、左栏拖动入口、Summary默认收起与半屏滚动、设置进入与返回；未发送真实消息或修改Goal。运行源码保存在本批证据目录的 `next-source/`，不得作为临时验收目录清理。[^parity-final-deployment-20261121]

独立GitHub main已正常快进到 `c2bd0d75`，同步38份Yard文件变化，含同期main已合入的独立工具和共享后端文档。公开提交目录树与已验收模块完全一致，未导入LifeKernel历史、Wiki、个人配置或运行数据。[GitHub CI](https://github.com/Krual-T/codex-yard/actions/runs/44800113899)的依赖安装、类型检查与普通测试全部通过。[^parity-final-publication-20261121]

[^parity-final-feedback-20261121]: 本人当前会话最后一次指定的修复与收尾范围。
[^parity-final-implementation-20261121]: 两个主题提交为 `6afaf53d` 与 `8ff78a1b`，通过普通merge同步main后以 `6948a2c3` 验收并交付。
[^parity-final-validation-20261121]: 私人证据目录中的 `checks.json`、各阶段日志及 `next-source/.local/workspace-async-questions/`、`workspace-image-editor/`、`workspace-image-editor-ssh/`、`workspace-follow-ups/` 报告和截图。
[^parity-final-deployment-20261121]: 私人目录中的 `deployment-result.json`、`occupancy-snapshot.json`、转发前后快照、`recovery-launch.json` 及 `live-readonly-result.json`，保留首次退出超时与后续恢复记录。
[^parity-final-publication-20261121]: 私人目录中的 `publication-prepared.json` 保存固定来源、公开提交及目录树一致性结果。

## Hooks 审批入口点击无反应（2026-11-19，已上线）

本人反馈输入框旁的 `Review hooks · 3 need approval` 图标点击后完全无反应；刷新页面后，三项待审批提示消失。同期只读查询正式8765与独立8766，当前LifeKernel目录的4项Hooks均已信任，待审批数为0。本次确认旧页面保留了过期的审批提示。[^hooks-review-feedback-20261119][^hooks-review-diagnostic-20261119]

排查还复现了一条会让该入口无反应的资源加载路径：正式8765当前提供v39资源，v37、v38下的同名审批弹窗均返回404。固定界面 `26.1013.40934` 配合临时协议夹具时，正常入口可以打开包含3项Hooks的原版弹窗；将该弹窗的动态导入指向v38，点击后弹窗数为0，触发 `vite:preloadError`；恢复当前资源并刷新后，弹窗数为1。页面异常事件为0，加载失败留在控制台。用户原标签页的实际资源请求未采集，旧资源失败作为独立复现路径保留。[^hooks-review-diagnostic-20261119]

首次排查通过刷新恢复使用，未修改Hooks信任配置、Yard源码或共享服务。正常点击该入口会打开原版Hooks审批窗口，可查看详情、允许选中项、允许全部或暂不处理；打开窗口本身不会批准任何Hook。

后续修复 `f2c8c088` 在Yard入口监听原版资源加载器的 `vite:preloadError`，复用原生提示组件，显示“页面组件加载失败”和“刷新页面”按钮。提示保持显示，用户决定何时刷新；原版审批窗口与审批写入沿用现有流程。隔离的真实CLI `0.169.1` 配合固定界面 `26.1013.40934`，已验证正常打开与关闭不批准、弹窗资源实际404时出现提示、等待期间保留草稿与审批状态，以及点击刷新后保留草稿、恢复窗口、允许全部后信任状态持久化。[^hooks-review-recovery-20261119][^hooks-review-recovery-validation-20261119]

合并同期main的项目移除修复后，固定源码 `005d3d82` 在屏蔽桌面App安装与个人Codex配置的源码导出目录中，通过类型检查、353项普通测试和上述真实CLI浏览器验收，页面异常为0。[^hooks-review-recovery-validation-20261119]

2026-11-19 14:25（UTC+8），本人明确要求部署后，正式8765更新至已验收固定源码 `005d3d82`，网页进程3365214，资源v39。HTTP与Tailscale HTTPS的28项资源检查通过，包含Hooks按钮、审批弹窗和新增恢复入口。共享Codex daemon2220244与CLI `0.169.1`保持运行，调度器正常，通知密钥、订阅与偏好核对一致，两条原运行中的转发均已恢复。现有标签页刷新后加载新增的错误提示逻辑；已信任全部Hooks时，待审批入口隐藏。[^hooks-review-deployment-20261119]

部署后使用正式HTTPS返回的脚本和静态资源，配合隔离的真实CLI `0.169.1`与本机脚本模型提供方，通过正常打开不批准、加载失败时提示且保留草稿、点击刷新恢复弹窗及批准结果持久化三组浏览器检查，页面异常为0。桌面App安装和个人Codex配置均被屏蔽，审批只修改临时后端。首次通过浏览器代理转发资源的验收停在启动加载阶段；改为Node读取资源正文后交给隔离页面，三组检查通过，首次失败现场与最终结果均保留。[^hooks-review-online-20261119]

## 发送后用户气泡延迟（2026-11-18，已上线）

本人反馈发送后消息要过一会儿才进入对话，并明确延迟的是自己发出的消息气泡。[^send-bubble-feedback-20261118]

以当时正式部署源码 `9242ec6c`、固定界面 `26.1013.40934`、临时数据与协议夹具进行隔离复验，屏蔽桌面App安装目录。单轮观测中，已有对话从Enter到气泡出现为875毫秒，新对话为487毫秒；两者均在发送回执之前显示。将已有对话的 `thread/resume` 回执扣住1551毫秒时，等待期间未出现气泡；释放后，气泡在发送后2481毫秒出现，`turn/start` 回执仍保持暂停。发送期间也观测到浏览器主线程长任务。上述数字对应本机合成场景，用户设备上的具体耗时需另行测量。[^send-bubble-validation-20261118]

固定界面原有的乐观显示位于会话恢复与发送准备之后。本人随后要求修复；代码 `7969c4e6` 将已有对话的本地显示提前到异步准备之前，复用原生用户消息组件，立即显示用户输入的原文，气泡下方附“正在发送…”状态。消息按主机和会话隔离，准备、原生乐观轮次与服务端确认沿用同一个消息ID，交接时保留一条气泡。发送、权限及配置准备继续走原路径；明确失败后保留原生恢复内容和重试入口，切换对话时清理准备气泡并沿用草稿恢复。固定上游资源保持原样，资源命名空间最终更新为v21，避免与同期未读状态适配的v20缓存重合。[^send-bubble-fix-20261118]

类型检查与合并同期改动后的267项普通测试通过。干净源码导出后屏蔽 `/usr/lib/chatgpt` 与 `/opt`，隔离界面验证普通发送、扣住会话恢复、扣住配置读取、等待期间切换及明确失败后重试；气泡在等待解除前已显示，覆盖回执与流式确认交接、刷新后不重复显示，页面异常为0。真实CLI `0.164.0` 配合本机脚本提供方，验证已有对话发送及流式回复，气泡约210毫秒出现；固定UI为 `26.1013.40934`。数字对应本机隔离场景。[^send-bubble-fix-validation-20261118][^send-bubble-cli-validation-20261118]

本人随后要求“重新部署去吧”。2026-11-18 03:28（UTC+8），正式8765更新至固定源码 `6cbbd7b2`，网页进程1928068，资源命名空间v21。部署沿用固定数据目录，共享Codex daemon1870678保持原启动标识，CLI `0.164.0` 与调度器正常；两台设备的通知订阅、偏好与推送密钥核对一致，两条原本停止的转发规则保持停止。HTTP与Tailscale HTTPS的入口及20项资源检查通过，包含准备消息状态、提交入口和原生气泡组件的适配。刷新Yard即可加载本次修复。[^send-bubble-deployment-20261118]

正式HTTPS的临时会话中，从Enter到消息原文气泡出现为58毫秒，页面异常为0；服务端核对只有一条用户消息，验收轮次已中断并归档。线上脚本拦截提交的断言失败，测试消息实际进入模型；后续通过app-server读取临时会话，另行核对消息数量与清理状态，原始失败记录与核验结果均保留。[^send-bubble-online-20261118]

本人随后提供截图，指出Thinking先出现、消息气泡排在其后，并补充队列消息也提前出现“正在发送”气泡。原修复将准备气泡附加在整个对话列表之后；原生运行中轮次里的Thinking因此可能排到它前面。准备入口也没有区分运行中跟进与普通发送。此前验收覆盖出现耗时和重复消息，遗漏了这两项顺序与队列行为。[^send-bubble-feedback-20261118]

后续修复 `5e476d5a` 把准备气泡纳入原消息列表，放在正在运行的轮次之前；原文仍立即显示，状态附在下方，交接后保留单条消息。运行中跟进及显式排队提交沿用原生路径，不创建准备气泡；排队内容保留在队列区域。资源命名空间更新为v23。相同界面夹具在旧版源码中复现了“Thinking先于用户消息”的现象，顺序断言失败，修复后通过。[^send-bubble-order-fix-20261118][^send-bubble-order-baseline-20261118]

合并同期空白预热对话隐藏修复后，类型检查与332项普通测试通过。屏蔽桌面App及个人配置的干净源码中，七项界面检查通过，覆盖会话与配置等待、失败重试、切换取消、服务端提前广播运行中轮次、队列接收回执持续等待，以及确认与刷新后不重复。发送原文在本机合成场景中约24—62毫秒出现；提前Thinking场景约39毫秒出现原文，约162毫秒出现Thinking，顺序错误和页面异常均为0；队列等待全过程未出现正文发送气泡。独立CLI `0.169.1` 配合本机脚本提供方的发送、历史展开、流式回复及运行中重入也通过，原文气泡约194毫秒出现。固定UI仍为 `26.1013.40934`。[^send-bubble-order-validation-20261118][^send-bubble-order-cli-20261118]

沿用本人既有“重新部署去吧”的授权，2026-11-18 10:09（UTC+8），正式8765切换至已验证固定源码 `4d73d0ec`，网页进程2164542，资源命名空间v23。HTTP与Tailscale HTTPS的22项资源检查通过，包含消息列表顺序适配与队列排除条件。共享daemon1870678保持原启动标识，生产CLI继续为 `0.164.0`；调度器正常，两台设备的通知密钥、订阅与偏好核对一致，两条转发规则继续保持停止。刷新页面后加载新版。[^send-bubble-order-deployment-20261118]

本人随后要求删除气泡下方的“正在发送…”附带状态。修改 `0864987c` 移除准备气泡的 `messageStatus` 参数，立即显示的气泡只呈现用户原文；消息顺序、确认交接和队列路径沿用既有实现。资源命名空间更新为v24。[^send-bubble-label-removal-20261118]

类型检查及332项普通测试通过；干净源码屏蔽桌面App及个人配置后，七项发送界面和六项真实CLI验证通过，页面异常为0。准备阶段截图确认气泡下方没有附带状态，实际测试CLI为 `0.169.1`。2026-11-18 10:38（UTC+8），正式8765更新至 `0864987c`，网页进程2195676，HTTP和Tailscale HTTPS的22项资源检查通过。共享daemon1870678及生产CLI `0.164.0` 保持原值，通知密钥、订阅与偏好保留；切换前正在运行的小新“蓝藻标注”转发已恢复，另一条规则继续保持停止。刷新页面加载v24资源。[^send-bubble-label-validation-20261118][^send-bubble-label-deployment-20261118]

本人随后截图反馈：原文气泡已显示，输入框仍残留刚发送的文字。此前修复只提前了气泡，清空仍在原生发送准备之后。修复 `c453554a` 在点击发送时保存原始文字、富文本文档及提及信息，立即清空输入；准备与配置等待继续使用本次提交的快照，原生发送接管同一份草稿保留记录。切换时恢复原会话草稿，明确失败沿用原生恢复和重试；发送回执保留下一条草稿。运行中队列沿用原路径，资源命名空间最终使用v27，避开并行任务已经使用的v26。[^send-composer-clear-fix-20261118]

干净源码屏蔽桌面App及个人配置后，类型检查与333项普通测试通过；七项发送界面、七项真实CLI及九项侧栏界面检查通过，页面异常为0。资源地址最终调整为v27后，再次通过类型检查、333项测试和七项发送回归；本机夹具中气泡约32—64毫秒出现，此时输入框已为空。真实CLI为 `0.169.1`，固定UI为 `26.1013.40934`。2026-11-18 12:10（UTC+8），正式8765更新至固定来源 `8fa87889`，网页进程2280607，HTTP及Tailscale HTTPS的22项资源检查通过。生产CLI `0.169.1` 和共享daemon2220244保持原值，调度器正常，通知密钥、订阅及偏好保留；小新“蓝藻标注”转发恢复运行，另一条规则保持停止。该来源同时包含已合入main的[侧栏开合动画](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md)，刷新页面加载新版。[^send-composer-clear-validation-20261118][^send-composer-clear-deployment-20261118]

本人再次提供截图，指出已发送的原文仍出现在输入框。本轮延迟配置读取时复现：真实编辑器已经清空，原生界面随后又将待发送消息以只读文本框显示在相同位置。此前的清空检查停留在较早的准备阶段，遗漏了这层随后出现的只读显示。[^send-bubble-feedback-20261118][^send-composer-mirror-baseline-20261118]

修复 `885bb4c5` 在Yard已显示准备气泡时，按同一消息ID隐藏对应的原生只读输入镜像，继续呈现真实编辑器。原生待发送数据、队列、发送锁与失败恢复逻辑保留。回归脚本同时覆盖点击发送和Enter，并在配置等待持续500毫秒后检查输入为空、只读镜像未出现；队列接收回执等待期间也检查输入清空。资源命名空间使用v31，避开同期Summary调整的v30。[^send-composer-mirror-fix-20261118]

与main上的Summary调整合并后，固定源码 `edf068f1` 在屏蔽桌面App和个人配置的干净导出目录中通过类型检查、345项普通测试、七项发送界面及七项独立CLI检查，页面异常为0。普通发送、恢复与配置等待、失败重试、切换取消、提前Thinking、队列等待及消息交接均通过；原生接收提交后输入下一条草稿，发送回执与流式回复保留该草稿。本机合成场景中原文气泡约30—59毫秒出现。[^send-composer-mirror-validation-20261118]

2026-11-18 17:24（UTC+8），沿用既有重新部署授权，正式8765切换至固定源码 `edf068f1`，网页进程2493734，资源v31。CLI `0.169.1` 和共享daemon2220244保持原值，调度器正常；两台设备的通知密钥、订阅和偏好保留，小新原运行中的转发恢复，另一条保持停止。HTTP及Tailscale HTTPS的22项资源检查通过。[^send-composer-mirror-deployment-20261118]

部署后再以正式HTTPS返回的v31脚本配合隔离协议后端复测，七项发送检查通过，页面异常为0；点击与Enter的原文气泡约31—67毫秒出现，配置读取持续等待时输入框仍为空。该轮核对的是正式部署资源在合成场景中的行为，未向真实会话发送测试消息。[^send-composer-mirror-online-20261118]

### 附件即时预览（2026-11-19）

本人反馈乐观显示的消息遗漏图片、PDF等附件，并确认图片缩略图与文件卡片即可。原准备消息已经保存原生附件上下文，显示层只渲染文字；普通文件选择进入 `addedFiles`，此前也没有在准备气泡中呈现。修复 `bbd99b00` 复用原生图片缩略图和文件名卡片，立即显示已有预览；PDF不额外渲染正文，实际上传与发送继续走原生路径。只发图片或文件也可创建准备消息，无附件且输入为空时仍不创建；同期主分支同步后的资源版本为v39。[^optimistic-attachments-request-20261119][^optimistic-attachments-implementation-20261119]

旧版夹具在图片与PDF均已准备就绪时，等待准备气泡里的PDF卡片超时；修复后，带文字和图片/PDF、无文字的图片/PDF、仅PDF、明确失败后完整重试及交接通过，页面异常为0。另以旧版适配器复现一项既有边界：带附件等待会话恢复时立即切换，再回来会保留文件而丢失文字草稿；文本独立发送的切换恢复通过。该附件草稿恢复问题仍待修复。[^optimistic-attachments-validation-20261119]

同步main上的网页链接修复后，从固定源码 `44559f9c` 干净导出，屏蔽桌面App安装和个人配置；离线依赖安装、类型检查、350项普通测试及九项发送界面验收通过。独立CLI `0.169.1`、本机脚本提供方和临时OpenSSH服务下，图片、PDF、中文文件名、同名不同内容文件、Word拖入、64MiB文件、本机及SSH路径交接、失败后重新粘贴和上传时切换会话的七项检查通过，页面异常为0；固定UI为 `26.1013.40934`。合成场景中的发送原文约40—72毫秒出现。[^optimistic-attachments-validation-20261119]

代码已合入本地main；首轮因未确认同项目任务对正式实例的占用而暂缓重启。本人随后明确要求“部署一下”，并要求把其他任务已合入的Yard改动一起同步远程。复查确认其他开发验证使用独立工作树、临时数据与实例；正式服务无待处理请求和调度中任务，模块源码与已验收版本一致。2026-11-19 13:03（UTC+8），正式8765从 `9279c1d8` / v37更新至 `44559f9c` / v39，网页进程3272538。共享daemon2220244和CLI `0.169.1`保持原值，通知推送密钥、两台设备的订阅与偏好保留，两条原运行中的转发均恢复。HTTP与Tailscale HTTPS的24项资源检查及入口检查通过；上一版固定源码保留供回退。该来源也包含同期已合入的网页链接默认右栏打开与预览嵌入配置。[^optimistic-attachments-deployment-20261119]

部署后以正式HTTPS返回的v39资源配合可丢弃后端复测，九项发送界面检查通过，页面异常为0。本机合成场景中原文气泡约29—75毫秒出现，图片缩略图和PDF文件卡片在异步准备等待期间已显示；附件独立发送、失败后保留完整附件重试、提前Thinking顺序、输入清空、下一条草稿及队列等待均通过。首轮验收脚本沿用本地页面来源头，请求正式资源被403拒绝；修正验收请求后通过，正式服务未因此改动。远程发布对应版本与CI见[维护位置](/archive/records/semantic/entities/projects/agent-task-workbench.md#维护位置2026-10-30确认)。[^optimistic-attachments-online-20261119]

[^optimistic-attachments-online-20261119]: 私人目录中的九项结果、截图及 `deployment/online-retry.log`；真实会话与消息没有用于此轮界面夹具。

[^optimistic-attachments-deployment-20261119]: 私人部署目录中的元数据、前置检查与转发前后快照；固定来源与独立验收目录保留。
[^optimistic-attachments-request-20261119]: 本人当前会话明确反馈与缩略图建议。
[^optimistic-attachments-implementation-20261119]: 项目自有适配器及发送回归脚本；固定上游资源保持原样。
[^optimistic-attachments-validation-20261119]: 私人目录 `baseline-attachments/result.json`、`cancel-baseline/result.json`、`send-ui-validated/result.json` 及独立验收产物。

[^send-composer-mirror-fix-20261118]: 修复及发送界面回归脚本见sources同名提交；固定上游资源未修改。
[^send-composer-mirror-baseline-20261118]: 私人证据目录中的 `result.json` 与 `failure.png` 保留旧版配置等待时输入框重复显示原文的失败现场。
[^send-composer-mirror-validation-20261118]: 私人目录中的 `typecheck.log`、`tests.log`、`send-ui/result.json`、`send-ui/IMMEDIATE_CONFIG-immediate.png` 与 `cli/result.json`；使用独立CLI `0.169.1`、固定UI `26.1013.40934` 和本机测试提供方。
[^send-composer-mirror-deployment-20261118]: 私人部署目录中的 `deployment-result.json`、`preflight.log` 及转发前后快照；上一版固定源码保留供回退。
[^send-composer-mirror-online-20261118]: 私人目录中的 `result.json`、`IMMEDIATE_CONFIG-immediate.png`、`preparation-held.png` 和 `queue-admission-held.png`；资源通过正式HTTPS读取，对话与消息后端使用独立夹具。
[^send-composer-clear-fix-20261118]: 修复及发送界面回归脚本见sources同名提交；固定上游资源未修改。
[^send-composer-clear-validation-20261118]: 私人目录中的 `send-ui/result.json`、`cli/result.json`、`sidebar/result.json`；最终v27的复验见 `final-typecheck.log`、`final-tests.log` 和 `send-ui-v27/result.json`。发送准备期间截图确认原文气泡已出现、输入框为空。
[^send-composer-clear-deployment-20261118]: 私人部署目录中的 `deployment-result.json`、`preflight.log` 及转发前后快照；上一版固定源码保留供回退。
[^send-bubble-feedback-20261118]: 本人反馈及进一步澄清见sources同名条目。
[^send-bubble-validation-20261118]: 私人证据目录中的 `probe.mjs`、`result.json` 与四组截图；后端为合成协议夹具，未调用外部模型。
[^send-bubble-fix-20261118]: 修复实现见sources同名条目；实现与界面验收脚本一同提交。
[^send-bubble-fix-validation-20261118]: 私人验收目录中的 `result.json`、恢复等待与失败恢复截图，以及类型检查和普通测试日志。
[^send-bubble-cli-validation-20261118]: 私人验收目录中的 `result.json` 和隔离CLI截图；提供方仅监听本机，未使用个人模型账号。
[^send-bubble-deployment-20261118]: 私人部署目录的 `deployment-result.json`、`preflight.log`、`forwarding-before.json` 与 `forwarding-after.json`；保留上一版固定源码作为回退。
[^send-bubble-online-20261118]: `online-verification.json` 保存最终核对结果；`online-result.json` 与 `online-failure.png` 保留浏览器拦截断言失败及当时原文气泡截图。
[^send-bubble-order-fix-20261118]: 修复实现见sources同名条目；固定上游文件未修改。
[^send-bubble-order-validation-20261118]: 私人验收目录的 `result.json`、`early-thinking.png`、`queue-admission-held.png`；使用合成协议后端，不调用外部模型。
[^send-bubble-order-cli-20261118]: 私人验收目录的 `result.json` 与截图；CLI和提供方均为独立测试实例。
[^send-bubble-order-baseline-20261118]: 私人证据目录的 `result.json`、`early-thinking.png` 与断言失败日志。
[^send-bubble-order-deployment-20261118]: 私人部署目录的 `deployment-result.json`、`preflight.log` 与转发前后快照；保留上一版固定源码作为回退。
[^send-bubble-label-removal-20261118]: 本人要求见发送气泡反馈来源；源码改动见sources同名条目。
[^send-bubble-label-validation-20261118]: 私人验收目录中的 `send-ui/result.json`、`send-ui/preparation-held.png`、`cli/result.json`；类型检查和普通测试日志保存在其上级目录。
[^send-bubble-label-deployment-20261118]: 私人部署目录中的 `deployment-result.json` 及转发前后快照；保留上一版固定源码作为回退。

## 模型长等待与续接（2026-11-17）

本人反馈蓝藻分类疑难样例整理对话长期停在thinking，近期经常发生，要求优化处理逻辑。当日排查发现该会话历史含18份图片输入，单次模型请求未压缩约33 MB、压缩后约23 MB；日志多次记录模型HTTP请求超时。最近24小时共有14个会话出现118次此类超时，其中该会话67次，统计截至15:29。故障位于客户端、中转与模型的响应链路；大请求增加了传输和处理负担，中转服务内部原因仍需服务端证据。

源码已增加当前轮次的等待提示：查看期间两分钟没有收到新进展就显示等待说明，原生重试事件与执行主机断线即时提示，恢复输出后清除。正在执行的工具和等待审批沿用原状态。用户可复用原生停止操作，或从最近五轮摘要复制当前请求、最近完成结果和附件文件路径，省略图片数据，在同一主机的新对话中续接；发送前先核对已有产物并停止原任务。计时只使用浏览器观察到的进展，重新进入会重新开始；草稿需补充更早的要求。后端继续负责网络重试，用户的提供方配置保持原值。界面资源命名空间递增为v16，供部署后刷新加载新版脚本。

类型检查、243项普通测试、固定UI `26.1013.40934` 的等待／重试／恢复／复制／停止／切换与手机布局验证通过；真实CLI `0.164.0` 配合本机脚本提供方验证历史展开与继续回复。测试使用隔离会话，不调用个人模型账号。2026-11-17 18:08，等待提示与轻量续接已随当前客户端转发版本 `279ac963` 上线，正式资源使用v16，HTTP与HTTPS资源检查通过；部署详情见[当前客户端转发记录](/archive/records/semantic/entities/projects/agent-task-workbench.md#客户端端口转发2026-11-13)。中转超时仍需继续处理。[使用说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/README.zh-CN.md)、[本地验收](../../../projects/codex-yard/.local/request-stall-recovery-20261117/turn-progress/result.json)。

## 文件粘贴与拖入（2026-11-17）

本人反馈普通文件似乎无法粘贴，图片可以粘贴。源码核对确认：Yard已有图片字节暂存接口，普通文件使用的 `getPathForFile` 则一直返回空，原编辑器随后跳过缺少路径的文件。

初版修复 `a3a70587` 通过HTTP暂存文件，按浏览器 `File` 对象保存宿主路径，再交回原编辑器处理本机附件与SSH传输。同名文件使用不同暂存目录；上传期间保留原待处理状态，切换对话后丢弃过期附件及错误提示。原先沿用10 MiB上限；本人随后要求部署，并提供“单个上传文件超过10 MiB”的报错截图。

后续修复 `38a85eeb` 将普通附件上限提高到64 MiB。HTTP上传直接以原始字节写入私有暂存目录；选中SSH会话时由Yard服务复制到对应主机的新UUID附件目录。小文件沿用受限写入RPC，大文件使用已有SSH配置传递原始字节，避免浏览器16 MiB消息限制和真实CLI大Base64写入取消的问题。远端文件采用独占创建，保留同名文件和原附件顺序；剪贴板图片仍为10 MiB上限。固定界面资源保持原件，自有TypeScript模块承载适配。

最终组合来源 `8f1cc11a` 的离线安装、类型检查及240项测试通过。干净源码导出并屏蔽桌面App安装后，独立CLI `0.164.0`、固定UI `26.1013.40934` 与本机脚本模型响应完成七组验收：普通文件和Word拖入、中文与同名文件、64 MiB本机附件、文字和图片真实Ctrl+V、本机发送路径、独立后端配合真实OpenSSH的64 MiB逐字节复制与远端发送路径、上传失败重试及上传期间切换会话；页面异常为0。[验收记录](../../../projects/codex-yard/.local/large-file-upload-20261117/evidence/result.json)。普通文件使用DOM剪贴板与拖入夹具，系统文件管理器的真实剪贴板仍需在对应设备验收；浏览器只提供文字或路径时可用附件选择。

2026-11-17 13:45（UTC+8），组合版本 `8f1cc11a` 已更新正式8765，包含同期合入的会话历史按需加载，网页进程1510362从固定源码包启动，资源命名空间为v15。共享Codex daemon1870678保持原启动标识，调度器正常；通知密钥、订阅和偏好核对一致，“蓝藻标注”转发恢复运行。HTTP与Tailscale HTTPS的14项资源均返回200。正式HTTPS额外完成64 MiB上传、原始文件及下载字节一致性校验，测试上传目录已清理。客户端刷新Yard后加载更新。[部署记录](../../../projects/codex-yard/.local/large-file-upload-20261117/deployment/deployment-result.json)、[线上文件校验](../../../projects/codex-yard/.local/large-file-upload-20261117/deployment/online-upload.json)。

## 右栏新标签页与 Pad 反馈（2026-11-17）

本人要求参照新版 Codex App 的实际代码同步右栏，保留搜索框、终端、侧边聊天与文件卡片，排除 Changes。初版 `cd3ba358` 已合入，后续正式版本也包含该实现；本人继续反馈 Pad 上看起来还是旧 UI。

本轮补齐固定界面中空白右栏和浏览器新标签页的适配入口，使其使用相同的新布局，并将网页资源命名空间从 v10 更新到 v11。类型检查与231项普通测试通过；800px竖屏、1280px横屏、刷新、文件卡片、快捷键及草稿保留检查通过。屏蔽桌面App安装后，以真实CLI `0.164.0`、固定UI `26.1013.40934` 和临时本机脚本提供方验证右栏显示，页面异常为0；未操作实体Pad。证据位于 [私人验收目录](../../../projects/codex-yard/.local/new-tab-pad-20261117/)。

2026-11-17 02:13（UTC+8），正式8765切换到 `0d8084c1` 的固定源码包，网页进程1343382；共享Codex daemon1870678保持原启动标识，调度器正常，通知订阅保留，“蓝藻标注”转发恢复。HTTP和正式Tailscale HTTPS均返回v11资源及补齐后的右栏适配。客户端需要刷新页面加载本次更新。正式HTTPS的独立浏览器在800px与1280px均显示搜索框和三张卡片，刷新后仍正常，页面异常为0；线上证据为该目录的 `online-result.json`。

本人进一步明确希望使用客户端浏览器的原生网页，并回答“留在 yard”，要求网页显示在 Yard 右侧标签内。实现 `a2d4017a` 已合入 LifeKernel `main`：网址默认通过 iframe 由访问设备直接渲染，沿用原标签和地址栏；当时保留“连接 Chrome”显式切回已有配对与画面控制。整页刷新恢复手动输入的网址；地址栏的前进、后退记录手动导航，网页内部跨站跳转无法同步地址。网站的 X-Frame-Options、CSP frame-ancestors 和浏览器第三方 Cookie 规则继续生效，HTTPS Yard 的混合内容限制也继续适用；直接输入 localhost 指向访问设备。[提问前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-17--yard-客户端原生网页的打开位置)。

类型检查与234项普通测试通过。隐藏桌面 App 后，使用独立 CLI `0.164.0`、固定 UI `26.1013.40934` 和本机脚本模型响应，验证右栏直接渲染、中文输入、触控、滚动、表单提交、手动导航、多个标签切换、刷新恢复及800×1100和1280×800布局；页面异常为0，默认网页未请求Chrome宿主。测试站点明确禁止嵌入时，浏览器正常拒绝。两套隔离 Chrome 的配对、输入、导航、刷新后重新连接及真实标签保留回归通过。Cookie 验收仅覆盖同站合成会话；本人常用网站与实体 Pad 的登录和软键盘尚未验证。

正式服务部署前发现持续的在途请求。排查时临时接入 Node Inspector；清理表达式中的动态 import 不受该运行上下文支持，产生未处理拒绝，网页进程1343382退出，这是本轮操作失误。网页服务已恢复到上述已验证源码，进程1392214，资源命名空间为v12；原Chrome配置与固定数据目录继续使用，通知密钥、订阅和偏好核对一致，“蓝藻标注”转发恢复运行。共享 Codex daemon1870678始终保持运行。HTTP和Tailscale HTTPS的新版入口、原标签适配与通知资源均返回200；诊断端口已关闭。私人证据位于 `projects/codex-yard/.local/client-web-20261117/`，当前版本以模块 `.local/deployment.json` 为准。

本人随后指出新标签页同时出现顶部地址栏和中间搜索框，并明确要求修复重复入口、删除“连接 Chrome”栏。修复 `41317815` 删除“网页／页面帮助／连接 Chrome”整栏及旧远程画面控件；新标签页只保留中间的文件／网址搜索框，打开网页后显示原导航栏。浏览器回到空白页时统一发布新标签页状态，清除顶部导航及其占位。终端、侧边聊天和文件三张卡片继续使用。类型检查和240项测试通过；屏蔽桌面App安装后，真实CLI `0.164.0` 配合固定UI `26.1013.40934` 的九组浏览器验收通过，覆盖800×1100与1280×800布局、中文输入、触控、导航、刷新和空白页切换，页面异常为0；未操作实体Pad。[验收证据](../../../projects/codex-yard/.local/browser-panel-cleanup-20261117/evidence/browser/result.json)。

2026-11-17 12:19（UTC+8），最终组合源码 `1e9798fe` 已合入本地 `main` 并更新正式8765，包含同期已合入的通知跳转和文件粘贴修复。网页进程1475347从固定源码包启动，资源命名空间为v14；共享Codex daemon1870678保持原进程，通知密钥、订阅和偏好核对一致，“蓝藻标注”转发恢复运行。HTTP与Tailscale HTTPS的14项资源均返回200，并核对已包含地址栏条件显示的适配；刷新Yard即可加载。[部署记录](../../../projects/codex-yard/.local/browser-panel-cleanup-20261117/deployment/deployment-result.json)。

### 蓝色链接默认右栏与开发预览嵌入（2026-11-19）

本人要求对话里的蓝色网页链接默认在右侧栏打开。普通点击采用该默认；Ctrl／Cmd 等修饰点击和明确选择外部浏览器仍打开访问设备的新标签页，登录等对话外入口保留原行为。实现复用原生浏览器标签和分屏动作，补齐原界面的链接预处理入口，使初始完整聊天视图也能在右侧展开网页；本机自包含 HTML 链接继续经 Yard 文件传输和隔离沙盒打开。

随后本人补充：预期打开开发服务链接时自动转发相应端口，从而在右栏访问，并明确当前通过 Tailscale 访问 Yard。Jarvis 据此修正建议：预览入口复用现有 Tailscale 网络与 HTTPS 访问链路，SSH 连接不作为前提。本轮实现前，普通网页链接由访问设备浏览器直接加载；本机 `.html` 的专用读取代理仅覆盖自包含 HTML，通用应用及其资源、接口和 WebSocket 尚未接入自动转发。

截图中的8764预览返回 `frame-ancestors 'self'`，浏览器因此拒绝8765页面跨端口嵌入；`127.0.0.1` 还指向访问设备。新增预览实例的 `AGENTS_EMBEDDING_ORIGINS` 配置，显式填写可信父页面的精确来源；默认仍为同源，API 和 WebSocket 的来源限制不变。经过反向代理的预览还需在代理层放行相应文档导航，远程访问使用可达的 HTTPS 入口。

首轮修复通过类型检查和350项普通测试；屏蔽桌面App安装后，独立CLI `0.169.1`、固定UI `26.1013.40934` 和本机脚本提供方验证真实蓝色链接、修饰点击、初始完整视图、平板横竖屏、刷新与草稿、禁止嵌入的站点，以及另一端口的 Yard 页面。该阶段未更新正式8765。[首轮私人验收证据](../../../projects/codex-yard/.local/sidebar-links-20261119/)。

本人继续要求实现，强调创建、关闭时机和异常兜底，随后提出冲突时改用随机映射。实现 `2b1ff3dc` 复用右栏与宿主通道：配置为本机 Tailscale HTTPS 来源时，本机会话的回环开发链接按需创建独立 HTTPS 入口；代理转发静态资源、API、流式响应和 WebSocket，保留目标 Host、Origin 和 HTTPS 证书校验，并为这些本机预览补齐可信父页面的嵌入权限。外部站点保留原策略。地址栏、历史和恢复状态保留原始开发地址，临时 HTTPS 地址仅供 iframe 使用；快速复用入口的状态订阅时序也已修复。

映射端口由操作系统随机分配并避开既有 Serve 端口；遇到创建竞争最多换端口尝试3次，共用15秒总期限，权限和离线错误直接提示。失败会关闭本次代理及前台 Serve，用户可重试；POST 和 WebSocket 消息不自动重放。关标签页保留应用与入口；没有活动请求、流或 WebSocket，且最后活动结束45分钟后才回收入口。Yard 关闭会取消在途创建、拒绝排队请求并清理自己的入口；父进程或 IPC 子进程崩溃也会清理专属 Serve 进程组，保留既有转发配置。

独立设计与冲突专项复审通过，同步最新main后的类型检查和370项普通测试通过。Linux 上使用 Tailscale `1.104.6`、独立 CLI `0.169.1` 和固定 UI `26.1013.40934`，屏蔽桌面App后完成15组真实Tailscale浏览器验收及14组本地直接访问回归，页面异常均为0；覆盖真实蓝色链接、CSS／脚本／API／WebSocket、另一Yard实例、标签切换、刷新和Yard重启恢复。另验证真实Serve端口冲突拒绝覆盖、清理前后既有配置一致，以及可信localhost证书通过、未信任证书和IP名称不匹配被拒绝。当前为本地实现成果，本轮未更新正式8765；截图中的旧8764临时预览已结束，实体Pad未验证。[行为与生命周期](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/development-previews.md)、[私人验收证据](../../../projects/codex-yard/.local/tailscale-previews-20261119/)。

相关入口：[Codex Yard（原 AgentWorkbench）](/archive/records/semantic/entities/projects/agent-task-workbench.md)。

## 进入会话时历史加载慢（2026-11-16—17）

本人反馈从Yard进入对话时，历史需要加载很久，并要求分析。对正式源码`28d1d835`、固定UI`26.1013.40934`和CLI daemon`0.164.0`进行本机独立浏览器诊断：轻量选题会话与九轮通知会话均在打开约22秒后收到首批历史；直接历史接口多数只需几到几十毫秒。页面冷启动加载约250个资源，传输约12 MB，解压约36 MB，捕获116～126个含worker的请求信封，其中约30次会话列表查询，并与四台SSH主机建立连接。网页恢复会话的观测往返约6秒，内部耗时归属尚待分段计时。

历史已经使用分页；通知会话在未滚动时继续读取旧轮次与工具明细，本次捕获16个历史分页请求、约3 MB响应。一次缓存命中的刷新仍有明显主线程阻塞与MCP状态超时。[原始诊断与私人证据](../../../projects/codex-yard/.local/history-latency-20261116/report.md)。

本人同意修复并要求部署。初版 `8dc74b92` 增加了“查看完整过程”按钮；11月17日本人指出该按钮持续显示，并明确“UI应该是完全没变才对”。该版本已撤回，修正版 `ff00383f` 删除自定义过程组件，保留原版消息和过程组件、控件及展开方式。

该版在本机与SSH会话中沿用原历史存储、游标和消息合并逻辑，优先读取最近三轮完整数据，包含原有过程；历史读取独立于运行环境恢复、模型列表和MCP状态。向上滚动时通过原游标读取旧消息，关闭未滚动时自动补满短页面的预读。延后其他主机、侧栏深页和非当前会话附件查询，在首屏显示后、用户交互时或15秒后释放只读请求。固定上游资源保持原样，网页适配命名空间更新为 `/web-renderer-v10`。

类型检查及231项普通测试通过。固定界面的合成大历史夹具在模型、MCP与恢复请求持续等待时显示正文，初始历史请求从13次、13,320,988字节变为2次、3,994,556字节；同页切换约440毫秒显示正文，原版过程控件完整展开105条命令及向上翻页的检查通过，新增按钮数量为0。夹具含人为延迟，时间不用于估算线上提速。在干净Git源码导出中屏蔽 `/usr/lib/chatgpt` 与 `/opt`，以真实CLI `0.164.0`、固定UI `26.1013.40934`、Node `24.16.0`、临时数据目录与本机脚本提供方，完成历史打开、原版过程展开、同页切换和继续发送流式回复，页面异常为0；该隔离冷启动约9.7秒。[修正版验收证据](../../../projects/codex-yard/.local/conversation-history-20261116/native-ui-20261117/)。

2026-11-17 01:04（UTC+8），正式8765已更新至 `ff00383f`，网页进程1324938，从本次私人部署目录的 `next-source/` 固定源码包启动，成果已合入LifeKernel本地 `main`。共享Codex daemon1870678、固定数据目录、通知密钥与订阅保持原值，“蓝藻标注”转发恢复运行；HTTP与Tailscale HTTPS的v10适配、通知接口与Service Worker正常，原22,201,567字节HTML及其预览策略保留。大体积固定界面的冷启动成本仍然存在。[部署证据](../../../projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/deployment-result.json)。

正式HTTPS的独立只读浏览器复验通过：两个已有会话均读取最近三轮完整历史，未发送 `thread/items/list`；同页切换正常，“查看完整过程”按钮数量为0，原版“Worked for …”可展开并显示“Read files, ran a command”控件，页面异常为0。本次观测冷启动约10.1秒、同页切换约2.7秒。[线上验收结果](../../../projects/codex-yard/.local/conversation-history-20261116/deployment-native-ui-20261117/online-result.json)。

### 最近两轮与原生过程懒加载（2026-11-17，已上线）

本人要求首屏改为最近两轮，并询问能否沿用每轮折叠入口实现懒加载，进一步明确第一目的是提高响应速度。官方app-server支持 `thread/turns/list` 的 `itemsView: "summary"`；本机CLI `0.164.0` 实测保留用户消息、最终回复、轮次状态和耗时，命令输出等过程项通过 `thread/items/list` 指定 `turnId` 后读取。接口读取持久化历史，无需先恢复运行环境。[^app-server-paginated-items-docs]

代码 `c199e6a1` 及同步最新main的 `2d798316` 将首屏改为两轮summary。最终回复保持显示；“Worked for…”折叠的是中间消息与工具过程，直接复用固定UI的原生折叠组件。展开时按原生展开偏好、交互优先级和item游标补齐该轮，复用原存储的请求去重、缓存与消息合并。折叠和悬停不自动读取过程；重复展开及切走后返回使用已读缓存。读取失败后保持最终回复可见，仍可从同一入口重试。向上翻页先取旧轮次summary，原导航目录、悬停预览和跨历史定位继续沿用已有路径。固定上游资源保持原样，资源命名空间为v15。[^lazy-turn-history-implementation-20261117]

干净源码导出的类型检查和240项普通测试通过。屏蔽 `/usr/lib/chatgpt` 与 `/opt` 后，固定UI `26.1013.40934` 的模拟大历史首屏历史响应从3,995,256字节降至3,331字节，原生“Worked for…”按钮的DOM一致；验证模型/MCP/恢复等待时先显示消息、折叠不预读、读取失败重试、105条命令跨页补齐、缓存复用、切换及向上翻页。真实CLI `0.164.0` 配合本机脚本提供方，两轮full为140,172字节，summary为1,442字节；原生过程展开和继续发送流式回复通过，页面异常为0。该隔离环境冷启动约9.4秒，同页模拟历史切换约245毫秒；这些是测试观测，固定界面本身的冷启动成本仍然存在。实现交付时尚未更新服务，随后随下述组合版本上线。[^lazy-turn-history-validation-20261117]

本人随后要求更新。14:18（UTC+8）复核确认，13:45 的附件修复组合部署 `8f1cc11a` 已包含两轮摘要与过程懒加载；正式8765进程1510362、资源命名空间v15正在提供该实现。HTTP和Tailscale HTTPS均返回新版适配，正式HTTPS的两个已有会话均请求 `limit: 2`、`itemsView: "summary"`，响应分别为3,072和2,530字节，折叠时未发送 `thread/items/list`。点击原生Work后只补读该轮，再次展开复用缓存；页面异常为0，当前CLI `0.164.0`、服务连接与调度器正常。该次只读观测冷启动约9.9秒、同页切换约1.7秒；本轮保持现有组合服务，未再次重启。[^lazy-turn-history-online-20261117]

### 进入位置与运行中历史（2026-11-18）

本人反馈，进入Yard已有对话时偶尔停在顶部；采用懒加载后，运行中轮次的summary可能省略已经完成的回复文本，而Work又无法展开查看过程，并要求开始修改。[^live-history-feedback-20261118]

隔离界面复现了向上翻阅历史后切走、再进入时恢复旧虚拟列表位置的问题。修复 `6c1ade4c` 让本机和SSH对话普通进入时从最新内容开始，随后仍沿用原控制器处理向上翻页与阅读位置。已完成轮次继续读取最近两轮summary；运行中的summary自动补读最近一页过程，最多98项，必要时另读开头2项，使已产出的进度回复先显示。原生Work在运行中可以收放，显式展开时补齐该轮剩余页，重复展开复用缓存；读取失败后可从同一入口重试。快照与期间收到的实时事件沿用原分页器的合并逻辑。固定上游资源保持原样，资源命名空间更新为v17。[^live-history-implementation-20261118]

类型检查和249项普通测试通过。固定UI `26.1013.40934` 的15项隔离界面检查覆盖长回复的首次进入与切换后重入、运行中有界补读、快照期间收到实时消息时保留且去重、Work失败重试与缓存，以及用户向上翻阅时保留位置。屏蔽 `/usr/lib/chatgpt` 与 `/opt` 后，真实CLI `0.164.0` 配合本机脚本提供方，确认运行中summary没有助手消息；全新页面进入后能补回已完成的进度回复、收放Work，并接收后续最终回复，页面异常为0。代码先交付本地main，随后随组合版本上线。[^live-history-validation-20261118]

本人随后要求重新部署。11月18日00:43（UTC+8），修复随渐进式侧栏组合版本 `cfa545a2` 更新正式8765，网页进程1763453，资源命名空间v17。HTTP和HTTPS的14项资源检查通过，常驻CLI daemon 1870678、通知密钥与订阅、原有运行中的端口转发保留；旧源码保留供回滚。本轮确认正式实例已包含 `6c1ade4c`，继续复验现有部署。[^live-history-deployment-20261118]

00:50正式HTTPS只读验收中，进行中轮次summary的助手消息数为0，页面自动补读1页后显示已完成的进度回复，原生Work可收起和展开。已完成对话首次进入及翻到旧内容后重新打开时，视口到底部的距离均为0，页面异常为0。HTTP和HTTPS均返回滚动定位、运行中补读与Work展开修复，服务连接、CLI `0.164.0`和调度器正常。[^live-history-online-20261118]

### 对话导航条与正文分页（11月17日核对、11月21日React复刻）

左侧竖排短线是固定客户端的用户消息导航条。11月17日核对时，正文和导航目录分别读取：交付源码首屏经Yard适配请求 `thread/turns/list`，使用 `limit: 2`、`itemsView: "summary"`；先前已上线的修正版使用三轮full。导航目录沿用上游的 `prompt-rail-history` 查询，使用 `limit: 100`、`itemsView: "notLoaded"`、`sortDirection: "desc"`，按 `nextCursor` 继续读取，只保存轮次ID、所在页游标和页内偏移。固定版本最多读取10页；目录完整后才能为尚未加载正文的轮次建立导航占位。导航组件至少需要4个导航项才显示。[^prompt-rail-source-20261117]

悬停尚未加载的刻度会延迟读取目标轮次，生成并缓存用户输入和助手回复的预览，各截到240个字符。点击已加载目标时直接滚动；点击未加载目标时，先取得该轮用户消息位置，再沿用搜索定位的局部历史恢复：以目标游标分别向前、向后各请求最多5轮，合并为目标附近的历史区段，必要时继续读取目标轮次的item，直到找到用户消息，再滚动到对应元素。此路径中前端的 `itemsView: "full"` 读取可以由原历史适配层拆成轮次目录及 `thread/items/list` 请求。[^prompt-rail-source-20261117]

已有线上验收中，同一会话的三轮 `full` 响应为940,439字节，导航 `notLoaded` 响应为2,416字节。目录读取保留了跨历史定位能力，正文按首屏、向上翻页及导航交互分别加载。11月16—17日的优化修改正文读取数量、依赖与自动预读时机，保留了这套上游导航机制。本轮为源码与已有抓包核对，未新增悬停、点击的实时验收。[^prompt-rail-capture-20261117]

11月21日，React对话区重新接回“钢琴键”导航。沿用原版的至少4项及实际左侧留白不少于48 CSS px的显示条件，按滚动容器的渲染尺寸校正缩放；观察对话容器、正文及祖先样式变化，右栏开合或拖宽后即时重新判断。留白充足时继续显示，空间恢复后自动出现。点击定位、悬停预览、已加载消息间拖动扫选、Alt+↑/↓及减少动态效果设置均已接入。每条用户消息独立建键，同轮追加输入、图片和异步问题回答保留可读预览。[^message-navigation-react-20261121]

目录仍按10页、每页100轮读取。悬停延迟读取并缓存目标轮次的summary；远处点击恢复目标前后各最多4轮、合计最多9轮的summary窗口，支持继续向前或向后加载，工具日志沿用显式展开。浏览历史期间收到新回复时保留当前阅读位置，返回最新消息后继续跟随；切换目标、切换会话或回退历史时隔离旧请求。类型检查和448项测试通过；132轮夹具验证右栏拖动、缩放、预览缓存、同轮追加输入、失败重试、请求取消和新回复到达，显隐结果逐次与原版函数对照一致。干净Git源码导出屏蔽 `/usr/lib/chatgpt` 和 `/opt` 后，真实CLI `0.169.1` 与本机脚本提供方验证旧消息预览、定位、返回最新及草稿保留，固定UI参考版本为 `26.1013.40934`。以上实现与独立验收阶段未更新正式服务。[^message-navigation-validation-20261121]

本人随后明确要求“部署”。11月21日12:30（UTC+8），正式8765从 `43f018e0` 切换至已验收的固定源码 `26a56964aed39241c25a0b3e1121930bbd6d4842`，网页进程273190；发布时main中的Yard源码树与该提交一致。发布包在独立目录预先构建，核对同项目任务、进程、固定数据目录及在途请求后，持原重型锁与重启锁切换网页进程。共享CLI daemon2220244及 `0.169.1` 版本、主机登记、原数据目录、通知密钥和订阅保留，旧源码保留供回退；原有两条转发规则均处于错误状态，本次未将其启动。HTTP与Tailscale HTTPS首页及8项关键资源检查通过。正式HTTPS下的14项长会话完成点击旧消息定位，并在宽屏、右栏展开、最大宽度、最小宽度、拖动、关闭、窄屏和125%缩放共8种布局中逐次匹配原版显隐函数，页面异常为0：正文实际左侧留白不足48 CSS px时隐藏，空间恢复后重新显示。本任务当前仅2条用户消息，按原版至少4项的条件隐藏。另一次未加载的Pad6历史会话等待40秒后仍停留于“Loading model”，未完成该会话的历史恢复验收，观察保存在同目录 `history-load-observation.json`；本轮未定位这项等待。[^message-navigation-deployment-20261121]

同日12:38，另一个已授权的Yard发布任务将正式8765组合更新至 `369c3a469757d5af27a978c50aba4b5f8314a6f6`，网页进程284300，该提交包含上述导航实现。12:41在该最终运行版本再次完成14项长会话的旧消息点击定位与全部8种布局检查，结果逐项匹配原版，页面异常为0。实际运行版本以模块 `.local/deployment.json` 为准，后一次验收保存在同一部署证据目录的 `live-ui-result.json`，首次发布验收保留于 `initial-release/`。

## HTML 完整可视化与大文件预览（2026-11-16）

本人反馈原图聚类对话里的“打开完整可视化”在新页提示无法连接／拒绝连接，随后反馈直接打开 `gallery.html` 时出现“文件超出预览大小限制”。对应页面为22,201,567字节的自包含HTML，8784上的本机服务仍运行。原链接中的 `127.0.0.1` 在访问Yard的设备上解释，原HTML文件预览则受5 MB上限阻挡。

修复提交 `79a1c073` 让本机会话中的HTTP回环 `.html/.htm` 链接经当前Yard地址读取，查询参数和页面锚点保留；只读取Yard主机上的HTML，不转发访问设备的Cookie或鉴权信息，不跟随重定向，并沿用原可视化隔离策略。HTML文件预览使用现有64 MiB HTTP传输上限；内嵌可视化的5 MB限制、文本/RPC及上传限制保持原值。入口面向自包含HTML；相邻资源文件和SSH主机上的HTTP服务沿用现有能力范围，SSH文件预览继续保留所选主机身份。

类型检查及227项普通测试通过。在干净Git源码导出中屏蔽 `/usr/lib/chatgpt` 与 `/opt`，使用真实CLI `0.164.0`、固定UI `26.1013.40934`、临时数据目录和本机脚本提供方，点击会话原式链接确认经Yard地址打开；同一份22 MB页面在Yard原生HTML文件标签中正常渲染。验证5簇切换、默认HDBSCAN未归簇2850张、加载到240张、缩略图与弹窗解码，以及HTML无法访问Yard父页面。现有浏览器翻译扩展出现不透明来源提示，离线遥测请求由夹具返回503；聚类页面本身未报错。

本人随后明确要求“更新”。正式HTTPS原对话中的完整链接经Yard地址打开，5簇切换正常；原生文件标签初次仍显示空白。捕获到浏览器的同源iframe请求返回200和完整HTML；将沙箱的 `frame-ancestors 'self'` 单次替换为明确的正式HTTPS父地址后，预览显示标题、4161张图片的统计信息、聚类控件和散点图。最终补充提交 `2bad450d` 对正式HTTPS请求使用该明确父地址，本机请求保留原同源策略，沿用不透明来源隔离和资源权限；类型检查与全部227项测试通过，包含真实公共Host请求的策略回归。

22:44（UTC+8），正式8765更新至源码 `2bad450d`，网页进程1304942，从上述私人部署目录的 `next-source/` 固定源码包启动；成果已合入LifeKernel本地 `main`。共享Codex daemon1870678、固定数据目录和原通知订阅保持不变；HTTP与Tailscale HTTPS下的链接预览、文件预览均返回200和22,201,567字节，分别保留同源规则和明确HTTPS父地址，原“蓝藻标注”转发恢复运行。此前小新端7860已实测HTTP 200。

最终版本的浏览器复验尚未完成：中间版本 `8866af70` 的无App独立环境中，HTML文件预览框仍观测到空白，随后Chrome关闭，浏览器连接不可用；最终版已收窄父地址修复的作用范围，已请求本人允许重新打开Chrome后继续核对。保留该复验缺口，不能将最终版本的两个界面入口记为全部验收通过。私人证据位于上述目录及其 `deployment/`、`deployment-final/`、`deployment-https/`；当前运行版本以模块 `.local/deployment.json` 为准。

## Markdown 引用图片（2026-11-16）

本人截图反馈 Markdown 中的引用图片显示为损坏图标。截图原文使用本机绝对路径，配图文件存在；固定界面的编辑器把文件路径转换为桌面 App 专用的 `app://fs` 地址，浏览器无法加载。修复提交 `2c62ac32` 将图片接入 Yard 现有的有界 HTTP 文件读取接口，保留编辑器的 Markdown 解析与相对路径解析；通过编辑器状态传递主机身份，使首次渲染也能读取所选 SSH 主机的图片。固定上游资源原样保留，网页资源命名空间更新为 `/web-renderer-v7`。

类型检查与225项自动测试通过。在屏蔽 `/usr/lib/chatgpt`、隔离 CLI 数据目录和浏览器的环境中，使用 CLI `0.164.0`、固定界面 `26.1013.40934` 和本机脚本模型响应，验证绝对路径、相对路径、父目录、`file://`、编码文件名及引用式图片；SSH 路由使用回环传输夹具，以不同尺寸的本机、远端图片确认读取身份。原始 Markdown 当时已补充至24张PNG，逐张滚动检查全部加载成功。Word、Excel、PowerPoint、PDF、HTML、Markdown、CSV整组预览与下载字节保持检查通过，页面异常为0。

本人随后明确要求“更新”。17:24（UTC+8），正式8765更新到已验证的 LifeKernel `main@509f54156c882989949deea8768517d788109bd5`，网页进程1237899。更新前核对同项目活跃任务、正式实例进程、交互终端、调度器、在途请求、模块修改与锁；保留原配置、固定数据目录及共享daemon1870678的原启动标识。首次切换恢复“蓝藻标注”转发时，接收端7860仍被占用，流程回退到旧版；通过原SSH控制连接正常退出、确认端口释放后，重新切换成功并恢复原转发。

正式HTTP与Tailscale HTTPS均返回 `/web-renderer-v7` 及新版图片适配。在线验收时原文已补至27张PNG，两种入口逐文件核对原始字节一致；从正式HTTPS原会话打开Markdown并滚动，27张图片全部显示，页面异常与本站资源失败均为0。调度器正常，原“蓝藻标注”转发保持运行。部署、回退和在线截图保存在上述私人证据目录的 `deployment/`，运行版本保存在模块 `.local/deployment.json`；刷新Yard后重新打开文档即可加载新版。

## 文档预览（2026-11-15）

本人截图中的 Word 为有效的 `.docx`，约14 MB，包含10张图片。Yard 宿主把预览读取上限压到10 MiB，而原版 Office 查看器请求的上限为40 MiB；宿主返回空内容，界面因此显示 `Couldn't load this preview`。二进制读取现改走 HTTP，沿用原版文档查看器及选中 SSH 主机的文件身份，避免把大型 base64 内容塞进16 MiB的JSON WebSocket帧。HTTP传输上限64 MiB，各查看器继续应用自身限制；文本/RPC读取及上传仍为10 MiB。下载保持原字节。

HTML 原先显示源码，部分对话文件链接还会进入系统打开入口。现在通过原生会话和路由作用域打开已有文件标签，提供预览/源码切换；页面脚本在与 Yard 隔离的沙箱中执行。初版限制5 MB，11月16日扩展至64 MiB，见上方HTML修复记录；公共资源范围沿用可视化策略，相对路径的邻接资源暂不提供。Markdown 沿用原有富文本预览；小型CSV默认显示源码。旧式 `.doc/.xls/.ppt` 和 OpenDocument 暂仍下载后由本地办公应用打开。

实现提交 `1708d280`。全新检出并隐藏 `/usr/lib/chatgpt` 后，离线依赖安装、独立构建、类型检查与217项测试通过。固定App UI为 `26.1013.40934`，真实独立CLI为 `0.164.0`，Node.js为 `24.16.0`；使用一次性CLI数据目录、本机脚本提供方和独立Chrome，验证小Word、原14 MB Word及全部10张内嵌图片、Excel、PPT、PDF、HTML、Markdown、CSV，以及大Word下载字节一致。PPT额外等待4张实际幻灯片载入并复核页面截图，HTML验证按钮交互、源码切换及父页面访问隔离；页面异常为0。测试输入副本和临时会话随一次性目录清理，验收证据留在上述私人目录。

本人随后明确回复“更新”，并询问加载方式。当前查看器代码按需加载，文档内容在打开时通过HTTP整文件下载，再交给查看器解析；尚未实现Range或分页按需读取，Word内嵌图片随整文件传输。

19:07（UTC+8），正式8765从 `9e7bdc51` 更新到 LifeKernel `main@7fc1e9de09f97a5e3e9d16640652458c1d38885e`，网页进程1090595。更新前核对同项目活跃任务、进程、交互终端、转发规则、调度器与在途请求，持原重型锁及固定数据目录重启锁操作；备份旧源码、构建产物及状态，保留原配置、数据目录与共享daemon1870678的原启动标识。首次切换因部署检查写错脚本位置触发自动回退，修正检查后重新切换成功。

正式HTTP与Tailscale HTTPS均返回 `/web-renderer-v5` 和新版文件适配，原14,623,366字节Word通过40 MiB读取请求及逐字节一致性核对；正式HTTPS从原会话卡片打开该Word，正文及全部10张图片加载成功，HTML预览显示和按钮交互通过。页面异常与本站资源失败均为0，调度器正常。部署、回退及在线截图记录位于上述私人证据目录的 `deployment/`，运行版本保存在模块 `.local/deployment.json`；刷新Yard即可加载新版。

## 触屏键盘与消息气泡（2026-11-01）

本人反馈两个输入问题：进入页面或对话时自动弹出键盘；主动输入时输入框被键盘挡住，看不到正在输入的内容。期望点击输入框后再弹键盘，输入区始终留在键盘上方。本人说明使用安卓 Chrome，有时使用 iPhone 17 Safari；后续截图另反馈用户消息气泡异常，图中文字几乎贴住气泡左右边缘。

隔离浏览器复现触屏首页和已有对话的自动聚焦。固定 UI 的外层布局内联使用 `100svh`，输入适配在自有 `mobile-input.ts` 中阻止触屏进入页面时的编辑器自动聚焦，并保留直接点击、Tab 和编辑区内控件的聚焦；同时按 `VisualViewport.height` 和 `offsetTop` 调整页面与外层布局，使输入区和发送按钮跟随可视区域，缩放时保留浏览器的放大与平移。气泡原样式由延迟加载的 CSS 模块提供，普通加载用例的留白正常；此次将该样式提前放入初始 HTML，确保首条及新对话消息的留白、圆角和宽度及时生效。上游资源保持原样。

代码提交 `553e4449` 已合入 LifeKernel 本地 `main`。离线依赖安装、类型检查及157项普通测试通过；隐藏 `/usr/lib/chatgpt` 与 `/opt` 后完成独立宿主构建和验证。App UI 为 `26.1013.40934`，真实 CLI 为 `0.164.0`，使用本机临时脚本提供方与可丢弃会话，完成1280×800、800×1280、390×844、844×390四档触屏及桌面回归，20项检查通过，页面异常为0。覆盖进入对话、点击输入、模拟键盘伸缩与滚动、草稿保留、发送、气泡留白与长文本换行。该轮使用 Chromium 和合成 `VisualViewport` 事件，未覆盖实体软键盘。私人截图、结果与复验脚本保存在 `projects/codex-yard/.local/mobile-input-20261101/`。

11月1日04:01，本人再次发送截图反馈键盘仍挡住输入框。只读核对确认正式服务仍为 `ba8ec299`，HTTP与HTTPS返回的脚本均未包含新输入适配；随后本人明确要求“部署一下最新版本吧”。04:08（UTC+8），正式8765更新到 LifeKernel `main@c1df179adb752865d2ff1e3f03681881c9b5b143`，网页进程2536540，共享 daemon1870678的进程启动标识保持不变。部署前核对同项目任务、后端活动、进程和锁，确认另一活跃任务使用AI4SS独立服务；按既有双锁流程备份原状态和旧构建产物，保留原配置与固定数据目录。

部署后本机HTTP和正式Tailscale HTTPS均返回新键盘适配、外层布局样式、提前加载的气泡样式及原归档适配。正式HTTPS触屏首页验证通过：输入框未自动聚焦，将可视高度模拟为460px后，输入框和发送按钮均处于可见区域；页面异常和本站资源失败均为0。本人随后回复“可以了”，确认当前使用设备上的更新效果；iPhone Safari尚无单独的真机验收记录。运行版本保存在模块 `.local/deployment.json`，该次部署、回退产物与在线验证证据位于上述私人目录的 `deployment/`。

### iPhone 输入缩放与顶部布局（2026-11-20）

本人发送手机截图，反馈顶部显示异常，输入消息后界面会莫名放大，并补充要求考虑 iPhone 15 和 17 的屏幕大小。本轮按两款标准机型的 3 倍像素比，分别验证393×852与402×874 CSS像素及对应横屏；屏幕分辨率来源为 [iPhone 15 官方规格](https://support.apple.com/en-us/111831)和 [iPhone 17 官方规格](https://www.apple.com/iphone-17/specs/)。

隔离页面中输入文字的实际字号为14px，符合 Safari 聚焦小字号输入框时自动放大的触发条件。自有样式将触屏输入区、编辑器子节点与启动草稿输入区的实际字号保持在至少16px，并按应用自身缩放补偿；保留浏览器手动捏合缩放。窄屏移除隐藏历史按钮的占位，为标题和操作按钮释放空间，并给顶部各可见区域补齐背景与分隔线，遮住滚动正文。另发现80%应用缩放时，原百分比高度再次除以缩放系数，将481px可视区域撑至601.25px；改为按可视区域的像素高度补偿，输入区随键盘保持可见。固定上游资源保持原样。

实现提交 `a9711aad`，iPhone尺寸回归提交 `311348bd`。类型检查与370项普通测试通过，侧栏12项交互回归通过。九档触屏加桌面共52项检查通过、页面异常为0，覆盖两款手机横竖屏、长标题与顶部按钮、80%／100%／125%应用缩放、启动草稿交接、键盘伸缩与滚动、关闭键盘、捏合缩放、发送与桌面聚焦。隐藏桌面App安装及个人Codex配置后，干净源码构建和类型检查通过；固定App UI为 `26.1013.40934`，独立CLI为 `0.169.1`，临时脚本提供方配合真实CLI完成402×874及桌面7项检查。上述键盘事件由Chromium合成，真实iPhone Safari聚焦缩放与软键盘仍待设备确认。验证结果、截图和私人复验脚本保存在上述证据目录。

本人随后要求重新部署，并把包含其他会话成果的改动发布到GitHub，明确不要混入LifeKernel。11月20日11:13（UTC+8），正式8765更新至 `be566695`，网页进程3972241，共享daemon2220244保留原进程；通知配置、五个主机登记、调度器与两条原转发均保留。HTTP和正式HTTPS首页及14份关键资源返回200，资源命名空间为 `/web-renderer-v41`。随后直接访问正式HTTPS，在393×852与402×874、DPR 3下验证输入实际字号16px、进入页面不自动聚焦、合成481px可视区域后输入区和发送按钮可见，无横向溢出或页面异常。直接线上检查没有发送用户消息。

首次切换时，私人验收脚本把嵌在HTML中的手机样式放进JS资源检查，误报后触发回退；旧进程退出等待也超时，网页曾短暂中断。恢复旧网页与转发后，先在隔离候选实例跑通HTML和全部14份资源检查，将退出等待调整为45秒，再完成正式切换。共享daemon全程保留。该次失败、恢复和成功部署的证据均在上述目录的 `deployment/`；正式运行源码为其中的 `next-source/`，不得随验证文件清理。

公开发布使用独立克隆 `Krual-T/codex-yard`，从 `be566695:projects/codex-yard` 导出完整模块目录，在既有公开历史 `6ee58a5` 上新增提交 [0d432db](https://github.com/Krual-T/codex-yard/commit/0d432db094195d9d42fbbfd4c09311643cfb12f7)，正常快进推送到公开 `main`，共28份文件变化。范围包括手机修复，以及其他会话已合入的Hooks加载恢复、项目删除与去重、Tailscale自动侧栏预览等；另一会话仍在独立分支开发的工作区React改造保留其现场。五份公开开发与启动文档已在 `be566695` 清理私人路径。公开提交的目录树与源模块一致，未导入LifeKernel历史、Wiki、配置或运行数据；固定上游资源与第三方声明保持原样。[GitHub CI](https://github.com/Krual-T/codex-yard/actions/runs/44666409013)的依赖安装、类型检查与普通测试全部通过。

## 压缩命令与宿主接口排查（2026-11-01）

本人确认键盘更新可用后反馈 `/compact` 无法使用，并要求继续排查其他漏接。正式宿主的拒绝记录包含 `thread/compact/start`；固定原版界面实际发出该请求，CLI `0.164.0` 的协议也支持它，Yard 的写操作转发名单遗漏了登记。

代码提交 `fe420a14` 共补齐18个接口，沿用本机或所选SSH主机的现有连接：手动压缩、会话搜索与内容定位、时间线、文件搜索及搜索会话、Skills启停、配置单值写入与MCP重载、后台终端清理、会话记忆开关与元数据、当前轮设置、账号额度读取和应用详情/安装状态读取。保留原生错误、游标和进度事件；无参数请求保持原始格式，写请求断连后报告结果待确认且不重发。配置读取继续隐藏凭据及提供方/MCP环境变量。原版界面会在回复进行中禁用手动压缩，需等当前回复结束再执行。

对照固定资源的实际调用、CLI生成的协议、转发名单、浏览器宿主服务和线上拒绝记录，确认其余缺口包括插件安装/搜索/分享及OAuth、MCP小部件与资源调用、原生文件暂存清理与监听、登录和全局记忆管理、远程控制与实时语音、Git/工作树、自动化/收件箱、外部配置导入及自定义Agent发现等。部分入口受平台、账号和功能开关限制。完整接口、影响与边界保存在项目的[宿主接口覆盖记录](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/agent-yard/docs/host-interface-coverage.md)，后续补接以该清单为入口。

类型检查及172项普通测试通过；隐藏桌面安装后，固定App UI `26.1013.40934` 配合可丢弃的真实CLI `0.164.0` 和本机脚本提供方，验证原版 `/compact` 菜单只发送一次请求并收到 `contextCompaction` 完成事件。通过同一页面的浏览器桥接验证实际会话/内容搜索、文件搜索及通知、Skills和配置写入、MCP重载、后台清理与会话控制，页面异常为0。SSH路由、原生错误及断连不重放由隔离后端测试覆盖；账号提供方返回、实体远程主机及其余未接入能力未在该轮验收。

04:36（UTC+8），正式8765更新为 LifeKernel `main@ab2917374fd83ef2f992e7648af87429270c94ca`，网页进程2548664，共享daemon1870678保持原启动标识。部署前确认同项目任务、后端活动、子进程和锁，保留另一活跃AI4SS任务；按既有双锁流程备份状态与旧产物。本机HTTP和Tailscale HTTPS均验证会话搜索，以及对已确认不存在的临时ID执行压缩时收到CLI原生错误，证明请求已送达后端，未压缩任何用户会话；键盘、气泡和归档适配资源仍正常。正式HTTPS触屏页面的未自动聚焦与460px合成可视区域检查通过，页面异常和本站资源失败均为0。私人协议审计、真实CLI结果、部署和在线证据保存在 `projects/codex-yard/.local/native-controls-20261101/`。

## 归档失败与首次发送排查（2026-10-31—11-01）

本人反馈当前会话归档时报 `Failed to archive conversation`。固定 App UI `26.1013.40934` 会在调用 `thread/archive` 前调用宿主的 `managedWorktrees.registerThreadArchive`；Yard 缺少这个服务，导致归档请求尚未发送就抛出异常。已在项目自有 `thread-archives.ts` 适配固定版本资源：宿主没有工作树管理服务时跳过清理登记，继续走原版后端归档和恢复流程。工作目录由外部管理，不调度文件清理，也不启用其他工作树功能。上游资源文件保持原样；资源命名空间更新为 `/web-renderer-v2`，使已有浏览器加载新适配。

同一隔离浏览器用例修复前复现红色失败提示，修复后归档、刷新查看归档列表、取消归档恢复侧栏均通过。类型检查与157项普通测试通过；真实 CLI `0.164.0` 配合本机脚本提供方通过已结束会话和运行中会话的归档、恢复，以及已有置顶/SSH设置回归，页面异常为0。运行中会话需要确认“停止并归档”。本轮验收未操作当前真实会话的归档状态。私人证据保存到 `projects/codex-yard/.local/conversation-lifecycle-20261031/`。

本人另反馈本机和远程新对话都出现“首次发送后不立即进入会话，也看不到消息”，并说明没有排队。隔离验证中，项目入口、顶部 New chat 入口的普通 Enter 均可切入会话并显示消息；暂缓后端创建回执时，页面先显示临时会话与用户消息；真实 CLI 的首次发送也通过。另复现 Ctrl+Enter 会在后台发送、保持新建页且不显示会话正文，符合固定界面的 `composer.submitInBackground` 快捷键逻辑。11月1日本人确认当时按的是 Ctrl+Enter。该现象已定位到后台发送快捷键；使用 Enter 或发送按钮即可立即进入对话，保留原有快捷键行为。

11月1日本人明确回复“现在更新”后，正式8765从 `cf69495a` 更新到 LifeKernel `main@ba8ec29936c9e6dc2c666ee00a512fae1f2dfff3`，网页进程为2508828，共享daemon1870678保持原启动标识。更新前确认其他会话无运行任务、当前正式页面无终端或未发送草稿，并持既有重型锁和固定数据目录的重启锁操作。原数据目录、主机登记和设置保留，已备份状态并准备旧版源码与构建产物供回退。本机HTTP与Tailscale HTTPS首页、入口及归档适配资源均返回200并确认加载 `/web-renderer-v2`。正式HTTPS归档页加载通过，页面异常和本站资源失败均为0；本机、fayu、hhu的只读会话列表及固定列表正常。运行版本保存在模块 `.local/deployment.json`，本次部署证据位于上述私人目录的 `deployment/`。

## 远程项目隐藏与重复添加提示（2026-10-31）

本人反馈侧栏看不到 `fayu-dev-tsk` 的 `datgs`，再次添加时提示该远程项目已经存在。只读核对确认：Yard 已保存 `/home/tsk/projects/datgs` 的项目登记，SSH 可访问且目录存在；当时该主机的连接开关为关闭（`autoConnect=false`）。固定 UI 会依据这个开关筛选可见远程项目，主机的实时 `Connected` 状态与该开关分别显示。

排查期间开关转为开启。独立浏览器页面随后确认侧栏恢复 `datgs`、`darpa_fullstack` 和 `datgs-backend`，并显示历史会话。遇到“已有项目但侧栏不可见”时，先检查 Settings → Connections 中对应主机的连接开关；开启后取消重复创建表单，回到 Home 使用原项目。本轮通过现有配置恢复显示，未变更产品源码或部署。
