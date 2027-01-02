## v0.65.1

- test(sidebar): cover transient host-disconnect recovery and dismissible error alert
- fix(sidebar): clear transient host-disconnect errors on reconnect and decouple background section sync
- test(web-ui,mobile): verify safe-area bleed, overlay drawer gestures, and touch long-press
- fix(web-ui,mobile): eliminate bottom safe-area gap and use overlay sidebar drawer

## v0.65.0

- test(i18n,settings): add locale resolution, SSR lang and settings model tests
- feat(web-ui,i18n): redesign settings across viewports and unify workspace locale

## v0.64.1

- fix(ui): eliminate welcome engine-switch, motion toggle, and PR tab layout shifts

## v0.64.0

- fix(ui,files): clear composer dock, preserve mobile drag transition, and avoid daemon lstat
- test(ui,files): cover directory zip archive and touch UX polish contracts
- feat(ui,files): polish touch micro-interactions, selection dock, and directory zip download

## v0.63.0

- feat(ui): add official outline icons for Codex and Antigravity in new-chat switcher

## v0.62.2

- fix(transcript): keep plain async replies visible when restoring a live turn

## v0.62.1

- fix(build): bundle automation recurrence worker for standalone slim releases

## v0.62.0

- test(host-server): cover headless thread unsubscribe lifecycle and superagent polling and card subscriptions
- feat(host-server): unload finished headless Codex threads and upstream superagent routing and polling fixes

## v0.61.0

- test(release): cover explicit publishing, atomic push and bounded shutdown
- feat(release): gate main pushes, roll back failed releases and bound host shutdown
- fix(acp): align ACP composer Enter and Ctrl/Cmd+Enter follow-up behavior with Codex
- fix(test): prevent integration test hangs from ACP socket leaks and cleanup order
- test(fonts): cover multi-weight static font-weight range mapping
- fix(fonts): map multi-weight static families to nearest-neighbor CSS weight ranges
- feat(sidebar): default project preview rows to 10
- test(fonts): cover archive upload, variable weights, caching, and bootstrap
- fix(ui): center compact floating composer text on button axis
- feat(fonts): support family archive upload, variable weights, and bootstrap
- fix(ui): keep full-view panels full-height behind floating composer
- fix: re-probe LibreOffice Writer lazily when unavailable at startup
- fix: speed up inline math scan, hide task list bullets and detect split LibreOffice Writer
- test: cover Markdown live decorations, PDF interactions and Word conversion routes
- feat: window Markdown previews and unify high-DPI PDF and Word reading
- test(ui): cover ACP slash-command chips and user message tokenization
- fix(ui): render ACP slash commands as chips and measure outer turn width for quote previews
- test(ui): verify <quote> serialization, message chips and inline-mention attrs
- feat(ui): serialize response quotes as <quote> and restore inline-mention styles
- docs(release): document slim release, blue-green supervisor reload and ACP isolation
- fix(ui): persist and restore open file tabs across session switches

## v0.60.0

- test(update): add contract and blue-green reload test suite
- feat(update): align slim release, blue-green reload and rollback with sub2api

## v0.59.2

- fix(acp): fix slash command/skill insertion and keyboard menu selection

## v0.59.1

- fix(conversation): keep answered questions resolved across sparse history refreshes

## v0.59.0

- test(acp): cover daemon persistence, MCP retries and service upgrades
- feat(acp): separate persistent ACP daemon backend and conditional service upgrade

## v0.58.0

- test: verify inline response quotes, source jumps and language preferences
- feat(ui): keep response quotes inline and jump back to the exact passage

## v0.57.0

- feat(acp): show context compaction lifecycle for Antigravity /compact

## v0.56.0

- fix(yard-mcp): preserve superagentToken when parsing socket caller
- feat(web-ui): auto-expand live multi-tool activity window and collapse by group
- fix(superagent): bind per-thread caller token for stdio yard-mcp auth

## v0.55.0

- test(acp): cover native elicitation/create question form lifecycle
- feat(acp): support native elicitation/create question forms
- fix(host-server): make server, yard-mcp and superagent close() idempotent
- test(superagent): add unit and integration suite for super-agent runtime
- feat(superagent): add native event-driven super-agent runtime
- fix(ui): remove ACP engine badge icon from sidebar thread rows
- feat(ui): add draggable conversation width setting in Appearance
- refactor(yard): rename legacy native-* modules by domain responsibility

## v0.54.0

- test(acp): cover interactive question card and cross-turn lifecycle
- feat(acp): add interactive question card and in-place answer lifecycle

## v0.53.0

- test(acp): keep active cron separate from completed timer work
- test(acp): cover inline schedule projection and summary restore
- feat(acp): keep scheduled timers inline in transcript

## v0.52.1

