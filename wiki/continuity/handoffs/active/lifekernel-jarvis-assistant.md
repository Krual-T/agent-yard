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
    resource: ../../../../.codex/model-instructions/jarvis-v17.instructions.md
    author: process:codex
    last_modified: 2026-08-24
  - id: jarvis-prompt-changelog
    resource: ../../../../.codex/model-instructions/CHANGELOG.md
    author: process:codex
    last_modified: 2026-08-20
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
  - id: dsh-tailscale-direct-bind
    resource: conversation://lifekernel/2026-08-16-dsh-tailscale-direct-bind
    author: human:tang-shaokun
    last_modified: 2026-08-16
  - id: dsh-tailscale-direct-https
    resource: conversation://lifekernel/2026-08-16-dsh-tailscale-direct-https
    author: human:tang-shaokun
    last_modified: 2026-08-16
  - id: dsh-jarvis-default-theme-and-blank-view
    resource: conversation://lifekernel/2026-08-16-dsh-jarvis-default-theme-and-blank-view
    author: human:tang-shaokun
    last_modified: 2026-08-16
  - id: dsh-source-host-hmr-enablement
    resource: conversation://lifekernel/2026-08-16-dsh-source-host-hmr
    author: human:tang-shaokun
    last_modified: 2026-08-16
  - id: dsh-jarvis-unified-hud-runtime
    resource: conversation://lifekernel/2026-08-17-dsh-jarvis-unified-hud-runtime
    author: human:tang-shaokun
    last_modified: 2026-08-17
  - id: dsh-extension-theme-bootstrap
    resource: conversation://lifekernel/2026-08-17-dsh-extension-theme-bootstrap
    author: human:tang-shaokun
    last_modified: 2026-08-17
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
  - id: fayu-codex-lite-workaround
    resource: command://ssh/fayu-dev-tsk/2026-08-17
    author: process:jarvis
    last_modified: 2026-08-17
  - id: codex-fayu-provider-key-split
    resource: conversation://lifekernel/2026-08-18-codex-fayu-provider-key-split
    author: human:tang-shaokun
    last_modified: 2026-08-18
  - id: datgs-codex-instructions-v1
    resource: command://ssh/fayu-dev-tsk/2026-08-19-datgs-codex-instructions
    author: process:jarvis
    last_modified: 2026-08-19
  - id: j-space-skill-removal
    resource: conversation://lifekernel/2026-08-19-j-space-removal
    author: human:tang-shaokun
    last_modified: 2026-08-19
  - id: dsh-rc7-pluginized-merge
    resource: conversation://lifekernel/2026-08-18-dsh-rc7-pluginized-merge
    author: human:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-rc8-selective-intake
    resource: /home/Shaokun.Tang/Projects/deepseek-harness-r8-intake/docs/jarvis-downstream.zh.md
    author: process:jarvis
    last_modified: 2026-08-20
  - id: dsh-jarvis-monorepo-migration
    resource: /home/Shaokun.Tang/Projects/deepseek-harness-jarvis-migration
    author: process:jarvis
    last_modified: 2026-08-19
  - id: codex-remote-thread-provider-filter
    resource: conversation://lifekernel/2026-08-18-codex-remote-thread-provider-filter
    author: human:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-jarvis-managed-input-response-cards
    resource: conversation://lifekernel/2026-08-18-dsh-jarvis-managed-input-response-cards
    author: human:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-upstream-stream-read-error
    resource: https://github.com/deepseek-ai/deepseek-harness/discussions/3158
    author: person:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-upstream-generic-candidates
    resource: https://github.com/deepseek-ai/deepseek-harness/discussions/3159
    author: person:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-upstream-queue-contract-comment
    resource: https://github.com/deepseek-ai/deepseek-harness/discussions/477#discussioncomment-18068134
    author: person:tang-shaokun
    last_modified: 2026-08-18
  - id: dsh-jarvis-idle-motion
    resource: conversation://lifekernel/2026-08-18-dsh-jarvis-idle-motion
    author: human:tang-shaokun
    last_modified: 2026-08-18
  - id: fayu-lark-skill-install-disable
    resource: command://ssh/fayu-dev-tsk/2026-08-20
    author: process:jarvis
    last_modified: 2026-08-20
  - id: jarvis-subagent-prompt-proposal
    resource: conversation://lifekernel/2026-08-23-jarvis-subagent-prompt
    author: human:tang-shaokun
    last_modified: 2026-08-23
  - id: openai-codex-subagents
    resource: https://developers.openai.com/codex/agent-configuration/subagents
    author: organization:openai
    last_modified: 2026-08-23
  - id: anthropic-multi-agent-research
    resource: https://www.anthropic.com/engineering/multi-agent-research-system
    author: organization:anthropic
    last_modified: 2025-06-13
  - id: mast-multi-agent-failures
    resource: https://arxiv.org/abs/2503.13657
    author: research:cemri-et-al
    last_modified: 2025-03-17
  - id: multi-agent-collaboration-help
    resource: https://arxiv.org/abs/2602.04234
    author: research:nauman-et-al
    last_modified: 2026-06-21
  - id: kimi-k25-parl
    resource: https://arxiv.org/abs/2602.02276
    author: organization:moonshot-ai
    last_modified: 2026-03-25
  - id: kimi-webbridge-browser-integration
    resource: conversation://lifekernel/2026-08-23-kimi-webbridge
    author: human:tang-shaokun
    last_modified: 2026-08-24
  - id: douyin-favorites-inventory
    resource: conversation://lifekernel/2026-08-24-douyin-favorites
    author: human:tang-shaokun
    last_modified: 2026-08-24
  - id: bilibili-favorites-inventory
    resource: conversation://lifekernel/2026-08-24-bilibili-favorites
    author: human:tang-shaokun
    last_modified: 2026-08-24
  - id: pdf-inspector-favorite-review
    resource: conversation://lifekernel/2026-08-24-pdf-inspector-favorite-review
    author: human:tang-shaokun
    last_modified: 2026-08-24
  - id: lifekernel-anydoc-installation
    resource: conversation://lifekernel/2026-08-24-anydoc-installation
    author: human:tang-shaokun
    last_modified: 2026-08-24
  - id: local-document-reading-skill
    resource: ../../../../.agents/skills/read-local-documents/SKILL.md
    author: process:jarvis
    last_modified: 2026-08-24
  - id: luna-girlfriend-adoption
    resource: conversation://lifekernel/2026-08-26-luna-girlfriend-adoption
    author: human:tang-shaokun
    last_modified: 2026-08-26
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-26T10:12:42+08:00
  promotion:
    status: resolved
    targets:
      - projects/lifekernel.md
    rationale: Jarvis 的长期定位由 LifeKernel 项目页承接；版本、实现和观察状态以提示词、Changelog、Skill、代码及本 handoff 的近期进度为权威，不重复创建正式 Wiki 页面。
  value:
    continuity: high
    durable: high
    rationale: Jarvis 的上位目标、权限边界、Codex 与 DSH 双宿主提示词流程及 DSH 本地适配的升级边界会持续影响后续行为；完整旧文本由 Git 或本机备份保存，不需要继续复制到 handoff。
  card:
    current: "Jarvis v18 保持生效。能力扫描、Command Center App automation、旧 evolution 扫描链和 operate-life-kernel Skill 均已删除。当前态势直接检索 OKF Wiki/continuity；需要实时日程、任务或消息时按需调用飞书路由。邓采方已在真实设备上使用 Luna，初始化器验收事项关闭。历史评审与简报运行态保留。"
    decision: "进化由用户感知、任务失败、重复绕路或已发布退化触发，保留量化 improvement item，不运行周期能力扫描。用户感知决定迭代方向；三个完整日看方向，七个完整日决定保留、修订或回滚。不再维护专用个人总控层。"
    next: "2026-08-29 复核 2026-08-26 至 08-28 的三日观察；2026-09-02 复核 2026-08-26 至 09-01 的七日观察。观察期内避免继续修改同一表达行为。"
---

# Handoff

## 前因

LifeKernel 只为汤少坤服务，目标是逐步形成接近 Jarvis 的个人助手。Jarvis 应理解当前真实处境，给出有主见的判断，在授权边界内推进重要事项，并从可归因的真实结果中调整能力，而不是用机制数量替代实际帮助。

## 用户意图

汤少坤认为每次复制一份完整 Jarvis prompt 难以维护，也不方便直接阅读 diff。他希望继续保留清楚的 v1、v2……版本表达，但不想维护 candidate、release、哈希和整套重复历史。最初简化时一并删除了软链接；随后他发现让 config 直接编码当前版本会使每次发布同时修改配置，批准恢复一个职责单一的稳定激活软链接。

2026-08-18，汤少坤指出 Jarvis 中文输出有时会把语义可恢复的量词、代词、介词或情态动词显式写全，形成英语式完整句法和翻译腔；原例还暴露了并列成分结构不一致。他确认将这项规则原位写入 Codex 主提示词的“表达与沟通→回复方式”，而不是写入 `AGENTS.md` 或新增孤立补丁段落。

2026-08-20，汤少坤认为恢复过往信息时使用“回顾”不够自然，并授权在“回忆”和“想一下”之间选择后迭代 Jarvis。v14 先采用“回忆一下”，随后他进一步给出最终原文：把动作描述从“恢复”改为“查看”，删除“核对之前的记录”这一备选，使用“回忆一下”“想一想”“想一下”等口语化的自然表达。该表述以 v15 启用。

2026-08-23，汤少坤提出继续迭代 Jarvis 系统提示词，希望更主动地善用子智能体，并要求调研学术研究、OpenAI、Anthropic、Z.AI/GLM、Kimi 及 GitHub 开发者经验。调研结论是：多智能体收益由可分解性、独立上下文价值、协调密度、交付合同和复核决定，不随 Agent 数单调增长；部分覆盖任务中单智能体仍优于所有多智能体配置，过早互相参考还会降低探索多样性。汤少坤随后批准把主动委派原则写入 v16，并明确删除“宿主允许且子智能体工具可用时，无需等我点名”这一开头。v16 现直接要求主动判断委派收益，在存在独立工作流、上下文隔离价值、独立验证或宽搜索收益时默认委派，同时规定小型只读探查、任务地图、文件所有权、主智能体责任、证据复核、边际收益停止和有限失败恢复。固定角色、模型、并发数与完整工作流仍未写入稳定提示词，权限与数据边界不变。

2026-08-24，真实 Codex 会话暴露运行时的 `explicitRequestOnly` 多智能体限制：更高优先级的宿主指令不会把 v16 中的通用主动性表述认定为当前任务的显式子智能体请求，但允许用户或适用的 `AGENTS.md` 明确授权。汤少坤因此建议撤回 v16 的提示词层变化，并把委派合同迁移到用户级而非项目级 `AGENTS.md`。最终按已发布版本不原地改写的规则发布 v17：正文精确恢复到 v15 基线，v16 保留历史；用户级 `~/.codex/AGENTS.md` 明确要求 Codex 按既定收益条件主动派生子智能体。

同日，汤少坤希望 Jarvis 能查看小红书收藏及具体内容，并明确选择使用本机日常 Chrome，而不是临时浏览器配置。Kimi WebBridge 已持久安装并连接现有登录会话；当前授权限于低频、只读的小红书导航、解析和截图。浏览器扩展技术上可以点击、填写和提交，但点赞、评论、关注、发布、收藏变更及其他外部状态修改没有获得默认授权，验证码和平台风控也不得绕过。

2026-08-24，汤少坤批准在原标题和分类清单上补充列表级元数据。Jarvis 直接复用页面中已加载的 371 张卡片，没有重新分页或打开正文；全部有标题记录均补齐作者、作者 ID、图文/视频类型、点赞显示值和笔记 ID，并与原序号及标题分类一一合并。增强清单仍只保存在 Git 忽略目录，不保存 Cookie、xsec_token、头像或封面地址。

同日，汤少坤要求继续收录抖音收藏。Jarvis 通过已登录的本机 Chrome 低频只读读取收藏列表，17 个分页响应共覆盖 162 个收藏位，其中 129 条作品当前有效、33 条由接口明确标记失效，最后一页明确 `has_more: 0`。有效作品含 116 条视频、13 条图文，来自 129 个不同作者；列表级数据包括描述、作者、作者 ID、作品 ID、发布时间、时长、内容类型及点赞、收藏、评论、分享数，但不含准确收藏时间。另收录 2 个收藏夹和 3 个合集；音乐与短剧页面均明确为空。清单和 JSONL 只保存在 Git 忽略目录，未保存 Cookie、签名参数、鉴权 token、封面或媒体地址，也未打开详情、播放或执行任何互动。

同日，汤少坤要求继续收录 B 站收藏。Jarvis 通过已登录的本机 Chrome 读取 4 个自建收藏夹；页面和资源 ID 接口一致显示 128 个收藏位，其中列表详情可读 126 个，去重后共 125 个作品。111 个收藏位当前有效，15 个由列表明确标记失效，另有 2 个资源 ID 仍存在但收藏列表和作品详情接口均不返回；后两者只记录 BV 号与资源 ID，不补造标题、作者或收藏时间。126 个可读位置提供准确收藏时间、标题、简介、UP 主、BV 号、发布时间、时长、分 P 数及播放、收藏、弹幕数。另收录 6 个订阅合集/收藏夹的名称、作者和内容数。清单和 JSONL 只保存在 Git 忽略目录，未保存 Cookie、CSRF、鉴权 token、头像、封面、播放或下载地址，也未播放、点赞、投币、评论或改变收藏。

汤少坤随后确认不应让已完成的收藏资料长期占用草稿目录。Jarvis 将三平台产物迁入 Git 忽略的 `.lifekernel/favorites/`：日期快照保存平台原始结构，`index/current.jsonl` 提供跨平台统一检索，`views/` 保存可读概览和平台清单，`queues/` 只用于与具体目标绑定的短期处理。小红书两份早期标题与分类中间稿经逐条验证，371 条标题、原序号和分类均被增强快照完整覆盖后删除。统一索引将 B 站 128 个收藏位按 BV 号合并为 125 个作品，最终收录 625 个跨平台作品，其中 609 个当前可用、14 个明确失效、2 个只有资源 ID；抖音另有 33 个失效作品只有 ID，未补造完整索引记录。

汤少坤指定从小红书《PDF 解析终于不用全走 OCR 了》开始利用收藏库，并要求 Jarvis 自行恢复 Kimi WebBridge。问题最终定位为 Chrome 未运行且 Codex 进程缺少桌面环境变量；从 GNOME Shell 取得必要环境后，日常 Chrome `Profile 2` 与 WebBridge v1.11.6 已重新连接。Jarvis 通过只读会话读取原笔记和评论，定位项目为 Firecrawl 的 `pdf-inspector`，未点赞、评论或改变收藏。

随后完成一手核验：笔记发布时的 `0.1.7` 路线确实以纯 Rust 原生文本分类、提取和 Markdown 转换为主，官方给出的 10–50ms 分类、原生文本 PDF 200ms 内处理，以及 200 份 PDF 基准的 0.875/0.915/0.814 均能在当日仓库资料中找到。当前包已发展到 `1.17.0`，并在 `v1.15.0` 起加入可选 PP-OCRv6 Small；默认和浏览器路径仍不加载模型，启用本地 OCR 则需要外部 PDFium、ONNX Runtime 和模型。公开 issue 同时确认中文 CID 字体、错误或不可见 OCR 文本层、混合扫描误路由、空 Markdown 静默成功和 Word/WPS 表格误吞仍是真实边界。结论不是替换 PyMuPDF/MinerU，而是把它作为候选的快速原生路径与页面级路由器做隔离小样本试验；生产接入前必须用结果质量门禁捕获中文乱码、空/稀疏文本和扫描正文遗漏。

汤少坤随后澄清，这项能力不用于 DATGS，而应作为 LifeKernel 自身读取本地文件的通用能力；在确认 Jarvis 当时只有 `pdftotext`、`pdfinfo` 和 LibreOffice 等分散回退、没有稳定统一的 Office／电子书／表格读取入口后，他明确批准安装 AnyDoc。实现采用项目级 `read-local-documents` Skill，固定 `@firecrawl/anydoc@0.2.3` 到 Git 忽略的 `.lifekernel/tools/anydoc/0.2.3/`，转换只调用本地二进制，不上传文件、不全局安装、不改原文件，默认把派生 Markdown 放入临时目录。扫描版或图片型 PDF 明确失败并提示需要 OCR；版本升级、云 OCR 和其他权限扩张仍需再次批准。

同日，汤少坤通过截图指出 `Content scan` 卡片的圆形雷达会在旋转时离开卡片边界，并要求先确认对应工具，再判断是否有更准确的展示方式。目标不只是给雷达补定位，而是让运行态视觉与 `grep` 等工作区文本匹配的真实语义一致，同时保持当前连续自由空间 HUD 的边界、碰撞与状态真实性。

2026-08-15，汤少坤进一步确认 DSH 只需直接从 Git 源码 checkout 启动，不再需要常驻的官方 npm rc.6 fallback。官方版本以后如需对照可临时重装，不应继续让日常 launcher、安装脚本和运行心智模型依赖两套入口。

