---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复 Jarvis 当前提示词版本、简化后的版本管理方式、长期边界与仍需观察的问题
tags: [continuity, lifekernel, personal-assistant, prompt-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-14T16:29:50+08:00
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
  - id: dsh-base-instruction-override-investigation
    resource: conversation://lifekernel/2026-08-14-dsh-base-instruction-override
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-jarvis-migration-implementation
    resource: conversation://lifekernel/2026-08-14-dsh-jarvis-implementation
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-jarvis-creative-mode-basis
    resource: conversation://lifekernel/2026-08-14-dsh-jarvis-creative-mode
    author: human:tang-shaokun
    last_modified: 2026-08-14
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-14T16:29:50+08:00
  value:
    continuity: high
    durable: high
    rationale: Jarvis 的上位目标、权限边界、Codex 与 DSH 双宿主提示词流程及 DSH 本地适配的升级边界会持续影响后续行为；完整旧文本由 Git 或本机备份保存，不需要继续复制到 handoff。
  card:
    current: "Jarvis v12 继续在 Codex 生效；2026-08-14 新 Codex 任务中的真实 `$imagegen` 请求已成功生成并保存 PNG，确认当前自定义 OpenAI provider、授权 header 与图像结果透传链路可用。DSH 0.1.0-rc.6 的 `jarvis` preset 继续作为新会话默认，能力基底已按用户纠正从 standard 改为完整 cordis 创造模式，专属工具与 Skills 实测可用。"
    decision: DSH 使用按路由 `systemPromptPlacement=instructions` 保留基础指令替换语义；Jarvis persona 与 Codex v12 分开适配，DSH Jarvis 必须继承完整 cordis 创造模式而非 standard；本地 adapter patch 绑定 rc.6，升级时不得盲目复用旧文件。
    next: 继续通过真实 Codex 与 DSH 创造模式任务观察 persona、Skills 路由、运行时工具与权限判断。DSH 升级时先检查上游是否已有等价能力，再重做 wire test 与新会话身份验收。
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
10. DSH 0.1.0-rc.6 原始行为的持久化 request header 只包含 DSH 自己组装的 system prompt，不包含当前会话可见的 `You are Codex` baseline；`llm-pi-ai` 再通过 pi-ai 把该 prompt 编码为 `input` 中的 `role: developer` 消息，wire request 不设置顶层 `instructions`。供应商因此继续补入默认 Codex 基础身份，两层同时生效。
11. Codex 0.147.0 源码和同供应商隔离实测确认：`model_instructions_file` 在非 Lite Responses 路径进入请求顶层 `instructions`，临时文件中仅有的标记被模型准确返回。现有 `.codex/model-catalogs/README.md` 的历史 A/B 也已证明顶层字段会替换供应商默认 baseline，而 developer input 只会追加。
12. 汤少坤批准后，已为已安装的 `dsh-llm-pi-ai` 增加 route-level `systemPromptPlacement: input | instructions`。默认 `input` 保持兼容；`instructions` 仅允许全部模型都使用 `openai-responses` 的路由，并从 pi-ai context 移除 system prompt 后通过 `onPayload` 写入顶层字段，空 prompt 不写入，非目标协议在 settings 验证阶段拒绝。
13. DSH 用户级 `jarvis` preset 最初误从 standard 复制；汤少坤纠正后已改为完整复制 shipped `cordis` 创造模式目录。30 个 capability rows 与 cordis 完全一致，包含 `dsh-tool-cordis`、`editing-cordis-compositions` 与 `cordis-plugin-development`；仅 persona row 与显示元数据不同。Jarvis Persona v1 后拼接独立 `cordis-mode.instructions.md`，因此身份与宿主操作说明保持分离。身份会话 `session-d0a0d6fe-c4eb-4ef4-95d8-d77d41728df3` 返回 `HAS_CODEX_BASELINE=NO`；创造模式会话 `session-fda3aa3d-9460-4dc1-9eb8-3e9abd2b0843` 实际调用 `cordis_inspect_list/query` 并返回 `CORDIS_MODE_OK=YES`。
14. 2026-08-14 按汤少坤要求，在用户级 `~/.codex/config.toml` 的 `[model_providers.OpenAI]` 下增加静态 header `x-openai-actor-authorization = local-image-extension`。Codex 0.147.0 能正常加载配置，`image_generation` 为 stable/true，当前 provider 地址可达；该 header 是否足以让自定义网关完成实际生图尚未验证。
15. 2026-08-14 在新的 Codex 任务中真实调用 `$imagegen`。第一次原生图像调用实际已以 `completed` 状态返回约 4.6 MB 的 base64 图像数据，但结果只嵌入会话记录，没有生成本地文件；Jarvis 随后错误地把“未落盘”判断成“未生成”。第二次改用 Codex code-mode 图像调用并显式执行 `generatedImage(result)` 后，图像成功显示并保存到该任务的 `~/.codex/generated_images/<thread-id>/` 目录。由此确认当前自定义 provider、授权 header、生成和结果透传链路可用，同时明确原生直接调用与 code-mode 物化结果的行为差异。

## 已确认决定

- Jarvis 的稳定身份、表达、主动性和工作方式由项目级 model instructions 定义；`AGENTS.md` 承载 LifeKernel 的记忆摘要、路由、权限和近期工作集。
- 当前只保留一个带版本号的生效 prompt 和一个稳定相对软链接；版本文件名与链接目标表示当前版本，Git 保存精确历史，Changelog 保存人类可读版本摘要，Wiki 与 continuity 保存决策背景。
- 项目 config 固定引用 `model-instructions/latest.instructions.md`，普通提示词发布只重定向软链接，不再修改 config。
- 提示词正式修改仍须先获得汤少坤批准；不再用常驻候选文件作为审批前置物。
- 对外发送、代汤少坤表态、修改重要外部状态、引入新数据或权限、安装或晋升持久化能力，仍须逐次确认。
- 阶段性成果可以自动创建本地 Git 提交；不得自动 push、改写历史或混入无关改动。
- 能力建设以真实任务结果为依据，不用固定评分、功能数量、信源数量或 prompt 长度替代判断。
- 短期不新增常驻信源、独立记忆整理任务或其他未经批准的持久化机制。
- DSH OpenAI 路由使用顶层 `instructions` 覆盖供应商 baseline；`jarvis` 是新 DSH 会话默认 preset，已有会话保持原 preset。
- DSH persona 独立于 Codex v12 演进，宿主专属工具规则由各自 prompt assembly 提供，不把 Codex 操作手册复制进 DSH。
- DSH `jarvis` 必须以完整 cordis 创造模式为能力基底，而不是 standard；Jarvis 身份文件保持宿主无关，Cordis 专属操作说明作为 preset 邻接附录在挂载时拼接。

## 当前状态

- `.codex/config.toml` 固定指向 `.codex/model-instructions/latest.instructions.md`，该相对软链接当前解析为 `jarvis-v12.instructions.md`；项目外仍使用默认 Codex。
- `.codex/model-instructions/CHANGELOG.md` 已覆盖 v1–v12；v1 因没有独立旧 release，依据 Git 中的 v1 内容、v2 对照记录和当时 continuity 重建并明确标注来源边界。
- 工作树不再保留 v1–v11 完整快照、`candidate/` 或 `releases/`；只恢复了职责单一的 `latest.instructions.md` 稳定激活软链接。旧版本正文可从 Git 历史恢复。
- `evolve-life-kernel` 已改为遵循单版本文件流程，不再要求双基准 release 或哈希校验；普通发布使用稳定软链接切换当前版本。
- Codex 0.147.0 通过 Sol 非 Lite compatibility catalog 让项目 `model_instructions_file` 保持顶层 `instructions` 替换语义；上游问题仍在等待处理。
- DSH 0.1.0-rc.6 的已安装 `dsh-llm-pi-ai` 发布包已完成本地适配；原文件备份和版本绑定回滚说明位于 `~/.dsh/backups/dsh-0.1.0-rc.6-llm-pi-ai-instructions/` 与 `~/.dsh/patches/llm-pi-ai-instructions/README.md`。
- `~/.dsh/settings.yaml` 已为 openai 路由启用 `systemPromptPlacement: instructions`，并把 `agent-presets.default` 设为 `jarvis`。Web 进程已在原地址重启，活动 schema、route value 与 preset registry 均已通过 Web RPC 验证。
- DSH Persona v1 位于 `~/.dsh/model-instructions/jarvis-v1.instructions.md`，稳定指针为同目录的 `latest.instructions.md`；用户级 `jarvis` 现完整继承 shipped cordis 目录，并在挂载时拼接 `~/.dsh/.agent-presets/jarvis/cordis-mode.instructions.md`。先前 standard 基底备份在 `~/.dsh/backups/jarvis-standard-based-20260814T1602/`；Codex v12 文件和配置未修改。
- 用户级 Codex 自定义 `OpenAI` provider 已附加 `x-openai-actor-authorization: local-image-extension`。2026-08-14 的真实 `$imagegen` 请求成功返回并保存 PNG，已确认自定义网关实际支持图像生成并能将结果透传到 Codex App。

## 未决事项

- v12 在真实任务中是否出现格式、Skills 路由、记忆治理、权限判断或执行可靠性的实质回归。
- 上游何时修复 Responses Lite 自定义基础指令和项目级模型目录问题。
- DSH Persona v1 在真实任务中是否出现表达、Skills 路由、权限判断、工具调用或持续执行方面的实质回归。
- `systemPromptPlacement` 何时进入 DSH 上游；当前本地 patch 会被包升级覆盖，升级时需要判断迁移到上游实现、重做适配或退回 standard/input。
- 自动化正式负载与日报阅读价值由各自 handoff 跟踪，不在提示词版本流程中重复维护。

## 下一步

1. 继续通过可归因的真实任务反馈观察 v12，不运行固定合成评分。
2. 下一次需要修改 Codex prompt 时，先展示相对 v12 的具体变化与权限影响；批准后直接发布下一版本并更新 Changelog。
3. 若 v12 出现实质回归，不修改旧 v12 文件；以新的版本号发布经批准的修正或恢复内容。
4. 通过新的 DSH Jarvis 创造模式会话观察真实任务，不因为身份与 Cordis 工具探针通过就假定长期行为无回归；已挂载旧代际的会话不强行切换。
5. DSH 升级前先检查上游 `llm-pi-ai` 是否已有等价 prompt placement；升级后重新运行 mock wire test、非 Responses 拒绝测试、新会话身份探针和工具调用测试，再确认 `jarvis` 默认值。
6. 后续 DSH persona 变化继续使用带版本号文件与稳定指针，不在已启用的 `jarvis-v1.instructions.md` 中静默改写。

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