- fix(acp): honor HOME and explicit home in isExecutableAvailable

## v0.52.0

- test(acp): cover plan proposal scoping, antigravity tool dialects, and adapter lineage reconciliation
- feat(acp): fix plan proposal trigger and consolidate antigravity dialect & lineage adapter
- test(acp): add composer alignment, ProseMirror serialization, and plan workflow tests
- feat(acp): align ACP composer with shared ProseMirror editor, toolbar layout, and plan workflow
- test(acp): add sidechat lifecycle, adapter meta, and queued transfer coverage
- feat(acp): fix sidechat loading, option sync, system prompt, and queued transfer
- feat(transcript): align single-tool folding with Codex App and fix semantic/SSH command icons
- fix(transcript): derive ownsActivityGroup so working turns defer recaps inline

## v0.51.1

- fix(acp): auto-discover harness CLIs in ~/.local/bin and keep a stable service PATH

## v0.51.0

- test(conversation): add command semantics, SSH unwrapping, and activity status coverage
- feat(conversation): upgrade command semantics, SSH unwrapping, and Codex-aligned activity labels

## v0.50.2

- test(acp,providers): add blind contract tests for streaming order, ACP delivery, and model providers
- fix(acp,providers): keep streaming order, monotonic ACP eventSeq, and accurate provider catalogs

## v0.50.1

- fix(acp): remove 30m session/prompt timeout and guard active sessions from reload and eviction

## v0.50.0

- test(acp): add blind contract tests for unified panel links and ACP phase 2 workflows
- fix(acp): promote active preview tab, isolate Codex links, clean label and hydrate real transcripts
- feat(acp): unify file/session panel links and add ACP replay hydration & workflows

## v0.49.0

- test(acp): add blind contract and integration tests for ACP decoupling and P0 tool UX
- fix(acp): clean residual AGY rules, honor rawArgs fallback and fix isLast schedule state
- docs(readme): refine v2 with Codex+ACP engine, yard-mcp OAuth & thread lineage
- feat(acp): decouple dialect and host adapter layers with P0 tool UX fixes
- docs(readme): redesign landing-page README with visual assets and ecosystem links

## v0.48.1

- fix(sidebar): keep B1 lineage pill clickable on hover alongside quick actions

## v0.48.0

- feat(sidebar): backfill transcript lineage and add mark-all-read across sidebar

## v0.47.0

- fix(sidebar): restore lineage filtering and ACP startup UX
- test: isolate lineage stdio env and cover filter edges
- feat(lineage): add thread lineage and ACP UX
- test: cover lineage B1 and ACP dialect contracts

## v0.46.0

- style(feishu-calendar): align dialog checkboxes horizontally and use compact two-column rows
- fix(web-ui): wire automation recovery handler and expose holiday/series rules in calendar settings
- feat: add Feishu calendar triggers and ACP automations
- test(automations): add independent tests for ACP scheduled tasks and Feishu calendar triggers

## v0.45.0

- test(yard-mcp): narrow AcpMcpServerSpec union in root typecheck
- fix(yard-mcp): align Codex session config with local HTTP URL and guard transport clashes
- test: close ACP eviction and local MCP gaps
- fix(host): reconcile browser notification watches
- fix: evict idle ACP sessions and add local Yard MCP HTTP
- feat(usage): add harness diagnostics dashboard
- fix(host): apply direct model catalog to all new sessions
- fix(mcp): avoid unsupported findLastIndex
- feat(mcp): upgrade yard control plane observability

## v0.44.0

- feat(mcp): support host-scoped stdio mounts in yard-mcp-http
- feat(mcp): support merging stdio MCP tools into primary yard-mcp-http endpoint
- fix(mcp): drop form-action 'self' CSP so Chrome follows OAuth 302 redirect
- feat(mcp): support mounting additional stdio MCP servers in yard-mcp-http
- chore(mcp): log HTTP request method, path, and status in yard-mcp-http
- feat(mcp): add OAuth 2.0 Streamable HTTP gateway (yard-mcp-http)

## v0.43.1

- fix(acp): isolate ACP processes by cwd and normalize agy alias

## v0.43.0

- feat(web-ui): add hook trust controls and pending hook review notice

## v0.42.0

- fix(conversation): unwrap shell wrappers, keep ssh user, and pass locale
- feat(usage): redesign analytics with model metrics, session titles, and bilingual UI
- feat(conversation): translate ssh and python exec_command labels

## v0.41.0

- fix(web): restore disclosure state and tighten ACP summaries
- refactor(web): share transcript turn rendering
- feat(web): unify Codex and ACP chat engine surfaces
- feat(acp): preserve summary diffs and link inline subagents
- feat(acp): unify right-side workspace panels, sidechats, subagents, diffs, and external active status

