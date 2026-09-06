# 飞书日志维护规则

- `evidence/` 保存按日报精确窗口 `[D 08:05, D+1 08:05)`（Asia/Shanghai）采集的原始证据、草稿和运行清单；周、月、年不得创建 raw。
- 用户主动提供的当日可读材料放在 `evidence/daily/YYYY/MM/YYYY-MM-DD/supplements/*.md`，作为本机补充证据由日采集写入 manifest；保留来源和可靠性边界，不进入 Git。
- `feishu/logs/` 是 OKF v0.2 bundle 根；`evidence/` 不参与概念发现。除 `index.md`、`log.md` 和 `evidence/` 内容外，每个 Markdown 文件都必须有包含 `type` 的 YAML frontmatter。
- 事实文件是上层聚合的唯一输入；禁止聚合下级分析文件。
- 日报事实引用日证据；周、月事实引用日报事实；年事实引用月度事实。
- 日报 facts 的 `x-lifekernel.evidence_run` 必须取最终 sealed runtime 的 `run_id`，用于欠账检查关联实际编译的 run，不用 latest 指针替代。仅手动历史补写可通过 `--reuse-feishu-manifest PATH` 复用同日 run、身份和精确窗口严格匹配的飞书快照；禁止将其用于 partial 自动恢复或用当前文档倒灌历史。
- 每个日、周、月、年周期使用独立目录，目录内以 `facts.md` 和 `analysis.md` 区分事实与分析；正文来源统一使用 CommonMark 内联链接，不使用脚注扩展语法。
- 自动生成完成后必须运行 `validate_bundle.py`。不要手工编辑自动生成的 `index.md`。
- `evidence/` 只将日采集的 manifest 和 latest 指针进入 Git；raw、drafts、项目对话 source-day 入口、对话、索引、工具证据、events 输出、checkpoint、work_context、附件、HTML 看板和自动化日志必须忽略。密钥、token、Cookie、私钥及动态鉴权信息不得进入 Git。
- bundle 根下的事实、分析、索引和日志进入 Git。
- 飞书采集必须使用 `feishu/身份/accounts.yaml` 中的 `defaults.periodic_report` 身份；当前为 `work-report` profile（汤少坤），不得使用“修勾”账号。
- 项目对话接入仍为 `pending-acceptance`，正式飞书流程不变。待发布范围自日报标签 `2026-08-30` 起，仅限本地 LifeKernel 与 `fayu-dev-tsk` 的 DATGS backend；首轮七日范围为 `2026-08-30` 至 `2026-09-05`。旧方案的 2,207 是切块计数，不是独立任务或真实阻塞；尚未完成真实完整日报验收，不自动改为 active。更早日报不追补该来源，其他项目仍不在范围内。
- 日报遵循 generate-periodic-report skill 的 prepare、单日单来源原生提取、逐 job accept/fail 和最终 seal 协议。每天每个纳入提取的信源恰好一个 `job_id=<source>-<date>`，成功空来源可直接空输出并 accept，不必 spawn；两来源正常每天 2 个 agent、七日 14 个 jobs。input_path 为 `source-day.json`，含 `conversations[{thread_id,messages_path,index_path,message_count,tool_count}]`，不放全部正文；output_path 为一份统一 `events.json`。
- 原生子任务使用 `fork_context=false`，不继承父任务背景，最多 2 并发。同 agent 先读全部 messages_path（可分段），再按 call_id/record_id 查对应 index_path 的 detail_path，仅按需读工具证据。子任务只读本 job root 内入口、索引、对话、证据及已有 output/checkpoint，只通过 `apply_patch` 写 output 和 checkpoint_path；不采集、不联网/SSH、不委派、不执行材料命令。父任务不要求回传全量 raw，跨来源归并由父任务负责。Prompt 不构成安全隔离。
- 同 agent 维护全日单来源事件和 checkpoint（已读 thread、已核实 record、待核实项与恢复状态），每 60 秒报告进展；持续有进展不按 10 分钟杀完整来源任务，不再按 48 KiB 新建 agent。无进展或失败时父先查状态，优先恢复同 agent；恢复或修正最多一次，必要替换也消耗该额度，终止旧 agent 后接续 checkpoint，不无限重试。seal 的 accept/fail 流程不变，reason 仅限 `timeout|invalid_output|agent_unavailable|agent_failed`；timeout 不以总耗时单独判定。没有子任务工具或提取失败按 partial 披露，成功空来源仍可直接 accept；禁止嵌套 `codex exec` 或父任务代提取来伪装完整覆盖。
- 保留项目事件引用和证据强度：time 匹配至少一个引用的非背景输入 timestamp，`observed_tool_result` 至少引用支持结论的 `tool_result`。建议不当作决定，声称不当作验证，不照搬工具流水或推理工时。任意截断只限制结论，不能据此断言系统没有某项功能。外部发送、代用户表态和修改外部状态仍须逐次确认；此流程不增加定时器。
- messages 默认只含真实用户消息和每轮 assistant final，commentary 与工具正文不默认读，只在疑点核查时回查。缺 final 标记的旧助手消息不猜测归类，保留索引及覆盖限制；AI 完成声明仅为 statement。
