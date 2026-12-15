---
type: Maintenance Record
title: 2026年11月24日 Wiki 目录迁移与 ingest 验收
description: 记录 journal 短日期、研究正文分流、RustFS 论文接收、周期归档规则及回滚验证
status: stable
sources:
  - id: approved-design
    resource: /archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md
  - id: file-map
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/wiki-layout-20261124.json
  - id: owner-approval
    resource: conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924
    author: human:tang-shaokun
generated:
  by: agent:jarvis
---

# Wiki 目录迁移与 ingest 验收

2026年11月24日，本人批准 [Wiki 分层与接收归档方案](/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)。实施基线为 `ef091e4d`，目标为 ThinkPad LifeKernel 的本地 main，任务分支 `user/tangshaokun/wiki-layout-ingest`。

旧 logs 382个跟踪文件整体迁移到 journal，105个日目录从完整日期缩短为 DD。旧 research 的255篇正文和4份配套文件按用途归类：61份进入 topics，86份进入 projects，112份进入 journal（包括4份配套文件）。[逐文件清单](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/wiki-layout-20261124.json)保存目标和理由，生成导航重新构建。PlantUML 源码、两份可复现实验脚本随对应资料保留；用例 HTML 含独立交互、概览与布局，随项目保留为可维护展示源。

已修复日期生成、到期发现、正式 Wiki 的 tmp/S3 落点、旧工作树路径恢复和消费者默认值。普通 Wiki 记录使用通用对象可读性和 OKF generated 契约；带 profile 的封存报告继续检查日、run、封存清单与聚合层次。11月23日真实待聊 show 已返回 `wiki/journal/days/2026/11/23/review.md`，保留 awaiting_user。

验证包括312项复盘回归、6项日存储回归、10项归档回归、2项日存储迁移回归，共330项，以及真实 journal bundle 的完整来源验证。6,537个原有本地目标、6,774个历史 S3/Git URI 和1,092个带锚点本地引用纳入迁移比较，新增悬空目标为0，历史 URI 保持原样；其中1,018个原本可定位的锚点仍可定位。普通文档、封存日报错误 run、月初与闰日、旧相对与绝对指针、show/finish/publish 和回滚三种状态均有行为验证。

首份 [Hinton 等蒸馏论文摘要](/semantic/entities/sources/papers/hinton-2015-distilling.md)接入现有主题。PDF 原件106,630字节，已保存 RustFS 指定版本，完整回读逐字节一致；相同内容重试返回 unchanged 和原版本，不同字节的同 key 重试被拒绝。正文、导航验证提交后，已从主目录再次按版本完整回读核对，并清理本次 tmp/ingest 材料；失败时保留原件和回执的规则已进入 Using Wiki。

每周六复盘接续 ingest、提炼主题和整理项目流水；每月1日复盘归档明确结束项目的入口及专属记录，sources、topics、journal 保留权威位置。项目归档按结项依据触发，原件与历史版本沿用现有保留政策。

维护窗口通过 Yard 的原 API 暂停4个启用的复盘任务，确认没有活动复盘运行后完成切换。Codex App 的4份配置原为 PAUSED，保持原状。已用普通 merge 同步 main 的并行代码与 Wiki 成果，并将 `2f396cdd` 快进合入 main。主目录原有3处未提交修改完整保留，包括事前判断页的段落位置调整及迁移后的来源链接。

主目录另有3份未跟踪的10月18至20日日报 visual.html，Git 集成本身不会移动它们；已逐份确认新位置无碰撞，原字节迁至对应短日期目录，保留未跟踪状态。旧 wiki/logs 与 wiki/research 目录已退出主目录。

切换后从 main 执行11月23日 show 与 plan，均定位新 journal 短日期文档，awaiting_user 保持原样；RustFS 论文原件按指定版本回读与暂存文件逐字节一致。4个 Yard 任务按原配置恢复 ACTIVE，恢复后活动运行数为0，日周月年触发规则保持原值。

独立验收修复了旧 helper 下反向指针选错 bundle 的问题，反向处理在日锁内仅更新 document，保留最新个人补充、阶段和通知回执。独立实验直接加载旧消费者，三状态×四种路径共12条验证通过；普通来源校验独立提交为 `c4c2d4b3`，目录与 ingest 实施提交为 `15df135b`，回滚时保留前者。
