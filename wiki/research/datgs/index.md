# datgs

## 目录

* [2026-10-26-customer-configuration](2026-10-26-customer-configuration/)

## 文档

* [DATGS 前端 React 最佳实践审阅](2026-10-26-react-architecture-review.md) - develop@b8c97f35 部分符合 React 最佳实践；已复现大纲 Hook 顺序错误，优先修复缓存生命周期并收紧状态与模块边界
* [AI4SS 前端结构、重复实现与组件边界分析](2026-11-02-ai4ss-client-architecture.md) - 按既有Page与组件惯例收敛AI4SS，保留界面及原TypeScript基线；相同逻辑复用，同语义协议差异升级或原地兼容
* [AI4SS 与共享对话能力的目标目录及迁移清单](2026-11-03-ai4ss-target-structure.md) - 对照AI4SS引入前与迁入后的目录，记录PR1339移除顶层agent-conversation、共享运行能力及定制客户端UI的最终实现
* [DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）](2026-11-09-knowledge-base-darpa-review.md) - 分层生成主体已迁入；核实Wiki检索、长文引用上限、分页链接问题及运行版本差异，记录通用能力缺项
