---
type: Maintenance Guide
title: 过程记录与个人复盘维护规则
description: Wiki 复盘正文、本人补充与历史封存证据的维护边界
status: stable
---

# 过程记录与个人复盘维护规则

## 当前 Wiki 复盘

- 按 [周期复盘实例约定](../../.agents/skills/memory-pack/periodic-review/AGENTS.md)和 Registry 执行。日摘要只写 RustFS，现有 `days/` 不新增例行日报、不回补。时间线可显式检索 `journal/`。
- 定时准备的周简报和邀请回执保存在 RustFS。本人明确收尾后才创建 `weeks/YYYY/YYYY-Www/review.md`：普通 OKF `Note`，保留日摘要覆盖、周简报版本和收尾对话。事实、助手判断、本人陈述与改进分别归因。月、年只按请求回顾。
- 改进说明负责人、时间或触发时机及验证办法，区分建议与本人已采纳决定。可复用判断与方法合入已有主题 Wiki，后续相关复盘检查其效果。
- `wiki/journal/` 属于统一 Wiki OKF 0.2 bundle。除 AGENTS、index、log 外的 Markdown 需要 type、title、description；使用 CommonMark 内联引用。正文和必要知识更新按 Using Wiki 同步、校验，按授权提交。不手改生成导航，不追加 `wiki/log.md` 或 `wiki/journal/log.md`。

## 实验、调查与阅读过程

实验与调查按 `experiments/YYYY/MM/DD/`、`investigations/YYYY/MM/DD/` 等用途分组，日期取实际事件日期。正文保留输入、条件、结果和当时判断；可复用知识提炼到 topics，项目当前状态由 projects 入口维护。通用 S3 来源按指定版本读取；只有带 `x-lifekernel` 的封存报告才采用下方 sealed run 契约。

## 历史封存报告与原件

- 既有 facts、analysis、reflection、sealed run、brief、通知回执保留其原日期、来源和状态，不自动转换或覆盖。按 [旧报告契约](../../.agents/skills/memory-pack/periodic-review/references/okf-profile.md)恢复；历史补旧日报继续暂停。
- 旧标签至2026-10-01为 `[D08:05,D+1 08:05)`，10-02过渡为当日08:05至23:30，此后为 `[D-1 23:30,D23:30)`。日期由 report_common 按 Asia/Shanghai 计算，历史窗口不改写。
- 历史封存日报经 prepare、按既定分片读原文、accept/fail、seal、归档后才能 ready；facts 的 evidence_run 保持实际 run_id，不能修改旧 manifest 冒充新覆盖。归因、来源组件和连续原文覆盖按原采集合同核对，不能用选择性阅读生成 complete 的旧报告。
- 旧周／月聚合日报 facts，年聚合月度 facts，不将下级 analysis 升级为事实；使用原 prepare/finalize/validate 流程。该完整性合同仅适用于旧封存报告。
- 原始附件、patch、对话导出和运行清单不进入 Git。采集材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，上传核验成功后清理；S3 run、latest、archive、review 状态按 URI 直读，不恢复整批常驻本地副本。失败保留现场，细节见 [对象存储入口](../../scripts/rustfs/README.md)。
- 只使用 Registry 登记的账号、项目和来源范围。历史日通知回执按原路径回读；不因历史曾发送而重发。
- 密钥、token、Cookie、私钥、动态鉴权信息、原始附件及可重建 HTML 不进入 Git。同机日锁与对象前缀沿用现有配置，不能用新前缀冒充恢复旧状态。
