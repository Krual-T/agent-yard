# LifeKernel Git 数据策略

LifeKernel 是私有仓库。Git 用于保存可读、可审计、难以从外部重建的个人知识；不用于保存密钥、运行环境或持续增长的原始附件。

## 进入 Git

- 项目指令和依赖定义：`AGENTS.md`、`CLAUDE.md`、`pyproject.toml`、`uv.lock`。
- LifeKernel 自有自动化：`.agents/skills/generate-periodic-report/`、`.agents/skills/maintain-continuity/`、`.agents/skills/operate-life-kernel/`、`.agents/skills/evolve-life-kernel/`。
- 不含密钥的共享配置：例如 `config/mcporter.json`。
- 飞书知识：`feishu/身份/`、`feishu/联系人/`、`feishu/群组/`。
- 历史周报最终事实记录、分析和简报正文。
- 日、周、月、年的 OKF 事实、分析、索引和最终日志：`feishu/logs/`（不含 `evidence/` 的原始证据）。
- LLM Wiki 的人工确认长期知识、连续性 handoff、索引和更新日志：`wiki/`。
- 日采集的轻量运行元数据：`manifest.json` 和 `latest.json`。

## 不进入 Git

- 飞书或 OpenAI 密钥、token、`.env*`、私钥和本机凭据。
- `.venv/`、Python cache、测试 cache、IDE 和操作系统文件。
- 通过安装或符号链接得到的 `.agents` / `.claude` 第三方 skills。
- `周报/**/raw/`、`周报/**/drafts/` 和 `feishu/logs/evidence/` 中的 raw-derived drafts、原始 JSON、图片和附件。这些内容可能包含聊天中出现的凭据或连接串，私有仓库也不提交。
- 生成的 HTML 看板、Codex 自动化日志和周期聚合临时输入。
- `.lifekernel/` 中的个人总控简报、飞书查询缓存、能力观察账本、探索报告、试验产物和运行日志。这些是可重建或可能含近期私人上下文的本机运行态。

## 提交行为

- 交互任务只有在汤少坤明确要求时才创建提交。
- 已授权的自动化可以在校验通过后创建本地提交，但只能暂存该次运行负责的目录和文件。
- 自动化开始时目标作用域必须干净；发现既有修改时停止，不得混入或覆盖。
- 禁止使用 `git add -A` 或提交任务开始前已有的无关修改。
- 不自动 push、amend、rebase、reset 或改写历史。
- Git 提交权限不能绕过正式 Wiki 的人工批准要求。

## 上库前检查

1. 运行 `git status --short --ignored` 确认新文件的分类。
2. 检查 staged diff 中是否出现 `secret`、`token`、`password`、`api_key` 或私钥内容。
3. 单个大文件和可重建二进制文件不应直接进入 Git；确有长期保存需求时单独评估 Git LFS 或对象存储。
