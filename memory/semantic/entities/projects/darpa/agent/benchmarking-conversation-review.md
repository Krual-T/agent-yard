---
type: Conversation Review
title: DARPA benchmarking 试用前对话清理
description: "2026-10-21 按本人要求软删除全部 63 条主对话，剩余 0 条；评测快照保留，eval 当前使用 admin"
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a15c68-6cc0-7581-b1fa-95937d134313
    author: human:tang-shaokun
  - id: database-inventory
    resource: command://ssh/darpa-test/2026-10-21-benchmarking-readonly-inventory
    author: system:postgresql
  - id: cleanup-execution
    resource: command://ssh/darpa-test/2026-10-21-benchmarking-cleanup
    author: agent:jarvis
  - id: application-source
    resource: git://darpa_backend/d37c5e1503e3/app/modules/agent/sessions/repositories/agent_session_thread_repository.py
    author: project:darpa
  - id: owner-visibility
    resource: git://darpa_backend/d37c5e1503e3/app/modules/user/identity.py
    author: project:darpa
  - id: evaluation-identity
    resource: command://ssh/fayu-dev-tsk/2026-10-21-benchmark-evaluation-identity-audit
    author: agent:jarvis
---

# DARPA benchmarking 试用前对话清理

2026-10-21，汤少坤准备让别人试用 benchmarking，要求统计现有对话并筛选。首次核查共 63 条，Jarvis 曾建议保留 10 条作为样例、内部保留 40 条、软删除 13 条。本人随后表示保留案例的历史也有问题，决定全部删除，并询问试用账号与 eval 执行账号。

已通过业务接口软删除这批 63 条主对话。删除后数据库确认 `benchmarking/default` 未删除主对话为 **0 条**，原筛选建议已结束。

## 执行范围与结果

删除条件为此前已列出的固定 63 个 ID，全部属于 `admin`（用户 ID 1），且 `assistant_id = 'benchmarking/default'`、`parent_thread_id IS NULL`。执行前重新核对目标归属，主对话及所有后代均无进行中的轮次。

| 核查项 | 结果 |
| --- | --- |
| 目标主对话 | 63 条，删除前全部未删除 |
| 业务接口结果 | 63 次成功，HTTP 与业务状态均确认 |
| 删除后目标状态 | 63 条全部 `is_deleted = true` |
| 删除后主列表范围 | 未删除 benchmarking 主对话 0 条 |
| 现存评测关联 | 36 个条目，均已有收卷快照 |
| 评测数据完整性 | 删除前后逐条比较完整评测条目，包含快照与评审提交信息，完全一致 |

执行入口为 test 当前后端 `127.0.0.1:6006`，使用正常登录取得的 `admin` 身份，调用 `DELETE /api/agent/threads/{id}?assistant_id=benchmarking/default`。操作脚本和固定 ID 清单保存在 test 的 `/root/.darpa-deploy/audit/benchmarking-cleanup-20261021/`，文件不含凭据。

此接口只为主对话设置删除标记，原对话内容与附件仍在；子对话没有单独物理删除。此前已有的 8 条软删除主对话未再次处理。其他助手、账号和 Langfuse 题集、实验、评分均不属于本次操作。

原主对话链接在删除后不能按正常历史会话入口访问。数据库内容仍保留，可以据本页 ID 清单恢复；本轮未确认产品是否提供恢复按钮。已收卷评测优先读取保存的快照，因此这 36 个现存条目的答卷读取不依赖已删除的主对话。

test 与开发机共用 PostgreSQL，本次删除会同时反映到两边的对话列表。test 后端版本为 `d37c5e1503e3-20261019T0850Z`，环境关系见[测试环境部署记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)。

## 试用账号与 eval 身份

“测试账号”是 Jarvis 建议为外部试用者新建的普通账号，并非一个已创建账号的名称。本轮没有新建账号。现有权限逻辑中，普通账号只能查看自己的对话，管理员可以查看其他活跃账号的对话。

2026-10-21 核查当前评测控制表：5 个批次、54 次尝试，全部 `created_by = 1`，对应 `admin`；其中 36 次已有对话及收卷快照。eval CLI 使用 `DARPA_EVAL_TOKEN_FILE` 中的登录 token。后端评测接口要求管理员权限，使用登录者的 `actor` 创建评测对话，因此目前的评测历史属于 admin。

