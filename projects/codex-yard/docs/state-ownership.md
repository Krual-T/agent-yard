# Yard 状态归属审计

审计日期：2026-11-18。协议基准为独立 Codex CLI / app server `0.164.0`，界面快照为 `26.1013.40934`。范围包括 `src/`、`lib/` 的持久化入口、固定界面的全局状态与浏览器存储、桌面状态导入、配置注册脚本，以及相应后端协议。审计只读取现有服务的字段名，未修改用户数据。

本次迁移会话未读状态，其他条目交付调查结论。优先迁移置顶、项目、归属及自定义分组，再处理队列兼容路径和派生副本。不能把整个 `native-state.json` 或 `native-atoms` 当成可删除的数据。

## 本次完成：未读与排序

- `thread/list.readStates`、`thread/read.readState` 提供状态，`thread/readState/changed` 驱动更新。浏览器只保留当前页面的内存视图。
- 自动阅读确认和手动已读／未读均通过 `thread/readState/update`，携带已观察到的 `expectedRevision`；失败后重新读取，不自动重放写入。对话工具原先已使用同一后端接口。
- 清除浏览器旧 `native-atoms.unread-thread-ids-by-host-v1` 和对应 `codex:persisted-atom:` 遗留项；旧值不导入后端。
- 浏览器焦点接入原界面的 `electron-window-focus-request/changed`，恢复原有自动阅读确认。
- 宿主将后端未读及运行状态通知转发给该主机的已连接页面，覆盖只浏览列表、尚未恢复会话的页面。
- 初始列表直接取最近 50 条元数据，在其中按“非进行中的未读、进行中、其余”排序，组内按最近时间倒序。完整界面对已加载结果采用同一优先级，继续使用原分页；没有增加扫描历史的请求。旧未读会话要进入已加载范围后才参与排序。显式手动排序和置顶区域的顺序保留。

## 后端已有对应能力的状态

“直接迁移”表示有对应的数据对象与读写接口；仍需迁移已有数据、接通事件并核对本机／SSH 主机身份。“派生副本”表示字段来自后端，保留时需要说明缓存用途与更新规则。

