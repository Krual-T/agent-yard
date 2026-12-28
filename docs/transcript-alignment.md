# 会话转录与原版 App 的行为对齐

本文说明 agent-yard 的 turn transcript 为什么曾经把工具块挪到回复上方，以及现在如何按原版 App 的数据流对齐。行为比对基线是本机安装的 Codex App `26.1212.32238`（版本见 `/usr/lib/chatgpt/resources/linux-package-metadata.json`，`AGENTS.md` 已同步）。仓库内打包的运行时快照（例如 `runtimes/app-tools/26.1013.40934/`、固定界面资源与校验脚本）仍记录在各自版本上；本文的行为结论以 `26.1212.32238` 的逆向与 unit fixture 为准。

## 1. 问题根因：折叠被做成了“移动”

截图里的现象是：用户发出一条消息后，agent 先给了一段可见回复，随后又出现工具调用和补充说明；在最终状态里，工具活动跑到了那段回复的上方。

原版 App 的模型里，**每一行的原始顺序永远不变**。折叠只是给行加一个 `sectionKey`，然后由 section 的展开状态决定 body 行是否隐藏；section 的 header 渲染在该 section 第一行之前。原版不会为了把工具聚在一起而改变行的位置。

agent-yard 旧实现走的是另一条路：先把 transcript 投射成扁平的 `blocks`，再把连续的 `activity` 合并成一个块，最后把这个合并块插到回复之前。一旦合并跨过了 `commentary`/`answer` 这个边界，工具看起来就跑到了回复上面。这不是 UI 样式问题，而是数据层在折叠时做了重排。

用一个假数据把两条路径摊开：

```text
输入 items：
  [prompt, command cmd1, commentary a, command cmd2]

原版四层流水线：
  ① 角色：prompt=bubble, cmd1=work, a=commentary, cmd2=work
  ② layout/fold：同一个 slice 里，commentary 在还没有 readable reply 时
     才是 readable-reply；a 是第一个 readable reply，留在顶层；
     cmd1 和 cmd2 都是 work，标记为 fold。
  ③ 行状态与折叠：turn 已结束，cmd1 和 cmd2 共享 recap:initial；
     行顺序仍然是 prompt -> cmd1 -> a -> cmd2，没有任何行被搬动。
  ④ entries/sections：在第一个折叠行 cmd1 之前插入 header，
     cmd1 和 cmd2 带 sectionKey=recap:initial，a 保持 sectionKey=undefined。
  React：折叠时显示 prompt -> header -> a；展开时显示
         prompt -> header -> cmd1 -> a -> cmd2。

旧 Yard：
  扁平 blocks 里出现过 [prompt, activity(cmd1), answer a, activity(cmd2)]；
  consolidated 逻辑发现 answer 前有 activity、answer 后还有 activity，
  于是把 cmd2 并入前面的 activity 并删掉答案后的块，
  最终变成 [prompt, activity(cmd1,cmd2), answer a]，工具跑到了回复上方。
```

现在 Yard 的输出保持原行序：

```text
[prompt, header(recap:initial), cmd1(activity), a(answer), cmd2(activity)]
```

`a` 的 `sectionKey` 始终是 `undefined`；折叠/展开只切换 section 状态，不改变 `blocks` 的相对顺序。

另一个常见情况是同一 slice 里出现多个 commentary 或 final：

- 只有第一个 `commentary` 能成为 readable reply，之后的 `commentary` 都是 fold；
- `final` 永远尝试成为 readable-reply，并取代 slice 里更早的 readable reply，使之前的 `commentary` 或 `partial_answer` 折叠；
- 如果一个 slice 里有 `final`，它留在顶层；没有 `final` 时，最早那一条可读回复留在顶层。

## 2. 原版四层流水线

混淆代码里的名字只作定位，真正要对齐的是每一层在算什么。Yard 的实现集中在 `packages/agent-core/src/conversation/`。

