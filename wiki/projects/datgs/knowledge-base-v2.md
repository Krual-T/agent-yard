---
type: Project Note
title: DATGS 知识库 v2
description: 分层生成主体已迁入，11月9日三项P2修复已随11月10日main部署5000/5006；通用能力仍有差异
tags: [work, datgs, knowledge-base, wiki, ontology]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-10T15:24:00+08:00
sources:
  - id: implementation-20261106
    resource: knowledge-base-v2/implementation-2026-11-06.md
    author: agent:jarvis
  - id: design-and-owner-feedback
    resource: knowledge-base-v2/design-discussions-2026-11.md
    author: agent:jarvis
  - id: earlier-proposals
    resource: knowledge-base-v2/early-proposals-and-references.md
    author: agent:jarvis
  - id: parity-review-20261109
    resource: ../../research/datgs/2026-11-09-knowledge-base-darpa-review.md
    author: agent:jarvis
---

# DATGS 知识库 v2

知识库 v2 服务 AI4SS 研究空间：多个项目共享资料与 Wiki，项目中的研究产出可经显式收藏或委托 Agent 维护回到空间。原文件保留格式和来源，Agent 在 Sandbox 中进行 Python/R 分析；空间资料、知识素材与 Wiki 提供相应操作入口。产品定义的演变及本人说明见[设计讨论](knowledge-base-v2/design-discussions-2026-11.md#本人已明确的意向)。

## 当前实施状态（2026-11-10）

11月9日按本人要求，对照DATGS后端`02cdac4b`、前端`e078949f`与DARPA后端`2c2317f8`完成源码审阅。分层Wiki生成的主要算法已迁入；审阅确认的搜索遗漏、生成引用上限和跨分页链接三项P2，随后按本人要求全部修复，并通过后端PR1017与前端PR1393普通合入`develop`。后端71个独立回归用例、前端25项定向回归与AI4SS类型检查通过，来源、合入提交及验证范围统一见[三项修复交付](knowledge-base-v2/implementation-2026-11-06.md#11月9日三项p2修复与合入)。URL、OCR/VLM、部分格式、取消、分块管理和检索配置仍有通用能力差异，完整证据与范围见[能力审阅](../../research/datgs/2026-11-09-knowledge-base-darpa-review.md)。

开发机5006在11月9日21时更新到包含PR1001的版本，API与后台worker检查通过，详见[开发机更新](knowledge-base-v2/implementation-2026-11-06.md#11月9日开发机5006更新)。11月10日本人要求合并收藏与连接验活PR并重新部署，5000/5006已更新到各自合并后的`main`，包含上述三项P2的前后端来源提交；实际版本、构建与进程及接口检查统一见[11月10日本机部署](ai4ss/ui/conversation-and-search.md#11月10日合入与本机部署)。本轮未重新调用模型生成Wiki，测试机运行版本没有复验。

截至11月6日23:01已保存的记录，主体前后端 PR 已合入 `develop`，共享5000/5006完成更新，独立5010/5016示例已关闭；任务工作树已回收，旧业务资料尚未迁入。最新部署、来源与合入提交、实际验收及恢复位置统一保存在[11月6日交付记录](knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)。本页引用该记录，后续远端状态仍需实时核验。

11月6日，本人上传的太湖蓝藻总体服务方案在索引写入阶段失败；开发机切换到云端 `algorag-22m` 后，该资料已恢复，得到33个可检索分块和10个 Wiki 页面。测试机同步配置后一度被出口 IP 白名单阻断，11月7日23时的只读请求已返回200。原件完整性、故障原因和两机配置见[故障及ES切换](knowledge-base-v2/implementation-2026-11-06.md#蓝藻文档故障与es切换2026-11-06)。

11月7日按本人授权，PR998、PR1001已分别普通合并至 `develop`；1001同步目标分支后处理文档与测试冲突，103项组合回归通过。PR998修复了用户名、密码字段被旧settings拒绝的问题，测试机真实配置加载成功，ES使用用户名密码认证、API Key为空。两次合入触发的流水线239、240，当晚因共享数据库已执行、仓库缺少的 `20261107_0001` 审验迁移而在停止服务前阻断。[当晚排查与合入](knowledge-base-v2/implementation-2026-11-06.md#env-部署失败排查2026-11-07)

11月8日下午准备公司周报时，只读复核发现后续流水线241、242分别于当日00:52:40、02:03:24结束，均为SUCCESS；242中的测试后端主机部署作业也成功，触发者为陈泽。最新可见状态已更新为部署流水线恢复成功。本轮没有复查实际运行进程、迁移恢复方式或知识库端到端流程，后续业务状态按具体核验确认。[11月8日核验](knowledge-base-v2/implementation-2026-11-06.md#11月8日部署流水线恢复)

## 用户怎样完成一次研究

1. 在[共享 AI4SS](http://localhost:5000/login?redirect=%2Fai4ss)进入空间，上传原格式文件并补说明，系统保存原件与资料身份。
2. Celery 解析、分块、建立检索索引并生成 Wiki；资料详情显示处理状态，失败任务可按持久记录重试。
3. 在 Wiki 阅读与追溯来源，或请项目 Agent 按空间和会话授权读取原件，在 Sandbox 中分析；输入、脚本和结果随执行保存。
4. 将有价值的成果、文件或对话选段收藏成知识素材，或明确委托 Agent 整理 Wiki。后台更新保护人工正文，编辑通过版本检查并保留历史。

真实样例已验证原件分析、成果收藏、计算来源与历史下载；连接部署后端的浏览器点击验收仍受工具异常阻断，正式 Artifact 发布也有未通过项。样例范围与具体结果见[交付验收](knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)和[入口说明](knowledge-base-v2/implementation-2026-11-06.md#共享入口与使用流程)。

## 当前范围与限制

- **兼容真实使用者。** 本人11月6日明确 AI4SS 当前没有使用者，本次发布的兼容性对象是旧 DATGS 客户端。相关旧登录、知识库、量化库、写作、审验、会话和工具按其真实消费者核查；旧 AI4SS 数据迁移沿用其当前优先级。[本人说明与核验](knowledge-base-v2/implementation-2026-11-06.md#旧客户端兼容性核查2026-11-06)
- **自动生成按单份资料处理。** DARPA分层生成代码已随PR1001合入，后续测试部署流水线已恢复成功，业务流程尚待本轮复验。跨资料消歧、矛盾对照与研究综合、稳定双链输出及研究语料评测继续待完善。主动删页政策待定，当前没有删页接口。[生成与并发边界](knowledge-base-v2/wiki-generation-and-concurrency.md)
- **专项数据解析按真实需求安排。** 本人已说明可先让 Agent 处理原件，CSV/XLSX 专项流程当前优先级不高；Agent 自动修复文件的既有设想尚待上线。[取舍与适用条件](knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)

## 设计、复盘方法与历史

| 需要回看什么 | 权威入口 |
| --- | --- |
| 与DARPA的完整能力比较、三项P2问题及审阅时运行快照 | [11月9日能力审阅](../../research/datgs/2026-11-09-knowledge-base-darpa-review.md) |
| 上传至Wiki全链路、并发控制、冲突与使用边界，11月7日源码核对 | [Wiki生成与并发](knowledge-base-v2/wiki-generation-and-concurrency.md) |
| 11月6日主体交付、验收、发布、主题修复、ES恢复及现场位置 | [交付与故障恢复](knowledge-base-v2/implementation-2026-11-06.md) |
| 本人定义、原格式分析取舍、设计阅读反馈与6日认可的交付方法 | [11月设计讨论与判断依据](knowledge-base-v2/design-discussions-2026-11.md) |
| 完整数据库与字段、接口、事务和失败恢复设计 | [总设计](../../research/ai4ss/2026-11-04-knowledge-schema/调研报告.md)、[实现设计](../../research/ai4ss/2026-11-04-knowledge-schema/实现设计.md) |
| 早期分类、用途模板、本体与目录建议，WeKnora当时源码事实 | [早期提案与外部参考](knowledge-base-v2/early-proposals-and-references.md) |

此前认可的交付改进继续待验证效果：由 Jarvis 先讲通一个实际任务的输入、处理与结果，再将字段和接口关联到各环节；下一次相关复盘观察本人是否仍需反复追问流程如何衔接。[本人认可及验证约定](knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)
