---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复 Jarvis 当前提示词版本、简化后的版本管理方式、长期边界与仍需观察的问题
tags: [continuity, lifekernel, personal-assistant, prompt-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-14T10:25:57+08:00
sources:
  - id: lifekernel-project-definition
    resource: ../../../projects/lifekernel.md
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: jarvis-current-prompt
    resource: ../../../../.codex/model-instructions/jarvis-v12.instructions.md
    author: process:codex
    last_modified: 2026-08-14
  - id: jarvis-prompt-changelog
    resource: ../../../../.codex/model-instructions/CHANGELOG.md
    author: process:codex
    last_modified: 2026-08-14
  - id: jarvis-version-storage-simplification
    resource: conversation://lifekernel/2026-08-14-jarvis-version-storage
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: jarvis-stable-active-pointer
    resource: conversation://lifekernel/2026-08-14-jarvis-stable-active-pointer
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: process:codex
    last_modified: 2026-08-13
  - id: responses-lite-custom-instructions-regression
    resource: https://github.com/openai/codex/issues/38355
    author: person:tang-shaokun
    last_modified: 2026-08-13
  - id: desktop-project-model-catalog-bug
    resource: https://github.com/openai/codex/issues/26308#issuecomment-5279640834
    author: person:tang-shaokun
    last_modified: 2026-08-13
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-14T10:25:57+08:00
  value:
    continuity: high
    durable: high
    rationale: Jarvis 的上位目标、权限边界和提示词版本流程会持续影响后续行为；完整旧文本由 Git 保存，不需要继续复制到工作树或 handoff。
  card:
    current: Jarvis v12 已在 LifeKernel 生效。项目配置固定引用 `latest.instructions.md`，该相对软链接指向唯一现行版本文件 `jarvis-v12.instructions.md`；旧版本正文、candidate、逐版 release 与哈希校验器不留在当前工作树。
    decision: 以后先讨论并批准具体变化，再将现行版本文件改名并修改内容、重定向稳定软链接、更新 Changelog，用一个范围清晰的 Git 提交保存精确差异；普通提示词发布不再修改项目 config。
    next: 通过真实任务继续观察 v12。下一次提示词修改按单文件版本流程执行，不再创建常驻候选或独立 release；DSH 迁移仍未获实施批准。
---

# Handoff

## 前因

LifeKernel 只为汤少坤服务，目标是逐步形成接近 Jarvis 的个人助手。Jarvis 应理解当前真实处境，给出有主见的判断，在授权边界内推进重要事项，并从可归因的真实结果中调整能力，而不是用机制数量替代实际帮助。

## 用户意图

汤少坤认为每次复制一份完整 Jarvis prompt 难以维护，也不方便直接阅读 diff。他希望继续保留清楚的 v1、v2……版本表达，但不想维护 candidate、release、哈希和整套重复历史。最初简化时一并删除了软链接；随后他发现让 config 直接编码当前版本会使每次发布同时修改配置，批准恢复一个职责单一的稳定激活软链接。

## 关键演进

1. Jarvis v1–v12 的行为演进已经根据旧发布记录、Git 提交和 continuity 重建到 `.codex/model-instructions/CHANGELOG.md`。Changelog 只保留每版的主要行为变化和权限影响，精确文本仍由 Git 历史保存。
2. v12 是当前已经获得明确批准并实际启用的版本。它对 v11 做奥卡姆式压缩，删除宿主、动态 Skills 指令和 `AGENTS.md` 已承担的重复规则，不扩大外部权限、数据来源、第三方通信或持久化自主权。
3. 旧工作流曾为每版永久保存完整 prompt、单独 release、SHA-256 和 `latest.instructions.md` 软链接。简化时这些机制被整体移除，config 改为直接引用当前带版本号文件。
4. 汤少坤随后指出，直接引用版本文件会让普通提示词发布同时修改 config，增加不必要的配置耦合和短暂不一致风险。他批准恢复稳定激活软链接，但不恢复 candidate、独立 release、哈希或完整旧快照。
5. 当前工作流只保留一个带版本号 prompt、相对软链接 `latest.instructions.md`、Changelog 和 Git 历史。正式变化必须先获批准；实施时将现行文件改名为下一版本、修改内容、重定向软链接并更新 `CHANGELOG.md`，项目 `.codex/config.toml` 保持固定。
6. 已启用版本不在原文件名下静默修改。后续修正或回滚也使用新的版本号，使版本文件名和软链接目标始终表达当前版本，Git 表达准确继承关系。
7. 未批准的想法通常只留在对话或 continuity；只有确实需要完整试验稿时才放入 Git 忽略的 `.lifekernel/evolution/`，不形成常驻 candidate 体系。
8. 固定 Codex baseline 继续保留，用于来源追溯和上游 baseline 迁移；普通 Jarvis 措辞变化不再强制制作 baseline 对照。批准前只需展示相对当前版本的具体措辞、行为影响、保持不变项和权限或数据变化。
9. 旧 prompt 快照、release 文件和校验器仍不在当前工作树，但可从 Git 历史完整恢复，因此没有丢失旧版本内容或精确差异。

## 已确认决定

- Jarvis 的稳定身份、表达、主动性和工作方式由项目级 model instructions 定义；`AGENTS.md` 承载 LifeKernel 的记忆摘要、路由、权限和近期工作集。
- 当前只保留一个带版本号的生效 prompt 和一个稳定相对软链接；版本文件名与链接目标表示当前版本，Git 保存精确历史，Changelog 保存人类可读版本摘要，Wiki 与 continuity 保存决策背景。
- 项目 config 固定引用 `model-instructions/latest.instructions.md`，普通提示词发布只重定向软链接，不再修改 config。
- 提示词正式修改仍须先获得汤少坤批准；不再用常驻候选文件作为审批前置物。
- 对外发送、代汤少坤表态、修改重要外部状态、引入新数据或权限、安装或晋升持久化能力，仍须逐次确认。
- 阶段性成果可以自动创建本地 Git 提交；不得自动 push、改写历史或混入无关改动。
- 能力建设以真实任务结果为依据，不用固定评分、功能数量、信源数量或 prompt 长度替代判断。
- 短期不新增常驻信源、独立记忆整理任务或其他未经批准的持久化机制。

## 当前状态

- `.codex/config.toml` 固定指向 `.codex/model-instructions/latest.instructions.md`，该相对软链接当前解析为 `jarvis-v12.instructions.md`；项目外仍使用默认 Codex。
- `.codex/model-instructions/CHANGELOG.md` 已覆盖 v1–v12；v1 因没有独立旧 release，依据 Git 中的 v1 内容、v2 对照记录和当时 continuity 重建并明确标注来源边界。
- 工作树不再保留 v1–v11 完整快照、`candidate/` 或 `releases/`；只恢复了职责单一的 `latest.instructions.md` 稳定激活软链接。旧版本正文可从 Git 历史恢复。
- `evolve-life-kernel` 已改为遵循单版本文件流程，不再要求双基准 release 或哈希校验；普通发布使用稳定软链接切换当前版本。
- Codex 0.147.0 的提示词加载上游问题仍在等待处理；DSH Jarvis 迁移只完成了只读研究，尚未实施。

## 未决事项

- v12 在真实任务中是否出现格式、Skills 路由、记忆治理、权限判断或执行可靠性的实质回归。
- 上游何时修复 Responses Lite 自定义基础指令和项目级模型目录问题。
- 是否批准实施 DSH 用户级 `jarvis` preset；实施时仍需单独定稿 DSH 适配版 persona。
- 自动化正式负载与日报阅读价值由各自 handoff 跟踪，不在提示词版本流程中重复维护。

## 下一步

1. 继续通过可归因的真实任务反馈观察 v12，不运行固定合成评分。
2. 下一次需要修改 prompt 时，先展示相对 v12 的具体变化与权限影响；批准后直接发布下一版本并更新 Changelog。
3. 若 v12 出现实质回归，不修改旧 v12 文件；以新的版本号发布经批准的修正或恢复内容。
4. 继续等待上游问题反馈；DSH 迁移在汤少坤批准前保持只读研究状态。

## 深入资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`当前 Jarvis prompt`](../../../../.codex/model-instructions/jarvis-v12.instructions.md)
- [`Jarvis Prompt Changelog`](../../../../.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](../../../../.codex/model-instructions/README.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`Codex App 自动化迁移`](lifekernel-codex-app-automations.md)
- [`周期复盘 v2`](lifekernel-periodic-review-v2.md)
- [`汤少坤个人经历与当前处境`](tang-shaokun-personal-context.md)
- [`operate-life-kernel` skill](../../../../.agents/skills/operate-life-kernel/SKILL.md)
- [`evolve-life-kernel` skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
