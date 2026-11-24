---
type: Maintenance Guide
title: 过程记录与个人复盘维护规则
description: Wiki 复盘正文、本人补充与历史封存证据的维护边界
status: stable
---

# 过程记录与个人复盘维护规则

## 当前 Wiki 复盘

- 按 [周期复盘实例约定](../../.agents/skills/memory-pack/periodic-review/AGENTS.md)和 Registry 执行。优先复用相关 Wiki、历史状态与此前改进，仅按影响判断的缺口回查已授权的对话、飞书或 Git。
- 新的日、周、月、年复盘在现有周期目录使用 `review.md`，普通 OKF `Note`，不附加封存报告的 `x-lifekernel` 字段。日目录为 `days/YYYY/MM/DD/`，周、月、年沿用对应现有目录。事实、助手分析、本人陈述、建议和已采纳决定明确归因，正文记录时间范围、来源和实际缺口。
- 草稿、本人补充和接续位置保存在同一 Wiki 页，进入 Git。日待聊状态与通知回执仍保存到 S3 `review/manifest.json`；`daily_review.py ready --document PATH` 保存文档指针与 `selected` 阅读范围，不要求全量采集或封存 run。
- 每日23:30仅准备材料并按原授权通知本人；明确收尾后才 finish、整理为 stable 并 publish。普通话题结束、沉默或离开不代表收尾。待聊不阻塞新日，不自动回补停顿日期。恢复、通知、收尾与历史兼容操作见 [个人复盘流程](../../.agents/skills/memory-pack/periodic-review/references/evening-review.md)。
- 周、月、年直接阅读目标时期的相关资料，连接跨期变化和改进效果。已有报告用于定位，旧分析保留判断身份；缺少下级报告时说明具体缺口，不自动补齐它们。
- 改进说明负责人、时间或触发时机及验证办法，区分建议与本人已采纳决定。可复用判断与方法合入已有主题 Wiki，后续相关复盘检查其效果。
- `wiki/journal/` 属于统一 Wiki OKF 0.2 bundle。除 AGENTS、index、log 外的 Markdown 需要 type、title、description；使用 CommonMark 内联引用。正文、本人补充和必要知识更新按 Using Wiki 同步、校验并提交，不手改生成导航。

## 实验、调查与阅读过程

实验与调查按 `experiments/YYYY/MM/DD/`、`investigations/YYYY/MM/DD/` 等用途分组，日期取实际事件日期。正文保留输入、条件、结果和当时判断；可复用知识提炼到 topics，项目当前状态由 projects 入口维护。通用 S3 来源按指定版本读取；只有带 `x-lifekernel` 的封存报告才采用下方 sealed run 契约。

## 历史封存报告与原件

- 既有 facts、analysis、reflection、sealed run、brief、通知回执保留其原日期、来源和状态，不自动转换或覆盖。按 [旧报告契约](../../.agents/skills/memory-pack/periodic-review/references/okf-profile.md)恢复；历史补旧日报继续暂停。
- 旧标签至2026-10-01为 `[D08:05,D+1 08:05)`，10-02过渡为当日08:05至23:30，此后为 `[D-1 23:30,D23:30)`。日期由 report_common 按 Asia/Shanghai 计算，历史窗口不改写。
- 历史封存日报经 prepare、按既定分片读原文、accept/fail、seal、归档后才能 ready；facts 的 evidence_run 保持实际 run_id，不能修改旧 manifest 冒充新覆盖。归因、来源组件和连续原文覆盖按原采集合同核对，不能用选择性阅读生成 complete 的旧报告。
- 旧周／月聚合日报 facts，年聚合月度 facts，不将下级 analysis 升级为事实；使用原 prepare/finalize/validate 流程。该完整性合同仅适用于旧封存报告。
- 原始附件、patch、对话导出和运行清单不进入 Git。采集材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，上传核验成功后清理；S3 run、latest、archive、review 状态按 URI 直读，不恢复整批常驻本地副本。失败保留现场，细节见 [对象存储入口](../../scripts/rustfs/README.md)。
- 只使用 Registry 登记的账号、项目和来源范围。飞书身份为 accounts.yaml 的 defaults.periodic_report；通知仍经 daily_review.py 按每日幂等键仅发给登记的本人，其他发送另按有效授权。
- 密钥、token、Cookie、私钥、动态鉴权信息、原始附件及可重建 HTML 不进入 Git。同机日锁与对象前缀沿用现有配置，不能用新前缀冒充恢复旧状态。
