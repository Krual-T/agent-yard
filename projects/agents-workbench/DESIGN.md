# AGENTS Web 对话版

读者：实现和维护工作台的开发者。需求来自当前对话与 [产品记录](../../wiki/projects/agent-task-workbench.md)。以本机 Codex App 为页面和功能基准，按 [PARITY.md](PARITY.md) 持续交付完整使用流程。

## 接入与运行

Linux 机器已有 Codex 实例监听 Unix socket；首次接入及真实工具验收使用 `0.162.1`，交付时实例已更新为 `0.163.0`，完整初始化、目录配置与历史读取验收通过。Node 服务直接通过 WebSocket 连接该 socket，初始化独立客户端，复用运行进程、登录及执行能力。连接按顺序完成 initialize / initialized，再读取 model/list、account/read、configRequirements/read 和默认目录的 config/read，全部成功才宣布已连接。接口按运行版本生成的 schema 核对。工作台启动、停止、断线和重连均只管理自己的连接。源码暂随 LifeKernel 维护于 `projects/agents-workbench/`；本地最终分支为 `main`。

浏览器通过同源 HTTP 发出操作，通过 SSE 接收事件。Node 只监听 `127.0.0.1`，验证 Host 和 Origin；写请求限定 JSON，避免其他网页操作本地执行服务。浏览器不持有 Codex 的认证资料，也没有任意 RPC 转发入口。

首版默认连接 `$CODEX_HOME/app-server-control/app-server-control.sock`，CODEX_HOME 未设置时使用 `~/.codex`。环境变量 `AGENTS_CODEX_SOCKET` 可指定已有 socket。连接失败时展示原因和重连入口，不启动或重启 Codex。前端采用原生 ES modules，后端仅引入 Unix WebSocket 所需的 `ws`；Markdown 使用 `marked` 和 `dompurify`，浏览器资源同源提供。

## 会话发现与事件范围

2026-10-23，本人指出工作台缺少 Codex 原有历史。工作台通过当前实例的 `thread/list` 读取未归档的交互式会话，按 cwd 归入项目，支持继续加载更早会话。列表采用 `updated_at` 倒序、每页 50 条、`modelProviders: []` 和 `useStateDbOnly: true`，不扫描或复制 rollout 文件。标题优先使用 `name`，为空时取单行截断的 `preview`。默认覆盖 CLI、VS Code/Codex App、App Server、exec 和 unknown 主会话，子 Agent 会话由协议来源过滤及父会话检查排除。项目目录暂时不存在时仍可按登记路径读取历史。

`.local/threads.json` 原子保存工作台新建会话的 ID、标题、工作目录、时间与归档状态；远端历史元数据按需留在内存。在线列表以原生页为准，仅补入本进程新建且尚未索引的空会话，上游命中或首发成功后移出补入集合。重启后的旧登记仅用于离线回退，避免在其他客户端归档的会话重新出现；代价是重启后仍未发送的空会话可能不在在线列表中。翻页按 ID 去重。Codex 离线时首屏返回本地登记项和错误提示，远端翻页返回连接错误。消息原件仍由 Codex 保存，`.local/` 被 Git 忽略。测试和验收使用可丢弃工作目录。首次对话目录由 `AGENTS_WORKSPACE` 指定，缺省为服务用户主目录；新线程继承该目录的实际配置。

创建会话先保留其 ID，持久化成功后才向浏览器确认。所有登记表变更串行写入，使用原子替换保住文件完整性；并发创建会话不会覆盖先前更新。后续请求的 ID 来自本地登记或已发现的历史；刷新时保存的历史选择可以通过 `thread/read` 校验主会话身份并重新发现。未知或子 Agent 会话拒绝操作。事件与提问仅转发工作台新建或用户实际打开的会话，未打开的历史不订阅正文。

打开历史直接调用 `thread/read`、`thread/turns/list` 和 `thread/items/list`，不调用 `thread/resume`，不改变其工作目录、模型及执行状态。只在用户发送、补充或停止时沿用 `thread/resume` 接上执行；历史会话沿用自身配置。真实运行版已验证直接读取一条正在执行的既有会话及其分页消息，整个探针没有发送消息或恢复执行。

只读打开不会自动订阅原客户端事件，运行版协议也没有独立订阅接口。快照的 `liveUpdates` 标志由当前连接已完成的 start/resume 状态派生。仅对当前、可见、连接正常、仍 active 且 `liveUpdates=false` 的历史，用一个 2.5 秒自续计时器后台重读快照；上一轮结束后再安排下一轮。复用已有取消、代次及快照合并，后台读取保持发送与停止可操作。首次快照初始化回合与项的分页边界，显式向前翻页推进边界，连续刷新保留已加载范围的游标与顺序。页面隐藏期间积累的记录超过一页、最新页与缓存完全无重叠时，重建对应的浏览器分页缓存并回到最新窗口，以新游标继续向前读取。前台翻页、发送与停止先取消在途后台读取，翻页期间不启动后台读。切换、隐藏、离线、回合结束或接上实时事件后停止；未打开的历史不刷新正文。

