---
type: Research Report
title: LangGraph Agent 演示视频：叙事、排版与动画
description: 从原生 HTTP 与工具回填细节到 LangGraph 生命周期控制，记录演示片的连续叙事、空间动画、逐词字幕与实现验证
tags: [langgraph, agent, video, motion-design, technical-writing]
status: draft
sources:
  - resource: conversation://codex/01a1f17a-9a33-7481-baca-85c4b1dd28c8
    author: human:tang-shaokun
    title: LangGraph 演示片需求与开场、执行细节、节奏、连续性修改反馈
  - resource: https://schoolofmotion.com/blog/match-cuts
    title: School of Motion 匹配剪辑
  - resource: https://schoolofmotion.com/blog/working-with-cameras-in-cinema-4d
    title: School of Motion 镜头与空间
  - resource: https://docs.langchain.com/oss/javascript/langchain/middleware/custom
    title: LangChain 自定义中间件
  - resource: https://github.com/rany2/edge-tts/blob/master/src/edge_tts/communicate.py
    title: edge-tts WordBoundary 实现
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# LangGraph Agent 演示视频

2026 年 11 月 19 日，汤少坤要求用 HTML、CSS、TypeScript 制作 Agent 演示视频：从原生模型调用、工具调用和 ReAct 讲到框架，之后因任务中的具体问题逐项加入 sandbox、Skill、子智能体，最后用控制循环生命周期的需求引出中间件。另要求减少小字、明确每镜布局与配色转场，并使用 `ai-writing-rules` 修改整体表述。

对第一版的反馈是：开头没有表达主题，执行代码过于简略，字幕偏慢，环节联系不足，动画需要更有电影感。第二版据此改为《从一次调用，到可控 Agent》：30 镜、56 段旁白、约 8 分 32 秒；先充分展开原生实现，再逐步减少重复的编排细节。源码和可运行例子位于 `tmp/langgraph-agent-film/`（做着玩的演示工程，已于 2026-12-09 清理 `node_modules/` 并按临时产物规则迁出 Git）。第一版的 23 镜浅色方案作为历史产物保留。

## 故事怎样连续推进

开场先展示带来源和图表的价格简报，明确视频将解释这项任务怎样执行。同一个任务、同一组价格、同一个 messages 和同一条执行链贯穿后续镜头。每次承接已完成的结果，再提出新增要求。

| 已完成 | 当前问题 | 下一步 |
| --- | --- | --- |
| 原生 fetch 拿到模型回复 | 任务需要最新价格来源 | 实现搜索函数并声明工具 schema |
| 模型返回 tool_calls | 宿主需要执行并让模型看见结果 | 解析参数、校验、分派、按 tool_call_id 回填 |
| 一次搜索完成 | 还要读原网页并继续选择行动 | 把相同步骤写成 ReAct 循环 |
| 原生循环完成回答 | 中断后需要恢复下一步，编排逐渐增多 | LangGraph 节点、路由与 checkpoint |
| 网络任务得到价格与引用 | 交付物还缺计算与图表文件 | execute 与 sandbox |
| 单次简报可完成 | 价格口径和绘图方法需要复用 | read_file 按需读取 Skill |
| 检索页面增多 | 主上下文积累原文与中间过程 | task 委派独立子循环，取回事实与来源 |
| 各项能力能组合 | 搜索持续失败，模型仍想继续 | beforeModel 检查状态，第三次结果后结束 |

