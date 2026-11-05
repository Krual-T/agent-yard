# 2026-11-04-knowledge-schema

## 文档

* [DARPA 知识库数据库字段手册](darpa字段手册.md) - 基于 DARPA 后端固定提交核对 14 张知识库表的全部 228 个字段、约束、读写流程及数据库外依赖
* [WeKnora 知识库数据库字段手册](weknora字段手册.md) - 按固定源码提交核对 PostgreSQL 迁移、Go 模型与真实消费者，列出知识、Wiki、文件资源和直接支撑表的完整字段与读写关系。
* [AI4SS知识库用例的API、Service与Repository设计](实现设计.md) - 将29个目标用例关联到20组操作契约，明确HTTP与Agent入口、服务职责、仓储事务、复用依据和设计边界
* [AI4SS 知识库用例分析与可视化](用例分析.md) - 六组29个目标用例逐例可视化并关联API、Service与Repository契约，标记收藏政策与Wiki删页设计缺口
* [AI4SS 知识库数据库设计与 DARPA、WeKnora 对照](调研报告.md) - 对照 DARPA 与 WeKnora，采用14张基础表统一管理原文件，由Agent在Sandbox分析，说明收藏、来源及Wiki网络的字段与流程