```text
App Server 原始 items
  │
  ├─① 角色分类（E1qr.O / Usao.K / fceG.J / Host eI）
  │     userMessage / hookPrompt / steeringUserMessage -> bubble
  │     agentMessage -> final / commentary / work
  │     工具与系统项 -> work 或 keep
  │
  ├─② layout + folded ids（fceG.O / fceG.k）
  │     按 user bubble 切 slice
  │     bubble -> start-slice
  │     final -> readable-reply
  │     commentary -> slice 还没有 readable reply 时是 readable-reply，否则 fold
  │     work -> fold（final 总会成为 readable-reply，并取代更早的 readable reply）
  │     keep -> keep
  │     每个 slice 删除最后一个 readable-reply 后，其余 readable/fold 行加入折叠集合
  │
  ├─③ 行级状态与折叠（WSJu.T / W4He.U / W4He.v / Z8hx.Z）
  │     working / answering / finished / interrupted
  │     recap（哪些行属于同一个折叠段）、activity 状态、响应 tail
  │     Host 已隐藏的行（empty commentary、silent DONT_NOTIFY）不参与 slice/fold
  │     只改状态和标签；不搬动行
  │
  ├─④ entries + sections（Z8hx.x）
  │     在 section 第一行前插入 header entry
  │     给 row 打 sectionKey
  │     disclosure section 折叠时隐藏 body 行；inline section 没有折叠控制
  │
  └─ React 渲染（fQEu.D）
        按 entries 顺序渲染；header、row、tail、footer 各自在正确位置
        同一 sectionKey 共享一个展开状态
```

对应到 Yard 文件：

| 层 | 原版 | Yard |
| --- | --- | --- |
| ① 角色 | `E1qr.O`、`Usao.K`、`fceG.J`、Host 转换表 | `turn-display-model.ts`：`appServerItemRole`、`userMessageRole`、`classifyAgentMessageRole` |
| ② layout/fold | `fceG.O`、`fceG.k` | `displayLayoutForRole`、`displayItemEntries`、`foldedRowKeys` / `foldItemIds` |
| ③ 行状态/折叠 | `WSJu.T`、`W4He.U`、`W4He.v`、`Z8hx.Z` | `turn-transcript.ts`：`transcriptResponse`、`collapseTranscriptRows`、`buildTurnTranscriptRows` |
| ④ entries/sections | `Z8hx.x`、`Usao.b`、`Usao.W` | `buildTurnTranscriptEntries`、`turnSectionDisclosure`、`turnTranscript` |
| 渲染投影 | `fQEu.D` | `turn-timeline.ts`：`turnTranscriptBlocks`；`conversation.tsx` + `turn-activity.tsx` |

### 数据结构

```ts
// 原始协议输入（packages/protocol）
type AppServerItem =
  | { id: string; type: 'userMessage'; content?: unknown; steeringStatus?: ... }
  | { id: string; type: 'agentMessage'; phase?: 'commentary' | 'final_answer' | 'partial_answer'; text?: string }
  | { id: string; type: 'commandExecution'; status?: string; command?: string }
  | { id: string; type: 'mcpToolCall'; server?: string; tool?: string; result?: unknown }
  | { id: string; type: 'todo-list'; plan?: Array<{ step: string; status: string }> }
  | ...;

// 层①：已做角色分类的行（turn-transcript.ts）
type TurnTranscriptRow = {
  key: string;                 // 仍是 item.id
  role: 'bubble' | 'commentary' | 'final' | 'work' | 'keep';
  item: AppServerItem;
  displayText: string;
  hidden: boolean;
  preparing: boolean;          // 本地待提交的 prompt
  pendingAnswer: boolean;      // 空回复占位
  boundaryOnly: boolean;
  userBubble: boolean;
  startsSlice: boolean;
  sourceIndex: number;         // 原始位置，永远不改
  commandRow: boolean;
  runningWork: boolean;
  compacting: boolean;
  recap?: TranscriptRecap;     // 折叠后挂在行上的共用 recap 元数据
  activity?: TranscriptActivityStatus;
};

// 层②/③之间：折叠只补 recap / activity，行位置不变
// 层④：entries 里插入 header，row 获得 sectionKey
type TurnTranscriptEntry =
  | { kind: 'header'; sectionKey: string }
  | { kind: 'row'; row: TurnTranscriptRow; sectionKey?: string; hidden: boolean; ... };

// UI 投影：TurnBlock 只带 sectionKey 与 header 信息，不重新分组
type TurnBlock =
  | { kind: 'prompt' | 'question' | 'plan' | 'answer' | 'status'; key: string; sectionKey?: string; ... }
  | {
      kind: 'activity';
      key: string;
      sectionKey?: string;
      sectionHeader?: boolean;   // 该块是 section 的 header / 控制行
      headerOnly?: boolean;      // 无 body
      headerKind?: 'disclosure' | 'inline-recap';
      recapLabel?: string;
      recapDescription?: string;
      recapHeaderAction?: unknown;
      responseStatus?: unknown;
      sectionCollapsed?: boolean;
      ...
    };
```

