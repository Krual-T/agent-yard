# DARPA application/model 选择与 test 改名排查

日期：2026-10-17，北京时间。任务来源：汤少坤要求排查 `test` 改名、`/agent` 的 application/model 二级选择，以及当前选择是否切换页面。

## 核查位置与范围

- 开发主机：`fayu-dev-tsk`，登录用户 `tsk`，实际 hostname 为 `iZ2ze51uio4oupbxi7ln58Z`。
- 前端仓库：`/home/tsk/projects/darpa_fullstack`，`develop@4f8bd86cb28bec20a83e19d33f64ecc20e4d013b`。
- 后端仓库：`/home/tsk/projects/darpa_fullstack/darpa_backend`，`develop@9b35c638e2bbfa76069065ec18e3225235943cc1`。
- 实读上述仓库源码及运行中后端 `http://127.0.0.1:7006/openapi.json`。前端行为结论来自源码调用关系，未进行正常浏览器交互复验。
- 本轮未修改 DARPA 代码、业务数据或服务。fullstack 原有 `.vscode/settings.json` 修改保留。

下文文件位置均相对于上述对应仓库；行号对应核查版本。

## 用户要求的语义

汤少坤希望一级选择 application，二级选择 model；model 使用 `default` 等名称，后台可以对应不同 Agent 实现。前端应按公开选项显示和提交选择，无需了解具体 Agent 实现类型。本人希望把 `test` 改为 `general` 或其他合适名称，本轮先要求排查。

当前后端已具有以下关系：

| 对象 | 当前例子 | 含义 |
| --- | --- | --- |
| Application | `test`、`benchmarking`、`persona` | 应用场景、配置解析、业务上下文与准备流程 |
| 顶层 Assistant | `test/default` | 用户选择后实际执行的 Agent 定义；后缀可对应本人所说的 model |
| 底层模型 | `deepseek/deepseek-flash` | `TestAssistant.model_id` 选择的 LLM；与 `default` 所处层次不同 |
| 子智能体 | `test/researcher`、`builtin/writer` | 由主助手委派，不能直接作为普通会话顶层选项 |

`AgentApplication.assistant_ids` 已使用 tuple；注册表逐个登记顶层助手归属，并要求 ID 以 application ID 为前缀。因此一个 application 可以在定义层拥有多个顶层助手，目前三个应用各自只注册 `default`。

证据：后端 `app/modules/agent/applications/contracts.py:18`、`registry.py:8`、`test/__init__.py:19`、`test/assistants/main/definition.py:8`。

## 当前选择为什么像切换页面

`frontend/components/agent-chat/agent-playground.tsx:12` 的选择处理依次执行：

1. 把 URL 的 `assistant` 改为选中 ID，删除 `thread` 参数。
2. 调用 `window.history.replaceState`，URL 路径仍为 `/agent`。
3. 更新 React selection 状态，携带未发送文字和已上传附件。
4. `AgentChatPage` 的 React `key` 使用 `application.assistantId`；ID 改变时，整个对话组件卸载后重新创建。

此次重新创建会切换应用名称、欢迎区、建议问题、默认联网状态、知识库选择能力，并重新读取所选 `assistant_id` 的历史列表。侧栏等组件内部状态也重新初始化。文字与附件经 `initialInput` 恢复；手动设置的联网状态与知识库选择没有纳入保存内容。

选择“对标镜鉴”后使用同一套 `BENCHMARKING_CHAT` 配置；独立对标页面也引用该配置，但选择器没有导航到独立对标页面。用户感受到的页面变化可以由上述组件重建解释。

已有会话、发送中、历史加载中和上传中禁用选择器。后端更新会话配置也拒绝改变 `assistant_id` 与 `persona_id`。因此当前语义是为新会话选择助手，已有会话沿用原选择。

证据：前端 `agent-playground.tsx:12`（位于 `frontend/components/agent-chat/`）、`frontend/components/agent-chat/agent-chat-page.tsx:46`、`:84`、`:203`，`frontend/hooks/use-agent-chat.ts:109`、`:147`、`:339`，`frontend/lib/agent/applications.ts`，`frontend/app/(demo)/simulator/blueteam/benchmarking/page.tsx`；后端 `app/modules/agent/sessions/service.py:647`。