同一会话同时最多提交一个操作；互斥只持续至 RPC 回执，随后允许停止和追加当前回合。发言成功表示请求已接收，最终结果由 `turn/completed` 决定。发言与追加均携带 clientUserMessageId，便于超时后核对。HTTP 或连接超时后显示“发送结果待确认”，刷新快照后再决定是否重发；不自动重放执行请求。发送失败保留草稿，回执未明确时也保留草稿供核对。

## 会话整理与导航

搜索直接使用本机 `thread/list.searchTerm`，覆盖原生名称和 preview；筛选、排序变化清空游标。改名与归档恢复分别调用 `thread/name/set`、`thread/archive`、`thread/unarchive`，与发送共享同会话互斥。归档会关闭根会话及其子任务；当前对活动或等待处理的根会话返回 409，用户先停止再归档。归档通知清理 resumed/settings，恢复后首次显式执行重新续接。

本机 0.163.0 没有原生置顶字段。置顶单独保存在 `sidebar.json`，与其他登记复用串行原子写入队列，不把历史置顶加入正文订阅范围。GET sidebar 逐项只读获取原生标题，以当前标题和 cwd 查询归档列表；有标题正常分页到目标或末页，无标题最多读取同目录 10 页，未确认时保留原值并返回 error。跨客户端的改名与归档事件更新已发现会话；正文与审批继续仅对创建或打开过的会话转发。

元数据按字段记录更新次序，列表、只读快照和侧栏校准保留在途期间收到的新变更。上游已成功而本地保存失败返回 uncertain，供界面提示核对。浏览器把搜索请求与当前代次绑定，取消和迟到回执不影响新的搜索；恢复完成后仅在搜索和会话选择仍相同时打开。改名、归档提交期间阻止弹窗取消，避免旧回执关闭新弹窗。

侧栏复用项目与会话对象，加入置顶、折叠、排序、宽度和收起偏好；搜索为 modal，菜单放入所在 modal 内，确保可点击。设置使用左导航、右内容区，外观及快捷键存 localStorage，草稿继续存当前标签页 sessionStorage。会话选择同步 URL 的 thread 参数，项目草稿移除该参数。

命令面板复用现有导航与会话操作函数，命令数组按当前状态计算可用性，执行前再次核对。Navigation 统一路由 Ctrl/⌘+K、Shift+P 和 P，其他编辑弹窗期间不抢焦点。面板默认展示最近 7 段对话和分组操作；命令按名称、说明和关键词匹配，至少两个字符时补充原生名称/preview 搜索结果。文件模式空查询展示最近 10 个文件，输入后延迟 150ms 搜索。请求与 threadId、cwd、模式、查询和代次绑定，成功、错误及收尾都丢弃旧响应；组合输入期间不查询或执行，Esc 不穿透关闭底层文件面板。

## App 启动配置与宿主工具

2026-10-23，本人要求按 Codex App 的方式启动。核实本机 App 包后，工作台直接复用随 App 安装的 `codex-app-tools/server.mjs`，由它完成标准 MCP 与 App 原生工具协议之间的适配。Node 提供私有 Unix pipe，处理官方的 tools/list、tools/call 和 tools/cancel；4 字节 LE 长度帧、8 MiB 消息上限及调用元数据遵循本机官方组件。工作台不复制该组件源码，不修改全局 Codex 配置；新建及首次续接时通过请求级 config 注入 `mcp_servers.codex_app`，其他 MCP 服务继续沿用现有配置。

工具地址固定在运行数据目录的 `app-tools.sock`，父目录限同 UID 私有访问，socket 为 0600。启动时拒绝接管活跃监听者，仅清理本用户的失效 socket。官方适配器在断线后会在下一次调用重新连接同一地址，因此工作台重启不要求关闭或重建已加载会话。关闭工作台只关闭自身 HTTP、pipe 和 Codex 客户端连接；在途调用取消，不重放工具写操作。

本轮工具目录包含 `list_projects`、`list_threads`、`read_thread` 和 `set_thread_title`，都复用已有项目、会话发现和历史读取实现。read_thread 只读主会话，返回分页边界，默认省略命令输出，不将该对话加入浏览器事件订阅。标题限定调用会话、1–200 字符单行文字；只有 thread/name/set 回执成功才返回成功，超时结果保留 uncertain 信息。浏览器继续消费 thread/name/updated，并更新本台登记。工具目录只列出已经实现的能力；桌面浏览器面板、自动化、桌面通知及多宿主任务管理需要相应产品能力后再接入。