## 3. 为什么工具会出现在回复上方（旧实现 vs 新实现）

旧版 `turn-timeline.ts` 拿到的是一组扁平的 `DisplayItemEntry`，然后：

1. 用 `displayLayoutForRole` 判断每个 entry 是 readable 还是 fold；
2. 连续累积 fold entry，遇到 prompt / answer 等边界时 flush 成 `activity` block；
3. `consolidated` 阶段在同一个 slice 里发现 `answer` 前有 activity、`answer` 后还有 activity 时，把后面的 activity 的 `itemIds` 并进前面的 activity，把 `previous.before` 设成 `answer.key`，再把后面的 activity 删掉。

对 `[prompt, cmd1, a, cmd2]`，旧版先得到 `[prompt, activity(cmd1), answer(a), activity(cmd2)]`，随后把 `cmd2` 并进 `cmd1`，得到 `[prompt, activity(cmd1,cmd2), answer(a)]`。于是 `cmd2` 在视觉上跑到了回复 `a` 上方。根因是在扁平 block 层重排，违反了原版“行顺序不变”的不变量。

现在的 `turnTranscriptBlocks`：

- 逐条按 `transcript.entries` 顺序遍历；
- 遇到 `header` 就发射 `headerOnly` 的 activity header；
- 遇到 `row` 就按原顺序发射 prompt / answer / activity / images / plan / question；
- folded 行仍然带 `sectionKey`，只是 React 在 `sectionCollapsed` 时把它们过滤掉；
- 展开/折叠只改变 section 状态，不改变 `blocks` 中的相对顺序。

在 React 层（`conversation.tsx`）：

- `sectionExpanded(sectionKey)` 决定某个 disclosure section 是否显示 body；
- `blocks.filter(...)` 保留所有 header，过滤掉处于折叠状态 section 的 body block；
- `renderedAnswerIds` 只从**过滤后实际渲染**的 blocks 里计算，避免折叠 section 里的 answer 被 `TurnActivity` 重复渲染；
- 同一 `turn.id + sectionKey` 共享一个 `workOpen` 状态；summary 恢复后 sectionKey 可能从 `disclosure` 变成 `recap:initial`，因此额外记录 `turn.id` 级 override，保证用户刚点开的 section 在 full 数据到达后仍保持展开。

### summary 恢复的具体走法

```text
摘要输入（paginated summary）：
  [prompt first, prompt follow-up, final answer]

投影结果：
  [prompt first,
   prompt follow-up,
   headerOnly(sectionKey=disclosure, headerKind=disclosure),
   answer final answer]

点击 header：
  TurnActivity.open -> headerOnly + restorePrompts
  -> TurnStream.readActivity(turn.id) 拉取完整 items
  -> conversation.setRestoredTurns(turn.id, saved)
  -> 重新 turnTranscriptBlocks(fullItems)
  -> [prompt first, header(recap:initial), work body, prompt follow-up,
      work body, answer final answer]

因为 workOpen 里同时写了 turn.id 级 override，
  full 数据到达后 recap:initial 仍是展开的，用户不会看到自己刚点开的 section 又合上。
```

## 4. 协议适配的边界

原版有两层模型，Yard 直接拿 App Server 的原始 item，因此不能把 Host 的逻辑和 Webview 的逻辑混在一起：

