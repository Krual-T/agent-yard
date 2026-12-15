---
type: Weekly Fact Record
title: 2026-W29 周事实记录（历史迁移）
description: 7 月 13 至 17 日，少坤在 DATGS 推进后端评审、会话配置兼容、搜索代理和网页阅读改造，并接下写作测试系统。项目对话兼容性、自动撰写状态回传和 MinerU 显存问题仍未全部解决。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W29
  start: 2026-07-13
  end: 2026-07-18
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W29/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W29/facts.md
  title: 2026-W29 周事实记录（历史迁移）（重写前全文）
---

# 2026-W29 周事实记录（历史迁移）

### 后端协作与会话配置

少坤向揭熔阳、陈泽主动申请做后端 reviewer，陈泽在开发组加了软约束。少坤提出把测试分为单元、服务层、数据库集成、接口契约、外部依赖和架构约束六类，补公共夹具。随后提交 #610 团队版 `AGENTS` 和 #620 `generate-pr`，后者用 `$` 手动触发，整理分支名、生成中文文案，还可通过云效 CLI 创建 PR。

少坤和潘孝权商定将 `init_config` 改为 `config`。已有会话沿用保存的配置，首轮带 `project_id` 时用项目配置，普通首轮用前端入参。#605 补了项目局部更新和级联软删除，却因前端预建 thread 时没传配置而回滚。次日合入 #609，保留旧调用兼容，推荐首轮直接调用 `POST /agent-sessions/chat/stream`。15 日项目智研又疑似无法对话，两人继续核对 write-agent 和全局配置。

### 撰写、搜索与文件解析

14 日陈泽请少坤查自动撰写卡死。Dify 已结束，DATGS 没收到内容，少坤提出把 Redis 缓存延至 3 小时。另一次故障靠重启两个 worker、切换 VPN 恢复。线上订阅自 3 月未更新，少坤改成每天更新，提交 Web Search 重构 #612，合入 ragservice #320 让 Jina 单走代理。关闭 TUN 后撰写测试正常。17 日潘孝权从 `CUDA out of memory` 定位到 MinerU 显存耗尽，导致部分 PDF 分片失败。

### 调研与写作

覃梦媛在 #608 加入 `create_subagent`，临时定义存在 `runnable_config["configurable"]["dynamic_subagents"]`，通过同一 ID 绑定 thread。少坤的 #619 将网页原文落盘，DeepSeek v4 flash 按 URL 和阅读要求提炼内容。网页超过 500K 取中间窗口，结果超过 10K 则截断，提示用 `sed` 查完整文件，并发请求分别处理失败。

陈泽展示两版差异明显的教育评估专报后，揭熔阳提议做 arena，陈泽建议定期用模型评分，少坤接下测试系统。他建议对照“专业版-5月”的执行轨迹检查证据利用，看到来源归因改动 #621 的异常输出后建议暂缓合并。

[《2026-W29 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W29/facts.md)
