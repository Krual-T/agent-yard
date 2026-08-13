# LifeKernel Wiki Policy

`wiki/` 是 OKF v0.2 LLM Wiki。它包含正式长期知识和 continuity 情景记忆，但两者权限不同。

## Branches

- `identity/`：汤少坤的规范身份、别名和稳定身份信息。
- `people/`：跨系统、长期有用的人物知识；飞书 ID 仍以 `feishu/联系人/` 为准。
- `goals/`：长期目标及明确变更。
- `projects/`：跨周期项目背景、边界和稳定状态。
- `decisions/`：重要决定、理由、替代方案和影响。
- `lessons/`：经过验证、可复用的经验。
- `infrastructure/`：个人设备、服务器、网络节点、稳定访问身份和彼此映射；不保存密钥、token 或短期运行状态。
- `continuity/handoffs/active/`：近期工作集的完整 handoff。
- `continuity/handoffs/archive/`：退出近期工作集的 handoff，按需检索。

## Permissions

助手可以自动：

- 创建和更新 active handoff；
- 归档淘汰 handoff；
- 维护 continuity 价值、状态、索引和日志；
- 为 durable value 较高的内容提出正式 Wiki 晋升候选。

助手不可以自动：

- 新增、修改或删除 `identity/`、`people/`、`goals/`、`projects/`、`decisions/`、`lessons/`、`infrastructure/` 中的正式知识；
- 把未经验证的推断标记为 human-reviewed；
- 因新摘要与旧来源冲突而改写旧证据。

汤少坤明确说“写入长期记忆”“写入 Wiki”或批准具体候选后，才允许修改正式知识。

## Retrieval

1. 从根或局部 `index.md` 进行渐进式路由，不预加载整个 Wiki。
2. 优先使用正式主题页回答稳定知识。
3. 使用 active handoff 恢复近期连续性，使用 archive 解释历史演进。
4. 需要具体日期和工作事实时下钻到 `feishu/logs/`。
5. 检查 `status`、`verified`、`stale_after` 和 `sources`；过期、废弃或未验证内容要明确说明。

## OKF rules

- 除 `index.md` 和 `log.md` 外，每个 Markdown 文件都要有 YAML frontmatter 和非空 `type`。
- 使用 `generated` 区分作者，使用 `verified` 记录明确的人或过程复核。
- 使用 CommonMark 内联链接关联重要主张，例如 `[来源](conversation://...)` 或 `[来源](relative/path.md)`；链接目标应与对应的 `sources[].resource` 一致。不要使用 `[^id]` 脚注或引用式链接定义。
- `index.md` 和 `log.md` 由维护脚本生成或更新，不手工维护生成区域。