- **Host 转换层**：负责把 `hookPrompt`、`steeringUserMessage`、`functionCallOutput`、`mcpToolCall` 等转成 webview 看到的 `user-message`、`assistant-message`、`exec`、`patch`、`mcp-tool-call` 等。比如：
  - 空 `hookPrompt` 不会生成 `user-message`；非空才会成为可见 prompt 并清空 `currentAssistantMessage`；
  - 只有 delegation / automation 的 `functionCallOutput` 会被转成 user-message，其余在进入 transcript 前就被过滤；
  - `automation_update` 的 dynamic tool 会先在 Host 层被转成 `automation-update`（`dz1I.Q` 保留项），`send_async_message` 会按 Host 规则转成外部 `assistant-message` 或投递状态；它们不会以普通 `dynamic-tool-call` 进入 Webview。`isHostRetainedMcpItem` 只描述 MCP 调用的 Host 保留表，不混进 `keepsMcpItem`。
- **Webview 角色层（两遍）**：
  - 第一遍 `E1qr.O` 给出原始角色：`mcp-tool-call` 只在 MCP app URI、automatic approval reviews、approval-never 错误时 `keep`；`commandExecution` 永远是 `work`，运行状态由 `runningWork` 决定；其余多数工具默认 `keep`。
  - `NQNw.c` 再把 raw item 转成 activity unit，并过滤掉不产生 unit 的情况：空 query 的 `web-search`、`hiddenInConversation` 的 dynamic tool（本版本只有 `update_up_next`）、未完成或 `unsupportedOpenAIForm` 的 `mcp-server-elicitation`、`approved` 的 `automatic-approval-review`，以及不在 `dz1I.L` / switch 表里的保留项。这些行在 `buildTurnTranscriptRows` 中直接标为 `hidden`，不会再留下空 Work 行。
  - 第二遍 `Usao.k` 只对 activity unit 重算角色：`standalone` 的 message 用第一遍角色；`user-input-response` 未完成时 `keep`、完成后 `work`；`dynamic-tool-call` 只有 `finalize_environment`（`namespace` 为 `codex_app` 或 null）保持 `keep`（`handoff_thread` 是 standalone 单元但仍折叠进 Work）；`mcp-tool-call` 只在 MCP app URI 或 approval-never 错误时保持 `keep`；`realtime-transcript` / `browser-card` / `dot-forward` 始终 `keep`；其余 unit 在 turn 未结束且位于最后一个 completed final answer 之后时保持 `keep`，否则一律 `work`。`currentAssistantMessage`（`MJjm.d`）按表判定：`r[type] === true` 的类型清空当前 assistant，`false` 或未列出的类型保留。
