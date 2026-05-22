---
name: feishu-lark-hub
version: 1.0.0
description: "飞书/Lark 操作总路由。当用户请求涉及飞书/Lark（日历、消息、文档、多维表格、邮箱、审批、视频会议等全业务域）时，分析意图并路由到对应的子技能。本技能是飞书/Lark 操作的唯一入口，收到相关请求后 MUST 通过本技能完成意图解析与路由分发。"
metadata:
  requires:
    bins: ["lark-cli"]
  cliHelp: "lark-cli --help"
---

# 飞书/Lark 操作路由中心

**CRITICAL — 本技能是飞书/Lark 全部 25 个业务技能的**统一入口**。当用户请求中涉及飞书/Lark 操作的**任何意向**时，MUST 先读取本技能完成意图分析，然后使用 Skill 工具路由到对应子技能。禁止跳过路由直接调用子技能或 CLI 命令。**

**CRITICAL — 路由分发协议：**
1. 读取本技能，分析用户意图
2. 根据路由表确定目标子技能
3. 使用 Read 工具读取 `./references/<skill-name>/SKILL.md` 加载子技能的完整指令
4. 子技能指令会接管后续所有具体操作

**CRITICAL — 子技能引用路径：所有子技能均存放在 `./references/` 目录下，按名称索引：`./references/lark-calendar/SKILL.md`、`./references/lark-im/SKILL.md` 等。禁止使用 Skill 工具以技能名调用，应当直接 Read 对应路径。**

**CRITICAL — 共享基础设施：所有子技能首次加载时 MUST 先读取 `./references/lark-shared/SKILL.md` 完成认证配置。若用户尚未配置飞书应用（未运行过 `lark-cli config init`），应先引导用户完成初始化。**

---

## 意图 → 子技能路由表

### 消息与群聊
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 发送消息 | 发消息、发群里、通知、send message | `lark-im` |
| 回复消息 | 回复、reply、thread | `lark-im` |
| 搜索消息 | 搜索聊天记录、查消息、search chat | `lark-im` |
| 群管理 | 拉群、建群、群成员、create group | `lark-im` |
| 文件/图片下载 | 下载聊天里的文件、download from chat | `lark-im` |
| 表情回应 | 加表情、reaction、emoji | `lark-im` |

### 日历与会议
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 查看日程 | 今天有什么会、看日程、agenda | `lark-calendar` |
| 创建/预约会议 | 约个会、帮我订会议、schedule | `lark-calendar` |
| 修改/取消会议 | 改时间、取消会议、update event | `lark-calendar` |
| 查空闲时间 | 什么时候有空、freebusy、free slot | `lark-calendar` |
| 预定会议室 | 订会议室、找会议室、room booking | `lark-calendar` |
| 回复邀请 | 接受/拒绝/待定、RSVP | `lark-calendar` |

### 云文档
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 创建/读取/编辑文档 | 写文档、打开文档、edit doc、docx | `lark-doc` |
| 搜索文档文件 | 找文档、搜索文件、search file | `lark-drive` |
| 上传/下载文件 | 上传文件、下载、upload/download | `lark-drive` |
| 文件权限/评论 | 分享、权限、评论、comment | `lark-drive` |
| 导入本地文件 | 导入为在线文档、import Word/Excel | `lark-drive` |
| Markdown 文件 | 创建/编辑 .md 文件、Markdown | `lark-markdown` |

### 电子表格
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 创建/读写表格 | 表格、Excel、sheet、单元格 | `lark-sheets` |
| 追加数据 | 追加行、导入数据、append rows | `lark-sheets` |
| 查找替换 | 在表格中查找、find in sheet | `lark-sheets` |
| 导出表格 | 导出为 Excel/CSV、export | `lark-sheets` |

### 幻灯片
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 创建/编辑 PPT | 做PPT、演示文稿、slides | `lark-slides` |
| 使用模板 | 模板、template、主题 | `lark-slides` |

### 多维表格 (Base/Bitable)
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 操作多维表格 | 多维表格、bitable、base、数据表 | `lark-base` |
| 字段/视图管理 | 字段、视图、公式、lookup | `lark-base` |
| 数据查询聚合 | 统计、聚合、top N、分组分析 | `lark-base` |
| 仪表盘 | 仪表盘、dashboard、图表 | `lark-base` |

### 任务
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 创建/查看任务 | 待办、任务、todo、task list | `lark-task` |
| 完成任务 | 完成任务、标记完成、done | `lark-task` |
| 分配任务 | 分配给、assign、collaborator | `lark-task` |

