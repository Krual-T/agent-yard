---
type: Note
title: DARPA 提问与回答交互
description: DARPA 提问面板替换普通聊天输入框，每题可独立选择、手写或补充，整组确认后提交。少坤把“正在思考”定位为统一的等待反馈，用户无需分辨内部执行阶段。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/clarification-ui.md
  title: DARPA 提问与回答交互（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA 提问与回答交互"
- resource: "conversation://codex/01a144ce-4af7-7c31-b97a-bd91a00c4f4a"
  title: "DARPA 提问与回答交互"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "DARPA 提问与回答交互"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=9094c008"
  title: "DARPA 提问与回答交互"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=904ab09c"
  title: "DARPA 提问与回答交互"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=e6ac9c7e"
  title: "DARPA 提问与回答交互"
---

# DARPA 提问与回答交互

少坤希望在对话中直接看懂每个回答对应哪道题。问题像普通模型消息一样追加在左侧，右侧回答气泡在每项答案上方用灰字显示题目。历史问答保持可见，其他处理过程可以折叠。

提问期间，题卡替换底部聊天输入框，普通消息草稿和附件继续保留。点击选项下方的“告诉 Agent 其他意见”，就在题内展开输入框。每题分别保存选项、手写内容和展开状态，允许选项与补充并存，切题或收起后内容仍在。选项文字不会复制进输入框。

单选后自动前进，最后一题等待提交。多选和手写通过“下一题”继续，Enter 用于换行。面板显示“已回答 n / m”，可返回修改，全部答完才启用“提交回答”。提交期间禁止重复操作，失败保留答案。曾出现两个“其他”，其中“其他（我来说明）”由模型提供，带括号的标签避开了服务端的完整匹配，固定手写入口也随之出现。该版保留了模型选项。

Agent 主页面和平行对话页共用底部核验提示，全页只出现一次。提交后立即显示“正在思考”，有流式内容或工具执行时收起。加载会话期间显示连接中，订阅重试耗尽才提示断线。内容不足一屏时保持自动跟随。

开发机 `develop@e6ac9c7e` 已构建并重启前端，沿用原回答接口。7 项交互回归、类型检查和改动文件 ESLint 通过，浏览器实际操作尚未复验。

延伸阅读　[DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md)

[《DARPA 提问与回答交互》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/clarification-ui.md)
