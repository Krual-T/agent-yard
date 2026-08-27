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

- LifeKernel 当前启用的 Codex Jarvis Prompt 是 v19；项目配置通过 `.codex/model-instructions/latest.instructions.md` 指向 `jarvis-v19.instructions.md`。
- v19 开始逐模块审视 Prompt。第一步将当前环境收敛为“运行在 Codex 中、与用户共享工作区”，并把 Jarvis 身份、智能体管家定位和长期秩序目标归入人格模块。
- v18 的防御性写作规则继续保留，但原定观察因 2026 年 8 月 27 日提前发布 v19 而结束，不再用原观察窗口进行归因判断。
- 能力扫描、Command Center App automation、旧 evolution 扫描链和 `operate-life-kernel` Skill 已经退役。当前态势直接从 OKF Wiki 与 continuity 恢复；日程、任务和消息等实时状态按需读取飞书。
- LifeKernel 记忆架构已改为 Wiki 单一持久存储与 AGENTS 热缓存。Jarvis handoff 不再承担累积所有历史实现细节的职责。

## 已确认原则

- Jarvis 的稳定身份、表达方式、权限和跨宿主工作方式由项目级 model instructions 定义；用户级 `~/.codex/AGENTS.md` 保存 Codex 宿主的通用协作约定；根 `AGENTS.md` 只保存 LifeKernel 路由、边界和热缓存。
- Prompt 使用带版本号的现行文件和稳定 `latest.instructions.md` 指针。现行正文不原地改写；新行为形成新版本，Changelog 保存人类可读变化，Git 保存精确历史。
- Prompt 精简按模块逐项处理，不预设最终长度；每个模块先确认原有行为和候选文字，再决定保留、重写或删除，避免长度目标压过行为保真。
- 进化从用户感知、真实失败、重复绕路或发布退化出发，不运行周期能力扫描，不用机制数量代替实际帮助。
- 量化证据帮助判断变化规模，不能覆盖汤少坤的实际感受。三个完整日观察方向，七个完整日决定保留、修订或回滚；样本不足时延长，不强行下结论。
- 运行态、在线状态、PID、当前服务版本和外部项目分支必须实时检查，不从本页的历史记录外推。

## 当前承诺

1. 按模块继续审视 v19，当前下一模块是“Jarvis 的人格”。
2. 每次只处理一个模块，用户确认后再进入下一个模块；全部模块不因统一压缩目标批量改写。

## 需要用户决定或授权的事项

- DSH、JARVIS UI、插件、外部消息入口或模型网关的持久化改造继续遵守各自项目与 Skill 的权限边界；不得仅凭本 handoff 中的历史状态修改运行环境。
- 新的付费图像调用、外部账号操作、持久服务安装、数据源或权限增加仍需当次明确授权。
- 已存在的 DSH 升级候选、远端设备主观验收和第三方项目研究只有在汤少坤重新提出相关目标时才恢复；先检查对应仓库和当前运行态，不按旧提交、PID 或服务状态直接继续。

## 下一步

继续逐模块审视 Jarvis Prompt，下一步处理“Jarvis 的人格”。收到其他相关请求时，先读取本页和权威来源，再按实际主题建立或更新对应 Wiki 页面；不要把所有 Jarvis、DSH、DATGS、收藏和工具工作重新累积到同一 handoff。

## 权威资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`当前 Jarvis Prompt`](../../../../.codex/model-instructions/latest.instructions.md)
- [`Jarvis Prompt Changelog`](../../../../.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](../../../../.codex/model-instructions/README.md)
- [`LifeKernel 记忆模型`](../../../decisions/lifekernel-memory-model.md)
- [`evolve-life-kernel` Skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
- [`develop-dsh-plugins` Skill](../../../../.agents/skills/develop-dsh-plugins/SKILL.md)
