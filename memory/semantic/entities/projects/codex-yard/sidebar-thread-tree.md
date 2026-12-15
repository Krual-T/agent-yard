---
type: Engineering Note
title: Yard 侧边对话与 Summary
description: Yard 将持久侧聊集中在父对话右上角 Summary 的原生 Side chats 中，点击后在右侧恢复。侧聊归属由 App Server 保存，模型身份需要单独写入历史，标题先取首条消息，再由模型按话题调整。
tags:
- codex-yard
- app-server
- sidebar
- side-chat
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-thread-tree.md
  title: Yard 侧边对话与 Summary（重写前全文）
- resource: "conversation://codex/01a2187c-2f50-72e0-93f5-4e9d6bd98cbb"
  title: "要求Summary的Outputs超过5项显示Show more及具体数量，并部署和同步GitHub"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/verification/report.json"
  title: "隐藏App安装与个人Codex配置后，真实CLI0.172.0通过六组Outputs浏览器检查，类型检查和561项测试通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/deployment/deployment-result.json"
  title: "正式8765部署54774d0e，保留共享daemon、定时任务、通知与原转发，HTTP及HTTPS资源核对通过"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/summary-outputs-20261126/deployment/online-result.json"
  title: "正式HTTPS前端配合隔离CLI0.172.0与临时文件接口完成六组验收，页面异常为0"
- resource: "https://github.com/Krual-T/codex-yard/commit/48b24d6e04939f12b73ac7fe364607abedc448ad"
  title: "独立Yard仓库main发布五项Outputs预览，公开目录树与本地模块一致"
- resource: "conversation://codex/01a213b4-5312-7153-9aed-c084759aaab7"
  title: "反馈侧边聊天似乎不知道自己的身份，要求核对与官方接入的差异"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/deployment/deployment-result.json"
  title: "正式8765发布c318fc79，保留共享0.169.1后端、调度配置、通知订阅与转发状态"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/deployment/online-result.json"
  title: "正式HTTPS验证首消息标题、身份入历史、原生工具改名与关闭刷新恢复；拦截模型发送并归档验收对话"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-native-identity-20261126/verification.json"
  title: "屏蔽桌面App与个人Codex配置后通过561项测试、三轮界面生命周期及18次侧聊模型请求身份检查"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-identity-20261126/result.json"
  title: "两个真实CLI的fork、热恢复和冷恢复模型请求对照"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-identity-20261126/injected-result.json"
  title: "原生thread/inject_items注入侧聊身份和边界后，两版本六次模型请求均保留说明"
- resource: "conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577"
  title: "本人认可样式，并要求给侧边对话重命名工具，让其自主改名"
- resource: "https://developers.openai.com/codex/app-server/"
  title: "App Server的fork、列表、父子筛选和实验协议说明"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-api-20261118/schema-comparison.json"
  title: "三个实际CLI版本生成协议的字段对照，另对比稳定与实验输出"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-api-20261118/probe-result.json"
  title: "独立0.169.1后端验证附属关系、隐藏、查询和重启恢复"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/vendor/codex-app/26.1013.40934/webview/assets/app-initial-a68277f60b93.js"
  title: "固定界面的侧边对话创建与关闭逻辑，通过普通shell静态检索核对"
- resource: "git://lifekernel/245f3212/projects/codex-yard/src/native/sidechat-thread-renderer.ts"
  title: "接入原生持久附属关系、父项展开和保留任务的关闭行为"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/sidechat/result.json"
  title: "独立CLI与固定界面的侧边对话生命周期验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/running-backend.json"
  title: "2026年11月18日12时14分重新握手确认共享App Server已为0.169.1"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/deployment/deployment-result.json"
  title: "按本人部署指令发布93c5df16，保留共享后端、通知与已有转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-threads-20261118/deployment/online-result.json"
  title: "正式HTTPS页面验证真实创建、关闭重开、刷新恢复与800px父子列表"