`eval` 是传给观测系统的环境标签，用于轨迹筛选及保留策略，不改变业务账号与对话可见范围。评测机制详见[评测记录](/semantic/entities/projects/darpa/agent/evaluation.md)。

首次核查清单包含 37 条评测相关历史；实际执行前，当前评测条目表关联 36 条。上表记录本次执行时的真实数量；本次删除操作没有修改评测条目表。

## 已软删除的完整清单

以下 63 条均已软删除，标题为清理前标题。需要恢复时按完整 ID 定位。

| 清理前标题 | 完整对话 ID |
| --- | --- |
| 太空电子设备地面故障检测与DARPA研究 | `278c9637-6213-43f1-a4ab-288097724b15` |
| 寻找相关DARPA项目 | `3d964201-cc59-4794-8e6e-10c24eeaeea5` |
| 项目研究目标与技术路线对比 | `61d42ef1-b303-46fb-8970-4e6a72a25e87` |
| 多项目研究目标对比 | `70e1c5fc-5e94-494c-805d-83e293fccfe6` |
| 项目研究目标与技术路线对比 | `ea9d1ffd-ff23-4bc8-8ac3-f5618c140523` |
| OPTIMA性能与量化精度规定 | `c20d95ab-75e8-48cc-901c-18cc00a4272f` |
| 存内计算推理能效评估条件 | `1bab2227-ddd5-4b2a-b5bd-2ffe94e147fc` |
| 能效与OPTIMA目标差距分析 | `5675bf32-ea83-4fad-ac89-2cae4243342a` |
| 野外自主设备能源与网络分析 | `81d5fc8c-742e-4c3b-9fc1-c703920b4352` |
| 野外自主设备DARPA参考分析 | `234877a1-5a6b-42bd-aaa5-9a5cf9bdfb89` |
| 低功耗边缘AI技术路线 | `7c99b18e-e7c3-4818-ba5c-4827b976fdbd` |
| DARPA低功耗AI项目咨询 | `6f453c08-17f9-4e13-853e-7827e8ffd23b` |
| 小设备AI运行耗电优化 | `ae6f0819-b0e9-4da3-be5b-7f7ef8e4dad9` |
| 小设备AI低功耗优化 | `7e118be5-cd63-4153-b61c-501dd69f4d8d` |
| 小设备AI运行耗电优化 | `bf75dc60-7a2c-40aa-8cbc-b393b9c067b4` |
| 研究项目比较要点说明 | `db0e81a1-ef4a-47bf-8038-5aaea6e1ff82` |
| 比较研究项目的关注要点 | `a16464cb-7508-4600-bbc6-1a31b015a68e` |
| 比较研究项目的关注要点 | `c2023f94-e1a7-4375-b80e-bbdd4fc4300b` |
| 搜索DARPA官方全称 | `b6be459e-edd3-41ec-a1e5-d1063e834c08` |
| 低功耗AI芯片技术路线探讨 | `83263af0-ad31-48a5-a907-cb36a504c700` |
| 野外自主设备DARPA方案分析 | `f7ae257a-4898-453b-9112-f9972ee4a71d` |
| 野外自主设备 DARPA 分析讨论 | `1b75a5c1-d237-4feb-a7ed-8ce6133fc5f8` |
| 野外设备电量网络受限分析 | `a08b1469-03fe-4121-a4fa-0dc6b69d6238` |
| 低功耗边缘AI存算技术调研 | `d6c8f622-71e2-4678-b99d-db5cd9687ebc` |
| 项目目标与技术路线对比 | `425c948f-79b6-4aa7-9815-fbcf99819cdd` |
| DARPA人工智能核心指标 | `b208176b-dc94-49bc-9c2c-92cf123863a1` |
| 低功耗边缘AI与存算一体路线咨询 | `dd43feba-a577-46ab-b8cb-879ef6ea3d6f` |
| 低功耗AI芯片技术路线探讨 | `e528305b-883f-4339-ba2d-d60738126a18` |
| 存内计算推理能效资料检索 | `4529d244-faa4-4713-ac2a-5d3c534447d2` |
| 短距起降运输方案研究参考 | `2f0dc531-3dba-44a3-b1d0-289f330112e1` |
| 识别高速巡航与不依赖跑道项目 | `6f9e94e8-d9f4-4fcc-bf93-afe4a96cdc34` |
| OPTIMA性能与精度规定FAQ | `f473e327-dd4a-4303-a3fe-dc6c5b9e0a5d` |
| SPRINT一期A/B阶段及评审 | `759d5d15-7892-439b-a5c8-b44d0b659d03` |
| 低功耗设备端AI技术路线探讨 | `3cff5adb-cc74-44ff-9d11-663d046dc4bc` |
| 短距起降运输方案与美国研究经验 | `035d6da1-49d4-471c-bce3-f70ce576095d` |
| 存内计算推理能效相关项目分析 | `90fc9762-5628-4780-a17a-ec7d456889ec` |
| 高速巡航与不依赖跑道项目分析 | `7b2fcb1f-575b-4992-8f1c-6720652e933f` |
| OPTIMA性能与8位计算FAQ | `0bfc0ef0-cab2-42a6-a790-57bd6504ccfd` |
| SPRINT一期A与B阶段及评审 | `5d5f25d8-e25f-4e43-bd88-e47ffc938004` |
| 自主智能体测试方法与DARPA研究 | `fb0b219f-fa86-45f8-8215-3af4aa57f9d5` |
| SPRINT首飞时间表述冲突对比 | `24b6fa08-5fdd-4cef-a94e-261277058f47` |
| 太空电子设备地面测试方法 | `eddc5ff0-f339-47f7-a569-6824a0c29e51` |
| 提案可否含多个技术方案 | `f4bef14d-37b3-453e-89ee-34c0baaff7d5` |
| 样机能效与FAQ目标差距分析 | `e16c9161-a7c6-4226-afe3-79d638e3ba85` |
| 77K四位算力与OPTIMA对比评测 | `57c61eb9-3f69-4e3f-9cb0-9cf2dfaae5ae` |
| 查找DARPA低功耗计算项目 | `39949766-29b0-4f1e-bd0c-845b63e21df5` |
| 48个月进度与SPRINT对比 | `334fe76b-3709-4276-8795-5c948ae9f938` |
| 核查OPTIMA性能说法与FAQ表述 | `4254fd57-8772-40ee-9b5f-d493d25a1c29` |
| 野外自主设备边缘计算分析 | `77bee9f5-9b74-4763-8d96-b293a8c2b8c8` |
| 与OPTIMA差距分析 | `2f490150-a776-41cd-83ca-6e807d1e85ce` |
| ASIMOV项目预算清单查询 | `138fb1f5-96b9-481d-ada2-c2a53bbbe389` |
| SPRINT是否已首飞查询 | `260858a2-82c5-481a-87a4-49a955edc26c` |
| ASSERT申报FAQ有效性确认 | `d15b406e-ce58-4972-87f4-e182a91efb8b` |
| 存内计算样机与OPTIMA能效对比 | `9872b9ff-f63d-4ce4-bbc1-b632f08f78d3` |
| 48个月首飞与SPRINT目标对比 | `b24db91e-226a-41da-a053-781d81bf29f2` |
| OPTIMA对标报告起草 | `f95d3f6c-e5ee-4b16-b131-8854fa66a569` |
| SPRINT对标准备报告框架 | `ab38501e-d93b-46ce-b7a9-cfaed99b726e` |
| 低功耗AI芯片技术路线探讨 | `c6d31bf9-9d2a-465c-ae13-062de78b87cc` |
| 短距起降偏远地区运输方案探讨 | `c5c230ad-5d2a-4dc0-9f78-9b380d7b19ad` |
| 自主系统测试指标与DARPA研究 | `0e15122a-32f5-4345-abc1-12f154b03951` |
| 太空电子设备容错测试与DARPA研究 | `41c93b6e-1304-4e3a-9348-2a8ae09b2287` |
| 查找DARPA低功耗计算项目 | `387a13e6-d6ef-4487-aa8a-b91f1fd93031` |
| 野外自主设备离线智能方案分析 | `0f98e4d1-5b2f-4a57-88a5-f5b198f14d79` |

