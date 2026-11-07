---
type: Project Note
title: DATGS 知识库 v2
description: PR998尚未合入导致测试部署的ES账号密码ENV校验失败；主体交付、云端ES恢复与排查证据分页维护
tags: [work, datgs, knowledge-base, wiki, ontology]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-07T22:07:49+08:00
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
---

# DATGS 知识库 v2

知识库 v2 服务 AI4SS 研究空间：多个项目共享资料与 Wiki，项目中的研究产出可经显式收藏或委托 Agent 维护回到空间。原文件保留格式和来源，Agent 在 Sandbox 中进行 Python/R 分析；空间资料、知识素材与 Wiki 提供相应操作入口。产品定义的演变及本人说明见[设计讨论](knowledge-base-v2/design-discussions-2026-11.md#本人已明确的意向)。

## 当前实施状态（2026-11-07）

截至11月6日23:01已保存的记录，主体前后端 PR 已合入 `develop`，共享5000/5006完成更新，独立5010/5016示例已关闭；任务工作树已回收，旧业务资料尚未迁入。最新部署、来源与合入提交、实际验收及恢复位置统一保存在[11月6日交付记录](knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)。本页引用该记录，后续远端状态仍需实时核验。

11月6日，本人上传的太湖蓝藻总体服务方案在索引写入阶段失败；开发机按本人选择切换到云端 `algorag-22m` 后，该资料已恢复，得到33个可检索分块和10个 Wiki 页面。共用队列和数据库的测试机同步配置后，实测 ES 访问仍被出口 IP 白名单阻断，当时仍存在领取知识处理任务后失败的风险。两机部署使用尚待合入的鉴权修复 PR 998 来源。原件完整性、故障原因、两机配置与待处理条件见[故障及ES切换](knowledge-base-v2/implementation-2026-11-06.md#蓝藻文档故障与es切换2026-11-06)。

11月7日，潘孝权私聊与陈泽开发群反馈的 ENV 部署问题已通过流水线日志、测试机真实配置加载和两个源码版本的隔离复现核实：测试机 `.env` 已加入 ES 用户名、密码，最新 `develop@bf0d603a` 尚未包含支持这两个字段的 PR 998，加载时对这两个字段报 `extra_forbidden`，自动部署停在数据库迁移版本检查。PR 998 当前仍在审核，修复建议为先合入配套代码，再重跑部署；云端 ES 使用用户名密码认证时，API Key 保持空值。来源、复现范围及早期 Git 分叉故障见[11月7日排查](knowledge-base-v2/implementation-2026-11-06.md#env-部署失败排查2026-11-07)。本次未修改测试机或执行部署；上述 ES 白名单状态仍沿用11月6日记录，未重新验证。

## 用户怎样完成一次研究

1. 在[共享 AI4SS](http://localhost:5000/login?redirect=%2Fai4ss)进入空间，上传原格式文件并补说明，系统保存原件与资料身份。
2. Celery 解析、分块、建立检索索引并生成 Wiki；资料详情显示处理状态，失败任务可按持久记录重试。
3. 在 Wiki 阅读与追溯来源，或请项目 Agent 按空间和会话授权读取原件，在 Sandbox 中分析；输入、脚本和结果随执行保存。
4. 将有价值的成果、文件或对话选段收藏成知识素材，或明确委托 Agent 整理 Wiki。后台更新保护人工正文，编辑通过版本检查并保留历史。

真实样例已验证原件分析、成果收藏、计算来源与历史下载；连接部署后端的浏览器点击验收仍受工具异常阻断，正式 Artifact 发布也有未通过项。样例范围与具体结果见[交付验收](knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)和[入口说明](knowledge-base-v2/implementation-2026-11-06.md#共享入口与使用流程)。

## 当前范围与限制

- **兼容真实使用者。** 本人11月6日明确 AI4SS 当前没有使用者，本次发布的兼容性对象是旧 DATGS 客户端。相关旧登录、知识库、量化库、写作、审验、会话和工具按其真实消费者核查；旧 AI4SS 数据迁移沿用其当前优先级。[本人说明与核验](knowledge-base-v2/implementation-2026-11-06.md#旧客户端兼容性核查2026-11-06)
- **自动生成按单份资料处理。** 跨资料消歧、矛盾对照与研究综合，稳定双链输出、长文分层生成和真实研究语料评测继续待完善。主动删页政策待定，当前没有删页接口。[生成边界](knowledge-base-v2/implementation-2026-11-06.md#当前生成边界)
- **专项数据解析按真实需求安排。** 本人已说明可先让 Agent 处理原件，CSV/XLSX 专项流程当前优先级不高；Agent 自动修复文件的既有设想尚待上线。[取舍与适用条件](knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)

## 设计、复盘方法与历史

| 需要回看什么 | 权威入口 |
| --- | --- |
| 上传至Wiki全链路、并发控制、冲突与使用边界，11月7日源码核对 | [Wiki生成与并发](knowledge-base-v2/wiki-generation-and-concurrency.md) |
| 11月6日主体交付、验收、发布、主题修复、ES恢复及现场位置 | [交付与故障恢复](knowledge-base-v2/implementation-2026-11-06.md) |
| 本人定义、原格式分析取舍、设计阅读反馈与6日认可的交付方法 | [11月设计讨论与判断依据](knowledge-base-v2/design-discussions-2026-11.md) |
| 完整数据库与字段、接口、事务和失败恢复设计 | [总设计](../../research/ai4ss/2026-11-04-knowledge-schema/调研报告.md)、[实现设计](../../research/ai4ss/2026-11-04-knowledge-schema/实现设计.md) |
| 早期分类、用途模板、本体与目录建议，WeKnora当时源码事实 | [早期提案与外部参考](knowledge-base-v2/early-proposals-and-references.md) |

此前认可的交付改进继续待验证效果：由 Jarvis 先讲通一个实际任务的输入、处理与结果，再将字段和接口关联到各环节；下一次相关复盘观察本人是否仍需反复追问流程如何衔接。[本人认可及验证约定](knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)
