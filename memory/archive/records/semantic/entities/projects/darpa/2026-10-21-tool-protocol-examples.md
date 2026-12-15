---
type: Research Record
title: DARPA 改后全部工具协议与展示示例
description: 37 个工具的改后公开输入、完整结果与 render 示例，包含 Skill、部分失败、等待和专用交互
status: stable
sources:
  - resource: conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511
    author: human:tang-shaokun
  - resource: command://ssh/fayu-dev-tsk/2026-10-21-tool-examples-49092423
    author: process:codex
  - resource: git://darpa_backend/16d820d2/app/modules/agent/harness/presentation/tool_details.py
    author: process:codex
  - resource: git://darpa_fullstack/054c31e7/frontend/components/agent-chat/tool-presentation.ts
    author: process:codex
generated:
  by: agent:jarvis
  at: "2026-12-15T20:35:49+08:00"
---

# DARPA 改后全部工具协议与展示示例

2026-10-21。本文按[当前设计计划](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md#当前建议与适用边界)给出全部 37 个工具的公开协议示例：34 个 Harness 工具、3 个 benchmarking 工具。前后端实现已按本人授权合入开发机 `develop`，完成构建和服务更新；版本及验证范围见文末。以下 ID 和名称是便于阅读的示意数据。

## 怎么阅读

- 每节 JSON 展示 `tool_name`、公开 `input` 和完整公开 `output`；外层原有 `zh_name`、`child_thread_id` 继续保留，不在每节重复。这里的公开输入不等于模型调用参数，完整公开结果也不等于内部原始结果。
- `output` 使用存储口径。聊天实时事件和历史列表会转换为有限预览；字段转换及一个完整聊天示例见文末。运行中 `output:null`，Cell 状态继续在原位置提供。
- ID 如 `f1/k1/d1/a1` 是方便阅读的示意值；实际传输必须使用后端确认的规范身份。`file_id` 必须命中真实 Workspace catalog。本文没有使用需要跨段展开的对象常量或省略号。
- 每节的 **render 示例**描述前端根据字段组合的文字或交互，不是新增协议字段。前端使用名称与业务属性，不解析中文名称、引号或路径来识别业务类型。

共同对象字段只承担下列职责，具体工具继续保留自己的结果字段：

| 字段 | 含义 |
| --- | --- |
| `label` | 后端给出的纯显示名称 |
| `category` | `file/document/web/image/skill/issue/item` 中的明确分类 |
| `key` | 可选的规范对象身份，用于去重；不以名称代替身份 |
| `content` | 可选内容定位：`file + file_id`、`web + url`、`knowledge + knowledge_base_id + document_id`；知识片段可带 `chunk_id` |
| `delivery:true` | 创建或修改交付物成功时提供，供交付卡片消费；阅读已有交付物不提供 |

无 `content` 的对象显示为文字。工具详情的展开入口与对象内容入口分别处理。智能体继续使用原生 `agent_id`；消息投递的字符串字段 `delivery` 与对象的交付物标记各有原有语义。

展示保持已有样式。技能读取、普通文件操作和文件搜索使用单行展示；文件名称保留内容入口，技能名称使用文字。阅读行数及分页位置留在业务字段中，不追加到工具摘要。其他样式调整须先与本人讨论。

本人明确允许自行删除试用期旧会话，要求本次不编写历史兼容转换。旧记录中只有 `input.file_path` 的空白阅读摘要属于历史格式问题，不修改会话数据。新会话的 Skill 名称与分类由启动时完成的 `SkillManager.validate_all()` 保证；coordinator 创建 projector 时必须能读取已加载的 Skill 注册表。

## 文件、命令与图片

### 1. read

```json
{
  "tool_name": "read",
  "input": {
    "targets_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "success_count": 1,
    "start_line": 1, "returned_lines": 20, "total_lines": 80,
    "next_line_offset": 20, "truncated": true
  }
}
```

**render 示例：**已阅读《调研笔记》。单行展示，点击名称打开文件。

Skill 分支：

```json
{
  "tool_name": "read",
  "input": {
    "targets_preview": [{"label": "资料研究", "category": "skill"}],
    "target_count": 1
  },
  "output": {"success": true}
}
```

**render 示例：**已阅读“资料研究”技能。单行文字，没有展开入口；按明确分类参与准备过程展示，不计入业务资料阅读数量。

失败分支：

```json
{
  "tool_name": "read",
  "input": {
    "targets_preview": [{"label": "未找到的笔记", "category": "file"}],
    "target_count": 1
  },
  "output": {"success": false, "files": [], "success_count": 0, "message": "执行失败"}
}
```

**render 示例：**未能读取《未找到的笔记》。保留目标名称，不制造文件预览入口。

### 2. write

```json
{
  "tool_name": "write",
  "input": {
    "targets_preview": [{"label": "调研报告", "category": "file", "key": "file:f2", "content": {"type": "file", "file_id": "f2"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "调研报告", "category": "file", "key": "file:f2", "content": {"type": "file", "file_id": "f2"}, "delivery": true}],
    "success_count": 1,
    "citation_check": {"status": "通过"}
  }
}
```

**render 示例：**已写入《调研报告》，并显示交付卡片。运行中尚未创建的文件只有名称；成功终态用本次确认的身份补全原输入目标，并在结果中提供内容入口。普通工作区写入省略 `delivery`。

此例为 Markdown 文件，沿用现有自动引用检查的 `citation_check.status`，取值为“通过”“未通过”“未完成”。文件保存成功与引用检查状态分别表达；公开结果只给检查状态，作者用于修正的行号、原文片段和错误明细留在内部工具结果中。其他文件类型省略 `citation_check`。前端沿用最新主线的展示要求，工具行仅显示文件操作和名称。

### 3. edit

```json
{
  "tool_name": "edit",
  "input": {
    "targets_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "success_count": 1,
    "citation_check": {"status": "通过"}
  }
}
```

**render 示例：**已修改《调研笔记》。多次成功修改同一规范 `key` 所指的文件时，摘要按一个对象合并；替换正文继续隐藏。Markdown 修改的引用检查状态保留在结果中，工具行只显示文件操作和名称。

### 4. glob

```json
{
  "tool_name": "glob",
  "input": {"topic": "查找调研资料"},
  "output": {"success": true, "total": 2, "count": 2, "truncated": false}
}
```

**render 示例：**已查找「调研资料」相关文件 · 找到 2 项。这里的数量只表示本次搜索结果，搜索表达式和原始路径列表继续隐藏。

Skill 分支：

```json
{
  "tool_name": "glob",
  "input": {"targets_preview": [{"label": "资料研究", "category": "skill"}], "target_count": 1},
  "output": {"success": true}
}
```

**render 示例：**已浏览“资料研究”技能。

### 5. grep

```json
{
  "tool_name": "grep",
  "input": {"topic": "查找预算相关内容", "output_mode": "count"},
  "output": {"success": true, "total_matches": 5, "total_files": 2, "count": 5, "truncated": false}
}
```

**render 示例：**已搜索「预算」相关内容 · 找到 5 项。摘要保持原有数量文案；计数含义由后端 `output_mode` 确定，截断时显示“至少”。

Skill 分支：

```json
{
  "tool_name": "grep",
  "input": {"targets_preview": [{"label": "资料研究", "category": "skill"}], "target_count": 1},
  "output": {"success": true}
}
```

**render 示例：**已浏览“资料研究”技能。原始正则、路径和命中文本继续隐藏。

### 6. bash

```json
{
  "tool_name": "bash",
  "input": {"purpose": "整理资料目录", "command": "执行命令"},
  "output": {"success": true}
}
```

**render 示例：**已整理资料目录。`command` 是既有公开占位文字，原始命令和 stdout 不进入公开结果；无文件产物时不附加结果对象。

Skill 分支：

```json
{
  "tool_name": "bash",
  "input": {"targets_preview": [{"label": "资料研究", "category": "skill"}], "target_count": 1},
  "output": {"success": true}
}
```

**render 示例：**已浏览“资料研究”技能。

### 7. view_image

```json
{
  "tool_name": "view_image",
  "input": {
    "targets_preview": [{"label": "流程图", "category": "image", "key": "file:f3", "content": {"type": "file", "file_id": "f3"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "流程图", "category": "image", "key": "file:f3", "content": {"type": "file", "file_id": "f3"}}],
    "success_count": 1
  }
}
```

**render 示例：**已查看图片《流程图》。点击名称打开已有文件预览，工具结果不携带图片二进制。

### 8. image_reader

```json
{
  "tool_name": "image_reader",
  "input": {
    "targets_preview": [{"label": "流程图", "category": "image", "key": "file:f3", "content": {"type": "file", "file_id": "f3"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "流程图", "category": "image", "key": "file:f3", "content": {"type": "file", "file_id": "f3"}}],
    "success_count": 1
  }
}
```

**render 示例：**已分析图片《流程图》。仅执行端确认处理成功的图片进入结果；不能根据输入图片数量推断部分成功。

### 9. check_manuscript

```json
{
  "tool_name": "check_manuscript",
  "input": {
    "targets_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "success_count": 1, "visible_chars": 1200, "groups": [], "warning_count": 0
  }
}
```

**render 示例：**已检查《调研笔记》，可见字符 1200，未发现疑点。有疑点时继续使用 `groups` 中的类别、数量和行列位置；发现疑点不等于检查执行失败。

### 10. verify_citations

```json
{
  "tool_name": "verify_citations",
  "input": {
    "targets_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "target_count": 1
  },
  "output": {
    "success": true,
    "files": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "success_count": 1, "verified_count": 3, "updated": true
  }
}
```

**render 示例：**已校验《调研笔记》的 3 处引用，并更新文件。校验文件数是 1，引用数是 3；这里校验的是引用格式和来源存在性，不表示已经判断来源能否支持论断。

## 网页、知识库与人物资料

### 11. web_search

```json
{
  "tool_name": "web_search",
  "input": {"topic": "项目目标"},
  "output": {
    "success": true,
    "sources": [{
      "label": "项目介绍", "category": "web", "key": "web:https://example.org/program",
      "content": {"type": "web", "url": "https://example.org/program"},
      "summary": "项目目标介绍", "source_index": 0
    }],
    "count": 1
  }
}
```

**render 示例：**已搜索“项目目标”，找到 1 条网页结果。来源名称可以打开，摘要供详情或悬停显示。搜索成功不计作已阅读网页；零结果仍可执行成功。

### 12. get_search_results

```json
{
  "tool_name": "get_search_results",
  "input": {},
  "output": {
    "success": true,
    "sources": [
      {
        "label": "项目介绍", "category": "web", "key": "web:https://example.org/program",
        "content": {"type": "web", "url": "https://example.org/program"},
        "summary": "项目目标介绍", "source_index": 0
      },
      {
        "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
        "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"},
        "summary": "项目目标与范围", "source_index": 1
      }
    ],
    "count": 2, "result_kind": "partial", "success_count": 2, "unavailable_count": 1
  }
}
```

**render 示例：**已取回 2 条来源信息，另有 1 条未找到。可以恢复网页和知识库来源；这次操作不计作重新搜索或阅读原文。来源内部编号不公开；全部找到时为 `completed`，有请求且全部缺失时为 `unavailable`。

### 13. web_reader

```json
{
  "tool_name": "web_reader",
  "input": {
    "targets_preview": [
      {"label": "项目介绍", "category": "web", "key": "web:https://example.org/program", "content": {"type": "web", "url": "https://example.org/program"}},
      {"label": "https://example.org/missing", "category": "web", "key": "web:https://example.org/missing", "content": {"type": "web", "url": "https://example.org/missing"}}
    ],
    "target_count": 2
  },
  "output": {
    "result_kind": "partial", "total": 2, "success_count": 1, "unavailable_count": 1, "count": 2,
    "sources": [
      {"label": "项目介绍", "category": "web", "key": "web:https://example.org/program", "content": {"type": "web", "url": "https://example.org/program"}, "source_index": 0, "status": "read"},
      {"label": "失效页面", "category": "web", "key": "web:https://example.org/missing", "content": {"type": "web", "url": "https://example.org/missing"}, "source_index": 1, "status": "unavailable"}
    ]
  }
}
```

**render 示例：**已阅读《项目介绍》，另有 1 个网页未能读取。详情保留两个网页各自状态，成功阅读数量为 1。工具使用已有 `result_kind`，不补重复的 `success`；公开来源不增加正文摘要。

### 14. search_knowledge

```json
{
  "tool_name": "search_knowledge",
  "input": {"topic": "项目目标"},
  "output": {
    "sources": [{
      "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
      "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1", "chunk_id": "c1"},
      "summary": "目标说明", "source_index": 0
    }],
    "count": 1
  }
}
```

**render 示例：**已搜索“项目目标”，找到《项目说明》这 1 份资料。不同命中片段可带不同 `chunk_id`，同一文档始终使用相同文档 `key`；结果数不等于检索系统全部命中片段数。

### 15. read_knowledge_document

```json
{
  "tool_name": "read_knowledge_document",
  "input": {
    "targets_preview": [{"label": "项目说明", "category": "document", "key": "knowledge:k1:d1", "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"}}],
    "target_count": 1
  },
  "output": {
    "start_line": 1, "returned_lines": 40, "total_lines": 100, "next_line_offset": 40,
    "sources": [{
      "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
      "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"},
      "summary": "正文开头摘录", "source_index": 0
    }],
    "count": 1, "success_count": 1
  }
}
```

**render 示例：**已阅读《项目说明》。点击名称打开知识资料，前端直接使用知识库和文档 ID。

### 16. search_darpa_knowledge

```json
{
  "tool_name": "search_darpa_knowledge",
  "input": {"topic": "自主系统项目"},
  "output": {
    "sources": [{
      "label": "自主系统项目说明", "category": "document", "key": "knowledge:k1:d2",
      "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d2"},
      "type": "document", "summary": "项目目标、技术指标与实施范围", "source_index": 0
    }],
    "count": 1
  }
}
```

**render 示例：**已搜索“自主系统项目”，找到 1 份资料《自主系统项目说明》。沿用当前只展示和统计去重文档的要求；项目、公告归属继续由已有文档信息入口提供，不作为额外搜索结果计数。

### 17. read_darpa_knowledge_document

```json
{
  "tool_name": "read_darpa_knowledge_document",
  "input": {
    "targets_preview": [{"label": "项目说明", "category": "document", "key": "knowledge:k1:d1", "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"}}],
    "target_count": 1
  },
  "output": {
    "start_line": 1, "returned_lines": 40, "total_lines": 100, "next_line_offset": 40,
    "sources": [{
      "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
      "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"},
      "summary": "正文开头摘录", "source_index": 0
    }],
    "count": 1, "success_count": 1
  }
}
```

**render 示例：**已阅读《项目说明》。和第 15 项处理同一份资料时使用同一个 `knowledge:k1:d1`，跨工具合并时不会变成两份资料。

### 18. list_darpa_related

```json
{
  "tool_name": "list_darpa_related",
  "input": {
    "targets_preview": [{"label": "项目甲", "category": "item", "key": "program:101", "type": "program"}],
    "target_count": 1
  },
  "output": {
    "sources": [
      {
        "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
        "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"},
        "type": "document", "direct": true, "source_index": 0
      },
      {
        "label": "项目甲征集公告", "category": "item", "key": "notice:n1",
        "type": "notice", "direct": true, "source_index": 1
      }
    ],
    "count": 2, "truncated": true
  }
}
```

**render 示例：**已搜索相关资料 · 找到 2 项相关结果。详情按 `type/category` 展示关联对象，`truncated` 来自各组实际的 `has_more`。

### 19. persona_search_reference

```json
{
  "tool_name": "persona_search_reference",
  "input": {"topic": "项目判断方法"},
  "output": {
    "path": null, "matches": 3,
    "sources": [{
      "label": "项目介绍", "category": "web", "key": "web:https://example.org/program",
      "content": {"type": "web", "url": "https://example.org/program"},
      "summary": "项目目标介绍", "source_index": 0
    }],
    "count": 1
  }
}
```

**render 示例：**已搜索「项目判断方法」 · 找到 3 处相关内容。摘要使用 `matches` 表示本次命中处数，`count` 表示详情中的公开出处数；原始人物资料包路径与正文保持既有公开范围。

### 20. persona_read_reference

```json
{
  "tool_name": "persona_read_reference",
  "input": {
    "targets_preview": [{"label": "人物工作方法", "category": "document", "key": "persona:winchell:references/人物工作方法.md"}],
    "target_count": 1
  },
  "output": {
    "reference": {"label": "人物工作方法", "category": "document", "key": "persona:winchell:references/人物工作方法.md"},
    "matches": 0,
    "sources": [{
      "label": "项目介绍", "category": "web", "key": "web:https://example.org/program",
      "content": {"type": "web", "url": "https://example.org/program"},
      "summary": "项目目标介绍", "source_index": 0
    }],
    "count": 1, "success_count": 1, "next_offset": 8000
  }
}
```

**render 示例：**已阅读《人物工作方法》。`reference` 是本次读到的人物资料，`sources` 是其中引用的出处。人物包文件不在会话 Workspace 中，所以没有 `file_id`；网页出处可以打开。`matches:0` 是原共用投影的保留值，不用于判断阅读成败。

## 智能体协作

以下五个工具保留原生业务协议。智能体名称、任务说明和当前状态由已有 agents 上下文按 `agent_id` 提供。

### 21. spawn_agent

```json
{
  "tool_name": "spawn_agent",
  "input": {"agent_display_name": "研究员", "description": "查阅项目背景"},
  "output": {"agent_id": "a1", "state": "pending"}
}
```

**render 示例：**已委派研究员查阅项目背景，任务等待执行。外层 `child_thread_id` 保留真实关联子会话；委派完成不表示研究任务已经完成。

### 22. send_message

```json
{
  "tool_name": "send_message",
  "input": {"agent_id": "a1", "delivery": "after_current"},
  "output": {
    "message_id": "m1", "delivery": "after_current", "state": "queued",
    "turn_id": null, "revision": null
  }
}
```

**render 示例：**已向研究员提交消息，待当前轮次结束后处理。接收对象从公开输入的 `agent_id` 获取；输出是现有队列回执，不另造输出 `agent_id`。消息正文继续隐藏。

### 23. wait_agent

```json
{
  "tool_name": "wait_agent",
  "input": {"agent_ids": ["a1"], "until": "all"},
  "output": {
    "reason": "timeout",
    "agents": [{"agent_id": "a1", "turn_id": "t1", "revision": 1, "state": "running"}]
  }
}
```

**render 示例：**等待结束 · 1 个子智能体。`reason` 也可为 `completed` 或 `message`；正常等待结束沿用现有仅在展开过程查看的规则，展开后读取智能体的实时状态。到达等待时限不等于任务失败或完成。

### 24. cancel_agent

```json
{
  "tool_name": "cancel_agent",
  "input": {"agent_id": "a1"},
  "output": {"agent_id": "a1", "state": "cancelling"}
}
```

**render 示例：**正在停止研究员。只有确认停止后返回 `state:"cancelled"`，此时显示“已停止”。

### 25. list_agents

```json
{
  "tool_name": "list_agents",
  "input": {},
  "output": {
    "agents": [
      {"agent_id": "a0", "parent_agent_id": null, "assistant_id": "benchmarking/default", "description": "", "state": "running", "turn_id": "t0", "revision": 1},
      {"agent_id": "a1", "parent_agent_id": "a0", "assistant_id": "benchmarking/researcher", "description": "查阅项目背景", "state": "running", "turn_id": "t1", "revision": 1}
    ],
    "count": 2
  }
}
```

**render 示例：**已查看 2 个智能体的状态。列表包含主智能体及其关联智能体；这是查询时的状态记录，实时状态继续使用现有 agents 数据。

## 专用交互

### 26. ask_user_question

```json
{
  "tool_name": "ask_user_question",
  "input": {
    "questions": [{
      "question": "选择资料范围", "header": "资料范围", "multi_select": false,
      "options": [
        {"label": "项目甲", "description": "仅处理项目甲", "selected": false},
        {"label": "项目乙", "description": "仅处理项目乙", "selected": false},
        {"label": "其他", "description": "", "selected": false}
      ]
    }]
  },
  "output": {
    "questions": [{
      "question": "选择资料范围", "header": "资料范围", "multi_select": false,
      "options": [
        {"label": "项目甲", "description": "仅处理项目甲", "selected": true},
        {"label": "项目乙", "description": "仅处理项目乙", "selected": false},
        {"label": "其他", "description": "", "selected": false}
      ]
    }]
  }
}
```

**render 示例：**等待时展示现有选择卡片；选择后展示“资料范围：项目甲”。上例是回答后的结果；等待期间 Cell 为 `waiting_for_input`、`output:null`。问题不增加 `id`，选项不增加 `value`，继续使用现有 `selected` 和提交恢复流程。

### 27. update_task_board

```json
{
  "tool_name": "update_task_board",
  "input": {
    "items": [
      {"content": "整理资料", "status": "in_progress"},
      {"content": "编写报告", "status": "pending"}
    ],
    "更新原因": "开始整理资料"
  },
  "output": {
    "success": true, "message": "任务板已更新",
    "task_board": [
      {"content": "整理资料", "status": "in_progress"},
      {"content": "编写报告", "status": "pending"}
    ]
  }
}
```

**render 示例：**任务板显示“整理资料：进行中”“编写报告：待开始”。工具更新成功与任务项完成分别表达；公开输入沿用已有 `更新原因` 字段，规范化说明继续使用可选 `notes`。

## Wiki 页面与问题

### 28. wiki_read_page

```json
{
  "tool_name": "wiki_read_page",
  "input": {
    "targets_preview": [{"label": "概念甲", "category": "document", "key": "wiki:k1:p1"}],
    "target_count": 1
  },
  "output": {
    "pages": [{
      "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
      "slug": "concept/alpha", "version": 2,
      "truncated": false, "content_offset": 0, "next_content_offset": null,
      "already_seen": false
    }],
    "count": 1, "ambiguous_slugs": {}
  }
}
```

**render 示例：**已阅读 Wiki 页面《概念甲》，版本 2。没有已实现的页面内容入口时显示文字。解析前可以用请求 slug 作为名称；解析后由后端给出标题和身份。`already_seen:true` 表示已读记录，不再次声称新读取正文。

跨知识库同名分支：

```json
{
  "tool_name": "wiki_read_page",
  "input": {"targets_preview": [{"label": "concept/alpha", "category": "document"}], "target_count": 1},
  "output": {
    "pages": [
      {"label": "概念甲", "category": "document", "key": "wiki:k1:p1", "slug": "concept/alpha", "version": 2, "truncated": false, "content_offset": 0, "next_content_offset": null, "already_seen": false},
      {"label": "概念甲补充定义", "category": "document", "key": "wiki:k2:p2", "slug": "concept/alpha", "version": 1, "truncated": false, "content_offset": 0, "next_content_offset": null, "already_seen": false}
    ],
    "count": 2, "ambiguous_slugs": {"concept/alpha": ["k1", "k2"]}
  }
}
```

**render 示例：**同名路径在 2 个知识库中对应不同页面，显示两个返回条目。一个输入 slug 可以匹配多个页面；`target_count` 与结果 `count` 不要求相等。

### 29. wiki_search

```json
{
  "tool_name": "wiki_search",
  "input": {},
  "output": {
    "pages": [{
      "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
      "slug": "concept/alpha", "version": 2, "summary": "概念甲的定义"
    }],
    "count": 1
  }
}
```

**render 示例：**已搜索 Wiki 页面，找到《概念甲》。后端按页面身份合并重复查询的结果；`count` 为本次不同页面数，不新增工具原本没有的全量总数或续查游标。原始查询表达式继续隐藏。

### 30. wiki_read_source_doc

```json
{
  "tool_name": "wiki_read_source_doc",
  "input": {
    "targets_preview": [{"label": "项目说明", "category": "document", "key": "knowledge:k1:d1", "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"}}],
    "target_count": 1
  },
  "output": {
    "sources": [{
      "label": "项目说明", "category": "document", "key": "knowledge:k1:d1",
      "content": {"type": "knowledge", "knowledge_base_id": "k1", "document_id": "d1"},
      "source_index": 0
    }],
    "count": 1, "success_count": 1, "total_chunks": 3, "match_count": 1,
    "selected_chunks": 1, "returned_chunks": 1,
    "reached_limit": false, "next_result_offset": null, "next_content_offset": null
  }
}
```

**render 示例：**已读取《项目说明》中的 1 个片段。文档共有 3 个片段；`selected_chunks` 表示业务选中总数，`returned_chunks` 表示经过分页与字符限制后本次返回的片段数，`success_count` 表示本次是否实际返回片段。两个 `next_*` 位置提示是否还有内容可继续读取。原始 `chunks[].content` 继续由执行端使用。

### 31. wiki_write_page

```json
{
  "tool_name": "wiki_write_page",
  "input": {
    "targets_preview": [{"label": "概念甲", "category": "document", "key": "wiki:k1:p1"}],
    "target_count": 1
  },
  "output": {
    "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
    "slug": "concept/alpha", "version": 3, "action": "updated"
  }
}
```

**render 示例：**已更新 Wiki 页面《概念甲》至版本 3。创建新页面时为 `action:"created"`，创建前输入只有已知名称，结果再提供真实身份。写入正文不进入公开结果。

### 32. wiki_replace_text

```json
{
  "tool_name": "wiki_replace_text",
  "input": {
    "targets_preview": [{"label": "概念甲", "category": "document", "key": "wiki:k1:p1"}],
    "target_count": 1
  },
  "output": {
    "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
    "slug": "concept/alpha", "version": 3, "action": "replace",
    "replacement_count": 2, "affected_pages": []
  }
}
```

**render 示例：**已修改 Wiki 页面《概念甲》，替换 2 处。修改的是一个页面；当前工具不更新其他页面的入链，`affected_pages` 保持实际返回的空列表。

### 33. wiki_rename_page

```json
{
  "tool_name": "wiki_rename_page",
  "input": {
    "targets_preview": [{"label": "概念甲", "category": "document", "key": "wiki:k1:p1"}],
    "target_count": 1, "slug": "concept/alpha", "new_slug": "concept/beta"
  },
  "output": {
    "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
    "slug": "concept/beta", "version": 3, "action": "rename",
    "replacement_count": 0, "affected_pages": ["index/overview"]
  }
}
```

**render 示例：**已将《概念甲》的路径由 `concept/alpha` 改为 `concept/beta`，更新 1 个相关页面的链接。工具修改 slug，标题仍为“概念甲”，Wiki 页面身份保持相同；受影响页面以其真实 slug 显示，不编造页面 ID。

### 34. wiki_delete_page

```json
{
  "tool_name": "wiki_delete_page",
  "input": {
    "targets_preview": [{"label": "概念甲", "category": "document", "key": "wiki:k1:p1"}],
    "target_count": 1
  },
  "output": {
    "label": "概念甲", "category": "document", "key": "wiki:k1:p1",
    "slug": "concept/alpha", "version": 3, "action": "delete",
    "replacement_count": 0, "affected_pages": ["index/overview"]
  }
}
```

**render 示例：**已删除 Wiki 页面《概念甲》，处理 1 个相关页面的链接。结果保留删除对象的名称与身份，省略 `content`，不会提供已删除内容的打开入口。

### 35. wiki_flag_issue

```json
{
  "tool_name": "wiki_flag_issue",
  "input": {
    "targets_preview": [{"label": "concept/alpha", "category": "document"}],
    "target_count": 1
  },
  "output": {
    "label": "资料过期问题", "category": "issue", "key": "wiki-issue:k1:i1",
    "knowledge_base_id": "k1", "slug": "concept/alpha",
    "issue_type": "out_of_date", "description": "资料日期需要更新", "status": "pending"
  }
}
```

**render 示例：**已为《concept/alpha》记录资料过期问题，状态为待处理。当前业务结果没有页面标题与身份，页面目标按真实 slug 显示。问题的 `label` 使用类型的可读名称，公开说明最多 300 字；`pending` 与工具执行完成分别表达。

### 36. wiki_read_issue

```json
{
  "tool_name": "wiki_read_issue",
  "input": {
    "targets_preview": [{"label": "concept/alpha", "category": "document"}],
    "target_count": 1
  },
  "output": {
    "items": [{
      "label": "资料过期问题", "category": "issue", "key": "wiki-issue:k1:i1",
      "knowledge_base_id": "k1", "slug": "concept/alpha",
      "issue_type": "out_of_date", "description": "资料日期需要更新", "status": "pending"
    }],
    "count": 1, "next_cursor": null
  }
}
```

**render 示例：**已查询《concept/alpha》的问题，本次返回 1 条待处理问题。按页面查询时只使用本次已知的 slug；按单个问题查询时，输入目标使用该问题的引用，输出仍为 `items`。`next_cursor` 是业务查询的续查游标，与聊天详情的分页位置分别使用。

### 37. wiki_update_issue

```json
{
  "tool_name": "wiki_update_issue",
  "input": {
    "targets_preview": [{"label": "资料过期问题", "category": "issue", "key": "wiki-issue:k1:i1"}],
    "target_count": 1, "status": "resolved"
  },
  "output": {
    "label": "资料过期问题", "category": "issue", "key": "wiki-issue:k1:i1",
    "knowledge_base_id": "k1", "slug": "concept/alpha",
    "issue_type": "out_of_date", "description": "资料日期需要更新", "status": "resolved"
  }
}
```

**render 示例：**已将“资料过期问题”标记为已解决。业务状态继续为 `pending/ignored/resolved`，不增加版本锁或不存在的问题预览入口。

## 聊天实际收到的摘要与详情

上述 `output` 是完整公开存储结果。后端沿用现有摘要函数生成聊天载荷，前端 render 消费摘要和按需读取的详情：

| 工具或结果类型 | 完整结果中的集合 | 聊天摘要 | 详情 |
| --- | --- | --- | --- |
| 文件读写、图片、引用校验 | `files` | `files_preview`，最多 4 项；保留成功数 | `kind:"files"` |
| 稿件检查 | `files`、`groups` | 文件预览、字数及疑点数 | `kind:"checks"`，按位置展开疑点 |
| 网页、知识库、人物出处、Wiki 来源 | `sources` | `sources_preview`，最多 4 项；保留数量、状态和读取范围 | `kind:"sources"` |
| Wiki 页面阅读、搜索 | `pages` | 转为 `sources_preview`，最多 4 项；保留页级属性 | `kind:"sources"` |
| Wiki 修改收据 | 平铺对象、`affected_pages` | 保留收据，用 `affected_page_count` 表达受影响页数 | 从已保存的受影响页面生成来源详情 |
| Wiki 问题列表 | `items` | `items_preview`，最多 4 项；保留 `count/next_cursor` | `kind:"issues"` |
| Wiki 问题单项 | 平铺问题对象 | 保留有限问题字段 | `kind:"issues"` |
| 智能体列表、等待 | `agents` | 保持既有摘要规则 | `kind:"agents"` |
| 提问、任务板 | 原专用结构 | 保持专用结构 | 沿用专用交互 |

`detail_available` 由已保存的实际详情生成。前端保持文件类结果单行展示，即使接口提供 `kind:"files"` 详情也不增加展开入口；技能始终单行展示。`detail_kind` 沿用现有类别，并为 Wiki 问题补充 `issues`；后端 `ToolDetailsResponse`、前端 `ToolDetailsPage` 和问题条目展示已同步更新。以第 1 项为例，聊天实际收到的 `ToolExecutionPayload` 为：

```json
{
  "tool_name": "read",
  "zh_name": "读取文件",
  "input": {
    "targets_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "target_count": 1
  },
  "output": {
    "success": true, "success_count": 1,
    "start_line": 1, "returned_lines": 20, "total_lines": 80,
    "next_line_offset": 20, "truncated": true,
    "files_preview": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
    "detail_available": true, "detail_kind": "files"
  },
  "child_thread_id": null
}
```

对应 Cell 的执行状态保留在 Cell 上；上例为已完成。已有详情接口返回本次保存的文件条目：

```json
{
  "tool_name": "read",
  "kind": "files",
  "items": [{"label": "调研笔记", "category": "file", "key": "file:f1", "content": {"type": "file", "file_id": "f1"}}],
  "total": 1, "offset": 0, "next_offset": null
}
```

公开筛选、摘要二次序列化和详情都必须保留共同对象及其业务属性。网页 `source_index` 是本次详情位置；规范 `key` 才用于跨调用去重。站点图标入口同步从 `content.url` 取地址，并沿用所属会话授权。

前端只能在结果身份完整时精确统计合并后的不同对象数。摘要截断或身份缺失时保留已知单次数量，跨调用使用定性文案，不能把多次调用数量直接相加后称为不同对象总数。同一 `key` 更换显示名称仍为同一个对象；实际文件路径变化时沿用 catalog 返回的身份。

## 方案依据与验收范围

本次沿用已核查的 `ToolProjector`、`ToolExecutionPayload`、公开存储与摘要、详情分页，以及前端 `{ presenter, View }` 注册。文档不引入通用布局语言或重复执行状态。模型工具参数、内部原始结果和公开展示数据继续分别处理。

37 个工具的变更缘由及旧协议见[逐项对照](/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md)。本页采用 2026-10-21 核对的行为：DARPA 搜索只返回文档、搜索记录恢复支持网页和知识库、消息发送返回现有队列回执。后续示例维护以本页为当前入口。

代码核对重点包括后端 `harness/tools/__init__.py` 的注册清单、三个 benchmarking 工具、`presentation/tool_details.py` 的字段与摘要规则、`spawn_agent.py` 的输出投影、`sessions/repositories/agent_message_repository.py` 的消息回执，以及 Wiki 页面与问题的原业务返回。源码位于 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`。

保留 `EventProjector` 与 `ToolProjector` 命名：它们负责把内部事件和工具结果转换成公开数据；前端注册的 View 负责 render。Cell 继续承担已有执行状态。

本页 45 段 JSON 已通过解析检查，37 个工具的覆盖及字段语义已完成独立文档审阅。独立代码审阅无阻断意见，前后端最终整合保留了主线的引用自动检查、上标引用、简洁文件操作文案和图表展示。

- 后端最终合并门禁为 **891 passed、35 skipped、12 deselected**。跳过项缺少专用 Langfuse 测试配置，外部测试按门禁规则排除；两者均不计为通过。验证覆盖真实 Workspace catalog、PostgreSQL 持久化与授权详情、SQLite 引用账本、会话恢复、SSE 和服务启停；新引用结构经过存储、摘要及历史读取仍保留业务字段。
- 前端 TypeScript、相关 ESLint、引用与交付卡片、分组与分页、消息和等待状态等回归通过。整合最新文件操作文案后，38 项展示与分组回归通过；整合最新图表展示后，20 项 Markdown、工作区与工具组件回归通过。最终生产构建成功。
- 本轮开发服务更新使用前端 `054c31e7`、后端 `16d820d2`，前端 Build ID 为 `VFoMtctPJ4pD7QulsZiTY`。通过统一 service 入口更新两端，API、业务 worker、维护 worker 与调度器就绪；`7000/login`、`7006/docs` 和 `7006/openapi.json` 均返回 200。

两个临时工作树已回收，两库的 `codex/tool-object-refs` 分支及提交均保留。

后续展示修复已合入开发机 `develop`。前端 [PR #21「统一工具对象展示与内容入口」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21) 使用分支 `user/tangshaokun/20261021_refactor_tool_object_refs`，目标为 `main`，提交 `3045faf4`。PR 范围保留 main 已有界面，52 项工具展示、分组及消息列表测试、TypeScript 和相关 ESLint 通过；开发分支整合后的 58 项相关检查及 TypeScript 通过。

后端 [PR #43「统一工具公开对象与内容定位」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43) 使用同名分支，目标为 `main`，提交 `d5d80b6c`。提交与推送门禁均为 **821 passed、10 deselected**，治理检查通过；排除项不计为通过。验证覆盖真实存储、授权详情、引用投影、Skill 冷启动和服务启停。两端 PR 创建时均为待审阅状态，远端分支与本地验证提交一致。

2026-10-21 后续前端已通过统一 service 入口重新构建并启动，部署源码为 `b010ca25`，Build ID 为 `L02VS8JtxMMi8Sqrd91-e`，`7000/login` 返回 200。该版本包含技能与文件操作单行展示及阅读摘要修复。

Skill 启动修复提交 `ae0f3b8e`，提交门禁业务检查 **794 passed、35 skipped、12 deselected**；整合最新 draw.io 与图片输入代码后，资源生命周期及图片消息的 6 项检查通过。跳过及外部排除项不计为通过。后端开发分支 `d22ffd6d` 已通过统一 service 入口重启，API、业务 worker、维护 worker 与调度器均就绪，`7006/docs` 和 `7006/openapi.json` 返回 200。技能分类从首次运行开始使用已加载的注册表。

前后端 PR 临时工作树均已回收，远端分支、本地分支和提交保留；开发机主工作区继续运行已部署的修复版本。

尚未进行浏览器交互或视觉验收。行内引用的字号、行高、基线与纵向 padding 已完成代码调整，实际视觉效果仍需在正常浏览器中查看。