运行版实测表明：thread/resume 对已加载会话保留原 MCP 配置，即使请求给出覆盖值也不会替换。工作台在续接后读取该会话的 MCP 工具状态；工具已存在则直接使用，未存在则继续提供已验证的本地标题命令，保留原 ID、历史和执行配置。此前创建的动态标题工具仍通过 item/tool/call 处理。工作台不卸载、重启或停止其他客户端的会话来追加工具。历史只读打开仍不 resume；真正续接时才尝试添加工具配置。

目录切换时，浏览器从 `/api/session?cwd=...` 读取生效设置。服务端仅返回 model、modelProvider、reasoningEffort、approvalPolicy、sandboxMode 和 serviceTier，不返回凭据、MCP 环境变量、provider headers 或完整 config。目录配置读取未完成或失败时保留草稿并阻止首发，旧响应按请求身份丢弃；用户改选模型或强度时才发送覆盖值。模型目录同时保留官方 defaultReasoningEffort；切换到不支持原强度的模型时采用该模型默认。

thread/start 和 thread/resume 的有效配置回执用于展示已创建会话的真实设置；发送、追加和停止的成功回执携带 settings，前端只合入原目标会话，切换选区不串写。前端仅在成功应用设置通知时递增 settingsRevision；操作开始时捕获该值，回执到达时若已有较新设置通知，保留通知中的设置，其余回合及草稿处理照常执行。只读 thread/read 中的当前模型与推理强度（含 null）覆盖旧回执；读取期间收到的较新 thread/settings/updated 通知优先。该通知仅投影上述六字段，浏览器按原会话合并，不转发整份原始设置。历史分页完成时再合入当前已知设置，使分页游标前的配置通知也反映在快照内。历史缺少的设置保持未知，不套当前目录默认。Codex 或 SSE 断线、页面离开时使新会话配置失效并取消旧读取；重连后重读当前草稿目录，保留草稿。重复连接通知保留当前选择和进行中的配置读取。

真实探针已验证官方适配器连接、工具发现和模型直接调用改名，并从 Codex 读回相同标题；固定地址下同一官方适配器跨宿主重启的重新调用由真实 stdio 测试覆盖。全部实验使用独立临时目录及自建对话，完成后归档。Unix WebSocket 使用原始路径连接，保留含空格路径支持。

## 项目入口

2026-10-23，本人明确优先支持项目：默认从用户主目录启动，允许添加项目。侧栏提供默认目录入口、项目文件夹及各自的会话。项目身份是服务端 `realpath` 得到的绝对目录，名称取目录名；同一目录的符号链接和重复添加合为一个项目。项目路径保存在 `.local/projects.json`，与既有会话登记分开，保留旧登记文件格式。

用户点击“添加项目”，目录选择器从默认目录打开，可以输入绝对路径、进入子目录、返回上级及切换隐藏目录。目录浏览只返回目录名称和路径。选中已有目录并保存后，服务器原子写入项目列表，再向浏览器确认并广播 `workbench/projects`；Codex 离线时也能浏览和添加项目。添加失败保留选择器与错误信息。重复请求返回现有项目；网络回执不确定时可以安全重复添加。

选择项目进入该项目的新对话草稿，点击已有会话进入历史。项目内点击“新对话”直接打开相应目录的草稿，首次发送继续使用现有 `POST /api/threads`，固定发送至创建返回的会话 ID。会话按登记的 `cwd` 与项目路径精确对应，默认目录中的会话另列；其他已有目录的会话显示在“其他对话”，仍可读取和继续。添加对应项目后，这些会话自动归入该项目。已有会话的 cwd 保持原值。

项目列表保存在服务端，当前选择与草稿保存在浏览器会话存储；新对话草稿按目录隔离，已有会话草稿按会话 ID 隔离。首次进入或保存的选择失效时显示默认目录。切换项目或会话先保存当前草稿，旧请求结果只能更新其原有会话，不能改变用户后来选择的目录，也不能清空新目录的草稿。项目暂时失效仍保留在列表，创建会话时报告目录错误。

项目保存沿用会话写入队列，串行提交完整列表并原子替换；只有持久化成功后才更新项目内存状态，因此并发添加不会丢失条目，写入失败可直接重试。浏览器仅提交最新一代项目列表读取结果；添加成功及项目广播使此前的读取失效，避免旧列表覆盖新增项目。当前实现只维护已存在目录的项目注册与选择；LifeKernel 通过项目接口添加，应用源码保持通用。

