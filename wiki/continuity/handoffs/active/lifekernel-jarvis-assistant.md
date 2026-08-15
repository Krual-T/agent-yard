---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复 Jarvis 当前提示词、DSH 能力适配、动态操作场原型、长期边界与仍需观察的问题
tags: [continuity, lifekernel, personal-assistant, prompt-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-14T21:53:32+08:00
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
  - id: codex-imagegen-dsh-adaptation-research
    resource: conversation://lifekernel/2026-08-14-codex-imagegen-dsh-adaptation
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-model-request-header-ui
    resource: conversation://lifekernel/2026-08-14-dsh-model-request-header-ui
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-imagegen-minimum-implementation
    resource: conversation://lifekernel/2026-08-14-dsh-imagegen-implementation
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-imagegen-provider-refactor-and-live-preview
    resource: conversation://lifekernel/2026-08-14-dsh-imagegen-provider-refactor
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-jarvis-dynamic-operation-theater
    resource: conversation://lifekernel/2026-08-14-dsh-jarvis-operation-theater
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-plugin-inventory-provenance-tabs
    resource: conversation://lifekernel/2026-08-14-dsh-plugin-inventory-tabs
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-jarvis-assistant-communications
    resource: conversation://lifekernel/2026-08-14-dsh-jarvis-assistant-communications
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-imagegen-shared-settings-card
    resource: conversation://lifekernel/2026-08-14-dsh-imagegen-shared-settings-card
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-conversation-store-scope-fix
    resource: conversation://lifekernel/2026-08-14-dsh-conversation-store-scope-fix
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-cordis-inspect-error-settlement
    resource: conversation://lifekernel/2026-08-14-dsh-cordis-inspect-error-settlement
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-pi-ai-stream-read-error-retry
    resource: conversation://lifekernel/2026-08-14-dsh-pi-ai-stream-read-error-retry
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-development-personal-task
    resource: feishu-task://65ab42ee-ea96-4ebe-9b2f-083d9c913b1f
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: dsh-source-normalization-workspace
    resource: ../../../../dsh-extensions/README.md
    author: process:jarvis
    last_modified: 2026-08-15
  - id: dsh-source-runtime-launcher
    resource: /home/Shaokun.Tang/Projects/deepseek-harness/README.md
    author: process:jarvis
    last_modified: 2026-08-15
  - id: dsh-source-only-runtime-decision
    resource: conversation://lifekernel/2026-08-15-dsh-source-only-runtime
    author: human:tang-shaokun
    last_modified: 2026-08-15
  - id: dsh-official-runtime-archive
    resource: /home/Shaokun.Tang/.dsh/backups/dsh-official-before-source-only-20260815T150204+0800/README.md
    author: process:jarvis
    last_modified: 2026-08-15
  - id: dsh-rc5-rc6-artifact-audit
    resource: ../../../../dsh-extensions/RC5_RC6_AUDIT.md
    author: process:jarvis
    last_modified: 2026-08-15
  - id: dsh-development-skill
    resource: ../../../../.agents/skills/develop-dsh-plugins/SKILL.md
    author: process:jarvis
    last_modified: 2026-08-15
  - id: personal-task-organization-autonomy
    resource: conversation://lifekernel/2026-08-14-task-organization-autonomy
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: feishu-current-session-ingress-request
    resource: conversation://lifekernel/2026-08-14-feishu-current-session-ingress
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: feishu-current-session-ingress-task
    resource: feishu-task://3d4784a6-3a18-453a-8f4f-b53d56761476
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: openrelay-reference
    resource: /home/Shaokun.Tang/Projects/openrelay/README.md
    author: project:openrelay
    last_modified: 2026-03-27
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-15T16:24:57+08:00
  value:
    continuity: high
    durable: high
    rationale: Jarvis 的上位目标、权限边界、Codex 与 DSH 双宿主提示词流程及 DSH 本地适配的升级边界会持续影响后续行为；完整旧文本由 Git 或本机备份保存，不需要继续复制到 handoff。
  card:
    current: "迁移时被缩成简化 Dashboard 的完整 JARVIS 动态操作场已经从历史 `jari-1/pkg-5` 恢复到 `dsh-extensions`，修正当前 snapshot、Tool View、Goal/Todo、Timer 与原生 `setDraft` 合同。Profile 已安装 content-hashed 0.2.0 bundle，第三次 source cold restart 后 PID 61562、3080 HTTP 200，JARVIS view/Composer 均 active；ImageGen 14 项非付费行为测试通过。"
    decision: "DSH runtime 与 launcher 归属 `deepseek-harness`，LifeKernel 只拥有 persona、扩展包和 Profile 部署。历史持久插件只有 JARVIS 与 ImageGen：JARVIS 主实现曾漏迁且现已恢复；ImageGen 实现已完整迁入，只缺测试保护且现已补齐。旧动态插件均为迭代原型或一次性校验器，不再迁为独立常驻包。"
    next: "由汤少坤刷新后直接审阅 JARVIS 中央核心、环境卡、操作窗口、COGNITIVE/COMMS/RESPONSE、结果吸收和 Command Channel；若视觉通过，再只保留 Loader dispose/remount 与需重新授权的持久 ImageGen 付费链路验证。"
---

# Handoff

## 前因

LifeKernel 只为汤少坤服务，目标是逐步形成接近 Jarvis 的个人助手。Jarvis 应理解当前真实处境，给出有主见的判断，在授权边界内推进重要事项，并从可归因的真实结果中调整能力，而不是用机制数量替代实际帮助。

## 用户意图

汤少坤认为每次复制一份完整 Jarvis prompt 难以维护，也不方便直接阅读 diff。他希望继续保留清楚的 v1、v2……版本表达，但不想维护 candidate、release、哈希和整套重复历史。最初简化时一并删除了软链接；随后他发现让 config 直接编码当前版本会使每次发布同时修改配置，批准恢复一个职责单一的稳定激活软链接。

2026-08-15，汤少坤进一步确认 DSH 只需直接从 Git 源码 checkout 启动，不再需要常驻的官方 npm rc.6 fallback。官方版本以后如需对照可临时重装，不应继续让日常 launcher、安装脚本和运行心智模型依赖两套入口。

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
16. 对 Codex CLI `rust-v0.147.0` 和 DSH 0.1.0-rc.6 的适配研究确认：Codex `image_gen.imagegen` 由宿主单独请求 `/images/generations` 或 `/images/edits`，默认 `gpt-image-2`，解码 `data[].b64_json` 并落盘；Skill 本身只是使用说明。DSH 已具备 attachment、`ImageBlock`、工具结果多模态回传及会话历史图像底座，但 `LlmAdapter` 只有 chat stream，Web 通用工具卡会把非文本结果 JSON 化。建议先用 Jarvis 本地兼容插件注册 `image_gen`，复用当前 provider 路由和凭据、保存 attachment 与可复制文件路径，并补通用工具结果图像渲染；暂不扩展核心 LLM stream，也不修改 Codex 系统 Skill。该方案尚待汤少坤批准。
17. 2026-08-14 确认 DSH 的 `dsh-llm-pi-ai` 已原生支持 provider profile 的 `headers` 字典并通过 `Models.streamSimple(..., { headers })` 进入请求；`~/.dsh/settings.yaml` 的 OpenAI 路由已配置 `x-openai-actor-authorization: local-image-extension`。随后为已安装的 `dsh-client-ui-settings-models` rc.6 补齐请求头编辑面：按汤少坤反馈采用“名称/值”结构化列表，每行独立增删，空名称、非法 HTTP 名称、空值和大小写不敏感重复均在具体字段提示并禁用保存。真实 GUI 刷新、字段校验、设置文件不变保护及 patch 干净重放均通过；版本补丁和原包回滚件位于 `~/.dsh/patches/ui-settings-model-headers/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-ui-settings-models-headers/`。
18. 汤少坤认为首版把 provider、模型工具和 Client 预览合在 preset row 中不利于管理，要求参照 `web_search` 整体重构，并要求插件列表区分自带和新增。`~/.dsh/plugins/dsh-imagegen` 现已拆成 Host `@lifekernel/dsh-imagegen` 与 preset `@lifekernel/dsh-imagegen/tool`：前者由 Web profile 的 `imagegen-provider` row 挂载，拥有 `ctx.imageGen`、`lifekernel-imagegen` live settings、独立配置卡、请求传输和预览；后者只注册模型可调用的 `image_gen`，保存 attachment 和受控导出并按调用模型模态投影。配置卡可修改独立 `llm-pi-ai` route、图像模型、导出根目录、超时和响应上限，下一次调用即时生效，无需重组 preset。测试扩为 11 项；冷启动验证确认 provider service、settings namespace、preset tool、Client graph 与 inventory row 同时成立。
19. 已安装的 `dsh-client-ui-settings-plugin-inventory` rc.6 增加来源标识：`@deepseek-ai/*` 和 `cordis:*` 显示为 DSH 内置，其余显示为用户/第三方并优先排序；卡片、详情、无障碍标签和 `data-plugin-origin` 一致。该规则只表示包来源，不能证明内置包文件未被本地修改；精确 bundle diff、原始备份、验证和回滚说明位于 `~/.dsh/patches/plugin-inventory-origin/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-plugin-inventory-origin/`。
20. 汤少坤明确授权一次真实付费请求。临时 Cordis Plugin `imgpv-4/pkg-13`（Run `run-11`）获批后自动且仅一次调用 `gpt-image-2`，未设置重试；生成 Jarvis 风格蓝色全息指挥界面 PNG，尺寸 1536×1024、2,293,907 字节，导出到 `/home/Shaokun.Tang/.dsh/generated_images/dynamic-preview/preview-1786709739590.png`，当前 Run 卡片使用私有 RPC 返回的 data URL 展示。此结果真实验证了当前 DSH 凭据、OpenAI route、actor header、Images endpoint 与当前页面动态预览；它没有替代重启后持久 `image_gen` 的 attachment、会话重放和文本模型后续回合验证。
21. 2026-08-14 汤少坤连续审阅 JARVIS GUI 原型后，明确否定固定左右读写面板、底部技术事件流和常驻零值卡片，要求界面能看出 Jarvis 在真实操作。前一进程的动态 `jvui-1` 原型在 DSH 重启后丢失；当前进程重建 `jari-1/pkg-1`（Run `run-1`），使用中央操作场与轨道槽位：空闲显示真实 Goal/Todo/阻塞/产物，操作时生成文件浏览器、Web 搜索器、内容扫描器、编辑器打字机、终端或 Agent 节点，真实结果吸收约 2.4 秒后关闭且不会在页面加载时重播历史。页内 Command Channel 使用 `useInput`/`inputActions` 直接修改并提交真实 draft。读取 `AGENTS.md` 与短 Bash 命令并行测试后 Client 仍为 running。当前 `conversation.composer` chain currency 不含 active view，因此不能安全地仅在 JARVIS 页隐藏外层 Composer；在契约补齐前保留外层输入，不使用硬编码 DOM 选择器影响 Chat。
22. 汤少坤要求继续拆分插件来源后，已安装的 `dsh-client-ui-settings-plugin-inventory` rc.6 从单一“插件列表”改为用户、第三方、官方三个同级页签。随后他指出 imagegen 不应因主入口和 `/tool` 子入口显示成两个插件；清单已进一步从 Loader 行级 identity 改为 npm 包级聚合：scoped module 取 `@scope/name`，因此 `@lifekernel/dsh-imagegen` 与 `@lifekernel/dsh-imagegen/tool` 合成一个卡片和一个计数，卡片显示 2 个组件，展开后仍保留各 module、Loader id、启用和 Fiber 状态。来源仍按包作者身份分类；来源与本地修改是独立维度，修改过的官方包应留在官方页并增加“本地修改”状态，但当前 Remote 只有 `entryId/moduleName/enabled/fiberPhase`，没有可信完整性基线，因此没有在 Client 硬编码修改名单。分类、聚合、注册、语法、补丁重放和 3080 实际 bundle 均通过验证；补丁与说明位于 `~/.dsh/patches/plugin-inventory-origin/`。
23. 汤少坤指出 JARVIS 不能只展示工具操作，还必须捕获对话中的过程说明并至少显示最终回复。ConversationSnapshot 契约确认 `partial.blocks` 提供真实流式 `reasoning`/`text`，结算后的 `assistant` 节点提供完整 blocks、turn、step 与 seq。`jari-1/pkg-3` 因此新增 COGNITIVE STREAM、JARVIS COMMS 与持久 JARVIS RESPONSE：运行时显示真实思考/通信，结束后只保留当前用户消息之后的最新 Assistant 文本；长回复默认五行并可在页内展开。工具结果仍按约 2.4 秒吸收关闭。进一步检查发现 CSS `:has(...)` 反查 active view 不符合稳定契约，因此已改为 Shell 内部 active-view registry，并把 `activeView` 作为 `conversation.composer` chain currency；`jbrg-2/pkg-4` 以 priority 1000 在审批、问题、subagent 等 takeover 之后接管，仅隐藏 JARVIS 的普通 fallback Composer。默认视图明确采用 Jarvis→Chat→首个可用 view 的回退；空白 Hero 阶段不路由 active view，保留首次输入。conversation 与 Cordis runner bundle 语法检查均通过，两动态插件 Client 无诊断错误。
24. 汤少坤指出图像生成配置卡与终端、Agent 循环和网页搜索不一致。排查确认 `settings.plugin.item` 只堆叠贡献项，内置卡片使用私有 `PluginCard`，而图像插件手写常驻 `<section>`；这会同时失去折叠、只读、覆盖标记、字段重置和 `<ul><li>` 语义。按汤少坤批准的长期方案，已安装 `dsh-client-ui-settings-plugins` rc.6 现在从 Client 模块正式导出 `PluginCard`、`ValueField`、`SecretField`、`CardForm`、`textField` 与 `numberField`，并同步运行时声明和双语文档；图像插件改为通过标准 Slot hook face 消费同一实现，只保留响应上限至少 1024 字节等自身约束。14 项非付费测试、语法、公共 API 探针和两份补丁的干净重放均通过；当前 3080 Host HMR 已发布新 revision，实际服务 bundle 与磁盘校验和一致，无需重启或丢失动态 JARVIS 插件。补丁、备份和回滚说明位于 `~/.dsh/patches/ui-settings-plugins-public-api/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-ui-settings-plugins-public-api/`。
25. 21:27 后 `ui-conversation` 出现 `store handle mounted under "conversation.session" (scope "session") is already mounted under scope "session-maybe"`，根因不是 YAML 重复入口，而是 active-view 改造把同一个 `chatStore` 挂在常驻根 `conversation` 上；该根同时声明严格 `session` 子树与 `session-maybe` Composer bar，rc.6 因而按“一 handle 一 scope”拒绝整个插件。修复移除了根 store，改用不参与 Slot store 生命周期的插件实例 active-view registry：严格 `conversation.session` 发布解析后的视图，根壳只订阅标量字符串并写入 Composer chain currency。官方 rc.6 bundle 对照、语法、补丁干净重放与字节一致性均通过；真实 Chrome 分别验证空白 Hero 和已有 Chat 会话无 Loader、Slot 或控制台错误，3080 当前 conversation revision 为 `c789d234f3a1`。版本绑定补丁、测试和官方回滚件位于 `~/.dsh/patches/ui-conversation-jarvis-active-view/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-ui-conversation-jarvis-active-view/`。
26. 汤少坤确认当前 JARVIS 开发可以告一段落，并要求把主界面与 active-view Composer 路由合并。`jari-1/pkg-5` 在同一 Client Package 中注册 `conversation.view` 的 `jarvis` occupant、priority 1000 的 `conversation.composer` takeover、主题设置、动态操作窗口、Assistant 通信和 Command Channel；`run-8` 激活成功且 Client 为 running。停止独立 `jbrg-2` 后 live Composer occupant 仍为 `dyn/jari-1`，随后已永久删除 `jbrg-2` 及全部 Packages。当前 Session 只剩一个动态 Plugin `jari-1`，旧 `pkg-3` 保留为主插件内部回滚版本。
27. 随后 JARVIS 被迁移为持久 Web Client 插件 `~/.dsh/plugins/dsh-jarvis-ui`，由 Web profile 挂载并继续统一拥有 view、Composer takeover、主题、动态操作和 Command Channel。真实会话“优化Jarvis UI交互体验”中，模型在一个 Assistant message 内计划 5 个工具，但实际只启动了 `cordis_inspect_query(Service.listService, service=conversation)`；`conversation` 不在 Client Service Inspect 目录，浏览器返回结构化 `provider-error`，Host `resolveClientQuery()` 却对所有 `ok: false` 返回 `accepted: false` 且没有超时，因而永久阻塞后续调用。已为 rc.6 `dsh-cordis-host-runner` 修改 bundle 与 source-shaped 模块，使结构化失败结算、非法成功输出继续等待、合法成功输出正常结算；补丁、测试和官方备份位于 `~/.dsh/patches/cordis-inspect-error-settlement/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-cordis-inspect-error-settlement/`。补丁测试通过，但 23:30 时现有 `dsh web` 尚未重启加载。排查期间另有一轮在完整流出 reasoning 和 `read` tool-call block 后约 30 秒收到上游 `stream_read_error`；pi-ai 将该未知文本归类为 `PI_AI_ERROR`，所以没有进入已存在的默认重试链，该 turn 已正常 error 关闭，没有悬空工具调用。核对确认 DSH 默认已挂载 `dsh-llm-retry`，provider 省略策略时仍使用最多 2 次、500 ms 起步、10 s 封顶、10% 抖动的指数退避，并默认重试 `TRANSPORT`。已把下划线、空格和连字符形式的 stream-read error 精确映射为 `TRANSPORT`；补丁、当前已叠加 prompt-placement 适配的前置备份和测试位于 `~/.dsh/patches/llm-pi-ai-stream-read-error/` 与 `~/.dsh/backups/dsh-0.1.0-rc.6-llm-pi-ai-stream-read-error/`。23:45 再次重启后新 Host PID 为 `3697466`，3080 ready，两个补丁测试均通过，Cordis 未知 Service 查询再次真实确认会立即失败。
28. 汤少坤把后续 DSH 开发收敛为一个个人主任务，并已记入飞书任务 `65ab42ee-ea96-4ebe-9b2f-083d9c913b1f`。主任务包含三条工作流：进行中的 Jarvis UI 插件、待开发的任务看板插件，以及让不同项目加载不同插件的项目级插件机制。Jarvis UI 当前明确包含卡片 Markdown 渲染、子智能体渲染、布局空洞、卡片大小、Current Focus、Next Actions、中央文本，以及将数据结构加载来源从对话改为轨迹八项优化。
29. 汤少坤确认这几项个人任务不必固定维持当前结构，授权 Jarvis 根据实际推进需要自主分组或拆分。默认保留能够表达完整目标和共享背景的父任务；当子工作具有独立进度、依赖、完成信号或跟踪价值时再拆为子任务，避免为了形式制造碎片待办。这项授权不改变外部通信、权限扩张和高风险操作仍需确认的边界。
30. 汤少坤新增“从飞书直接向这个会话发送消息”的能力任务，指定参考本机 `/home/Shaokun.Tang/Projects/openrelay`。已核对 OpenRelay 当前主线确实通过飞书事件入口、thread-first follow-up 和 relay-to-backend 绑定续接真实 Codex backend session，并使用持久状态处理 session、binding 与 dedup。飞书任务 `3d4784a6-3a18-453a-8f4f-b53d56761476` 已创建。首期范围被限定为飞书消息进入明确绑定的当前 LifeKernel/Codex 会话；回复投影回飞书不是当前已确认范围，消息桥接也尚未安装或启用。
31. 2026-08-15 按汤少坤要求完成 DSH 开发规范化。新增 `.agents/skills/develop-dsh-plugins/`，覆盖动态/持久/官方源码/安装产物路由、Host/Client 双面、tsc/tsdown、Client HMR、metadata cache、Git/upstream、测试、升级和回滚，并带静态分类/校验脚本。官方 generic 改动迁入 `/home/Shaokun.Tang/Projects/deepseek-harness` 的 `lifekernel/dsh-normalization` 分支，形成 Client Inspect、PI-AI transport、system prompt placement、owner-declared Web settings、结构化 request headers、package provenance inventory、extension-owned default view 和生成文档八笔本地提交；全量 typecheck、175 项最终聚焦测试及 28 项 doc-sync gates 通过。LifeKernel 的 ImageGen 与 JARVIS 迁入 `dsh-extensions/`，无 `@ts-nocheck/@ts-ignore` 或本机绝对链接，两个包的 typecheck、9 项测试、Host/Client build、模块表 require 重写和 built-entry smoke 均通过；`lib` 与 `node_modules` 忽略并可重建。当前 `$DSH_HOME/profiles/web` 仍链接旧 `~/.dsh/plugins`，本轮没有执行 `dsh web` 重启；结束检查时实际进程为 PID 2908，3080 返回 HTTP 200。源码提交不等于部署。
32. 2026-08-15 汤少坤要求切换 Profile 并查清 rc.5/rc.6 差异。直接 `link:` 虽指向正确源码，却经真实 ESM trace 证实会把 ImageGen Host 的 Cordis、Tools、Settings 解析到 rc.5 dev checkout；因此改为 `check` 后 pack、以 tarball 内容哈希命名、再用 profile-relative `file:` 安装，并校验 Host/Client 哈希和 peer identity。Web profile 现指向 `LifeKernel/.lifekernel/dsh-package-artifacts/` 的 ImageGen 0.3.0/JARVIS 0.2.0，旧 `$DSH_HOME/plugins` 两目录已删除；JARVIS 对 npm rc.6 缺少 `registerDefaultView` 做可逆降级。当前 PID 2908/3080 HTTP 200 未重启，首次 cold activation 仍待验证。公开 rc.5 干净构建、npm Registry 原始 rc.6 tarballs、本机已安装 rc.6 三方审计显示：196 个安装包全部映射到 rc.5 workspace，归一化后 manifests/exports/`dsh` metadata/依赖图无结构差异；重点 Host 与去除生成 CSS region 的 Client 逻辑无 stock rc.5→rc.6 差异。当前 Inspect、PI-AI、ImageGen Web settings allowlist、request headers、inventory tabs/grouping、配置 primitives、active view/Jarvis default 和 Client catalog 均是本机历史补丁，不是 stock rc.6。证据记录在 `dsh-extensions/RC5_RC6_AUDIT.md`。
33. 2026-08-15 汤少坤认为 patched npm runtime 边界太脏，要求 `dsh web` 直接从源码 checkout 启动。新增 Git 管理的 `dsh-runtime` wrapper：`dsh` 进入 sibling `deepseek-harness` 后运行源码 CLI，`dsh-official` 保留干净 npm rc.6；卸载后重装的 12 个重点 npm packages 与 Registry tarball 完全一致。源码完整 build 与隔离 3081 smoke 通过，正式 3080 已由源码 CLI 接管。首次启动实际发现并修复两处被旧测试漏掉的合同错误：API Proxy 直接访问未 inject 的可选 `ctx.settings` 导致 `settings.describe` HTTP 500，改为把 `ctx.get('settings')` 的实例显式传给 Web exposure 计算并增加真实 plugin Fiber 回归测试（31/31，commit `ee31d2590d`）；JARVIS 把标准 `useSession` snapshot hook 的结果误当成 Session 再调用不存在的 `useConversation()`，改为直接读取 snapshot，扩展 check 通过并经 Client HMR 激活（commit `1aa7104`）。部署器新增 `install:web-profile:source`，校验插件 peers 必须落到 wrapper 同一 checkout。最终 3080 HTTP 200，Settings RPC 成功且含 `lifekernel-imagegen`，JARVIS `conversation.view` live occupant active。
34. 2026-08-15 汤少坤确认不再常驻官方 npm runtime，并说明此前直接修改过 npm 安装树，要求删除前完成备份。核对发现当前全局 rc.6 已在 12:03–12:04 被干净重装，早先修改不再完整存在于安装树，但精确 patch、逐项 rollback 备份和规范化源码分支仍在。已在 `~/.dsh/backups/dsh-official-before-source-only-20260815T150204+0800/` 保存当前 350 MB 安装树的压缩归档、历史 patch/backup 归档和完整 `lifekernel/dsh-normalization` Git bundle，zstd、tar 内容和 bundle history 校验通过。随后删除 `dsh-official` wrapper、解除 installer 对官方 entry 的依赖、卸载全局 `@deepseek-ai/dsh` 及 530 个所属包并重建源码 `dsh` 链接；15:07 在官方目录不存在时完成第二次源码冷启动，PID 45589、3080 HTTP 200、Profile source peer verifier 与 Settings RPC 均通过。
35. 2026-08-15 汤少坤指出 source-only launcher 不应继续由 LifeKernel 拥有。核对确认旧 wrapper 已只剩进入 sibling checkout、调用 `corepack pnpm dsh` 和暴露 pnpm shim 三项机械职责，因此将其迁入 `/home/Shaokun.Tang/Projects/deepseek-harness/bin/`：新增 checkout-owned `dsh`、`pnpm` shim 与 `install-user-command.sh`，添加 2 项聚焦测试并同步中英文根 README。`~/.local/bin/dsh` 已直接重定向到 `deepseek-harness/bin/dsh`，真实 `--version` 与 3080 HTTP 200 通过；LifeKernel 的 `dsh-runtime/` 已删除，运行中的 Host 无需重启。
36. 2026-08-15 汤少坤指出迁移后的 JARVIS 画面与此前差异很大。Git 与压缩会话日志确认首个 `dsh-extensions` 迁移提交已把约 40 KB 的 `jari-1/pkg-5` 动态操作场替换成约 13 KB 的 `CURRENT FOCUS + OPERATIONS` 简化 Dashboard；这不是样式加载问题。已从历史 session 恢复完整持久 bundle，按当前正式类型重写为 617 行 TSX 与独立 Fiber-owned 样式：中央 J 核心和三层轨道、Goal/Todo/阻塞/产物环境卡、文件/Web/搜索/编辑器/终端/Agent 窗口、COGNITIVE STREAM、JARVIS COMMS、可展开 JARVIS RESPONSE、2.4 秒结果吸收、交互 gate 与原生 draft Command Channel 全部恢复；同时修正不存在的 `setText`、伪造 `snapshot.phase`、settled `callView` 层级、Tool Result 判别、IME 提交和当前中栏 overlay 布局。JARVIS bundle 现为 49.92 KB，扩展仓库 typecheck、21 项测试、build、built-entry smoke 与部署测试全部通过，提交为 `0e0d06e`。迁移审计只发现两个历史持久插件；ImageGen 实现与旧 Host/tool/client 能力逐项相符，仅行为测试从 15 组缩浅，已补回 9 组关键 mock 测试，总计 14 项通过，提交为 `5354712`。19 个动态 Cordis 定义均为 JARVIS 迭代、ImageGen 校验器或一次性付费预览，没有第三个漏迁的持久能力。Profile 安装 `lifekernel-dsh-jarvis-ui-0.2.0-03f77e28bb982f12.tgz` 后源码/安装 Client SHA-256 同为 `12e69a6004dbc4b322c2bc6f92aed4217332bdb8139034751dc3fef5c54318b0`；第三次 source cold restart 后 PID 61562、3080 HTTP 200，JARVIS view 与 priority 1000 Composer occupant 均 active。视觉等价仍须汤少坤在真实页面中确认。

## 已确认决定

- Jarvis 的稳定身份、表达、主动性和工作方式由项目级 model instructions 定义；`AGENTS.md` 承载 LifeKernel 的记忆摘要、路由、权限和近期工作集。
- 当前只保留一个带版本号的生效 prompt 和一个稳定相对软链接；版本文件名与链接目标表示当前版本，Git 保存精确历史，Changelog 保存人类可读版本摘要，Wiki 与 continuity 保存决策背景。
- 项目 config 固定引用 `model-instructions/latest.instructions.md`，普通提示词发布只重定向软链接，不再修改 config。
- 提示词正式修改仍须先获得汤少坤批准；不再用常驻候选文件作为审批前置物。
- 对外发送、代汤少坤表态、修改重要外部状态、引入新数据或权限、安装或晋升持久化能力，仍须逐次确认。
- 阶段性成果可以自动创建本地 Git 提交；不得自动 push、改写历史或混入无关改动。
- 持久 DSH 开发必须在真实 Git 源码仓库中修改 `src/` 并由构建生成 `lib/`；全局 npm、profile `node_modules` 与旧 `$DSH_HOME/plugins` 只能作为运行/回滚证据，不再作为 authoring source。
- DSH 日常运行只保留 Git 源码入口；不再长期安装或暴露 `dsh-official`。官方 npm 版本如需对照应临时安装到隔离环境，不参与生产 Profile 或正常启动链。
- 外部插件统一通过 build→pack→content-hashed tarball→profile `file:` install，保持安装字节不可变、可核验和可回滚；从安装 entry 校验 Cordis/DSH peers 与所选 runtime 完全一致。checkout-owned source launcher 使用 `install:web-profile:source`；仅在隔离地临时运行干净 npm DSH 时使用 unsuffixed installer。
- 通用 settings、conversation、inventory、transport 和 Inspect contract 属于官方 Harness 源码面；LifeKernel 的 persona、ImageGen 实现与 JARVIS UI 属于用户源码面。两者独立提交、构建、部署和回滚，不在 core 硬编码 LifeKernel identity。
- 能力建设以真实任务结果为依据，不用固定评分、功能数量、信源数量或 prompt 长度替代判断。
- 短期不新增常驻信源、独立记忆整理任务或其他未经批准的持久化机制。
- DSH OpenAI 路由使用顶层 `instructions` 覆盖供应商 baseline；`jarvis` 是新 DSH 会话默认 preset，已有会话保持原 preset。
- DSH persona 独立于 Codex v12 演进，宿主专属工具规则由各自 prompt assembly 提供，不把 Codex 操作手册复制进 DSH。
- DSH `jarvis` 必须以完整 cordis 创造模式为能力基底，而不是 standard；Jarvis 身份文件保持宿主无关，Cordis 专属操作说明作为 preset 邻接附录在挂载时拼接。
- DSH 图像生成首期使用独立图像 provider 的普通函数工具，不复用活动聊天模型，也不使用 pi-ai 尚未支持的 hosted `image_generation` item；attachment 是会话权威结果，受控导出只是便捷副本，文本模型不得收到图像块。
- JARVIS GUI 的目标不是传统 Dashboard，而是动态操作与通信场：环境窗口只显示真实业务态势，工具窗口按文件、Web、编辑器、终端和 Agent 使用不同视觉语言；运行中只能展示真实已知目标和不确定状态，结构化结果到达后才扫描、打字、吸收并关闭，不伪造工具进度。
- JARVIS 必须显示真实 Assistant 通信：流式 reasoning 与过程文本只在运行期出现，最终回复在结束后持续保留且可页内展开；历史页面加载不得重播思考或操作动画。
- JARVIS 页内输入采用收起式 Command Channel 并复用原生输入状态与提交动作；Shell 通过 `conversation.composer` 的结构化 `activeView` currency 只在 JARVIS 隐藏普通 fallback Composer，审批、问题、subagent 接管以及 Chat/Trajectory 原生界面保持可用。
- DSH 的下一阶段开发按一个个人主任务管理，分为 Jarvis UI、任务看板和项目级插件机制三条工作流；Jarvis UI 为进行中，另外两条待开发。
- Jarvis 可以自主调整个人任务的分组和父子结构，并在有独立推进价值时拆分子任务；普通结构调整无需逐项确认，但不得借此改变目标、优先级、外部权限或第三方承诺。
- 飞书到当前会话的消息入口首期采用显式绑定和本人账号白名单，不根据最近登录状态推断发送者或目标 session；OpenRelay 作为参考实现，不直接假定可以无修改复用其完整服务。

## 当前状态

- `.codex/config.toml` 固定指向 `.codex/model-instructions/latest.instructions.md`，该相对软链接当前解析为 `jarvis-v12.instructions.md`；项目外仍使用默认 Codex。
- `.codex/model-instructions/CHANGELOG.md` 已覆盖 v1–v12；v1 因没有独立旧 release，依据 Git 中的 v1 内容、v2 对照记录和当时 continuity 重建并明确标注来源边界。
- 工作树不再保留 v1–v11 完整快照、`candidate/` 或 `releases/`；只恢复了职责单一的 `latest.instructions.md` 稳定激活软链接。旧版本正文可从 Git 历史恢复。
- `evolve-life-kernel` 已改为遵循单版本文件流程，不再要求双基准 release 或哈希校验；普通发布使用稳定软链接切换当前版本。
- Codex 0.147.0 通过 Sol 非 Lite compatibility catalog 让项目 `model_instructions_file` 保持顶层 `instructions` 替换语义；上游问题仍在等待处理。
- `dsh` 现在由 `/home/Shaokun.Tang/Projects/deepseek-harness/bin/dsh` 自行定位 checkout 根目录并运行源码 CLI；全局 Registry rc.6、`dsh-official` 和 LifeKernel `dsh-runtime/` 均已删除。`~/.local/bin/dsh` 直接解析到该 checkout-owned launcher。
- `~/.dsh/settings.yaml` 已为 openai 路由启用 `systemPromptPlacement: instructions`，配置 `headers.x-openai-actor-authorization: local-image-extension`，并把 `agent-presets.default` 设为 `jarvis`。源码 Web 进程在 3080 运行，Settings RPC、route value、preset registry 和 ImageGen namespace 已验证。
- 结构化 pi-ai headers、prompt placement、Settings Web exposure、plugin inventory 与 conversation default-view 等通用改动均由 `lifekernel/dsh-normalization` 源码分支承载；分支目前仍诚实标识 rc.5+local commits，不冒充官方 rc.6。
- DSH Persona v1 位于 `~/.dsh/model-instructions/jarvis-v1.instructions.md`，稳定指针为同目录的 `latest.instructions.md`；用户级 `jarvis` 现完整继承 shipped cordis 目录，并在挂载时拼接 `~/.dsh/.agent-presets/jarvis/cordis-mode.instructions.md`。先前 standard 基底备份在 `~/.dsh/backups/jarvis-standard-based-20260814T1602/`；Codex v12 文件和配置未修改。
- 用户级 Codex 自定义 `OpenAI` provider 已附加 `x-openai-actor-authorization: local-image-extension`。2026-08-14 的真实 `$imagegen` 请求成功返回并保存 PNG，已确认自定义网关实际支持图像生成并能将结果透传到 Codex App。
- LifeKernel 图像生成与 JARVIS 已从 `~/.dsh/plugins` 的手工维护副本迁入 Git 管理的 `dsh-extensions/`。ImageGen 保持独立 Host provider、`/tool` entry、标准配置卡和图像预览，14 项非付费行为测试通过；JARVIS 已恢复迁移前完整动态操作与通信场、active-view Composer takeover、主题和 Command Channel。两个 package manifest 均声明 `dsh.origin: user`，源码严格类型检查，不含 TypeScript 全局 suppression 或机器绝对链接，`lib` 由 tsdown 生成并忽略。恢复提交为 `0e0d06e` 与 `5354712`。
- 通用 generic contract 位于 `/home/Shaokun.Tang/Projects/deepseek-harness` 的 `lifekernel/dsh-normalization` 本地分支。三方审计确认原始 npm rc.6 的重点逻辑与公开 rc.5 相同；该分支的 Inspect、PI-AI、request headers 等是本机历史功能的规范源码化，settings exposure、Host provenance 与 extension-owned default view 是进一步通用化的契约。分支未 push 或发布，但当前 checkout-owned `dsh` launcher 已直接消费。
- `$DSH_HOME/profiles/web` 已安装 content-hashed ImageGen 0.3.0 与 JARVIS 0.2.0 tarballs；JARVIS 安装/源码 Client SHA-256 同为 `12e69a6004dbc4b322c2bc6f92aed4217332bdb8139034751dc3fef5c54318b0`，Cordis/Tools/Settings peers 指向源码 runtime。第三次 source cold restart 后 PID 61562、3080 HTTP 200，Settings HTTP RPC 与页面 Client Inspect 均可用，JARVIS view、Composer 和设置行均 active。
- 先前临时 `imgpv-4`、`jvui-1` 等动态插件已随 DSH 重启丢失；一次性付费图像预览的验证结论仍有效，但不得把旧动态 Run 当作持久 attachment/重放链路已验证。全局 npm rc.6 已移除；需要时只能在隔离 prefix 与 DSH_HOME 中临时安装，不能接入生产 Profile。
- 删除前备份位于 `~/.dsh/backups/dsh-official-before-source-only-20260815T150204+0800/`，约 166 MB，包含当前干净 rc.6 安装树、历史 runtime patches、旧 rollback 文件和 `deepseek-harness` 完整分支 Git bundle；它不进入 LifeKernel Git。
- 飞书个人任务“开发 DSH：Jarvis UI、任务看板与项目级插件机制”已创建并分配给汤少坤，GUID 为 `65ab42ee-ea96-4ebe-9b2f-083d9c913b1f`，未设置截止日期。
- 飞书个人任务“开发飞书到当前 Codex 会话的消息入口（参考 OpenRelay）”已创建并分配给汤少坤，GUID 为 `3d4784a6-3a18-453a-8f4f-b53d56761476`，未设置截止日期；当前不存在已启用的飞书到本会话消息入口。

## 未决事项

- v12 在真实任务中是否出现格式、Skills 路由、记忆治理、权限判断或执行可靠性的实质回归。
- 上游何时修复 Responses Lite 自定义基础指令和项目级模型目录问题。
- DSH Persona v1 在真实任务中是否出现表达、Skills 路由、权限判断、工具调用或持续执行方面的实质回归。
- 原始 npm rc.6 经 tarball 对照不包含 `systemPromptPlacement`、结构化请求头、配置 primitives、inventory tabs/grouping、active-view、owner-declared settings exposure、Host provenance 或 default-view contract；这些能力现在统一由源码 fork 承载。远端何时提供可追溯 rc.6 源码仍未知；是否重建本地 rc.6 family 版本、push fork 或准备上游 PR 尚未决定。Host 仍没有通用 package integrity 基线。
- DSH 凭据、自定义网关 Images endpoint 和 actor header 已由临时一次性 Package 真实验证；仍未真实验证的是重启后的持久 `image_gen` attachment、会话重放和文本模型后续回合链路。再次付费调用需重新获得明确授权。
- 自动化正式负载与日报阅读价值由各自 handoff 跟踪，不在提示词版本流程中重复维护。
- 当前动态操作与通信场的真实视觉节奏、窗口位置、并行动画、COGNITIVE/COMMS/RESPONSE 可读性、折线和 Command Channel 手感仍需汤少坤在刷新后的页面中直接审阅；运行诊断只能证明挂载与数据链路正常，不能替代视觉验收。
- active-view 支持由当前源码 runtime 的 `conversation.composer` 结构化 chain currency 提供，并由 JARVIS 包通过 `registerDefaultView` 声明。JARVIS 首次真实切换暴露的 snapshot-hook 错误已经修复且 live occupant active；仍需汤少坤实际视觉确认。任何后续合并或升级都必须保持空白 Hero、审批/提问与 Chat/Trajectory 原样。
- Cordis Inspect 与 PI-AI stream-read 分类改动均已由源码 runtime 加载；未知 Client Service 真实查询与回归测试通过。旧悬空会话仍需冷打开确认 persistence repair 的呈现。`stream_read_error` 暂按自定义 OpenAI 网关的瞬时响应流故障处理，复用默认有限指数退避，不扩大为无限或全错误重试。
- 当前 Codex Desktop/宿主是否提供受支持的方式，将外部消息可靠注入一个已经存在的指定会话；如果只能通过 app-server 或其他 backend session 续接，如何与当前桌面会话身份准确对齐。
- 飞书事件入口需要使用哪个明确应用与本人身份、采用长连接还是 Webhook、如何保存绑定和去重状态，以及持久监听组件的安装、权限和回滚边界。
- `dsh-extensions` 已进入 Web profile 的真实安装闭包且源码 Host 已完成三次冷启动。Settings、ImageGen namespace、JARVIS activation、完整 bundle identity 与 source peer identity 已验证；仍需完成 JARVIS/ImageGen 实际视觉交互和两个 Loader entries 的 dispose/remount。源码分支采用 fork/push、上游 PR、私有 rc.6 family 构建还是继续本地维护仍未决定。

## 下一步

1. 继续通过可归因的真实任务反馈观察 v12，不运行固定合成评分。
2. 下一次需要修改 Codex prompt 时，先展示相对 v12 的具体变化与权限影响；批准后直接发布下一版本并更新 Changelog。
3. 若 v12 出现实质回归，不修改旧 v12 文件；以新的版本号发布经批准的修正或恢复内容。
4. 通过新的 DSH Jarvis 创造模式会话观察真实任务，不因为身份与 Cordis 工具探针通过就假定长期行为无回归；已挂载旧代际的会话不强行切换。
5. DSH 升级前在 `lifekernel/dsh-normalization` 分支比较上游是否已有等价 prompt placement、结构化请求头、settings exposure、package provenance 与 default-view contract；只在 `src/` 解决冲突并重新生成 catalogs，随后运行 typecheck、聚焦 tests、doc-sync、GUI 保存保护、新会话身份探针和工具调用测试。
6. 后续 DSH persona 变化继续使用带版本号文件与稳定指针，不在已启用的 `jarvis-v1.instructions.md` 中静默改写。
7. 刷新后冷打开旧“优化Jarvis UI交互体验”会话，确认 `cordis_inspect_query` 不再保持运行中。不要主动制造网络错误；后续从自然发生的 `llm/retry` 事件验证有限指数退避。
8. JARVIS 后续只在 `dsh-extensions/packages/dsh-jarvis-ui/src/` 针对真实使用问题迭代，禁止回到 `~/.dsh/plugins` 或手改 `lib/client.js`；conversation active-view contract 不得退回根级 store、CSS `:has(...)` 或模块类名选择器。视觉确认仍应覆盖 COGNITIVE STREAM、过程 COMMS、最终 RESPONSE、结果吸收、Command Channel，以及 Chat/Trajectory 原生 Todo/Composer 的恢复。
9. 持久 `image_gen` 的 attachment、会话重放和文本模型下一回合仍需单独验证；此次唯一付费授权已经消费，如需新的真实图像请求必须另行明确授权。
10. 刷新当前设置页，视觉确认 imagegen 只显示一个包卡片、卡片标注 2 个组件且展开后有主入口与 `/tool` 的独立状态；同时检查三个来源页签的包计数和窄宽度表现。若后续要显示官方插件的本地修改状态，先扩展 Host inventory 的包解析、版本和完整性基线，不在 Client 维护手工名单。
11. 在“插件配置”中确认图像生成与其他卡片一样默认折叠、箭头与 footer 一致，并在展开后核对覆盖 badge、恢复默认值、只读禁用和五个字段布局；自动测试与运行态 revision 已通过，但不能替代视觉验收。
12. 按个人主任务继续推进 DSH：先收敛进行中的 Jarvis UI 八项优化，再开发任务看板插件，最后建立按项目加载不同插件的项目级插件机制；若实际依赖关系改变，再调整顺序，不把当前排列误作不可变计划。
13. 飞书消息入口开始实施时，先验证当前宿主的原生 session 续接接口和“当前会话”可寻址性；随后基于 OpenRelay 形成只覆盖事件接入、显式绑定、连续 follow-up、顺序和去重的最小设计，单独说明新增应用/权限、持久进程、评测方法与完整回滚方案并等待实施确认。
14. 三次 source Host 冷启动、Settings RPC、content-hashed refresh/HMR、完整 JARVIS Client activation 与 source-only 卸载边界已验证。下一次维护窗口只需验证两个 Loader entries 的 dispose/remount 和 ImageGen 持久链路；失败时先移除两个 profile dependencies 以恢复无用户插件的 source runtime，不恢复旧目录或常驻 npm fallback。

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
- [`develop-dsh-plugins` Skill](../../../../.agents/skills/develop-dsh-plugins/SKILL.md)
- [LifeKernel DSH 扩展源码](../../../../dsh-extensions/README.md)
- [DSH checkout-owned source launcher](/home/Shaokun.Tang/Projects/deepseek-harness/README.md)
- [DSH 扩展部署与回滚](../../../../dsh-extensions/DEPLOYMENT.md)
- [公开 rc.5、npm rc.6 与本机补丁三方审计](../../../../dsh-extensions/RC5_RC6_AUDIT.md)
- [本地 Harness 源码分支](/home/Shaokun.Tang/Projects/deepseek-harness)
- [OpenRelay 参考项目](/home/Shaokun.Tang/Projects/openrelay/README.md)
- [飞书到当前会话消息入口任务](https://applink.feishu.cn/client/todo/detail?guid=3d4784a6-3a18-453a-8f4f-b53d56761476)
