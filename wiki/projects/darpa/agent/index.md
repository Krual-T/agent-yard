# agent

## 文档

* [DARPA Agent 角色、资源与平行对话](architecture.md) - Agent 角色边界、共享对话导航、材料阅读器与双语摘要、Prompt 资源及 persona 业务定位
* [DARPA 异步子智能体与消息投递](async-messaging.md) - 主子智能体异步协作、原轮次 checkpoint 继续、工具与提问恢复，以及消息和历史编辑
* [DARPA benchmarking 试用前对话筛选](benchmarking-conversation-review.md) - 2026-10-21 只读核查 63 条主对话；建议留下 10 条、内部保留 40 条、软删除候选 13 条，尚未执行
* [DARPA 对标镜鉴应用与查询契约](benchmarking.md) - 业务定位、本体语义、固定知识库、应用上下文与引用链路的已确认边界
* [DARPA 引用自动补全与审阅适配方案](citation-sources.md) - write/edit 自动检查 Markdown 引用，按行列和原文片段反馈给调用作者；继续使用 SQLite，bash 保留手动校验
* [DARPA 提问与回答交互](clarification-ui.md) - 题内手写、选项与补充并存、提交恢复及界面部署记录
* [DARPA 对话容量与上下文整理](context-memory.md) - 256K 对话预算、容量展示、整理事件与摘要输入缺口
* [DARPA Agent 评测与 Langfuse 平台](evaluation.md) - DARPA 单项目评测；保留两套 24 题与 Codex 复核，清除额外裁判和测试残留，按概览、逐题结果、复核依据阅读
* [DARPA 平行对话：愿景、人物包与开发现状](persona.md) - 一个顾问 Agent 加可插拔人物包；2026-10-20 已有 Winchell 与共用对话能力，人物范围和回答质量仍待验收
* [DARPA 调研与写作协作](research-and-writing.md) - 调研角色继承、通用与 DARPA 知识工具、模块待办及内容质量状态
* [DARPA Agent 模型配置与思考展示](thinking-model.md) - 2026-10-20 Flash max、写作 Pro max、绘图 GLM low 与 view_image 调整已提交 PR #37；尚未合并部署
