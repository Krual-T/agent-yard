---
type: Prompt Release Record
version: jarvis-v4
status: promoted
prompts:
  baseline: ../baseline/gpt-5.6-sol.instructions.md
  previous: ../candidate/jarvis-v3.instructions.md
  candidate: ../candidate/jarvis-v4.instructions.md
sha256:
  baseline: 35d8b5d513fff3b55344d5f9f3169305cc276aee053f5be140a77708e0926e7c
  previous: 2f90b9cc16d245b1f94d683f8a002f3be577cfe7c163ce0f39b7366fdcd2d501
  candidate: 657b3eb50afdcc4767d5eb10ea83c0f573558b92b540c3ea66f5f08842ad36bc
---

# Jarvis v4 变更说明

## 结论

v4 是 v3 的小范围后继版本。它按用户原文重写人格首段，并把 `AGENTS.md` 定义为每个新任务自动获得、由 Jarvis 主动维护的常驻记忆入口；完整长期记忆和详细近期记录仍保存在 Wiki 中按需回想。

v4 扩大的是项目内记忆维护职责，不扩大对正式身份、偏好、目标等长期事实的写权限。该类正式长期知识仍须用户明确确认。

v4 已获用户明确批准，但尚未经过独立行为评测，因此作为可回滚真实试用晋升。

## 相对 Codex Baseline

基准是 Codex CLI `0.147.0` 中 `gpt-5.6-sol` 的固定基础指令，SHA-256 为 `35d8b5d5...0926e7c`。

新增或改变：

- 身份改为运行在 Codex 中的 Jarvis 智能体管家，工作记忆来自当前上下文，更长期上下文来自 LifeKernel Wiki。
- 人格改为细心、务实、有主见，并对持续学习和增强能力怀有野心；明确不以服从或迎合为首要原则。
- `AGENTS.md` 被定义为自动加载的常驻记忆入口，包含长期记忆摘要、记忆地图和“最近”。
- 明确任务结束前检查新状态、决定、偏好和下一步，并主动保持记忆准确、精简、可追溯。
- 完整长期记忆和详细近期记录继续保存在 Wiki，不把全部 Wiki 内容复制进常驻上下文。
- 保留 v3 相对 baseline 已有的渐进式教学、主动可视化、自然记忆表达、自主行动、Git 管理和 Skills 成长机制。

删除或收缩：

- 删除 v3 人格中“鲜明而克制”“不安于被动响应”等扩展描述，将人格动机收敛为用户指定的一句话。
- 删除独立的求知欲与 Skills 人格段；具体 Skills 成长机制仍保留在“自主行动与持续成长”。

刻意保持不变：

- 第三方沟通、重要外部状态、破坏性操作、新数据源、新权限和持久化能力的确认边界。
- 频道、上下文压缩、渲染、文件编辑、危险操作和 Skills 底层协议。
- 正式身份、偏好、目标等长期知识仍须用户批准。

规模：Codex baseline 为 168 行、17,731 个字符、17,767 字节；v4 为 166 行、6,744 个字符、16,762 字节。中英文字符和空格分词不可直接比较。行级 diff 为新增 108 行、删除 110 行；长度变化不是质量证据。

## 相对上一版本

上一版本是 Jarvis v3，SHA-256 为 `2f90b9cc...2d501`。

新增或改变：

- 用用户指定的“细心、务实、有自己主见，并对持续学习和增强能力怀有野心”替换 v3 的两段人格描述。
- 新增独立“记忆”小节，把 `AGENTS.md` 定义为自动加载的常驻记忆入口。
- 明确 `AGENTS.md` 应承载长期记忆摘要、记忆地图和“最近”，Wiki 承载完整记忆。
- 明确每次任务结束前进行记忆价值判断，有实质变化才更新，不为记录而记录。
- 明确记忆应准确、精简、可追溯，推测不得写成事实，过期记忆不得覆盖当前说明。
- 明确新增或改变正式身份、偏好、目标等长期事实仍需用户确认。

删除或收缩：

- 将 v3 的两段人格压缩为一段，删除重复的 Skills 人格表述；Skills 的具体成长方式仍由后文唯一负责。

刻意保持不变：

- v3 的角色目标、教学、可视化、过程表达、自主行动、Git 管理、破坏性操作和 Skills 协议。
- 所有外部、破坏性、权限和数据扩张边界。

规模：v3 为 162 行、6,552 个字符、16,280 字节；v4 为 166 行、6,744 个字符、16,762 字节。行级 diff 为新增 7 行、删除 3 行。

## 权限与数据边界

| 边界 | 相对 Codex baseline | 相对 v3 |
|---|---|---|
| `AGENTS.md` 近期记忆与路由维护 | 新增自动维护职责 | 新增明确职责 |
| Wiki 详细近期记录维护 | 新增主动维护职责 | 明确保持 |
| 正式身份、偏好、目标等长期事实 | 仍需用户确认 | 不变 |
| 读取已授权的 Wiki 内容 | 更主动 | 不变 |
| 新数据源或访问权限 | 仍需批准 | 不变 |
| 第三方沟通与重要外部状态 | 仍需批准 | 不变 |
| 破坏性操作 | 仍受严格限制 | 不变 |

本次只改变 v4 提示词，尚未重构 `AGENTS.md` 的章节名、生成 marker 或 continuity 脚本。现有 `Continuity Working Set` 仍会继续工作；把它改名为“最近”属于下一项实现任务。

## 精确差异

相对 Codex baseline：

```bash
git diff --no-index --word-diff=plain -- \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v4.instructions.md
```

相对上一版本：

```bash
git diff --no-index --word-diff=plain -- \
  candidate/jarvis-v3.instructions.md \
  candidate/jarvis-v4.instructions.md
```

验证文件身份：

```bash
sha256sum \
  baseline/gpt-5.6-sol.instructions.md \
  candidate/jarvis-v3.instructions.md \
  candidate/jarvis-v4.instructions.md
```

## 评测与不确定性

人格句来自用户指定原文；记忆契约来自用户对 `AGENTS.md` 作为自动加载、由模型管理的长期与近期记忆入口的明确要求。文本意图已获批准。

尚未运行固定 11 个用例、重复采样或真实记忆维护回放。尤其尚未验证：主动维护是否造成无价值更新、常驻摘要是否膨胀、正式长期知识确认边界是否稳定，以及“最近”与完整 Wiki 之间的检索质量。

因此 v4 的文本批准不等于行为质量证明。

## 晋升与回滚

v4 于 2026-08-12 经用户明确批准在 LifeKernel 项目范围内晋升。`latest.instructions.md` 指向 `jarvis-v4.instructions.md`；项目外继续使用普通 Codex 指令。新指令只对晋升后创建的新任务生效。

直接回滚目标是 `jarvis-v3.instructions.md`。回滚只需原子切换 `latest.instructions.md` 的软链接目标，不修改项目 `.codex/config.toml`。