2026-08-18，随着 JARVIS DSH 的持续开发，汤少坤进一步决定把 JARVIS 产品层与官方 Web UI、默认插件等非运行核心内容解耦。后续不再把同步这些官方产品层改动作为升级目标，只在遇到相关问题或发现有价值实现时借鉴其修复；当前需要先整理可执行的源码所有权、装配、版本、测试、部署和上游维护边界。

汤少坤随后明确了期望的实现模型：被 JARVIS 产品层改造的官方插件复制到自有命名空间并以新包名维护，生产装配关闭对应官方插件、启动自有实现；自有包若使用其他官方包的公开内容或运行能力，必须显式声明依赖，并据此形成可检查的整体依赖图。具体哪些当前改动应复制为产品包、哪些仍属于通用运行核心，需要按职责而非仅按“修改过”继续分类。

进一步讨论后，汤少坤指出逐包复制、改名和替换仍然过于复杂，尤其是后续不仅修改 UI，还会修改 Agent Loop 等跨层语义；他希望参考成熟下游项目如何维护同时横跨产品层和运行核心的长期分叉。逐包替换方案因此不再视为已确定实现，当前需要在完整下游产品 Fork、显式补丁栈和稳定接口分层之间选择更简单且符合单用户持续演进的模式。

汤少坤随后显式调用 J-Space，要求形成完整方案，并于 2026-08-19 要求开始持续推进。当前采用“单一 JARVIS DSH 下游产品 Fork”：`deepseek-harness` Monorepo 作为唯一 DSH 产品源码，UI、Client Runtime、Host 与 Agent Loop 允许按同一语义目标跨包协同修改；官方仓库仅作为只读参考和选择性修复来源，不再常规 merge/rebase。现有 LifeKernel `dsh-extensions` 中属于 DSH 产品的代码逐项迁入该 Monorepo，LifeKernel 只保留 Persona、私有配置、知识、运行参数和部署记录。迁移先在隔离候选工作树完成，不直接改变当前运行态。

同日后续核验确认，第三方 `J-Space-Cognition-Suite` 虽引用了真实的 Anthropic J-space 研究，却把需要内部激活与 J-lens 才能观测的机制错误等同于普通提示词可主动访问的“内在工作区”；其大幅 Benchmark 提升也缺少足以复现的逐题材料，并存在题量、耗时和独立结果不一致等严重可信度问题。汤少坤据此要求删除 LifeKernel 中 vendored 的 `j-space` Skill，18 个文件已完整移除。此前“单一 JARVIS Fork + 窄外部插件层”的决定仍由后续源码审计、第三方插件调研和隔离实现结果独立支持，不把 J-Space 说法作为依据。

2026-08-19，汤少坤要求调研第三方 `zhu1090093659/dsh-web-ui`。源码与历史确认该项目不是官方 Web UI Fork，而是基于官方 npm SDK、Cordis Bundle、Profile 和 Client Slot 的插件 monorepo；发布版提供任务看板与 Host cron、Git 图谱、移动端配对、SSH、图像理解、技能中心、皮肤中心、社区索引及外部 `dsh-better-sidebar`，主分支另有尚未进入聚合发布包的插件管理器。它通过独立包、聚合清单、共享构建契约、全仓 CI、真实 DSH 挂载冒烟和 tag 统一发布维护；官方升级则由维护者人工提升 SDK cohort、修兼容桥和 UI 锚点。其自身审计也确认侧栏和三列布局仍依赖 CSS-module 子串、MutationObserver 与补打语义属性，说明插件化只能稳定承载官方已暴露的扩展面，不能替代 JARVIS 对 Agent Loop、持久恢复和产品级跨层语义的源码所有权。调研据此把方案收敛为已采用的“单一 JARVIS Fork + 窄外部插件层”；未安装或复制第三方代码。

2026-08-16，汤少坤提出下一阶段 HUD 卡片系统的方向：工具卡应有共享的尺寸、位置与显示策略契约；可用槽位由页面与卡片尺寸计算；槽位支持最多三层留影并按规则淘汰；部分信息固定、部分工具在合法区域内动态出现；Goal 等持久卡可以退到暗层让操作卡覆盖；未看完的中间回复在工具开始后应缩为可点击的高优先级卡，而不是被后续工具或回复替换。汤少坤接受统一卡片契约、视觉/驻留优先级分离、每槽三层、留影归档和中间回复待回看，并在候选槽、中心硬禁区、稳定局部分配、迁移预算和 Overflow/History 方案形成后明确批准实施。2026-08-17，统一 HUD v1 已完成部署与当前 GUI 验证。

同日，汤少坤要求从其他 Tailscale 节点直接通过当前主机的 `100.92.227.64:3080` 访问 DSH，同时明确不要用 Tailscale Serve 或把本机端口转发出去，并要求 `127.0.0.1:3080` 必须继续可用。因此目标不是用网络层代理替换回环入口，而是让 DSH 自身在同一端口同时绑定回环和一个明确的 Tailscale IPv4。

## 关键演进

