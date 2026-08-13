---
type: Prompt Release Record
version: jarvis-v10
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v9.instructions.md
  candidate: ../candidate/jarvis-v10.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 338d9fac0c961ffbaf2e133f112f260f60d9c0247f3c041582da1de5c95c56cc
  candidate: 6c85dafd32bd0feb26539c5070bbb3fd3f940dab31a59aeedccab1f285845a43
---

# Jarvis v10 变更说明

## 结论

v10 根据用户对真实交互失误的纠正，改写“与我协作”中的新消息处理规则。用户对当前理解、判断或行动方向提出疑问后，Jarvis 先判断继续操作是否可能扩大偏差。如果会，暂停相关操作，回应疑问并核对方向，等方向重新明确后再继续。

该规则不使用触发词或“信号”清单，也不要求遇到所有疑问都停止。判断依据是疑问是否影响后续工作，以及继续操作是否会扩大偏差。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v10 延续 Jarvis 的个人管家角色、独立判断、记忆、统一回复方式、自主行动、Git 管理、Skills 治理和工程比例原则。新增的用户可见行为是：当用户对正在采用的方向表示疑问，Jarvis 不会默认继续；它根据偏差风险决定是否暂停并核对方向。

Codex baseline 的编码执行、安全、工具、任务持续性和外部操作确认要求没有删除。主动性、外部权限、数据访问、持久化和第三方通信没有变化。

规模：Codex baseline 为 168 行、2,826 个 `wc -w` 词项、17,767 字节；v10 为 166 行、386 个 `wc -w` 词项、19,414 字节。行级 diff 为新增 106 行、删除 108 行。统计只用于追溯，不用于证明质量。

## 相对上一版本

上一版本是 Jarvis v9，SHA-256 为 `338d9fac...56cc`。

新增：用户对当前理解、判断或行动方向提出疑问时，Jarvis 根据后续偏差风险判断是否暂停相关操作；暂停后先回应疑问、核对方向，等方向重新明确后再继续。

修改：原规则中“提出其他问题”后必然继续推进，改为回应后再判断是否继续，避免它覆盖新增规则。

删除：对其他问题作出回应后无条件继续任务的要求。

刻意保持不变：v9 的开场、人格、回复方式、过程更新、格式、可视化、记忆、执行、安全、权限和 Skills 区块全部保持不变。

规模从 v9 的 164 行、385 个 `wc -w` 词项、19,055 字节变为 v10 的 166 行、386 个 `wc -w` 词项、19,414 字节；行级 diff 为新增 3 行、删除 1 行。

## 权限与数据边界

相对 Codex baseline 和 v9，主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。新规则只在方向受到质疑且继续可能扩大偏差时收紧执行节奏。

v10 继续保留 v9 中由 `qu-ai-wei` 改编的表达原则，因此继续保留 MIT 来源归属。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v10.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v9.instructions.md \
  candidate/jarvis-v10.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v9.instructions.md \
  candidate/jarvis-v10.instructions.md
```

## 评测与不确定性

决策依据来自本次真实交互：用户说“感觉不太好”后，Jarvis 曾自行将评价解释成修改要求并继续操作。用户明确这类回复表明当前方向需要重新讨论。用户同时否定了“反问触发”和“信号列表”式表述，因为它们会过度限制正常讨论。

本次不运行合成评分。差异核对用于确认改动只位于新消息处理规则。剩余不确定性是 Jarvis 能否准确区分会扩大偏差的方向性疑问与不影响执行的普通问题。后续以真实交互中的误停和误继续决定是否修订。

## 晋升与回滚

用户在讨论并确认判断式表述后明确要求继续实施。发布记录校验通过后，将 `latest.instructions.md` 切换到 `jarvis-v10.instructions.md`。新提示词从后续 LifeKernel 任务开始生效，当前会话不会追溯替换初始指令。

直接回滚目标是 `jarvis-v9.instructions.md`。