- **Work 头归属**：`turnTranscriptBlocks` 不再用“第一个 body activity block”推断 Work 头。只有 disclosure section 的 `sectionHeader`、inline recap row 或 `ownsWorkHeader`（活动 turn 中第一个非 disclosure 的 work group）会渲染 Work 头；keep 行或 disclosure 的 body block 不会重复渲染第二个 Work 头。
- **回答操作条归属**：原版 `fQEu.D` 把 turn 级操作条（Copy、Branch 等 `tj.R`）放在整轮末尾的 footer（仅 voice reply 时挂到对应 row），中间 commentary 行的 `lh` 不带操作条。Yard 现在也只给最后一个 answer block 渲染 `MessageActions` / Branch，折叠进 Work 的 commentary 行只保留正文。
- **空 Work 行**：只包含 reasoning 的 work block 在保存态没有可渲染的 body 行，`TurnActivity` 直接返回空，不再输出一个空 `yard-source-turn-activity` 节点额外撑开 Work 头和正文之间的间距。
- **图片 gallery**：`imageView` 在同一 user slice 内合并成一个 `Viewed N images` 行，位置在第一次出现处；遇到下一个 user bubble 重置（`udV3`）。
- **Host 外部消息投影**（`host-item-projection.ts`）：Orbit `send_message` / `send_voice_memo`、Slackbot / Teamsbot `send_message`、legacy Aeon/Orbit ChatGPT、legacy iMessage/Messages、`async_message.send_async_message` 按原版 Host 规则转换成 `assistant-message`，保留原始行位置；其中 Slackbot/Teamsbot 替换原始 MCP 行，其余在原行之后追加外部消息。转换结果带 `externalDelivery`（provider、state、channel、attachmentCount）或 `aeonImessageAction` / `nativeMessage`，由 `external-delivery-status.tsx` 渲染投递状态。
- **`todo-list` 数据流**：`turn/plan/updated` 同时写入最新 `todo-list` item；同一 turn 固定使用 `todo-list:<turnId>`，`patchTurn` 合并后只保留最新一份。只有 turn 为 `interrupted` 且最新 todo 仍有 `inProgress` 步骤时，才由 `stoppedPlanFooterRow()` 作为 footer 追加到 response tail 之后（`TodoListCard`）；运行中和已完成状态下 todo 不进 transcript，输入框上方由 `TurnPlanControls` 根据 `latest.plan` / 最新 `todo-list` 展示环形进度。
- **工具 activity 状态**（`activity-status.ts`）：`buildTurnTranscriptRows` 为原始工具行生成 `TranscriptActivityStatus`，覆盖命令读取/列目录/搜索、文件变更、网页搜索、MCP 与 dynamic tool、subagent、上下文压缩和 Python 执行；`transcriptActivityLabel()` 统一 core 与 UI 的文案，`tool-status immediate` 和 `live` 保持各自优先级，不再在 React 层压成 "Working"。
- **工具图标与动画**（`activity-status.ts` + `activity-glyph.tsx` + `activity-sprites.ts`）：核心层从原始 item 推导 `icons: { original, alternate }`，与 26.1212.32238 webview 的 `dI55` 图标表一致。命令按解析出的动作和路径选择：`read` 会解析 `.codex/skills`、`.agents/skills`、插件缓存下的 `SKILL.md`，系统内置的 `internal-knowledge` 走 `readInternalKnowledge`，其他技能走 `readSkill`，普通读取走 `readFile`；`search` 走 `searchFiles`，`listFiles` 走 `listFiles`；未分类命令在中断时走 `stopCommand`，匹配非回环 `curl` GET 时走 `searchWeb`，其余走 `runCommand`。补丁在只有 `visualizationActivities` 且没有 `changes` 时走 `visualize`，否则走 `editFiles`；网页搜索走 `webSearchActivity`；MCP 按 `browserUse`/`computerUse`/`computer-use`/`codex` 分别选 `useBrowser`/`useComputer`/`runCommand`；dynamic tool 没有图标对。只有带 `alternate` 的图标在运行中动画，其余保持静态。
- **spritesheet 渲染机制**：`activity-glyph.tsx` 保留始终存在的静态 SVG（`data-yard-icon`，供无障碍与既有校验选取），活动时叠加动画层。素材直接使用从 26.1212.32238 `webview.asar` 复制进 `public/activity/` 的官方 WebP（每帧 64×64，按 16px 显示）：`code-searching` 120×1/1.2s、`code-thinking` 100×1/1.66667s、`computer` 90×2/3s、`deep-research` 100×1/1s、`history` 90×1/1.5s、`image-generation` 100×4/4s、`image-scanning` 100×1/1.66667s、`internal-knowledge` 120×1/1.2s、`memory` 90×1/1.5s、`navigate` 90×1/1.5s、`web-search` 100×1/1.66667s。CSS 用 `mask-image` + `background-color: currentColor` 着色，并逐字复用官方 keyframes：`code-searching`/`deep-research`/`history`/`internal-knowledge`/`web-search` 走 `across` + `steps(columns)`；`code-thinking` 走 `hold-code-thinking`；`computer` 走 `hold-computer`；`memory` 走 `hold-memory`；`image-generation` 走 `hold-image-generation`（四行逐段停留）；`image-scanning` 走 `hold-image-scanning`；`navigate` 走 `hold-navigate`；`reading` 复用 `memory.webp`、`reading-turn` keyframes、`.6s` 周期和 `-243ms` 延迟，并在 active 结束后等当前循环走完、停在末帧再退回静态图标；`search` 不是 WebP，按原版渲染 10 帧内联 SVG 透镜（半径 `[3.91, 3.83, …, .04]`，160×16 条带）并用 `lens-turn`（`.4s`、`steps(10)`、首尾停顿）逐格平移。`active` 由行的真实状态（含 `ActivityGroup` 的 exploration/settled）传入；`animateIcon: false` 时不切换动画；图片按原版用 `new Image()` + `decode()` 预加载，未就绪时保持静态图标；页面隐藏时暂停，`prefers-reduced-motion` 或 `data-reduced-motion="true"` 时直接回退静态 SVG；两层之间用 150ms 透明度过渡。
- **reasoning tool_icons 与 `memory`**：原版的 `memory` 图标对不由工具行触发，而由 reasoning 的 `metadata.tool_icons` 触发（`book-open`、`/images/ecosystem/apps/personal_context/icon.png` → `{ original: 'memory', alternate: 'memory' }`；同表还含 `globe`、`code`、`computer`、`edit-files` 等）。Yard 在 `activity-status.ts` 提供 `activityIconsForToolIcons()`，并在运行中的 thinking caption 上按同一规则渲染最多两个前导 glyph，只有第一个带 `alternate` 的图标在 reasoning `inProgress` 时播放动画。本地 App Server 的 reasoning item 当前通常不带 `metadata.tool_icons`，因此没有该字段时不会显示图标。
- **仍有差异的部分**：官方 26.1212.32238 的 glyph 注册表还定义了 `deep-research`、`history`、`image-generation`、`image-scanning`、`navigate` 五张 sprite，但当前 `webview` 的 transcript 活动解析表没有把它们映射到任何工具 item；Yard 已完整接入这五张素材、尺寸和 keyframes，同样不编造 item 触发条件。素材和 keyframes 已与 26.1212.32238 逐项对齐，但还没有自动化的逐帧像素比对；静态图标轮廓仍沿用 `activity-icons.tsx` 中已有的适配版本。
- **上下文压缩图标**（`contextCompaction`）：原版 `context-compaction` 使用静态 text-select 图标（`alternate: null`），运行中与完成后都不切换 loader/对勾；Yard 已改为同一静态图标，保留手动/自动/中断三种文案。

