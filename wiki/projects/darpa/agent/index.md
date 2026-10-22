# agent

## 文档

* [DARPA Agent 角色、资源与平行对话](architecture.md) - Agent 角色边界、37 个工具展示、材料阅读器及八项 UI 优化；后续修复继续使用 agent-ui-polish 工作树
* [DARPA 异步子智能体与消息投递](async-messaging.md) - 主子智能体异步协作、原轮次 checkpoint 继续、工具与提问恢复，以及消息和历史编辑
* [DARPA benchmarking 试用前对话清理](benchmarking-conversation-review.md) - 2026-10-21 按本人要求软删除全部 63 条主对话，剩余 0 条；评测快照保留，eval 当前使用 admin
* [DARPA 对标镜鉴应用与查询契约](benchmarking.md) - 业务定位、本体语义、固定知识库、应用上下文与引用链路的已确认边界
* [DARPA 引用自动补全与审阅](citation-sources.md) - write/edit 自动检查 Markdown 引用，按行列和原文片段反馈给调用作者；继续使用 SQLite，bash 保留手动校验
* [DARPA 提问与回答交互](clarification-ui.md) - 题内手写、选项与补充并存、提交恢复及界面部署记录
* [DARPA 对话容量与上下文整理](context-memory.md) - ContextCompactMiddleware 重写待办：用户原文 20,000 tokens、Pi 摘要 Prompt、连续压缩与验收；附既有容量和事件规则
* [DARPA Agent 评测与 Langfuse 平台](evaluation.md) - DARPA 单项目评测；保留两套 24 题与 Codex 复核，清除额外裁判和测试残留，按概览、逐题结果、复核依据阅读
* [DARPA 平行对话：愿景、人物包与开发现状](persona.md) - Jarvis 负责产品与交付；R1–R6 覆盖第一人称、分批研究、应用边界与资料读取，全部 24 位正式局长完成充分调研的 soul 后结项
* [DARPA 调研与写作协作](research-and-writing.md) - 调研角色继承、通用与 DARPA 知识工具、模块待办及内容质量状态
* [DARPA Agent 模型配置与思考展示](thinking-model.md) - 模型调整已补入开发机 develop 并完成后端更新；写作用 Pro max，绘图用 GLM low，其余业务角色用 Flash max
