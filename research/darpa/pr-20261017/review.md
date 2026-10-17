# DARPA PR 内容覆盖审阅

2026-10-17。按本人“review 看看有没有缺漏”的要求，核对两份 PR 文案与开发机完整提交清单、净差异文件清单、业务分支、工作树及 stash，并实读疑似遗漏模块。审阅对象为变更说明的完整性；本次没有重新执行功能测试，也没有修改 DARPA 代码。

## 审阅范围

开发主机为 `fayu-dev-tsk`。工作树根目录为 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack`，后端独立仓库为其下 `darpa_backend`。两仓库分支均为 `user/tangshaokun/20261017_feat_darpa_platform`。

| 仓库 | 重新 fetch 后的远程 main | 本次审阅 HEAD | 历史提交 | 净差异文件 |
| --- | --- | --- | ---: | ---: |
| fullstack | `b881c4d4` | `4e52c12e` | 102 | 157 |
| backend | `319b7f70` | `17161a73` | 171 | 768 |

两仓库 `develop` 与上述 HEAD 相同。范围仍包含 9 月 25 日起尚未进入远程的改动；不能仅从 10 月 12 日筛选。全部历史提交清单和 925 项净差异文件清单用于确定主题；代码实读集中在遗漏项、功能边界和版本关系，不能据此宣称 925 个文件均经过逐行正确性审查。

## 发现与补充

P1 表示会影响审阅人理解能力范围的遗漏；P2 表示已有概括，但独立行为或边界需要展开。表中路径相对各自仓库根目录。

| 级别 | 文案位置与发现 | 代码依据 | 已补充的表达 |
| --- | --- | --- | --- |
| P1 | 前端“主子智能体协作”没有说明问询界面改造 | `09cc3480`、`91eaa7ae`、`9094c008`；`frontend/components/agent-chat/clarification-card.tsx`、`frontend/hooks/use-clarification.ts`、`conversation-input.tsx` | 单列多题问询、逐题自定义回答、回答进度、统一提交和问询接管输入区域 |
| P1 | 后端未说明稿件辅助检查能力 | `5115bd24`；`app/modules/agent/harness/manuscript.py`、`tools/check_manuscript.py` | 可见字符统计，以及带行列位置的标点、符号串列和图表题注疑点；该工具提供检查提示，不自动核查事实 |
| P1 | 后端“Agent 应用与共享能力”掩盖了应用与助手组织变化 | `1b44f390`、`a018014b`、`291eaa63`、`a31d4a31`、`d882485b`、`b67e56a4` 及其合入版本；`applications/contracts.py`、`harness/assistants/`、`harness/runtime_context/` | 单列助手 definition/Prompt、`model_id`、有顺序的 `prompt_paths`、应用 ContextBuilder、专属 Skill 目录、注册角色及按工具名称组织代码 |
| P2 | 前端“知识库配置与资料导航”把目录搜索与内容检索合并 | `31e04751`、`928468d6`；`frontend/components/knowledge/knowledge-bases-manager.tsx` | 分别说明目录和内容检索；项目、公告同时选择取交集，目录展开不改变检索范围，处理配置只读 |
| P2 | 后端“文档处理与恢复”没有呈现表格解析的实际范围 | `d04d9285`、`1ca27b12`、`507a4f7e`；`documents/parsing/providers/`、`docs/office-document-conversion.md` | 单列 Office 转换、内嵌和矢量图片、原生表格读取、公式与预填模板处理、资源预算；明确 XLS 公式缓存限制 |
| P2 | 后端只用“统一并发等待、有限重试”概括模型请求控制 | `7182f814`、`f86294de`、`b7fc58b8`；`model_factory/request_control.py`、`model_runtime.py`、`model_transport.py` | 单列 Redis 跨进程并发和限流等待、错误分类、阶段恢复、ES 批量写入；配置主题补入内容安全选项传递 |
| P2 | 后端“统一工作区与交付文件访问”未写出新增接口与阅读方式 | `a018014b`、`feebf40f`；`sessions/workspace/api.py`、`resources.py`、`harness/tools/read.py`、`app/shared/text_lines.py` | 单列回答及引用资源打包、相对路径与授权检查；补充按完整行连续读取文件和知识原文 |
| P2 | 前端 Langfuse 观察能力被并入“开发运行与检查入口” | `ad987278`；`.agents/skills/fayu-team/observe-darpa-agents/` | 单列按应用、会话和时间定位轨迹，查看调用父子关系、输入输出、耗时和 token，并保留分页及采集缺口说明 |
| P2 | 两端评测主题只概括“评分与批次比较” | `ed315966`、`ed6bb130`；前端 `benchmark-evaluation/run-statistics.tsx`、后端 `benchmark_evaluation/metrics.py` | 分别说明完成度、事实质量、证据可核查性、诊断项、引用覆盖、家族等权、待复核和定稿条件 |
| P2 | 前端会话与工具展示被压缩成一个主题 | `7aefaeaa`、`2469195f`、`64528796`、`2a09e92f`、`49c415db` | 分别说明会话组件与阅读状态、工具执行与引用、工作区与文件交付，保留折叠、滚动、窄屏及提示交互 |

文案已更新为前端 15 个主题、后端 20 个主题，均保留 `【Feat】`。前端标题为“完善 DARPA 知识库、对标协作与评测交互”；后端标题保留知识库、benchmarking、评测体系和异步子智能体，正文明确单列文件组织重构。

## 未合入引用与保留现场

- 后端 `dev/presentation-naming-20261013` 的 `3cd96605` 不在当前 HEAD 的祖先链中。其 `presentation` 目录、事件分发目录及公开 Cell/Turn repository 与已合入的 `a018014b` 对比无差异；后续版本继续保留 `EventProjector`、`PublicStateWriter`、`append_to_stream` 等命名。本次把这项重构写进摘要，未重复合并该分支。
- 前端 `stash@{0}` 包含 8 个工具展示及测试文件；当前版本已经具备其 SourceReference、组摘要等主要能力，且包含后续执行对象和回归改动。该 stash 仍保留，未直接应用。
- 后端 `stash@{0}` 包含 3 个 Prompt/Skill 文件；`575e046a` 已包含当前主助手的需求澄清和能力边界说明，原 `evidence-research` 已在当前版本演进为 `research`。旧 stash 仍保留。
- `context-usage-work` 仍有前后端未提交内容；后端 `.test-impact/` 下还保留上下文、知识说明及技术项目分析的实验修改。这些目录对应的主要主题已在 PR 中体现，未提交文本本身不属于本次发布范围。本次未逐行证明所有实验残留与当前版本等价，也未把它们自动纳入。
- `conversion-cleanup`、`test-policy-20261014` 的额外 HEAD 为治理测试使用的最小 `baseline` 历史。独立 `delivery-methods.9HvET8` 的额外记录见 [README 的 worktree 检查](README.md#worktree-范围检查)。
- 前端主工作区 `.vscode/settings.json` 的原有未提交修改保持原状。

在本次核对范围内，已确认的缺漏集中在文案：问询、稿件检查等能力已在待提代码中。对未提交实验的未决状态保留上述边界，不把“分支主题已覆盖”扩展成“所有本地文件均已纳入”。

## 发布与验证状态

后端报告 `.test-impact/reports/current.json` 的 `unknowns` 长度实读为 **18**。前端上次验证仍为 95 项通过、5 项失败。这里只修订文案及审阅记录；未再次推送、创建 PR、构建或重启服务。此前飞书消息对应审阅前文案，本次修订稿尚未补发。

完整标题和正文见 [前端文案](fullstack.md)、[后端文案](backend.md)；其功能描述以代码范围为依据，验证与发布结果以 [准备记录](README.md#本次检查与发布状态) 为准。
