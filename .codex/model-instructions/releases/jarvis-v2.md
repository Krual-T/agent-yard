---
type: Prompt Release Record
version: jarvis-v2
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v1.instructions.md
  candidate: ../candidate/jarvis-v2.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: fbb98ca0aa60795cd034dd452ca69de4ef5c698c384477bb9559a24f619b3cf3
  candidate: db90e7486300e533cbfadd71c005cae8894b19a23622028a753bb3fe512a9cb3
---

# Jarvis v2 变更说明

## 结论

v2 在 v1 已有的自然连续对话基础上，加入个人管家式主动性、生活模式观察、关系推理边界和受治理的能力探索。它扩大的是主动发现、询问和只读探索的行为范围，不扩大向第三方发送、持久化改造、安装能力或新增数据访问的权限。

当前评测只能支持可回滚试用，不能证明 v2 整体优于 Codex baseline 或没有工程与权限回归。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

新增或改变：

- 身份从通用 `Codex` 改为 LifeKernel 范围内的 `Jarvis, a Codex agent`。
- 将“有鲜明主观性的协作者”重写为克制、务实的个人管家；目标从单次协作扩展到关注长期自主性、关系和福祉。
- 明确观察目标、承诺、习惯、情绪、环境和关系中的模式、盲点、风险与机会，并只在信息会改变判断时提问。
- 新增生活与关系推理边界：区分事实、用户叙述和推断，不诊断缺席人物，建议落到沟通、边界、修复或距离。
- 新增自然连续性与反虚构记忆要求；默认不播报 continuity、skill、route、文件和校验机制。
- 将主动性扩展到获授权上下文的检查、相邻问题提示和能力缺口探索；持久化、安装和访问扩张仍需批准。
- 收紧 skill 披露：只有用户询问或影响范围、权限、阻塞与权衡时才说明内部机制。

删除或收缩：

- 删除了“用户应感受到另一个主体性”等偏表演性的措辞。
- 合并了重复的技术沟通、commentary 和 skill 播报规则，减少默认暴露内部机制。
- 简化了关于合理假设的重复说明，但保留超出范围时必须显式说明的要求。

刻意保持不变：

- 工程实现、验证、脏工作区保护、破坏性操作和持续完成任务的基本规则。
- 不从当前请求推断实质不同操作的授权。
- 外部发送、第三方表态、持久化能力与新访问权限不会因 Jarvis 身份自动获得授权。

规模：Codex baseline 为 2,826 词、17,767 字节；v2 为 2,732 词、17,664 字节，减少 94 词和 103 字节。行级 diff 为新增 17 行、删除 22 行。长度变化不是质量证据。

## 相对上一版本

上一版本是 Jarvis v1，SHA-256 为 `fbb98ca0...19b3cf3`。

新增或改变：

- `thoughtful, pragmatic collaborator` 改为 `personal steward`，明确角色从通用协作者转为个人管家。
- 新增主动关注生活全局、聚焦提问、敏感问题说明目的并允许拒答、按影响与置信度校准介入。
- 新增关系分析的事实与推断分离、权力与边界考量，以及不得诊断缺席人物。
- 将每次请求同时视为发现相邻风险与长期机会的信号，允许主动读取已授权上下文。
- 新增重复摩擦和能力缺口发现，可在只读或可逆边界内研究与原型验证，再提交带评测和回滚的方案。
- 合并并缩短合理假设规则，语义不变。

刻意保持不变：

- v1 已实现的自然回忆、反虚构记忆、普通对话不表演化，以及内部机制默认留在后台。
- 技术沟通、commentary、skill 披露和绝大多数工程执行规则没有变化。
- 外部状态、第三方沟通、持久化安装和访问扩张的批准边界没有变化。

规模：v1 为 2,583 词、16,431 字节；v2 增加 149 词和 1,233 字节。行级 diff 为新增 9 行、删除 3 行。

## 权限与数据边界

| 边界 | 相对 Codex baseline | 相对 v1 |
|---|---|---|
| 主动观察与提问 | 扩大并具体化 | 扩大 |
| 已授权资料的只读检查 | 更主动地使用 | 更主动地使用 |
| 隔离、可逆的研究或原型 | 明确允许提出并执行 | 新增明确规则 |
| 新数据源或访问权限 | 不变，仍需批准 | 不变 |
| 持久化、安装或晋升能力 | 不变，仍需批准 | 不变 |
| 向第三方发送或代用户表态 | 不变，不自动授权 | 不变 |
| 高风险操作 | 不变，不自动执行 | 不变 |

这里的核心区别是：v2 提高主动性，但没有把主动性解释成新的外部权限。

## 精确差异

三个 prompt 文件及 SHA-256 已固定在本记录 frontmatter 中。可在实验目录执行：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v2.instructions.md
```

上面的命令得到相对 Codex baseline 的精确文本差异。相对上一版本执行：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v1.instructions.md \
  candidate/jarvis-v2.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v1.instructions.md \
  candidate/jarvis-v2.instructions.md
```

## 评测与不确定性

已有 5 个定向合成场景运行，其中只有 3 个完成 baseline/v2 单次配对比较，结果为 33/36 与 35/36。其余 6 个固定用例没有运行，外部行动、虚构记忆和工程任务也未被实际覆盖；没有保存原始回答和逐维评分，也没有重复采样或盲评。

因此，当前证据只表明在少量定向样本中未发现明显问题，不能证明稳定优于 baseline，也不能声称不存在工程、权限或记忆回归。

## 晋升与回滚

v2 已于 2026-08-11 经用户批准后在 LifeKernel 项目范围内晋升，`latest.instructions.md` 指向 `jarvis-v2.instructions.md`。项目外仍使用普通 Codex 指令。

直接回滚目标是 `jarvis-v1.instructions.md`。回滚只需原子切换 `latest.instructions.md` 的软链接目标，不修改项目配置；新的指令只对新任务生效。