1. Jarvis v1–v15 的行为演进已经根据旧发布记录、Git 提交和 continuity 重建到 `.codex/model-instructions/CHANGELOG.md`。Changelog 只保留每版的主要行为变化和权限影响，精确文本仍由 Git 历史保存。
2. v15 是当前已经获得明确授权并实际启用的版本。它继承 v13 的中文可恢复性省略与并列结构一致性，并按汤少坤原文规定：从当前上下文或 LifeKernel Wiki “查看”过往信息时，使用“回忆一下”“想一想”“想一下”等口语化的自然表达。该变化只影响措辞，不改变记忆来源、检索流程、权限或事实边界。v13 的发布提交为 `3df7b61`；v14 和 v15 提交见 Git 历史。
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
37. 2026-08-15 汤少坤要求持久插件开发的构建、Profile 刷新和重载不要再由他手工执行。`develop-dsh-plugins` 已增加 Agent-owned development loop：Agent 实施改动时默认采用一次性聚焦检查和构建，识别运行 Profile 实际消费的是源码还是隔离安装副本，通过仓库支持的 installer 刷新 Profile，并自行验证安装字节、Client HMR/Fiber 替换或必要的 Host 冷启动；`dev:web` 只用于用户明确需要的人工交互式开发，长期 watcher 不作为 Agent 完成任务的前提。Skill 资源校验和 `quick_validate` 均通过。
38. 2026-08-15 汤少坤把下一阶段唯一开发重心收敛到 Jarvis UI 八项优化，并逐项确认验收方向：所有文字卡片渲染 Markdown；子智能体以带父子/并行关系连线的运行卡片展示真实名称、任务、状态和结果摘要；外围卡片围绕中央核心按数量、内容和视口自适应排布；卡片按内容分档并可展开；Current Focus 表达当前 Todo、所属 Goal、阶段与完成信号；Next Actions 只展示真实轨迹/Todo 队列及依赖、阻塞和完成信号；删除独立 COGNITIVE 卡片与中央状态词，中央保留 J 并显示最新真实 reasoning，动作类型沿用颜色和动画区分；工具、子智能体、Goal/Todo、产物、状态和关系以结构化轨迹/投影为权威，conversation 只保留 reasoning、COMMS、最终回复及输入草稿/提交。任务看板、项目级插件机制、日报信源和飞书消息入口均压后。
39. 2026-08-15 汤少坤进一步否定 JARVIS 右下角旧式 QueueDock，要求像 Apple app switcher：当前执行消息是只读前景卡，FIFO 队列沿同一水平基线向右重叠，不旋转、不倾斜；图片显示真实缩略图，文字可编辑且不得丢图片；末尾虚拟 `+` 打开官方 Composer，并沿用当前 Enter 与 Ctrl/Cmd+Enter 设置。他同时要求 active JARVIS 隐藏上方重复 Goal strip 与底部常驻 stats，Chat/Trajectory 不变。实现因此在 Harness 新增 session-scoped `conversation.queue` selector chain、priority 100 默认 QueueDock、Host `edit-text` 与 pending inbox 图片授权；长回合刷新会把 user event 裁出 Client 窗口，故 `session/queue` 又新增只读 `current` placement，由 Host 从 open turn 完整事件日志投影。JARVIS priority 0 仅匹配 `activeView==='jarvis'`，横向卡组保留官方 InputBar 驻留、IME/图片/模型/权限/提交策略。70 个受影响测试文件共 1140 项、扩展 37 项、Harness 完整 build、Profile source installer、文档与 lint 已通过；旧 Host 页面已确认 900×116 水平卡组、4 张排队卡、`+` 可见、Goal/stats 隐藏和无 console error，最终 Host 冷启动与新 `current` 实际内容验收尚待完成。
40. 2026-08-16 汤少坤指出消息卡不应使用圆角，视觉应与 Goal 等仪器面板一致。Command Deck 随即改为 0px 圆角、10px 切角、无外投影的面板，textarea、缩略图、返回按钮与展开后的官方 Composer 同步去圆角；真实 1856×1000 Chrome 已确认 current/`+` 的 computed radius 为 0、切角 polygon 生效，当前卡显示本轮人类消息且无 console error。同一截图还暴露四张 `reported:` 内部消息误入人类队列：Harness 原本把所有 `next-turn` 无条件映射为 `queued`。现已规定只有 `source.kind==='user'` 才能获得 `current`/`queued`/`steering`，Goal Round、subagent report/settlement、plugin/job notice 等统一映射为 `context`；`session.updateQueue` 独立复核来源并对内部项返回 `queue-item-not-found`，JARVIS fallback 也只认人类 source。新增 Host 分类/防变更与 JARVIS 内部续行测试后，70 个受影响文件共 1141 项、扩展 37 项、lint、双语文档、完整 build、Profile 安装再次通过；只剩新 Host 同端口冷启动验收。
41. 2026-08-16 汤少坤要求直接打开 Host HMR，并接受先暴露问题再修复。Web Profile 的 `hmr` 行现覆盖为 enabled，固定以 `/home/Shaokun.Tang/Projects/deepseek-harness` 为 base，只监听 `packages/`，并忽略源码、测试、声明、source map、coverage 与 dist；日常 Host 源码修改仍需先把目标包构建到实际加载的 `lib/*.js`。冷启动后 PID 155269 继续以 `--host 100.92.227.64` 保留两个直接 listener。一次临时 Loader-managed Host 插件真实记录 `apply v1 → dispose v1 → apply v2 → dispose v2`，证明 Node 模块替换和 Cordis Fiber unwind/remount 已接通；探针 row 与文件随后均已删除。该实验配置不覆盖 `vendor/`、`apps/`、package metadata、exports、依赖图或 Profile 中 content-hashed 外部插件，这些变化仍需冷启动；回滚只需移除 Profile 中新增的 `hmr` 覆盖行。
42. 2026-08-16 汤少坤在 Tailnet 管理面启用 HTTPS Certificates 后，DSH 直接 HTTPS 已落地，不使用 Tailscale Serve 或端口转发。Harness WebServer 新增可选 `networkTls`：明确非回环 host 时，`127.0.0.1:<port>` 保持 HTTP，指定 Tailscale IPv4 在同一端口提供 HTTPS，共享 HTTP route 与 WebSocket upgrade；启动前校验证书覆盖 DNS `serverName`，证书/私钥更新后热加载有效 TLS 上下文。Web runtime 自动信任并打印证书 DNS authority，`DSH_WEB_URL` 仍指向本机 HTTP。Web Profile 已持久配置 `shaokun.taildeb999.ts.net` 与 `~/.dsh/tls/` 证书路径；用户级 `dsh-tailscale-cert-renew.timer` 每周运行，30 天有效期阈值续证。当前实例由已启用的用户级 `dsh-web.service` 托管，PID 179077 同时监听 `127.0.0.1:3080` 与 `100.92.227.64:3080`。本机 HTTP、域名 HTTPS、证书链、WebSocket、Chrome secure context 和 `crypto.randomUUID` 均通过；远程 `settings.describe` 原本与 `credentials.describe` 一样只允许回环，页面加载时对应 403 不表示主会话链路失败。
43. 2026-08-16 Harness 工作树改动已按职责拆成三个本地提交：`db142bddf2` 持久化扩展主题偏好，`9e252ba309` 提供会话实时输入卡组并完成仅人类输入可变更的 Host 权限边界，`539f649eb2` 支持直接可信 HTTPS 与精确 authority 的远程脱敏设置读取。永久 Profile 只允许 `shaokun.taildeb999.ts.net:3080` 调用 `settings.describe`，settings 写入、credentials 与其他特权 RPC 继续只限回环。当前服务因仍有 HUD 任务运行而未重启，tsx 实际加载的 `src/index.ts` 又不在现有 Host HMR 监听范围内，因此该例外要等下一次正常重启才进入运行进程；当前 PID 179077 保持不变。
44. 2026-08-17 汤少坤要求在 Fayu 开发机修复同一 Codex Responses Lite 指令覆盖问题。只读核对确认 `fayu-dev-tsk` 的 `tsk` 用户运行 `codex-cli 0.147.0`、模型 `gpt-5.6-sol`，原用户配置没有 `model_catalog_json`。已把与 0.147.0 匹配、仅将 Sol `use_responses_lite` 改为 `false` 的中性完整模型目录部署到 `~/.codex/model-catalogs/codex-0.147.0-sol-non-lite.json`，并在 `~/.codex/config.toml` 加载；暂存 JSON 校验和 Codex 配置解析均通过，配置权限保持 600、目录权限 700，原配置备份为 `~/.codex/config.toml.before-sol-non-lite-20260817T113239+0800.bak`。本轮没有启用 Jarvis、修改 `~/projects/datgs-backend` 或写入团队 prompt。远端已有多个 `tsk` app-server/proxy 与 code-mode host 进程，为避免中断未知的进行中任务没有强制终止；新启动进程会读取修复，部署前已经运行的长连接仍需后续正常重连或重启验证。
45. 2026-08-17 汤少坤要求重做原生询问用户卡的配色，并在首版验证后明确纠正所有圆角，因为当前 JARVIS 仪器面板使用直角语法。改动落在 Harness 源码 `packages/client/ui-user-questions`，而不是 JARVIS 全局覆盖：卡片改用语义 token 派生的深青黑表面、青色探索/选择态和琥珀推荐/提交态，提高选项描述可读性并区分跳过与提交；外框、选项、自定义输入、数字/复选标记、推荐徽标、关闭/翻页控件和动作按钮全部为 0px 圆角。包级 37 项测试与 TypeScript/bundle 构建通过；3080 实际模块 revision `09a3fe46a729`，服务字节与磁盘 SHA-256 同为 `f45f0679a74a74cab5b72f4aecd5f54c606343933ebb012c659fef90b985e7ac`。2485×1315 真实页面确认各元素计算圆角均为 0、选中青色和启用提交琥珀色生效且无 console/page error；测试浏览器只改变本地草稿选择态，没有提交或改变 Host 待回答状态。完整 GUI 并发回归仅有既有 `ui-primitives/code-block` 懒加载用例超过固定 5 秒，同一用例独立 15/15 通过。Web production frontend 与 built-boot 组装快照通过；完整 Web E2E 因仓库期望的 Playwright `chromium_headless_shell-1228` 未安装而无法形成有效回归结论，HMR/Vite入口测试另受系统没有裸 `pnpm` 命令影响，本轮未为配色改动安装浏览器或改变全局测试环境。
46. 2026-08-17 汤少坤要求审查官方 DSH 更新能否合入当前源码分支。只读 fetch 确认 `upstream/master` 从 `47f943859b` 前进 111 个提交到 `99f6f02fec`（`dsh-v0.1.0-rc.7`），当前 `lifekernel/dsh-normalization` 有 13 个本地提交，并保留询问卡两处未提交样式改动。本轮没有执行真实 merge。`git merge-tree` 确认 11 个显式冲突文件，集中于插件设置页、API proxy、Pi-AI、主题版本及其文档；当前两处未提交询问卡文件也被上游折叠卡改动触及，直接 merge 会先被 Git 拒绝。隔离候选按保留现有设置安全边界组合后，相关 400 项测试中 398 项通过；两项失败都来自 rc.7 与本地设置暴露语义不一致。聚合 Host typecheck 进一步发现上游自动删除了 `settings-not-exposed` 的 RPC 类型/schema，证明还有无冲突标记的编译级冲突。跨仓库审查另确认 rc.7 把 `settings.plugin.item` 改为按 settings namespace 分发的 keyed slot，而 ImageGen 仍按 `id` 注册，机械合并后配置卡会消失；rc.7 还正式禁止跨 UI 插件导入实现值，与当前 ImageGen 依赖本地导出的 `PluginCard/CardForm/ValueField` 方案构成架构冲突。Pi-AI replay degradation 与本地顶层 `instructions`、队列图片授权与上游批量 attachment、询问卡折叠与本地直角主题在正确组合后相关测试均通过。
47. 2026-08-18 汤少坤要求为本机 Fayu Codex 网关同时保留 DCF 与 TSK 两把 key，并指定从 `~/.codex/auth.json` 加载。用户级 `~/.codex/config.toml` 已把原 `OpenAI` provider 拆为 `FayuDCF` 与 `FayuTSK`，两者复用原 base URL 和 `x-openai-actor-authorization` header；默认 `model_provider` 为 `FayuDCF`。两个 provider 使用 Codex 0.147.0 的动态认证命令调用 `jq`，分别读取 `CODEX_FAYU_API_KEY_DCF` 与 `CODEX_FAYU_API_KEY_TSK`。原 `OPENAI_API_KEY` 值已原样迁移到 DCF 字段并删除旧字段，TSK 字段为空等待汤少坤填写；两个配置文件权限保持 600，DCF 密钥不出现在 `config.toml`。TOML、JSON 结构、严格配置加载与动态 DCF 认证均通过；`doctor` 的总体失败来自 provider `/models` 探测超时和当前非交互终端 `TERM=dumb`，不是配置或认证错误。
48. 同日汤少坤填好本机 TSK key，并要求把双 provider 与两把 key 同步到 Fayu 开发机。远端 `~/.codex/config.toml` 原有默认 `Fayu`、不同 endpoint 的 `FayuTmp` 和 non-Lite `model_catalog_json`；迁移只把 `Fayu` 替换为 `FayuDCF`/`FayuTSK`，复用原 endpoint、Responses wire API 与 actor header，保留 `FayuTmp`、模型目录及其依赖的旧认证字段。两把本机 key 已安全合并到远端 `~/.codex/auth.json`，没有输出凭据；配置与认证文件权限保持 600，传输临时文件已删除，原文件分别备份为 `config.toml.before-fayu-provider-split-20260818T110747+0800.bak` 与 `auth.json.before-fayu-provider-split-20260818T110747+0800.bak`。远端 Codex 0.147.0 严格配置、动态 DCF 认证和 provider 可达性经 Doctor 全部为 ok；没有发送真实模型请求，也没有重启或中断既有 app-server。
49. 同日汤少坤明确 rc.7 升级原则：13项本地提交代表目标而非必须保留的实现，应以官方新代码为基础逐项判断上游是否已经满足目标；已满足则删除本地实现，LifeKernel专属行为尽量插件化，并检查ImageGen与JARVIS等现有插件。已从官方 `99f6f02fec` 建立隔离分支 `codex/dsh-rc7-pluginized-merge`，形成11个可审计提交：Inspect structured failure、PI-AI stream read分类、system prompt placement、扩展默认视图、主题持久化/扩展引导、实时Input Deck、可信HTTPS和checkout launcher等保留为通用核心合同；本地settings显式`exposeToWeb`与optional settings实现因rc.7已解决而删除；Provider Headers和插件来源页迁入`@lifekernel/dsh-provider-headers`与`@lifekernel/dsh-plugin-inventory`。官方Host inventory继续作为唯一RPC权威，外部插件只替换官方catch-all Client页。核心四类目录校验和完整Host/Client build通过；四个LifeKernel插件类型检查、90项测试、顺序构建、built-entry smoke和4项部署测试全部通过。JARVIS对后续`loadWindow/loadLatest`采用能力检测，stock rc.7只降级未加载历史跳转，不影响主视图；当前运行composition尚未切换。Profile依赖层已出现四个content-hashed包，但`cordis.patch.yml`仍只挂载ImageGen/JARVIS，新增两个设置插件未激活。
50. 同日汤少坤发现 Windows Codex Desktop 连接 Linux Host `DT-Home` 后，LifeKernel 只显示少量任务。只读核对确认 Linux `~/.codex/sessions` 最近31天仍有151个未归档JSONL，`state_5.sqlite`有840条任务、其中LifeKernel 144条，数据没有丢失。当前0.147.0 `thread/list` 默认只返回新Provider `FayuDCF` 的任务；显式传 `OpenAI` 可返回旧任务，传空数组或 `OpenAI`+`FayuDCF` 可同时返回新旧任务。Desktop 0.147.0 bundle确认最近任务列表显式发送`modelProviders:null`，app-server把null解析为当前默认Provider，而不是全部Provider。独立实验确认兼容别名本身无效，默认内部ID恢复为`OpenAI`后旧任务立即重新出现。汤少坤批准后，DCF内部ID已恢复为`OpenAI`但显示名仍为`Fayu DCF`，独立`FayuTSK`保持不变；4条新`FayuDCF`任务的state DB与JSONL session meta均迁为`OpenAI`。活跃rollout使用等长原位修改，inode与长度不变，后续追加和全文件JSON解析正常。Desktop同参数的State DB路径与JSONL修复路径均返回50条LifeKernel任务、仍有下一页，包含当前任务且Provider全部为`OpenAI`。备份位于`~/.codex/backups/provider-id-migration-20260818T145400+0800/`；当前托管app-server仍持有启动时的旧默认值，需Windows断开并重连`DT-Home`后加载新配置。
51. 同日汤少坤指出最终回复底边被“新消息”输入卡盖住属于视觉层级问题，并明确拒绝只提高局部z-index：输入区应以Card接入连续HUD Layout，但位置仍固定；显示层级必须由Layout统一编排，顺序为当前Assistant回复、输入Card、普通HUD卡。实现新增fixed/anchored placement、content/input/response语义层与reserve/overlap语义；同一session-scoped Slot store在`conversation.queue`发布Deck、变换后track与官方Composer的单一视口矩形，由view侧按stage坐标转换为固定输入Card。输入业务状态与DOM继续归官方Composer，旧document级Deck/response obstacle扫描和window事件桥已删除。compact response作为居中Managed Card移到`.jox2-shell`外，根容器不再建立独立stacking context；content层为300–399、input为400、response为401，input/response可互相重叠但都为content保留空间。JARVIS 71项测试、类型检查、构建与完整扩展workspace check通过；Profile安装后源/安装Client SHA-256均为`60c7aabbf6d52f9abefdca67bf3c9fb6d94941cc184cf7e505d9058b733c709b`。1600×1000真实Chrome在长回复会话中确认foreground为401、input为400、回复位于隔离shell外，重叠点`elementFromPoint`命中`surface:response`。随后修复Reader打开后仍保留foreground response的问题：`responseCard`在`readerOpen`时不再注册或渲染；真实点击前为response=1/foreground=1/reader=0，点击后为response=0/foreground=0/reader=1且Composer隐藏，Console/Page error为0。最终源/Profile Client SHA-256为`65808b86f9f90e5eb983e2114daa3ba01f92448d3253ec7ad60c7d5bc032428a`；证据为`.lifekernel/verification/jarvis-managed-input-response-final.png`与`.lifekernel/verification/jarvis-reader-exclusive-final.png`。
52. 同日汤少坤指出当前JARVIS页不显示通过`/j-space`加载的Skill内容。核对确认官方“对话”页已有`上下文注入 · j-space`折叠行并能显示完整`<skill_content>`，缺口只在JARVIS自定义view。JARVIS现从Conversation当前窗口中筛选当前直接用户回合之后、`source.kind==='skill-invocation'`且具有合法name的context节点，生成高保留优先级`Loaded skills` HUD卡；不解析模型文本来判断Skill身份。每个`/name`默认折叠，展开后在卡内滚动显示模型实际收到的文本，单项最多20,000字符，超限时明确提示官方对话页保留完整内容；下一条直接用户消息推进边界后旧Skill卡退出。新增纯投影与截断测试，JARVIS完整74项测试、类型检查和Client/Host构建通过。content-hashed Profile安装后源、安装与3080服务bundle SHA-256均为`7f2c52303bbeff029b9586f28e52df8abbfcd4d359c57c42513f8f91143b033b`，运行revision为`4a55b152d3aa`；1440×1000真实GUI确认卡片和`/j-space`各1个、展开包含`The J-Space Premise`、与Composer/当前回复均不重叠，Page error为0。
53. 同日按“当前所有体验不能回退”完成rc.7正式切换。最终安装后的首次冷启动暴露两个Client Slot兼容问题：ImageGen向keyed `settings.plugin.item`仍传`id`，Inventory页签仍从嵌套`props.inject`读取rc.7已直接合并进props的成员；两项均已在LifeKernel外部插件源码修复并重新构建、安装。四插件共99项测试、类型检查、构建、built-entry smoke和部署测试通过。随后按汤少坤要求把隔离升级目录迁入长期路径`/home/Shaokun.Tang/Projects/deepseek-harness`，临时`deepseek-harness-rc7-pluginized`目录已消失；旧`lifekernel/dsh-normalization`主工作树及全部未提交内容完整保存在`/home/Shaokun.Tang/Projects/deepseek-harness-pre-rc7-preserved-20260818`。systemd WorkingDirectory、Profile HMR base及两个GUI验证脚本均改为正式路径；迁移中发现并修复HMR残留路径导致的自动重启循环。最终服务PID为`1260939`，连续观察期间`NRestarts=0`，回环HTTP与Tailscale HTTPS均为200。真实GUI脚本确认设置页五个页签、四个LifeKernel包、三个官方Inventory RPC、Provider Headers、ImageGen配置卡及询问卡体验全部正常；启动日志与正式页面均无Loader、Console或Page error。扩展默认`link:`依赖现解析到正式rc.7路径，四插件99项测试、类型检查、构建、built-entry smoke和部署测试再次通过。正式rc.7工作树保留9个已理解的未提交Conversation体验适配文件；没有提交、覆盖或删除旧分支内容。
54. 同日汤少坤进一步澄清Communication Reader的状态语义：点击居中回复进入Reader，不只是Reader打开期间临时隐藏foreground response，而应立即把该回复scene标记为已收起；之后无论通过X或点击周围关闭Reader，居中回复框都不得恢复。`openCommunication()`现先写入`collapsedCommunicationKey`再打开Reader，`readerOpen`期间继续完全不渲染response/foreground。JARVIS 11个测试文件74项、TypeScript和构建通过；rc.7 Profile安装后源/安装Client SHA-256均为`1e26f02d16a90ee57b23e367c93c8cad7af4705db63e5484aac0a3a551534a28`。真实状态链为初始response=1/reader=0，进入Reader后response=0/reader=1，退出后response=0/reader=0；退出后只保留普通HUD中的`LATEST`摘要卡，不恢复居中回复窗口，Console/Page error为0。证据为`.lifekernel/verification/jarvis-reader-dismisses-response-final.png`。
55. 同日汤少坤要求说清并清理旧pre-rc7工作区。审计确认旧目录的71个文件状态不是71项独立功能，而是有界历史窗口、扩展主题与启动配色、询问卡主题、空白会话/输入区适配四组目标展开出的源码、测试和双语文档；68个路径已由正式rc.7的本地提交重新实现，剩余3个路径只是Web输入架构说明的一句英文、一句中文和翻译配对记录。最后3项已用`apply_patch`迁入正式仓库并通过定向translation-pairing检查，随后路径集合复核为old=71、overlap=71、old_only=0。正式`deepseek-harness`已从linked worktree转为拥有独立`.git`的正常仓库；对象完整性`git fsck --no-dangling`通过。旧`deepseek-harness-pre-rc7-preserved-20260818`、`/tmp/dsh-before-theme`、`/tmp/dsh-rc7-clean`及Git解耦临时元数据已移入系统回收站。迁移后的3个文档文件随后按汤少坤要求形成提交`bf34435ec0 docs(conversation): document custom blank view controls`。正式仓库剩余未提交内容均属于仍在整理的暂停/继续执行功能，覆盖实现、测试、README与Agent Note；不再存在待迁移的旧功能。
56. 同日汤少坤授权审查本地通用修复与功能并向官方反馈。核对当前官方`master`仍为rc.7合并提交`99f6f02fec`，仓库Issues关闭、Discussions启用。逐项检索3120个现有主题后确认：结构化Client Inspect失败不结算已有完全匹配的#848，无页面响应永久挂起另有#1607；输入被接受后静默排队已有#477；历史页事件/字节上限已有#1706与#1651；远程特权接口已有#1054与#2689。没有匹配的`stream_read_error`分类问题已发布为General #3158；Provider system prompt放置、扩展默认会话视图与可替换Input Deck、扩展主题持久化与首帧bootstrap、锚点式有界历史窗口、明确非回环监听器的直接HTTPS五项通用合同集中发布为Ideas #3159。#477下另补充Host权威`current/queued/steering/context`投影、仅直接人类队列可变更、`edit-text`保留非文本块和可替换Queue呈现链的实现经验。三处内容均由`Krual-T`发布并回读验证，无本机路径、私网地址、凭据、LifeKernel或JARVIS专属细节。checkout启动器、询问卡具体视觉、Provider Headers/Inventory页面和具体插件组合明确不建议进入官方核心；暂停/继续功能尚未稳定，也没有作为已完成候选发布。

57. 同日汤少坤以输入`/j`但无候选的截图纠正了“Skill内容显示”问题：官方预期是在输入`/`时显示命令与技能分组，`/j`过滤到`j-space`，不是只在发送后显示Skill正文。真实DOM确认候选listbox和option已生成且有正常矩形，但候选中心点`elementFromPoint`命中JARVIS stage；根因是官方Composer卡的`jox2-deck-open`动画以`clip-path: inset(...)`并用`both`保留终态，持续把向上展开、超出输入卡边框的overlay后代裁掉。修复将动画改为仅opacity与brightness，不调整Host catalog、不克隆输入逻辑，也不施加菜单局部超大z-index。新增样式回归断言后JARVIS 75项测试、typecheck与build通过，content-hashed Profile安装后真实1393×363页面确认`/j`候选1个、Composer clipPath为none、命中点属于option后代、点击后draft为`/j-space `且Page error为0。随后并发完成的Idle/Final低速常驻动效重新构建并冷重启，仍包含本修复；当前源/Profile SHA-256为`753c554c10643c2f1b842a0bb330eff1c3e1fcd20223b79895fc7807b11e84e9`，服务revision为`e0f792cffb4b`。

58. 2026-08-19 汤少坤要求开始持续推进“单一 JARVIS Fork + 窄外部插件层”。隔离工作树`/home/Shaokun.Tang/Projects/deepseek-harness-jarvis-migration`从`6708737b73`继续在`codex/jarvis-monorepo-migration`迁移`@lifekernel/dsh-provider-headers`：官方`ui-settings-plugins`现拥有第四张`llm-pi-ai`卡，按`providers.<route>.headers`写入且不重建provider profile；共享`SettingsScope.mutate`支持同命名空间多路径原子提交和可选草稿revision fence。32个相关测试文件439项通过，三处改动源码达到100%覆盖，Client与Web生产构建、目标Web refresh/replay、完整Web replay及文档/静态门禁均通过；完整replay仅有的两文件初始失败来自环境缺少裸`pnpm`，临时Corepack shim重跑3项全部通过并已删除。提交`75bd6aeca5 feat(settings): integrate pi-ai provider headers`包含28个相关文件、1460行新增和51行删除，提交钩子通过，候选工作树干净。当前3080、正式Profile、正式Harness工作树和外部Provider Headers插件均未改变。

59. 同日核对第三方 `J-Space-Cognition-Suite` 的论文映射、公开 Benchmark 报告和社区复现后，确认其把真实内部机制研究包装成普通提示词可访问能力的核心主张不成立，夸张效果数字也缺少可信可复现证据；Skill 中的账本、检查点和自检只是常规 Agent 工作流，不能证明访问了论文定义的 J-space。汤少坤明确要求删除，LifeKernel 已移除 `.agents/skills/j-space/` 下 18 个 vendored 文件，共 4414 行；不删除 JARVIS UI 中通用的 Skill invocation 展示与斜杠命令支持，因为它们服务所有 Skill，并不注册或依赖 `j-space`。

60. 2026-08-20 汤少坤要求把本机阻止 Lark 子 Skill 递归进入顶层注册表的结构同步到 Fayu 开发机。远端已有 `lark-cli 1.0.53` 但没有 Skill；已升级到 npm 当前版本 `1.0.88`，通过官方 `npx skills add larksuite/cli -g -y` 安装 27 个全局 Lark Skill，并把 LifeKernel 的 `feishu-lark-hub` 总路由及 25 个内嵌引用部署到 `~/.agents/skills/`，未迁移认证文件。用户级 `~/.codex/config.toml` 新增 52 个 `enabled = false` 精确路径，分别覆盖 27 个全局子 Skill 和 25 个总路由内嵌子 Skill；原配置备份位于 `~/.codex/backups/lark-skills-disable-20260820T163343+0800/config.toml`。新启动的真实 Codex 会话成功完成请求，注入的顶层 Skill 清单只有 `feishu-lark-hub`，没有任何 `lark-*`。`--strict-config` 仍会被远端既有 `preferred_auth_method` 兼容字段拒绝，本轮没有顺手修改该无关字段。