## 扩展目前受到哪些限制

| 位置 | 已确认状态 | 对新增 model 的影响 |
| --- | --- | --- |
| 前端 `frontend/lib/agent/applications.ts` | `AgentChatApplication` 同时包含单个 `assistantId`、应用名称与页面配置；菜单数组只有通用助手、对标镜鉴 | application 与 model 两个层次混在同一项中 |
| 前端 `frontend/lib/agent/types.ts:10` | `AgentAssistantId` 是三个固定字符串的联合类型 | 新 ID 需要修改前端源码 |
| 后端 `app/modules/agent/sessions/common.py:92` | 请求配置的 `assistant_id` 使用三个固定值的 `Literal` | 仅注册新助手仍会被 HTTP 请求校验拒绝 |
| 后端 `common.py:37` 与 `repositories/agent_session_thread_repository.py:432`（均在 Sessions 目录） | 默认历史筛选使用固定顶层 ID 集合 | 新助手可能不进入默认历史列表 |
| 后端 `app/modules/agent/sessions/thread_title.py:60` | 标题生成资格使用固定 ID 集合 | 新助手不会自动得到相同标题行为 |
| 运行中 OpenAPI | `AgentSessionConfig.assistant_id` 枚举与源码一致；公开路由未提供 application/model 目录 | 前端目前无法从现有公开接口获取完整可选目录 |

`persona/default` 还需要有效的 `persona_id`。`/agent` 当前菜单没有它，人物由平行对话入口选择。若将平行对话加入通用选择器，需要配套人物选择。后端 `service.py:161` 和 `:598` 也直接匹配 `persona/default`，扩展人物应用的其他 model 时需要按 application 保持人物校验。

## 改名建议与影响

建议 application ID 使用 `general`，界面继续显示“通用助手”。它表达当前的信息获取、知识加工和通用协作用途；名称不绑定某种底层 LLM。

完整改名涉及 `test/default` → `general/default`、`test/researcher` → `general/researcher`，以及应用目录、Python 导入、定义名称、上下文判断、默认配置、标题资格、测试和说明文件。前端名称已经是“通用助手”，仅改显示文字不会完成 application ID 改名。

会话表 `agent_sessions_thread` 同时保存独立 `assistant_id` 和 JSON `config`，并含有子智能体与 `runtime_config` 数据。历史查询按 ID 筛选，恢复与继续运行要求 ID 能解析为已注册助手。直接删除旧注册且只替换新建入口，会影响旧 ID 的历史访问或继续执行。实施时需要核查存量主子会话及恢复状态中实际保存的 ID，并使历史数据与新注册保持一致。本轮没有读取数据库存量，不能给出迁移数量或声称迁移已经完成。

证据：后端 `app/modules/agent/sessions/models/agent_sessions_thread_model.py:16`、`service.py:149`、`:592`；前端 `frontend/hooks/use-agent-chat.ts:339`。

## 建议的交互与职责

- 选择器一级展示 application，二级展示其公开 model；最终选中项可显示“通用助手 / default”。提交继续使用完整 `assistant_id`，例如 `general/default`。
- 后端通过现有应用注册信息提供可选目录、显示名称及创建会话所需的公开能力；API 按已注册顶层助手验证输入。前端负责通用菜单与配置控件，具体 Agent 实现保留在后端。
- `/agent` 保持统一对话界面。选择只更新新会话执行配置及确有变化的应用能力；保留文字、附件和仍适用的设置，去掉通过变更整个页面组件 `key` 完成选择的做法。
- 菜单选择与历史列表筛选分别表达；已有会话继续显示其实际使用的 application/model。当前固定会话助手的规则可以继续保留，切换在新会话进行。
- 对标镜鉴、平行对话的专属页面继续使用共同会话能力，并固定相应应用；人物入口保留人物选择要求。

以上是本轮排查建议，尚未实施。确认未来某个 model 的具体算法、工具或 Agent 组织方式，不是前端二级菜单实现的前提。