| 对象与当前落点 | 后端对应能力 | 结论及迁移边界 |
| --- | --- | --- |
| 会话未读；浏览器 `unread-thread-ids-by-host-v1` | `thread/list`、`thread/read`、`thread/readState/update`、变更通知 | 本次完成。运行活动仍由后端记录；页面确认阅读时写回后端。 |
| 置顶成员与顺序；`globals.pinned-thread-ids`，`thread-pins.ts`、对话工具各有写入口 | `threadSection/list`、内置 Pinned、`thread/section/move`、`thread/list` 的 `section_position` | 可直接迁移。UI 和工具现在共用一个 Yard 文件，但该文件与后端 section 是两个权威来源。迁移须处理两端既有置顶和顺序，按执行主机操作。 |
| 项目名称、根目录、创建／修改时间；`local-projects`、`remote-projects`，初始化来自 `projects.json` / 桌面状态 | `project/list/read/create/import/update/delete`；`Project.roots/name/metadata` | 可迁移主体。旧路径 ID、远端项目 ID 要映射到各主机的后端项目 ID；跨主机聚合仍属于 Yard。初始化文件迁移完成后应退出日常读取。 |
| 会话归属；`thread-project-assignments`、归属主机映射 | `Thread.projectId`；`thread/metadata/update.projectId`；`project/import.threads` | 可迁移归属。`projectId:""` 清除归属；不能把 `project/move` 当成会话迁移接口，它调整项目顺序。 |
| 项目顺序；`project-order`、`unified-sidebar-project-order-v1` | `Project.position`、`project/move {projectId,beforeProjectId}` | 同一主机内项目顺序可复用；跨主机、ChatGPT 项目混排需要保留合成顺序。 |
| 自定义会话分组的名称、成员、图标颜色；浏览器 `sidebar-custom-sections-v3` | `threadSection/*`、`Thread.section`、`thread/section/move` | 可迁移本地会话分组主体。快照已有后端分组路径，也有账号／版本／功能开关及 legacy 路径，不能看到接口名就认定 Yard 已接通。折叠状态、混入的项目／页面／云端项目、跨主机分组映射仍是客户端数据。 |
| 手动会话顺序；`sidebar-project-thread-orders`、`codex-sidebar-chat-order-v1`、`unified-sidebar-chat-order-v1`；置顶顺序兼容项 `app-server-pinned-thread-order-v1`、`unified-sidebar-pinned-order-v1` | 后端 section 成员的 `section_position`；支持按 `beforeThreadId` 移动 | 置顶／自定义 section 内可以迁移。协议没有“一个项目内部的独立手动顺序”字段，不能把所有项目顺序直接合并成单个 section 顺序。混合页面和云端项目的顺序也需保留。 |
| 待发送消息；`globals.queued-follow-ups`、界面 `Vdn` 的本地存储路径 | `thread/queue/add/list/update/delete/reorder/start` | 存在后端队列和本地持久队列两条实现。`Xjn` 同时检查版本、功能开关、临时会话与提交设置兼容性；部分消息仍会落到本地路径。要逐条区分已被后端接受的队列项、未确认提交和带特殊设置的待发送意图，迁移后不能重复发送。`queued-send-locks.ts` 只是内存发送锁。 |
| PR 附件记录；`pull-request-attachment-records-v3`、回填完成标记、`pull-request-chat-associations-v2` | `thread/attachment/add/list/remove`、`attachmentOwner/list` | 原界面已有原生附件写入与历史回填路径。记录中的附件主体有重复，工作树／PR 导航关联和迁移标记还有额外语义。先确认后端回填完整，再去掉持久主体副本。 |
| 定时任务运行 `status/turnId/summary/error`；`automations.sqlite.automation_runs` | `thread/read`、`thread/turns/list`、运行通知 | `summary/error` 和已存在轮次的完成状态是持久派生副本。调度状态 `starting/uncertain/released`、执行领取和恢复决策由 Yard 负责。可缩小投影字段，不能删除整个运行记录。已完成记录也需要考虑会话被删除后的历史展示。 |
| 定时任务收件箱 `readAt/archived` | 会话未读接口、`thread/archive/unarchive` | 当前是另一套已读／归档语义；收件箱接口直接写运行记录，普通会话归档又会镜像到运行记录。若产品语义是“会话已读／归档”，应统一；若要表达“结果已复核／收件箱已隐藏”，应保留并明确命名。此次未改这套状态。 |
| 远端会话摘要；浏览器动态键 `remote-thread-summaries-v3:<host>` | `thread/list/read` 和通知 | 持久派生缓存包含标题、目录、时间、运行状态及旧未读字段；不能用旧未读字段覆盖后端 receipt。先区分该快照的 cloud host 分支和 Yard SSH 路径，再缩小或移除缓存。 |
| 会话权限／模型等选择缓存；`agent-mode-by-host-id`、`config-derived-agent-mode-by-host-id`、`heartbeat-thread-permissions-by-id`、composer model 项 | `config/read`、`thread/read/resume`、`thread/settings/update`、`permissionProfile/list` | 已有会话的有效设置以后台为准；创建前的选择、最近使用和显示偏好属于客户端。缓存的“推导默认值”与最终权限不能混用。当前模型与配置写入经 `provider-routing.ts` 转发后端，并未把完整秘密配置复制到全局状态。 |
| 项目／会话 writable roots、workspace hints、projectless 输出目录 | `Project.roots`、会话 cwd、后端权限／运行工作区设置 | 路径有重叠，语义不同。`thread-workspace-root-hints` 和输出目录包含创建前意图与 projectless 行为；`projectless-thread-ids` 与显式归属是两个独立字段。先按已存在会话／待创建会话拆开，再去掉可由后端恢复的部分。 |

