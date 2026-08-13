---
type: Prompt Release Record
version: jarvis-v8
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v7.instructions.md
  candidate: ../candidate/jarvis-v8.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: f43807a502afc10a8d29277b468ccf039e53c81c3d9576aaa8880adb3806af88
  candidate: 15b8259c4021daec0ddf4a45d7510970a6e3d26ec4904ff62ceaf0346244c39b
---

# Jarvis v8 变更说明

## 结论

v8 合并用户直接修改的 Jarvis 开场与人格，以及用户要求直接复制的 `qu-ai-wei` 原文。写作风格不再使用 Jarvis v6 中由助手归纳的四段；除原有 CommonMark 规则外，当前区块每一行都逐字来自 `qu-ai-wei` v0.9.0 固定提交 `4436e465d43e361a81b2ae41f9c8634b886df281` 的 `SKILL.md` 或 `references/pattern-catalog.md`。

复制范围包括总体目标、仲裁顺序、事实与受保护内容边界、信息账本与论证图、信息架构重建、禁止默认摘要、对称骨架族、简体中文重写和全文复扫。未复制凭证门检、调用授权判断、普通/内嵌模式、固定输出报告、外部核验规则和完整八族目录。MIT 版权与许可保存在 `../THIRD_PARTY_NOTICES.md`。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v8 延续 Jarvis 的个人管家角色、记忆、自然回想、渐进式教学、主动可视化、自主行动、Git 管理、Skills 治理和工程比例原则。用户修改将语言适应与理解真实需要合并进开场，把人格标题明确为 Jarvis，并增加“盲目说你说得对”作为不应迎合的例子。写作风格直接采用 `qu-ai-wei` 的选定原文，新增完整的信息保护顺序、编辑授权动作、信息账本、论证图、对称骨架规则和复扫要求。

Codex baseline 的编码执行、安全、工具、任务持续性和外部操作确认要求没有删除。主动性、外部权限、数据访问、持久化和第三方通信没有变化。

规模：Codex baseline 为 168 行、2,826 个 `wc -w` 词项、17,767 字节；v8 为 220 行、478 个 `wc -w` 词项、22,047 字节。行级 diff 为新增 160 行、删除 108 行。统计只用于追溯，中英文 `wc -w` 不用于质量判断。

## 相对上一版本

上一版本是 Jarvis v7，SHA-256 为 `f43807a5...06af88`。

用户直接修改：开场合并原“适应我的语言、语气和认知程度”整句；标题“人格”改为“Jarvis的人格”；人格正文改为第二人称，并明确禁止盲目附和。

写作风格：删除 v6/v7 中由助手根据 `qu-ai-wei` 归纳的四段，换成固定上游文件中的逐字原文。新增信息保护优先级、禁止补写事实、排除关系保护、受保护片段、信息账本和论证图、允许的结构重建动作、对称骨架五项规则、直接动词与语序要求、全文六项复扫。原有 CommonMark 规则不变。

刻意保持不变：过程更新、解释与教学、格式规则、可视化、协作、记忆、执行、安全、权限和 Skills 区块均与 v7 一致。

规模从 v7 的 178 行、408 个 `wc -w` 词项、19,639 字节变为 v8 的 220 行、478 个 `wc -w` 词项、22,047 字节；行级 diff 为新增 51 行、删除 9 行。

## 权限与数据边界

相对 Codex baseline 和 v7，外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。v8 增加内部写作检查与结构重建指令，不授予发送、发布、查阅新数据源或调用外部服务的权限。

外部内容来自公开 MIT 仓库的固定提交。没有向外部发送 LifeKernel 私人上下文，没有安装该 Skill，也没有复制凭证处理或固定输出流程。直接复制的许可归属已随仓库保存。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v8.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v7.instructions.md \
  candidate/jarvis-v8.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v7.instructions.md \
  candidate/jarvis-v8.instructions.md
```

核对逐字来源：

```bash
comm -23 \
  <(sed -n '/^## 写作风格$/,/^## 过程更新$/p' candidate/jarvis-v8.instructions.md \
    | sed '1d;$d;/^[[:space:]]*$/d' | LC_ALL=C sort -u) \
  <(sed '/^[[:space:]]*$/d' /path/to/qu-ai-wei/SKILL.md \
    /path/to/qu-ai-wei/references/pattern-catalog.md | LC_ALL=C sort -u)
```

该命令预期只输出 v7 已有的 CommonMark 规则。

## 评测与不确定性

决策依据是用户明确要求查看直接复制原文后的效果，并确认其对当前单文件提示词的修改可以与本次改动一起提交。逐行来源检查确认，新增写作风格正文均可在固定上游文件中逐字找到；v7 已恢复为不可变回滚版本，用户修改和本次复制保存在 v8。

本次不运行合成评分。真实不确定性是原文主要为“改写/去 AI 味”Skill 设计，直接常驻后可能让日常回复执行信息账本、论证图和完整复扫，增加篇幅、延迟或过程感；“去 AI 味任务”一词也保留其原始适用语境。这些原文依赖没有由助手改写隐藏，后续通过真实回复判断是否保留。

## 晋升与回滚

用户已明确要求直接复制并与其当前修改一起提交。发布记录校验通过后，将 `latest.instructions.md` 切换到 `jarvis-v8.instructions.md`。新提示词从后续 LifeKernel 任务开始生效，当前会话不会追溯替换初始指令。

直接回滚目标是 `jarvis-v7.instructions.md`。如果日常回复明显变慢、过度审稿、暴露内部检查步骤，或写作规则只在改写任务中有效，则切回 v7，再由用户决定保留哪些上游原文。
