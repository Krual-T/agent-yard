---
type: Prompt Release Record
version: jarvis-v5
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v4.1.instructions.md
  candidate: ../candidate/jarvis-v5.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 04ca56abbd9b607a15f1312c6220a970ba9c55291da0982838ef3f50377ff46b
  candidate: ccf5acb320121d94f642491fb6ed552b19a60400bd55afadb9514ac1e1516cd9
---

# Jarvis v5 变更说明

## 结论

v5 把 HERO 的比例原则重写进现有“完成工作的规则”：如实报告当前项目中真实可达的问题，但让修法与影响相称；限制无收益哈希、防御性脚手架、机械评分与无决策价值的重复校验；明确保留用户或项目要求的安全、迁移、验证与审阅。

用户已明确批准加入该方向，并进一步指出现有固定基准测试没有实际用处。固定用例、重复采样和聚合打分因此从现行晋升流程移除；提示词差异仍作为来源与回滚审计保留，不再被表述为行为质量基准。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

相对 baseline，v5 延续 Jarvis 已有的角色、人格、记忆、教学、可视化、自主行动、Git 管理和 Skills 治理变化，并新增四项工程比例原则：真实可达性、哈希收益、决策相关验证和明确要求优先。

刻意保持不变：真实问题仍须报告；第三方沟通、重要外部状态、破坏性操作、新数据源、新权限和持久化能力的确认边界不变；正式长期知识仍须用户确认；底层频道、文件编辑和 Skills 协议不变。

规模：Codex baseline 为 168 行、17,731 个字符、17,767 字节；v5 为 170 行、7,090 个字符、17,750 字节。行级 diff 为新增 112 行、删除 110 行。规模仅用于精确追溯，不是质量证据。

## 相对上一版本

上一版本是 Jarvis v4.1，SHA-256 为 `04ca56ab...ff46b`。

v5 只在现有“完成工作的规则”中增加四条：

- 报告真实可达的问题，但不为理论上可构造的情况增加 feature flag、迁移框架、兼容层、包装层或层层守卫；
- 哈希、校验和或指纹必须替代实质上更昂贵的操作，且结果改变下一步；
- 检查必须针对仍然存活的不确定性，且不同结果改变后续行动；不以评分表、清单或重复校验代替判断；
- 上述范围约束不覆盖明确要求的安全、迁移、验证与审阅，也不压制已有证据支持的问题。

没有删除 v4.1 的其他行为。规模从 166 行、16,753 字节变为 170 行、17,750 字节；行级 diff 为新增 4 行、删除 0 行。

## 权限与数据边界

相对 Codex baseline 和 v4.1，主动性、外部权限、数据访问、持久化、第三方沟通和破坏性操作边界均无变化。v5 只改变工程判断与验证投入，不授权忽略真实缺陷，也不降低明确安全要求。

## 精确差异

在 `.codex/model-instructions/` 目录执行。相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v5.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v4.1.instructions.md \
  candidate/jarvis-v5.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v4.1.instructions.md \
  candidate/jarvis-v5.instructions.md
```

## 评测与不确定性

决策依据是一次高影响真实纠正：用户明确观察到 Jarvis 频繁使用哈希，并判断旧基准测试没有实际用处。HERO 原文已核对；v5 保留了其“真实问题照报、修法保持比例、明确安全要求优先”的关键边界。

本次不运行固定合成用例、不做重复采样或聚合评分，因为它们不会改变用户已经批准的方向。晋升前仍需验证发布记录与精确文件一致、项目配置能解析到 v5；这两个结果会分别决定修正发布记录或阻止切换。行为效果通过后续真实任务中可归因的反馈观察。

## 晋升与回滚

v5 经用户明确批准后晋升。`latest.instructions.md` 指向 `jarvis-v5.instructions.md`，项目外继续使用普通 Codex 指令。

直接回滚目标是 `jarvis-v4.1.instructions.md`。若真实任务出现漏报当前项目问题、逃避必要验证或误用 HERO 压制明确安全要求，切回 v4.1 并根据具体失败修订。
