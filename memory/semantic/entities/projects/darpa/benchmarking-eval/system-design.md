---
type: Research Record
title: Benchmarking 专项评测：数据、执行、判分与页面设计
description: DARPA 自建专项评测采用 Codex Skill 主持、真实 Sessions 执行、独立上下文评审的分工，重点解决多轮事实披露、结果恢复和历史重评。首版模块、工具和页面已部署，后来通用管理迁至 Langfuse，真实应用执行与业务裁决逻辑继续沿用。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/system-design.md
  title: Benchmarking 专项评测：数据、执行、判分与页面设计（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/system-design.md"
  title: "Benchmarking 专项评测：数据、执行、判分与页面设计 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/case-format.example.json?versionId=dedd8351-5393-4e4b-95c8-528e10c8df49"
  title: "Benchmarking 专项评测：数据、执行、判分与页面设计 · case-format.example.json"
---

# Benchmarking 专项评测：数据、执行、判分与页面设计

少坤选定 Codex Skill 主持评测。自建首版通过 `/agent/evaluation` 进入独立全屏管理页，评测对象是关闭联网的 `benchmarking/default` 应用能力。专项模块、CLI、Skill 和页面已合入开发机 `develop` 并部署。后来 Langfuse 接管题集与结果管理，原系统的执行和裁决设计仍解释了这些成绩怎样产生。

### 谁能看到什么

被测应用收到首问、已披露事实和用户提供的附件，在完整知识库里寻找候选。Codex 主持只看公开输入、模拟用户状态和预算，答复追问时选择事实 ID 或 `unknown`，由服务端发送原文。独立评审才读私有参考包。首版共用管理员鉴权，正式盲测还需要未接触参考答案的主持上下文。

原系统用 `agent_eval_cases`、`agent_eval_datasets`、`agent_eval_runs`、`agent_eval_run_items`、`agent_eval_reviews` 分存题目版本、题集版本、批次、逐题尝试和评审。发布后冻结题目与清单。换参考证据或规则可对完整旧快照追加评审，公开输入、附件、用户事实、应答策略或预算改变则重跑。人工裁决优先，后来的模型建议保留在独立记录中。

### 主持中断后怎样续跑

`run-benchmarking-eval` 通过 CLI 调用真实 Sessions。创建批次只准备记录，Codex 负责启动、观察、应答、推进固定消息和收卷。主持退出后已接受的轮次继续执行，下一题等待主持恢复。响应丢失时按原 `request_id`、`msg_id` 和轮次版本核实提交，身份未明时暂停重发。取消先保存意图，核实主子会话终止后才结束。恢复和重启沿用原截止时间。

收卷须确认所有轮次终结、没有排队消息和未答问题，再保存公开对话、工具证据与用量的不可变快照。正常启动后的模型或工具故障计失败。缺权限或资料记 `blocked_setup`，泄题、模拟应答错误或配置被改导致无法评价记 `invalid`，主动取消另列。

首版做过结构、恢复、固定后续输入、快照和仓储定向测试。正式版本比较还需把原件、索引和数据库固定为同一资料基线，统一应用与主持配置、重复次数、预算和评分版本，并分别完成参考答案业务审阅及裁判校准。

延伸阅读　[Benchmarking 评测系统实施记录](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md) · [S01 评审包 v2：低功耗 AI 路线建议](/semantic/entities/projects/darpa/benchmarking-eval/s01/review-pack-v2.md) · [路线建议评分规则 v2](/semantic/entities/projects/darpa/benchmarking-eval/route-advice-metrics-draft-20261016.md)

[《Benchmarking 专项评测：数据、执行、判分与页面设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/benchmarking-eval/system-design.md)
