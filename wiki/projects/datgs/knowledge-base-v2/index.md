# knowledge-base-v2

## 文档

* [DARPA 解析流程迁入 DATGS 的技术设计](darpa-parsing-migration-design.md) - 11月25日两端解析PR已rebase到最新develop，迁移与任务模式兼容修复通过，开发服务继续运行11月24日验证版本
* [DATGS 知识库 v2：11月设计讨论与判断依据](design-discussions-2026-11.md) - 保留11月设计讨论、流程解释反馈，以及7日明确要求直接迁入DARPA生成器的纠正与执行入口
* [DATGS 知识库 v2：早期提案与外部参考](early-proposals-and-references.md) - 保存11月2—4日用途模板、知识素材、本体与目录候选及WeKnora源码参考，供回看取舍
* [DATGS 知识库 v2：11月6日交付与后续部署故障](implementation-2026-11-06.md) - 保存主体交付与部署故障；11月9日三项P2已修复合入，11月10日随main部署5000/5006
* [AI4SS 原文入库缺少检索投影的恢复记录](original-index-recovery-20261124.md) - 11月24日真实PDF已走PaddleOCR；补齐独立检索表及pg_trgm后，PDF与DOCX的索引、导读和Wiki均恢复完成
* [DATGS Wiki 的生成链路、并发与冲突](wiki-generation-and-concurrency.md) - 连接11月25日Wiki字段反馈与有限续跑修复；区分待合入PR、开发机运行版及11月24日构建快照，保留两轮Map、共享摘要及profile/Wiki分支的依据
* [AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复](wiki-map-retry-20261125.md) - 11月25日查明第3批Wiki抽取失败机制；已在PR1127修复严格Schema、字段反馈与三轮延迟续跑，真实原批回放和Langfuse回读通过，尚未合并部署
