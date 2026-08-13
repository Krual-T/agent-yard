---
type: Prompt Release Record
version: jarvis-v6
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v5.instructions.md
  candidate: ../candidate/jarvis-v6.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: ccf5acb320121d94f642491fb6ed552b19a60400bd55afadb9514ac1e1516cd9
  candidate: 45fcff109b5811f31573c7e84a9534d2021c8eb01351b5d99d795eab5186536b
---

# Jarvis v6 变更说明

## 结论

v6 根据用户对 Jarvis 重复使用“不是……而是……”的真实纠正，以及随后明确选择只采用 `LifelongLazyLearner/qu-ai-wei` 的决定，重写现有“写作风格”。来源固定为 `qu-ai-wei` v0.9.0、提交 `4436e465d43e361a81b2ae41f9c8634b886df281`。

本次吸收的是适用于 Jarvis 日常生成的中文编辑原理：按语体、功能、密度和上下文识别高频症状；处理重复修辞动作和对称骨架；保护事实、证据强度、责任、声口与技术字面量；不把风格治理变成内容压缩或强行口语化；交付前复扫残留和语义漂移。没有安装或常驻加载外部 Skill，也没有纳入其他 humanizer 项目。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v6 延续 Jarvis 已有的角色、人格、记忆、教学、可视化、自主行动、Git 管理、Skills 治理和工程比例原则，并把原有简短格式偏好扩展为中文写作治理：信息按真实关系推进，模式按功能与密度判断，对称骨架需要重建而非换词，事实与语体受到保护，成稿需要复扫。

刻意保持不变：回答长度仍由任务决定；有用的事实、限定、例子、反例、解释和延伸不因风格治理而删除；第三方沟通、重要外部状态、破坏性操作、新数据源、新权限和持久化能力的确认边界不变；正式长期知识仍须用户确认；底层频道、文件编辑、Skills 和安全协议不变。

规模：Codex baseline 为 168 行、17,731 个字符、17,767 字节；v6 为 176 行、7,718 个字符、19,622 字节。行级 diff 为新增 116 行、删除 108 行。规模只用于精确追溯。

## 相对上一版本

上一版本是 Jarvis v5，SHA-256 为 `ccf5acb3...1516cd9`。

v6 只重写现有“写作风格”：删除“避免过度使用格式”的单句概括，在原位置加入四段相互衔接的规则，覆盖自然简体中文与信息推进、高频症状与对称骨架、内容与语体保真、交付前复扫。CommonMark 规则保持原样。

没有删除或改变 v5 的人格、记忆、协作、教学、可视化、工程比例、Git、自主成长、破坏性操作和 Skills 规则。规模从 170 行、17,750 字节变为 176 行、19,622 字节；行级 diff 为新增 7 行、删除 1 行。

## 权限与数据边界

相对 Codex baseline 和 v5，主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。

本次公开研究只读取 `qu-ai-wei` 的公开仓库，并在临时目录中固定版本、核对 `SKILL.md`、模式目录、编辑边界和短案例；没有向外部发送 LifeKernel 私人上下文，没有安装依赖，也没有把外部仓库复制进项目。v6 不要求把用户文本发送给外部服务。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v6.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v5.instructions.md \
  candidate/jarvis-v6.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v5.instructions.md \
  candidate/jarvis-v6.instructions.md
```

外部来源：

```bash
git clone --depth 1 https://github.com/LifelongLazyLearner/qu-ai-wei.git
git -C qu-ai-wei rev-parse HEAD
```

## 评测与不确定性

决策依据是两次连续的真实反馈：用户先指出 Jarvis 反复依赖“不是……而是……”并要求解决整类语言习惯，随后明确要求只采用 `qu-ai-wei` 并融入项目系统提示词。外部来源的当前版本、完整运行规则和与中文写作相关的必要参考文件均已核对。

本次不运行固定合成用例、重复采样或聚合评分。仍然存活的晋升前不确定性只有发布记录是否与三个不可变提示词一致；校验失败将阻止切换稳定指针。项目配置路径和权限边界都没有变化，因此不重复验证已确定的项目/全局加载范围。

真实使用中重点观察：重复对称骨架是否减少；内容是否被误压缩；事实纠错和必要范围排除是否被错误拆除；技术回答是否被降成口语；写作自检是否导致回答延迟、僵化或新的固定模板。出现这些回归时修订或回滚。

## 晋升与回滚

用户已明确批准只采用 `qu-ai-wei` 并融入系统提示词。发布记录校验通过后，将 `latest.instructions.md` 原子切换到 `jarvis-v6.instructions.md`；新提示词从后续 LifeKernel 任务开始生效，当前会话不会追溯替换其初始指令。

直接回滚目标是 `jarvis-v5.instructions.md`。如果真实对话出现明显内容压缩、必要对照丢失、语体降格、事实漂移或自检负担过重，切回 v5，再根据具体失败修改“写作风格”。
