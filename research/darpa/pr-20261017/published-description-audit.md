# DARPA 已发布 PR 表述复核

2026-10-17，Asia/Shanghai。核对云效当前标题、完整正文、远程分支、提交清单、净文件差异及相关实现。

| 对象 | 前端 PR #11 | 后端 PR #32 |
| --- | --- | --- |
| 云效 | [darpa_fullstack #11](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11) | [darpa_backend #32](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32) |
| 目标 main | `b881c4d414611c570cdf61b75c7577442db6c650` | `319b7f70f2a8b395d84ab16a784d1bb9560bd3ab` |
| PR HEAD | `4f8bd86cb28bec20a83e19d33f64ecc20e4d013b` | `6d55497de2d10e01be00fbad44d335503ce78769` |
| 净差异 | 162 个文件 | 770 个文件 |
| 状态 | `TO_BE_MERGED` | `TO_BE_MERGED` |

审核主机为 `fayu-dev-tsk`；读取 `/home/tsk/projects/darpa_fullstack` 及其独立后端仓库，并在 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend` 执行配置校验复现。两份 PR 分支均为 `user/tangshaokun/20261017_feat_darpa_platform`。云效标题与正文逐字比较，均与本目录的 `fullstack.md`、`backend.md` 一致。

现有主题已覆盖共享会话、异步协作、知识库、评测、服务与工程维护。以下发现集中在升级条件、产品使用边界和验证表述。P1 表示会影响升级或配套发布决策，P2 表示需要补全或修正的说明。

## 1. P1：旧助手 ID 的历史数据兼容条件缺失

位置：后端文案第 30 行“既有应用迁移”，以及第 38 行“停止与重新进入会话”。正文说明新标识和新记录默认值，但没有说明旧会话的升级条件。

当前 PR 将 `AgentSessionConfig.assistant_id` 从 `default`、`persona` 等旧枚举改为 `test/default`、`persona/default`、`benchmarking/default`。持久化读取仍直接调用 `AgentSessionConfig.model_validate(model.config or {})`；新前端按新 ID 请求会话列表。附带 SQL 只有 `ALTER COLUMN ... SET DEFAULT`，不会更新已存储的列值、JSON 配置或运行恢复配置。

如果目标环境仍保存旧 ID，新的列表筛选会隐藏这些会话；直接读取含旧 ID 的配置会校验失败，继续执行也会受影响。此次在 PR 后端工作树调用真实 `AgentSessionConfig.model_validate({"assistant_id": "default"})`，得到 `ValidationError: literal_error`。没有读取目标业务数据库，因此未判定实际受影响会话数量。

代码依据：

- `/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/sessions/common.py:92`。
- `/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/sessions/repositories/agent_session_thread_repository.py:91`、`:429`、`:499`。
- `/home/tsk/projects/darpa_fullstack/darpa_backend/migrations/2026-10-14_update_agent_assistant_default.sql:1`。
- `/home/tsk/projects/darpa_fullstack/frontend/lib/agent/api.ts:96`。

建议补充：“助手标识变更涉及历史会话。升级前需核查并迁移存量助手标识、会话配置及可恢复运行记录，验证旧会话仍能查询和继续执行；当前附带 SQL 仅调整新记录默认值。”只有完成相应实现与验证后，才能将这项改为已完成的迁移描述。

### 与正在进行的应用选择任务的关系

用户提供了任务 `01a1478e-531e-7d91-8451-8c5dcee1664b`。本轮通过 `read_thread` 读取当前进展，并实读其工作树中的迁移与测试。该任务在 `fayu-dev-tsk` 的 `/home/tsk/projects/worktrees/darpa/assistant-display-name/darpa_fullstack`、`dev/assistant-display-name` 分支处理 `test → general`、后端应用／助手目录和 `/agent` 二级菜单。读取时前端已提交 `7a820e6e`，后端正在执行提交门禁，成果尚未包含在上表 PR HEAD 中。

其 `/home/tsk/projects/worktrees/darpa/assistant-display-name/darpa_fullstack/darpa_backend/alembic/versions/20261017_0057_general_application.py` 对 `test/default`、`test/researcher` 进行前缀转换，并更新会话列、JSON 配置、运行配置及 checkpoint 元数据。当前实现和测试未覆盖更早的无前缀 `default`、`persona`。因此，“已有任务处理改名”和“当前 PR 的旧 ID 升级条件已解决”需要分别判断。后续应以实际进入 PR 的最终版本重新核查，避免将尚未发布的 `general` 和二级菜单写成当前 PR 已有能力。

## 2. P1：知识文件存储位置变化需要升级说明

位置：后端文案第 51 行只说明“原件与解析资源共用存储根目录”。

代码新增 `KNOWLEDGE_ROOT_PATH`，知识存储从 `DATA_ROOT_PATH / knowledge_objects` 改为 `KNOWLEDGE_ROOT_PATH / objects`。全部使用默认值时，目录由 `data_base/knowledge_objects` 变为 `data/knowledge/objects`。原件和解析资源的 HTTP 访问使用新根目录。

使用本地对象存储、已有文件仍在旧目录且配置未同步的部署，会在升级后读取不到原件或图片。该判断不适用于已经迁移目录或使用 MinIO 的情况，本轮没有检查业务文件是否已经迁移。

依据：`/home/tsk/projects/darpa_fullstack/darpa_backend/app/core/resources.py:89`、`:406`；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/core/settings.py:619`、`:787`、`:966`；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/knowledge/storage/storage_resolver.py:31`，以及这些文件相对 PR 基线的差异。

建议补充：“知识文件改用独立的 `KNOWLEDGE_ROOT_PATH`，本地对象默认保存于 `data/knowledge/objects`。既有本地存储部署需保留原路径配置或完成文件迁移，并验证原件、解析正文及图片仍可读取。”

## 3. P1：两份 PR 的配套关系与执行迁移范围未进入正文

两份正文均未链接另一份 PR，也未明确新旧前后端混用的限制。新前端发送新的助手 ID，并使用输入队列、子会话状态、评测等新接口；旧后端仍校验旧助手枚举。反方向，新后端传递 `reasoning_content` 增量，旧前端的 `cell_delta` 处理直接拼接到答复正文，没有按 `field` 区分。

依据：`/home/tsk/projects/darpa_fullstack/frontend/lib/agent/types.ts:10`、`/home/tsk/projects/darpa_fullstack/frontend/lib/agent/protocol.ts:173` 及基线同文件；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/sessions/common.py:92` 及基线同文件。后端新增 Alembic `0048` 至 `0056`，同时有独立助手默认值 SQL；当前文案“维护数据库迁移依赖顺序”不足以说明部署操作。

建议两份 PR 增加互相链接及配套发布说明：“本 PR 与对应前／后端 PR 配套发布，包含助手 ID、会话事件和输入 API 调整。发布时统一切换配套版本，执行完整 Alembic 迁移至 `20261016_0056`，并单独核对 Agent SQL 与历史会话迁移。”迁移终点应随后续实际加入 PR 的提交更新。

后端 Taskiq 条目已经提到排空检查，可补上切换文档入口和执行约束：“按 `docs/taskiq-production.md` 暂停生产者、排空旧 Celery 消息并停止旧消费者，再启动 Taskiq；旧队列消息不会自动转换，切换期间避免两套执行器同时处理业务待办。”该约束来自 `/home/tsk/projects/darpa_fullstack/darpa_backend/docs/taskiq-production.md:81`，属于现有切换能力的使用条件。

## 4. P2：对标应用与评测的账号、知识库条件未写明

位置：后端文案第 28 行“配置的单一知识库”“通过授权检查”；前端第 20 行及双方评测主题。

对标新会话使用应用代码中固定的 `DEFAULT_KNOWLEDGE_BASE_ID`，当前值为 `3b310c70-d348-4d11-ad19-830b988f7004`。新建时传入其他知识范围会冲突，后续运行沿用已保存范围。该应用带有知识范围，因此 Sessions 要求有效超级管理员，并再次校验知识库访问权限。评测页面与管理 API 也有管理员限制。部署到其他数据环境时，需要准备对应知识库或调整应用配置。

依据：`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/applications/benchmarking/config.py:10`、`:17`、`:26`；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/sessions/service.py:167`；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/benchmark_evaluation/router.py:40`、`:51`；`/home/tsk/projects/darpa_fullstack/frontend/lib/menu-permissions.ts:156`。

建议补充：“对标应用绑定服务端指定的单一 DARPA 知识库，当前由有效超级管理员使用并执行知识库授权校验；部署前需核对对应知识库。评测管理页面与 API 限管理员访问。”

## 5. P2：DARPA 类型知识库的导入渠道限制遗漏

位置：前端文案第 25 行“DARPA 资料库类型”，后端第 49 行“DARPA 交付包导入”。

新增类型还有明确的产品边界：前端对 DARPA 库隐藏普通上传按钮，展示“材料通过后端专用入口导入”；服务端普通文档导入返回 `knowledge_base.darpa_import_required`。仅写“展示类型”和“支持交付包导入”没有说明普通上传入口在此类型不可用。

依据：`/home/tsk/projects/darpa_fullstack/frontend/components/knowledge/knowledge-bases-manager.tsx:523`；`/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/knowledge/management/service.py:367`。

建议补充：“DARPA 类型知识库统一通过后端交付包入口添加材料；前端提供浏览、检索与处理进度，普通上传入口不向该类型开放。”

## 6. P2：对标页面路由改名遗漏

位置：前端文案第 20 行。

旧页面 `/simulator/blueteam/benchmark` 被删除，新页面为 `/simulator/blueteam/benchmarking`。当前 Next.js redirects 与 middleware 未提供这条旧路由的重定向。应说明书签和外部链接的更新要求，或由后续实现补充跳转。

依据：PR 删除 `/home/tsk/projects/darpa_fullstack/frontend/app/(demo)/simulator/blueteam/benchmark/page.tsx`，新增 `/home/tsk/projects/darpa_fullstack/frontend/app/(demo)/simulator/blueteam/benchmarking/page.tsx`；`/home/tsk/projects/darpa_fullstack/frontend/next.config.ts:39`。

建议将对应条目写为：“对标镜鉴入口调整为 `/simulator/blueteam/benchmarking`，固定使用 `benchmarking/default`，提供建议问题与知识来源阅读；使用旧地址的链接需同步更新。”

## 7. P2：提交与推送的测试范围混为一谈

位置：后端文案第 74 行“提交和推送时检查累计变更对应的行为测试”。

真实入口为 pre-commit 的 `commit --staged`，以及 pre-push 的 `push --pre-push`。前者根据本次暂存差异选测，后者根据待推送引用的累计差异选测。将两者统称累计变化，会让审阅者高估单次 commit 验证范围。

依据：`/home/tsk/projects/darpa_fullstack/darpa_backend/.githooks/pre-commit:9`、`/home/tsk/projects/darpa_fullstack/darpa_backend/.githooks/pre-push:8`；`/home/tsk/projects/darpa_fullstack/darpa_backend/scripts/test_governance/quality_gate.py:247`。

建议替换为：“提交时按暂存差异选择行为测试，推送时按待推送引用的累计差异选择行为测试；测试数据库、缓存和文件目录使用隔离资源。”

## 8. P2：最终验证结果与前端真实后端集成测试未体现

位置：前端文案第 52 行，后端工程验证主题。正文目前描述测试机制和新增脚本，没有实际执行结果。

前端发布前的最后一条提交将会话 Hook 的五个场景改为真实 FastAPI、JWT、PostgreSQL、Redis、React 和 JSDOM 集成验证，统一入口为 `npm run test:agent`，需要配套后端与模型配置。实现只验证 HTTP 受理及持久化、隔离行为，不执行模型生成。正文没有体现这项重要验证方式变化。

依据：`/home/tsk/projects/darpa_fullstack/frontend/scripts/test-agent-chat-backend.mjs:7`；`/home/tsk/projects/darpa_fullstack/frontend/scripts/integration/test_agent_chat.py` 的 `chat_backend` 与 `test_browser_chat_hooks_use_real_session_api`；`/home/tsk/projects/darpa_fullstack/frontend/package.json`。

发布记录报告前端 95 项本地测试与 5 个真实后端场景通过。本轮直接读取后端发布工作树 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/.test-impact/pr-release/backend-push.log`，确认 48 项治理测试、1,748 项业务测试通过，1 项跳过、33 项 external 排除。前端数值来自已保存发布记录，本轮未重新运行完整测试。

建议追加实际验证条目，明确这些结果对应上表提交，并保留跳过与排除信息；同时说明自动测试的证明范围和模型生成质量评测的区别。后续若更新 PR HEAD，应改用更新后版本的验证记录。

## 本轮验证边界

本轮完成云效正文读回、两仓库远程引用核对、提交清单和净差异的主题覆盖检查，以及上述关键路径的新旧代码对照。只对旧 ID 的真实配置模型执行了直接复现；未重新运行完整业务测试，未检查全部 932 个文件的逐行正确性，未对业务数据库或存储执行迁移。

此次仅保存审核证据与建议，未修改云效 PR 正文或 DARPA 代码。应用改名与二级菜单由用户指定的另一个任务继续实现；该任务后续成果进入 PR 时，助手标识、迁移终点和验证结果需要一起更新。
