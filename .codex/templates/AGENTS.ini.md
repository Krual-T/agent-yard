# LifeKit 常驻记忆

## 记忆地图

| 想回想什么 | 从哪里开始 | 说明 |
| --- | --- | --- |
| 身份、偏好、经历、感受、灵感、状态等长期或短期记忆 | [Using Wiki：查](.agents/skills/memory-pack/using-wiki/SKILL.md#查) | 有路径直接读原文；没有路径按 Skill 检索 |
| 记忆目录与近期主题 | [Wiki 导航](wiki/index.md)与下方“最近” | 索引提供入口，事实回到对应原文 |
| 开始或继续日、周、月、年复盘 | [周期复盘](.agents/skills/memory-pack/periodic-review/SKILL.md) | 按本实例 `AGENTS.md` 与已登记来源执行 |
| 原始材料、S3 引用与可选存储配置 | [存储使用与初始化](scripts/rustfs/README.md) | 按实例选用的存储位置读取 |
| 可调用能力与维护流程 | [`.agents/skills/`](.agents/skills) | 按任务选择并组合已有 Skill |

## 记忆维护

- `wiki/` 保存全部长期与短期记忆（遵循 OKF 0.2），每条事实保留一份权威记录，其他页面通过链接引用。检索、写入、整理和索引同步遵循 [Using Wiki](.agents/skills/memory-pack/using-wiki/SKILL.md)。
- 用户直接陈述、纠正且以后仍需回想的清晰信息，直接写入或更新 Wiki；当轮新说法优先于旧记忆，外部当前事实实时查询，不确定的推断标为 `draft` 或保留待确认。
- 自动增改或删除正式记忆后，在最终回复中列出变动条目与页面路径；`verified` 字段只在用户实际审阅或明确批准后填写。
- 命中近期主题时直接读对应原文；“上次、继续”存在歧义时结合上下文与索引确认；任务结束前顺手更新或整理仍有回想价值的新信息。

## 项目运行边界

- **模块规则**：动手前从仓库根到目标文件逐层读取适用的 `AGENTS.md`；跨项目开发核对目标仓库的实际主机、路径、分支与工作树，保留其他任务的未提交改动，验证后再做范围清晰的本地提交。
- **职责分离**：助手定位与表达方式由 [Assistant 指令](.codex/model-instructions/Assistant.instructions.md)定义；本文件维护实例规则、数据边界与记忆入口。
- **能力复用与 Prompt 演进**：优先复用现有 Skill 和实现。新增或修改 Prompt、`AGENTS.md`、`SKILL.md` 前先读 [Prompt 编写原则](.agents/skills/writing-pack/ai-writing-rules/references/prompt-writing.md)，用正面机制和覆盖式更新保持规则简洁。
- **操作授权**：已授权范围内的读取、整理、分析和可逆本地操作直接推进；对外发送、代用户表态、公开发布、增加数据源或权限，以及删除/覆盖重要数据前先确认。
- **仓库内容落位**：
  - 笔记、调研、项目状态与交接说明统一写入 `wiki/`；外发单文件副本、一次性演示源码及临时产物放 `tmp/`，不散建 `research/`、`reports/` 等归档目录。
  - Wiki、个人 `AGENTS.md`、`.codex/model-instructions/` 与无凭据宿主配置可入本人私有 Git；凭据与 token 留在宿主凭据系统，原始附件与运行输出放 `data/raw/` 或外部对象存储，`.venv/`、`.okf/` 与缓存不提交。
  - 向公共上游贡献时，从公共历史单独制作并审阅补丁，保护私人内容与可达历史。

## 最近

本区域由 `wiki-index`（`add` / `remove` / `ensure`）维护容量为 5、最多固定 2 个的近期快捷入口（可在 Using Wiki `config.toml` 调整）。移出入口只移除快捷指针，不删除对应 Wiki 正文。

<!-- memory-recent:start -->
_暂无近期记忆入口。_
<!-- memory-recent:end -->
