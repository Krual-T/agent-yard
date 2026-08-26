# LifeKernel Wiki Policy

`wiki/` 是 OKF v0.2 LLM Wiki。它包含正式规范知识和 continuity 近期工作记忆，但两者职责不同。正式 Wiki 保存持续影响未来理解、判断或行动的信息，包括带明确时间边界、会随时间变化的长期状态；目录只承担主归属和导航，不构成封闭本体。

## Branches

- `identity/`：汤少坤的规范身份、别名和稳定身份信息。
- `people/`：跨系统、长期有用的人物知识；飞书 ID 仍以 `feishu/联系人/` 为准。
- `goals/`：长期目标及明确变更。
- `projects/`：跨周期项目背景、边界和稳定状态。
- `decisions/`：重要决定、理由、替代方案和影响。
- `lessons/`：经过验证、可复用的经验。
- `infrastructure/`：个人设备、服务器、网络节点、稳定访问身份和彼此映射；不保存密钥、token 或短期运行状态。
- `continuity/handoffs/active/`：近期工作集的完整 handoff。

以上分支不是闭合列表。出现真实长期知识且现有分支无法自然承载时，可以新增 `organizations/`、`roles/`、`principles/`、`knowledge/`、`playbooks/`、`milestones/` 等分支；不要预建空目录。一个事实只写入一份权威页，其他页面使用内联链接引用。

## Permissions

助手可以自动：

- 创建和更新 active handoff；
- 压缩或删除已经过期、可从 Git 恢复的 handoff；
- 维护 continuity 价值、状态、索引和日志；
- 将汤少坤本人直接、明确陈述或纠正，且跨对话持续有用、没有冲突、未要求仅限当前对话的信息新增或更新到唯一正式 Wiki 页面；
- 为推断、歧义、冲突、稳定性不明或未经核验的第三方客观主张提出正式 Wiki 晋升候选。

助手不可以自动：

- 把未经验证的推断标记为 human-reviewed；
- 因新摘要与旧来源冲突而改写旧证据。
- 保存密钥、token、Cookie、私钥、动态鉴权信息、原始附件或可重放登录会话的材料。

第三方姓名、别名、与汤少坤的关系及汤少坤设定的交互或披露边界可以按本人直接陈述保存。第三方动机、心理、医学结论或未经核验的外部事实只能明确写成“汤少坤表示／理解为”，或等待进一步确认。

直接陈述通过 `sources[].author: human:tang-shaokun` 表达。只有汤少坤审阅页面或明确批准具体候选后，才写 `verified.by: human:tang-shaokun`；来源是本人不等于整页已经人工审阅。

正式页可以使用以下 LifeKernel 时间元数据；出现时必须满足对应约束：

```yaml
x-lifekernel:
  temporal:
    kind: enduring | current | interval | mixed
    valid_from: YYYY-MM-DD
    valid_until: YYYY-MM-DD
    current_as_of: YYYY-MM-DD
```

`current`、`mixed` 必须有 `current_as_of`；`interval` 必须有 `valid_from` 和 `valid_until`。当前关系、岗位、年级和项目状态不因长期保存而永久外推。

## Retrieval

1. 从根或局部 `index.md` 进行渐进式路由，不预加载整个 Wiki。
2. 优先使用正式主题页回答规范知识和带时间边界的长期状态。
3. 使用 active handoff 恢复近期连续性；只有历史过程会改变当前判断时才从 Git 回看已删除 handoff。
4. 需要具体日期和工作事实时下钻到 `feishu/logs/`。
5. 检查 `status`、`verified`、`stale_after` 和 `sources`；过期、废弃或未验证内容要明确说明。

## OKF rules

- 除 `index.md` 和 `log.md` 外，每个 Markdown 文件都要有 YAML frontmatter 和非空 `type`。
- 使用 `generated` 区分作者，使用 `verified` 记录明确的人或过程复核。
- 使用 CommonMark 内联链接关联重要主张，例如 `[来源](conversation://...)` 或 `[来源](relative/path.md)`；链接目标应与对应的 `sources[].resource` 一致。不要使用 `[^id]` 脚注或引用式链接定义。
- `index.md` 和 `log.md` 由维护脚本生成或更新，不手工维护生成区域。