### 邮箱
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 查收邮件 | 收件箱、看邮件、inbox | `lark-mail` |
| 发送邮件 | 发邮件、写邮件、compose | `lark-mail` |
| 回复/转发 | 回复邮件、转发、reply/forward | `lark-mail` |

### 通讯录
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 搜索用户 | 找某人、查同事、search user | `lark-contact` |
| 获取用户信息 | 部门、邮箱、电话、user info | `lark-contact` |

### 视频会议
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 搜索历史会议 | 昨天的会、上周会议、已结束的会 | `lark-vc` |
| 会议纪要/录制 | 会议总结、逐字稿、录制、recording | `lark-vc` |
| 机器人入会 | 帮我入会、代我参会、join meeting | `lark-vc-agent` |
| 会中实时事件 | 谁在发言、谁加入了、实时 | `lark-vc-agent` |

### 知识库
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 知识空间操作 | 知识库、知识空间、wiki、node | `lark-wiki` |
| 管理空间成员 | 添加成员到空间、wiki member | `lark-wiki` |

### 妙记（音视频转文字）
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 搜索妙记 | 妙记、录音转写、minutes | `lark-minutes` |
| 上传音视频 | 上传录音生成妙记、audio to text | `lark-minutes` |

### OKR
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 查看/管理 OKR | OKR、目标、关键结果、对齐 | `lark-okr` |
| 进展记录 | 更新进展、progress、KR update | `lark-okr` |

### 审批
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 查询/处理审批 | 审批、批准、拒绝、转交、approval | `lark-approval` |
| 抄送 | 抄送、cc | `lark-approval` |

### 考勤
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 查考勤记录 | 打卡记录、考勤、attendance | `lark-attendance` |

### 画板
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 可视化/图表 | 画板、架构图、流程图、白板、diagram | `lark-whiteboard` |
| 导出画板 | 导出图片、export whiteboard | `lark-whiteboard` |

### 实时事件订阅
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 事件监听/Webhook | 实时消息、事件订阅、bot event、consume | `lark-event` |

### API 探索
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 调用未覆盖 API | 飞书API、原生接口、openapi | `lark-openapi-explorer` |

### Skill 制作
| 用户意图 | 关键词/信号 | 路由到 |
|----------|------------|--------|
| 封装新 Skill | 创建skill、封装API、自定义skill | `lark-skill-maker` |

---

## 复合工作流路由

以下场景需要**多技能协作**，直接路由到工作流技能：

| 用户意图 | 触发信号 | 路由到 |
|----------|---------|--------|
| 生成会议周报 | "总结本周会议"、"会议周报"、"weekly meeting summary" | `lark-workflow-meeting-summary` |
| 今日站会报告 | "今天有什么"、"今日概览"、"standup"、"morning briefing" | `lark-workflow-standup-report` |

---

## 跨技能协作规则

1. **文档嵌入内容提取**：从 `lark-doc` 读取文档时，若内容包含 `<sheet token="..."/>`、`<bitable token="..."/>`、`<whiteboard token="..."/>`，需提取 token 后路由到对应的 `lark-sheets`、`lark-base`、`lark-whiteboard`

2. **会议 → 纪要**：`lark-vc` 搜索到会议后，获取 minute_token 可交给 `lark-minutes` 处理音视频下载

3. **姓名 → ID 解析**：涉及发消息/加群/排日程前，若只有姓名，先通过 `lark-contact` 解析为 open_id

4. **文件上传 → 导入**：本地文件先通过 `lark-drive +upload` 获取 file_token，再按需导入为 docx/sheet/bitable

5. **认证前置**：任何子技能执行前，若遇到权限错误，应回退到 `lark-shared` 处理认证和授权

---

## CLI 三层架构速览

```
Shortcuts (+xxx)     — 人类 & AI 友好的快捷命令
    ↓
API Commands         — 1:1 映射平台端点，200+ 条
    ↓
Raw API (lark-cli api) — 覆盖 2500+ 开放接口
```

通用全局参数：`--as user|bot`（身份切换）、`--format json|table|pretty`（输出格式）、`--page-all`（自动翻页）、`--dry-run`（预览不执行）、`--jq <expr>`（JSON 过滤）

---

## 首次使用检查清单

1. `lark-cli config init` — 初始化飞书应用配置
2. `lark-cli auth login --recommend` — 授权登录
3. `lark-cli doctor` — 健康检查（config + auth + connectivity）
4. `lark-cli update` — 保持 CLI 和 Skills 最新