会话列表为默认目录、每个项目及全局“其他对话”分别读取首屏、维护游标和请求代次，使低频项目也能直接显示自己的历史。翻页与首屏刷新均按 ID 合并并保留已加载旧页；首屏刷新保留已向前翻过的分页边界，旧响应不能覆盖新一代列表。游标只用于其原有目录过滤，`nextCursor=null` 表示该次查询已到末页。新增项目立即读取该目录历史；保存在浏览器中的旧历史选择可以直接只读恢复，即使不在当前首屏。

## 文件与变更查看

文件面板复用当前会话或项目的 cwd。Node 直接按需读取目录与普通文件，Codex 断线不影响查看；原生 `fs/readFile` 在本机版本整文件返回且元数据没有 size，本批选择有界本机读取。路径经 realpath 限制在 cwd，目录列表过滤 `.git` 和越界符号链接，最多返回 2,000 项。文本最多 512 KiB，按 UTF-8 边界截断；PNG/JPEG/GIF/WebP 最大 10 MiB，以数据 URL 或同源图片响应提供。SVG 按文本查看。

变更列表使用受 cwd 限制的 Git porcelain 状态。diff 比较 HEAD 与磁盘总变化，包含已暂存；未跟踪文件与无 HEAD 仓库按新增比较。磁盘中已移出索引的文件先确认 HEAD 是否有同路径基线，覆盖暂存重命名后重建原路径、移出索引后被忽略等状态。原文件被目录替换时只生成该文件的删除补丁；重命名旧路径重新存在时排除旧路径的补丁，目标可能显示为新增文件。Git 使用独立参数、literal pathspec、禁用外部 diff/textconv 和可选锁，固定保留空上下文前缀；diff 输出上限 512 KiB，截断或二进制时不提供不完整行数统计。`sourceAvailable` 表明当前路径可安全跳到普通源码；缺失、最终路径为符号链接或二进制时为 false。

界面沿用 Codex 的左预览、右目录结构。目录展开偏好按 cwd 保存在浏览器，关闭、切项目和重复读取取消旧请求；迟到回执不能覆盖当前目录或文件。代码和 diff 每页最多 1,000 行，Markdown 支持预览与源码、本地文件和相对图片；远程图片显示链接。流式 Markdown 保留已有本地图片节点，移除 srcset 等替代图片源。回合或文件修改完成时刷新变更，显式刷新同步目录和当前预览。

统一补丁先完整解析 hunk 的新旧范围，再配对增删块并按显示行分页，元数据与无末尾换行标记不分配源码行号。自动布局在稳定的内容宽度至少 800px 且同时含增删时分栏；也可显式选择统一或分栏。分栏使用两个原生横向滚动容器，以 CSS subgrid 共享行高，换行默认关闭。预留纵向滚动条槽，避免换行高度与自动布局相互触发；布局、换行、切页签和重开按可见源码行及视口偏移恢复。新侧行号通过规范化后的当前文件路径跳源码，目标超出截断范围时解释缺失行。旧侧与不可用源码保持只读。

隐藏空白默认关闭，按本机 Codex 的后端语义在 HEAD 和 no-index 两种 diff 中加入 `--ignore-all-space`，返回过滤后的补丁和统计，纯空白文件成功返回空补丁。参数只接受 `ignoreWhitespace=0/1` 或缺省，重复值与其他值返回 400。响应回显布尔偏好，旧后端没有该字段时禁用选项。浏览器在 `agents:hide-diff-whitespace` 全局保存偏好，跨标签页变更重新读取当前差异；读取继续经过取消、代次和源码锚点恢复。

文件树左侧拖柄沿用指针捕获，宽度夹在 200px 与父容器六成之间，默认 250px；拖动目标小于 100px 时折叠并保留最近宽度。pointerup 使用最终坐标，pointercancel 与捕获丢失结束拖动并保留宽度，迟到的旧 pointerId 不结束新拖动。Web 还提供方向键、Home/End 和 Esc；宽度保存在 `agents:file-tree-width`。窗口尺寸变化只夹显示宽度，保留原偏好；进入手机宽度时结束拖动并隐藏拖柄，预览不可见时跳过自动 diff 重排。

文件页签按 threadId+cwd 保存临时、保留、当前和最近关闭状态，同路径规范化复用；每个页签保存 source/diff 下独立的行号、分页、Markdown 和二维滚动位置。只挂载当前文件正文，切换后按需重读；页签元数据及最近文件暂存页面内存，刷新不恢复。关闭回退邻近页签，最近关闭最多 20 项，最近文件最多 10 项；关闭范围、重开与保留通过文件菜单和命令面板操作。

