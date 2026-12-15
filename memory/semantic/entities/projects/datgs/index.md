# datgs

## 目录

* [2026-10-26-customer-configuration](/semantic/entities/projects/datgs/2026-10-26-customer-configuration/index.md)
* [2026-11-19-wiki-storage-ingest-agent](/semantic/entities/projects/datgs/2026-11-19-wiki-storage-ingest-agent/index.md)
* [ai4ss](/semantic/entities/projects/datgs/ai4ss/index.md)
* [incidents](/semantic/entities/projects/datgs/incidents/index.md)
* [knowledge-base-v2](/semantic/entities/projects/datgs/knowledge-base-v2/index.md)
* [nanwang](/semantic/entities/projects/datgs/nanwang/index.md)
* [training](/semantic/entities/projects/datgs/training/index.md)

## 文档

* [AI4SS 前端结构、重复实现与组件边界分析](/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md) - 按既有Page与组件惯例收敛AI4SS，保留界面及原TypeScript基线；相同逻辑复用，同语义协议差异升级或原地兼容
* [AI4SS 开发同步（2026年11月2日）](/semantic/entities/projects/datgs/2026-11-02-development-sync.md) - 回顾10月26日至11月1日的会话底层、产品页面和研究流程联调，附会前环境更新与后续分工建议
* [AI4SS 与共享对话能力的目标目录及迁移清单](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md) - 对照AI4SS引入前与迁入后的目录，记录PR1339移除顶层agent-conversation、共享运行能力及定制客户端UI的最终实现
* [AI4SS 开发进展与历史入口](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss-development-plan.md) - AI4SS最近进展的专题入口及10月27—31日设计、集成和验收历史
* [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) - 前端页面与组件约定及历史；5000／5006的当前部署来源统一见对话与搜索页
* [AI4SS 前端接口复用与 mock 开发约定](/semantic/entities/projects/datgs/ai4ss-frontend-contract.md) - 复用DARPA会话客户端；FE4与E/D已交独立PR，补充压缩上下文后的继续与重发拒绝边界及断流恢复约定
* [DATGS 会话结束流程与客户端版本兼容](/semantic/entities/projects/datgs/ai4ss-harness-lifecycle-review.md) - PR935已合入并保留v1接续；10月31日FE4与E/D临时集成已完成v2真实UI验收，完整SSE录制回放继续后置
* [AI4SS 消息盒子按轮次接续设计](/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md) - 消息到达与轮次收尾定向接续，移除全库扫描；PR973已合入72e42226并部署5006，434项回归通过
* [AI4SS 新页面模块与 API 清单](/semantic/entities/projects/datgs/ai4ss-page-api-inventory.md) - 2026-10-27 按新页面需求核对研究领域、项目、任务、资源、执行历史、文件及成果接口，区分现成 API、扩展基础与结构化状态缺口
* [AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计](/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md) - AI4SS 对话和项目文件预览可直读 sandbox 图片，publish 为可选；中文布局与 HTML 图表导出已交付
* [AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) - 按专题和原编号查找UI反馈、修复、验收及截图依据
* [DATGS 后端目录重构与 develop 融合](/semantic/entities/projects/datgs/backend-layout-refactor.md) - 2026-10-26 前后端主仓库已收拢到开发机 datgs/，预览服务已关闭、两个工作树已回收；后端重构已合入 develop
* [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md) - 前后端以develop交付；11月25日解析PR已rebase，源码与在线旧构建分开记录，5000/5006服务保持运行
* [DATGS DOC 附件支持与默认写作模型调整](/semantic/entities/projects/datgs/doc-attachments-and-writer-model.md) - 恢复 DOC 附件的 DOCX 优先和 PDF 兜底实现、默认 Writer 百炼 Pro 配置及待发布状态
* [DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md) - AI4SS沿用既有Page与组件模式、原TypeScript版本和现有界面；相同逻辑复用，同语义异协议通过v2升级或原地兼容收敛
* [DATGS 图像理解能力设计](/semantic/entities/projects/datgs/image-capability-design.md) - 恢复 view_image、视觉模型 fallback、图片附件、Agent 授权和评审稿的当前状态
* [DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md) - 11月24日与陈泽明确分工：少坤优先社科知识构建并核查抽取、摘要与格式流程；陈泽负责检索、推理及索引进度显示
* [DATGS 皮书学术检索与统一搜索账本设计](/semantic/entities/projects/datgs/pishu-academic-search-design.md) - 恢复皮书学术工具接入、Sandbox SQLite 搜索账本、统一 citation 协议和 evidence-research 单文件收敛的已确认设计
* [DATGS 项目制领域模型收口](/semantic/entities/projects/datgs/project-domain-model.md) - 恢复 Research Field、Project、Thread、Task 与 Sandbox 的已确认目标关系，以及当前 AI4SS 实现的偏差
* [DATGS RAG 部署与 MinerU 解析链路](/semantic/entities/projects/datgs/rag-mineru-deployment.md) - 恢复 DATGS 线上与测试共用的 RAG Server、AutoDL Worker 登录入口，以及知识库、聊天附件、审验三条解析链路
* [DATGS 自动化测试与团队门禁治理](/semantic/entities/projects/datgs/test-governance.md) - PR 925 已合入 develop，交付轻量 Hook、显式按影响测试和 ISTQB 清单；325 个存量测试文件按模块迁移，CI 后置
* [DATGS 测试环境部署阻塞排查](/semantic/entities/projects/datgs/test-shutdown-fix.md) - 恢复停止脚本误报修复、数据库版本超前兼容策略和测试机待部署状态
* [DATGS 智能撰写跨实例门禁取消故障](/semantic/entities/projects/datgs/write-feature-gate-cross-instance.md) - 恢复 2026-08-28 本地智能撰写被旧后端实例以 write_disabled 取消的排查证据与后续处置
* [DATGS 写作 Assistant 统一 Agent Runtime 重构](/semantic/entities/projects/datgs/writing-agent-prompts.md) - 恢复写作 Assistant 统一会话架构、阶段中间件、中文 Workspace、正文 checkpoint 与当前验证状态
* [白山撰写界面的组件与 API 映射](/semantic/entities/projects/datgs/writing-ui-api-map.md) - 箴研问答组件、阶段与运行API、标题旁产出入口、成稿批注和对话改稿映射
* [白山智能撰写 UI 设计参考](/semantic/entities/projects/datgs/writing-ui-design.md) - 标题旁图标回看各阶段产出；复用箴研问答样式，成稿阅读批注与对话改稿