这采用问题驱动的解释结构。3Blue1Brown 的公开创作建议强调先建立问题和动机；YouTube 的留存文档提示开头需要兑现视频承诺。因此本片用成果建立目标，用真实执行步骤解释机制。这是制作判断，观看吸引力仍需观众反馈。[创作建议](https://www.3blue1brown.com/about/)，[YouTube 留存说明](https://support.google.com/youtube/answer/9314415)

## 剪辑与空间动画的调研

School of Motion 的匹配剪辑资料讨论用形状、位置、构图和动作建立相邻镜头的联系；其转场教程介绍硬切、动作衔接、缩放、匹配与形变。本片保留简报、模型核心和消息路径的外观，连续代码镜头保留面板位置，改变构图时才做前后景推移。[匹配剪辑](https://schoolofmotion.com/blog/match-cuts)，[六类转场](https://schoolofmotion.com/blog/six-essential-motion-design-transitions-tutorial)

镜头资料把空间观感与焦距、镜头位置、景深和运动路径联系起来。CSS 实现据此使用透视面板、分层灯光、边缘反射、地面投影与轻微视差。框架接管时合拢已讲过的职责，sandbox 画出环境边界，子智能体保留独立任务空间。镜头运动服务于当前动作，代码正文保持正面可读。[镜头资料](https://schoolofmotion.com/blog/working-with-cameras-in-cinema-4d)，[分层视差](https://schoolofmotion.com/blog/3d-photo-after-effects)

本次阅读了公开教程、创作建议及课程介绍，没有完整观看付费课程或对某支影片逐帧复刻。课程中的材质、灯光和匹配剪辑方法作为视觉参考；产物使用原生 HTML/SVG/CSS 实现。[标题序列课程介绍](https://schoolofmotion.com/courses/the-curious-craft-of-demo-reel-titles)

## 布局、字号与配色

具体规则在源码目录的 `制作规范.md` 维护，下表提供入口摘要。所有字号对应 1920 × 1080 成片。

| 内容 | 第二版安排 |
| --- | --- |
| 开场 | 左侧两行主题，约 126 px；右侧同一份图表简报 |
| 主体标题 | 固定左上，约 74 px，一行 |
| 原生代码 | 左侧约 63%，每段 2–9 行，约 32–34 px；右侧 2–4 条执行输出 |
| 机制图示 | 3–4 个主要对象，标签约 32–38 px |
| 承接和阶段 | 一句承接约 32 px；底部八阶段约 34 px |
| 字幕 | 单行约 44 px，实际最长 19 个字符；完整英文词 |

深蓝 `#07101A` 为背景，面板 `#102335`，主字 `#EDF3F7`；冷青表达活动请求与路径，暖金表达结果与文件，暖红表达具体故障。移除代码行号、片内脚注、微型重复代码和解释性页脚。尺寸是本片经截图验证后的制作选择，创作资料没有给出通用的中文标题字数和字号标准。[排版建议](https://schoolofmotion.com/blog/tiny-typography-decisions-motion-graphics)，[字幕与观看尺寸](https://bbc.github.io/gaad/how_big_should_subtitles_be/index.html)

## 配音与实际时码

语速由第一版的 `+5%` 调整为 `+14%`，段间停顿改为 0.12 秒、镜头末尾 0.25 秒。字幕使用 edge-tts 返回的 WordBoundary，逐词对齐原文，生成网页和 SRT 共用的时间；已生成音频的字幕时间不再按字数分配。字幕首词提前 40 毫秒，当前词轻微提亮。若元数据覆盖不完整，生成脚本直接报错。[WordBoundary 参数说明](https://github.com/rany2/edge-tts/issues/420)，[实现源码](https://github.com/rany2/edge-tts/blob/master/src/edge_tts/communicate.py)

全片为 219 条字幕、1,271 个词事件，原文完整、字幕无重叠。八个阶段有低音量原创过渡音，干净旁白另行保留。语音尚未经过人工试听。

## 技术口径与验证

原生部分按 Chat Completions 展示 role、HTTP headers、JSON body、choices、tool_calls、JSON 字符串 arguments、工具注册表与 tool_call_id。宿主负责校验、执行和回填；同轮全部结果完成后，再调用模型。[函数调用文档](https://developers.openai.com/api/docs/guides/function-calling)

LangGraph 显式图保存状态与下一节点；LangChain createAgent 基于 LangGraph 运行标准循环。中间件采用 createMiddleware、beforeModel、canJumpTo 与 jumpTo。内存保存器适用于同进程演示，跨进程恢复需要持久化后端。也可以直接在图中添加计数和条件路由；本片沿已有标准 Agent 加入中间件。[LangGraph Quickstart](https://docs.langchain.com/oss/javascript/langgraph/quickstart)，[中间件概览](https://docs.langchain.com/oss/javascript/langchain/middleware/overview)，[自定义中间件](https://docs.langchain.com/oss/javascript/langchain/middleware/custom)

Skill 提供方法和可选脚本，sandbox 提供执行环境，子智能体运行独立循环。片中用 task、read_file、execute 展示当前任务的组合关系。搜索预算统计当前主循环已完成的搜索结果，每轮一次；并行搜索和跨子任务总预算需要额外汇总。[Skill](https://docs.langchain.com/oss/javascript/deepagents/skills)，[sandbox](https://docs.langchain.com/oss/javascript/deepagents/sandboxes)，[子智能体](https://docs.langchain.com/oss/javascript/deepagents/subagents)

八项执行测试通过，覆盖多工具结果 ID 对应、错误回填和步数限制、LangGraph 状态保存、三次失败后结束、并发请求预算隔离、本地 HTTP 完整循环、按保存节点继续且不重复已完成的工具调用，以及 Skill 绘图脚本的计算和来源保留。HTTP 示例真实发送五次本地请求、执行四个工具、产生十条消息，事件记录可供核对。Skill 原文件和标准库绘图脚本已补齐，实际输出 SVG，三家最高与最低月费差额为 60 USD。模型回复和 A/B/C 价格使用固定教学数据；sandbox、Skill 和子智能体部分是机制演示，未部署云服务。

全部 56 段画面检查无代码裁切或结果区域越界；219 条字幕已逐条检查完整性和页面宽度。播放器的播放/暂停、逐段跳转、章节、资料切换和 390 px 页面宽度通过验证。成片为 1920 × 1080、24 fps、12,295 帧、30 个章节，约 44.5 MB；完整音视频解码无错误，已抽查编码后的开头、框架与结尾画面。新版网页与媒体保存在仓库忽略目录 `tmp/langgraph-agent-film-v2-20261119/`，旧版独立保留。

## 实现入口

- 源码与操作说明：`tmp/langgraph-agent-film/README.md`。
- 画面制作约定：同目录 `制作规范.md`。
- 旁白、步骤代码和运行状态：`src/story.ts`；画面与动画：`src/visuals.ts`、`src/style.css`。
- 实际 HTTP 事件记录：`examples/05-execution.ts`，运行 `npm run trace` 生成。
- 逐词配音：`scripts/narrate.py`；声音合成：`scripts/mix-audio.py`。
- 画面与字幕检查：`scripts/render.ts --preview`、`scripts/verify-film.ts`；成片导出：`scripts/render.ts`。
- 调研日期：2026 年 11 月 19 日。API 同时以项目锁定的 TypeScript 包构建与执行结果核对。
