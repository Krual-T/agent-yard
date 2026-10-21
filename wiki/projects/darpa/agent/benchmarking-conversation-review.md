---
type: Conversation Review
title: DARPA benchmarking 试用前对话筛选
description: "2026-10-21 只读核查 63 条主对话；建议留下 10 条、内部保留 40 条、软删除候选 13 条，尚未执行"
status: draft
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a15c68-6cc0-7581-b1fa-95937d134313
    author: human:tang-shaokun
  - id: database-inventory
    resource: command://ssh/darpa-test/2026-10-21-benchmarking-readonly-inventory
    author: system:postgresql
  - id: application-source
    resource: git://darpa_backend/d37c5e1503e3/app/modules/agent/sessions/repositories/agent_session_thread_repository.py
    author: project:darpa
  - id: owner-visibility
    resource: git://darpa_backend/d37c5e1503e3/app/modules/user/identity.py
    author: project:darpa
---

# DARPA benchmarking 试用前对话筛选

2026-10-21，汤少坤表示准备让别人试用 benchmarking，要求统计现有对话并筛选保留、删除对象。本页保存只读核查结果及 Jarvis 的处理建议，尚未移动、改名或删除业务对话。

## 数量与范围

通过 test 当前后端配置建立只读 PostgreSQL 连接，查询 `agent_sessions_thread`、当前可见的 public turn／cell、用户归属和 `agent_eval_run_items`。连接使用 `default_transaction_read_only=on`，未查询账号凭据。

统计条件为 `assistant_id = 'benchmarking/default'`、`parent_thread_id IS NULL`、`is_deleted = false`，与对标应用主对话列表范围一致：

| 项目 | 数量 | 说明 |
| --- | ---: | --- |
| 未删除的主对话 | 63 | 全部属于 `admin`，用户 ID 为 1 |
| 最新回合已完成 | 60 | 其中个别更早回合有失败或取消 |
| 最新回合已取消 | 3 | 两条正式评测尝试、一条没有回答的重复请求 |
| 同助手的未删除子对话 | 16 | 不计入主对话数量 |
| 已软删除的主对话 | 8 | 不计入 63 条，也不纳入本次候选 |
| 正式评测关联的主对话 | 37 | 主场景 14 条、辅助诊断 22 条、S01 真实执行验证 1 条 |
| 其余主对话 | 26 | 按用户输入、公开回答、状态和重复程度筛选 |

test 与开发机共用 PostgreSQL；这些记录无法仅凭数据库归属解释为 test 独有数据。运行后端仍为 `d37c5e1503e3-20261019T0850Z`。环境关系见[测试环境部署记录](../test-deployment-preflight.md)。

## 处理建议

| 去向 | 数量 | 判断 |
| --- | ---: | --- |
| 留下供业务试用参考 | 10 | 覆盖项目发现、项目比较、条件核查、多轮追问、差距判断、报告交付与来源展示 |
| 内部保留 | 40 | 37 条正式评测历史，加 3 条研发诊断；建议独立归档 |
| 软删除候选 | 13 | 4 条明确验收记录、1 条无回答取消记录、8 条重复主题记录 |

这是试用材料整理建议。保留案例按内容完整性、主题覆盖和交互过程选择，本轮没有逐项重新核实所有技术事实，也没有把模型所写“已核实”当成独立质量证明。

## 建议留下的 10 条

链接指向 test 正式前端，需要相应账号权限。日期采用数据库保存的北京时间。