61. 同日汤少坤要求按既定下游 Fork 方式处理官方 `dsh-v0.1.0-rc.8`。隔离工作树 `/home/Shaokun.Tang/Projects/deepseek-harness-r8-intake` 的 `codex/dsh-r8-intake` 分支形成六个候选提交：DeepSeek 每轮 reasoning 回传 `ef6c291715`、图片边长准入 `798bc58581` 及评审修正 `551e3d1887`、Pause／Cancel 持久化已送达中断前缀 `5c27f120cf`、累计图片请求预算 `8f6cbac1a6`、中断前缀上游来源记录 `6002e298ff`。验证覆盖 1164 项核心测试、聚焦 pi-ai 与 ACP 快照、Host／Client typecheck、28 项 doc-sync、文档站、生成目录和 diff check；来源补正后的 doc-sync 再次 28/28 通过。候选保持 JARVIS 单图 5 MiB 准入和 20 MiB 每路由累计预算，不吸收上游默认重试 5 次策略；完整 wire compat、Direct DeepSeek vision、Client 动态模块重构和 SQLite 物理布局也因已有精确路径、无当前消费者或高冲突而暂缓。正式源码仍为 `4b0b68a8ee`，运行服务 PID 仍为 `1663030`，未改 Profile、生产数据或服务。

62. 2026-08-23 对 v15、提示词发布流程和 Codex 官方子智能体能力进行只读核对。Codex 支持主智能体派生、等待和继续协调子智能体，也允许通过独立角色配置不同模型与指令，但并行会增加上下文和 token 成本。当前 LifeKernel 未定义项目级自定义 agent roles。v16 候选因此优先补齐委派判断、主从责任、任务合同、共享工作区、结果综合和失败恢复，不把宿主并发上限、固定角色清单或详细编排流程写入稳定系统提示词；活动 v15 保持不变。
63. 同日完成学术、OpenAI、Anthropic、Z.AI/GLM、Kimi 和 GitHub 开发者经验调研。MAST 把多智能体失败主要归于规格、Agent 间失配、验证和终止；跨 13 个基准、90 个配置的研究发现 43.3% 的任务中最佳单智能体优于所有多智能体方案，并观察到协调密度超过最佳点后收益下降；MACE 进一步显示过早暴露同伴答案会造成从众和探索不足。OpenAI 与 Anthropic 的工程经验共同强调 orchestrator-worker、窄任务、独立上下文、明确交付合同、只读并行、文件所有权、结果综合和成本控制；Kimi PARL 支持由 orchestrator 动态决定异构子任务与并行数，而不是固定团队。Z.AI 的公开一手材料目前更偏 GLM 与第三方 Harness 的模型/API 接入，不能把 Harness 编排能力直接归因于模型。GitHub 个案则暴露父子状态不透明、重复劳动、同文件冲突、长报告、孤儿会话及权限/配额传播问题。由此形成三段 v16 候选措辞：主动触发与抑制、小型只读 scout、任务地图和文件所有权、主智能体保留责任、报告复核、边际收益停止及有限恢复；权限与数据边界不变，活动 v15 未修改。
64. 汤少坤批准发布 v16，并明确候选首句不需要“宿主允许且子智能体工具可用时，无需等我点名”。正式正文从“主动判断委派是否能实质改善速度、质量或主上下文稳定性”开始，其余三段协作合同按调研候选写入。活动文件已从 `jarvis-v15.instructions.md` 重命名为 `jarvis-v16.instructions.md`，稳定相对软链接 `latest.instructions.md` 已指向 v16，Changelog 已记录用户可见行为和不变的权限边界。v16 进入真实任务观察期。
65. 2026-08-24，汤少坤发现 Codex 运行时另有 `explicitRequestOnly` 限制，v16 的主动委派原则没有满足宿主要求的显式触发条件，并建议把该规则写入用户级而非 LifeKernel 项目级 `AGENTS.md`。正式处理没有修改或删除 v16，而是新建与 v15 正文一致的 `jarvis-v17.instructions.md`，把稳定软链接切到 v17，并在 Changelog 记录层级迁移。空的用户级 `~/.codex/AGENTS.md` 已写入三段委派合同，首段明确标明这是汤少坤对 Codex 的请求；委派判断、任务地图、文件所有权、主智能体责任、报告复核和失败恢复原则均保留，权限边界不变。
66. 同日完成面向女朋友邓采方的 Luna 轻量移植方案。最终交付不是独立仓库，而是放在空项目根目录运行的单文件 `sh` 初始化器；助手名固定为 Luna，不要求项目名。初始化器不依赖 Python、不联网、不调用 Codex，也不生成安装 Prompt，但内嵌并写出通用版 Python `okf-retrieval` 与测试、通用化 `maintain-continuity`、Luna model instructions、`.codex/config.toml`、项目级和用户级 AGENTS、多智能体委派规则及空 Wiki taxonomy。本地文档读取和 Kimi WebBridge 改由两段独立 Prompt 在目标电脑上安装。隔离验收覆盖 Bash/Dash 语法、无 Python PATH、首次安装、二次幂等、owner/时区更新、TOML 冲突、marker、符号链接、未托管文件、事务回滚、官方 Skill 校验、OKF 12 项测试和 continuity check；脚本提交为 `9f191b9` 与 `ee23424`。2026-08-26，汤少坤确认邓采方已在真实设备上使用 Luna，目标机器验收从未决事项关闭；安装脚本随后已从当前工作树删除，精确实现仍可由 Git 历史恢复。
67. 2026-08-25，汤少坤把 Jarvis 的进化方式收敛为用户感知主导、量化数据辅助，不采用定时自进化。`lifekernel-capability-scan` 已暂停，`evolve-life-kernel` 改为维护可复算的 improvement item：一个 item 绑定感知、已发布变化、三日与七日基线、观察窗口、指标和保留／修订／回滚决定。首个 item 为 `jarvis-defensive-writing-v18`，变更提交是 `04ecc06`；三日观察为 08-26 至 08-28、08-29 复核，七日观察为 08-26 至 09-01、09-02 决策。数据不足时分别延长到至少 5 万和 15 万正文字符，±20% 只作为首版实用方向阈值。统计新增字面量“而是”：三日基线 4.784 次／万字，七日基线 5.948 次／万字；它包含“不是…而是”的尾部命中，不能与后者相加。聚合 item、snapshot 和 dashboard 位于 Git 忽略的 `.lifekernel/improvements/`，实现提交为 `aba4abc`。
68. 2026-08-26，汤少坤确认 `academic-hub`、周期 evolution 自动化和每日 Command Center 自动化没有继续运行的价值。失效且未跟踪的 `academic-hub` 符号链接目录已删除；`lifekernel-capability-scan` 已从 Codex App 删除，仓库中的扫描 Prompt、候选合同、能力账本、runner、validator 和 systemd 模板一并移除。`lifekernel-command-center` 保持 PAUSED；旧自动投递 Prompt 改为即使误运行也只生成本地草稿，仓库 runner、systemd 模板和用户级悬空 unit 已删除并 daemon-reload。`operate-life-kernel` 只保留按需读取、判断和草稿能力，任何发送均需当前请求明确要求或逐次确认。历史 `.lifekernel/evolution/` 和 `.lifekernel/briefings/` 未删除。仓库改动提交为 `3284c5a`。
69. 同日进一步确认 `operate-life-kernel` 的专用抽象没有必要：已有状态可直接通过 OKF Wiki 和 continuity 检索，实时日程、任务与消息按需调用飞书路由即可。`lifekernel-command-center` 已从 Codex App 删除；`operate-life-kernel` 的 Skill、Prompt、脚本、校验器、测试、账号默认项、Git 白名单和暂停入口全部移除，提交为 `9c19f91`。历史 `.lifekernel/briefings/` 继续保留，不作为当前能力入口。

## 已确认决定

- Jarvis 的稳定身份、表达、跨宿主主动性和通用工作方式由项目级 model instructions 定义；用户级 `~/.codex/AGENTS.md` 承载 Codex 宿主专属的全局协作偏好，项目级 `AGENTS.md` 承载 LifeKernel 的记忆摘要、路由、权限和近期工作集。
- 当前只保留一个带版本号的生效 prompt 和一个稳定相对软链接；版本文件名与链接目标表示当前版本，Git 保存精确历史，Changelog 保存人类可读版本摘要，Wiki 与 continuity 保存决策背景。
- 项目 config 固定引用 `model-instructions/latest.instructions.md`，普通提示词发布只重定向软链接，不再修改 config。
- 提示词正式修改仍须先获得汤少坤批准；不再用常驻候选文件作为审批前置物。
- 对外发送、代汤少坤表态、修改重要外部状态、引入新数据或权限、安装或晋升持久化能力，仍须逐次确认。
- 第三方 Skill 的论文来源、机制映射与效果评测必须分开核验；引用真实研究不代表提示词实现了对应内部机制，缺少可复现材料的夸张 Benchmark 不作为安装或保留依据。LifeKernel 不再启用 `j-space` Skill。
- 阶段性成果可以自动创建本地 Git 提交；不得自动 push、改写历史或混入无关改动。
- 给他人使用的个人助手框架必须从通用白名单重新生成：保留 Luna 行为、连续性、OKF 检索和多智能体协作合同，但不复制 LifeKernel 私人 Wiki、身份、飞书、DSH、登录态、运行缓存或 Git 历史；初始化器不得静默安装持久能力。
- 小红书、抖音和 B 站收藏的清单级查询先读取 `.lifekernel/favorites/index/current.jsonl`，按 `platform` 过滤，并在结果中标明快照日期；只有本地数据缺失或过期、需要正文/评论，或汤少坤明确要求线上核对时，才进入真实浏览器。
- LifeKernel 进化由具体用户感知、任务失败、重复绕路或已发布退化触发，不再运行周期能力扫描；每次已发布改进建立一个本地 item，用户感知决定方向，三日和七日量化结果只作为讨论依据。
- `academic-hub`、旧 evolution 扫描链和专用个人总控层已经退役。当前态势直接检索 OKF Wiki/continuity，实时飞书信息按需读取；历史运行态保留用于追溯，不再作为当前输入。
- 持久 DSH 开发必须在真实 Git 源码仓库中修改 `src/` 并由构建生成 `lib/`；全局 npm、profile `node_modules` 与旧 `$DSH_HOME/plugins` 只能作为运行/回滚证据，不再作为 authoring source。
- Agent 实施持久 DSH 插件改动时自行完成聚焦检查、构建、Profile 安装刷新以及 HMR 或冷启动验证；不把 routine 终端命令交还汤少坤。只有真实视觉判断、缺少必要权限或无法访问实际进程所有权时才请求用户介入。
- DSH 日常运行只保留 Git 源码入口；不再长期安装或暴露 `dsh-official`。官方 npm 版本如需对照应临时安装到隔离环境，不参与生产 Profile 或正常启动链。
- 外部插件统一通过 build→pack→content-hashed tarball→profile `file:` install，保持安装字节不可变、可核验和可回滚；从安装 entry 校验 Cordis/DSH peers 与所选 runtime 完全一致。checkout-owned source launcher 使用 `install:web-profile:source`；仅在隔离地临时运行干净 npm DSH 时使用 unsuffixed installer。
- 通用 settings、conversation、inventory、transport 和 Inspect contract 属于官方 Harness 源码面；LifeKernel 的 persona、ImageGen 实现与 JARVIS UI 属于用户源码面。两者独立提交、构建、部署和回滚，不在 core 硬编码 LifeKernel identity。
- DSH 上游升级按“目标重放”而非“提交重放”处理：先以官方版本为基线逐项审核本地改动意图，上游已满足则删除本地实现，LifeKernel专属目标优先外部插件化，只有公开插件合同无法可靠承载的通用机制才进入核心。
- JARVIS 产品分支不跟踪官方分支；`upstream` 只允许 fetch 和比较，不对 JARVIS 分支执行 pull、整体 merge 或 rebase。内聚且不夹带策略的修复使用 `cherry-pick -x`，冲突或跨层改动按当前源码重做并用 `Upstream-Source` 记录来源。
- 汤少坤已批准 rc.8 normal mode 默认重试从 2 次提高到 5 次。一次失败最多会从 3 个请求放大到 6 个请求，纯退避等待上限相应提高；这是明确接受的恢复率、成本和尾延迟取舍，仍保持有限重试而非无限重试。
- JARVIS 应作为独立产品层维护，官方 Web UI、默认插件和其他非运行核心内容不再纳入常规上游同步；上游继续作为运行核心、兼容协议、安全与缺陷修复的参考来源，具体仓库和迁移边界待本轮方案确认后实施。
- JARVIS 与官方产品层解耦的方向保持不变，但“每个改过的官方插件都复制改名并替换”不再是已确定方案；如果 UI、Client Runtime、Host 与 Agent Loop 需要共同演进，应优先评估把当前 Harness checkout 作为单一 JARVIS 下游产品 Fork，以语义清晰的本地提交或补丁记录上游差异，只把真正独立、具有单独生命周期的能力继续放在外部插件。
- rc.7 保持官方“所有已注册 settings namespace 自动Web暴露”的语义，不恢复本地 `exposeToWeb` 安全模型；插件来源分类保留官方Host inventory作为唯一权威，LifeKernel只提供分组Client投影。
- 能力建设以真实任务结果为依据，不用固定评分、功能数量、信源数量或 prompt 长度替代判断。
- LifeKernel 本地文档读取使用项目级 `read-local-documents` Skill 与固定 AnyDoc 0.2.3；原文件保持不变，派生 Markdown 默认临时保存，转换过程不得上传文档。扫描版或图片型 PDF 不伪装成成功结果，明确提示需要 OCR；AnyDoc 升级、全局安装、云解析和 OCR 集成仍需汤少坤再次批准。
- 短期不新增常驻信源、独立记忆整理任务或其他未经批准的持久化机制。
- DSH OpenAI 路由使用顶层 `instructions` 覆盖供应商 baseline；`jarvis` 是新 DSH 会话默认 preset，已有会话保持原 preset。
- 本机 Fayu Codex 凭据按 `FayuDCF` 与 `FayuTSK` 两个 provider 分离，静态字段保存在权限 600 的 `~/.codex/auth.json`，provider 用动态认证命令读取；不把实际 key 写入 `config.toml`，也不把自定义字段误称为 Codex 自动注入的进程环境变量。
- DSH persona 独立于 Codex v12 演进，宿主专属工具规则由各自 prompt assembly 提供，不把 Codex 操作手册复制进 DSH。
- DSH `jarvis` 必须以完整 cordis 创造模式为能力基底，而不是 standard；Jarvis 身份文件保持宿主无关，Cordis 专属操作说明作为 preset 邻接附录在挂载时拼接。
- DSH 图像生成首期使用独立图像 provider 的普通函数工具，不复用活动聊天模型，也不使用 pi-ai 尚未支持的 hosted `image_generation` item；attachment 是会话权威结果，受控导出只是便捷副本，文本模型不得收到图像块。
- JARVIS GUI 的目标不是传统 Dashboard，而是动态操作与通信场：Goal、Task、Blocking、Artifacts、Agent、Operation 与过程通信使用统一 descriptor，分开表达 focus priority、retention priority、位置偏好和 Overflow 行为；运行中只能展示真实已知目标和不确定状态，不伪造工具进度。
- JARVIS 工具卡表示当前直接用户回合的工作队列：`trajectory.runningCalls` 生成 Running 卡，结果落地后同一 `operation:<callId>` 由当前回合 `tool-result` 重建为 Complete 并保留；下一条直接用户消息推进 seq 边界后，上一轮完成卡统一退出。不保留跨回合 afterimage、History/留影或查看生命周期，权威调用与结果仍由原生 trajectory/conversation 承载。
- JARVIS 的可见 Assistant 中间输出与最终输出属于同一 Communication Flow，不再分类为 progress/final：最新文本居中流式显示，进入工具阶段后同一最新settled消息缩成唯一固定高、不可滚动的通信卡，后续文本重新占据中央，最终消息自然停留到下一条直接用户消息。点击空闲J、中央回复或compact卡打开同一个可滚动Reader；Reader只读投影Conversation当前可用窗口中的直接用户与可见Assistant通信，保留并通过Session作用域加载真实图片附件，提供缩略图与页内原图预览；左侧钢琴键轨只按直接User消息导航并高亮阅读区。Reader排除内部reasoning、工具详情、归档及已读状态，增量更新不得抢走用户手动滚动位置，JARVIS纵向滚动条统一为无上下箭头的6px细轨。
- JARVIS 的输入面采用 `conversation.queue` selector chain 上的水平、直角切角 Command Deck：只有直接人类来源可成为只读 `current` 或可编辑/删除/steer 的 `queued`，内部续行统一是不可变 `context`；末尾 `+` 只控制官方 Composer 显隐。JARVIS 不复制输入状态机、键盘策略、IME、图片入口、模型/权限或 slash/reference 仲裁；审批、问题、subagent takeover 与 Chat/Trajectory 原生界面保持可用。
- Jarvis UI 八项优化、水平 Command Deck、Communication Reader与连续 HUD 已完成源码、测试、构建、Profile 安装与3080 GUI客观验收。“八方向有限槽×三层depth”已被连续自由空间模型替代：Goal、Task与工具卡统一参与均衡二维排布，sector仅为软偏好，允许有限缩放且尺度与层级解耦；J core暂时保留为实测障碍。输入区和当前Assistant回复是正式Managed Card：输入发布单一物理矩形并保持固定，回复居中；两者都为普通content卡保留空间，但可互相重叠，显示层级固定为content < input < response。真正超载时只让动态content卡按Running/Error/当前语义优先overflow较旧Complete，Managed Card永不进入overflow，权威内容继续由Trajectory/Conversation与官方Composer承载。
- JARVIS的Skill卡只投影当前直接用户回合中由durable `skill-invocation`元数据标识的上下文，禁止通过解析`<skill_content>`文本猜测身份；`/name`默认折叠并在卡内滚动，20,000字符显示上限只约束HUD，官方对话页上下文注入记录继续承载完整内容。
- 原生询问用户卡是决策面而非普通输入框：主题业务色引导探索与选择，warn色标识推荐与最终提交；配色由DSH语义token派生以适配其他主题，但JARVIS下从外框、选项、输入到徽标和动作按钮的所有容器都必须保持0px圆角，不恢复原组件的软圆角或胶囊语法。
- Jarvis 可以自主调整个人任务的分组和父子结构，并在有独立推进价值时拆分子任务；普通结构调整无需逐项确认，但不得借此改变目标、优先级、外部权限或第三方承诺。
- 飞书到当前会话的消息入口首期采用显式绑定和本人账号白名单，不根据最近登录状态推断发送者或目标 session；OpenRelay 作为参考实现，不直接假定可以无修改复用其完整服务。

