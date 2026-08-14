# 飞书日志维护规则

- `evidence/` 只保存按自然日采集的原始证据、草稿和运行清单；周、月、年不得创建 raw。
- 用户主动提供的当日可读材料放在 `evidence/daily/YYYY/MM/YYYY-MM-DD/supplements/*.md`，作为本机补充证据由日采集写入 manifest；保留来源和可靠性边界，不进入 Git。
- `feishu/logs/` 是 OKF v0.2 bundle 根；`evidence/` 不参与概念发现。除 `index.md`、`log.md` 和 `evidence/` 内容外，每个 Markdown 文件都必须有包含 `type` 的 YAML frontmatter。
- 事实文件是上层聚合的唯一输入；禁止聚合下级分析文件。
- 日报事实引用日证据；周、月事实引用日报事实；年事实引用月度事实。
- 每个日、周、月、年周期使用独立目录，目录内以 `facts.md` 和 `analysis.md` 区分事实与分析；正文来源统一使用 CommonMark 内联链接，不使用脚注扩展语法。
- 自动生成完成后必须运行 `validate_bundle.py`。不要手工编辑自动生成的 `index.md`。
- `evidence/` 只将日采集的 manifest 和 latest 指针进入 Git；raw、drafts、附件、HTML 看板和自动化日志必须忽略。
- bundle 根下的事实、分析、索引和日志进入 Git。
- 飞书采集必须使用 `feishu/身份/accounts.yaml` 中的 `defaults.periodic_report` 身份；当前为 `work-report` profile（汤少坤），不得使用“修勾”账号。