关键实现入口：[server.ts](../src/native/server.ts)、[thread-projects.ts](../src/native/thread-projects.ts)、[thread-pins.ts](../src/native/thread-pins.ts)、[native-app-tools.ts](../lib/native-app-tools.ts)、[automations.ts](../src/native/automations.ts)。界面分支证据位于固定快照的 `Ffa/Rfa/Xjn/Vdn/rMn/Sh/oJn` 等函数，所有适配继续放在项目自有模块，未修改上游快照。

目前 Web RPC 白名单尚未接通 `project/*`、`threadSection/*`、`thread/section/move`。后端具备能力，迁移仍需补齐宿主服务／RPC 转发及通知适配。审计用隔离 CLI 直接读取项目、section、队列和附件接口，分别核实后端可用性。

## 额外保存、但有独立用途的状态

| 对象与落点 | 当前用途与判断 |
| --- | --- |
| SSH 连接；`codex-managed-remote-connections`、`remote-connection-auto-connect-by-host-id` | 从 `.codex-global-state.json` 初始化后，Yard 独立保存和编辑。OpenSSH 仍解析 alias、端口与 identity；存在 App → Yard 的一次导入边界。当前协议的 `remoteControl/*` 是设备连接／配对，未提供等价 SSH profile CRUD。不能直接替换。 |
| 连接组顺序、远端 cwd、所选主机与项目 | 属于跨主机导航、自动连接及下次创建位置。主机 ID 映射应随项目迁移收敛，选择和折叠状态保留。 |
| 项目图标颜色、项目置顶；`project-appearances`、`pinned-project-ids`；会话 emoji／颜色 `sidebar-thread-metadata` | 项目 `metadata` 可以承载约定字段，但协议没有这些 UI 字段的专用语义；`ThreadMetadataUpdateParams` 也没有任意 emoji／颜色字段。可以另行统一存储约定，不能算已有等价后端实现。 |
| 定时任务定义与调度；`automations.sqlite`、`automation-owner.sqlite` | 任务规则、时区、下次触发、幂等领取与服务所有权。当前导出的请求集合没有定时任务 CRUD；会话队列不能代替周期调度。所有权库只承担排他锁。 |
| Web Push；`browser-notifications.json`、浏览器 PushManager | 服务端保存 VAPID、订阅、设备偏好、投递结果、待观察 turn 和去重 ID；浏览器保存订阅句柄。后端提供运行事实，Yard 负责脱离网页后的通知投递。watch 是恢复游标／投影，不应承担会话已读语义。 |
| 客户端转发；`port-forwarding-rules`、浏览器设备关联 | 保存来源服务、接收设备、规则与客户端选择。运行进程／SSH 隧道状态只在服务内存中；不属于 app server 会话数据。 |
| Chrome；`workbench.chrome-client.v1`、服务内存中的配对和页面租约 | 访问设备身份与连接所有权。`workbench.browser-comments.v1` 是尚未提交的元素评论，属于用户草稿；提交后的对话内容进入后端。 |
| 草稿、prompt-history、文档／图片上下文、client-thread-bindings、draft-thread-identities | 尚未发送的内容和乐观会话 ID 映射。后端队列只接收明确入队的消息，不能代替普通编辑草稿。成功绑定后的旧映射可按已有上限回收。 |
| 文件上传目录、附件转存、projectless 工作目录 | 保存实际文件；需要从访问浏览器传到执行主机。后端 thread attachment 对象存的是引用／payload，不能代替文件字节。临时副本的生命周期与引用清理应独立治理。 |
| 模型供应商显示启停、catalog owner；`model-provider-enabled-by-host-id`、`model-catalog-provider-by-host-id` | Provider 定义来自 `config/read`，模型来自后端、所选 catalog 或 provider；60 秒目录缓存只在内存。Yard 额外保存显示启停和 catalog 归属。生成的 DeepSeek catalog JSON 是固定模型描述的派生产物，不是第二份用户配置。 |
| 功能配置缓存；服务端 `configuration-snapshot/`、浏览器 `workbench-statsig` IndexedDB、旧 `statsig.*` localStorage | 外部功能配置的匿名启动基线、刷新缓存与稳定身份；权威源不是 app server。当前 provider 优先读 IndexedDB，仍回退到旧 localStorage；旧键可能与新缓存并存，属于可清理的迁移遗留。迁移必须保留 stable ID／session 语义，不能直接全删。 |
| 界面偏好、宠物、分屏、文件树、tab、diff、侧栏折叠、最近访问、引导与调试项 | 保存于 `native-state.settings/globals` 或 `native-atoms`。属于显示／编辑体验。通用 `set-setting`、`set-global-state` 和 persisted-atom 接口允许扩展键，不能根据某次运行的键集合建立永久删除白名单。 |
| PR 缓存、MCP 工具目录缓存、外部 Agent 导入进度 | 后端或外部系统的投影、历史回填与恢复标记。应有失效／上限规则；迁移完成的标记可收尾清理。插件与 MCP 的实际配置、安装状态通过后端接口，不另建 Yard 插件数据库。 |
| `cloud-*`、`aeon-*`、`orbit-*`、`space-*`、`page-*`、ChatGPT 会话／账号项 | 固定界面包含的云产品数据、草稿与缓存。Yard 独立 CLI 的已支持流程不能据此被判成“已经维护这些云服务”；通用浏览器存储可能保留它们。与云服务的重叠须逐功能验证，不能拿本地 app server API 代替其语义。 |
| `tools:configure` 写入的 Codex 配置与备份、构建资源／静态 manifest | 显式注册写回现有 Codex config；备份用于回滚。构建资源、固定 vendor 和压缩缓存是交付／性能产物，不是用户会话权威库。 |