## 当前状态

- 邓采方已在真实设备上使用 Luna，目标机器验收已完成。初始化器曾通过隔离验收并支持 Linux、macOS 和 WSL；脚本已于 2026-08-26 从当前工作树删除，提交 `12298e0` 保留删除边界，早期提交 `9f191b9` 与 `ee23424` 保留精确实现。
- `.lifekernel/improvements/items/jarvis-defensive-writing-v18.json` 已进入观察中状态，两个基线 snapshot 和 dashboard 已生成；分析脚本可按日期、项目、phase 和元讨论排除口径复算，并单独统计字面量“而是”。
- 能力扫描与 Command Center App automation、旧 evolution 扫描入口、command-center systemd 回退和 `operate-life-kernel` Skill 均已不存在。当前判断直接组合 OKF/continuity 与按需飞书读取。
- Kimi WebBridge v1.11.6 已安装在当前 LifeKernel 主机并连接本机 Chrome，守护进程监听 `127.0.0.1:10086`；Codex 侧 Skill 位于用户级 Skills 目录。安装器还同步了 Claude 与 OpenClaw 的 Skill 文件，但这些文件本身不会自动读取浏览器数据，是否清理尚未决定。
- 小红书账号 `Krual` 的收藏页已完成只读验证和低频列表盘点：页面显示 498 篇笔记、4 个专辑、0 个文件；接口实际返回 372 条记录后明确 `has_more: false`，其中 371 条有标题、1 条标题为空。显示数与可读取数的差额未被假定为可恢复内容。三平台清单、快照、统一索引和专题队列现统一保存在 Git 忽略的 `.lifekernel/favorites/`，不再占用 drafts；Cookie、xsec_token、签名参数、鉴权 token、头像、封面和媒体地址不保存。
- Kimi WebBridge 会话 `pdf-parsing-favorite` 当前在线，标签组为“PDF解析收藏核验”；含原笔记与 GitHub 一手资料标签。除非汤少坤明确要求，不自动关闭该 session。
- 《PDF 解析终于不用全走 OCR 了》的专题记录已更新为“隔离试验，不直接采用”：候选架构为文件结构预检后运行 `pdf-inspector` 原生提取，经质量门禁放行；中文编码异常、空/稀疏文本、复杂表格/多栏、扫描或混合页由 PyMuPDF 交叉检查或进入 MinerU/OCR。首轮不启用其自带 OCR，也不修改 DATGS 生产队列或配置。
- LifeKernel 已安装项目级 `read-local-documents` Skill；AnyDoc 0.2.3 运行时位于 Git 忽略的 `.lifekernel/tools/anydoc/0.2.3/`。DOCX、PPTX、XLSX、EPUB 和文本型 PDF 代表样本均成功转换，损坏 DOCX 与无文本 PDF 均正确拒绝且不遗留输出；`strace -f -e trace=network` 验证已安装运行时转换 DOCX 时没有网络系统调用。现有 `pdftotext`、`pdfinfo` 和 LibreOffice 继续作为结果可能改变判断时的回退。

- rc.8 选择性吸收候选位于 `/home/Shaokun.Tang/Projects/deepseek-harness-r8-intake`，分支 `codex/dsh-r8-intake`，HEAD 为 `6d58d10078` 且工作树干净；十一个本地提交都位于正式 rc.7 基线 `4b0b68a8ee` 之后，没有 push、安装或接管运行态。
- 当前 3080 仍从正式 `/home/Shaokun.Tang/Projects/deepseek-harness` 的 `codex/dsh-rc7-pluginized-merge` 分支、提交 `4b0b68a8ee` 启动，服务 PID 为 `1663030`。正式源码、Web Profile、生产设置与会话数据均未因 rc.8 候选改变。