文件快开使用原生 `fuzzyFileSearch`，roots 仅包含 canonical cwd。每个 HTTP 请求使用独立 UUID cancellationToken，客户端断开只取消该请求；空查询离线返回空列表，不发原生请求。最多检查原生前 50 项，保序去重，并过滤目录、失效文件、`.git`、`node_modules`、越界和指向这些目录的符号链接；过滤后不补扫，因此结果可能少于 50 项。打开文件继续经过现有读取边界，历史读取失败时仍使用已知原目录搜索。

## 计划、原生队列与分叉

模式从 `collaborationMode/list` 发现。显式切换用 `turn/start.collaborationMode`，保留当前模型和推理强度；冷历史模型可空，续接返回的真实设置优先。未知模式时省略覆盖。浏览器仅接收 `collaborationMode: 'plan' | 'default'`，不接收模式开发者指令。计划使用 `item/plan/delta` 合并，完整 item 覆盖增量；执行计划切默认模式，发送原版的完整计划指令。

队列直接使用 `thread/queue/*`，读取不 resume，事件仅转发已打开或自建会话。写操作与发送、归档共用会话互斥；编辑保留非文本输入，含多个文本片段或富文本标记时拒绝纯文本覆盖。运行中 Steer 先发送完整输入，成功后核对再删除；后阶段失败返回 `delivered:true, uncertain:true`。写结果未知不重放，浏览器按会话保留待核对状态。原生 update/delete 没有版本条件，最后读取后的跨客户端写入窗口沿用原生语义。queue/add 与 queue/start 不保证订阅事件，不能因此关闭外部活动历史的快照轮询。

普通完成后由 Codex 消费下一条，用户停止则暂停；显式 queue/start 恢复。冷会话若尚未加载，queue/start 的冲突直接提示，不为启动选中项而先 resume 消费队头。分叉固定传 `excludeTurns:true, deferGoalContinuation:true`，可选 `lastTurnId` 包含所选完整回合；保留原配置，新会话登记后不自动发送。

## 图片附件

浏览器将选图、粘贴和拖入的 PNG/JPEG/GIF/WebP 按草稿所属项目或会话保存于内存。FileReader 与图片解码均完成后才允许发送；失败、数量或体积超限的卡片保留移除入口。缩略图使用 object URL，移除最后一个草稿引用后释放；切换会话关闭预览，迟到读取仍写回原草稿。图片草稿不进入 localStorage、sessionStorage 或工作台文件，刷新前使用 beforeunload 提示。

普通发送、queue/add 与 steer 接受可选 `images: string[]`，只允许规范 Base64 data URL。服务端校验格式、文件头和体积，再生成原生 `{type:'image',url}` 输入；纯图片可以省略文字。每条最多 8 张、单张 5 MiB、合计 10 MiB，三个写入口的 JSON 上限为 15 MiB，其他入口保持 256 KiB。校验先于续接或写操作。发送快照按附件 ID 清理，保留发送中新增项；失败或未知回执保留原附件。

status 明确返回 `imageInputSupported:true`；页面在旧 Node 进程尚未更新时禁用图片添加和携图发送，并提示更新服务，保留普通文本发送。静态文件与运行后端在本地合入和重启之间可能短暂不同步，发送前再次核对支持状态，避免旧后端忽略图片字段。

历史中的 data URL 可预览下载，本地路径交给已有 cwd 文件边界处理，fileId 或远程 URL 显示附件标记。图片仅允许同源、data 和 blob 来源。队列与 item 读取（含完整工具输出扫描）每个原生请求最多 5 项，继续使用上游游标；8 条合法大图已能超过 WebSocket 默认的 100 MiB 单帧上限。SSE 待写预算为 45 MiB，容纳大图的连续项通知；慢连接超过预算时断开，随后读取快照恢复。

## 文件引用

引用选择复用现有文件搜索，不读取正文或新增搜索接口。输入区 `@` 按钮打开搜索，正文中光标前从行首或空白开始的 `@query` 提供相同选择；邮箱不触发。组合输入结束后再搜索，键盘选取优先于发送；关闭、切目录或会话会取消请求，代次和草稿身份隔离迟到结果。当前选择显示在正文上方，原版原位富文本节点、目录及行范围尚待补齐。

浏览器以草稿 key 在 sessionStorage 保存文件 ID、名称和绝对路径。新会话 carry 沿用引用 ID，成功只清理发送快照；失败保留，发送中新添项和移除后重新添加的项继续保留。图片仍按原有内存策略保存。status 只有明确 `fileReferenceInputSupported:true` 才启用文件引用与携文件发送，兼容旧运行后端。