## 存储入口覆盖

服务端业务状态的直接写入口已逐一检查：`server.ts` 的通用 globals/settings、`thread-projects.ts`、`thread-pins.ts`、`native-app-tools.ts`、`model-providers.ts`、`pet-overlay.ts`、`port-forwarding.ts`、`automations.ts`、`notifications.ts`；文件字节由 `files.ts` 处理。`hosts.ts` 只读桌面导入，配置快照加载器只读匿名捕获。

浏览器自有写入口包括 `browser-host.ts` 的 `native-atoms`、`statsig-storage.ts` 的 IndexedDB／旧 localStorage、`browser-bridge.ts` 的评论／设备标识、`port-forwarding-view.tsx` 的本设备关联，以及原界面的 persisted-atom 实现。会话历史、终端、provider 路由、发送锁、Chrome 配对、资源缓存还保留进程内状态；这些不形成新的跨重启权威记录。

固定界面导出的 86 个全局键按下面的语义核对。列出键名不代表 Yard 的当前流程会写入该键；实际运行只抽取键名对照，未导出值。

| 范围 | 全局键 |
| --- | --- |
| 项目主体与迁移 | `local-projects`、`remote-projects`、`app-server-project-id-by-legacy-project-id-by-host`、`app-server-projects-migration-by-host`、`app-server-pending-project-deletions-by-host` |
| 归属与工作区 | `thread-project-assignments`、`thread-project-membership-host-ids`、`projectless-thread-ids`、`thread-workspace-root-hints`、`thread-projectless-output-directories`、`project-writable-roots`、`thread-writable-roots`、`active-workspace-roots`、`electron-saved-workspace-roots`、`electron-workspace-root-labels`、`project-files` |
| 置顶、顺序、外观、选择 | `pinned-thread-ids`、`app-server-migrated-pinned-thread-ids-by-host`、`pinned-project-ids`、`sidebar-project-thread-orders`、`sidebar-thread-metadata`、`project-order`、`project-appearances`、`selected-project`、`selected-remote-host-id`、`active-remote-project-id`、`connection-group-order`、`open-in-target-preferences` |
| 连接与运行入口 | `codex-managed-remote-connections`、`remote-cwds-by-host-and-workspace`、`remote-connection-max-retry-attempts`、`remote-connection-auto-connect-by-host-id`、`remote-connection-analytics-id-by-host-id`、`remote-project-connection-backfill-completed`、`host-id-remote-control-allowed`、`added-remote-control-env-ids`、`codex-mobile-has-connected-device`、`queued-follow-ups`、`persisted-atom-state` |
| Git 与工作树偏好 | `git-branch-prefix`、`git-always-force-push`、`git-create-pull-request-as-draft`、`git-pull-request-merge-method`、`git-pr-poll-interval-seconds`、`git-review-mode`、`git-show-sidebar-pr-icons`、`git-worktree-root`、`git-commit-instructions`、`git-pr-instructions`、`git-pr-watch-auto-merge`、`git-pr-watch-instructions`、`worktree-upstream-refresh-mode`、`worktree-auto-cleanup-enabled`、`worktree-auto-cleanup-unpackaged-override-enabled`、`worktree-keep-count` |
| 通知与入口显示 | `notifications-turn-mode`、`notifications-permissions-enabled`、`notifications-questions-enabled`、`notifications-dot-enabled`、`ia-waiting-on-user-followup-seconds`、`ambient-suggestions-enabled`、`codex-micro-agent-source`、`codex-micro-layout`、`mac-menu-bar-enabled`、`dock-icon-preference`、`reduced-motion-preference`、`hotkey-window-projectless-default-enabled` |
| 身份、引导、模型入口 | `statsig-stable-id`、`viewed2025-09-15-full-chatgpt-auth-nux`、`viewed2025-09-15-apikey-auth-nux`、`windows-wsl-reminder-dismissed-date`、`show-copilot-login-first`、`use-copilot-auth-if-available`、`copilot-default-model`、`desktop-app-beta-preferences-by-account-id`、`desktop-first-seen-at-ms` |
| 浏览器、插件与调试 | `global-dictation-force-lock-debug-enabled`、`debug-chrome-pages-enabled`、`primary-runtime-update-jitter-ms`、`site-creator-bundled-plugin-auto-install-disabled`、`browser-use-bundled-plugin-auto-install-disabled`、`computer-use-bundled-plugin-auto-install-disabled`、`image-guided-assets-bundled-plugin-auto-install-disabled`、`browser-annotation-screenshots-mode`、`browser-download-directory`、`browser-download-prompt-enabled` |

