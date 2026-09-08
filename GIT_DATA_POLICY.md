# LifeKernel Git 数据策略

LifeKernel 是私有仓库。Git 用于保存可读、可审计、难以从外部重建的个人知识；不用于保存密钥、运行环境或持续增长的原始附件。

## 进入 Git

- 项目指令、自动化说明和依赖定义：`AGENTS.md`、`CLAUDE.md`、`AUTOMATIONS.md`、`pyproject.toml`、`uv.lock`。
- LifeKernel 自有自动化与技能：`.agents/skills/generate-periodic-report/`、`.agents/skills/maintain-continuity/`、`.agents/skills/evolve-life-kernel/`、`.agents/skills/orchestrate-subagents/`、`.agents/skills/write-technical-design/`。
- LifeKernel 自有、profile 无关的 OKF Wiki 检索工具与集成模板：`projects/okf-retrieval/`。该目录虽位于默认忽略的 `projects/` 下，但作为可复用工具代码精确放行；派生索引和部署副本不进入 Git。
- 项目级 Codex 配置、固定上游模型目录与已启用的 Jarvis 提示词资产：`.codex/config.toml`、`.codex/model-catalogs/`、`.codex/model-instructions/`。包括为保持 Jarvis 指令优先级所需的版本化模型兼容覆盖、固定上游 baseline、当前带版本号的提示词、稳定激活软链接、`CHANGELOG.md` 和来源声明；精确旧版本与差异由 Git 历史保存，不含原始回答批量转储。
- 不含密钥的共享配置：例如 `config/mcporter.json`。
- 项目级技术设计审阅角色：`.codex/agents/technical_design_reviewer.toml`；只保存角色说明与只读设置，不保存运行会话或鉴权信息。
- 飞书知识：`feishu/身份/`、`feishu/联系人/`、`feishu/群组/`。
- 日、周、月、年的 OKF 事实、分析、索引和最终日志：`feishu/logs/`（包括迁入的历史周报最终事实、分析和简报，不含 `evidence/` 的原始证据）。
- LLM Wiki 中持续影响未来理解、判断或行动的规范知识、Continuity Handoff、索引和更新日志：`wiki/`。Wiki 是跨对话记忆的唯一持久 backing store；`AGENTS.md` 的“最近”只是容量 5 的路径热缓存，缓存溢出不得删除对应 Wiki 页面。汤少坤本人直接、明确、持续有用且无冲突的私人或敏感叙述可以进入当前私有仓库，不要求再次批准文件写入；推断、歧义、冲突和第三方未经核验的客观主张仍需确认。
- 经人工确认的设备与访问资产：设备身份、用途、稳定主机名、网络地址、SSH 别名、登录用户名和认证方式说明；不含任何认证材料或短期运行状态。
- 日采集的轻量运行元数据：`manifest.json` 和 `latest.json`。

## 不进入 Git

- 临时画图及其 JSON、PNG、SVG、预览图等可重建产物统一放在 `tmp/`；该目录只提交 `.gitignore`，不提交目录内产物。
- 飞书、OpenAI、Tailscale 或 SSH 密钥、token、`.env*`、私钥、密码和本机凭据。
- `.venv/`、Python cache、测试 cache、IDE 和操作系统文件。
- 通过安装或符号链接得到的 `.agents` / `.claude` 第三方 skills。
- 旧 `周报/` 中遗留的 `raw/`、`drafts/`、原始 JSON、图片和附件，以及 `feishu/logs/evidence/` 中的 raw-derived 内容。这些内容可能包含聊天中出现的凭据或连接串，私有仓库也不提交。
- 生成的 HTML 看板、Codex 自动化日志和周期聚合临时输入。
- `.codex/` 中未被显式列入上方清单的本机状态。
- `.lifekernel/` 中的历史个人总控简报、飞书查询缓存、量化改进项与聚合快照、历史能力观察和探索报告、未批准的提示词草稿、试验运行结果及运行日志。这些是可重建或可能含近期私人上下文的本机运行态；提示词变更获批后，直接以新的现行版本文件、Changelog 条目和 Git 提交进入 `.codex/model-instructions/`。
- Wiki 下由 `okf-retrieval` 生成的 `.okf/` SQLite 索引、锁文件和临时文件。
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
