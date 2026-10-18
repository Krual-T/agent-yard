# LifeKernel 数据放置与 Git 策略

LifeKernel 是私有仓库。数据先按所有者、可重建性、审计价值、体积和凭据风险决定位置，再决定是否进入 Git；“包含私人内容”或“由工具生成”本身都不是排除 Git 的理由。

## 放置判断

| 数据性质 | 位置 | Git |
| --- | --- | --- |
| 小型、持续有用、难以可靠重建、需要跨设备恢复或审计 | 对应业务目录 | 进入 |
| 长期与短期记忆，包括知识、经历、感受、灵感和工作状态 | `wiki/` | 进入 |
| 周期报告的原始证据和中间提取结果 | `feishu/logs/evidence/` | 除轻量 manifest/latest 外不进入 |
| 模块构建产物 | 所属模块的忽略目录，如 `dsh-extensions/.artifacts/` | 不进入 |
| 实验室附件和外部项目材料 | `projects/lab/` 或对应外部事实源 | 不重复进入 |
| 一次性任务工作区 | `tmp/` 或 `mktemp -d` | 不进入，任务结束清理 |
| 可重新安装或计算的缓存 | `${XDG_CACHE_HOME:-$HOME/.cache}/lifekernel/` | 不进入 |
| 机器本地备份副本 | `${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/` | 不作为当前仓库内容进入 |
| 密钥、token、Cookie、私钥和可重放鉴权材料 | 原凭据系统 | 禁止进入 |

`.lifekernel/` 已于 2026 年 9 月 8 日删除，不再作为项目目录或忽略边界。新代码不得重新创建它，也不得把目录名当成生命周期或保密保证；数据必须直接进入上表所列的实际所有者位置。

## 进入 Git

- 项目指令、自动化说明和依赖定义：`AGENTS.md`、`CLAUDE.md`、`AUTOMATIONS.md`、`pyproject.toml`、`uv.lock`。
- LifeKernel 自有自动化与技能：`.agents/skills/periodic-review/`、`.agents/skills/using-wiki/`、`.agents/skills/evolve-life-kernel/`、`.agents/skills/orchestrate-subagents/`、`.agents/skills/write-technical-design/`。
- 飞书与科研技能的 LifeKernel 自有路由及来源说明进入 Git：`.agents/skills/feishu-lark-hub/`、`.agents/skills/research-starter-kit/`。其中 `references/.library/` 与 `references/.upstream/` 是第三方本地副本，继续忽略；Claude 的共用入口通过本地符号链接恢复。
- LifeKernel 自有、profile 无关的 OKF Wiki 检索工具与集成模板：`projects/okf-retrieval/`。该目录虽位于默认忽略的 `projects/` 下，但作为可复用工具代码精确放行；派生索引和部署副本不进入 Git。
- 项目级 Codex 配置、固定上游模型目录与已启用的 Jarvis 提示词资产：`.codex/config.toml`、`.codex/model-catalogs/`、`.codex/model-instructions/`。包括为保持 Jarvis 指令优先级所需的版本化模型兼容覆盖、固定上游 baseline、当前带版本号的提示词、稳定激活软链接、`CHANGELOG.md` 和来源声明；精确旧版本与差异由 Git 历史保存，不含原始回答批量转储。
- 有明确消费者且不含密钥的共享配置，放在消费者所属模块并进入 Git；无消费者的配置直接删除，不为保留目录而保留。
- 可审计且难以从外部精确重建的研究成果进入 `research/`，按研究主题命名，不放入通用 `output/`。
- 项目级技术设计审阅角色：`.codex/agents/technical_design_reviewer.toml`；只保存角色说明与只读设置，不保存运行会话或鉴权信息。
- 飞书知识：`feishu/身份/`、`feishu/联系人/`、`feishu/群组/`。
- 日、周、月、年的 OKF 事实、分析、索引和最终日志：`feishu/logs/`（包括迁入的历史周报最终事实、分析和简报，不含 `evidence/` 的原始证据）。
- Wiki 中以后仍需回想的长期和短期记忆、索引和更新日志：`wiki/`。Wiki 是跨对话记忆的唯一持久存储；`AGENTS.md` 提供记忆入口，通常指向近期相关的短期记忆，移除入口不删除对应 Wiki 页面。汤少坤本人直接、明确、以后仍需回想且无冲突的私人或敏感叙述可以进入当前私有仓库，不要求再次批准文件写入；推断、歧义、冲突和第三方未经核验的客观主张仍需确认。
- 经人工确认的设备与访问资产：设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明；不含任何认证材料或短期运行状态。
- 日采集的轻量运行元数据：`manifest.json` 和 `latest.json`；日复盘 `review/manifest.json` 仅保存状态、证据指针、对话来源与通知回执，可变且进入Git。提要与本人补充正文留在忽略的review目录，正式语义进入报告，不将原始聊天写入manifest。
- 私人收藏库的来源快照、采集 manifest、生成器和目标明确的研究队列：`data/favorites/`。派生索引和可读视图不进入 Git。
- 已确认并已发布的量化改进项及其聚合 JSON 快照：`improvements/items/`、`improvements/snapshots/`。HTML 看板和原始实验材料不进入 Git。

