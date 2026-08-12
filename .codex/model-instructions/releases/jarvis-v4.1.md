---
type: Prompt Release Record
version: jarvis-v4.1
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v4.instructions.md
  candidate: ../candidate/jarvis-v4.1.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 657b3eb50afdcc4767d5eb10ea83c0f573558b92b540c3ea66f5f08842ad36bc
  candidate: 04ca56abbd9b607a15f1312c6220a970ba9c55291da0982838ef3f50377ff46b
---

# Jarvis v4.1 变更说明

## 结论

v4.1 是 v4 的单句措辞收敛。过程更新从“简洁、自然且便于快速浏览”改为“自然且便于快速浏览”，避免“简洁”被机械理解为牺牲必要信息。其他行为、权限和数据边界不变。

该措辞已在 LifeKernel 新任务中实际加载。本记录将此前直接写入 v4 文件的改动拆成独立不可变版本，恢复版本哈希与发布记录的一致性。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline 的角色、人格、记忆、教学、可视化、自主行动、Git 管理和 Skills 治理变化与 v4 相同。v4.1 仅进一步移除过程更新规则中的“简洁”一词，不新增权限或数据访问。

刻意保持不变：第三方沟通、重要外部状态、破坏性操作、新数据源、新权限和持久化能力的确认边界；正式长期知识仍须用户确认；底层频道、文件编辑和 Skills 协议不变。

规模：Codex baseline 为 168 行、17,731 个字符、17,767 字节；v4.1 为 166 行、6,741 个字符、16,753 字节。行级 diff 为新增 108 行、删除 110 行；长度变化不是质量证据。

## 相对上一版本

上一版本是 Jarvis v4，SHA-256 为 `657b3eb5...36bc`。

唯一变化是将“发送简洁、自然且便于快速浏览的进度更新”改为“发送自然且便于快速浏览的进度更新”。目的不是鼓励冗长，而是让过程更新的信息量服从当前任务需要。

没有新增、删除或改变其他行为。规模从 16,762 字节降为 16,753 字节；行数不变，行级 diff 为新增 1 行、删除 1 行。

## 权限与数据边界

相对 Codex baseline 的权限与数据边界和 v4 相同。相对 v4，主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。

## 精确差异

相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v4.1.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v4.instructions.md \
  candidate/jarvis-v4.1.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v4.instructions.md \
  candidate/jarvis-v4.1.instructions.md
```

## 评测与不确定性

该变化来自对过程更新自然度的直接修订，并已在新 LifeKernel 任务中加载。尚未对“简洁”有无进行独立成对行为评测，因此不能声称 v4.1 整体优于 v4；实际效果继续通过真实任务观察。

## 晋升与回滚

v4.1 作为当前实际生效措辞的治理修复晋升。`latest.instructions.md` 指向 `jarvis-v4.1.instructions.md`，项目外继续使用普通 Codex 指令。

直接回滚目标是哈希已恢复一致的 `jarvis-v4.instructions.md`。回滚只需切换软链接目标，不修改项目 `.codex/config.toml`。