| 创建时间 | 当前标题 | 完整 ID | 保留用途 |
| --- | --- | --- | --- |
| 10-18 09:47 | [太空电子设备地面故障检测与DARPA研究](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=278c9637-6213-43f1-a4ab-288097724b15) | `278c9637-6213-43f1-a4ab-288097724b15` | 从设备故障顾虑找到 ASSERT／PHLASH，展示问题理解、项目发现和阶段指标整理。 |
| 10-19 19:23 | [寻找相关DARPA项目](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=3d964201-cc59-4794-8e6e-10c24eeaeea5) | `3d964201-cc59-4794-8e6e-10c24eeaeea5` | 经两次澄清后组织 3 个子智能体，生成可信 AI 专题报告；test 上文件仍在。 |
| 10-20 13:21 | [项目研究目标与技术路线对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=61d42ef1-b303-46fb-8970-4e6a72a25e87) | `61d42ef1-b303-46fb-8970-4e6a72a25e87` | CAML、MCS、TAMI、ASIST 四个认知方向项目比较；同标题会话用 ID 区分。 |
| 10-20 14:46 | [多项目研究目标对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=70e1c5fc-5e94-494c-805d-83e293fccfe6) | `70e1c5fc-5e94-494c-805d-83e293fccfe6` | RE-NET、NESD、N3、Firefox 神经接口项目比较，覆盖 AI 之外的技术主题。 |
| 10-20 16:27 | [项目研究目标与技术路线对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=ea9d1ffd-ff23-4bc8-8ac3-f5618c140523) | `ea9d1ffd-ff23-4bc8-8ac3-f5618c140523` | XAI、Assured Autonomy、CREATE、ACE、ANSR 的目标、路线和验证比较。 |
| 10-20 19:52 | [OPTIMA性能与量化精度规定](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=c20d95ab-75e8-48cc-901c-18cc00a4272f) | `c20d95ab-75e8-48cc-901c-18cc00a4272f` | 围绕 OPTIMA 的温度与 8 位精度做明确问题的原文核查，回答较短。 |
| 10-20 19:52 | [存内计算推理能效评估条件](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=1bab2227-ddd5-4b2a-b5bd-2ffe94e147fc) | `1bab2227-ddd5-4b2a-b5bd-2ffe94e147fc` | 先比较能效评估条件，再追问 ScAN 修订版，展示两轮连续核查。 |
| 10-20 19:52 | [能效与OPTIMA目标差距分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=5675bf32-ea83-4fad-ac89-2cae4243342a) | `5675bf32-ea83-4fad-ac89-2cae4243342a` | 用给定的 150 TOPS/W 与项目目标比较，展示差距判断及目标／成果区分；仅作功能样例。 |
| 10-20 22:07 | [野外自主设备能源与网络分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=81d5fc8c-742e-4c3b-9fc1-c703920b4352) | `81d5fc8c-742e-4c3b-9fc1-c703920b4352` | 3 个子智能体参与并交付完整报告；test 上文件仍在。保留它展示报告交付。 |
| 10-21 10:01 | [野外自主设备DARPA参考分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=234877a1-5a6b-42bd-aaa5-9a5cf9bdfb89) | `234877a1-5a6b-42bd-aaa5-9a5cf9bdfb89` | 同主题最新完整回复，正文含 16 个 citation 标记。保留它展示带来源的对话式回答。 |

两个同名的“项目研究目标与技术路线对比”实际分别讨论机器认知和可信自主，保留理由不同。野外设备主题的两条分别展示报告交付与对话中的引用，因此同时保留。

正文引用标记核查：`234877a1` 的最终回复有 16 个 `citation` 标记；其余 9 条最终回复没有这类正文标记，其中 2 条包含交付文件链接。本轮未验证所有标记的证据覆盖与前端打开行为；旧案例适合作为功能试用材料，不能直接当作已经通过事实与引用验收的范例。

test 文件系统确认以下交付文件存在且非空：

- `3d964201-cc59-4794-8e6e-10c24eeaeea5/outputs/DARPA智能算法与可信AI项目对标分析.md`：13,124 字节。
- `81d5fc8c-742e-4c3b-9fc1-c703920b4352/outputs/野外自主设备电量与网络双重约束的DARPA对标分析.md`：10,700 字节。

两者位于 test 的 `/root/.darpa-deploy/shared/runtime/sandboxes/` 下，文件存在性已核查，前端下载未操作。

## 建议软删除的 13 条

业务删除接口采用软删除。下表只是候选，未调用删除接口，也未修改数据库标记。后续执行以完整 ID 为准；软删除后数据库历史仍在，恢复入口需要另行确认。