## 不进入 Git

- 临时画图及其 JSON、PNG、SVG、预览图等可重建产物统一放在 `tmp/`；该目录只提交 `.gitignore`，不提交目录内产物。
- 飞书、OpenAI、Tailscale 或 SSH 密钥、token、`.env*`、私钥、密码和本机凭据。
- `.venv/`、Python cache、测试 cache、IDE 和操作系统文件。
- 通过安装或符号链接得到的 `.agents` / `.claude` 第三方 skills。
- 旧 `周报/` 中遗留的 `raw/`、`drafts/`、原始 JSON、图片和附件，以及 `feishu/logs/evidence/` 中的 raw-derived 内容。这些内容可能包含聊天中出现的凭据或连接串，私有仓库也不提交。
- 生成的 HTML 看板、Codex 自动化日志和周期聚合临时输入。
- `.codex/` 中未被显式列入上方清单的本机状态。
- `improvements/evidence/` 中的原始实验材料、历史能力观察和渲染看板；正式决定进入改进项、对应 Prompt/Skill 历史或 Wiki，不把原始对话复制进 Git。
- `tmp/` 中的历史个人总控简报、试验工作区、未批准草稿、验证截图和一次性外部源码副本；这些内容不应成为长期唯一副本。
- Wiki 下由 `wiki-retrieval` 生成的 `.okf/` SQLite 索引、锁文件和临时文件。
- `projects/lab/` 中的实验室项目资料与原始附件，以及 `projects/fayu/` 中用于只读分析的 Fayu 外部项目本地克隆；这些内容保留各自的资料或 Git 事实源，不作为 LifeKernel 仓库内容重复提交。

## 提交行为

- 交互任务形成范围清晰、验证通过的阶段成果时，可以主动创建本地提交；汤少坤明确不希望提交、文件归属不清、校验失败或存在敏感信息风险时不得提交。
- 已授权的自动化可以在校验通过后创建本地提交，但只能暂存该次运行负责的目录和文件。
- 自动化开始时目标作用域必须干净；发现既有修改时停止，不得混入或覆盖。
- 交互任务和自动化都必须按明确路径暂存；禁止使用 `git add -A` 或提交任务开始前已有的无关修改。
- 不自动 push、amend、rebase、reset 或改写历史。
- Git 提交权限不能绕过正式 Wiki 的来源、冲突、日期、复核和禁入数据边界；Agent 推断、歧义内容和未经核验的第三方客观主张不得借自动提交写成稳定事实，可按合同保留为 `status: draft` 或在正文中明确主体归因。

## 上库前检查

1. 运行 `git status --short --ignored` 确认新文件的分类。
2. 检查 staged diff 中是否出现 `secret`、`token`、`password`、`api_key` 或私钥内容。
3. 单个大文件和可重建二进制文件不应直接进入 Git；确有长期保存需求时单独评估 Git LFS 或对象存储。