三个发送入口接受可选 `files:string[]`，最多 32 项、每条路径最多 4,096 字符且不含控制字符。在会话互斥内读取实际线程 cwd，复用工作区真实路径与普通文件校验，去重后按本机原版 addedFiles 生成 `# Files mentioned by the user:`、逐文件标题、附文指令和 `## My request:` 文本。空正文也保留请求标题。最终文字沿用 64,000 字符上限，图片输入另附；输入验证完成后才续接或写原生会话。

普通发送、排队和立即补充共用同一文本转换；队列存储完整原生输入，继续发送原样保留。历史仅在完整匹配已核实的普通文件模板时展示文件条目和正文，其他文本完整保留。队列编辑仅呈现请求正文，保存时保留原始文件前缀；编辑正文不重读附件文件。

## 内置终端

复用当前 Codex 客户端连接的 `process/spawn`、`process/writeStdin`、`process/resizePty` 和 `process/kill`，不创建模型回合。进程句柄在发送 spawn 前登记，输出与退出通知只由登记句柄消费。服务端选择登录 Shell，固定启用 PTY、`TERM=xterm-256color`，不接受浏览器提供命令或环境变量。已有会话使用原生只读查询取得的实际 cwd；项目草稿仅允许默认目录、已登记项目或已知历史目录，统一解析真实路径。

终端由 Node 内存持有，按 threadId 与 canonical cwd 隔离。草稿首次创建会话后，通过 PATCH 将已有终端关联到同目录的新会话，保留原进程与渲染器。隐藏面板、切换会话和浏览器刷新不会关闭进程；显式关闭才调用 kill 并移除记录，自然退出保留输出。客户端连接断开后标记 disconnected；原生协议清理该连接所属进程，工作台保留已收到的输出，不恢复命令。

每个终端保留最近 2 MiB 原始字节，分片使用独立单调序号；HTTP 返回同一次同步快照的元数据、分片与游标。SSE 只发送合并后的变化通知，浏览器串行拉取并去重。读取中收到通知会在完成后补读；游标已被裁剪时 reset 并回放现存尾部。xterm 与 fit 插件首次打开才动态加载，输出用 Uint8Array 写入，保留跨分片的 UTF-8 解码。输入与尺寸更新在同一终端内有序，失败和结果未知均不自动重放。

前端按会话保存终端页签、选择与渲染器，底部面板可调高度，手机为输入框保留空间。终端内控制键交给 Shell，统一命令面板与终端开关快捷键保留全局行为。旧 Node 缺少 `terminalSupported:true` 时禁用入口。

## 浏览器接口

所有错误返回 `{error: {message, code?, uncertain?}}`。`uncertain: true` 表示操作可能已被接收，需要读快照核对。