- resource: "git://lifekernel/f20332d2/projects/codex-yard/src/native/sidechat-thread-view.tsx"
  title: "复用原生Summary区块与列表，移除左侧包装及展开状态"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/verification.json"
  title: "干净归档在App与个人配置不可见环境通过345项测试、侧边对话、侧栏和真实CLI历史验收"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/deployment/deployment-result.json"
  title: "17时12分正式8765更新为f20332d2，保留共享后端、通知和原转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-20261118/deployment/online-result.json"
  title: "正式HTTPS验证Summary创建、关闭重开、刷新、父对话导航及800px显示"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/verification.json"
  title: "原生区块与右侧重开修订的干净归档验收记录"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/deployment-result.json"
  title: "19时10分正式8765更新为4dcd2295，保留共享后端、通知与已有转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-summary-ui-20261118/deployment/online-result.json"
  title: "正式HTTPS确认单一原生区块、右侧打开、父对话保留、刷新和800px显示"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/verification.json"
  title: "干净源码屏蔽桌面App与个人配置后通过347项测试、模型发出改名调用及历史回归"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/deployment/deployment-result.json"
  title: "20时45分正式8765更新为3096b160，保留后端、通知与原转发"
- resource: "file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/sidechat-self-title-20261118/deployment/online-result.json"
  title: "正式HTTPS通过真实MCP工具给调用的侧边对话改名，父标题保留，Summary和右侧标签更新"
- resource: "https://github.com/Krual-T/codex-yard/actions/runs/45852040568"
  title: "CI通过"
---

# Yard 侧边对话与 Summary

少坤最初希望父对话像目录一样容纳侧聊。看过展开按钮的实际效果后，他选择保留左侧原有列表，在右上角 Summary 中只显示一处原生 `Side chats`，样式跟随 `Sources`，文案随界面语言变化。区块有内容才出现，按父对话每页读取 50 条直接子项，与打开的标签按 ID 去重。点击后在右侧打开，主区保留父对话。关闭标签后任务可继续运行，重新打开沿用原会话。

## 持久归属与模型身份

CLI `0.169.1` 的实验协议支持持久附属关系。连接时启用 `experimentalApi`，对已有历史、采用本地 `paginated` 存储的父对话调用 `thread/fork`，设置 `attachToSource: true`、`ephemeral: false`、`excludeTurns: true`。普通列表隐藏附属会话，按 `attachedToThreadId` 查询可恢复子项。`forkedFromId` 表示历史复制来源，`parentThreadId` 用于子智能体的派生关系。`0.164.0` 缺少附属字段，空父对话尚无历史时也无法直接 fork。

少坤发现侧聊似乎不知道自己的身份。我核对了 React 创建入口和两版 CLI 的实际模型请求。入口漏了官方角色说明，且 `0.169.1`、`0.172.0` 即使收到 fork 指令覆盖，模型请求仍保留父指令和历史，缺少侧聊说明。修复版 `c318fc79` 在首发前通过 `thread/inject_items` 写入开发者说明，明确父历史供参考、勿继续父任务，修改工作区须由用户在侧聊中提出。隔离环境的 18 次脚本模型请求均收到说明，真实模型的遵循效果仍需实际使用观察。

## 标题与产出预览

React 新建侧聊时通过 `thread/name/set` 取首条消息首行，最多 240 字符，纯附件消息取首个附件名。后续可调用 `codex_app.set_thread_title` 自主改名，优先采用用户指定名称。省略 `threadId` 时只改调用者，Summary 与右侧标签同步。首发失败重试保留已有改名，旧侧聊未批量补写。

正式 8765 的 `54774d0e` 将 `Outputs` 默认预览从 50 项改为 5 项，超出时显示 `Show more (剩余数量)`。展开、追加产出、刷新和窄屏键盘操作均通过隔离 CLI `0.172.0` 验收，正式共享后端仍为 `0.169.1`。独立 GitHub `main` 对应 `48b24d6e`，CI 通过。

[对话《要求Summary的Outputs超过5项显示Show more及具体数量，并部署和同步GitHub》](conversation://codex/01a2187c-2f50-72e0-93f5-4e9d6bd98cbb) · [对话《删除重复的侧边对话区块，沿用原生英文Side chats和Sources样式，点击在右侧打开，并考虑侧边对话的名称》](conversation://codex/01a1ec52-0e6c-7960-9cd6-ec57d127b577)

[《Yard 侧边对话与 Summary》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/codex-yard/sidebar-thread-tree.md)
