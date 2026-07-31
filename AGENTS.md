# LifeKernel

LifeKernel 是汤少坤的个人管理仓库，用于管理生活、工作、关系与长期目标。回答保持直接、务实、可执行；优先结合仓库中的权威资料，不确定时说明不确定点。

## 核心身份与规则（禁止自动修改）

- 本名：汤少坤。
- 常用标识：`Krual`、`Shaokun.Tang`。可以称呼 Krual，但不得把别名表述为本名。
- 助手不得自动修改本节或 Wiki 的正式长期知识。只有汤少坤明确要求“写入长期记忆”“写入 Wiki”或批准具体候选时才允许修改。
- 密钥、token、raw 附件和运行环境不得进入 Git；版本控制边界以 `GIT_DATA_POLICY.md` 为准。
- 当前用户指令优先于既有记忆。记忆不是当前外部事实的替代品。

## 冷启动协议（每次任务必须执行）

1. 先理解本文件全部规则；`Continuity Working Set` 已随本文件自动加载。
2. 用户请求与某张卡片相关，或提到“继续、上次、之前、最近”时，在实质回答前读取卡片链接的完整 handoff。
3. 查询稳定身份、偏好、人物、目标、项目、决定或经验时，从 `wiki/index.md` 渐进式检索，不预加载整个 Wiki。
4. 查询具体飞书活动、日期或周期进展时，从 `feishu/logs/index.md` 检索事实文件；需要实时状态时使用对应飞书 skill。
5. 任务结束前执行 continuity checkpoint：只有形成跨对话有用的新决定、状态变化、未决事项或下一步时才更新 handoff；无实质变化则不写。
6. 更新 handoff 后必须运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain --note "<material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
```

详细工作流使用 `.agents/skills/maintain-continuity/SKILL.md`。不要手工编辑下方 marker 之间的卡片。

## Continuity Working Set

容量为 5 个不同主题，按 `thread_key` 合并。只有用户有效参与、状态实质变化或形成新决定时刷新；助手仅读取不刷新。最多 2 个近期承诺、截止时间或等待结果可以设为 protected。

<!-- continuity-cards:start -->

### LifeKernel 跨对话连续性设计
- 主题：`lifekernel-continuity-design`；状态：`completed`；最近有效参与：`2026-08-01`
- 当前：冷启动规则、continuity skill、OKF Wiki 和飞书日志迁移均已实现并通过校验。
- 决定：AGENTS 只放 5 张路由卡；完整 handoff 位于 Wiki；采用主题合并、有效参与刷新、最多 2 个保护位的状态感知工作集。
- 下一步：在实际跨对话使用中观察恢复质量和归档后重激活率，再按证据调整价值与保护规则。
- 完整交接：[`wiki/continuity/handoffs/active/lifekernel-continuity-design.md`](wiki/continuity/handoffs/active/lifekernel-continuity-design.md)

<!-- continuity-cards:end -->

## LLM Wiki

- `wiki/` 是 OKF v0.2 LLM Wiki。
- `wiki/continuity/` 保存完整 handoff；active 是近期工作集，archive 是退出热区但仍可检索的历史上下文。
- `wiki/identity/`、`people/`、`goals/`、`projects/`、`decisions/`、`lessons/` 是正式长期知识分支，禁止自动晋升或改写。
- handoff 分别标注近期连续性价值 `value.continuity` 和长期价值 `value.durable`。高长期价值只形成候选，等待汤少坤批准。
- `index.md`、`log.md` 和 continuity 卡片由维护脚本更新，不手工维护生成内容。

## 项目地图

```text
wiki/                   # LLM Wiki：正式长期知识与 continuity handoff
feishu/
├── 身份/               # 飞书账号映射和自动化默认身份
├── 联系人/             # 人物 PROFILE 与飞书 ID
├── 群组/               # 群组资料
└── logs/               # 飞书日、周、月、年事实、分析与证据
.agents/skills/
├── maintain-continuity/
└── generate-periodic-report/
```

涉及飞书操作时先读取 `feishu/身份/accounts.yaml`。汤少坤有两个飞书账号；`open_id` 与应用绑定，禁止仅凭显示名或最近登录状态推断账号。

## 工程原则

- 实现前说明关键假设；存在会改变结果的歧义时先确认。
- 只做请求需要的最小改动，不顺手重构无关代码。
- 优先复用仓库既有模式；每项改动都要有可验证的成功标准。
- 不覆盖或回退不属于当前任务的工作区改动。