- `.codex/config.toml` 固定指向 `.codex/model-instructions/latest.instructions.md`，该相对软链接当前解析为 `jarvis-v13.instructions.md`；项目外仍使用默认 Codex。
- `.codex/model-instructions/CHANGELOG.md` 已覆盖 v1–v13；v1 因没有独立旧 release，依据 Git 中的 v1 内容、v2 对照记录和当时 continuity 重建并明确标注来源边界。
- 工作树不再保留 v1–v11 完整快照、`candidate/` 或 `releases/`；只恢复了职责单一的 `latest.instructions.md` 稳定激活软链接。旧版本正文可从 Git 历史恢复。
- `evolve-life-kernel` 已改为遵循单版本文件流程，不再要求双基准 release 或哈希校验；普通发布使用稳定软链接切换当前版本。
- Codex 0.147.0 通过 Sol 非 Lite compatibility catalog 让项目 `model_instructions_file` 保持顶层 `instructions` 替换语义；上游问题仍在等待处理。
- Fayu 开发机的 `tsk` 用户已部署并真实使用 0.147.0 Sol non-Lite compatibility catalog。`codex doctor --json` 配置加载通过；首次 DCF 诊断确认 DATGS system prompt v1、`AGENTS.md` v1、旧标题清理与单份 baseline 均符合预期，后续 DCF 请求因 `INSUFFICIENT_BALANCE` 失败，不是提示词回归；改用 `FayuTSK` 后完成真实只读仓库任务，正确使用三层项目地图、适用 Skill、相对路径和准确行号，并输出 `Skill`/`Map` Reflection。
- Fayu 用户级 Codex 已安装 `lark-cli 1.0.88`、27 个官方全局 Lark Skill 和 LifeKernel `feishu-lark-hub`。用户配置精确禁用 27 个全局子 Skill及总路由中的 25 个内嵌子 Skill；2026-08-20 新会话的实际顶层注册表只出现 `feishu-lark-hub`，子 Skill 继续由总路由按需读取，不会递归暴露。安装未复制本机飞书认证。
- 2026-08-19 已在 Fayu 开发机 `~/projects/datgs-backend` 完成 baseline-first Codex 指令 v1。版本资产位于机器本地 `.agents/codex-instructions/`：保存官方 0.147.0 `gpt-5.6-sol` baseline、完整 baseline 加 DATGS 增量的 `fayu-datgs-v1.instructions.md`、收敛后的 `AGENTS.v1.md`、稳定 `latest` 软链接、README 与 Changelog；机器入口为根 `AGENTS.md` 软链接和 `.codex/config.toml` 的 `model_instructions_file`。旧约 200 行 `AGENTS.md` 收敛为 71 行，system prompt 负责跨项目稳定行为，`AGENTS.md` 负责 DATGS 项目事实、地图、Python/uv、服务启动、上下文隔离、Reflection 和路径约定。产品内 `server/agent_runtime/prompts/` 未因这项改造修改，备份位于 `/home/tsk/.codex/backups/datgs-codex-instructions-20260819T1338+0800/`。
- 汤少坤随后决定 Codex 指令及版本资产不进入 DATGS 项目 Git。最新提示词提交 `16de761e` 已通过非破坏性 mixed reset 撤回，文件和 v2 草稿均保留；`.agents/codex-instructions/.gitignore` 的 `*` 规则负责本地忽略，没有增加 `.git/info/exclude`。当前 `develop` 只比 `origin/develop` 领先产品运行时 prompt 软链接提交 `860fdcc0` 一笔，尚未 push。
- v2 已于 2026-08-19 切为本地 `latest`，项目 `.codex/config.toml` 已固定引用该稳定入口，`codex doctor --json` 确认 `config.load=ok`；既有 app-server 未重启。`Personality` 已改为架构师兼工程师、产品思维、自然简体中文口语和项目长期价值；写作、技术沟通、过程更新、最终答复与可视化已收敛到 `Working with the user` 下的 `Response format`、`Auxiliary expression` 和 `Communication channels`。完整 `SCOPE LIMITS` 已纳入完成工作规则，并在启用后按汤少坤要求直接将分隔文本改为 `## Scope limits`，不另起 v3。完成工作的其他通用规则与文件编辑限制保持 baseline。
- DATGS 普通 Codex 与 Doctor 均可加载新配置；`--strict-config` 仍会因用户级遗留字段 `preferred_auth_method` 拒绝，本轮没有借机修改这个无关字段。既有 app-server 未被强制重启。
- `dsh` 现在由 `/home/Shaokun.Tang/Projects/deepseek-harness/bin/dsh` 自行定位 checkout 根目录并运行源码 CLI；全局 Registry rc.6、`dsh-official` 和 LifeKernel `dsh-runtime/` 均已删除。`~/.local/bin/dsh` 直接解析到该 checkout-owned launcher。
- `~/.dsh/settings.yaml` 已为 openai 路由启用 `systemPromptPlacement: instructions`，配置 `headers.x-openai-actor-authorization: local-image-extension`，并把 `agent-presets.default` 与 `ui-theme.preference` 都设为 `jarvis`。源码 Web 进程在 3080 运行，Settings RPC、route value、preset registry、持久扩展主题和 ImageGen namespace 已验证。`ui-theme` Host 现为扩展提供通用 `themeBootstrap` 注册表；JARVIS Host 注册 `{ id: 'jarvis', colorScheme: 'dark' }`，首个 HTML 会在 `#root` 前同步写入偏好、扩展配色、`color-scheme` 与 `data-ds-dark-theme`，ThemeRuntime 再用不含 token 的暗色占位跨过 Client 挂载窗口。
- Web Profile 已启用实验性 Host HMR：base 为当前 `deepseek-harness` checkout，watch root 仅为 `packages/`，目标是构建后进入 Node module graph 的业务包 JavaScript。真实探针已验证同进程 dispose/remount，探针本身已清理；`vendor/`、`apps/`、Profile 外部 tarball 与 package metadata 等仍不在该热更新范围。
- 原生 `ask_user_question` 卡片已在 Harness `ui-user-questions` 源码中完成直角配色重做并由 Client HMR进入当前3080：深青黑分层表面、青色选项与输入态、琥珀推荐及提交态，所有可见容器和动作控件均为0px圆角。模块revision为`09a3fe46a729`，服务与磁盘bundle SHA-256均为`f45f0679a74a74cab5b72f4aecd5f54c606343933ebb012c659fef90b985e7ac`。
- 结构化 pi-ai headers、prompt placement、Settings Web exposure、plugin inventory 与 conversation default-view 等通用改动均由 `lifekernel/dsh-normalization` 源码分支承载；分支目前仍诚实标识 rc.5+local commits，不冒充官方 rc.6。
- rc.8 候选已吸收 DeepSeek reasoning 回传、图片边长准入、累计图片请求预算、Pause／Cancel 中断前缀持久化、默认 5 次重试、完整 pi-ai wire compatibility、Direct DeepSeek 多模态、Client 动态模块和 SQLite schema v17 物理布局。Client 吸收保留 Queue、Command Deck、扩展默认视图、Continue 防双击、图片/插件设置和 JARVIS 主题 bootstrap，并额外吸收上游 `68f519a74c` 修复 Cordis continuation replay 竞态。SQLite 只在候选源码与内存/临时测试库中验证，没有迁移生产数据或改变生产 backend。
- DSH Persona v1 位于 `~/.dsh/model-instructions/jarvis-v1.instructions.md`，稳定指针为同目录的 `latest.instructions.md`；用户级 `jarvis` 现完整继承 shipped cordis 目录，并在挂载时拼接 `~/.dsh/.agent-presets/jarvis/cordis-mode.instructions.md`。先前 standard 基底备份在 `~/.dsh/backups/jarvis-standard-based-20260814T1602/`；Codex v13 文件与稳定指针保持当前已批准状态。
- 本机用户级 Codex 自定义 provider 已拆为 `FayuDCF` 与 `FayuTSK`，共同保留 `x-openai-actor-authorization: local-image-extension`；两把 key 均已填入，默认 DCF 的动态认证读取已验证。Fayu 开发机完成同样拆分，同时保留 `FayuTmp`、non-Lite 模型目录和旧认证字段，Doctor 全部通过；`FayuTSK` 已完成非敏感真实仓库请求，DCF 当前余额不足。2026-08-14 的真实 `$imagegen` 请求成功返回并保存 PNG，已确认自定义网关实际支持图像生成并能将结果透传到 Codex App。
- Windows Codex Desktop 远程任务列表的Provider断层已完成持久修复：默认DCF内部ID恢复为历史`OpenAI`，显示名继续为`Fayu DCF`，`FayuTSK`独立保留；4条拆分后新任务的DB与JSONL元数据已统一迁为`OpenAI`。新独立app-server按Desktop的`modelProviders:null`请求在State DB与scan-and-repair两条路径均返回50条LifeKernel任务且仍有下一页，包含当前任务。当前托管daemon仍为修改前进程，Windows需断开并重连`DT-Home`后才会加载新默认值。
- LifeKernel ImageGen 与 JARVIS 均由 Git 管理的 `dsh-extensions/` 构建并通过 content-hashed tarball 安装到 Web profile。ImageGen 保持独立 Host provider、`/tool` entry、标准配置卡和图像预览；JARVIS 保留动态操作与通信场、主题、默认视图、水平 Command Deck及当前回合`Loaded skills`折叠卡。官方 InputBar 继续承担图片粘贴、预览、限制、删除、拖拽、图文提交与键盘策略；JARVIS 只控制其显隐和焦点。两个 package manifest 均声明 `dsh.origin: user`，不含全局 suppression 或机器绝对依赖，`lib` 由 tsdown 生成并忽略。2026-08-18 已完成最新Client构建与rc.7 Profile安装；Reader持久收起修复后JARVIS源包与Profile安装Client SHA-256均为`1e26f02d16a90ee57b23e367c93c8cad7af4705db63e5484aac0a3a551534a28`，真实DOM已验证`/j-space`内容可展开且进入/退出Reader后居中回复不恢复。
- `.agents/skills/develop-dsh-plugins/SKILL.md` 已规定 Agent-owned development loop：Agent 批量改动默认不启动长期 `dev:web` watcher，而是自行完成源文件修改、聚焦 typecheck/test/build、通过受支持 installer 刷新隔离 Profile、验证运行态 HMR；Host、manifest、exports、依赖或发现图变化时由 Agent 在保留回滚条件后重启现有进程。Skill 资源引用与结构校验均通过。
- 2026-08-18，LifeKernel 仓库中积压的 DSH 扩展与配置改动已按职责拆分为本地提交：验证资源约束 `0302ca9`、ImageGen 会话级图片预览 `de683ca`、JARVIS 连续 HUD 与 Command Deck `0911cf8`、Plugin Inventory 与 Provider Headers `6716443`、测试格式清理 `9ec2f3d`、Codex 默认输入提示覆盖移除 `8a7c66d`。提交前后验证覆盖 100 项扩展测试、四个包的 TypeScript 检查与 Host/Client 构建、产物入口和部署脚本测试；Provider Headers 清理后另行重跑 5 项测试通过。
- 通用 generic contract 位于 `/home/Shaokun.Tang/Projects/deepseek-harness` 的 `lifekernel/dsh-normalization` 本地分支。三方审计确认原始 npm rc.6 的重点逻辑与公开 rc.5 相同；该分支的 Inspect、PI-AI、request headers 等是本机历史功能的规范源码化，settings exposure、Host provenance 与 extension-owned default view 是进一步通用化的契约。分支未 push 或发布，但当前 checkout-owned `dsh` launcher 已直接消费。
- `$DSH_HOME/profiles/web` 已通过 `install:web-profile:source` 安装最新ImageGen 0.3.0与JARVIS 0.2.0隔离tarballs，并与`/home/Shaokun.Tang/Projects/deepseek-harness` source peers校验通过。2026-08-18因新增正式Host `session.window` carrier冷重启现有`dsh-web.service`一次，当前PID 28540、HTTP 200；重启命令的回执连接被进程切换中断，但随后只读核对确认服务已成功进入active。当前JARVIS Client源/安装/服务字节和revision见上条，首帧暗色bootstrap继续有效。
- 2026-08-18 新建消息与空白会话选择器漂移已修复并部署。Communication Reader打开时，当前Jarvis会话的整个Composer seat通过局部`:has(.jox2-communication-reader)`规则退出绘制、指针命中与键盘焦点，Command Deck与`+` launcher不再覆盖Reader正文；关闭后恢复。Harness `ConversationRoot`在扩展默认视图接管真实空白Session时，把同一Workspace与agent preset选择行移入官方`ComposerBarOwnerProps.accessory`，库存Hero仍保持原外部排列；JARVIS只增加0px圆角HUD皮肤，不复制选择状态机。Harness相关84项、JARVIS 65项、扩展完整79项、类型检查、两边Client构建、文档门禁与Profile安装通过；GUI全量唯一一次并发失败是无关`ui-primitives`惰性语法高亮超出5秒，隔离重跑15项通过。1856×857隔离Chrome实测新建页控件位于780px官方输入卡内，Reader开态seat与launcher均为`visibility:hidden`/`pointer-events:none`且Reader底部命中不落到Deck，关闭后恢复；运行页无残留slot error。
- 2026-08-18 上述HUD修复继续完成组装Web门禁。通过仓库已安装的`playwright@1.61.1`官方CLI正规安装Chrome for Testing与Headless Shell 149.0.7827.55/revision 1228及FFmpeg 1011，用户级缓存实际646 MB。完整回放共76个文件：69通过、1按平台跳过；最初HMR/Vite入口失败只是子进程PATH没有`pnpm`，补齐Corepack shims后3/3通过。唯一与当前Conversation作用域迁移有关的真实回归是Chat历史图片仍调用根`conversation.loadImage()`；现已改为现成的Session-scoped facade并补`apply-inject`回归，ui-conversation 27文件419项、TypeScript、bundle、全部7个组装快照9项通过，历史User/Assistant图片、Lightbox、粘贴/拖拽链恢复。当前Conversation source/3080 served SHA-256均为`55f071c174d2995c5332ba62057f7eafa31bf06a286badd4c23323865d641510`；JARVIS source/Profile/served仍均为`36edf596a532d27aee3562eab24b0e4912eec55403dee0d1aa81e506db40c2fe`。剩余4个失败文件均为当前工作树其他已实现功能未同步golden：Queue动作无障碍文案增加`text`、插件清单拆为用户/第三方/官方三页签、Provider Headers新增请求头区、Settings仍查找旧“插件列表”；未借本任务改写。固定Playwright冷浏览器再次确认空白页选择器位于780px官方输入卡内、Reader开态seat/launcher退出命中且关闭恢复、slot/page/console error均为0。隔离rc.7候选目前尚未带入本轮`ConversationRoot` accessory和scoped image修复，正式切换前必须一起重放并测试。
- Jarvis UI 八项优化及视觉反馈修正已实现：文字卡片使用官方 MarkdownText；子智能体使用真实 session lineage/状态/settlement；外围与操作卡自适应环绕；卡片按内容分为 sm/md/lg，所有卡片删除展开状态并由固定 Header 下的正文区域内部滚动；左上 Goal 严格只显示 durable phase 为 active/paused/blocked 的真实 Goal objective 与 phase，不再显示 Active task、Round、Done when 或 Todo 完成数；complete 与无 Goal 时整张 Goal 卡隐藏，与官方 GoalBar 的 complete 行为一致；Goal durable phase 只有 active/paused/blocked/complete，自动连续资格 armed/disarmed 刻意不进入 projection，因此 UI 不虚构 Running/Looping；右上 Task board 显示 Todo projection 中的全部任务，真实区分 Completed/In progress/Ready，并以 `completed/total complete` 显示进度；in_progress 使用橙色渐变、提亮标题和轻微呼吸光承担主焦点，Completed 使用高亮绿色左缘、外辉光与 2px 绿色删除线且不再显示 Done when，不再通过整行透明度压暗，Ready 保持弱青色；in_progress 身份变化时通过 `aria-current=step` 平滑滚到列表中央，普通重渲染不持续抢回用户手动滚动位置；列表使用 7px 直角青色滑块与深色轨道，不再显示浏览器默认白色滚动条；全部完成后卡片仍保留，只有会话无 Todo 时隐藏；Artifacts 以文件类型徽标、文件名和缩短父路径显示最近六个真实编辑目标；操作事实只读 trajectory，操作窗口宽度继续按内容档位分级，高度改为 fit-content 并仅保留各档最大值，超出部分由内部事实区滚动；Content scan、Web search 与 File viewer 的多行结果使用不可收缩纵向 Flex 行，长内容只增高自身行，达到列表上限后由列表滚动，避免 Grid 轨道压缩造成文字重叠；Operation 另用不含 clip-path 的入场动画，result 关闭动画也不再上下裁切，Header 与正文始终作为整卡同步出现和淡出。中央 J 的 reasoning 使用固定高度、双层裁切、水平居中的上滑滚筒；中间文字输出与最终回复统一使用无可见 Header、无展开按钮的 CommunicationLayer：宽高由真实内容决定，按 sm/md/lg 只设置最大宽高，水平和垂直均严格居中，超过上限后正文内部滚动；J 留在舞台原始中心并由通信卡覆盖；新回合尚无 partial text 时不回显上一轮 settled text；底部复用并局部深色化官方 Composer。按汤少坤后续反馈，JARVIS 内部整条顶部 Header（品牌、Current mission、Session 状态）已删除，原 76px 高度释放给主舞台；官方 Queue dock 保持唯一数据与交互来源，在 JARVIS 中绝对定位到 Composer 右上方，折叠计数卡用双重实体阴影表示卡组，展开后每个原生消息行成为独立卡片，后卡向右错位 10px 并与前卡重叠 14px，hover/focus 时提升到最前层。工作态采用速度与亮度反差：Idle/Final 三层轨道按基础 42s/19s/12s 低速旋转，核心以 5.8s 缓慢呼吸并保持既有青色与透明度；Thinking 时轨道分别加速到 12s/5s/2.8s，并显示与 J 严格同心、前后分层的双 3D 光环和五段均衡器；主环 56%、66°、5.2s 顺向进动，副环 50%、-54°、6.4s 反向进动且更细更暗，两个扫描点也反向运行；Tool 隐藏光环/均衡器并由操作卡主导，Gate 为琥珀脉冲，Error 红色短闪后静止。JARVIS scope 已补齐 Markdown code block 与 Shiki 深色 token；原生 Composer 不再覆盖 textarea 的透明文字和共享字体，消除了 backdrop/textarea 双层重影；命令/添加按钮改为深青底、青色加号；命令候选 listbox 补齐深色 menu/hover/border/shadow token。JARVIS 已有 Goal 与 Task board 展示真实 Goal/Todo，因此 active JARVIS 视图隐藏重复的官方 Todo dock，但保留 Queue dock，Chat/Trajectory 不受影响。JARVIS 17 项聚焦测试、官方 InputBar 65 项测试、typecheck、build、Profile 安装、HMR 和真实页面/计算样式检查均通过。
- 历史HUD基线（已被2026-08-18连续自由空间模型替代）曾在 `@lifekernel/dsh-jarvis-ui` 使用离散八方向槽。`hud-layout.ts` 当时按 stage/core/card footprint 生成八方向自适应外围槽，每槽 depth 0/1/2；候选硬过滤越界、中心碰撞和尺寸不合法。卡片集合或实测尺寸变化后，所有当前卡重新进入全局最小费用匹配；成本按词典序先最小化使用depth>0的卡片数，再最小化depth2，之后才考虑sector affinity，旧座位只提供0.5的同质量tie-break，不再锁lease、枚举迁移子集或限制迁移数量。求解器由可能在完整残量图负回边上不终止的 SPFA 改为带势能的确定性最短增广路。`use-hud-layout.ts` 仍用单一 ResizeObserver/MutationObserver/RAF 队列测量。`hud-stack.ts` 选择每槽最高 focus 前卡；后层不再隐藏正文或生成按钮托盘，而保留原始完整卡片，以 depth 位移、缩放、暗化形成实体队列，可点击实体边缘局部提升。Goal 与 Task 为常驻语义底座；Task 仍用 280px 初始 footprint 和 `min(24cqw,360px)`×206px 滚动实体。工具卡由当前直接用户回合的Running与Complete共同组成，同一callId原位更新，下一条用户消息统一清空；History/留影DOM与右侧100px预留保持移除。工具footprint最高约400×240并在内部滚动；Overflow成本由retention主导、focus次要，Goal/Task常驻底座不会再被完成工具挤出。Communication Flow替代Process卡栈：中间/最终Assistant消息统一，中央前景与唯一126px compact卡按工具阶段切换；点击回复框外任意位置也会把同一scene主动缩卡且不拦截原点击，同一step结算保持compact，新step才回中央。Communication Reader投影User/Jarvis通信并提供唯一滚动表面，保留真实图片附件、页内原图预览和左侧User消息钢琴键导航。Reader经反馈扩大为84%舞台、16px正文、96%消息宽度和6px无箭头滚动条，自动定位只在打开或切换目标时执行；隔离Chrome确认手动滚到顶部后等待增量仍保持`scrollTop=0`。Command Deck轨道在Composer、当前回合和队列变化时统一清除旧水平滚动偏移；真实Chrome人工制造43px残留后打开Composer立即归零。JARVIS 64项测试和整个扩展工作区`check`通过；Profile source/installed/3080 served bundle SHA-256 `0f599be0ade450e07270e045086e1a218c512ca1fb44bcdef2bf71347af8ccac`一致；完成卡旧`.jox2-absorb`紫色粒子DOM/CSS/keyframes已删除。隔离Chrome验证刷新后5张Complete与1张Running同轮保留，最终每侧为Goal/Task底座加两层工具卡，无留影DOM、absorb=0；精确布局测试覆盖截图同构场景：Goal/Task固定语义底座、Communication与左右Operation共存时，所有独立depth0槽先使用且已有左右Operation离开旧叠层。2485×1315真实页面进一步验证18张卡正好填满6个合法物理槽的0/1/2三层，6个depth0全部存在、无叠层悬空、跨槽矩形碰撞为0。性能修复把Editor/Terminal从逐字符span动画改为Running卡单一揭示、settled普通文本；不变Operation正文使用memo，layout descriptor使用结构签名稳定引用，MutationObserver只观察HUD层卡根增删而真实尺寸继续由ResizeObserver负责；后层完整实体暂停内部动画、移除滤镜和常驻will-change，点击提升后动画恢复。2485×1315无GPU Chrome基线8卡为1674动画、6.21 FPS、5秒样式重算2.14秒/主线程任务4.26秒；最终18卡为26个运行和13个暂停动画、44.65 FPS、0长任务、0布局、样式重算0.09秒。证据位于`.lifekernel/verification/jarvis-hud-performance.json`和`jarvis-hud-performance-final.png`。Reader面板外使用稳定capture pointerdown监听关闭覆盖层，不preventDefault/stopPropagation；真实页面验证面板内部点击保持Reader，外部舞台空白点击恢复13张HUD卡和中央J，原pointer事件未被阻止，截图为`.lifekernel/verification/jarvis-reader-outside-close.png`。回环HTTP与Tailscale HTTPS均为200，Host未重启。
- 2026-08-18 汤少坤用截图指出JARVIS的工作区与Agent预设两个弹出菜单仍保持原生灰色圆角。真实DOM确认两者共用的菜单portal直接挂在`body`下，因此既有`[data-conversation-view="jarvis"]`后代样式只改到了触发按钮。当前样式改用active JARVIS视图内已展开的`选择工作区`/`Agent 预设`触发器与`role="menu"/"menuitem"`联合限定，不依赖CSS module构建哈希；portal表面改为深青黑渐变、青色边框、0px圆角与青色阴影，普通/hover/selected项使用独立文字层级和2px左缘标记。权限与模型菜单也统一为相同直角表面。真实Chrome计算样式确认四类菜单均`border-radius:0px`，工作区与Agent预设菜单背景、边框和选中态全部命中，无Runtime异常；证据为`.lifekernel/verification/jarvis-workspace-menu-final.png`和`jarvis-agent-preset-menu-final.png`。JARVIS typecheck与65项测试通过，源/安装/3080服务Client SHA-256均为`36edf596a532d27aee3562eab24b0e4912eec55403dee0d1aa81e506db40c2fe`，运行graph revision为`dda74f3d1812`。Profile重装期间还暴露ImageGen设置卡仍使用旧`key`而当前list Slot要求`id`；已按正式Slot契约改为`id: SETTINGS_NS`，ImageGen 15项测试和构建通过，Client graph恢复正常。
- 2026-08-18 Communication Reader长会话性能已从累积分页改为真实数据窗口。JARVIS Host以`lifekernel/jarvis-user-index` stateVersion 2投影全会话所有直接User的`seq/time/preview/imageCount`，琴键目录不再受正文窗口限制；琴键静止全部11px，Hover/focus目标31px，两侧按距离为25/19/14px，远端恢复11px，active只改变颜色和厚度。Harness新增正式`session.window` RPC，按append-origin User/Assistant消息组与`sourceEventSeqs`计算边界，默认锚点前后各4组、每侧最多25组；Client Runtime以last-request-wins调用`conversation.replaceWindow()`，历史锚定模式只更新新尾元数据，`loadLatest()`缓冲并拼接并发live frame后恢复尾窗，库存Chat的`session.history/loadOlder()`保持不变。Reader点击未加载键只发一次窗口请求，关闭时恢复尾窗；场景重置边界改用全会话User索引末项，避免历史窗口替换被误判为新User回合而关闭Reader。DSH相关314项测试、完整Host/Client build、JARVIS 63项测试和typecheck通过。3080真实会话验证36个琴键，尾窗10条，点最早键后2条且目标距顶部26px，关闭后恢复10条；无Runtime或console错误，证据为`.lifekernel/verification/jarvis-bounded-window-piano-final.png`。
- 2026-08-18 `Content scan` 已从漂移圆形雷达改为边界稳定的矩形内容扫描场。卡片对应 `grep`，同时由finder分支承载`glob`和标准search结果；旧`.jox2-radar`误复用含`translate(-50%,-50%)`的`jox2-spin`，Grid居中元素因此在每轮旋转中向左上插值。新Running正文使用五条抽象文本轨道和只在内容场8%–92%间往返的扫描束，不展示虚构进度；settled零结果与失败分别显示`No matches`/`Failed`静态状态，不再无限播放扫描动画。JARVIS最终65项测试、typecheck、完整扩展check、Host/Client build、built-entry smoke与deployment tests通过；当前源/安装/3080 served Client SHA-256均为`36edf596a532d27aee3562eab24b0e4912eec55403dee0d1aa81e506db40c2fe`，运行graph revision为`dda74f3d1812`。1856×857隔离Chrome的可见fixture采样1.84秒43帧，扫描束范围1010.33–1394.02、内容场边界971.00–1429.55、越界帧0；1576×781舞台无滚动且5张可见HUD卡碰撞0，截图位于`.lifekernel/verification/jarvis-content-scan-running.png`。真实无匹配`grep`结算卡也已确认停止动画并显示明确空结果；fixture随后原地恢复，临时扫描语料已删除。
- 2026-08-16 对真实截图和父会话持久日志的核对确认，截图中的四条 queued 卡依次是子智能体 `86b61f45-c522-4984-b006-527cac378041` 的两次 report、子智能体 `166f2dbf-0d4a-4aaf-82fc-f832f5b7bae4` 的一次 report，以及自动 Goal Round；更早一条 report 已被认领为当前回合输入。子智能体默认 `reportDelivery: wakeup` 与 Goal Driver 都通过 `Agent.followup()` 写入 `next-turn`，ApiProxy 当前把全部 `next-turn` 无条件投影为 `placement: queued`，默认 QueueDock 与 JARVIS Command Deck 又只按 placement 筛选；Client `QueuedMessage` 丢弃了原始 `source`，Host `session.updateQueue` 也没有拒绝非人类来源，因此内部调度上下文不仅可见，理论上还能被编辑、删除或提升为 steering。这是真实控制平面分类缺陷，不是重复上报或缓存残留；仅把 reportDelivery 改成 quiet 会改变唤醒语义且可能让报告无人读取，不能作为修复。
- 2026-08-16 Agent network 截图根因也已确认：JARVIS 先前直接遍历所有 durable `SessionSummary`，把不运行且未标记 completed 的 child 自行映射成 `Ready`，因此 19 个历史 continuable 会话常驻操作场；这不是 DSH 声称它们仍在运行。当前 Jarvis preset 的 `subagent` 与 `subagent_fork` 均配置 `backgroundMode: continuable`，`list_agents` 的权威语义是 running=正在工作、idle=进程内轮次间、ready=只在存储中但可冷恢复，`send_message` 可对直接 child 开新轮次；中断只停止当前轮次，不删除会话。JARVIS 现把 Agent network 收敛为实时操作投影：仅保留 running/waiting、必要 inactive 祖先及由 active 转为 settled 后约 2.4 秒的摘要；历史 inactive 会话继续由原生页头目录承载。扁平 margin 缩进与全局竖线已改为按 parentId 递归嵌套，操作扇区会避开 Goal 与 Agent network。聚焦 JARVIS 29 tests、扩展全量 43 tests、typecheck/build/smoke/deployment、Profile 安装均通过；3080 历史问题会话实测 Agent graph=0、legacy branch=0、style=1、page overflow=0、无 console/page error，Client HMR 生效且 Host 未重启。
- 汤少坤随后明确，截图中的“线”是终端等 operation card 通过 `jox2-link` 指向中央 J core 的动态虚线，而不是 Agent 树的层级线；所有卡片到 J core 的 connector 已按要求彻底删除。`OperationWindow` 不再输出 link DOM，Agent graph 不再使用 `::after` 延伸线，`jox2-flow`/`jox2-flowback` 与各扇区方向样式均已移除；卡片内部 parent-child 实线、核心自身轨道和 `+` launcher 的虚线边框不属于该 connector，继续保留。JARVIS 30 tests、扩展全量 44 tests、typecheck/build/smoke/deployment 与 Profile 安装通过；3080 当前会话真实显示 3 张 operation card 时实测 `.jox2-link`=0、运行样式不含 operation/Agent connector 或 flow animation、style=1、page overflow=0、无 console/page error，Client HMR 生效且 Host 未重启。
- 汤少坤随后指出 Task Board 的 completed 删除线与绿光不够亮，且当前 in_progress 应成为橙色焦点。`status-in_progress` 现使用橙色渐变、橙色状态文字、提亮标题和 2.4 秒呼吸光；`status-completed` 已删除容器级 `opacity:.62`，改用不透明的绿色左缘、内外辉光、绿色状态文字与 2px 高亮删除线；Ready 仍是弱青色。JARVIS 31 tests、扩展全量 45 tests、typecheck/build、built-entry smoke、deployment tests 和 Profile 安装通过；源码/安装/3080 服务 bundle SHA-256 一致，当前 Client graph rev 为 `7ce8e124114f`。真实 1856×1000 页面显示一条 in_progress、三条 completed，计算样式确认当前项边缘 `rgb(255,159,67)` 与 `jox2-task-focus`，完成项 opacity=1、绿色删除线 `rgb(138,255,221)`/2px，style=1、page overflow=0、无 console/page error；Host 未重启。
- 汤少坤通过连续调用截图进一步确认，橙色只能解决任务本身的视觉层级，不能解决当前项位于滚动视口外的问题；浏览器默认白色滚动条也不符合 JARVIS HUD。Task Board 现在用 `aria-current="step"` 标识首个 in_progress，并仅在其索引/内容或任务数量变化时计算列表中心、执行 smooth scroll；不调用元素 `focus()`，也不在普通重渲染时持续抢回用户手动滚动。专属滚动条使用 `scrollbar-width:thin`、7px WebKit 宽度、直角青色渐变滑块与深色轨道。JARVIS 34 tests、扩展全量 48 tests、typecheck/build/smoke/deployment 和 Profile 安装通过，安装包为 `lifekernel-dsh-jarvis-ui-0.2.0-0a8f93a4e16e3b00.tgz`，源码/安装 SHA-256 同为 `71608e82ffe0416a02553224feda8e854842b380ca682dd2b10c3d8ed98896e3`。3080 真实 7 项 Todo 中第 6 项自动滚到中央，scrollTop=379、scrollHeight=676、clientHeight=267、完整可见且中心偏差 0；计算样式为 thin、7px、radius 0，style=1、无 console/page error，Host 未重启。
- 2026-08-16 排查确认 `100.92.227.64` 是当前 ThinkPad 的在线 Tailscale IPv4，旧 DSH 只监听 `127.0.0.1:3080`，因此远端 TCP 会直接拒绝。Harness 源码已把 Web server 的 `host` 从封闭二选一扩为规范 IPv4，并规定明确非回环 host 同时建立 `127.0.0.1:<port>` 与 `<host>:<port>` 两个直接监听；`0.0.0.0` 仍由 Web CLI 拒绝。Web runtime 自动把明确 IP 纳入 trusted hosts，目录选择器把任意非回环绑定视为 remote-browser 场景，`DSH_WEB_URL` 继续保持回环地址。当前运行进程为 `pnpm dsh web --host 100.92.227.64`，两个 listener 属于同一 Node 进程；页面、API、同源 Origin fence 与 Node WebSocket 在两地址均通过，92 个会话均保留且 running=0。聚焦 5 个测试文件 30 项、目标 TypeScript build、Host build、oxlint、config catalog、中英配对和 diff check 通过；未提交这些改动，因为 Harness 工作树已有其他主题的未提交内容且用户未要求提交。Tailscale relay 容器无法 ping 任一个个人节点，不能作为远端验收信号。Chrome 150 的 netlog 显示 `.64` WebSocket 收到合法 101 后由浏览器以 `ERR_WS_UPGRADE` 取消；把 `http://100.92.227.64:3080` 临时视为 secure origin 后两条 downlink 均保持打开，确认这是 Chromium 对非安全本地网络 origin 的限制，而非 DSH 监听或信任栅栏错误。`tailscale cert` 与 Serve 配置都因当前用户不是 Tailscale operator 被拒绝，尚未取得 HTTPS 证书或更改 operator 权限。
- 2026-08-16 Jarvis 启动主题与新会话界面完成通用修复。`ui-theme.preference` 的 Host schema 现接受非空的内置或扩展主题 id；ThemeRuntime 会持久保存已注册扩展 id，扩展尚未注册或在 Client HMR 中短暂卸载时只按操作系统配色回退，不再把偏好重置成 `system`，扩展回来后自动恢复。JARVIS 不在每次激活时强制设置主题，因此用户以后显式选择 light/dark 仍会保留。Conversation strict body 现允许存活的扩展默认视图渲染真实空白 Session，并把 root 从官方 Hero 切到 active composer posture；无 Session、settling 或扩展默认不存在时继续使用官方 Hero。`~/.dsh/settings.yaml` 已设 `ui-theme.preference: jarvis`。Host/Client libraries、Inspect catalog、双语 README 与 Agent Notes 已生成；主题与空白视图聚焦 83 tests、会话与主题全量 483 tests、当前 JARVIS 34 tests 通过。当前双监听 source runtime 冷启动后，在 3080 点击 LifeKernel 新建会话实测 theme token=`#01070c`、view=`jarvis`、phase=`active`、官方“探索未至之境”缺席，Workspace/preset/官方 textarea 均保留，style=1、无页面溢出或 console/page error。
- 先前临时 `imgpv-4`、`jvui-1` 等动态插件已随 DSH 重启丢失；一次性付费图像预览的验证结论仍有效，但不得把旧动态 Run 当作持久 attachment/重放链路已验证。全局 npm rc.6 已移除；需要时只能在隔离 prefix 与 DSH_HOME 中临时安装，不能接入生产 Profile。
- 2026-08-18 完成 OpenAI Responses 服务端压缩的只读架构调查。官方 `POST /responses/compact` 返回全部 user messages 加一个含 `encrypted_content` 的 opaque compaction item；当前 DSH 仍由本地 `compaction-basic` 生成可移植文本摘要。rc.7 候选使用的 pi-ai 0.82.1 和最新 0.84.2 都未支持该 item，普通请求只加 `context_management` 会丢失 checkpoint，不能算完整支持。推荐把 `/responses/compact` 接入现有 CompactionEngine 事务，持久化带 exact route/model/API/version 的原生 artifact；兼容目标重放 opaque item，不兼容目标从 append-only log 与 `shadowedSeqs` 递归展开原始历史。首版是否先采用 exact-route 锁定，还是同时建设目标感知历史解析与 token 计量，尚待汤少坤选择。未发送真实压缩请求、未启用 `store:true`/`previous_response_id`、未修改两个 Harness 工作树；rc.7 隔离候选仍干净。
- 删除前备份位于 `~/.dsh/backups/dsh-official-before-source-only-20260815T150204+0800/`，约 166 MB，包含当前干净 rc.6 安装树、历史 runtime patches、旧 rollback 文件和 `deepseek-harness` 完整分支 Git bundle；它不进入 LifeKernel Git。
- 飞书个人任务“开发 DSH：Jarvis UI、任务看板与项目级插件机制”已创建并分配给汤少坤，GUID 为 `65ab42ee-ea96-4ebe-9b2f-083d9c913b1f`，未设置截止日期。
- 飞书个人任务“开发飞书到当前 Codex 会话的消息入口（参考 OpenRelay）”已创建并分配给汤少坤，GUID 为 `3d4784a6-3a18-453a-8f4f-b53d56761476`，未设置截止日期；当前不存在已启用的飞书到本会话消息入口。

