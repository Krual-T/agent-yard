---
type: Note
title: DATGS 百炼 Token 限流导致交付回复中断
description: 恢复 9 月 28 日会话 9d024f33 的 429 限流证据、已保存稿件、追问后恢复与错误提示缺口
tags: [datgs, production, langfuse, rate-limit]
status: draft
sources:
  - id: prod-readonly-inspection
    resource: command://ssh/datgs-backend-prod/2026-09-28-session-9d024f33
    author: system:jarvis
  - id: bailian-error-contract
    resource: https://help.aliyun.com/zh/model-studio/error-code#token-limit
    author: organization:aliyun
---

# DATGS 百炼 Token 限流导致交付回复中断

2026-09-28，只读排查用户指定会话 `9d024f33-819d-46ab-b5bb-3aada1a05262` 中“工作完成了吗”之前的一轮。生产代码、配置、数据和服务均未修改。

## 定位结果

以下均为北京时间。19:52:11 用户发送“好”，启动 run `e734767c-1bd3-4ed0-8931-1c42005a0044`、turn `78f0b2be-a98e-4a74-b3d8-0f059ca01624`。Langfuse trace 为 `9dbd8bba44d2b549a019c7399226bf61`，项目 `cmnr5qxer0006qs07jmfmj8sx`，生产服务监听 `127.0.0.1:2649`。

- 19:53:24，write 成功写入 `上合绿色平台方案/草稿/上合组织绿色产业发展监测与决策支持平台建设方案_v3.md`。
- 随后 bash 检查成功，任务板将写作标为完成，“审验与交付”仍为进行中。
- 19:53:35.134–19:53:36.908，下一次 `dashscope/deepseek-v4-pro` 调用失败。Langfuse generation `10f3621dd84c9111` 返回 HTTP 429、`type=insufficient_quota`、`code=insufficient_quota`，request ID `c4dee524-b260-9e09-a0db-76ed7b790781`；没有生成输出。
- 官方错误码文档将这条消息对应到 TPS/TPM Token 吞吐限流。不能仅因错误文案出现 quota / billing 就判断账户余额不足。当前未读取百炼控制台的实际限额与同账号汇总负载，因此不能精确断定命中了 TPS 还是 TPM、阈值多少或各会话的贡献。
- 这一轮前四次成功调用的输入分别为 143727、154157、158548、159083 Token；大上下文会增加吞吐压力，但不据此把本次认定为上下文窗口超限。
- 日志 `/root/datgs-backend/logs/2026-09-28/datgs_2026-09-28.log` 第 208363–208365 行记录 RateLimitError、计费失败和运行失败。数据库 Turn 为 `failed`，并非此前[残句被标为完成](/semantic/entities/projects/datgs/incidents/short-answer-stop.md)的同类故障。

## 追问后的恢复

19:55:37 用户问“工作完成了吗”，run `394f34a3-37ad-4e94-bd55-8ae6d4326b9b`、trace `724f16be6cd0595cb760abb4ae0ebce3` 使用同一百炼模型成功执行。助手读取已有 v3，检查得到 6094 汉字，并复制到 `/assistant/outputs/上合组织绿色产业发展监测与决策支持平台建设方案.md`；19:55:58 完成交付回复，Turn 为 `completed`。这说明稿件没有丢失，追问补齐了交付步骤；不代表已经独立验收稿件内容质量。

## 提示缺口与下一步

生产 `server/agent_sessions/agent_session_run_coordinator.py` 第 568 行附近的通用异常分支只记错误日志并调用 `_finish_terminal(status="failed")`，没有传入具体错误原因。后续 `_terminalize_state` 只生成通用 `Agent run failed` 状态说明。数据库该轮所有已有 Cell 为 `completed`、`status_message` 均为空，没有新增错误说明消息。后端保存了失败状态，但未向用户说明限流原因，符合用户感知的“突然停掉”；未检查前端渲染，不能断言前端完全不显示失败图标。

可继续核对百炼实际 TPS/TPM 限额和同账号汇总调用量，再考虑共享吞吐控制、有限退避恢复，以及明确的用户失败提示。恢复应从模型调用或已有 checkpoint 继续，避免重放已成功写入的工具操作。本次仅完成原因调查，未实施上述修复，也未获得生产变更授权。
