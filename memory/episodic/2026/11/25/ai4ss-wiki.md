---
type: Technical Note
title: AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复
description: 蓝藻开题报告因 Wiki 第 3 批连续三次校验失败而部分完成，手动重试复用成功批次后发布。后续修复加入严格 JSON Schema、字段级反馈和最多三轮自动恢复，合入 develop 时尚未部署。
tags:
- datgs
- ai4ss
- wiki
- incident
- retry
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md
  title: AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/6fb249d2a32c563d107199c645ab6926897e2115"
  title: "开发机运行工作树固定版本；核查抽取校验、检查点与任务领取机制"
- resource: "https://www.alibabacloud.com/help/en/model-studio/qwen-structured-output"
  title: "阿里云官方文档区分JSON Object与JSON Schema的结构约束及模型支持范围"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/cd140604a6be56d31416f50d01b75ecfcd79d711"
  title: "rebase后的PR1127来源版本，与运行版对比确认抽取、反馈和原文构建状态逻辑相同"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127"
  title: "严格结构输出、具体诊断反馈、有限续跑及最新develop兼容修复"
---

# AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复

### 为什么导读完成了，Wiki 还停在部分完成

少坤在“蓝藻分割方向”上传的《汤少坤 专业学位研究生论文计划及开题报告书.pdf》经 PaddleOCR-VL 解析得到 49 个片段。6 批共享摘要和整篇导读都已完成，Wiki 第 3 批却连续三次被拒。第一次有证据编号类型不符合整数要求，第二次至少一个主题没有留下引文充分支持的主张，第三次 `evidence_ids` 类型不符合列表要求，另有多余字段。现场未保留被拒主题正文和多余字段名。

开发机运行版 `6fb249d2` 使用 `deepseek-v4.1-flash-1017`，`json_object` 只约束 JSON 语法。程序把结构错误存入 `diagnostics`，重试却从异常的 `details` 取反馈，模型只收到通用错误码。批次耗尽尝试后，首轮写入 6 页并停在 `partial`，后台不会自动领取这个状态。

少坤手动重试 Wiki 后，系统沿用同一解析版本，复用 6 批摘要和其余 5 批 Wiki 抽取结果，只重做第 3 批抽取，再执行归组、规划和发布。本轮写入 5 页，状态转为 `published`。两轮写入数都包含旧页维护次数，不能相加当作新增页数。

### 修复怎样控制重试成本

共用入口改发严格 JSON Schema，向下一次请求反馈字段路径、错误类型和原因，保留本地严格解析、证据归属与引文支持检查。每批每轮最多尝试 3 次。前两轮仍需恢复时回到 `pending`，分别最早在 30 秒、120 秒后领取。Beat 每 60 秒补扫，实际启动还取决于 worker 是否空闲。第 3 轮耗尽后，本版本已有页面发布则为 `partial`，否则为 `failed`。手动重试清除延迟并重置轮次，单纯等待索引仍用 600 秒预算。

原故障批次的 8 行、3955 字符、18 条证据在隔离回放中经一次纠错生成 2 个主题。另用隔离 PostgreSQL 触发失败，Langfuse 回读的 3 次字段诊断与数据库一致。后端 PR1127 和前端 PR1463 已合入 `develop`，交付时开发机仍运行故障版本。

[阿里云官方文档区分JSON Object与JSON Schema的结构约束及模型支持范围](https://www.alibabacloud.com/help/en/model-studio/qwen-structured-output) · [rebase后的PR1127来源版本，与运行版对比确认抽取、反馈和原文构建状态逻辑相同](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/cd140604a6be56d31416f50d01b75ecfcd79d711)

延伸阅读　[DARPA 解析流程迁入 DATGS 的技术设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [AI4SS 原文入库缺少检索投影的恢复记录](/episodic/2026/11/24/ai4ss-index.md)

[《AI4SS 蓝藻开题报告的 Wiki 批次失败与重试恢复》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md)