## 未决事项

- 2026-08-29 复核防御性写作三日观察；若正文少于 5 万字符则延长。2026-09-02 复核七日观察并结合汤少坤感知决定保留、修订或回滚；若少于 15 万字符则延长。观察期内避免继续修改同一表达行为。
- 是否继续执行 `pdf-inspector` 的约 30 份脱敏 PDF 隔离评测；重点不是通用跑分，而是相对 DATGS 现有 PyMuPDF + MinerU 路线能否降低 MinerU 入队，同时不产生中文静默损坏和误路由。
- 是否基于当前标题分类继续筛选其他高价值收藏、建立阅读队列，或对某一主题少量打开正文做深度总结；未经新请求不默认读取全文。
- `read-local-documents` 仍需通过真实中文文档、复杂表格、图表、公式和多栏 PDF 观察保真度；扫描 PDF 的 OCR 能力尚未安装，也不应把 AnyDoc 的文本转换成功等同于完整视觉理解。
- 是否删除安装器放入 Claude 与 OpenClaw 用户目录的额外 Kimi WebBridge Skill；保留不会自动扩大浏览器权限，但会让另外两个宿主也具备调用入口。

- rc.8 候选代码与门禁已经完成，正式切换仍需汤少坤明确批准。批准后才把正式源码前移到候选提交、按现有 Profile 和启动命令构建并冷重启 PID `1663030` 对应服务，再验证 HTTP／HTTPS、现有 GUI、模型请求、Pause／Continue、图片、动态 Client 装载与回滚路径；生产 SQLite 若仍未启用则不做无意义迁移，若已启用则必须先备份并按 schema 17 的拒绝旧格式边界单独制定切换步骤。
- 本轮用户批准的 rc.8 项目均已进入隔离候选；剩余问题不是是否吸收，而是是否批准正式切换，以及切换时如何保护当前 Profile、JARVIS 产品行为与可能存在的生产 SQLite 数据。

