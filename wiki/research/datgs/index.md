# datgs

## 目录

* [2026-10-26-customer-configuration](2026-10-26-customer-configuration/)
* [2026-11-12-report-writing](2026-11-12-report-writing/)
* [2026-11-19-wiki-storage-ingest-agent](2026-11-19-wiki-storage-ingest-agent/)

## 文档

* [DATGS 前端 React 最佳实践审阅](2026-10-26-react-architecture-review.md) - develop@b8c97f35 部分符合 React 最佳实践；已复现大纲 Hook 顺序错误，优先修复缓存生命周期并收紧状态与模块边界
* [AI4SS 前端结构、重复实现与组件边界分析](2026-11-02-ai4ss-client-architecture.md) - 按既有Page与组件惯例收敛AI4SS，保留界面及原TypeScript基线；相同逻辑复用，同语义协议差异升级或原地兼容
* [AI4SS 与共享对话能力的目标目录及迁移清单](2026-11-03-ai4ss-target-structure.md) - 对照AI4SS引入前与迁入后的目录，记录PR1339移除顶层agent-conversation、共享运行能力及定制客户端UI的最终实现
* [DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）](2026-11-09-knowledge-base-darpa-review.md) - 保留DARPA能力比较与三项P2原审阅证据；11月9日三项已修复合入，通用能力差异继续保留
* [DATGS develop 与 WeKnora v0.9 的 Wiki 生命周期审阅](2026-11-17-wiki-v090-review.md) - 核对上传生成、目录归属、页面拆分与CRUD，发现重解析撤回、失败收口等行为差异及三项界面缺口