| 路径 | 输入与结果 |
| --- | --- |
| `GET /api/status` | `{connected, server, workspace, imageInputSupported, fileReferenceInputSupported, terminalSupported, models, defaults, account, requirements, error}`；模型含 `id`、`displayName`、`isDefault`、`defaultReasoningEffort`、`supportedReasoningEfforts`，account 只含登录存在性和是否需要 OpenAI 登录，requirements 只含可用审批策略与沙箱模式 |
| `GET /api/session?cwd=...` | 当前目录有效的 `{model, modelProvider, reasoningEffort, approvalPolicy, sandboxMode, serviceTier}`，只读、不创建或恢复会话 |
| `POST /api/connect` | 重连已有实例，返回 status；不控制 Codex 生命周期 |
| `GET /api/terminals?threadId=...&cwd=...` | `{scope:{threadId,cwd},terminals}`，返回 canonical 归属及该会话或项目草稿的工作台终端；元数据含 id、threadId、cwd、shell、status、cols、rows、lastSeq 及可选 exitCode/error |
| `POST /api/terminals` | `{threadId?,cwd?,cols,rows}` → `201 {terminal}`；新建固定登录 Shell，失败响应可带 terminalId 供核对 |
| `GET /api/terminals/:id?after=N` | `{terminal,chunks:[{seq,dataBase64}],oldestSeq,lastSeq,truncated}`；after 为最后已消费序号，缺省 0，truncated 时回放保留尾部 |
| `POST /api/terminals/:id/write` | `{data}` → `{}`，UTF-8 输入；错误或结果未知不重放 |
| `POST /api/terminals/:id/resize` | `{cols,rows}` → `{}`，更新 PTY 尺寸 |
| `PATCH /api/terminals/:id` | `{threadId}` → `{terminal}`，仅将草稿终端关联到同 cwd 会话，同会话幂等 |
| `DELETE /api/terminals/:id` | `{closed:true}`，结束并移除该登记终端；自然退出后也可显式移除 |
| `GET /api/projects` | `{projects: [{path, name}]}`，按添加顺序返回已持久化项目 |
| `POST /api/projects` | `{path}` → `{project: {path, name}}`；已存在绝对目录，canonical 去重，新条目 201、已有条目 200；保存失败不添加 |
| `GET /api/directories?path=...&showHidden=1` | `{path, parent, entries: [{name, path}]}`；path 缺省为默认目录，返回 canonical 当前目录、上级（根目录为 null）及按名称排序的子目录；隐藏目录默认不显示 |
| `GET /api/workspace/tree?cwd=...&path=...` | `{cwd, path, entries: [{name, path, type}], truncated}`；cwd 缺省为默认目录，path 为 cwd 相对路径或 cwd 内绝对路径 |
| `GET /api/workspace/search?cwd=...&query=...` | `{cwd, files:[{path,name,score,indices}]}`；query 去首尾空白后最多 256 字符，拒绝控制字符，最多检查原生前 50 项，非空查询需要 Codex 在线 |
| `GET /api/workspace/file?cwd=...&path=...` | `{cwd, path, size, kind, text?, language?, dataUrl?, truncated}`；kind 为 text/image/binary；`raw=1` 仅提供光栅图片字节，其他文件返回 415 |
| `GET /api/workspace/changes?cwd=...` | `{cwd, git, root?, entries: [{path, previousPath?, status, staged, unstaged}], truncated?}`；status 为 Git 原始 XY，两条相同路径在界面合并展示 |
| `GET /api/workspace/diff?cwd=...&path=...&ignoreWhitespace=1` | `{path, text, binary?, truncated, sourceAvailable, ignoreWhitespace, additions?, deletions?}`；空白筛选缺省关闭，HEAD 到工作区总差异，上限或二进制不返回行数统计 |
| `GET /api/threads?cwd=...&cursor=...&search=...&archived=1&sort=created_at` | `{threads, nextCursor, error?}`；默认未归档、updated_at 倒序、每页 50 条；cwd 精确目录过滤，search 原生子串搜索，limit 为 1–100；在线只补入本进程尚未索引的新会话，离线首屏返回登记缓存 |
| `GET /api/sidebar` | `{pinnedThreads, error?}`；只读校准最新标题和归档状态，失败保留已知信息 |
| `POST /api/threads/:id/name` | `{name}` → `{thread}`，写入原生名称，1–200 字符单行文字 |
| `POST /api/threads/:id/archive` | `{archived: boolean}` → `{thread}`，活动会话归档返回 409 |
| `POST /api/threads/:id/pin` | `{pinned: boolean}` → `{thread}`，保存工作台置顶偏好 |
| `POST /api/threads` | `{cwd?, model?, effort?}` → `{thread}`；省略字段继承目录默认，选择的推理强度须属于该模型支持列表；返回线程附有效配置回执字段 |
| `GET /api/threads/:id?cursor=...` | 只读获取最近 20 个 turn 及每回合最新 5 项；返回 `{thread, turns, nextCursor, requests, eventCursor, liveUpdates}`，turns/items 正序，turn.itemsNextCursor 指向更早项 |
| `GET /api/threads/:id/items?turnId=...&cursor=...` | `{items: ThreadItemEntry[], nextCursor}`，读取该回合最新 5 项或更早页，items 正序 |
| `GET /api/threads/:id/items/:itemId/output?turnId=...` | `{text}`，按需读取 Codex 保存的该项聚合输出 |
| `GET /api/collaboration-modes` | `{modes:[{name,mode,model,reasoningEffort}]}`，不暴露模式指令 |
| `POST /api/threads/:id/turns` | `{text?, images?, files?, clientUserMessageId, mode?}` → `{turn, settings}`；用户项等待协议回执或事件后呈现 |
| `POST /api/threads/:id/steer` | `{text?, images?, files?, turnId, clientUserMessageId}` → `{turnId, settings}`；追加当前回合，回执后清空已发送草稿 |
| `POST /api/threads/:id/interrupt` | `{turnId}` → `{settings}`；结束状态等待完成事件 |
| `GET /api/threads/:id/queue?cursor&limit` | `{data:[{id,input,clientUserMessageId,text,editable}],nextCursor}`，每页最多 5 项，不续接 |
| `POST /api/threads/:id/queue` | `{text?,images?,files?,clientUserMessageId}` → `{queuedSubmission}` |
| `PATCH /api/threads/:id/queue/:queueId` | `{text}` → `{queuedSubmission}`，保留非文本输入 |
| `DELETE /api/threads/:id/queue/:queueId` | `{deleted}` |
| `POST /api/threads/:id/queue/reorder` | `{queuedSubmissionIds}` → `{}`，需要完整顺序 |
| `POST /api/threads/:id/queue/start` | `{queuedSubmissionId?}` → `{turn}` |
| `POST /api/threads/:id/queue/:queueId/steer` | `{turnId}` → `{turnId,delivered:true,deleted:true}`；二阶段失败标记已送达与结果不确定 |
| `POST /api/threads/:id/fork` | `{lastTurnId?}` → `201 {thread}`，原项目分叉 |
| `POST /api/requests/:id` | `{result}` → `{}`；id 为待处理服务器请求 ID，结果按实际请求类型验证 |
| `GET /api/events` | EventSource 默认 message 包含 `{method, params, seq}`；连接及重连时发送 `workbench/status`、`workbench/resync`，让浏览器重新读状态与当前历史 |

