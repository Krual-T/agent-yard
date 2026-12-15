---
type: Note
title: Fayu 周报：2026-11-09 当周
description: 2026 年 11 月 9 日至 15 日，AI4SS 支持独立对话并行，DATGS 接入四类专报，法雨上线 Service Hub 并治理 Langfuse 存储。新确定的六类专报仍处于方案阶段。
tags:
- fayu
- weekly-report
- ai4ss
- datgs
- langfuse
- service-hub
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-09.md
  title: Fayu 周报：2026-11-09 当周（重写前全文）
- resource: "/episodic/2026/11/06/datgs-delivery.md"
  title: "DATGS 知识库 v2：11月6日交付与后续部署故障"
- resource: "/semantic/entities/projects/zhuanbao-writing-agent-team.md"
  title: "专报系列撰写智能体 Team"
- resource: "/semantic/entities/infrastructure/fayu-langfuse-performance.md"
  title: "Langfuse 部署、DARPA 轨迹观察与数据保留"
- resource: "https://lawftech.feishu.cn/wiki/Oh1swOEa7ifNV0kNKMBcow3inag"
  title: "公司周报1109🎞1113，11月15日按本人授权写入汤少坤一行，revision141核对正文、计划及16个PR链接"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1078"
  title: "11月15日读取仍在审阅，当前合并检查显示HAS_CONFLICT"
- resource: "https://lawftech.feishu.cn/wiki/Oh1swOEa7ifNV0kNKMBcow3inag#doxcnxhbZJqk31l4cLh4N1UqCth"
  title: "Fayu 周报：2026-11-09 当周 · 《1109🎞1113》"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1017"
  title: "后端1017"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1393"
  title: "前端1393"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1038"
  title: "后端1038"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1409"
  title: "前端1409"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1403"
  title: "前端1403"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1032"
  title: "后端1032"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045"
  title: "后端1045"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411"
  title: "前端1411"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1423"
  title: "前端1423"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1066"
  title: "后端1066"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1065"
  title: "南网1065"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1071"
  title: "后端1071"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1072"
  title: "南网1072"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/10"
  title: "Fayu 周报：2026-11-09 当周 · Service Hub 10"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1034"
  title: "DATGS后端1034"
---

# Fayu 周报：2026-11-09 当周

## AI4SS 与 DATGS 写作

AI4SS 将运行互斥缩小到单条对话，同一空间、项目内可并行研究，共享知识写入保留短锁和版本检查。空闲发送立即显示，运行中普通消息排入下一轮，引导即时投递，正式消息按 ID 去重。整轮收藏入口移至成功回答末尾，修复已提交 PR。存档连接借出前增加健康检查，经真实断连验证可继续读写。Wiki 搜索覆盖正文等字段，修复跨页定位和有效分块超过 10,000 时无法保存的问题。

DATGS 开发机接入对策建议、比较分析、形势研判、产业研究四类专报，完成受控材料从规划到正文的验证，比较分析仍有因果和引用问题。写作整理方案保留一次审验、至多一次返修，后端 PR 1078 周末仍在审阅且有合并冲突。

少坤后来参照《论内参型智库报告的撰写策略》确定政策建议、调查研究、形势研判、经验借鉴、事件回应、会议综述六个方向，已按体裁和七个写作维度整理索引。业务代码仍用原四类，连同通用长文和皮书共六个写作入口。

## Langfuse 与 Service Hub

ClickHouse 逻辑删除后仍占磁盘。按删除掩码回收后，生产卷在持续写入期间净减约 28.0 GiB，开发机回收约 732.7 MiB，并将物理回收纳入每日清理。减少重复 Agent 状态采集、限制摘要体积后，225 条合成长历史的完整 OTLP 导出量下降约 95%。归档失败时保留完整内容并继续执行。修复已合入主线和南网，生产增量节省尚待测量。

Service Hub 上线 HTTPS 入口，重建目录后区分项目、服务、实例与共享资源，逐字段保留来源，区分调用、投递和消费。已逐条录入开发机及工作台项目，实际采集过 DATGS 生命周期、Celery 队列和 Worker 响应，其他资产与关系仍需补齐。

公司周报写入 16 项工作及 16 个 PR 链接。下周计划处理写作 PR、细化六体裁、测量生产存储收益、验收真实研究流程及补录服务目录。

[公司周报1109🎞1113，11月15日按本人授权写入汤少坤一行，revision141核对正文、计划及16个PR链接](https://lawftech.feishu.cn/wiki/Oh1swOEa7ifNV0kNKMBcow3inag) · [11月15日读取仍在审阅，当前合并检查显示HAS_CONFLICT](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1078)

延伸阅读　[Fayu Service Hub开发、目录重建、部署与逐条入库](/semantic/entities/projects/company-dashboard.md) · [重复采集、摘要治理、量化对照及归档失败修复](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [意图合同、写作资源、审读修订与前后端PR](/semantic/entities/projects/datgs/writing-agent-prompts.md) · [对话并发、消息投递、收藏、连接池及开发机部署记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)

[《Fayu 周报：2026-11-09 当周》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-09.md)
