---
type: Maintenance Guide
title: 过程记录与个人复盘维护规则
description: Wiki 复盘正文、本人补充与历史证据的维护边界
status: stable
---

# 过程记录与个人复盘维护规则

## 当前 Wiki 复盘

- 按 [周期复盘实例约定](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/AGENTS.md)和 Registry 执行。日摘要只写 RustFS，现有 `days/` 不新增例行日报、不回补。时间线可显式检索 `journal/`。
- 定时准备的周简报和邀请回执保存在 RustFS。本人明确收尾后才创建 `weeks/YYYY/YYYY-Www/review.md`：普通 OKF `Note`，保留日摘要覆盖、周简报版本和收尾对话。事实、助手判断、本人陈述与改进分别归因。月复盘按请求读相关周页，年复盘按请求读相关月页。
- 改进说明负责人、时间或触发时机及验证办法，区分建议与本人已采纳决定。可复用判断与方法合入已有主题 Wiki，后续相关复盘检查其效果。
- `wiki/journal/` 属于统一 Wiki OKF 0.2 bundle。除 AGENTS、index、log 外的 Markdown 需要 type、title、description；使用 CommonMark 内联引用。正文和必要知识更新按 Using Wiki 同步、校验，按授权提交。不手改生成导航，不追加 `wiki/log.md` 或 `wiki/journal/log.md`。

## 实验、调查与阅读过程

实验与调查按 `experiments/YYYY/MM/DD/`、`investigations/YYYY/MM/DD/` 等用途分组，日期取实际事件日期。正文保留输入、条件、结果和当时判断；可复用知识提炼到 topics，项目当前状态由 projects 入口维护。S3 原件按指定版本回读。

## 历史记录

- 既有事实、分析和复盘正文保留原日期和来源。需要历史日证据时按[月包回查](/semantic/entities/projects/lifekernel/evidence-storage.md#历史日证据回查)定位；不重采、不重发通知。
- 原始附件、补丁、对话导出、运行清单和凭据不进入 Git。需要留存的原件按[数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md)处理。
