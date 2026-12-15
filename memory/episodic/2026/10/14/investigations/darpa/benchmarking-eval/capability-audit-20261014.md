---
type: Research Record
title: Benchmarking 能力核查与真实材料走查
description: DARPA 知识库已能从模糊中文需求找到多条英文技术路线。Benchmarking 开发的主要缺口在项目与公告关系、命中原文定位、聊天引用和应用授权接入，现有材料支持先用专属 Skill 处理对标判断。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md
  title: Benchmarking 能力核查与真实材料走查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/capability-audit-20261014.md"
  title: "Benchmarking 能力核查与真实材料走查 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218"
  title: "场景候选"
---

# Benchmarking 能力核查与真实材料走查

为了判断 benchmarking 需要开发哪些能力，我在后端 `acd4c93`、前端 `f17b962` 上核对接口，并用已有账户权限只读走查真实材料。当时正式库有 825 个项目、13,922 份未删除文档，其中 13,921 份完成解析，关键词和向量检索均已启用。历史测试库已空，正式评测前需要重新匹配 `corpus.json` 的文档 ID。

### 从耗电问题找到可比较的路线

S01 假设用户在电池供电的小设备上做图像推理，尚未选芯片。中文查询提到减少处理器与内存间的数据搬移，找到了 OPTIMA、FRANC 和 IP2。把英文查询扩展到网络结构和数据表示，又发现 HyDDENN。前两项涉及内存与计算的组织，IP2 尝试减少传感器送往后端的数据，HyDDENN 从表示和运算方式入手。选择前最值得问的是哪些部件允许改动、功耗主要花在哪里。缺少己方负载、准确率、延迟和分项能耗，尚难判断差距或排序。

OPTIMA FAQ 将 MAM 能效限定在 300 K、完整 8-bit 整数 MAC 精度，100 TOPS、300 TOPS/W、20 TOPS/mm² 都是开发目标。宣讲材料中每次分类能耗降低 16 倍来自 STARnet 介绍的 2018 年 UIUC 工作。HyDDENN 的 100x 涉及特定应用下的综合延迟和预计 ASIC 功耗。比较时需要逐项找出陈述主体、阶段、指标和基线，生成摘要只用来找原文。

### 项目材料怎样才算找全

OPTIMA（`3493`）目录有 15 份文档、3 个公告。同一查询直接按项目过滤只得到项目介绍的 2 条命中，按关联公告得到 4 份材料的 6 条命中。两个过滤参数同时传入取交集，完整项目范围需要展开关系后取并集，并保留会话权限检查。

已有搜索、分页阅读、会话和附件能力可复用。Agent 还需要材料目录、标题与归属、从命中位置续读和可打开的聊天引用。固定知识库应由服务端解析，前后端注册新助手，普通用户权限仍待明确。暂未发现增建本体库或知识图谱的必要。此次人工组织了 5 次搜索、3 次读取，搜索均无降级。完整 Agent、模型评分和浏览器交互尚未验证，应用实现方案也未编写。

延伸阅读　[Benchmarking 端到端评测](/semantic/entities/projects/darpa/benchmarking-eval/README.md)

[《Benchmarking 能力核查与真实材料走查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md)
