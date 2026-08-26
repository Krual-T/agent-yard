---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复当前 Jarvis 版本、演进原则、观察承诺和需要显式授权的后续工作
tags: [continuity, lifekernel, personal-assistant, prompt-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-26T13:23:15+08:00
sources:
  - id: lifekernel-project-definition
    resource: ../../../projects/lifekernel.md
    author: human:tang-shaokun
  - id: jarvis-current-prompt
    resource: ../../../../.codex/model-instructions/latest.instructions.md
    author: process:codex
  - id: jarvis-prompt-changelog
    resource: ../../../../.codex/model-instructions/CHANGELOG.md
    author: process:codex
  - id: memory-model-decision
    resource: ../../../decisions/lifekernel-memory-model.md
    author: human:tang-shaokun
---

# LifeKernel Jarvis 个人助手演进

## 当前状态

- LifeKernel 当前启用的 Codex Jarvis Prompt 是 v18；项目配置通过 `.codex/model-instructions/latest.instructions.md` 指向 `jarvis-v18.instructions.md`。
- v18 根据汤少坤对“防御性、对照式表达过多”的具体反馈发布，当前处于真实任务观察期。不要在观察期内继续修改同一表达行为，以免无法判断效果。
- 能力扫描、Command Center App automation、旧 evolution 扫描链和 `operate-life-kernel` Skill 已经退役。当前态势直接从 OKF Wiki 与 continuity 恢复；日程、任务和消息等实时状态按需读取飞书。
- LifeKernel 记忆架构已改为 Wiki 单一持久存储与 AGENTS 热缓存。Jarvis handoff 不再承担累积所有历史实现细节的职责。

## 已确认原则

- Jarvis 的稳定身份、表达方式、权限和跨宿主工作方式由项目级 model instructions 定义；用户级 `~/.codex/AGENTS.md` 保存 Codex 宿主的通用协作约定；根 `AGENTS.md` 只保存 LifeKernel 路由、边界和热缓存。
- Prompt 使用带版本号的现行文件和稳定 `latest.instructions.md` 指针。现行正文不原地改写；新行为形成新版本，Changelog 保存人类可读变化，Git 保存精确历史。
- 进化从用户感知、真实失败、重复绕路或发布退化出发，不运行周期能力扫描，不用机制数量代替实际帮助。
- 量化证据帮助判断变化规模，不能覆盖汤少坤的实际感受。三个完整日观察方向，七个完整日决定保留、修订或回滚；样本不足时延长，不强行下结论。
- 运行态、在线状态、PID、当前服务版本和外部项目分支必须实时检查，不从本页的历史记录外推。

## 当前承诺

1. 2026 年 8 月 29 日后复核 2026 年 8 月 26 日至 8 月 28 日的 v18 三日观察；正文样本不足 5 万字符时延长。
2. 2026 年 9 月 2 日后复核 2026 年 8 月 26 日至 9 月 1 日的七日观察；正文样本不足 15 万字符时延长。
3. 观察时结合汤少坤的直接感受与相同口径数据，决定保留、修订或回滚；观察期内不继续调整同一表达规则。

## 需要用户决定或授权的事项

- DSH、JARVIS UI、插件、外部消息入口或模型网关的持久化改造继续遵守各自项目与 Skill 的权限边界；不得仅凭本 handoff 中的历史状态修改运行环境。
- 新的付费图像调用、外部账号操作、持久服务安装、数据源或权限增加仍需当次明确授权。
- 已存在的 DSH 升级候选、远端设备主观验收和第三方项目研究只有在汤少坤重新提出相关目标时才恢复；先检查对应仓库和当前运行态，不按旧提交、PID 或服务状态直接继续。

## 下一步

除 v18 三日与七日观察外，没有需要 Jarvis 自动推进的常驻任务。收到新的相关请求时，先读取本页和权威来源，再按实际主题建立或更新对应 Wiki 页面；不要把所有 Jarvis、DSH、DATGS、收藏和工具工作重新累积到同一 handoff。

## 权威资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`当前 Jarvis Prompt`](../../../../.codex/model-instructions/latest.instructions.md)
- [`Jarvis Prompt Changelog`](../../../../.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](../../../../.codex/model-instructions/README.md)
- [`LifeKernel 记忆模型`](../../../decisions/lifekernel-memory-model.md)
- [`evolve-life-kernel` Skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
- [`develop-dsh-plugins` Skill](../../../../.agents/skills/develop-dsh-plugins/SKILL.md)
