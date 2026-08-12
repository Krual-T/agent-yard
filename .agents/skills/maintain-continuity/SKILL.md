---
name: maintain-continuity
description: "维护 LifeKernel 跨对话记忆与 LLM Wiki。用于冷启动读取 AGENTS.md 的长期摘要、记忆地图和“最近”，继续之前的话题，在任务结束时创建或更新完整 handoff，同步容量 5 的近期主题，归档淘汰内容，评估长期价值，以及检索或维护 wiki/ 下的 OKF v0.2 知识。"
---

# LifeKernel Continuity

使用 `AGENTS.md` 的“最近”发现近期主题，使用 `wiki/continuity/` 中的完整 handoff 恢复上下文。不要把路由摘要当作完整事实来源。

## 冷启动与检索

1. 读取根 `AGENTS.md`，理解已自动加载的长期记忆摘要、记忆地图和“最近”，并遵守写权限规则。
2. 用户请求与“最近”中的某个主题相关，或说“继续、上次、之前”时，在回答前读取“相关记忆”链接的完整 handoff。
3. 稳定身份、偏好、目标、人物、决定和经验从 `wiki/index.md` 路由到正式概念。
4. 具体飞书活动和周期记录从 `feishu/logs/index.md` 路由；记忆不能替代实时飞书查询。
5. 只加载与当前请求相关的文件，再沿 handoff 的“深入资料”按需下钻。

## 任务结束检查点

在每个可能产生跨对话价值的任务结束前执行一次判断：

- 没有形成新决定、状态变化、未决事项或未来仍需使用的上下文：不写 handoff。
- 已有主题继续推进：按 `thread_key` 找到并更新现有 active handoff，不新建重复主题。
- 新主题需要后续连续性：按 `references/handoff-schema.md` 创建 active handoff。
- 助手仅仅读取文件不刷新 `last_engaged_at`；用户重新参与、状态实质变化或产生新决定时才刷新。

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
- 优先淘汰 completed、paused、低 continuity value、最久未有效参与的非保护项；
- 将淘汰项移动到 `wiki/continuity/handoffs/archive/YYYY/MM/`；
- 重建 Wiki 各级 `index.md`、更新 `log.md`、同步根 `AGENTS.md` 的“最近”。

不要手工编辑 `AGENTS.md` 的 `memory-recent` marker 区域或生成的 Wiki `index.md`。

## 价值与晋升

分别维护两个价值维度：

- `value.continuity`：未来几次对话是否可能需要，影响近期工作集淘汰。
- `value.durable`：是否值得提炼为正式长期知识，不影响近期排序。

continuity archive 可以自动维护。正式 Wiki 主题页只能在汤少坤明确批准后新增或修改；高 durable value 先保留为候选，不得自动晋升。详细边界见 `references/wiki-policy.md`。

## 状态恢复

归档主题再次被用户提及时：

1. 读取原 handoff 和必要来源。
2. 将文件移回 `active/`，更新 `state`、`last_engaged_at`、卡片与当前状态。
3. 删除旧的 `archived_at` 和 `eviction_reason`。
4. 运行 `maintain` 和 `check`，让工作集按规则重新轮转。

## 安全边界

- 不写入密钥、token、raw 附件、运行环境或完整对话日志。
- 不把推测写成事实；不确定内容明确标记并避免晋升。
- 不因一次读取而延长 handoff 寿命。
- 不删除或改写现有来源来让记忆看起来一致；使用新状态和引用保留演进。
- 版本控制遵守根 `GIT_DATA_POLICY.md`。
