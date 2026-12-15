---
type: Research Record
title: DARPA 37 个工具的公开协议逐项对照
description: 以后端 738bf369 为基线，逐项列出当前公开 input/output、最小修改提案和示例，区分完整结果与聊天摘要
status: draft
sources:
  - resource: conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511
    author: human:tang-shaokun
  - resource: command://ssh/fayu-dev-tsk/2026-10-20-tool-protocol-audit-738bf369
    author: process:codex
generated:
  by: agent:jarvis
  at: "2026-12-15T20:35:48+08:00"
---

# DARPA 37 个工具的公开协议逐项对照

基线为 2026-10-20 实读的 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，`develop@738bf369`，后端工作区干净。本文比较后端发给界面的公开展示协议；模型调用参数和模型获得的原始工具结果不等于这里的 `input/output`。

“改后”全部是提案，尚未修改 DARPA 实现、数据库或服务。名称、数字、网址和 ID 均为源码推导的示意数据，没有运行业务测试。取舍依据见[设计推演的当前建议](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md#当前建议与适用边界)。

只看当前改后协议时，使用 [2026-10-21 全部工具示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)。该页按后端 `49092423` 核对工具清单与近期行为，采用当前 DARPA 检索仅统计文档的规则，并逐项给出 render 示例；本页保留 `738bf369` 的基线对照。

## 阅读约定

保留现有 `ToolExecutionPayload`：

```ts
{
  tool_name: string;
  zh_name: string | null;
  input: unknown;
  output: unknown | null;
  child_thread_id: string | null;
  // evidence 继续按既有存储、评测条件提供。
}
```

下面每项的 `I` 是公开 `input`，`O` 是**完整公开 `output`，即存储口径**。SSE 和历史列表会再做摘要，转换规则集中在文末；例如现在 Wiki 存储的 `{}`，到聊天里会变成 `{"detail_available":false,"detail_kind":"files"}`。运行中的 `output:null` 和 Cell 状态协议保持原样。

示例采用 JavaScript 对象写法，允许引用下方常量和展开未变化字段；实际传输是内联 JSON。表中明确写“片段”的地方只比较相关字段，不声称是完整响应。短 ID 如 `k1/d1/a1` 代表实际规范 ID，不是新增的短标识协议。

## 唯一共享的对象约定

```ts
type ToolObjectRef = {
  label: string;
  category: "file" | "document" | "web" | "image"
    | "skill" | "issue" | "item";
  key?: string;
  content?:
    | { type: "file"; file_id: string }
    | { type: "web"; url: string }
    | { type: "knowledge"; knowledge_base_id: string; document_id: string; chunk_id?: string };
  delivery?: true;
};
```

它只表达对象，不接管工具的状态、动作、计数、业务字段和专用交互。原来已经充分表达身份的智能体协议继续保留 `agent_id`，不再复制一套对象字段。

本文反复使用这些具体引用：

```js
F = {
  label: "调研笔记", category: "file", key: "file:f1",
  content: { type: "file", file_id: "f1" }
};
Fout = {
  label: "调研报告", category: "file", key: "file:f2",
  content: { type: "file", file_id: "f2" }, delivery: true
};
Img = {
  label: "流程图", category: "image", key: "file:f3",
  content: { type: "file", file_id: "f3" }
};
S = { label: "资料研究", category: "skill" };
W = {
  label: "项目介绍", category: "web", key: "web:https://example.org/program",
  content: { type: "web", url: "https://example.org/program" }
};
D = {
  label: "项目说明", category: "document", key: "knowledge:k1:d1",
  content: { type: "knowledge", knowledge_base_id: "k1", document_id: "d1" }
};
P = { label: "概念甲", category: "document", key: "wiki:k1:p1" };
R = {
  label: "人物工作方法", category: "document",
  key: "persona:winchell:references/人物工作方法.md"
};
Q = { label: "资料过期问题", category: "issue", key: "wiki-issue:k1:i1" };
```

`key` 是既有身份加资源作用域，不新增哈希；文件身份在所属会话范围使用。`file_id` 必须由实际 Workspace 公共 catalog 解析或登记，不能只计算一个 ID 就声称可预览。新文件写入前、解析失败、Skill、人物包参考文件及没有已实现打开入口的 Wiki 页面/问题可以只有名称。对象不复制所属会话的 `thread_id`。

`delivery` 仅对已经确认的交付物设置。普通写入不自动成为交付物；前端的已有交付卡片仍按对应工具行为消费。

## 文件、命令与图片：1—9

### 1. `read`：把展示路径换成对象引用

普通文件：

```js
// 现在
I = { file_path: "工作区/调研笔记" };
O = {
  success: true, file_path: "工作区/调研笔记",
  start_line: 1, returned_lines: 20, total_lines: 80,
  next_line_offset: 20, truncated: true
};

// 改后
I = { targets_preview: [F], target_count: 1 };
O = {
  success: true, files: [F], success_count: 1,
  start_line: 1, returned_lines: 20, total_lines: 80,
  next_line_offset: 20, truncated: true
};
```

Skill 分支单独保留：

```js
// 现在
I = { file_path: "“资料研究”技能" };
O = { success: true };
// 改后
I = { targets_preview: [S], target_count: 1 };
O = { success: true };
```

Skill 不进入业务文件阅读计数。普通文件失败仍为 `success:false`；改后可明确给 `files:[]`、`success_count:0`，输入保留失败目标的名称，不给目录或不存在的文件制造预览入口。正文不进入公开 `output`。

### 2. `write`：成功后返回真实文件，明确交付物

```js
// 现在
I = { file_path: "交付区/调研报告" };
O = { success: true, file_path: "交付区/调研报告" };
// 改后：新文件写入前尚无可打开的 catalog 条目
I = { targets_preview: [{ label: "调研报告", category: "file" }], target_count: 1 };
O = { success: true, files: [Fout], success_count: 1 };
```

写入正文继续隐藏。失败的 `suggested_path` 是建议名称，保留原业务字段并按普通文字呈现，不能当成已创建文件。

### 3. `edit`：返回被成功修改的同一文件

```js
// 现在
I = { file_path: "工作区/调研笔记" };
O = { success: true, file_path: "工作区/调研笔记" };
// 改后
I = { targets_preview: [F], target_count: 1 };
O = { success: true, files: [F], success_count: 1 };
```

替换文本继续隐藏。两次修改同一文件保留同一个 `key`，不按显示名称猜身份；修改失败的文件不计入成功文件数。

### 4. `glob`：普通搜索保持原样，只改 Skill 分支

```js
// 普通文件搜索：现在 = 改后
I = { topic: "查找调研资料" };
O = { success: true, total: 2, truncated: false, count: 2 };

// Skill 搜索输入：现在 → 改后
I_before = { path: "“资料研究”技能" };
I_after = { targets_preview: [S], target_count: 1 };
// 此分支结果保持原样
O = { success: true };
```

`total` 是本次返回的匹配数；当前上限为 200，`truncated:true` 不等于知道全量匹配总数。不扩大现有公开范围，原始文件列表和搜索表达式继续隐藏。

### 5. `grep`：补公开模式，避免计数单位出错

```js
// 现在：这次实际调用的是 count 模式，但公开 input 丢了模式
I = { topic: "查找预算相关内容" };
O = { success: true, total_matches: 5, total_files: 2, truncated: false, count: 5 };
// 改后
I = { topic: "查找预算相关内容", output_mode: "count" };
O = { success: true, total_matches: 5, total_files: 2, truncated: false, count: 5 };
```

`output_mode` 已是模型工具参数，本次只允许它通过公开投影。`files_with_matches` 的 `total_matches` 是文件数，`count` 模式是匹配次数，`content` 模式是命中行数。`truncated:true` 时只能描述本次返回值或下界。

Skill 输入同样由 `{"path":"“资料研究”技能"}` 或 `{"pattern":"“资料研究”技能"}` 改成 `{"targets_preview":[S],"target_count":1}`，结果仍为 `{"success":true}`。原始路径、正则和命中文本继续隐藏。

### 6. `bash`：普通执行保持原样，只改 Skill 分类表达

```js
// 普通执行：现在 = 改后
I = { purpose: "整理资料目录", command: "执行命令" };
O = { success: true };

// Skill 分支输入：现在 → 改后
I_before = { command: "“资料研究”技能" };
I_after = { targets_preview: [S], target_count: 1 };
// 此分支结果保持原样
O = { success: true };
```

不公开原始命令和 stdout，不为一次没有文件产物的命令制造结果对象。前端按 `category:"skill"` 处理准备动作，不再解析中文文案。

### 7. `view_image`：图片路径改为可验证的文件定位

```js
// 现在
I = { file_paths: ["工作区/流程图"] };
O = { success: true };
// 改后
I = { targets_preview: [Img], target_count: 1 };
O = { success: true, files: [Img], success_count: 1 };
```

当前公开结果不会包含图像二进制。新引用仍走现有文件预览；真实读取失败时不返回成功图片。

### 8. `image_reader`：同样补图片身份，保留分析的公开边界

```js
// 现在
I = { file_paths: ["工作区/流程图"] };
O = { success: true };
// 改后
I = { targets_preview: [Img], target_count: 1 };
O = { success: true, files: [Img], success_count: 1 };
```

多张图片按实际成功结果列举和计数。当前实现的整体失败不能凭输入图片数推定“部分成功”；只有执行端明确确认过的图片才进入成功结果。模型观察正文继续保持现有公开范围。

### 9. `check_manuscript`：只改目标定位，检查结果结构保留

```js
// 现在：无疑点的例子
I = { file_path: "工作区/调研笔记" };
O = {
  success: true, file_path: "工作区/调研笔记",
  visible_chars: 1200, groups: [], warning_count: 0
};
// 改后
I = { targets_preview: [F], target_count: 1 };
O = {
  success: true, files: [F], success_count: 1,
  visible_chars: 1200, groups: [], warning_count: 0
};
```

有疑点时继续保留 `groups[{code,name,count,locations:[{line,column,context}]}]`，详情仍用 `kind:"checks"`。`warning_count>0` 不代表工具失败；文件只用来定位被检查稿件，不另建检查数据模型。

## 引用校验、网页、知识与人物检索：10—19

网页来源的前后例子先定义一次：

```js
// 现在的完整公开来源
W0 = {
  title: "项目介绍", url: "https://example.org/program",
  summary: "项目目标介绍", source_kind: "web", source_index: 0
};
// 改后的同一个来源：保留摘要和详情位置
W1 = { ...W, summary: "项目目标介绍", source_index: 0 };
```

这里只替换名称、分类和内容定位。`summary/status/source_index/direct/type` 等仍有具体业务消费者的字段留在原位置。`source_index` 是本次工具详情的行位置，不是搜索账本的来源编号，也不能用作跨调用身份。

### 10. `verify_citations`：补文件身份，校验收据保持原样

```js
// 现在
I = { file_path: "工作区/调研笔记" };
O = { success: true, verified_count: 3, updated: true };
// 改后
I = { targets_preview: [F], target_count: 1 };
O = { success: true, files: [F], success_count: 1, verified_count: 3, updated: true };
```

`verified_count:3` 是引用数，`success_count:1` 是已校验文件数。`updated:false` 仍可能校验成功。失败继续保留 `success:false/error_code/requires_revision:true`，不把“需要修改”变成成功。

### 11. `web_search`：统一来源引用，其余不变

```js
// 现在
I = { topic: "项目目标" };
O = { success: true, sources: [W0], count: 1 };
// 改后
I = { topic: "项目目标" };
O = { success: true, sources: [W1], count: 1 };
```

`count` 是本次公开结果数，搜索命中不算已阅读网页。零结果可以是 `success:true,sources:[],count:0`。

### 12. `get_search_results`：补“有来源未找到”的事实

```js
// 现在：请求两个来源，实际只找到一个；missing_indices 已被过滤
I = {};
O = { success: true, sources: [W0], count: 1 };
// 改后
I = {};
O = {
  success: true, sources: [W1], count: 1,
  result_kind: "partial", success_count: 1, unavailable_count: 1
};
```

`unavailable_count` 来自原返回 `missing_indices` 的长度，不公开内部编号。全部找到用 `completed`，有成功也有缺失用 `partial`，有请求但全部缺失用 `unavailable`；空请求不算失败。现有 `success` 继续表达查询执行是否成功，`result_kind` 说明查询结果是否齐全。

这仍是恢复搜索记录，不计作重新搜索或读取网页正文。

### 13. `web_reader`：保留已有的部分成功协议

```js
// 现在：网页阅读的公开来源没有 summary
I = { urls: ["https://example.org/program", "https://example.org/missing"] };
O = {
  result_kind: "partial", total: 2, success_count: 1, unavailable_count: 1, count: 2,
  sources: [
    { title: "项目介绍", url: "https://example.org/program",
      source_kind: "web", source_index: 0, status: "read" },
    { title: "失效页面", url: "https://example.org/missing",
      source_kind: "web", source_index: 1, status: "unavailable" }
  ]
};
// 改后
I = {
  targets_preview: [
    W,
    { label: "https://example.org/missing", category: "web",
      key: "web:https://example.org/missing",
      content: { type: "web", url: "https://example.org/missing" } }
  ],
  target_count: 2
};
O = {
  result_kind: "partial", total: 2, success_count: 1, unavailable_count: 1, count: 2,
  sources: [
    { ...W, source_index: 0, status: "read" },
    { label: "失效页面", category: "web", key: "web:https://example.org/missing",
      content: { type: "web", url: "https://example.org/missing" },
      source_index: 1, status: "unavailable" }
  ]
};
```

这个工具的当前公开投影**没有自动添加 `success:true`**。新协议也不补重复状态。URL 尚无已确认标题时，输入 `label` 使用 URL；标题确认后可以更新。失败网页仍可有跳转地址，但不计入成功阅读数量。

### 14. `search_knowledge`：文档身份与打开位置分开

```js
// 现在：一条文档来源的协议片段
I = { topic: "项目目标" };
O = {
  sources: [{
    id: "c1", document_id: "d1", knowledge_base_id: "k1",
    title: "项目说明", source_kind: "document",
    source_url: "/knowledge-bases/k1?document=d1&chunk=c1",
    summary: "目标说明", source_index: 0
  }],
  count: 1
};
// 改后
I = { topic: "项目目标" };
O = {
  sources: [{
    ...D,
    content: { type: "knowledge", knowledge_base_id: "k1", document_id: "d1", chunk_id: "c1" },
    summary: "目标说明", source_index: 0
  }],
  count: 1
};
```

不同片段可以打开不同 `chunk_id`，文档 `key` 仍相同。本次不新增一套命中统计；`count` 沿用公开文档结果数，不拿它代替检索系统的片段数或全量命中数。

### 15. `read_knowledge_document`：已有目标预览改用共同引用

```js
// 现在：标题已经通过运行中目标事件解析
I = {
  knowledge_base_id: "k1", document_id: "d1", target_count: 1,
  targets_preview: [{
    title: "项目说明", source_kind: "document",
    source_url: "/knowledge-bases/k1?document=d1"
  }]
};
O = {
  start_line: 1, returned_lines: 40, total_lines: 100, next_line_offset: 40,
  sources: [{
    document_id: "d1", knowledge_base_id: "k1", title: "项目说明",
    source_kind: "document", source_url: "/knowledge-bases/k1?document=d1",
    summary: "正文开头摘录", source_index: 0
  }],
  count: 1, success_count: 1
};
// 改后
I = { targets_preview: [D], target_count: 1 };
O = {
  start_line: 1, returned_lines: 40, total_lines: 100, next_line_offset: 40,
  sources: [{ ...D, summary: "正文开头摘录", source_index: 0 }],
  count: 1, success_count: 1
};
```

真实知识库与文档 ID 由后端解析授权结果提供，前端不拆 URL，也不拿短句柄充当规范身份。读了一个行窗口不等于读完整篇；继续保留续读位置。

### 16. `search_darpa_knowledge`：修正项目、公告被混成文档的分类

```js
// 现在：项目结果片段。当前 source_kind 会统一写成 document
I = { topic: "自主系统项目" };
O = {
  sources: [{
    type: "program", id: "101", title: "项目甲",
    source_kind: "document", summary: "项目简介", source_index: 0
  }],
  count: 1
};
// 改后
I = { topic: "自主系统项目" };
O = {
  sources: [{
    label: "项目甲", category: "item", key: "program:101",
    type: "program", summary: "项目简介", source_index: 0
  }],
  count: 1
};
```

公告采用 `category:"item",type:"notice"`；文档采用 `D` 的结构。`type` 保留项目/公告的业务区别。没有已实现的对应打开入口就省略 `content`。`count` 可以包含不同类别，前端不能统称为“几篇文档”。

### 17. `read_darpa_knowledge_document`：与通用文档阅读使用同一身份

```js
// 现在
I = {
  document_id: "d1", target_count: 1,
  targets_preview: [{
    title: "项目说明", source_kind: "document",
    source_url: "/knowledge-bases/k1?document=d1"
  }]
};
O = {
  start_line: 1, returned_lines: 40, total_lines: 100, next_line_offset: 40,
  sources: [{
    document_id: "d1", title: "项目说明", source_kind: "document",
    source_url: "/knowledge-bases/k1?document=d1",
    summary: "正文开头摘录", source_index: 0
  }],
  count: 1, success_count: 1
};
// 改后
I = { targets_preview: [D], target_count: 1 };
O = {
  start_line: 1, returned_lines: 40, total_lines: 100, next_line_offset: 40,
  sources: [{ ...D, summary: "正文开头摘录", source_index: 0 }],
  count: 1, success_count: 1
};
```

后端从已有授权 scope 提供 `knowledge_base_id`。和第 15 项读的是同一份资料时，两者都使用 `knowledge:k1:d1`，避免被按工具名算成两份。

### 18. `list_darpa_related`：分类正确，并说明本次结果是否截断

```js
// 现在：当前组确实还有下一页，但公开结果丢了 has_more
I = { entity_type: "program", entity_id: "101" };
O = {
  sources: [{
    type: "document", id: "d1", title: "项目说明", direct: true,
    source_kind: "document", source_url: "/knowledge-bases/k1?document=d1",
    source_index: 0
  }],
  count: 1
};
// 改后：主体标题从原返回的 subject 解析
I = {
  targets_preview: [{ label: "项目甲", category: "item", key: "program:101", type: "program" }],
  target_count: 1
};
O = {
  sources: [{ ...D, type: "document", direct: true, source_index: 0 }],
  count: 1, truncated: true
};
```

`truncated` 来自原返回各组 `has_more` 的逻辑或，不猜全量总数。原执行端的组分页参数保持原样；本次不为聊天额外复制一套分页组件。`count` 只表示本次已返回的对象数；项目、公告和文档继续各自分类。

### 19. `persona_search_reference`：修正公开出处的分类

```js
// 现在：3 处命中，提取到 1 个公开网页出处
I = { topic: "项目判断方法" };
O = {
  path: null, matches: 3,
  sources: [{
    title: "项目介绍", source_url: "https://example.org/program",
    source_kind: "document", summary: "项目目标介绍", source_index: 0
  }],
  count: 1
};
// 改后
I = { topic: "项目判断方法" };
O = { path: null, matches: 3, sources: [W1], count: 1 };
```

修正出处为 `category:"web"`。`matches:3` 是本次返回的命中处数，`count:1` 是公开出处数；都不能声称阅读了三份资料。人物包路径与原文继续保持现有公开边界。当前最多返回 20 处命中，不声称这是所有命中。

## 人物阅读与智能体协作：20—25

### 20. `persona_read_reference`：人物资料与它引用的网页分别表达

```js
// 现在
I = { path: "references/人物工作方法" };
O = {
  path: "references/人物工作方法", matches: 0,
  sources: [{
    title: "项目介绍", source_url: "https://example.org/program",
    source_kind: "document", summary: "项目目标介绍", source_index: 0
  }],
  count: 1, success_count: 1
};
// 改后
I = { targets_preview: [R], target_count: 1 };
O = {
  reference: R, matches: 0, sources: [W1], count: 1,
  success_count: 1, next_offset: 8000
};
```

`reference` 替代原来的目标 `path`，`sources` 仍表示从本次资料片段中提取的公开出处。`next_offset` 来自原返回，`null` 表示本次已到末尾。人物包参考文件不在会话 Workspace 中，不伪造 `file_id`。`matches:0` 是现有共用投影的保留值，不用它判断阅读成败。

### 21. `spawn_agent`：保持原样

```js
// 现在 = 改后
I = { agent_display_name: "研究员", description: "查阅项目背景" };
O = { agent_id: "a1", state: "pending" };
```

已有 `agent_id` 可打开关联智能体，真实子会话关系继续用外层 `child_thread_id`。`pending` 表示任务已委派、尚未完成。没有必要再加 `success` 或重复的 `agent` 对象。

### 22. `send_message`：保持原样

```js
// 现在 = 改后，after_current 的队列回执
I = { agent_id: "a1", delivery: "after_current" };
O = { message_id: "m1", delivery: "after_current", state: "queued", turn_id: null, revision: null };
```

回执表示消息已进入既有队列，不表示对方已阅读或完成工作。消息正文继续隐藏。消息次数和接收智能体数量不混用。

### 23. `wait_agent`：保持原样

```js
// 现在 = 改后
I = { agent_ids: ["a1"], until: "all" };
O = {
  reason: "timeout",
  agents: [{ agent_id: "a1", turn_id: "t1", revision: 1, state: "running" }]
};
```

原生字段叫 `reason`，不是 `result_kind`。继续支持 `completed/message/timeout`；超时不表示智能体任务成功或失败。完整 `agents` 保存在公开结果，聊天摘要与 `kind:"agents"` 详情行为保持原样。

### 24. `cancel_agent`：保持原样

```js
// 现在 = 改后
I = { agent_id: "a1" };
O = { agent_id: "a1", state: "cancelling" };
```

已确认结束时返回 `state:"cancelled"`。这两个状态已有业务意义，不改成笼统的“成功”。

### 25. `list_agents`：保持原样

```js
// 现在 = 改后：列表可包含主智能体及其关联智能体，下面只列一项
I = {};
O = {
  agents: [{
    agent_id: "a1", parent_agent_id: "a0", assistant_id: "researcher",
    description: "查阅项目背景", state: "running", turn_id: "t1", revision: 1
  }],
  count: 1
};
```

继续显示观察时的状态，不把查询状态的动作计入研究成果数量。

## 专用交互：26—27

### 26. `ask_user_question`：保持原样

```js
// 现在 = 改后
I = {
  questions: [{
    question: "选择资料范围", header: "资料范围", multi_select: false,
    options: [
      { label: "项目甲", description: "仅处理项目甲", selected: false },
      { label: "项目乙", description: "仅处理项目乙", selected: false },
      { label: "其他", description: "", selected: false }
    ]
  }]
};
// 用户选择项目甲后
O = {
  questions: [{
    question: "选择资料范围", header: "资料范围", multi_select: false,
    options: [
      { label: "项目甲", description: "仅处理项目甲", selected: true },
      { label: "项目乙", description: "仅处理项目乙", selected: false },
      { label: "其他", description: "", selected: false }
    ]
  }]
};
```

当前问题没有 `id`，选项没有 `value`。公开结果是 `selected` 状态，不是原始的 `answers` 字典。等待期间仍为 `Cell.status=waiting_for_input,output:null`，沿用现有提交和恢复流程。

### 27. `update_task_board`：保持原样

```js
// 现在 = 改后
I = {
  items: [
    { content: "整理资料", status: "in_progress" },
    { content: "编写报告", status: "pending" }
  ],
  "更新原因": "开始整理资料"
};
O = {
  success: true, message: "任务板已更新",
  task_board: [
    { content: "整理资料", status: "in_progress" },
    { content: "编写报告", status: "pending" }
  ]
};
```

原始参数 `change_reason` 当前已经投影成中文字段 `更新原因`，本次保留，不顺手改名。规范化说明继续用可选 `notes`。任务项只有 `content/status`，不增加任务 ID、负责人或通用对象包装。

## Wiki：28—37

这十项的现有公开输入都是 `{}`。原业务层已经返回许多有用字段，主要问题出在公开白名单；下面恢复用户需要看到的目标、结果及范围信息，不公开整页正文和写入正文。

### 28. `wiki_read_page`：补页面身份、版本、读取范围和歧义

```js
// 现在：指定知识库且只读一个 slug
I = {};
O = { truncated: false };
// 多页/跨知识库返回时，当前公开 O 甚至是 {}

// 改后：单页、多页都公开为 pages
I = { targets_preview: [P], target_count: 1 };
O = {
  pages: [{
    ...P, slug: "concept/alpha", version: 2,
    truncated: false, content_offset: 0, next_content_offset: null,
    already_seen: false
  }],
  count: 1, ambiguous_slugs: {}
};
```

解析前 `targets_preview` 可以使用请求的 slug 作为纯文字名称，解析后再提供实际标题和身份。`count` 表示本次返回页面条目数，不等于新读取正文数。

跨库同名时，保留例如 `ambiguous_slugs:{"concept/alpha":["k1","k2"]}`；`pages` 可能同时含两个候选。重复阅读可能是 `already_seen:true` 且执行端本次没有再返回正文，前端不能写成“新读了两页”。缺失的 `already_seen` 按执行端明确的首次返回分支归一为 `false`。

### 29. `wiki_search`：恢复本次找到的页面

```js
// 现在
I = {};
O = {};
// 改后
I = {};
O = {
  pages: [{ ...P, slug: "concept/alpha", version: 2, summary: "概念甲的定义" }],
  count: 1
};
```

从原返回 `results[].items` 按规范页面身份合并本次重复项；重复 query 不重复计页，保留实际可用摘要。`count` 是本次返回的不同页面数。原工具没有全量 `total/has_more/next_cursor`，本次也不杜撰。

输入继续不公开原始 query，界面可以显示“搜索 Wiki 页面”。输出页面名已足以说明结果，不为统一协议增加一个新的模型 `topic` 参数。

### 30. `wiki_read_source_doc`：补来源定位和实际阅读范围

```js
// 现在
I = {};
O = {};
// 改后
I = { targets_preview: [D], target_count: 1 };
O = {
  sources: [{ ...D, source_index: 0 }], count: 1,
  total_chunks: 3, match_count: 1, selected_chunks: 1,
  reached_limit: false, next_result_offset: null, next_content_offset: null
};
```

规范文档 ID 来自原返回的 `id`，匹配字段准确名称是 `match_count`。上例只选中一个片段，不能称为读完整篇。当前引用可通过既有知识文档入口打开。

本次不把原始 `chunks[].content` 纳入公开输出；片段数、限制状态和续读位置用于说明实际阅读范围，原始片段阅读和续读仍属于执行端。

### 31. `wiki_write_page`：恢复已有写入收据

```js
// 现在
I = {};
O = {};
// 改后：更新已有页面
I = { targets_preview: [P], target_count: 1 };
O = { ...P, slug: "concept/alpha", version: 3, action: "updated" };
```

创建时 `action:"created"`；新页面输入在创建前只有已知名称，不提前编造页面 ID。结果保持平铺，不新增 `receipt`、`result` 或 `facts` 包装。正常返回的收据证明该写操作已完成，执行异常仍按既有 Cell 失败路径表达。

### 32. `wiki_replace_text`：补实际替换次数

```js
// 现在
I = {};
O = {};
// 改后
I = { targets_preview: [P], target_count: 1 };
O = {
  ...P, slug: "concept/alpha", version: 3, action: "replace",
  replacement_count: 2, affected_pages: []
};
```

上例修改一页、替换两处。这个工具只修改当前页，现有 `affected_pages` 为空，不应声称同时更新其他页面的入链。

### 33. `wiki_rename_page`：展示 slug 变化，保持页面身份

```js
// 现在
I = {};
O = {};
// 改后
I = {
  targets_preview: [P], target_count: 1,
  slug: "concept/alpha", new_slug: "concept/beta"
};
O = {
  ...P, slug: "concept/beta", version: 3, action: "rename",
  replacement_count: 0, affected_pages: ["index/overview"]
};
```

实际工具没有 `title` 参数：它修改 slug 和对应路径，标题仍是“概念甲”，`key` 仍是 `wiki:k1:p1`。`affected_pages` 是确实改写入链的页面 slug 列表；其中一项不等于又改名一页，也不能伪造出它的页面 ID。

### 34. `wiki_delete_page`：保留删除事实，名称不再提供打开入口

```js
// 现在
I = {};
O = {};
// 改后
I = { targets_preview: [P], target_count: 1 };
O = {
  ...P, slug: "concept/alpha", version: 3, action: "delete",
  replacement_count: 0, affected_pages: ["index/overview"]
};
```

结果对象没有 `content`。当前 Wiki 引用本就没有已确认的打开入口；未来即使增加页面入口，删除成功后也必须移除它。保留 `key/label` 是为了说明删了哪一页，并不表示页面仍存在。

### 35. `wiki_flag_issue`：补问题身份、类型和说明

```js
// 现在
I = {};
O = { status: "pending" };
// 改后
I = { targets_preview: [P], target_count: 1 };
O = {
  ...Q, knowledge_base_id: "k1", slug: "concept/alpha",
  issue_type: "out_of_date", description: "资料日期需要更新", status: "pending"
};
```

`label` 来自已有问题类型的可读名称，`description` 保留公开说明、最多 300 字。`status` 是问题的业务状态，不是工具执行状态。关联来源、报告人和时间等不是本轮展示的必要字段，暂不扩展公开内容。

### 36. `wiki_read_issue`：恢复列表与已有业务游标

```js
// 现在
I = {};
O = {};
// 改后：按页面查询问题
I = { targets_preview: [P], target_count: 1 };
O = {
  items: [{
    ...Q, knowledge_base_id: "k1", slug: "concept/alpha",
    issue_type: "out_of_date", description: "资料日期需要更新", status: "pending"
  }],
  count: 1, next_cursor: null
};
```

按 `issue_id` 查询时目标改为问题引用，输出仍是 `items`。`count` 仅是本次返回数量；原工具没有全量总数。有下一页就保留真实 `next_cursor`。它是执行端继续查询的业务游标，不是工具详情 API 的 `next_offset`。

### 37. `wiki_update_issue`：保留新状态，并说明更新的是哪个问题

```js
// 现在
I = {};
O = { status: "resolved" };
// 改后
I = { targets_preview: [Q], target_count: 1, status: "resolved" };
O = {
  ...Q, knowledge_base_id: "k1", slug: "concept/alpha",
  issue_type: "out_of_date", description: "资料日期需要更新", status: "resolved"
};
```

状态仍为 `pending/ignored/resolved`。原工具没有 `expected_version` 参数，本次不引入版本锁；不存在已实现的 Wiki 问题打开入口，因此 `content` 省略。

## 完整结果怎样变成聊天摘要

沿用现有 Cell JSONB 保存完整**公开**结果，以及既有 `GET .../tools/{cell_id}/details`。内部原始结果不会因为保存“完整公开结果”而自动公开。

| 工具结果 | 完整公开结果 | SSE、历史列表摘要 | 详情 |
| --- | --- | --- | --- |
| 普通文件读写、图片、引用校验 | `files`、`success_count` | `files_preview` 最多 4 项，保留计数 | 补现有 `kind:"files"` 的空分支，从 `files` 取项目 |
| 稿件检查 | `files`、原 `groups` 和计数 | 文件预览与原字数、疑点数 | 继续 `kind:"checks"`，从 `groups` 展开位置 |
| 既有来源工具及 Wiki 来源阅读 | `sources` 与原业务字段 | `sources_preview` 最多 4 项，保留计数与范围字段 | 继续 `kind:"sources"` |
| Wiki 页面阅读、搜索 | `pages`、`count`、原业务字段 | 页面转为 `sources_preview` 最多 4 项 | 复用 `kind:"sources"`，项目来自 `pages` |
| Wiki 写入、替换、改名、删除 | 平铺对象引用及收据；有则保留完整 `affected_pages` | 保留收据；用派生的 `affected_page_count` 代替影响页面数组 | 有影响页面时复用 `kind:"sources"`，每行显示该 slug；没有规范页面 ID 就不造 `key` |
| Wiki 标记、更新问题 | 平铺问题对象和业务字段 | 同样的有限字段 | 在已有详情机制中新增 `kind:"issues"` 分支，单项来自该问题 |
| Wiki 读取问题 | 原 `items`、`next_cursor` 和本次 `count` | `items_preview` 最多 4 项；保留业务游标与计数 | `kind:"issues"`，项目来自本次已保存的 `items` |
| 智能体工具 | 原状态、回执和 `agents` | 保持现状 | 继续现有智能体详情 |
| 提问、任务板 | 原专用公开结构 | 保持现状 | 继续专用交互，不改成通用详情 |

`detail_available` 仍由本次实际可展示的详情是否非空派生，保留 `detail_kind` 及详情响应的 `kind`。前端当前的 `ToolResultDetails` 按工具名判断网页并统一使用 `SourceItem`，并不存在已经实现的按 kind 分发。本次在现有列表中接入共同引用，按条目的 `category/content.type` 识别网页，并补 `issues` 的说明与状态展示，同步更新已有 `lib/agent/tool-details.ts` 类型。详情响应仍为 `tool_name/kind/items/total/offset/next_offset`；`total` 只表示这次保存的详情行数。`issues` 补充实际缺失的问题详情能力，不新建详情框架或存储模型。

来源引用还有一个后端消费者：`sessions/service.py` 的 `get_source_favicon` 当前读取顶层 `source_kind/url`。本次同步改为由 `category/content.type` 判断网页，从 `content.url` 取地址；原站点图标接口、所属会话授权和 `source_index` 定位方式保留，避免字段改名后网页图标失效。

以第 1 项为例，改后聊天摘要是：

```js
{
  success: true, success_count: 1,
  start_line: 1, returned_lines: 20, total_lines: 80,
  next_line_offset: 20, truncated: true,
  files_preview: [F], detail_available: true, detail_kind: "files"
}
```

第 28 项改后聊天摘要是：

```js
{
  count: 1, ambiguous_slugs: {},
  sources_preview: [{
    ...P, slug: "concept/alpha", version: 2,
    truncated: false, content_offset: 0, next_content_offset: null,
    already_seen: false
  }],
  detail_available: true, detail_kind: "sources"
}
```

摘要必须保留共同引用和决定行为的字段；再次经过 serializer 时不得把新字段删掉。全部预览条目都有规范 `key`，且预览长度等于对应的本次结果计数时，前端才掌握该集合的完整身份；例如文件用 `success_count`，来源用 `count`。任何身份缺失或预览裁剪，都不能把多次调用数量相加后称为“不同对象总数”。

`truncated`、`next_line_offset`、`next_offset`、`reached_limit`、`next_cursor` 等仍按各工具原生语义解释，不统一成一套新 Count 或 Result 框架。文件内容截断不代表文件身份列表截断；Wiki 返回页面数也不代表新增阅读数。

## 改动边界及实施时的验证

后端修改公开投影、字段筛选、已有摘要/详情提取和站点图标的来源读取；文件必须接上真实 catalog 身份。前端修改共同引用组件及相关 Presenter、Wiki 缺失适配和已有详情列表中的问题展示。智能体、提问、任务板的业务协议保持原样。按钮高度、字号、行高和基线单独属于前端样式。

不改数据库结构、模型工具参数、执行调度和 Wiki 业务操作。`grep.output_mode`、Wiki 收据、人物续读位置等已经由现有工具提供，只是需要通过公开链。没有历史兼容要求，前后端按同一契约更新，移除旧中文标记解析和旧字段分支。

实际实施验证应针对尚未消除的运行不确定性：真实 catalog 中的文件能否打开；新引用经过存储、SSE、历史重放和详情分页是否保留；网页来源图标是否仍正常；超过四项后计数和身份是否正确；网页部分失败、文件失败、等待超时和停止中状态是否仍正确；Wiki 同名候选、重复阅读、slug 改名、影响页面和问题业务分页是否准确呈现。本文只做源码推演，未声称通过这些运行验收。

2026-10-20 独立源码审阅已核齐 37 项覆盖，支持复用现有协议链。根据初审纠正了网页阅读示例、补齐站点图标消费者与前端详情的实际改动位置，并删除本方案中没有生产者或消费者的通用智能体引用分支；智能体继续使用原生 `agent_id`。上述修订已通过原审阅者的限定复审，无需用户另作技术裁决。文档审阅通过不代表实现已经验收。

## 源码依据

下列路径均相对开发机的 `/home/tsk/projects/darpa_fullstack/darpa_backend`，行号基于 `738bf369`：

- `app/modules/agent/harness/presentation/cells.py:56`：公开 input、完整存储 output 与默认摘要序列化。
- `app/modules/agent/harness/presentation/tool_details.py:15`、`:49`、`:141`、`:181`、`:202`：字段白名单、来源归一化、完整结果、详情提取、摘要及二次摘要。
- `app/modules/agent/harness/presentation/tool_projector.py`、`file_references.py`、`skill_access.py`：路径展示和 Skill 文案投影。
- `app/modules/agent/harness/tools/read.py`、`sandbox_file_mutation.py`、`sandbox_search_support.py`、`image_results.py`：文件、搜索与图片的公开边界。
- `app/modules/agent/harness/tools/grep.py:130`、`:244`、`:272`、`:302`：模式参数与三种计数含义。
- `app/modules/agent/harness/tools/check_manuscript.py:29`、`verify_citations.py:36`：稿件检查和引用校验收据。
- `app/modules/agent/harness/tools/web_reader.py`、`web_search.py`、`search_impl.py:233`、`get_search_results.py`、`search_ledger.py:195`：网页成功/部分成功及缺失来源。
- `app/modules/agent/harness/tools/knowledge_context.py:18`、`:31`；`app/modules/knowledge/access/agent_views.py`、`agent_directory_repository.py`：目标事件、知识资料身份、异构关联结果及组分页。
- `app/modules/agent/harness/tools/persona_references.py:60`；`app/modules/agent/harness/personas/manager.py:142`、`:165`：人物公开结果、阅读窗口与命中上限。
- `app/modules/agent/harness/tools/spawn_agent.py:30`；`app/modules/agent/sessions/agent_control.py:170`、`:198`、`:211`、`:248`、`:315`：现有智能体控制返回。
- `app/modules/agent/sessions/service.py:318`：现有站点图标接口对来源字段的消费；前端 `a47915ac` 的 `tool-default-view.tsx:98` 与 `lib/agent/tool-details.ts` 是详情展示及类型适配位置。
- `app/modules/agent/harness/tools/ask_user_question.py:30`、`:160`、`:192`；`update_task_board.py:18`、`:69`、`:142`、`:184`：专用交互公开协议。
- `app/modules/agent/harness/tools/wiki_read_page.py:28`、`wiki_search.py:24`、`wiki_helpers.py:12`：页面结果、歧义和重复阅读。
- `app/modules/knowledge/wiki/sources/wiki_agent_source_repository.py:99`、`wiki_agent_source.py:75`：来源读取字段与范围。
- `app/modules/knowledge/wiki/editing/wiki_agent_repository.py:95`、`:138`、`:239`、`:291`；`app/modules/agent/harness/tools/wiki_rename_page.py:15`：页面收据、替换、slug 改名和删除。
- `app/modules/knowledge/wiki/issues/wiki_agent_issue_repository.py:23`、`:150`、`:181`；`wiki_agent_issue_service.py:30`、`wiki_issue_schemas.py:7`：问题字段、状态及游标。
