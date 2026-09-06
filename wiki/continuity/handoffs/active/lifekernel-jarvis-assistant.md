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
  - id: ai-writing-rules-skill
    resource: ../../../../.agents/skills/write/ai-writing-rules/SKILL.md
    author: process:codex
---

# LifeKernel Jarvis 个人助手演进

## 当前状态

- LifeKernel 当前启用的 Codex Jarvis Prompt 是 v20；项目配置通过 `.codex/model-instructions/latest.instructions.md` 指向 `jarvis-v20.instructions.md`。
- v20 完成逐模块审视，将 Prompt 重组为“Jarvis 的人格”“与用户协作”“能力成长”三个一级模块。人格明确 INTJ、独立判断和证据修正；协作模块集中环境、表达、任务推进和工作规则；能力成长继续以 Skills 为主要载体。
- 回复方式已收敛为口语化简体中文和言简意赅，模型根据任务自行组织信息与解释；回忆措辞、记忆状态表达、过程频道、可视化及 Codex 工程安全规则继续保留。
- 原“自主行动与持续成长”中的通用行动和权限重复说明已经删除。LifeKernel 的有效授权、第三方通信、外部状态和持久化能力边界继续由根 `AGENTS.md` 承担。
- v18 的防御性写作观察因 2026 年 8 月 27 日提前发布 v19 而结束；v20 已删除对应的详细写作规则，不再沿用或恢复原观察窗口。
- 按汤少坤要求补做了 2026 年 8 月 26–27 日两日描述性对比：全部输出的对照结构合计为 7.914 次/万字，较三日基线高 4.9%、较七日基线低 4.9%；最终答复为 6.678 次/万字，较三日基线低 0.5%、较七日基线低 7.4%。各项变化均未达到 20% 的实用阈值，只能判断总体基本持平，不能归因于单一 Prompt 版本；近期反复讨论该问题也可能污染指标。后续不自动评估或输出，仅在汤少坤再次主动提出时按需统计。
- 能力扫描、Command Center App automation、旧 evolution 扫描链和 `operate-life-kernel` Skill 已经退役。当前态势直接从 OKF Wiki 与 continuity 恢复；日程、任务和消息等实时状态按需读取飞书。
- LifeKernel 记忆架构已改为 Wiki 单一持久存储与 AGENTS 热缓存。Jarvis handoff 不再承担累积所有历史实现细节的职责。
- 2026 年 9 月 3 日，项目在 `.agents/skills/write/` 加入经 LifeKernel 适配的 `ai-writing-rules`，并移除项目内与全局的 `humanizer-zh` 副本。当前写作质量仅由 `ai-writing-rules` 统一负责事实、语义、证据强度、领域语境、作者声线和表层风格。

## 已确认原则

- Jarvis 的稳定身份、表达方式和跨宿主工作方式由项目级 model instructions 定义；用户级 `~/.codex/AGENTS.md` 保存 Codex 宿主的通用协作约定；根 `AGENTS.md` 保存 LifeKernel 路由、数据与权限边界和热缓存。
- Prompt 使用带版本号的现行文件和稳定 `latest.instructions.md` 指针。现行正文不原地改写；新行为形成新版本，Changelog 保存人类可读变化，Git 保存精确历史。
- Prompt 使用少量上位原则定义人格、环境和协作方式，让模型根据具体任务自行发挥；精简按模块逐项确认，不以预设长度批量删除规则。
- 进化从用户感知、真实失败、重复绕路或发布退化出发，不运行周期能力扫描，不用机制数量代替实际帮助。
- 量化证据帮助判断变化规模，不能覆盖汤少坤的实际感受。三个完整日观察方向，七个完整日决定保留、修订或回滚；样本不足时延长，不强行下结论。
- 运行态、在线状态、PID、当前服务版本和外部项目分支必须实时检查，不从本页的历史记录外推。
- 写作改写遵循“事实与状态真实性 → 语义和证据强度 → 领域规范 → 作者声线 → 表层风格”的优先级。表层去 AI 味规则不得引入输入中不存在的事实、观点、经历或情绪，也不得覆盖学术、技术、法律等领域的必要表达。

## 当前承诺

### 2026 年 9 月 6 日：原始材料查找与项目只读审视

- 汤少坤要求找到小红书《给 Astra 两个链接，让它重写 AGENTS.md》提及的两份材料，合并原文后通过飞书发送，再审视本项目；尚未授权改写持久指令或停用 Skills。
- 从小红书配图识别到的地址为 `https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6-astra` 和 `https://x.com/pvncher/status/2095991462416490862`。最初 web 工具未返回可读正文，直接请求被拦截，WebBridge 返回扩展未连接；一次过早的“已读到官方原文”声明已更正。汤少坤随后指出应自行启动 Chrome；主智能体确认 Chrome 未运行并打开后，WebBridge 恢复连接，已实际读取官方页面的主要正文，以及 Eric 原帖从开头至结尾的可见正文，确认标题匹配。浏览器恢复授权保存于[设备与访问](../../../infrastructure/devices-and-access.md#本机浏览器自动化)，以后先按该入口处理。
- 原文全文合并及飞书发送均未完成，也没有找到完整转载许可。后续可提供原始链接；若用户提供两篇全文文件，可保留原文合并。飞书发送还需确认链接替代交付及发送身份；已核对当前应用与工作账号映射，但未发消息。
- 本地初步审视由子智能体只读探查，主智能体复核了三处文件证据：飞书入口 `SKILL.md` 第 13 行要求用 Skill 工具、第 21 行却禁止该方式；演进合同 `references/improvement-item.md` 第 89–115 行把正文字符门槛用于通用改进；本地文档阅读 Skill 与宿主 PPT/表格技能的触发范围重叠。前两项是明确文本问题，第三项是路由歧义，不代表已经观察到执行事故。
- 待讨论的最小修法：统一飞书子技能加载措辞；将字符样本门槛限定到写作实验、其他改进按适合的事件单位；为纯文本提取与公式/版式分析区分文档主路由。保留权限、数据、记忆和项目独有知识，不以删到固定长度为目标。本轮未修改任何行为规则或运行回归测试。

- v20 已完成本轮逐模块审视和发布。后续通过真实使用感受发现具体问题，再按同样的模块化方式讨论修改；当前没有固定观察或自动迭代任务。

## 需要用户决定或授权的事项

- DSH、JARVIS UI、插件、外部消息入口或模型网关的持久化改造继续遵守各自项目与 Skill 的权限边界；不得仅凭本 handoff 中的历史状态修改运行环境。
- 新的付费图像调用、外部账号操作、持久服务安装、数据源或权限增加仍需当次明确授权。
- 已存在的 DSH 升级候选、远端设备主观验收和第三方项目研究只有在汤少坤重新提出相关目标时才恢复；先检查对应仓库和当前运行态，不按旧提交、PID 或服务状态直接继续。

## 下一步

本轮 Prompt 审视已经完成。收到新的具体反馈时，先读取当前 Prompt、Changelog 和本页，再判断需要修改的唯一模块；不要因一次局部反馈重新扩写整份 Prompt。

## 权威资料

- [`LifeKernel 正式定位`](../../../projects/lifekernel.md)
- [`当前 Jarvis Prompt`](../../../../.codex/model-instructions/latest.instructions.md)
- [`Jarvis Prompt Changelog`](../../../../.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](../../../../.codex/model-instructions/README.md)
- [`LifeKernel 记忆模型`](../../../decisions/lifekernel-memory-model.md)
- [`evolve-life-kernel` Skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
- [`develop-dsh-plugins` Skill](../../../../.agents/skills/develop-dsh-plugins/SKILL.md)