### 双 Work 头与 worked-for 计时（对齐原版 26.1212.32238）

- 根因：`turn/completed` 常携带 `itemsView: "summary"`。旧实现把它覆盖到 live turn 上，`conversation.tsx` 于是把已有完整 items 的 live turn 判成 summarized，`sectionState` 又把它强制成 `disclosure`，与已经生成的 `recap:initial` 同时出现两个 Work 头；刷新后走 saved full 路径即恢复正常。
- 修复：`turn/completed` 只更新状态、错误和计时，不覆盖 live turn 的 `itemsView` 与已累积 items；`turn-transcript` 只有在既没有 `continuationSection`/fold、也没有 `recap` 行时，summary 才会强制 `disclosure`。saved summary 的恢复入口保留，live stream 不再额外生成 disclosure 头。
- `worked-for` 按原版 `785732` 合成：开始时间取 `turnStartedAtMs ?? firstTurnWorkItemStartedAtMs`；完成态结束时间取终端 assistant answer 的 `finalAssistantStartedAtMs`（不是 `completedAt` / `durationMs`），`durationMs` 只作为历史 fallback；`working` 用开始时间 tick；`firstTurnWorkItemStartedAtMs` 在首个非 `userMessage`/`hookPrompt` item 到达时记录；`finalAssistantStartedAtMs` 跳过 phase 为 null 的 `item/started`，由 `item/completed` 补记。
- 状态：服务端返回的 `interrupted`/`cancelled` 按原版映射到 `unknown` → `Activity`；只有本客户端发起的停止（`markInterrupted` / `interruptedByThisClient`）显示 `You stopped` / `You stopped after ...`。

## 5. 开发原则：怎样写“对齐原版”的代码