通知采用原始协议事件名称：`turn/started`、`item/started`、`item/agentMessage/delta`、`item/commandExecution/outputDelta`、`item/completed`、`turn/completed` 等。服务器请求以 `workbench/request` 携带 `{id, method, params}`，id 是工作台分配的当前连接请求 UUID，Node 内部映射至上游请求 ID；`serverRequest/resolved` 使用同一本地 UUID 移除提问。真正发送回答前再核对映射仍是当前对象，连接失效的旧回答返回 409。支持 commandExecution/fileChange 的 accept/decline 与 tool/requestUserInput 的 answers。未支持的请求明确报错，不默认接受。

`thread/settings/updated` 的浏览器载荷为 `{threadId, settings}`，settings 是上述会话设置白名单，原始 effort 和 sandboxPolicy 分别转为 reasoningEffort 和 sandboxMode，显式 null 保留。

## 渲染与恢复

浏览器按 thread / turn / item 的稳定 ID 合并事件与快照，使用恢复代次丢弃旧会话或旧连接返回的结果。前台及后台读取期间均缓存事件；本地递增 seq 在 RPC 响应分发时记录为 eventCursor，帮助区分恢复期间的事件。它表达本地接收顺序，不代表 Codex 内容修订号。快照已有的活动 item 在恢复后暂停追加 delta，等待完整 item/completed 定稿；后续新 item 正常流式显示，缓存的完整完成事件照常应用。这样避免重叠增量重复追加。

SSE 断开或 Codex 连接丢失后暂停发送，重连读取最新快照，执行请求不自动重放。结构化请求由 Node 保留，页面刷新可恢复；Node 与 Codex 换连接后清除旧请求，只处理实际收到的新请求。若回合仍等待审批或输入、请求内容却缺失，界面显示“等待状态已恢复，请求内容暂不可用”，保留停止入口。请求是否重新投递由真实验证确认，不承诺自动恢复全部待处理请求。

流式正文按帧合批，只更新变化的消息；完成事件先刷新缓存增量，再应用最终 item / turn。工具输出的页面展示最多末尾 20,000 字符，标明截断；按需详情读取 Codex 保存的聚合结果。历史先用 turns/list 的 summary 视图读取 20 个回合，再分页读取每回合最新 5 项，避免单个长回合全量加载及大图片超帧。页面同时限制回合和 item 挂载数量，较早内容按需加载。向上阅读时保留滚动位置，底部附近跟随输出，并提供回到底部按钮。切换会话清理旧渲染及订阅，后台页面不依赖 animation frame 完成状态。

## 验证

1. 连接已有 Unix socket，核实 initialize、model/list 及前后 Codex PID；探针不产生模型回合。
2. 在可丢弃工作目录新建线程，发起真实文本及只读工具回合；停止一轮后继续，并恢复历史。
3. 用协议夹具验证末尾 delta 紧接完成、断线后未重放、非工作台事件过滤、待回答和审批往返、历史分页、输出截断与完整读取。
4. 浏览器验证中文输入法、键盘、桌面/手机、刷新恢复、滚动锚点、固定长历史与密集输出；记录实际 DOM 数量和响应时间，不以静态分析代替性能结论。
5. 项目夹具验证主目录默认值、可覆盖目录、目录浏览、符号链接去重、离线添加、并发持久化、重启恢复、新会话 cwd 及旧会话可访问；前端验证跨项目草稿隔离、项目分组与首次发送期间切项目的竞态。
6. 历史夹具验证项目过滤、分页与 ID 去重、首屏本地空会话保留、离线提示、历史选择刷新恢复、子 Agent 排除，以及读取历史不 resume、不发送；真实实例仅做列表、历史和分页读取，核实其结果与工作台返回一致。
