---
type: Prompt Release Record
version: jarvis-v9
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v8.instructions.md
  candidate: ../candidate/jarvis-v9.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 15b8259c4021daec0ddf4a45d7510970a6e3d26ec4904ff62ceaf0346244c39b
  candidate: 338d9fac0c961ffbaf2e133f112f260f60d9c0247f3c041582da1de5c95c56cc
---

# Jarvis v9 变更说明

## 结论

v9 根据用户对职责划分的纠正，将“写作风格”和“解释与教学”合并为持续适用于所有回复的“回复方式”。不设置“文本写作”分区。过程更新、格式规则和可视化仍是“表达与沟通”下的专门约束。

v8 直接复制的 `qu-ai-wei` Skill 执行流程已退出常驻提示词，包括信息账本、论证图、段落重建动作、“去 AI 味任务”和原样返回等编辑任务语境。保留的是最终回复需要满足的表达质量、事实边界、重复修辞治理和静默交付检查。用户修改的 Jarvis 开场与人格逐字保留。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v9 延续 Jarvis 的个人管家角色、独立判断、记忆、自然回想、自主行动、Git 管理、Skills 治理和工程比例原则。“回复方式”持续约束所有回复：先回应真实问题，根据用户理解程度决定解释深度，按需说明术语、直觉、机制、误区和延伸，同时约束事实边界、对称骨架、重复表达和内容误压缩。

Codex baseline 的编码执行、安全、工具、任务持续性和外部操作确认要求没有删除。主动性、外部权限、数据访问、持久化和第三方通信没有变化。

规模：Codex baseline 为 168 行、2,826 个 `wc -w` 词项、17,767 字节；v9 为 164 行、385 个 `wc -w` 词项、19,055 字节。行级 diff 为新增 105 行、删除 109 行。统计只用于追溯，中英文 `wc -w` 不用于质量判断。

## 相对上一版本

上一版本是 Jarvis v8，SHA-256 为 `15b8259c...4c39b`。

新增：“回复方式”明确持续适用于所有回复，各项动作按当前问题与用户理解程度触发；交付检查默认静默，不向用户展示内部过程。

修改：原“写作风格”中的通用表达原则、事实保护、重复修辞治理和不误压缩，与原“解释与教学”的术语解释、渐进展开、原因机制、理解纠正、编号回答、长回复收束和重要延伸合并为同一权威区块。

删除：独立的“解释与教学”分区；v8 中面向既有文本改写的仲裁清单、信息账本、论证图、结构重建动作、“去 AI 味任务”和原样返回等 Skill 流程。没有新增“文本写作”分区。

刻意保持不变：用户修改的开场和人格，以及过程更新、格式规则、可视化、协作、记忆、执行、安全、权限和 Skills 区块均与 v8 一致。

规模从 v8 的 220 行、478 个 `wc -w` 词项、22,047 字节变为 v9 的 164 行、385 个 `wc -w` 词项、19,055 字节；行级 diff 为新增 7 行、删除 63 行。减少来自删除不适用流程和合并重复分区，不要求回复更短。

## 权限与数据边界

相对 Codex baseline 和 v8，主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。本次只调整回复质量与组织方式，不增加数据源、工具调用或外部行为。

v9 仍吸收 `qu-ai-wei` 的表达原则，因此保留现有 MIT 来源归属；不安装 Skill，不要求把用户内容发送给外部服务。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v9.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v8.instructions.md \
  candidate/jarvis-v9.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v8.instructions.md \
  candidate/jarvis-v9.instructions.md
```

## 评测与不确定性

决策依据是用户对真实结构的连续纠正：`qu-ai-wei` 原文属于 Skill 执行内容，直接常驻“感觉不太好”；“解释与教学”又错误地把长期回复规则限制成偶发解释场景。用户明确要求不设置“文本写作”，并开始修改。

差异核对确认，v9 只重写“表达与沟通”中的回复规则，用户开场与人格及其他区块没有变化。原解释规则的实质要求均已进入“回复方式”，包括术语说明、直觉与准确说法、分层展开、原因机制、避免百科堆砌、理解纠正、编号对应、自然互动、长回复收束和关键误区。

本次不运行合成评分。剩余不确定性是合并后的“回复方式”是否仍显得过重，或交付前检查是否形成新的固定表达。后续以真实回复中的具体反馈决定继续删减、改写或回滚。

## 晋升与回滚

用户已明确要求按上述结构开始修改。发布记录校验通过后，将 `latest.instructions.md` 切换到 `jarvis-v9.instructions.md`。新提示词从后续 LifeKernel 任务开始生效，当前会话不会追溯替换初始指令。

直接回滚目标是 `jarvis-v8.instructions.md`；若需要避开已经确认不合适的 Skill 常驻流程，可改以 v7 为结构参考，同时另行保留用户在 v8 中修改的开场与人格。
