# agent

## 文档

* [DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) - Agent 角色边界、工具展示与材料阅读器；2026-10-23 Toaster 修复已合并部署，普通 Markdown 经前端代理上传解析成功，先前 400 尚未复现
* [DARPA 异步子智能体与消息投递](/semantic/entities/projects/darpa/agent/async-messaging.md) - 主子智能体异步协作、原轮次 checkpoint 继续、工具与提问恢复，以及消息和历史编辑
* [DARPA benchmarking 试用前对话清理](/semantic/entities/projects/darpa/agent/benchmarking-conversation-review.md) - 2026-10-21 按本人要求软删除全部 63 条主对话，剩余 0 条；评测快照保留，eval 当前使用 admin
* [DARPA 对标镜鉴应用与查询契约](/semantic/entities/projects/darpa/agent/benchmarking.md) - 业务定位、本体语义、固定知识库、应用上下文与引用链路的已确认边界
* [DARPA 引用自动补全与审阅](/semantic/entities/projects/darpa/agent/citation-sources.md) - write/edit 自动检查 Markdown 引用，按行列和原文片段反馈给调用作者；继续使用 SQLite，bash 保留手动校验
* [DARPA 提问与回答交互](/semantic/entities/projects/darpa/agent/clarification-ui.md) - 题内手写、选项与补充并存、提交恢复及界面部署记录
* [DARPA 对话容量与上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md) - 三分支交付：连续摘要、20,000 tokens用户原文、384000动态输出预算、双语Markdown与通用事件可见性
* [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) - DARPA 单项目评测；保留两套 24 题与 Codex 复核，清除额外裁判和测试残留，按概览、逐题结果、复核依据阅读
* [DARPA 平行对话：愿景、人物包与开发现状](/semantic/entities/projects/darpa/agent/persona.md) - 2026-10-24 前端临时仅开放局长，七人保留头像展示与只读历史；记录人物包、工程交付及咨询验收边界
* [DARPA 调研与写作协作](/semantic/entities/projects/darpa/agent/research-and-writing.md) - 2026-10-23 对标能力精简已合入 main 并部署：主助手清空 Skill，子智能体仅保留 BenchmarkingResearcherSubAgent；保留精简前能力盘点
* [DARPA Agent 模型配置与思考展示](/semantic/entities/projects/darpa/agent/thinking-model.md) - 模型调整已补入开发机 develop 并完成后端更新；写作用 Pro max，绘图用 GLM low，其余业务角色用 Flash max
