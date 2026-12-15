---
type: Research Report
title: LangGraph Agent 演示视频：叙事、排版与动画
description: 《从一次调用，到可控 Agent》用一份价格简报贯穿原生 HTTP、工具执行、ReAct、LangGraph 和中间件。第二版完成 30 镜、约 8 分 32 秒的演示片，并用本地执行测试和逐词时码核对技术细节与字幕。
tags:
- langgraph
- agent
- video
- motion-design
- technical-writing
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/presentation/agent-video.md
  title: LangGraph Agent 演示视频：叙事、排版与动画（重写前全文）
---

# LangGraph Agent 演示视频：叙事、排版与动画

少坤看过第一版后指出，开场没讲清主题，执行代码太简略，字幕偏慢，各环节之间也缺少联系。我把第二版的开头改成一份带图表和来源的价格简报，让观众先看到要交付什么。后面一直沿用这组价格、同一份 `messages` 和同一条执行路径。

### 让每项能力回答上一步留下的问题

原生 `fetch` 得到模型回复后，简报还缺最新价格。模型返回 `tool_calls`，宿主解析 JSON 字符串参数、校验并分派工具，按 `tool_call_id` 回填同轮全部结果，再调用模型。搜索后还要读网页，重复的步骤自然形成 ReAct 循环。需要中断后继续时，引入 LangGraph 的状态、节点、路由和 checkpoint。内存保存器只适合同进程演示。

计算和绘图需要 sandbox 执行脚本，价格口径与绘图方法由 `read_file` 按需读取 Skill。原文挤占上下文时，`task` 把检索交给独立子循环，只带回事实和来源。最后让搜索连续失败，在 LangChain `createAgent` 的 `beforeModel` 中检查状态，第三次结果后用 `jumpTo` 结束。片中每轮一次搜索，只统计主循环已完成的结果，并行和跨任务预算需另行汇总。

### 让观众跟得上执行过程

画面用 HTML、SVG、CSS 和 TypeScript 实现。代码面板连续保留位置，冷青标请求，暖金标结果，暖红标故障。透视、投影和视差用在空间切换，代码保持正面。1080p 下每段代码 2—9 行、32—34 px，字幕单行 44 px。语速调至 `+14%`，段间停 0.12 秒，镜尾停 0.25 秒。网页和 SRT 共用 edge-tts 的 1,271 个 WordBoundary 事件，219 条字幕完整且无重叠。

八项执行测试通过。本地 HTTP 示例发送五次请求、执行四个工具、形成十条消息，绘图脚本输出 SVG，三家月费差额为 60 USD。价格和模型回复均为固定教学数据，未部署云服务。56 段画面通过排版检查，成片 24 fps、12,295 帧，完整解码无误，旁白尚未人工试听。工程后来按临时产物迁出 Git。

[edge-tts WordBoundary 实现](https://github.com/rany2/edge-tts/blob/master/src/edge_tts/communicate.py) · [对话《LangGraph 演示片需求与开场、执行细节、节奏、连续性修改反馈》](conversation://codex/01a1f17a-9a33-7481-baca-85c4b1dd28c8)

[《LangGraph Agent 演示视频：叙事、排版与动画》的完整记录和引用](/archive/records/semantic/concepts/presentation/agent-video.md)