1. **按行为对齐，不按混淆名硬抄。** 先问清楚“这个函数输入是什么、输出是什么、对下游状态有什么影响”，再决定 Yard 里的数据结构和命名。混淆名只放在注释里做溯源，不进入业务 API。
2. **遵守四层分离，不把多层塞进一个函数或 UI。**
   - 角色分类只决定 `bubble / commentary / final / work / keep`；
   - layout 只决定 `start-slice / readable-reply / fold / keep`；
   - 折叠只补 `recap` / `activity` 状态；
   - section 只插入 header 和 `sectionKey`；
   - React 只按顺序渲染和按 section 过滤。
   任何一层都不要用“最终显示效果”反推另一层的职责。
3. **保持行顺序是第一不变量。** 折叠永远是“隐藏 body”，不是“把行搬到一起”。如果某个需求看起来需要重排，先检查是不是在错误层做了决定。
4. **先跑通基线，再优化。** 遇到成熟参考实现（原版 App、标准协议）时，先按原行为写通并跑回归测试；不要在跑通前顺手简化或“优化”结构。之后再根据真实瓶颈和用户确认逐项迭代。
5. **UI 不猜状态。** 哪些行属于同一个 section、section 是 disclosure 还是 inline、哪些 answer 已经渲染，都由数据层（`turnTranscript`）给出；React 不通过相邻 block 的 kind 去推测分组。
6. **协议适配点单独记录。** Host 转换表和 Webview 角色表分开；版本基线（`AGENTS.md` / `docs`）和实际逆向版本不一致时明确写出，不静默改配置。
7. **用具体假数据验证。** 每个行为结论至少配一个最小输入 → 期望输出序列的测试（`test/unit/workspace-turn-transcript.test.ts`、`workspace-turn-timeline.test.ts`、`workspace-turn-display.test.ts`）；不要用“看起来对齐了”或“完全对齐”作结论。
8. **不提前宣称全覆盖。** 每轮交付写清楚本轮验证范围、未覆盖的 Host 转换项和需要用户确认的版本/配置差异。
9. **对齐机制，不拿替代实现凑视觉。** 原版用数据流 + CSS `mask-image` + spritesheet 时，Yard 就复现这条链路，只把资源换成自绘素材；不要用几段形状动画或静态图改名来冒充同一机制。先确认真实输入、输出和状态切换点，再决定 Yard 里的最小实现。

## 6. 本轮验证

截至 2026-12-18，接手后的自动化基线已复核：

- `npm run typecheck` 通过；
- `npm test` 通过，655 项测试全部通过（上一轮基线）；
- 本轮双 Work 头 / worked-for 对齐后复跑：`npm run typecheck` 通过，`node --test test/unit/*.test.ts` 全部通过，5 个 transcript 重点回归文件全部通过；
- 用真实复现 turn 数据验证：`summarized` 为 true / false 时都只生成一个 `recap:initial` Work 头；
- 活动 sprites 的资源尺寸、帧数和时长校验已包含在完整测试中。

这组结果确认数据层的行序、折叠、恢复和活动状态没有回归，但不替代原版 App 的逐项视觉比对。以下差异仍需在同版本、同字体、同视口和同缩放条件下取截图核对：

- SVG 活动图标各帧的具体形状与节奏；
- 运行中工具状态文案；
- `externalDelivery` 状态行在深色主题和窄屏下的排版；
- 环形进度与 stopped-plan footer 的具体间距。

```bash
npm run typecheck
npm test
node --test --test-reporter=spec \
  test/unit/workspace-transcript-alignment.test.ts \
  test/unit/workspace-turn-display.test.ts \
  test/unit/workspace-turn-timeline.test.ts \
  test/unit/workspace-turn-transcript.test.ts \
  test/unit/workspace-turn-state.test.ts
```

重点回归用例：