## v0.40.1

- fix(web-ui): align summary transcript offset and soften top scroll scrim

## v0.40.0

- feat(acp): auto-sync external sessions, reload stale history, and support fork/unread/delete/markdown

## v0.39.1

- fix(yard): only disable configured codex_app MCP and bundled plugin

## v0.39.0

- feat(yard): promote Yard ProjectStore, unify yard-mcp harness API, and drop duplicate codex_app injection

## v0.38.1

- perf(acp): lazy-load folded turn activity and eliminate duplicate replay snapshots

## v0.38.0

- feat(acp): add long-press send options, ACP steer/queue, wait timer UI, and model recovery

## v0.37.1

- fix(transcript): tune sliding turn window to 3/+2/8 and guard scroll direction

## v0.37.0

- feat(transcript): add shared bounded sliding-window viewport and reusable message navigation rail

## v0.36.0

- feat(acp): add multi-ACP harnessId registry and @ workspace file mentions

## v0.35.0

- feat(acp): translate ACP tool calls and reuse native TurnActivity UI

## v0.34.0

- feat(acp): align ACP composer with native Yard primitives, Full access, effort slider, images, and slash commands

## v0.33.0

- feat(mcp): add unified yard-mcp host and stdio bridge for Codex and ACP

## v0.32.0

- feat(acp): integrate Antigravity (ACP) into main Yard workspace

## v0.31.0

- feat(ui): remove top workspace tab strip

## v0.30.1

- fix(acp): use full workspace width, real project paths, and clean rail icon

## v0.30.0

- feat(acp): integrate Antigravity ACP agent workspace

## v0.29.3

- fix(transcript): stop duplicate Work header and align worked-for timing

## v0.29.2

- fix(yard): keep background sidebar and conversation refresh active
- fix(yard): improve WebSocket heartbeat and reconnect

## v0.29.1

- fix(transcript): align work headers, image groups and action bars with the Codex App
- docs: record transcript alignment verification

## v0.29.0

- feat(activity): complete official activity sprite set and memory trigger
- fix(activity): align tool icon animations with official sprites

## v0.28.0

- fix(activity): render tool icon alternates with CSS mask spritesheets
- feat(activity): align tool icon animations and compaction glyph

## v0.27.0

- feat(transcript): complete Codex App transcript alignment

## v0.26.0

- feat(transcript): align turn transcript pipeline with Codex App

## v0.25.0

- feat(usage): add local Codex usage analytics dashboard with charts
- test(clipboard): isolate verification backends

## v0.24.2

- fix(conversation): align message model and rendering with Codex App

## v0.24.1

- fix(yard): keep proxied release checks alive across redirect hops

## v0.24.0

- feat(yard): cache provider balance and revalidate it in the background

## v0.23.3

- fix: reconnect auto-connected ssh hosts

## v0.23.2

- fix(yard): read provider usage for base urls without /v1 and retry slow balance checks

## v0.23.1

- fix(yard): replace the download spinner with a falling arrow
- fix(yard): draw the downloaded update icon as an upright rocket

## v0.23.0

- feat(yard): split update downloads and restarts in the sidebar

## v0.22.4

- fix(yard): honor update proxy for package downloads

## v0.22.3

- fix(yard): install the packaged Windows computer host

## v0.22.2

- fix(yard): keep legacy Windows pipe compatibility explicit
- refactor(yard): rename codex-yard identifiers to agent-yard

## v0.22.1

- fix(yard): label the new SSH connection dialog

## v0.22.0

- feat(yard): match pinned chat icon, title fade and connection colors

## v0.21.0

- fix(yard): pick project provider filter from the model catalog and allow multiple providers
- fix(yard): keep in-progress turns visible and tune settings typography
- chore: update standalone repository and release references
- feat(yard): add in-app updates and polish workspace UI
- fix(yard): include all providers in chat lists and add project provider filter
- feat: cache account rate limits in yard backend
- fix(navigation): detect partially hidden single prompts

## agent-yard/v0.20.2

- fix(yard): clear retry notice after progress

## agent-yard/v0.20.1

- fix(yard): align thinking activity state

## agent-yard/v0.20.0

- feat(yard): window Word pages, read PDFs by range and show document loading states

## agent-yard/v0.19.2

- fix(yard): align Word typography and continuous PDF rendering with desktop preview
- fix(yard): align PDF point scaling and Word page gutters, isolate sheet styles

## agent-yard/v0.19.1

- fix(sidebar): center the quota ring, retain recent balances and hide unavailable Mini

## agent-yard/v0.19.0

- feat(sidebar): make the USD balance ring limit configurable with a 2500 default

## agent-yard/v0.18.1

- fix(yard): use compact two-line cards for long pasted text

