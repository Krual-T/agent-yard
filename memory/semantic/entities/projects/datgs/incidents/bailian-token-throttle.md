---
type: Note
title: DATGS 百炼 Token 限流导致交付回复中断
description: DATGS 生产会话 9d024f33 在写完 v3 草稿后遭遇百炼 Token 吞吐限流，交付回复中断。用户追问后助手从已有稿件恢复并完成交付，原失败轮次没有向用户说明限流原因。
tags:
- datgs
- production
- langfuse
- rate-limit
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/bailian-token-throttle.md
  title: DATGS 百炼 Token 限流导致交付回复中断（重写前全文）
- resource: "https://help.aliyun.com/zh/model-studio/error-code#token-limit"
  title: "DATGS 百炼 Token 限流导致交付回复中断 · bailian-error-contract"
---

# DATGS 百炼 Token 限流导致交付回复中断

用户问“工作完成了吗”之前，助手已经把《上合组织绿色产业发展监测与决策支持平台建设方案》v3 写入草稿目录并检查成功。任务板上的写作已完成，“审验与交付”还在进行。随后 `dashscope/deepseek-v4-pro` 调用返回 HTTP 429，`type` 和 `code` 均为 `insufficient_quota`，没有生成输出。Langfuse trace 为 `9dbd8bba44d2b549a019c7399226bf61`，数据库将该轮标为 `failed`。

百炼错误码说明将这条消息归入 TPS/TPM Token 吞吐限流。前四次成功调用分别输入 143727、154157、158548、159083 Token，大上下文会加重吞吐压力。尚缺账号实际限额和同期总负载，无法区分秒级或分钟级限流，也没有余额不足或上下文窗口超限的证据。

约两分钟后，用户追问触发同一模型成功读取 v3，检查得到 6094 个汉字，复制到 `/assistant/outputs/上合组织绿色产业发展监测与决策支持平台建设方案.md` 并完成回复。稿件内容质量未另行验收。

用户感到回复突然停下，与后端错误处理有关。协调器记录了异常，终结轮次时却只留下通用的 `Agent run failed`。已有 Cell 全部完成，状态说明为空，也没有新增解释消息。前端实际显示情况未查。此次排查未改生产环境。若增加有限退避和恢复，应从失败的模型调用或 checkpoint 接续，避免重复执行已成功的写文件操作。

延伸阅读　[DATGS 生产问答残句被标为完成](/semantic/entities/projects/datgs/incidents/short-answer-stop.md)

[《DATGS 百炼 Token 限流导致交付回复中断》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/bailian-token-throttle.md)
