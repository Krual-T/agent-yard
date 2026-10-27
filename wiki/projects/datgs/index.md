# datgs

## 目录

* [incidents](incidents/)
* [nanwang](nanwang/)

## 文档

* [AI4SS 开发同步计划](ai4ss-development-plan.md) - 2026-10-27 按底层功能逐项决策；沿独立 PR 与本地组合验收，先精简测试分工，完整 worktree Docker 后置，复制 DARPA 会话实现
* [AI4SS 新页面模块与 API 清单](ai4ss-page-api-inventory.md) - 2026-10-27 按新页面需求核对研究领域、项目、任务、资源、执行历史、文件及成果接口，区分现成 API、扩展基础与结构化状态缺口
* [DATGS 后端目录重构与 develop 融合](backend-layout-refactor.md) - 2026-10-26 前后端主仓库已收拢到开发机 datgs/，预览服务已关闭、两个工作树已回收；后端重构已合入 develop
* [DATGS DOC 附件支持与默认写作模型调整](doc-attachments-and-writer-model.md) - 恢复 DOC 附件的 DOCX 优先和 PDF 兜底实现、默认 Writer 百炼 Pro 配置及待发布状态
* [DATGS 前端架构、版本组织与 DARPA 复用边界](frontend-architecture-and-variants.md) - 2026-10-27 明确迁入 DARPA 的通用 Agent 会话能力，AI4SS 独立组织产品 UI；记录共享边界、命名建议与 v2 接口适配
* [DATGS 图像理解能力设计](image-capability-design.md) - 恢复 view_image、视觉模型 fallback、图片附件、Agent 授权和评审稿的当前状态
* [DATGS 皮书学术检索与统一搜索账本设计](pishu-academic-search-design.md) - 恢复皮书学术工具接入、Sandbox SQLite 搜索账本、统一 citation 协议和 evidence-research 单文件收敛的已确认设计
* [DATGS 项目制领域模型收口](project-domain-model.md) - 恢复 Research Field、Project、Thread、Task 与 Sandbox 的已确认目标关系，以及当前 AI4SS 实现的偏差
* [DATGS RAG 部署与 MinerU 解析链路](rag-mineru-deployment.md) - 恢复 DATGS 线上与测试共用的 RAG Server、AutoDL Worker 登录入口，以及知识库、聊天附件、审验三条解析链路
* [DATGS 自动化测试与团队门禁治理](test-governance.md) - 10 月 27 日重提独立 PR 与本地组合验收，worktree 按影响范围验证；业务用例优先及移除 behavior 的决定尚待落实到 Skill 和门禁
* [DATGS 测试环境部署阻塞排查](test-shutdown-fix.md) - 恢复停止脚本误报修复、数据库版本超前兼容策略和测试机待部署状态
* [DATGS 智能撰写跨实例门禁取消故障](write-feature-gate-cross-instance.md) - 恢复 2026-08-28 本地智能撰写被旧后端实例以 write_disabled 取消的排查证据与后续处置
* [DATGS 写作 Assistant 统一 Agent Runtime 重构](writing-agent-prompts.md) - 恢复写作 Assistant 统一会话架构、阶段中间件、中文 Workspace、正文 checkpoint 与当前验证状态
