# knowledge-systems

## 文档

* [LLM Wiki 评测基准与知识库导入资料](/semantic/concepts/knowledge-systems/benchmarks.md) - 最新develop核对：开发机前后端落后15/33个提交，漏了批次归类确认流程；Wiki编译核心无变化。
* [WeKnora 知识库数据库字段手册](/semantic/concepts/knowledge-systems/weknora-fields.md) - 按固定源码提交核对 PostgreSQL 迁移、Go 模型与真实消费者，列出知识、Wiki、文件资源和直接支撑表的完整字段与读写关系。
* [LLM Wiki 的链接路径与工具兼容](/semantic/concepts/knowledge-systems/wiki-link-paths.md) - 对照文件相对链接、Wiki 根链接与双链，核实社区样本、OKF 版本和 LifeKernel 消费者，建议正文保留文件相对链接
* [Wiki RAG 方案比较与 LifeKernel 检索建议](/semantic/concepts/knowledge-systems/wiki-retrieval.md) - 比较 QMD 混合检索、上下文分段、目录树、Wiki 导航与图检索，建议先评估现成工具并复用已有 Wiki 结构