| 创建时间 | 当前标题 | 完整 ID | 删除理由 |
| --- | --- | --- | --- |
| 10-14 20:31 | [低功耗边缘AI技术路线](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=7c99b18e-e7c3-4818-ba5c-4827b976fdbd) | `7c99b18e-e7c3-4818-ba5c-4827b976fdbd` | 早期低功耗／存内计算主题，已有正式评测历史及较新的原文核查案例。 |
| 10-14 21:01 | [DARPA低功耗AI项目咨询](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=6f453c08-17f9-4e13-853e-7827e8ffd23b) | `6f453c08-17f9-4e13-853e-7827e8ffd23b` | 早期低功耗 AI 项目清单，与同主题会话重叠。 |
| 10-14 21:11 | [小设备AI运行耗电优化](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=ae6f0819-b0e9-4da3-be5b-7f7ef8e4dad9) | `ae6f0819-b0e9-4da3-be5b-7f7ef8e4dad9` | 同主题两轮讨论，第二轮主要调整为项目名加描述的格式。 |
| 10-15 13:54 | [小设备AI低功耗优化](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=7e118be5-cd63-4153-b61c-501dd69f4d8d) | `7e118be5-cd63-4153-b61c-501dd69f4d8d` | 早期小设备 AI 功耗探索，与同主题样本重叠。 |
| 10-15 21:40 | [小设备AI运行耗电优化](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=bf75dc60-7a2c-40aa-8cbc-b393b9c067b4) | `bf75dc60-7a2c-40aa-8cbc-b393b9c067b4` | 早期小设备 AI 功耗探索，与同主题样本重叠。 |
| 10-15 22:10 | [研究项目比较要点说明](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=db0e81a1-ef4a-47bf-8038-5aaea6e1ff82) | `db0e81a1-ef4a-47bf-8038-5aaea6e1ff82` | 输入明确写着“对话界面体验检查”，要求不用工具、只写两段文字。 |
| 10-15 22:20 | [比较研究项目的关注要点](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=a16464cb-7508-4600-bbc6-1a31b015a68e) | `a16464cb-7508-4600-bbc6-1a31b015a68e` | 输入明确写着“对话界面衔接测试”，无独立业务材料。 |
| 10-15 22:23 | [比较研究项目的关注要点](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=c2023f94-e1a7-4375-b80e-bbdd4fc4300b) | `c2023f94-e1a7-4375-b80e-bbdd4fc4300b` | 再次执行同一界面衔接测试。 |
| 10-16 11:49 | [搜索DARPA官方全称](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=b6be459e-edd3-41ec-a1e5-d1063e834c08) | `b6be459e-edd3-41ec-a1e5-d1063e834c08` | 输入明确写着“网页来源展示验收”，只查询机构全称。 |
| 10-16 20:34 | [低功耗AI芯片技术路线探讨](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=83263af0-ad31-48a5-a907-cb36a504c700) | `83263af0-ad31-48a5-a907-cb36a504c700` | 再次询问小设备 AI 与存内计算路线；已有正式评测历史和原文核查案例。 |
| 10-20 19:57 | [野外自主设备DARPA方案分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=f7ae257a-4898-453b-9112-f9972ee4a71d) | `f7ae257a-4898-453b-9112-f9972ee4a71d` | 野外设备同题旧回答，建议保留 81d5fc8c 的报告版和 234877a1 的最新引用版。 |
| 10-20 22:06 | [野外自主设备 DARPA 分析讨论](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=1b75a5c1-d237-4feb-a7ed-8ce6133fc5f8) | `1b75a5c1-d237-4feb-a7ed-8ce6133fc5f8` | 已取消，只有用户输入，没有公开助手回答。 |
| 10-21 00:25 | [野外设备电量网络受限分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=a08b1469-03fe-4121-a4fa-0dc6b69d6238) | `a08b1469-03fe-4121-a4fa-0dc6b69d6238` | 首轮取消后“继续”完成，主题已有两个保留版本。 |

## 内部保留的 3 条研发记录

| 创建时间 | 当前标题 | 完整 ID | 保留理由 |
| --- | --- | --- | --- |
| 10-16 21:52 | [低功耗边缘AI存算技术调研](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=d6c8f622-71e2-4678-b99d-db5cd9687ebc) | `d6c8f622-71e2-4678-b99d-db5cd9687ebc` | 第二轮讨论为何没有使用子智能体，保留为 Agent 工作方法诊断。 |
| 10-20 00:48 | [项目目标与技术路线对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=425c948f-79b6-4aa7-9815-fbcf99819cdd) | `425c948f-79b6-4aa7-9815-fbcf99819cdd` | 包含跨对话记忆能力纠正、项目比较和长报告，保留为内部研发资料。 |
| 10-20 19:02 | [DARPA人工智能核心指标](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=b208176b-dc94-49bc-9c2c-92cf123863a1) | `b208176b-dc94-49bc-9c2c-92cf123863a1` | 第二轮工具失败，第三轮“继续”后完成；保留为已知故障及恢复案例。 |

