---
name: maintain-continuity
description: "维护 LifeKernel 跨对话记忆与 LLM Wiki。用于冷启动读取 AGENTS.md 的长期摘要、记忆地图和“最近”，继续之前的话题，在任务结束时创建或更新完整 handoff，同步容量 5 的近期主题，删除过期内容，评估长期价值，以及检索或维护 wiki/ 下的 OKF v0.2 知识。"
---

# LifeKernel Continuity

使用 `AGENTS.md` 的“最近”发现近期主题，使用 `wiki/continuity/` 中的完整 handoff 恢复上下文。不要把路由摘要当作完整事实来源。

## 冷启动与检索

1. 读取根 `AGENTS.md`，理解已自动加载的长期记忆摘要、记忆地图和“最近”，并遵守写权限规则。
2. 用户请求与“最近”中的某个主题相关，或说“继续、上次、之前”时，在回答前读取“相关记忆”链接的完整 handoff。
3. 问题涉及稳定身份、偏好、目标、人物、项目、决定、经验、基础设施或近期主题，且准确文件尚未确定时，先使用 [Wiki 检索运行层](references/wiki-retrieval.md) 查询候选；已有准确路径或文件已加载时不重复查询。
4. 检索返回的 L0/L1 只用于路由。形成重要事实判断前读取候选的 L2 原文，检查 `status`、`verified`、`stale_after` 和 `sources`。
5. 检索失败时回退到 `wiki/index.md`、`rg` 和直接读取，并如实说明影响；不得继续使用已标记为不新鲜的派生索引。
6. 具体飞书活动和周期记录从 `feishu/logs/index.md` 路由；记忆不能替代实时飞书查询。
7. 只加载与当前请求相关的文件，再沿 handoff 的“深入资料”按需下钻。

## 任务结束检查点

在每个可能产生跨对话价值的任务结束前执行一次判断：

- 没有形成新决定、状态变化、未决事项或未来仍需使用的上下文：不写 handoff。
- 先判断是否形成符合正式 Wiki 合同的长期知识。汤少坤本人直接、明确陈述或纠正，且跨对话持续有用、无冲突、未要求仅限当前对话的信息，先查询唯一权威页并 upsert；推断、冲突或稳定性不明的内容留为 `promotion.status: pending`。
- 已有主题继续推进：按 `thread_key` 找到并更新现有 active handoff，不新建重复主题。
- 新主题需要后续连续性：按 `references/handoff-schema.md` 创建 active handoff。
- 助手仅仅读取文件不刷新 `last_engaged_at`；用户重新参与、状态实质变化或产生新决定时才刷新。
- 更新现有 handoff 时重写“当前状态、未决事项、下一步”，删除已解决、被替代或已不影响行动的旧状态；不要只在正文末尾追加新进展。
- `completed` 只作为任务刚完成、尚需交接或确认的短暂状态；确认没有后续价值后直接删除 handoff，历史由 Git 恢复。
- 自动新增、更正或删除正式长期知识后，在最终回复中逐条展示具体主张与对应页面；普通索引和摘要同步不播报。

完整 handoff 必须能够独立交给冷启动 Agent，并说明前因、用户意图、演进、决定、现状、未决事项、下一步和深入资料。

编辑完成后运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain \
  --note "Updated <thread-key> after <material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
```

`maintain` 确定性地完成：

- 校验 handoff 结构和主题唯一性；
- 保持最多 5 个 active handoff、最多 2 个 protected handoff；
- 只从非保护且 `promotion.status: resolved` 的 handoff 中，优先淘汰 completed、paused、低 continuity value、最久未有效参与的项目；
- `promotion.status: pending` 表示仍有长期候选未处理，容量不足时阻断维护并列出具体主题，不得静默删除；
- 从工作树删除淘汰项；需要历史时从 Git 提交记录恢复；
- 重建 Wiki 各级 `index.md`、更新 `log.md`、同步根 `AGENTS.md` 的“最近”。

不要手工编辑 `AGENTS.md` 的 `memory-recent` marker 区域或生成的 Wiki `index.md`。

## 价值与晋升

分别维护两个价值维度和一个晋升状态：

- `value.continuity`：未来几次对话是否可能需要，影响近期工作集淘汰。
- `value.durable`：是否值得提炼为正式长期知识，不直接影响近期排序或阻止淘汰。
- `promotion.status`：`pending` 表示仍有未处理长期候选，`resolved` 表示长期内容已经由正式页承接或确认无需晋升。

过期且 promotion 已解决的 continuity 可以自动删除。正式 Wiki 采用开放、条件自动写入合同；详细准入、来源、时间和禁入边界见 `references/wiki-policy.md`。

## 历史恢复

已删除主题再次被用户提及时：

1. 先从正式 Wiki、项目文件和外部权威来源恢复当前事实。
2. 只有历史过程确实影响判断时，才用 Git 查找已删除 handoff；不要默认把旧状态重新带回当前上下文。
3. 主题重新产生后续连续性时，在 `active/` 创建一份以当前事实为准的新 handoff。
4. 运行 `maintain` 和 `check`。

## 安全边界

- 不写入密钥、token、raw 附件、运行环境或完整对话日志。
- 不把推测写成事实；不确定内容明确标记并避免晋升。
- 不因一次读取而延长 handoff 寿命。
- 不删除或改写权威来源来让记忆看起来一致；handoff 本身不是证据档案，可以随当前行动价值压缩或删除。
- 版本控制遵守根 `GIT_DATA_POLICY.md`。