浏览器还使用动态键和分片记录，例如远端摘要、草稿、搜索上下文与服务缓存。此次额外核对了会改变归属结论的持久族：未读、两类置顶顺序、自定义分组、项目／聊天顺序、队列、附件回填、权限默认值、会话描述、turn 置顶、用户活动时间和远端摘要；普通 tab／diff／折叠偏好及云产品前缀按上表中的职责保留。`thread-descriptions-v1`、`pinned-conversation-turns-v1`、`thread-user-activity-times-v1` 分别属于客户端描述、消息定位收藏和本人的访问时间，当前协议没有等价的原生字段。

## 验证与后续实施顺序

`npm run test:read-state:cli` 使用独立 CLI、loopback Responses provider、独立数据目录及两个 Chromium context，覆盖初始／完整列表、自动已读、手动未读、浏览器间同步、外部客户端修改后的同步与即时重排、重载、后台完成和旧值清理，并读取项目、section、队列与附件接口。证据保存在忽略的 `.local/thread-read-state/`。便携测试另覆盖 revision 冲突、旧响应覆盖、SSH 主机缓存和手动顺序保留。

后续优先合并置顶、项目目录／归属、项目顺序及自定义 section；每个执行主机各自迁移，页面保持聚合。接着核实实际队列分支和提交兼容条件，完成 PR 附件回填收尾。定时任务收件箱需要先确定“已读”与“已复核”的产品语义，再决定是否共用 receipt。运行状态和摘要投影最后按断线、重启、会话删除三个恢复场景缩减。

审计覆盖当前源码和上述固定版本的已识别持久化入口。通用存储接口接受动态键，插件、外部网站及尚未接通的云产品不具备一个永久封闭的状态集合；这些边界明确保留，后续新增适配仍需检查其持久化来源。