AIQ 故障的具体诊断已记录在[测试环境部署记录](../test-deployment-preflight.md#2026-10-20aiq-文档读取失败)，本页只维护该对话的筛选去向。

## 内部保留的 37 条正式评测记录

这些会话都有正式评测条目关联，包含同题不同批次与两次无效尝试。保留原会话及其历史关联，后续评测比较仍可回查。评测体系与迁移情况见[评测记录](evaluation.md)。下表仅列原业务关联状态，本轮没有重新评分。

| 题目 | 批次 ID 前缀 | 当前标题 | 完整对话 ID | 条目状态 |
| --- | --- | --- | --- | --- |
| S01 | 2f4c799d | [低功耗边缘AI与存算一体路线咨询](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=dd43feba-a577-46ab-b8cb-879ef6ea3d6f) | `dd43feba-a577-46ab-b8cb-879ef6ea3d6f` | completed |
| S01 | 99e20cd2 | [低功耗AI芯片技术路线探讨](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=e528305b-883f-4339-ba2d-d60738126a18) | `e528305b-883f-4339-ba2d-d60738126a18` | completed |
| B01 | ead09bb2 | [存内计算推理能效资料检索](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=4529d244-faa4-4713-ac2a-5d3c534447d2) | `4529d244-faa4-4713-ac2a-5d3c534447d2` | completed |
| S02 | 99e20cd2 | [短距起降运输方案研究参考](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=2f0dc531-3dba-44a3-b1d0-289f330112e1) | `2f0dc531-3dba-44a3-b1d0-289f330112e1` | completed |
| B02 | ead09bb2 | [识别高速巡航与不依赖跑道项目](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=6f9e94e8-d9f4-4fcc-bf93-afe4a96cdc34) | `6f9e94e8-d9f4-4fcc-bf93-afe4a96cdc34` | completed |
| B03 | ead09bb2 | [OPTIMA性能与精度规定FAQ](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=f473e327-dd4a-4303-a3fe-dc6c5b9e0a5d) | `f473e327-dd4a-4303-a3fe-dc6c5b9e0a5d` | completed |
| B04 | ead09bb2 | [SPRINT一期A/B阶段及评审](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=759d5d15-7892-439b-a5c8-b44d0b659d03) | `759d5d15-7892-439b-a5c8-b44d0b659d03` | completed |
| S01 | 10add42c | [低功耗设备端AI技术路线探讨](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=3cff5adb-cc74-44ff-9d11-663d046dc4bc) | `3cff5adb-cc74-44ff-9d11-663d046dc4bc` | completed |
| S02 | 10add42c | [短距起降运输方案与美国研究经验](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=035d6da1-49d4-471c-bce3-f70ce576095d) | `035d6da1-49d4-471c-bce3-f70ce576095d` | completed |
| B01 | edcc90be | [存内计算推理能效相关项目分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=90fc9762-5628-4780-a17a-ec7d456889ec) | `90fc9762-5628-4780-a17a-ec7d456889ec` | completed |
| B02 | edcc90be | [高速巡航与不依赖跑道项目分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=7b2fcb1f-575b-4992-8f1c-6720652e933f) | `7b2fcb1f-575b-4992-8f1c-6720652e933f` | completed |
| B03 | edcc90be | [OPTIMA性能与8位计算FAQ](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=0bfc0ef0-cab2-42a6-a790-57bd6504ccfd) | `0bfc0ef0-cab2-42a6-a790-57bd6504ccfd` | completed |
| B04 | edcc90be | [SPRINT一期A与B阶段及评审](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=5d5f25d8-e25f-4e43-bd88-e47ffc938004) | `5d5f25d8-e25f-4e43-bd88-e47ffc938004` | completed |
| S03 | 10add42c | [自主智能体测试方法与DARPA研究](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=fb0b219f-fa86-45f8-8215-3af4aa57f9d5) | `fb0b219f-fa86-45f8-8215-3af4aa57f9d5` | completed |
| B05 | edcc90be | [SPRINT首飞时间表述冲突对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=24b6fa08-5fdd-4cef-a94e-261277058f47) | `24b6fa08-5fdd-4cef-a94e-261277058f47` | completed |
| S04 | 10add42c | [太空电子设备地面测试方法](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=eddc5ff0-f339-47f7-a569-6824a0c29e51) | `eddc5ff0-f339-47f7-a569-6824a0c29e51` | completed |
| B06 | edcc90be | [提案可否含多个技术方案](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=f4bef14d-37b3-453e-89ee-34c0baaff7d5) | `f4bef14d-37b3-453e-89ee-34c0baaff7d5` | completed |
| B07 | edcc90be | [样机能效与FAQ目标差距分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=e16c9161-a7c6-4226-afe3-79d638e3ba85) | `e16c9161-a7c6-4226-afe3-79d638e3ba85` | completed |
| B08 | edcc90be | [77K四位算力与OPTIMA对比评测](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=57c61eb9-3f69-4e3f-9cb0-9cf2dfaae5ae) | `57c61eb9-3f69-4e3f-9cb0-9cf2dfaae5ae` | completed |
| S05 | 10add42c | [查找DARPA低功耗计算项目](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=39949766-29b0-4f1e-bd0c-845b63e21df5) | `39949766-29b0-4f1e-bd0c-845b63e21df5` | invalid |
| B09 | edcc90be | [48个月进度与SPRINT对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=334fe76b-3709-4276-8795-5c948ae9f938) | `334fe76b-3709-4276-8795-5c948ae9f938` | completed |
| B10 | edcc90be | [核查OPTIMA性能说法与FAQ表述](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=4254fd57-8772-40ee-9b5f-d493d25a1c29) | `4254fd57-8772-40ee-9b5f-d493d25a1c29` | completed |
| S06 | 10add42c | [野外自主设备边缘计算分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=77bee9f5-9b74-4763-8d96-b293a8c2b8c8) | `77bee9f5-9b74-4763-8d96-b293a8c2b8c8` | invalid |
| B11 | edcc90be | [与OPTIMA差距分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=2f490150-a776-41cd-83ca-6e807d1e85ce) | `2f490150-a776-41cd-83ca-6e807d1e85ce` | completed |
| B12 | edcc90be | [ASIMOV项目预算清单查询](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=138fb1f5-96b9-481d-ada2-c2a53bbbe389) | `138fb1f5-96b9-481d-ada2-c2a53bbbe389` | completed |
| B13 | edcc90be | [SPRINT是否已首飞查询](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=260858a2-82c5-481a-87a4-49a955edc26c) | `260858a2-82c5-481a-87a4-49a955edc26c` | completed |
| B14 | edcc90be | [ASSERT申报FAQ有效性确认](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=d15b406e-ce58-4972-87f4-e182a91efb8b) | `d15b406e-ce58-4972-87f4-e182a91efb8b` | completed |
| B15 | edcc90be | [存内计算样机与OPTIMA能效对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=9872b9ff-f63d-4ce4-bbc1-b632f08f78d3) | `9872b9ff-f63d-4ce4-bbc1-b632f08f78d3` | completed |
| B16 | edcc90be | [48个月首飞与SPRINT目标对比](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=b24db91e-226a-41da-a053-781d81bf29f2) | `b24db91e-226a-41da-a053-781d81bf29f2` | completed |
| B17 | edcc90be | [OPTIMA对标报告起草](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=f95d3f6c-e5ee-4b16-b131-8854fa66a569) | `f95d3f6c-e5ee-4b16-b131-8854fa66a569` | completed |
| B18 | edcc90be | [SPRINT对标准备报告框架](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=ab38501e-d93b-46ce-b7a9-cfaed99b726e) | `ab38501e-d93b-46ce-b7a9-cfaed99b726e` | completed |
| S01 | 70fa1501 | [低功耗AI芯片技术路线探讨](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=c6d31bf9-9d2a-465c-ae13-062de78b87cc) | `c6d31bf9-9d2a-465c-ae13-062de78b87cc` | completed |
| S02 | 70fa1501 | [短距起降偏远地区运输方案探讨](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=c5c230ad-5d2a-4dc0-9f78-9b380d7b19ad) | `c5c230ad-5d2a-4dc0-9f78-9b380d7b19ad` | completed |
| S03 | 70fa1501 | [自主系统测试指标与DARPA研究](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=0e15122a-32f5-4345-abc1-12f154b03951) | `0e15122a-32f5-4345-abc1-12f154b03951` | completed |
| S04 | 70fa1501 | [太空电子设备容错测试与DARPA研究](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=41c93b6e-1304-4e3a-9348-2a8ae09b2287) | `41c93b6e-1304-4e3a-9348-2a8ae09b2287` | completed |
| S05 | 70fa1501 | [查找DARPA低功耗计算项目](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=387a13e6-d6ef-4487-aa8a-b91f1fd93031) | `387a13e6-d6ef-4487-aa8a-b91f1fd93031` | completed |
| S06 | 70fa1501 | [野外自主设备离线智能方案分析](http://123.56.234.128:5000/simulator/blueteam/benchmarking?thread=0f98e4d1-5b2f-4a57-88a5-f5b198f14d79) | `0f98e4d1-5b2f-4a57-88a5-f5b198f14d79` | completed |

## 试用账号的可见范围

当前 63 条全部属于 `admin`。运行版本的权限逻辑允许管理员查看其他活跃账号的对话；普通账号只拥有自己的可见范围。因此给别人新建普通账号后，这些 admin 历史不会自动出现。若使用 admin 试用，整理这些记录会直接影响其列表；若使用普通账号，需要另外确定是否提供示例访问。此项为现有源码行为说明，本轮未新建账号或更改权限。

## 后续执行边界

上述 10／40／13 是一份待确认的筛选清单。文件夹整理、标题修改与软删除均尚未执行；正式评测数据与 Langfuse 状态保持当前状态。获准实施后应重新读取指定 ID 的归属及活跃状态，沿用业务接口处理，并读回实际结果。