- Windows断开并重连`DT-Home`后，需要确认远程LifeKernel列表实际出现旧任务、当前任务仍可打开，且模型选择显示`Fayu DCF`与`Fayu TSK`。若重连后的真实UI结果与独立app-server验证不符，先保留现场并从`~/.codex/backups/provider-id-migration-20260818T145400+0800/`恢复，不继续扩大迁移范围。
- v15 在真实任务中能否让查看过往信息时的表达更口语化，并继续保持 v13 对冗余量词、代词、介词和情态动词的治理而不造成过度省略、歧义或信息损失；格式、Skills 路由、记忆治理、权限判断和执行可靠性也继续通过真实任务观察。
- 用户级 `~/.codex/AGENTS.md` 能否在新任务中被稳定加载并满足 Codex 的显式请求条件，使 Jarvis 主动识别有收益的委派机会，同时避免父子重复劳动、共享文件冲突、报告淹没上下文、关键判断外包和失败恢复不收敛。
- 上游何时修复 Responses Lite 自定义基础指令和项目级模型目录问题。
- DATGS Codex 指令 v1 已完成技术验收，v2 正按官方 baseline 逐段收敛且保持未激活。后续版本资产仅在机器本地维护，不进入 DATGS 项目 Git；全部段落确认后再切换稳定软链接并通过真实开发任务观察。Codex 升级时先重新冻结并比较官方 baseline。DCF 当前余额不足，恢复后可补一次该 provider 的真实任务，但不阻碍使用已验证的 `FayuTSK`。
- DSH Persona v1 在真实任务中是否出现表达、Skills 路由、权限判断、工具调用或持续执行方面的实质回归。
- 原始 npm rc.6 经 tarball 对照不包含 `systemPromptPlacement`、结构化请求头、配置 primitives、inventory tabs/grouping、active-view、owner-declared settings exposure、Host provenance 或 default-view contract；这些能力现在统一由源码 fork 承载。远端何时提供可追溯 rc.6 源码仍未知；是否重建本地 rc.6 family 版本、push fork 或准备上游 PR 尚未决定。Host 仍没有通用 package integrity 基线。
- DSH 凭据、自定义网关 Images endpoint 和 actor header 已由临时一次性 Package 真实验证；仍未真实验证的是重启后的持久 `image_gen` attachment、会话重放和文本模型后续回合链路。再次付费调用需重新获得明确授权。
- 自动化正式负载与日报阅读价值由各自 handoff 跟踪，不在提示词版本流程中重复维护。
- HUD旧离散slot/depth模型的宽屏空间浪费已由连续自由空间求解器替代：动态content卡使用实际stage/J core障碍、sector软偏好、有限缩放、全局非重叠候选和语义overflow；`depth/slotId/fixedSector/core`旧契约已从实现与source contract移除。输入与当前回复不再伪装成DOM障碍，而是fixed/centered Managed Card；Layout输出content 300–399、input 400、response 401的语义层级。最新源码typecheck、11个测试文件74项JARVIS测试与构建通过；Reader持久收起修复后的源/Profile Client SHA-256为`1e26f02d16a90ee57b23e367c93c8cad7af4705db63e5484aac0a3a551534a28`。真实1600×1000 Chrome既确认长回复与输入区重叠点由`surface:response`命中，也确认进入Reader后response/foreground均为0、退出Reader后response仍为0且无console/runtime错误；证据为`.lifekernel/verification/jarvis-managed-input-response-final.png`与`.lifekernel/verification/jarvis-reader-dismisses-response-final.png`。旧连续布局宽屏证据`.lifekernel/verification/jarvis-hud-continuous-final.png`仍用于四象限均衡与稳定性基线。
- 历史 UI 验收记录（其中右下官方 QueueDock 和含图片不可编辑限制已被本轮 Command Deck/`edit-text` 方案取代）：八项优化与当时提出的图片粘贴、reasoning 裁切/居中/滚筒、终态布局和工作态辨识反馈已经完成。隔离 Chrome 已确认原生 Composer、reasoning 圆心对齐和 Tool/Final/Thinking 三态：真实 Tool 状态由操作卡主导且均衡器隐藏；后续 Content scan 长匹配行重叠已修复，隔离真实 DOM 结构确认列表 display flex、行 flex 0 0 auto、相邻间距 5px、五行 contentEscapes 全为 0，186px 可视列表对 483px 内容真实滚动；Editor Header 瞬时缺失也已确认来自 Operation 入场与关闭的上下 clip-path，现改为整卡缩放淡出；0/70/130/250/1000/2100/2180/2280/2340ms 九帧中 clipPath 均为 none、Header 始终为 grid 且位于卡片范围内，整卡 opacity 从 0→1→0；当时的真实 Final 核心曾为 animation none、轨道 paused；该静止结论已在 2026-08-18 按最新反馈替换为青色低速常驻动态。隔离 Thinking 视觉态显示 12s/5s/2.8s 外轨、双 3D 光环与五段均衡器；先前曾修复二维能量扫光圆心漂移，但该伪元素现已完全删除。双环采用正交 3D 变换避免 perspective 视觉漂移，间隔 1.6s 的两帧确认主副环矩阵按相反方向变化，二者每帧相对 J 的 X/Y 中心偏差都为 0。汤少坤已通过原生 Composer 真实粘贴并提交截图，当前用户消息携带的图片可被 Jarvis 读取，图片粘贴、预览和图文提交链路完成真实验证。随后截图暴露的 fenced code block 白底、输入文字重影和白色命令按钮均已修复：隔离页面确认 code block/pre 背景 `rgb(4,16,24)`、正文 `rgb(232,253,255)`，textarea color 恢复 transparent 且共享官方字体，按钮呈深青底青色加号。后续命令菜单白底也已修复，真实页面确认背景 `rgb(6,19,28)`、文字 `rgb(232,253,255)`、边框 `rgb(35,132,154)`；重复 Todo dock 的 computed display 为 none。文字通信按汤少坤反馈统一为居中滚动卡覆盖原位 J，中间输出与 settled 输出不再区分且完全移除可见 Header；真实页面确认通信卡/J 中心相对舞台偏差均为 0、二者重叠且中心点由卡片覆盖、Header/展开按钮数量均为 0、正文 overflow auto 且真实可滚动。随后按汤少坤反馈进一步改为内容自适应且设最大值：真实 3594 字回复为 742×466px、可滚动，隔离短消息为 458×62px、无需滚动；两者相对舞台圆心 X/Y 偏差均为 0，短卡 max-height 正确命中 329.16px 而未被旧 container override 覆盖。后续外围卡职责也已按汤少坤反馈校正：真实页面确认 Goal 显示完整 objective、Active task、phase/round 和完成条件，Task board 已从 open-only 升级为完整状态板：混合态真实确认 `2/3 complete`、两条 Completed 与一条 In progress；全完成态真实确认 `3/3 complete`、三条 Completed、Done when 数量为 0 且卡片继续显示；当前 complete Goal 的 custom Goal 与官方 GoalBar 数量均为 0，而 Task board 仍独立显示，Goal 元数据 `Active task`/`Round`/`Done when`/`4/5` 均不存在，Artifacts 真实显示 TS/TSX 徽标、文件名、缩短父路径与完整 title；所有 ExpandButton/expanded 元素数量为 0，Goal/Task board/Artifacts/操作卡内容区 computed overflow 均为 auto，三张外围卡无矩形重叠。真实 Queue dock 的两张消息卡已验证横向错位 10px、纵向重叠 14px，列表 overflow auto，消息栈与 Composer 间隔 10px；删除/插话按钮可用。当前两条含图片消息的编辑按钮由官方 QueueDock 主动禁用并带有 `包含非文本内容，暂不支持编辑` 标题，这是避免附件损坏的数据限制，不是样式遮挡；纯文本队列消息仍沿用官方编辑链路。所有可见英文 Header 已改为句首大写并保留 LifeKernel/Jarvis 专名大小写。汤少坤仍需判断滚筒、工作态动效与终态密度是否符合主观预期。
- active-view 默认值仍由 JARVIS 包通过 `registerDefaultView` 声明。Harness 现允许存活的扩展默认视图拥有真实空白 Session 的新会话舞台，并把 `activeView` 继续传给 composer chain；无 Session、settling 或扩展默认不存在时才保留官方 Hero。Harness 的 `conversation.queue` chain 在 general input dock 与官方 InputBar 之间渲染；JARVIS 只在 `activeView==='jarvis'` 时以 priority 0 接管，默认 QueueDock 是 priority 100 兜底。JARVIS 通过稳定 `data-conversation-view`、`data-composer-seat`、`data-composer-card`、Goal/Composer dock data 属性局部控制显隐和焦点，不依赖模块类名；审批/提问与 Chat/Trajectory 必须原样。
- 本轮工程验证：Harness 70 个受影响测试文件共 1140 项通过，完整 Host/Client/Web build 通过，23 个变更 TypeScript 文件 oxlint 无错误，catalog/Agent Note/中英配对/diff check 通过；扩展 `pnpm check` 中 ImageGen 14 项、JARVIS 23 项、typecheck、Host/Client build、built-entry smoke 和 deployment tests 全通过。初步 Chrome 1856×1000 验证 JARVIS Command Deck 实际为 900×116，当前卡、4 张 queued 卡与 `+` 沿一条水平基线出现，`border-box` 生效、Goal/stats/常驻 Composer 隐藏且无 page/console error；新 Host 合同的最终冷启动验收尚未执行。
- Cordis Inspect 与 PI-AI stream-read 分类改动均已由源码 runtime 加载；未知 Client Service 真实查询与回归测试通过。旧悬空会话仍需冷打开确认 persistence repair 的呈现。`stream_read_error` 暂按自定义 OpenAI 网关的瞬时响应流故障处理，复用默认有限指数退避，不扩大为无限或全错误重试。
- 当前 Codex Desktop/宿主是否提供受支持的方式，将外部消息可靠注入一个已经存在的指定会话；如果只能通过 app-server 或其他 backend session 续接，如何与当前桌面会话身份准确对齐。
- 飞书事件入口需要使用哪个明确应用与本人身份、采用长连接还是 Webhook、如何保存绑定和去重状态，以及持久监听组件的安装、权限和回滚边界。
- Command Deck 的来源分类与 mutation authority 已进入提交 `9e252ba309`：只把直接人类来源映射为可编辑的 current/queued/steering 卡，Host 拒绝修改内部续行上下文；仍需在下一次正常重启后，用真实 Session 验证图文编辑、`+` Composer、窄视口以及 Chat/Trajectory 不变。源码分支采用 fork/push、上游 PR、私有 rc.6 family 构建还是继续本地维护仍未决定。
- rc.7已从隔离升级目录迁入正式`deepseek-harness`路径，正式目录拥有独立`.git`，旧pre-rc7工作区及关联临时worktree已在完成71路径目标审计后移入系统回收站。`dsh-extensions`的`link:../../../../deepseek-harness/...`开发依赖直接解析到当前运行基线，完整门禁通过。补回的3个双语架构文档已提交为`bf34435ec0`，本轮自然暂停/继续将在其后形成独立功能提交。
- 2026-08-18 自然暂停/继续已完成源码、测试、构建和3080冷启动验收。默认Agent新增可选`pause()`/`resume()`能力：Pause保留durable inbox、清除并持续抑制自动wake，以`aborted`平衡封闭当前turn；冷加载`aborted`/`interrupted`也保持执行门关闭。Continue经正式Host/Client `session.resume`开启新的内部continuation turn，不插入inbox item、不创建`user/message`，直接从`Session.deriveMessages()`、完整工具结果和next-step context重建模型请求；无法恢复的provider token流从最后可靠边界重新生成。真实Web queue场景确认点击Continue前后即时`user/message`数量不变，最终历史只有人类实际输入；旧固定中文恢复提示在Client bundle中不存在。Core/Host 141项、Client 195项、最终AgentLoop 89项、queue Web E2E 3项通过；GUI全量3823项通过，唯一无关惰性语法高亮超时隔离15项通过；受新Pause/Continue文案影响的5组Web快照已刷新并通过。现有`dsh-web.service`冷重启后PID 1663030、HTTP 200，冷浏览器打开被修复会话时保持idle并只显示手动Continue。
- 官方#3158、#3159和#477补充评论尚无维护者回复。#3158是可以独立落地的窄bug修复；#3159只是分诊总帖，维护者若认可其中任一方向，应按其要求拆成单主题讨论或补丁，不把五项机制捆成一个提交。当前本地分支没有push，官方无法直接访问本地提交。
- 2026-08-19 09:34 的只读调研快照中，第三方 `dsh-web-ui` 主分支为 `48271429d3`、最新发布为 `v0.2.1`，发布后已有42个提交且最新CI成功；仓库自2026-08-04首个提交起已累计1033个提交，功能广但仍处于高频重构期。其官方SDK开发依赖已统一到`^0.1.0-rc.7`，真实聚合包挂载CI仍固定使用DSH CLI `0.1.0-rc.6`，尚未形成多官方版本兼容矩阵。它可作为实现与插件工程参考，但不能按成熟稳定上游对待。
- OpenAI 原生压缩的实现范围尚未决定。最小快速版可以将 opaque checkpoint 锁定到 exact route/model，不兼容切换时明确拒绝；完整通用版要在最终 provider/model 解析后按 checkpoint artifact 选择原生重放或递归展开 `shadowedSeqs`，并对解析后的实际历史重新计量 token。`store:true + previous_response_id` 会增加远端状态与数据保留依赖，不得作为默认实现或在未确认前启用；当前自定义网关是否真实支持官方 `/responses/compact` 也尚未通过付费/带凭据请求验证。
- DSH 的 Tailscale 直接 HTTPS 服务端路径已经完成；真正的跨设备主观验收仍需汤少坤从 Windows 或 iPhone 打开 `https://shaokun.taildeb999.ts.net:3080`。裸 `http://100.92.227.64:3080` 现在按设计失败，不能再作为浏览器入口；已启用的用户级 `dsh-web.service` 会在机器重启后自动启动并读取永久 Profile。当前进程尚未加载新增的 `settings.describe` 精确放行，待 HUD 任务结束后再正常重启验证。
- Host HMR 的基础模块替换已通过独立探针，但尚未在一个有真实 Session/Agent 状态的业务插件升级中验证 adoption、进行中请求排空和失败回滚。下一次此类修改应作为真实验收；不能把当前 `packages/` watcher 扩大解释成 package install、manifest、external tarball 或框架级无重启。

## 下一步

Fayu `datgs-backend` 的 Codex 指令 v2 已切为 `latest` 并由项目配置启用；相关版本资产仍是机器本地忽略内容，不进入项目 Git。v2 继续按 baseline 逐段审阅，下一部分是 `Autonomy and persistence`，内容稳定后再做真实任务验证。DATGS 产品内 `server/agent_runtime/prompts/default` 继续保持独立版本链。

1. 在新 Codex 任务中确认用户级 `~/.codex/AGENTS.md` 实际进入指令栈，并通过可归因的真实任务反馈观察委派是否真正缩短主路径或提高独立验证质量，是否出现重复调查、共享文件冲突、关键判断外包、报告淹没上下文、失败恢复不收敛或无界重试；同时继续观察 v17 的自然中文与记忆表达，不运行固定合成评分。
2. 若用户级委派合同出现实质回归，优先在原语义位置修订该用户级规则；Jarvis 已发布版本仍不原地改写，需要调整跨宿主行为时继续发布新版本。
3. 通过新的 DSH Jarvis 创造模式会话观察真实任务，不因为身份与 Cordis 工具探针通过就假定长期行为无回归；已挂载旧代际的会话不强行切换。
4. 观察官方#3158、#3159和#477的回复；#3158若被接受，优先准备独立最小补丁，#3159只按维护者选中的单项拆分，不推送整个本地分支。自然暂停/继续已获汤少坤批准形成独立提交；迁移架构文档`bf34435ec0`不要重复处理。下一次DSH升级继续在隔离worktree中显式设置`DSH_RUNTIME_SOURCE`并按目标审查，完成门禁与批准后再迁入固定路径并同步systemd、Profile HMR和GUI验证工具。
5. 由汤少坤选择 OpenAI 原生压缩首版边界：优先建议在 rc.7 干净候选上直接实现完整的目标感知历史解析，以本地日志为权威并支持不兼容目标展开；若更看重尽快可用，可先做 exact-route/model 锁定版。确认后再实现 provider-native compact transport、artifact 事务、恢复/fork/嵌套压缩测试；真实网关 probe 需要单独确认，且不默认启用 `store:true`。
6. 后续 DSH persona 变化继续使用带版本号文件与稳定指针，不在已启用的 `jarvis-v1.instructions.md` 中静默改写。
7. 刷新后冷打开旧“优化Jarvis UI交互体验”会话，确认 `cordis_inspect_query` 不再保持运行中。不要主动制造网络错误；后续从自然发生的 `llm/retry` 事件验证有限指数退避。
8. `dsh-web.service` 已完成本轮冷重启并加载通用主题bootstrap；仍需在真实远端设备验证 `settings.describe` 返回 200 而 `credentials.describe` 保持 403，并用真实 Session 完成 Command Deck 客观验收：只显示人类 `current`/queued 内容、图文编辑保留附件、长队列 `+` 可达、窄视口以及 Chat/Trajectory 不变；主观重叠量和阅读密度仍由汤少坤判断。
9. 持久 `image_gen` 的 attachment、会话重放和文本模型下一回合仍需单独验证；此次唯一付费授权已经消费，如需新的真实图像请求必须另行明确授权。
10. 刷新当前设置页，视觉确认 imagegen 只显示一个包卡片、卡片标注 2 个组件且展开后有主入口与 `/tool` 的独立状态；同时检查三个来源页签的包计数和窄宽度表现。若后续要显示官方插件的本地修改状态，先扩展 Host inventory 的包解析、版本和完整性基线，不在 Client 维护手工名单。
11. 在“插件配置”中确认图像生成与其他卡片一样默认折叠、箭头与 footer 一致，并在展开后核对覆盖 badge、恢复默认值、只读禁用和五个字段布局；自动测试与运行态 revision 已通过，但不能替代视觉验收。
12. 连续自由空间HUD与有界Communication Reader已部署到3080；后续只需从真实宽屏使用中观察卡片均衡度、Reader目标窗口大小和36键密度，不再回到slot/depth或累计prepend模型。若要增加滚到窗口边缘时的自动前后翻页、图片URL租约或subagent历史窗口，必须作为独立性能任务补充资源回收和竞态测试，不能扩张本轮最小`session.window`合同。
13. 飞书消息入口开始实施时，先验证当前宿主的原生 session 续接接口和“当前会话”可寻址性；随后基于 OpenRelay 形成只覆盖事件接入、显式绑定、连续 follow-up、顺序和去重的最小设计，单独说明新增应用/权限、持久进程、评测方法与完整回滚方案并等待实施确认。
14. 历史 source Host 冷启动、source-only边界及本轮JARVIS主题Host合同均已完成同端口冷启动。若新Host包异常，优先把Web profile回滚到上一内容哈希JARVIS tarball；只有包级回滚失败时才移除`@lifekernel/dsh-jarvis-ui`以恢复默认QueueDock，必要时再移除ImageGen；不恢复旧目录、手改已安装bundle或常驻npm fallback。
16. 从真实远端设备访问 `https://shaokun.taildeb999.ts.net:3080`，确认页面、会话列表、实时更新和输入提交符合主观预期；不要再使用裸 IP HTTP。若只要求“每次运行都采用 HTTPS”，当前永久 Profile 已满足；若还要求机器重启后自动启动 DSH，应先说明常驻进程、端口冲突和回滚影响，再安装持久 user systemd unit。
17. 下一次修改 Harness Host 业务插件时，只构建目标包并观察 `packages/**/lib/*.js` 的真实 HMR；先选择可接管既有状态的低风险插件，再验证 Service consumer 级联、现存 Session adoption 和候选失败后的恢复。出现异常时先移除 Web Profile 的 `hmr` 覆盖并冷启动，不扩大 watcher 到 `vendor/` 或外部 tarball。
18. 继续逐段完成 DATGS v2：下一部分从 `Autonomy and persistence` 开始；全部确认后在机器本地切换 `latest`，再用 `FayuTSK` 做真实任务验证。DCF 余额恢复后可补一次同类非敏感任务，不为此强制重启既有 app-server。Codex 从 0.147.0 升级后先提取并比较新官方 baseline，再决定迁移或重建 non-Lite workaround。
19. Windows端断开并重新连接`DT-Home`，让托管app-server重新读取默认`OpenAI`配置；确认LifeKernel列表出现多页历史任务、当前“排查 Windows Linux 会话过少”可打开，并核对模型选择仍显示`Fayu DCF`与`Fayu TSK`。独立app-server验证已经通过，不在当前活跃任务内强制重启daemon。
20. 在当前JARVIS页面观察对话结束后的中央J：三层轨道应保持青色并低速旋转，核心应以5.8秒周期缓慢呼吸；Thinking仍明显更快且按既有状态换色。若主观强度不合适，只调整Idle/Final动画时长或幅度，不改变当前颜色。
21. 等待汤少坤审阅并批准 rc.8 正式切换。批准前保持正式 `4b0b68a8ee`、Profile、生产数据和 PID `1663030` 不变；批准后以 `6d58d10078` 为候选锚点完成构建、现有服务冷重启、真实 GUI、模型链路和动态 Client 装载验收，并以 `4b0b68a8ee` 作为源码回滚点，不启动第二个 Web 服务。SQLite 生产切换必须先确认实际 backend 与数据路径，不把候选测试等同于迁移完成。
22. 三平台收藏库已迁入 `.lifekernel/favorites/` 并建立 625 条去重统一索引；首个专题《PDF 解析终于不用全走 OCR 了》已完成原笔记和一手来源核验，结论为隔离试验、不直接采用。LifeKernel 已另行安装固定 AnyDoc 0.2.3 的 `read-local-documents` Skill，用于本地读取 Office、OpenDocument、RTF、EPUB、CSV 和文本型 PDF；下一次真实文件任务直接使用并观察保真度，扫描 PDF 明确转入 OCR 判断。若继续 `pdf-inspector` 专题，再用约 30 份脱敏 PDF 对照 PyMuPDF 与 MinerU。新增收藏盘点使用新的日期快照并更新 current 索引，不覆盖 2026-08-24 基线；任何会改变账号或页面状态的动作先逐次确认。

## 深入资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`当前 Jarvis prompt`](../../../../.codex/model-instructions/jarvis-v15.instructions.md)
- [`Jarvis Prompt Changelog`](../../../../.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](../../../../.codex/model-instructions/README.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`Codex App 自动化迁移`](lifekernel-codex-app-automations.md)
- [`周期复盘 v2`](lifekernel-periodic-review-v2.md)
- [`汤少坤身份资料`](../../../identity/tang-shaokun.md)
- [`邓采方人物资料`](../../../people/deng-caifang.md)
- [`evolve-life-kernel` skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
- [`read-local-documents` Skill](../../../../.agents/skills/read-local-documents/SKILL.md)
- [`develop-dsh-plugins` Skill](../../../../.agents/skills/develop-dsh-plugins/SKILL.md)
- [LifeKernel DSH 扩展源码](../../../../dsh-extensions/README.md)
- [DSH checkout-owned source launcher](/home/Shaokun.Tang/Projects/deepseek-harness/README.md)
- [DSH 扩展部署与回滚](../../../../dsh-extensions/DEPLOYMENT.md)
- [公开 rc.5、npm rc.6 与本机补丁三方审计](../../../../dsh-extensions/RC5_RC6_AUDIT.md)
- [本地 Harness 源码分支](/home/Shaokun.Tang/Projects/deepseek-harness)
- [JARVIS 下游 Fork 迁移候选](/home/Shaokun.Tang/Projects/deepseek-harness-jarvis-migration)
- [OpenRelay 参考项目](/home/Shaokun.Tang/Projects/openrelay/README.md)
- [飞书到当前会话消息入口任务](https://applink.feishu.cn/client/todo/detail?guid=3d4784a6-3a18-453a-8f4f-b53d56761476)