## agent-yard/v0.18.0

- feat(workspace): open project files from home and combine provider balance with settings

## agent-yard/v0.17.1

- fix(yard): group reply annotations in a composer pill and use a segmented selection menu

## agent-yard/v0.17.0

- feat(yard): quote reply selections in chat and side drafts and align rich composer rendering

## agent-yard/v0.16.1

- fix(yard): bound stream restoration and resume partial replies across connection changes

## agent-yard/v0.16.0

- feat(navigation): show the rail for two prompts or one offscreen prompt

## agent-yard/v0.15.1

- fix(yard): recover stream subscriptions and partial replies after browser disconnects

## agent-yard/v0.15.0

- fix(yard): reopen the project hover card after sidebar pin changes
- feat(yard): resume interrupted tasks from the empty composer

## agent-yard/v0.14.3

- fix(conversation): restore steered prompts omitted by CLI history summaries

## agent-yard/v0.14.2

- fix(yard): remove the header terminal toggle and reclaim tab space

## agent-yard/v0.14.1

- fix(yard): replace tab scroll arrows with a hidden tabs menu

## agent-yard/v0.14.0

- feat(yard): compose and reorder UI and code font fallbacks with live preview

## agent-yard/v0.13.3

- fix(yard): separate workspace controls and move chat actions to the active tab menu

## agent-yard/v0.13.2

- fix(yard): share the open-door home silhouette across rail states

## agent-yard/v0.13.1

- fix(yard): open explorer files in the workspace strip and reveal overflowing tabs
- fix(yard): anchor transcript edges while resizing panes and flatten chat titles

## agent-yard/v0.13.0

- feat(yard): preview themes and pair font choices with sizes in Appearance

## agent-yard/v0.12.1

- fix(conversation): count folded follow-ups and keep unanswered prompts visible

## agent-yard/v0.12.0

- feat(yard): show account quota, avatar and filled icons on the navigation rail

## agent-yard/v0.11.1

- fix(network): scope environment proxy to opted-in services and update checks

## agent-yard/v0.11.0

- feat(yard): animate sidebar folds and show more with interruptible transitions

## agent-yard/v0.10.3

- fix(network): use system proxy settings for browser push by default

## agent-yard/v0.10.2

- fix(yard): expose upload and searchable previews in each font picker

## agent-yard/v0.10.1

- fix(conversation): keep earlier turns and show optimistic prompts during edits
- test(settings): return via workspace rail after checking routes

## agent-yard/v0.10.0

- feat(network): choose service proxies and show SSH connection progress
- feat(yard): add workspace rail, persistent chat tabs and inline file previews

## agent-yard/v0.9.1

- fix(yard): save project visibility immediately and animate leaving selection

## agent-yard/v0.9.0

- feat(yard): add bundled and uploaded fonts and migrate preferences to yard-state.json

## agent-yard/v0.8.2

- fix(yard): show pinned chats first and align project visibility controls with sidebar

## agent-yard/v0.8.1

- fix(conversation): fold mid-turn user messages with Work

## agent-yard/v0.8.0

- feat(yard): choose visible sidebar projects, group pinned projects and respect Recents filters

## agent-yard/v0.7.2

- fix(yard): preserve remote host when fetching sidebar projects

## agent-yard/v0.7.1

- fix(yard): retain active conversation streams across navigation and sync side chat state

## agent-yard/v0.7.0

- feat(yard): configure and test an update-only proxy for Linux and Windows hosts in WSL

## agent-yard/v0.6.1

- fix(yard): start scheduled WSL reliably and preserve proxies during slow updates

## agent-yard/v0.6.0

- feat(yard): publish GitHub Releases and check for verified upgrades in Settings and CLI

## agent-yard/v0.5.1

- fix(yard): replay buffered events on resume, deduplicate image cards and align tree icons

## agent-yard/v0.5.0

- feat(yard): guide WSL users through systemd setup before installing

## agent-yard/v0.4.1

- fix(yard): discover Codex in remote nvm installations over noninteractive SSH

## agent-yard/v0.4.0

- feat(yard): publish checked main changes automatically and let users upgrade independently

## agent-yard/v0.3.2

- fix(yard): restore Markdown lists, file icons and preview pane layout
- fix(yard): keep recovered activity above streaming replies
- fix(yard): preserve consecutive follow-up order and contain mobile pane scrolling

## agent-yard/v0.3.1

- fix(yard): keep streamed work before the final reply during history merges
- fix(yard): align activity icons, sidebar controls and work disclosure
- fix(yard): preserve file tree hierarchy and align toolbar icons and activity shimmer

## agent-yard/v0.3.0

- feat(yard): add release retention, startup reuse, MCP repair and version reporting
- feat(yard): split host and web workspaces and add document readers

