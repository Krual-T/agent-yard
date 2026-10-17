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
| P2 | 后端只用“统一并发等待、有限重试”概括模型请求控制 | `7182f814`、`f86294de`、`b7fc58b8`；`model_factory/request_control.py`、`model_runtime.py`、`model_transport.py` | 模型请求主题说明 Redis 跨进程并发、限流等待和错误分类；后台任务主题说明阶段恢复与 ES 批量写入；配置主题补入内容安全选项传递 |
| P2 | 后端“统一工作区与交付文件访问”未写出新增接口与阅读方式 | `a018014b`、`feebf40f`；`sessions/workspace/api.py`、`resources.py`、`harness/tools/read.py`、`app/shared/text_lines.py` | 单列回答及引用资源打包、相对路径与授权检查；补充按完整行连续读取文件和知识原文 |
| P2 | 前端 Langfuse 观察能力被并入“开发运行与检查入口” | `ad987278`；`.agents/skills/fayu-team/observe-darpa-agents/` | 单列按应用、会话和时间定位轨迹，查看调用父子关系、输入输出、耗时和 token，并保留分页及采集缺口说明 |
| P2 | 两端评测主题只概括“评分与批次比较” | `ed315966`、`ed6bb130`；前端 `benchmark-evaluation/run-statistics.tsx`、后端 `benchmark_evaluation/metrics.py` | 分别说明完成度、事实质量、证据可核查性、诊断项、引用覆盖、家族等权、待复核和定稿条件 |
| P2 | 前端会话与工具展示被压缩成一个主题 | `7aefaeaa`、`2469195f`、`64528796`、`2a09e92f`、`49c415db` | 分别说明会话组件与阅读状态、工具执行与引用、工作区与文件交付，保留折叠、滚动、窄屏及提示交互 |

文案采用两层无序列表，前端 13 个主题、后端 20 个主题，每个主题下分别说明具体行为与边界，均保留 `【Feat】`。前端标题为“完善 DARPA 知识库、对标协作与评测交互”；后端标题保留知识库、benchmarking、评测体系和异步子智能体，正文明确单列文件组织重构。

## 主题组织

2026-10-17，按本人要求重新分析主题边界。一级主题按能力或职责组织，二级条目各自说明一项行为、机制或限制；提交时间与 worktree 继续作为来源依据。分组以审阅需要为准，主题数量随内容确定。

| 内容 | 当前组织方式 | 审阅重点 |
| --- | --- | --- |
| 前端资料目录与限定范围检索 | 合为“资料目录与范围检索”，目录操作与内容检索分别列点 | 材料如何定位、项目与公告范围如何取交集，保留目录展开与检索范围的区别 |
| 前端应用入口、共享组件与阅读状态 | 合为“应用入口与共享会话界面” | 各应用复用的会话行为，以及历史加载、折叠、滚动和窄屏状态 |
| 前端评测页面、数据与主持 Skill | 合为一个评测主题，分列管理、统计、题集、执行与核查 | 从用例和数据到执行、查看结果的完整流程 |
| 后端知识模块与 Agent 文件组织 | 文件组织集中说明；Agent 定义、应用上下文和会话公开状态分别说明 | 区分代码组织变化、应用配置能力和公开查询行为 |
| 后端模型并发与文档处理恢复 | 模型请求控制单列，阶段恢复、取消清理与文档队列归为后台任务主题 | 模型调用的共享并发限制，以及文档任务的持久化与恢复 |
| 后端稿件检查与连续原文阅读 | 稿件检查单列；连续阅读并入 benchmarking 与调研能力 | 检查结果的范围，以及原文如何持续读取与引用 |
| 后端异步子智能体与输入生命周期 | 分别组织协作消息、唤醒和取消，以及输入版本、编辑、撤回和重试 | 两类状态变化分别核对；前端仍按同一会话界面的交互归组 |
| 两端思考内容与上下文容量 | 分别组织 | 思考字段的传递和显示，以及容量持久化、整理事件和占用计算 |
| 后端评测执行与独立评审 | 合为一个评测主题，分列 API、执行、证据、评分和定稿条件 | 结果如何生成、如何复核，批次比较采用什么口径 |
| 后端数据库迁移与测试治理 | 迁移随配置、文档队列、消息、上下文、评测和助手定义分别说明；测试治理单列 | 功能与其数据变更对应，测试选择与回归范围独立可查 |

分点整理保留覆盖审阅确认的功能、限制及技术标识；未扩大固定提交范围，未重跑业务测试。本轮仅完成 PR 文案的结构与表达调整。

## 首次审阅所需的变化说明

2026-10-17，按本人提出的“旁观者需要看懂到底改了什么”，再次读取开发机上述固定版本及其远程基线的差异。功能主题说明用户或调用方可以进行的操作；结构主题给出原位置、目标位置和职责变化。后端正文将代码目录重组放在业务能力之后。

| 说明对象 | 已核实的变化 | 依据（后端路径相对 `app/modules/`） |
| --- | --- | --- |
| 知识库目录 | 根目录中的 `parsers.py` 迁入 `documents/parsing/`，`search_service.py` 迁入 `retrieval/`；索引、任务等职责分别归组 | `319b7f70...17161a73` 的文件迁移清单及 `knowledge/` 新旧目录 |
| 助手定义与提示词 | 应用角色在 `applications/<app>/assistants/` 中共同维护定义和 Prompt；内置角色位于 `harness/assistants/builtin/<role>/` | `agent/applications/persona/assistant.py` 与新角色目录，旧 `harness/prompts/default/` 与新角色 Prompt |
| 工具文件 | `tools/registrants/sandbox_file_ops.py` 中的文件操作分别进入 `read.py`、`write.py`、`edit.py` | 旧文件内容及新 `agent/harness/tools/` |
| 公开事件转换 | `public_projection/` 更名为 `presentation/`；`EventProjector` 转换公开内容，`sessions/events/dispatcher.py` 保存和分发会话事件 | 两版本文件迁移，`presentation/event_projector.py`、`sessions/events/dispatcher.py` |
| 助手配置与上下文 | `llm_provider + llm_name` 改为 `model_id`；`prompt_path + prompt_appendix_paths` 改为有序 `prompt_paths`；应用新增 `context_builder` 和 `skills_dir` | 两版本 `agent/harness/assistants/base.py`、`agent/applications/contracts.py` |
| 模型重试与后台切换 | 模型错误分类决定是否重试，并结合服务端等待提示与退避；Taskiq 切换检查旧 Celery 队列、worker 和未确认消息 | `knowledge/model_factory/request_control.py`、后端 `app/core/taskiq/cutover.py` |
| 子智能体界面 | 当前工作区显示任务、状态、公开执行过程与结果；正文据此描述可见内容 | 前端固定版本的 `frontend/components/agent-chat/subagent-panel.tsx` |

其余主题同步将抽象动作改为操作和结果说明，包括对标工具用途、运行中输入排队、工具详情按需读取、上下文恢复及服务退出。这里核验的是文案对应的代码事实，未执行业务测试或更改发布状态。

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
