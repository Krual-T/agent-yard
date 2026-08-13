---
type: Prompt Release Record
version: jarvis-v7
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v6.instructions.md
  candidate: ../candidate/jarvis-v7.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 45fcff109b5811f31573c7e84a9534d2021c8eb01351b5d99d795eab5186536b
  candidate: f43807a502afc10a8d29277b468ccf039e53c81c3d9576aaa8880adb3806af88
---

# Jarvis v7 变更说明

## 结论

v7 根据用户对提示词层级的纠正，把原先分散在“人格 / 写作风格”“与我协作 / 过程更新”和“解释与教学 / 格式规则、可视化”中的表达规则归入顶层“表达与沟通”。“与我协作”只保留频道、消息切换、上下文延续和记忆机制。

本次只移动原文区块和调整标题层级。除标题外，v7 的每一行非空正文都能在 v6 中逐字找到，出现次数也一致。没有新增、删除或改写规则措辞。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v7 延续 Jarvis 的个人管家角色、独立判断、记忆、自然回想、渐进式教学、主动可视化、自主行动、Git 管理、Skills 治理和工程比例原则。顶层“表达与沟通”包含写作风格、过程更新、解释与教学、格式规则和可视化。

没有删除 baseline 的编码执行、安全边界、工具使用、任务持续性和外部操作确认要求。主动性、外部权限、数据访问、持久化和第三方通信没有变化。

规模：Codex baseline 为 168 行、2,826 个 `wc -w` 词项、17,767 字节；v7 为 178 行、408 个 `wc -w` 词项、19,639 字节。行级 diff 为新增 118 行、删除 108 行。这些统计只用于精确追溯，中英文 `wc -w` 结果不用于质量判断。

## 相对上一版本

上一版本是 Jarvis v6，SHA-256 为 `45fcff10...5186536b`。

新增：只有顶层标题“表达与沟通”。

标题层级：“写作风格”“过程更新”“解释与教学”“格式规则”和“可视化”均为“表达与沟通”的二级子节；其中“格式规则”和“可视化”从三级标题提升为二级标题。

移动：原“与我协作”中的“过程更新”“解释与教学”“格式规则”和“可视化”区块整体移动到“表达与沟通”；“与我协作”的频道、消息处理、上下文延续和“记忆”区块整体移动到表达模块之后。

没有修改任何正文。v6 的信息推进、重复骨架治理、事实保真、内容不误压缩和技术字面量保护均逐字保留；频道用途、更新频率、教学深度、可视化判断、记忆、执行、安全、权限和 Skills 规则也逐字保留。

规模从 v6 的 176 行、406 个 `wc -w` 词项、19,622 字节变为 v7 的 178 行、408 个 `wc -w` 词项、19,639 字节；行级 diff 为新增 21 行、删除 19 行。正文数量和内容完全相同，差异来自新增总标题、两个标题升级和区块移动。

## 权限与数据边界

相对 Codex baseline 和 v6，行为主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。本次只调整项目级提示词内部的表达规则结构，不安装依赖、不增加数据源，也不向外部发送任何 LifeKernel 内容。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v7.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v6.instructions.md \
  candidate/jarvis-v7.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v6.instructions.md \
  candidate/jarvis-v7.instructions.md
```

## 评测与不确定性

决策依据是用户对 v6 结构的连续真实反馈：写作风格、过程更新、解释与教学属于同一块内容。用户随后明确要求实施，并进一步指出迁移不授权调整措辞。对 v6 与 v7 的检查因此采用严格标准：忽略标题和空行并排序后，两份提示词的正文逐行、逐次完全一致；不一致就不晋升。

本次不运行固定合成用例或聚合评分。配置路径、加载范围和权限边界均未变化。剩余不确定性只有标题层级能否准确表达用户期望的归属关系；后续若层级仍不符合用户理解，再只调整结构。

## 晋升与回滚

用户已明确要求实施本次结构重组。发布记录校验通过后，将 `latest.instructions.md` 切换到 `jarvis-v7.instructions.md`；新提示词从后续 LifeKernel 任务开始生效，当前会话不会追溯替换其初始指令。

直接回滚目标是 `jarvis-v6.instructions.md`。如果新层级没有准确表达各区块的关系，则切回 v6，再根据用户确认的结构调整；不得顺带修改正文措辞。