- 工具/commentary 被折叠后仍保持原始行序（`workspace-turn-timeline.test.ts`）；
- 一个 slice 只留最后一个 readable reply，其余 reply/work 进入同一个 `recap:initial`；
- summary 展开后从 `disclosure` 切换到 `recap:initial`，`workOpen` 的 turn 级 override 保持展开；
- `currentAssistantMessage` 的 `MJjm` 全表清空规则（`true` 清空，`false` 与未列出保留）、steering bookkeeping、空 hook 与非可见 `functionCallOutput`；
- 第二遍角色计算（`Usao.k`）：completed turn 的 `imageView` / dynamic tool / subagent / collab 折叠进 Work，`userInputResponse` 完成前后切换，`update_up_next` 隐藏、空 query `webSearch` 不产生空 work 行；
- 截图场景的双 Work 头回归：disclosure header 只有一份，4 个 `imageView` 和命令折叠进同一个 Work group，active inline group 的 `ownsWorkHeader` 不被 keep 行抢走；
- `isRunningWorkItem` 的 `eCUJ.X` 别名与 subagent group；
- keep 行原位置渲染、footer 位于 tail 之后、折叠 section 只隐藏 body；
- `todo-list` 只保留最新项，`in_progress` 兼容，interrupted + in_progress 才进入 footer；
- Orbit / Slackbot / Teamsbot / Aeon / iMessage / async message 投影保持原行序，Slack receipt 只在聚合后指向同一 channel/team/thread 时暴露链接；
- 工具 activity 文案与 `immediate` 优先级按原始 item 推导；
- `turn/completed` 的 summary 不覆盖 live full 视图，带 `recap:initial` 的实时流不再额外生成 disclosure 头（双 Work 头回归）；
- `worked-for` 的起止时间、`firstTurnWorkItemStartedAtMs` / `finalAssistantStartedAtMs` 生命周期，以及 `interruptedByThisClient` 才显示 `You stopped` 的状态映射。

仍存在的数据/UI 差异：

- **刻意交互增强（实时多工具滚动窗）**：与 Codex App 默认将连续工具组折叠为单行不同，Yard 在多工具组处于运行态（`phase !== 'summary'` 且 `items.length >= 2`）时默认展开 `.yard-source-live-activity`（224px 限高、顶部渐隐、贴底自动滚动、组头显示汇总与 `· N steps` 计数，失败工具标红且长步骤显示耗时），在该组切入 `summary` 时自动收拢；运行中手动折叠仅作用于当次 live 阶段，若用户点开了子工具详情则收拢时保留展开，不改变 `agent-core` 原始行序与单工具 `contentOnly` 契约；
- `I3PO` 的 live group 逻辑尚未完整移植：`I3PO.L` 的 live header 选择（`summary` / `active` / `between-tools`）、`I3PO.I` 的 completed/pending 拆分、`I3PO.C` / `I3PO.$` 的单工具 standalone 折叠，以及 `I3PO.Y` 的 `mcp-tool-call` / process / chat scope 合并目前还是 Yard 的简化版；
- `mcpServerElicitation`、`worktreeInit`、`browserCard`、`dotForward`、`realtimeTranscript`、`historyGap`、`streamError`、`systemError`、`strictReviewNotice`、`autoReviewInterruptionWarning`、`externalEvent`、`dilReasoning` 在数据层会按 `Usao.k` 成为 unit / work 或 keep，但 Yard 的 `TurnActivity` 还没有对应的视觉节点；其中 `mcpServerElicitation` 完成后的行在原版会显示在 Work 内；
- `handoff_thread` 在原版是 `standaloneInConversation` 的 dynamic tool，Yard 目前仍把它和普通工具一起放进 `ActivityGroup`；
- 图片 gallery 目前按 section 合并，原版是在整个 user slice 内合并（跨 section 的连续 `imageView` 会拆成两个 gallery）；
- Python execution 文案已对齐 `Analyzing` / `Analyzed` / `Analysis errored` / `Analysis paused`，但 `activity-status.ts` 在 completed 状态下仍把 response 状态归为 `thinking`，尚未按原版 row 文案逐项核对。

仍需与运行中的原版 App 逐项做视觉对比的部分：SVG 动画各帧的具体形状与节奏（当前按原版各动画时长和步骤做了等价实现，但没有逐帧对照）、运行中工具状态文案、`externalDelivery` 状态行在深色/窄屏下的排版、环形进度与 stopped plan footer 的具体间距。
