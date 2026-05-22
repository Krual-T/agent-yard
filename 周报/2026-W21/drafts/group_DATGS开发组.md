# 群聊: DATGS开发组

> 来源: 飞书群聊
> 消息总数: 164 条

---

## 2026-05-18（周一）

- **09:57** 汤少坤: https://www.reddit.com/r/SillyTavernAI/comments/1su8x8p/deepseek_v4_rp_guide_how_to_switch_between/?tl=zh-hans
- **15:13** 潘孝权:
  @陈泽 PR:[https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/498](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/498)
  - 更新澄清请求处理，支持多选模式和选项元数据 @陈泽
- **15:37** 刘洋:
  ![图片](../raw/images/img_v3_0211q_5bb7ecb8-9e3b-43e1-b9c1-7e2107f70d7g.png)
  ![图片](../raw/images/img_v3_0211q_f3e89d9c-ca6a-4e0f-99de-ceb036f9afeg.png)
  没有后端git的权限  加一个我修一下试试
- **15:37** 刘洋: ragservice的权限
- **15:39** 潘孝权: @陈泽 https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/members @陈泽
- **15:43** 揭熔阳:
  @王岚鑫 @王岚鑫 
  MinerU 3.1 现在支持 PDF、图片，DOCX、PPTX、XLSX 这些格式。 
  我们之前的链路里，只有 PDF 是走 MinerU 解析的。DOCX、PPTX、XLSX 这些格式之前都没有走 MinerU，走的其他 parser。 
  这次除了pdf，看看MinerU 3.1 对 DOCX、PPTX、XLSX 这些格式的支持情况，看看原先的parser能不能换成走mineru，
  还有测下不同 backend 模式的表现， pipeline，hybrid-auto-engine 、 vlm-auto-engine 
  梳理一下每种模式大概是怎么工作的，优缺点是什么，适合怎样的文件， 占用的显存，解析的耗时
  其中vlm模式要下载mineru2.5pro模型  MinerU2.5-Pro-2604-1.2B
- **15:44** 陈泽: 可以瘦个身，把其他 parser 都干掉
- **16:04** 陈泽:
  同步两个事情：
  1. 我在迁移 deepagents 目录，改名为 agent_runtime
  2. 计划开发一个模块：专门负责学术写作，设计一个新的交互样式，为两面做准备：AI4SS，后续可以迁移到辅助科研；中长篇从 Dify 上迁移下来；
- **16:06** 陈泽: ![图片](../raw/images/img_v3_0211q_2cfbb89e-44bb-4061-82f7-8e7f9e0a719g.png)
- **16:06** 陈泽: 这个不能暴露
- **16:07** 汤少坤:
  [https://ai.studio/apps/e250edb5-8846-4d64-9df4-4b4ce151c059](https://ai.studio/apps/e250edb5-8846-4d64-9df4-4b4ce151c059) 上次这个怎么样
  ![图片](../raw/images/img_v3_0211q_8224ebeb-86fc-4c69-a1c1-f83e9b6cafeg.png)
- **16:08** 陈泽:
  @揭熔阳 @揭熔阳 你那边能检查下吗？读取网页这块有三阶段：
  1. jina 读取；
  2. 超时转 秘塔；
  3. request 兜底
- **16:09** 陈泽: 我到时候找你聊聊
- **16:28** 刘洋:
  https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/change/309
  fix: SECRET_KEY 使用日期兜底导致登录后跨天/worker回收时秒退
- **17:17** 刘洋:
  ![图片](../raw/images/img_v3_0211q_4aace67e-660c-4a3f-a08d-a07fe5c77d4g.png)
  这个查看的位置好奇怪，而且也不知道是查看什么，放在这里的话，像是查看搜索结果一样
- **17:18** 刘洋: 如果是针对这个量化库查看文件的话，放在标题右边，或者在搜索栏的上方，加一个新的用来控制的行？
- **17:19** 陈泽: 没事
- **17:19** 陈泽: 量化分析这块后续改掉
- **17:20** 陈泽: 改成数据库创建，或者定量库创建
- **17:20** 陈泽: 没有分析了
- **20:02** 陈泽: @潘孝权 PR：https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/499refactor: 将 deepagents 拆分为 agent_runtime 与 agent_sessions 两层架构- 删除 server/deepagents/ 下全部旧代码- 新增 server/agent_runtime/：Agent 工厂、Assistant 管理、工具/技能/子智能体注册、中间件链、Checkpointer、Run 管理器- 新增 server/agent_sessions/：Thread CRUD、Run 流式执行、SSE 对话接口、Workspace 文件树、计费集成- 移动 server/agent/agent_message_service.py → server/conversation/agent_message_service.py- 更新 server/api.py、conversation_api.py、sandbox_pool.py、billing_service.py 等引用路径- 删除 tests/server/deepagents/ 旧测试，新增 tests/server/agent_runtime/ 与 tests/server/agent_sessions/ 对应测试- 更新 tests/ 中所有 deepagents 相关导入为 agent_runtime/agent_sessions- 更新 README.md 与 TODOS.md 中架构描述与待办事项- 在 pyproject.toml 中新增 pytest 配置（testpaths、norecursedirs）@潘孝权 前端同步配合：docs/architecture/20260518_AGENT_RUNTIME_SESSIONS_MIGRATION.md
- **20:22** 陈泽: merge
- **22:08** 陈泽:
  可以，fork 模式有了
  Skill Fork 模式完整执行逻辑.
  fork 模式: LLM 触发后 spawn 一个独立 subagent，以 SKILL.md 内容作为系统提示词，
  在隔离上下文中执行，完成后返回结果到主对话.
- **22:09** 陈泽: 终于不用那么多 sub agent 了

## 2026-05-19（周二）

- **10:00** 汤少坤: fork是会继承上下文吗
- **10:00** 陈泽: 不会，隔离的
- **10:04** 汤少坤: [Invalid rich text JSON]
- **10:04** 汤少坤: [Invalid text JSON]
- **10:43** 刘洋:
  [https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/827](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/827)
  feat: 量化分析页面体验优化（字段描述状态、上传反馈、加载状态）
  - 量化库文件字段描述增加 AI 生成状态内联展示（generating / failed / timeout），支持 8s 轮询和 10 分钟超时兜底
  - 优化上传体验：移除空库 Message.warning 弹窗，改为直接打开文件管理；空状态增加格式提示；详情页补充上传进度计数器；上传完成后显示汇总 toast
  - 文件抽屉打开时显示 loading 而非误导性的"无量化文件"空状态
  - SIC 版本知识库和量化库页面移除侧边栏历史记录，搜索功能迁移至卡片区域
  - 统一智研工坊量化库文案并修复本地启动环境同步
  [https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/501](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/501)
  feat: 量化库文件字段描述增加 AI 生成状态跟踪
  - QTFileSchema 新增 desc_gen_status / desc_gen_message / desc_gen_updated_at / desc_gen_task_id 四个状态字段，存储在 schema_yaml 中，无需 DB migration
  - 文件上传接口在 Celery 任务派发后写入 generating 状态，派发失败写入 failed
  - Celery task 增加异常兜底，任务异常时标记 failed
  - AlgoFlow 回调中根据实际匹配结果标记 completed 或 failed，记录匹配数量
  - 新增 update_desc_gen_status 集中工具函数，统一状态写入逻辑
  - get_file_metadata API 返回状态字段，供前端轮询
- **11:26** 潘孝权: ![图片](../raw/images/img_v3_0211r_5ae8cf68-d59b-473d-9a0f-6f6d551cc13g.png)
- **11:26** 潘孝权: ![图片](../raw/images/img_v3_0211r_cb393fd4-2b16-4207-b65d-13c0cca7f31g.png)
- **11:26** 陈泽: @汤少坤 @汤少坤 搞错了，会继承
- **15:10** 潘孝权:
  @陈泽 PR:[https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/502/commits](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/502/commits)
  - [清理历史 API 前缀，更新为 /agent-sessions 路径](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/8deb1edbd347e9dd72f436ef3c2e43e959f74fa8?branch=)
  - [添加对内部备份文件的过滤和拒绝发布功能](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/677bedf8de2d1200431db92eee826e681452e108?branch=)
  - [添加 agent_sessions 配置模块，迁移相关功能并更新引用](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/864730ecc9e40f15e1b9e727b1283093637e1229?branch=)
  - [将 `agent_sessions/router.py` 进一步拆分为 `chat_stream_service.py`、`thread_service.py`、`workspace_service.py`](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/2eb35ee1a5422959f94072f67fe1e47addd8e512?branch=)
  - [重命名数据库表和模型，更新相关迁移和测试用例](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/e37fc906594b66ef9f9c7ce69e572d9d035ccb51?branch=) @陈泽
- **15:38** 刘洋:
  @潘孝权 @陈泽 [https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragweb/change/151](https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragweb/change/151)
  fix: 清理无效接口调用、修复上传组件bug、改善加载状态
  - 清理前端对后端不存在接口的无效调用（assistant/system/config、default_llms、search_configs/assignable）
  - 修复上传弹窗进度条缓存残留、竞态条件，添加 32 文件上传上限
  - 修复 processFileGroup 闭包 bug 和对象变异 bug
  - 知识库列表请求 pending 时显示 loading 而非"暂无数据"
  @潘孝权 @陈泽
- **16:07** 汤少坤:
  @陈泽 @陈泽 
  ![图片](../raw/images/img_v3_0211r_12c97c9a-a1c1-417b-a439-4343ecfdc1eg.png)
- **16:07** 陈泽: 啥
- **16:07** 陈泽: 孝权做个迁移
- **16:07** 汤少坤: /api/deepagent  这个要脱敏吗
- **16:07** 汤少坤: 应该要的吧
- **16:09** 陈泽: 要的
- **16:09** 陈泽: 这个应该已经迁移了
- **16:10** 陈泽: @潘孝权 @潘孝权
- **16:10** 潘孝权:
  """Agent Sessions API router assembly."""
  from fastapi import APIRouter
  from server.agent_sessions.thread_service import router as thread_router
  from server.agent_sessions.chat_stream_service import router as chat_stream_router
  from server.agent_sessions.workspace_service import router as workspace_router
  router = APIRouter(prefix="/agent-sessions", tags=["Agent Sessions"])
  router.include_router(thread_router)
  router.include_router(chat_stream_router)
  router.include_router(workspace_router)
- **16:10** 潘孝权: 应该是迁移了的
- **16:11** 陈泽: 拉下最新代码
- **16:12** 汤少坤: 哦哦 刚刚merge的 我没pull
- **19:43** 潘孝权:
  @陈泽 PR:[https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/503](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/503)
  - 混合智研会话列表添加分组文件夹设计 @陈泽
- **19:45** 陈泽:
  @潘孝权 PR：https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/500
  - 删除 4 个 skill 目录及其 SKILL.md
  - 清理 assistants/subagents 中的 skill 引用（allowed_skills / _allow_skills / allow_skills）
  - 移除 SkillManager/SkillRegistry 搜索 skill 三选一逻辑，resolve_for_context 仅保留去重和 gating
  - 新增 skill audit 日志系统（SkillAuditCollector + flush + DB model + repository）
  - 完善 fork 模式执行逻辑（build_subagent_config + execute + 子任务跟踪）
  - 新增 SkillRuntime digest 定时清理 Celery 任务
  - 修复 celery_tasks symlink 过滤遗漏
  - 新增 ObservedSummarizationMiddleware，子类化 SummarizationMiddleware，
    增加结构化日志（before/after token 数、压缩比、耗时）与失败检测
  - factory.py 统一替换为 ObservedSummarizationMiddleware，
    新增 _resolve_trim_tokens 将 summary 输入裁剪绑定到 trigger threshold，
    防止单步暴增导致 summary 调用超窗
  - token_usage.py 通过 _lc_source 标记识别 summarization 调用，
    写入 llm_usage_log.agent_layer（main/subagent）和 category（chat/summarization）
  - usage_accumulator.py 新增 restore() 从已有明细重建累加器，恢复对话后计费不丢失
  - router.py SSE 过滤 summarization 内部事件不泄露到前端，
    新增 on_summarization_start/end 生命周期事件，
    SummarizationFailedError 降级为用户友好文案
  - 数据库 llm_usage_log 增加 agent_layer、category 列
  前端配合处理 ：@潘孝权 
  前端主要配合 SSE 展示和错误处理，不需要参与压缩逻辑。
  后端会新增两类事件：
  ```json
  {
    "event": "on_summarization_start",
    "run_id": "...",
    "thread_id": "...",
    "layer": "main"
  }
  ```
  ```json
  {
    "event": "on_summarization_end",
    "run_id": "...",
    "thread_id": "...",
    "layer": "main"
  }
  ```
  前端建议做：
  1. 收到 `on_summarization_start` 时，在当前对话/运行状态里显示一个轻提示，比如「正在整理上下文…」。
  2. 收到 `on_summarization_end` 时，隐藏这个提示。
  3. 这个提示不要作为聊天消息持久化，只作为临时状态展示。
  4. 最好按 `run_id + thread_id + layer` 维护状态，因为主 agent 和 subagent 都可能触发压缩。
  5. 如果 run 结束、失败、取消、SSE 断开重连，也要清掉这个提示，避免 spinner 卡住。
  6. 如果收到错误事件：
  ```json
  {
    "type": "error",
    "event": "error",
    "error_type": "summarization_failed",
    "error": "对话历史压缩失败，请新开一个对话或缩短当前任务范围"
  }
  ```
  就展示这个用户友好错误文案，结束当前生成态。
  另外，summary 模型自己的 token 流后端已经过滤了，前端正常情况下不会看到。如果前端仍收到 `metadata.lc_source === "summarization"` 的模型流事件，可以作为兜底直接忽略。
- **19:45** 陈泽:
  server/agent_runtime/middleware/factory.py
  def _resolve_summarization_policy(model: Any) -> tuple[tuple[str, float] | tuple[str, int], tuple[str, float] | tuple[str, int]]:
      """Resolve summarization trigger/keep policy from model profile."""
      if (
          getattr(model, "profile", None) is not None
          and isinstance(model.profile, dict)
          and "max_input_tokens" in model.profile
          and isinstance(model.profile["max_input_tokens"], int)
      ):
          return ("fraction", 0.85), ("fraction", 0.10)
      return ("tokens", 170000), ("messages", 6)
  把 0.85 的 trigger 调整下，就可以触发了
- **20:23** 陈泽: ![图片](../raw/images/img_v3_0211r_898d4855-db56-44d3-996a-993709e7fadg.png)
- **20:30** 陈泽: ![图片](../raw/images/img_v3_0211r_48fbe8e0-52a6-497f-a265-61d0db6485cg.png)
- **20:55** 陈泽: ![图片](../raw/images/img_v3_0211r_171c87c0-1cad-4734-9ad6-e72e3e31981g.png)
- **20:55** 陈泽: ![图片](../raw/images/img_v3_0211r_ebb47473-c6f2-4227-a0c2-62b0b6fc3ccg.png)
- **21:04** 陈泽:
  ![图片](../raw/images/img_v3_0211r_10fc475b-75d1-4db8-a318-168435f1314g.png)
  ![图片](../raw/images/img_v3_0211r_8675eefd-6a21-4918-b87c-ccd98803705g.png)
- **21:05** 陈泽: @潘孝权 @潘孝权 新增会话的 icon 都放到左上角吧，现在只有缩起来才放，我发开一个 conversaion 都不知道怎么新建对话
- **21:06** 陈泽:
  另外，我点击菜单栏，应该回到新建会话界面，而不是不动。
  ![图片](../raw/images/img_v3_0211r_f615a6b6-2da3-4230-8812-7fbcc3a4c4ag.png)
- **21:50** 陈泽:
  @揭熔阳 @揭熔阳 侯老师的那个 bug 我修复了，用这个方法：
  https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/4af5f79d8fb6bb0238c50a20b7be3e29f187c07a?branch=
  - 新增 academic-journal-cn skill 及 SKILL.md 规范
  - 在 chat.md / task_tool.md 中新增写作任务委派契约
  - 重构 writer.md：更新角色定义、写作原则、输出类型契约
  - CommonWriterSubAgent 允许调用 academic-journal-cn skill
  - DefaultAssistant 将 academic-journal-cn 加入 allowed_skills
  - 补充 academic_writing_contracts 单元测试
  另外侯老师的专业版和极速版问的都是一样的问题，没有少第八条。

## 2026-05-20（周三）

- **02:39** 汤少坤:
  @陈泽 @潘孝权 @陈泽 @潘孝权 cc 
  PR [#504 【Feat】支持 Agent Runtime 工具 Artifact 展示与敏感路径脱敏](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/504)
  前端只有第二点要适配新增的字段，虽然现在使用的artifact，但是只是取数的时候使用output[content]=output.pop(artifact)，实际键还是content，无需适配双通道
  - 为 Agent Runtime 工具返回补充 content 与 artifact 分离通道，实时流和历史消息优先展示面向前端的 artifact
  - 三个搜索/检索类工具的 artifact 改动：web_search 的 artifact 移除网页结果中的 search_engine 字段；hybrid_search 只移除网页搜索结果中的 search_engine，保留知识库结果原字段；list_doc_chunks 的 artifact 补充kb_name 和 doc_name（前端适配）
  - skill 相关 4 个工具的脱敏范围：read、bash、glob、grep 的工具真实 content 保持给模型使用，第二返回值artifact 和公开展示字段统一走技能路径脱敏
    - 技能路径匹配规则一：/mnt/skills/<name>/SKILL.md 替换为 技能说明文件（<name>），例如 /mnt/skills/data-viz/SKILL.md -> 技能说明文件（data-viz）
    - 技能路径匹配规则二：/mnt/skills/<name> 替换为 技能目录（<name>），并保留子路径后缀，例如 /mnt/skills/data-viz/assets/logo.png -> 技能目录（data-viz）/assets/logo.png
    - 技能路径匹配规则三：/mnt/skills 替换为 技能目录，例如 glob 入参 path=/mnt/skills 展示为 path=技能目录
  - 公开 SSE 中完整 on_tool_start.input 保留参数结构并做上述路径替换；仅对 read、bash、glob、grep 的流式工具参数分片置空，避免不完整 delta 片段泄露 /mnt/skills 路径
  - 补充工具 artifact、事件参数脱敏和历史消息提取测试，并通过真实运行验证公开 SSE 与历史非用户消息无 /mnt/
    skills 泄露
- **10:17** 汤少坤:
  工具消息的生命周期有start（入参）、中间chunk、end（最终输出），agentruntime这里有两个地方涉及到工具的生命周期消息，分别是sse和历史checkpoint回溯（无chunk）。因此需要拦截这两者的start（使用同一个脱敏拦截func），而end可以通过conten_and_artifact参数实现直接针对end的拦截。
  开发的时候意识到：好像不需要开启conten_and_artifact也能在sse和历史checkpoint回溯两个场景下实现脱敏策略，区别就是一个end不实时处理但牺牲了存储，一个end实时处理。
  此前脱敏一直进行不下去是因为langgraph的消息生命周期繁多、隐蔽，一直抓不住重点，最大的收获是我们搞清楚了工具的生命周期
- **11:07** 王岚鑫: ![图片](../raw/images/img_v3_0211s_cdd7d0eb-6cd1-4540-b0f0-556fe2826acg.png)
- **11:08** 王岚鑫:
  知识库这边卡住了
  是有在进行什么操作吗还是我这边网络问题。？
- **11:09** 潘孝权: ![图片](../raw/images/img_v3_0211s_58b066ef-58ae-441a-8a8a-2f5959a854dg.png)
- **11:12** 揭熔阳: @王岚鑫 @王岚鑫  rag那边卡住了，你先在 [Artificial Intelligence](https://arxiv.org/list/cs.AI/recent) 这里找一些有各种图表的pdf继续测一测
- **11:13** 陈泽: 我在想，短篇的高并发下，会不会打死 AlgoRAG
- **11:26** 潘孝权: ![图片](../raw/images/img_v3_0211s_ef330e4e-23b0-4bba-8b0b-05edf771cdfg.png)
- **11:31** 汤少坤: @潘孝权 @潘孝权 内存泄露还在是吗
- **11:32** 潘孝权: 这个应该不是内存泄露导致的
- **11:32** 潘孝权: 应该是高峰期导致的内存无法回落
- **11:39** 陈泽:
  结论
    11:28 前后慢的主因不是本机 CPU/内存打满，而是外部搜索依赖 Jina 超时，导致 /api/v1/search/hybrid_search_batch 和 /api/v1/search/fetch_web_content 请求长时间占住 gunicorn sync worker。11:28 以后你感觉恢复，是因为
    Jina Search 的 POST 搜索请求开始恢复到 1-3s 级别；但网页内容抓取 fetch_web_content 这条链路在 11:29-11:35 仍有超时残留。
    关键证据
    - 11:17-11:22 大量 Jina POST https://s.jina.ai/ Read timed out (read timeout=30)。
    - 最慢的搜索请求：
        - 11:20:10 /api/v1/search/hybrid_search_batch 耗时 173789ms
        - 同一批 search_engine_timing 耗时约 173.8s
    - 11:20:15-11:20:18 gunicorn 连续报：
        - WORKER TIMEOUT (pid:11201/11202/11203)
        - 随后拉起新 worker 11582/11583/11626
    - 当前 gunicorn 是 sync worker，5 个 worker，timeout=180。外部调用卡住时，一个请求会占住一个 worker，多个并发慢请求会拖慢整个 API。
    - 没查到 2026-05-20 11:10-11:25 的内核 OOM 记录；gunicorn 日志里的 Perhaps out of memory? 更像 worker timeout 后 SIGKILL 的通用提示，不是本次根因。
    恢复点
    - hybrid_search_batch 在 11:24 后多数恢复到 2-3s：
        - 11:27:26 2047ms
        - 11:28:29 1431ms
        - 11:29:12 2369ms
    - 所以 11:28 看到恢复，基本对应 Jina Search POST 超时结束。
    - 但 fetch_web_content 仍在 11:29、11:30、11:34 有 90s 级请求，说明网页读取 r.jina.ai 链路还没有完全恢复，只是搜索主链路先恢复了。
    建议后续重点处理外部搜索/网页读取的超时隔离：缩短 Jina retry 总时长、给 fetch_web_content 和 hybrid_search_batch 做更严格的请求级 deadline，或把外部抓取从 sync API worker 中隔离出去。
- **11:43** 陈泽:
  @汤少坤 @刘洋 jina 这个提高下优先级，@汤少坤 @刘洋 辛苦两位了，加个高优
  ![图片](../raw/images/img_v3_0211s_0481870d-5b03-413a-818c-7412aa10319g.png)
- **14:56** 汤少坤:
  @陈泽 @陈泽 这个回答的prompt问的是慢的原因，搜索接口慢是合理的，实际应该是内存上去了 虽然没有出现oom，但是实际还是卡了。
  • 主线程的初步统计已经把时间范围拉到 07:00：MinerU 异常最早在 09:11 开
    始出现，09:49 起开始大量 PDFium: Data format error，10:00 后进入持续
    失败状态，11:16 停止。
  根据日志，这个文件解析和内存走势能对应上
    1. 09:00 后后台 PDF 解析任务开始堆积，MinerU 容量不足，持续返回 503
       maximum capacity: 0。
    2. 09:29:58 起关键 PDF 18030409_CERN_rapport_2017EN.pdf 页数读取失
       败，系统按默认 pages=[[1,1000000]] 继续切片，导致产生大量远超真实
       页数的解析任务；随后 MinerU/PDFium 对这些异常页段返回 500 PDFium:
       Data format error。
    - 08:59:23：KB c58df2be53e611f1830c00163e464727 开始批量 PDF 入队。
    - 09:02:03：worker 开始调用 MinerU /file_parse。
    - 09:05:32：首次看到 MinerU 503 Server is at maximum capacity: 0。
    - 09:29:55：开始处理 18030409_CERN_rapport_2017EN.pdf，大小
      19,304,984 bytes。（19M）
    - 09:29:58：该 PDF 页数读取失败：Invalid object in /Pages。
    - 09:36:46 后：该 PDF 大量切片任务开始执行，页段一路推进到 3万+ 页。
    - 09:49:26：该 PDF 开始出现 500 PDFium: Data format error。
    - 10:28:16-11:01:24：mihomo 对 jina.ai 出现 100 条 warning，主要是
      context deadline exceeded、i/o timeout、EOF。
    - 11:13:02：旧 gunicorn worker 因 /api/v1/search/hybrid_search_batch
      超时被杀。
    - 11:16:39-11:16:47：task_executor 收到 shutdown signal，进入
      draining；这是显式停止，不是 OOM。
    - 11:17:07：server 单独重启，新 gunicorn master 启动，task_executor
      未重新拉起。
- **14:58** 汤少坤: ![图片](../raw/images/img_v3_0211s_9174888a-f893-4034-b6d7-512ee0ee8d1g.png)
- **14:59** 汤少坤: [冷汗]
- **15:52** 揭熔阳: ![图片](../raw/images/img_v3_0211s_c994dbf2-4fa2-4923-90f8-2068dc5cec9g.png)
- **16:45** 揭熔阳:
  pr  [fix: revert executor scheduler regression and prevent PDF task storms (#310) · ragservice · Codeup](https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/change/310)
  1. 回滚 0415 的 task executor 调度改动
  2. 修复早上的异常 PDF 解析
  -  页数未知且页码范围是默认无界值时，降级为单个全量任务（mineru直接解析整个文件）
  - `PDFium: Data format error`、`Failed to load document`、`Invalid object in /Pages` 会被识别为不可retry的错误，命中后标记文档失败并清理同文档队列，避免无限 retry。
  ----
  建议：
  -  后续提前拦截结构损坏的 PDF
- **17:03** 陈泽:
  ![图片](../raw/images/img_v3_0211s_1826e862-20aa-40db-943e-8b5f7582114g.png)
  孝权，辛苦改下这个，还是偏了
- **17:09** 揭熔阳:
  ![图片](../raw/images/img_v3_0211s_f61b306c-d15c-46fe-89fb-a07d6faabd0g.png)
  ![图片](../raw/images/img_v3_0211s_809f9919-9ef2-49ac-86a2-abfb65a9be7g.png)
  感觉这种更好一点
- **17:34** 潘孝权:
  @陈泽 PR:[https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/505](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/505)
  - 添加对话列表查询中创建者的搜索支持
  - 支持多个 Assistant ID 过滤器 @陈泽
- **18:02** 陈泽: @汤少坤 @汤少坤 少坤，你空吗？跟你聊个关于搜索改造的事情
- **18:04** 汤少坤: ok
- **18:05** 陈泽: ![图片](../raw/images/img_v3_0211s_e31cb4eb-4464-4b26-8210-f5f7dd33e1fg.png)
- **20:29** 陈泽:
  @潘孝权 ![图片](../raw/images/img_v3_0211s_60eb0542-af81-4c47-b8db-ebbdcf4e626g.png)
  @潘孝权
- **20:32** 陈泽: ![图片](../raw/images/img_v3_0211s_0eac8ea8-b12f-4b51-b912-4951344a8a5g.png)
- **20:32** 陈泽: ![图片](../raw/images/img_v3_0211s_9a242d50-003d-47db-8e7d-926a7820c6bg.png)
- **20:38** 陈泽: ![图片](../raw/images/img_v3_0211s_b43f08f6-1bdc-408b-a540-1e8a748752eg.png)
- **21:17** 陈泽:
  学术版开发完了，真不错
  ![图片](../raw/images/img_v3_0211s_ebf7e8cb-8460-4b76-a436-620af5173d4g.png)
- **22:03** 揭熔阳: [赞][赞][赞]

## 2026-05-21（周四）

- **10:31** 陈泽: ![图片](../raw/images/img_v3_0211t_ea5b1724-20c7-488d-abd6-292d0c29e7fg.png)
- **14:29** 潘孝权:
  结论：这不是典型的 Python 死锁，而是“子代理长时间等待模型/工具结果 + 主 Agent 同步等待子代理完成 + 前端没有可见进度事件”叠加出来的阻塞感。
    我从日志里看到两个主要问题：
    1. 真阻塞来自模型供应商排队超时
       日志里 run_id=448b6217-e415-4fd1-8d5a-de65f3114253 最后报错：
       We were unable to start processing your request within the 900-second timeout limit
       调用栈显示卡在子代理内部模型调用，路径是：
       server/agent_runtime/middleware/tracked_subagent.py:324 await subagent.ainvoke(...)
       然后一路进入 ChatOpenAI._astream，最后由 OpenAI-compatible 客户端抛 APIError。
       也就是说，子代理的模型请求在 DeepSeek/OpenAI-compatible 服务端队列里等了 900 秒还没开始处理。主 Agent 的 task 工具必须等子代理完成才返回，所以用户侧看起来就是不输出。
    2. “社工论文设计”这个 query 不是失败，而是触发了澄清但前端可能没展示
       日志里两次出现：
       intercepted ask_clarification
       问题分别是：
        - “你的介入方法倾向哪种？”
        - “在‘选择性介入’设计中，‘选择’的主体和标准如何设定？”
       这说明 Agent 进入了澄清分支，并且后面 billing 显示 run 是 success。但当前默认 assistant 用的是 legacy clarification，返回的是 ToolMessage，见 server/agent_runtime/middleware/clarification_legacy.py:65。如果前端只渲染 assistant 文本，不渲染 on_tool_end 里的 ask_clarification 内容，就会表现为“卡住没说话”。
    还有一个很关键的并发隐患：
    server/agent_sessions/chat_stream_service.py:713 的 thread 运行锁续租最多只续约约 10 分钟：THREAD_RUN_LOCK_TTL=300，30 秒续一次，最多 20 次。你的 deep agent 任务实际能跑 20 多分钟，日志里也出现了：
    [thread_run_lock] 释放跳过 ... reason=background_finished
    这表示任务结束时锁已经不是自己持有了，通常是锁过期了。锁一过期，同一个 thread 就可能再次启动新 run，造成同会话并发写 checkpoint、消息流错乱、重连状态异常。
    建议优先改这几处：
    1. 给 LLM 配置短一点的客户端超时，比如在 configs/llm_providers.yaml 给 deepseek/deepseek-v4-pro 加 timeout: 180 或 300，不要等供应商 900 秒才报错。
    2. 在 server/agent_runtime/middleware/tracked_subagent.py:324 包一层 asyncio.wait_for，子代理超时后返回可见的工具失败消息，而不是把主 Agent 整个拖死。
    3. 修改 server/agent_sessions/chat_stream_service.py:713 的锁续租逻辑，不要 10 分钟后停止续租；至少按 run 最大时长续租，或直到后台任务结束。
    4. SSE 生成器现在 30 秒没消息就继续等，不发心跳，见 server/agent_sessions/chat_stream_service.py:1116。应加 heartbeat/progress 事件，否则长工具调用期间前端就是静默。
    5. 把 ask_clarification 转成前端明确渲染的 action_required 或普通助手消息，避免“成功结束但用户看不到问题”。
    另外，你以为的“子代理并发”当前其实被强制压成 1 了：server/agent_runtime/middleware/factory.py:105 写了 effective_subagent_limit = min(max_concurrent_subagents, 1)。所以真正放大问题的不是同一轮 3 个 subagent 并发，而是多个会话/多次请求同时打到模型供应商，加上长任务锁过期后的同 thread 并发风险。
- **14:55** 揭熔阳:
  @陈泽 @陈泽 
  解析卡住是因为昨天我提的那个 PR 还没合并进去，然后今天又有 9 个页数识别失败的 PDF 触发了昨天的问题。
  我先把 Redis 清一下，然后下午我看能合并的时候去合并一下。
- **15:06** 陈泽:
  @汤少坤 @汤少坤 少坤，你方便改下这个吗
  ![图片](../raw/images/img_v3_0211t_3db95acf-7a07-4fe4-ac19-048a4e48945g.png)
  ![图片](../raw/images/img_v3_0211t_8e96ebdd-923b-471a-bfa8-a944877295fg.png)
- **15:16** 陈泽: PR：https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/507feat: Academic Assistant MVP 完整注册与 journal skill 重命名- 注册 AcademicAssistant（assistant_id=academic），含 10 个子智能体和 10+ 个 skill- 注册 10 个学术子智能体（intake_guide 到 devils_advocate），支持动态工具白名单- 新增 11 个学术 prompt 文件和 10 个 skill 定义- agent.py 加载 academic.md 主 prompt- academic-journal 加入 AcademicAssistant 和 DefaultAssistant 的 allowed_skills- 补充端到端 SQL 工具测试：验证 resolve_allowlist 实际 materialise SQL 工具
- **15:23** 汤少坤: @陈泽 @陈泽 我看看
- **15:46** 汤少坤: 现在好了，不提了
- **15:46** 汤少坤: 155还提吗
- **15:46** 汤少坤: [呆无辜]
- **15:53** 陈泽: 155 提啊
- **15:53** 陈泽: 大方针
- **15:53** 陈泽: @汤少坤 @汤少坤 给个截图？
- **15:53** 汤少坤: 我弄一下155的  刚刚没保留
- **15:54** 汤少坤:
  主要是大纲的改动：
  ![图片](../raw/images/img_v3_0211t_463ab90f-8bb6-4dda-aac0-f22ee685979g.png)
- **15:54** 汤少坤: ![图片](../raw/images/img_v3_0211t_aac432a2-6c30-4f1c-8dc6-eaf57fb6dfdg.png)
- **15:54** 汤少坤: 有一个撰写还没完成，这个bug主要是大纲引起的
- **15:57** 陈泽: ok
- **16:01** 揭熔阳:
  @王岚鑫 @王岚鑫 
   对了，这个也测一测
  ![图片](../raw/images/img_v3_0211t_0ed369e5-bcc0-4a18-8bbb-7b8baf798dbg.png)
  之前我们用的是 /file_parse，之后解析可以换成 /tasks 异步接口
- **16:24** 陈泽: @汤少坤 @汤少坤 他不是撰写思路那里就出问题了吗
- **16:24** 汤少坤: 都有的
- **16:24** 汤少坤: 我三个地方都看了
- **16:25** 汤少坤: 我大概意思是大纲及之前的阶段
- **16:40** 汤少坤:
  @陈泽 标题思路、重新生成思路、大纲（全部垂类、通用）、撰写（全部垂类、通用）都弄了@陈泽 
  ![图片](../raw/images/img_v3_0211t_8517ef02-14de-4ed7-a417-6336fd64792g.png)
  ![图片](../raw/images/img_v3_0211t_510c530b-204c-4492-8ac6-c696fa88217g.png)
- **17:01** 陈泽:
  # 学术检索 / 文献元数据源（Academic Assistant 后续增强）
  # Crossref 免费接口通常不需要 API key；建议配置联系邮箱进入 polite pool
  CROSSREF_MAILTO=chenze@fayutech.com
  # OpenAlex 当前使用 API key；免费 key 可在 OpenAlex 控制台申请
  OPENALEX_API_KEY=3UQFf7CFjOHNFm2KkIa5F1
  # Unpaywall 基于 DOI 查询开放获取全文版本，要求 email
  UNPAYWALL_EMAIL=chenze@fayutech.com
  # Semantic Scholar 后续增强源，API key 可选
  SEMANTIC_SCHOLAR_API_KEY=s2k-AChnfQVPu7h7aBYvndlLKoyb3rw0Efs8jMZEi2CF
- **17:16** 陈泽: ![图片](../raw/images/img_v3_0211t_80c1e63c-4fbe-4cda-a6a2-a060c0e26bdg.png)
- **17:17** 潘孝权: ![图片](../raw/images/img_v3_0211t_d3b94773-7cf6-4b5d-b04e-30357a78589g.png)
- **18:51** 揭熔阳: ![图片](../raw/images/img_v3_0211t_3b65de2e-c9f5-4ea7-abe6-039628048b0g.png)
- **18:51** 揭熔阳: 之后解析速度可以是现在的四倍
- **19:09** 陈泽: ![图片](../raw/images/img_v3_0211t_46ae18b7-ee49-4859-8927-9c9e3140839g.png)
- **19:29** 揭熔阳:
  @陈泽 pr：[feat: add MinerU endpoint pool (#311) · ragservice · Codeup](https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/change/311)
  4 个端口同时启动 MinerU 实例
  MinerU 解析阶段的并发吞吐变成原来的 4 倍 ，速度差不多也是原来的四倍
  整体解析速度测下来大概是原来的 3.6 倍 ，显存， 内存， cpu占用，I/O 表现都正常 
  @陈泽
- **19:30** 陈泽: merge
- **19:31** 揭熔阳:
  ![图片](../raw/images/img_v3_0211t_833357b8-bd5d-464b-b57a-f29140c493bg.png)
  剩下九个失败的全都是本身打不开的pdf
- **19:31** 揭熔阳: ![图片](../raw/images/img_v3_0211t_5449d93b-ff77-4c78-85b8-d94f81b8548g.png)
- **19:32** 汤少坤: [赞][赞][赞]
- **19:38** 汤少坤: [图片] [Invalid image JSON]
- **19:46** 陈泽: @潘孝权 @潘孝权 孝权，http://47.94.94.82:4001/login，这个开下撰写模块，应该是被过滤掉了
- **19:46** 陈泽:
  商研内测5
  SHANGYAN_TEST5
  um21e5umYq
  http://47.94.94.82:4001/login
- **19:53** 汤少坤:
  ![图片](../raw/images/img_v3_0211t_8edae4af-7510-432a-9202-93ef2697f3eg.png)
  上次做的匹配不如他们这个，后续需要重新优化一下
- **19:56** 陈泽:
  ![图片](../raw/images/img_v3_0211t_4b1bc49c-b6be-48e3-8def-cca4b9c82f9g.png)
  这个要不要改下
- **19:58** 陈泽:
  @潘孝权 知识库构建、量化库构建
  注意这个不是合规
  ![图片](../raw/images/img_v3_0211t_122bf375-9996-43ba-a939-fe2d9df9278g.png)
  @潘孝权
- **20:06** 陈泽: ![图片](../raw/images/img_v3_0211t_c5430f68-22c7-4343-8e06-6e246bbf8bdg.png)
- **20:06** 陈泽: 知识仓库，数据仓库
- **20:07** 陈泽:
  ![图片](../raw/images/img_v3_0211t_22dcd15c-b0b2-4a17-a8bf-7f0e8adbeb4g.png)
  datgs 的也改吧
- **22:53** 陈泽:
  后续我们可以把一些经验汇聚在 docs 中
  ![图片](../raw/images/img_v3_0211t_858c26d5-dc7b-4baf-ae94-1ba4614cf30g.png)

## 2026-05-22（周五）

- **10:58** 潘孝权:
  @陈泽 PR:[https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/509/commits](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/509/commits)
  - 添加子代理超时处理和心跳事件
  - 优化线程运行状态管理
  - 使用deep_agent生成推荐问题 @陈泽
- **11:37** 刘洋:
  @陈泽 https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/change/312/diffs#file=847dd10f0adb3b80eef4761de6b626776534620c
  fix: 将 binary 下载移入 chunk_limiter 内部，防止多任务并发 OOM @陈泽
- **11:38** 陈泽: @揭熔阳 cc@揭熔阳 ，task 部署
- **12:35** 陈泽:
  [merge_forward] [2026-05-22T12:24:37+08:00] 张润泽:
      [Image: img_v3_0211u_1148adb6-091a-4df1-9b50-188db08648dg]
  [2026-05-22T12:24:50+08:00] 张润泽:
      每次开头时效性的问题很影响用户体验
  [2026-05-22T12:25:10+08:00] 张润泽:
      总是一开始有时效性的问题
- **12:35** 陈泽: @汤少坤 @汤少坤 少坤，方便看下吗？
- **13:32** 汤少坤: 我看看吧
- **13:59** 汤少坤: @陈泽 @陈泽 不太理解，后面不是写了2026年的吗
- **14:00** 陈泽: 他不要一季度
- **14:00** 陈泽: 直接干掉吧
- **14:00** 陈泽: 省心
- **14:00** 陈泽: 省的老反馈这些时间上的 case
- **14:01** 汤少坤: 好吧
- **14:32** 汤少坤: ![图片](../raw/images/img_v3_0211u_dd47114a-7216-43e5-8a30-2d801c8c87cg.png)
- **14:32** 汤少坤: ![图片](../raw/images/img_v3_0211u_19968311-93d3-4005-84a0-0993e6f2b11g.png)
- **14:33** 汤少坤: 引言出现了图
- **14:34** 陈泽: 引言还是别出图了
- **14:34** 陈泽: 脑壳大
- **14:34** 汤少坤: [表情]
- **14:35** 汤少坤: 这个时间应该不是大纲的问题了 我调整过还是会有
- **14:35** 汤少坤:
  ![图片](../raw/images/img_v3_0211u_608e1872-806a-45c5-a9b5-5bb64739dfag.png)
  排查一下主要是撰写规划出的问题
- **16:13** 刘洋:
  https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/859
  fix: 数据看板文档计数改用服务端 total_doc_num，修复分页累加偏低问题
  4 个版本的知识库选择组件（default / teaching / showcase / sidepanel）均改为优先使用 ragservice 返回的total_doc_num 服务端聚合值。通过 typeof 判断实现降级：当后端未部署新版本时自动回退到旧的客户端 reduce 累加逻辑，确保灰度窗口期不会显示 0 或页面报错。配套后端 PR：ragservice list_kbs API 新增 total_doc_num 字段。
  https://codeup.aliyun.com/650e8d2192108620057189c1/llm/ragservice/change/313
  fix: list_kbs API 新增 total_doc_num 聚合字段，修复数据看板文档计数偏低
- **16:20** 汤少坤:
  ![图片](../raw/images/img_v3_0211u_b845b700-3c0d-427d-9665-cd06c0be9a0g.png)
  这个也不错
- **16:23** 潘孝权: 我感觉这个更好
- **16:35** 汤少坤:
  @陈泽 @陈泽 
  ![图片](../raw/images/img_v3_0211u_6a63d08c-7c61-4ff1-9603-bf92e55ff7fg.png)
- **16:35** 汤少坤: 干掉了
- **16:37** 汤少坤:
  改动：
  1. 撰写规划、写作 采用target_chapter_name动态渲染；
  2. 缩短引言篇幅（article_length控制）：短中一个段落，长2个段落、超长2~3个段落
  3. 把之前让模型根据article_length自动选择长度篇幅的改为jinjaj2动态渲染
  4. 大纲也加入了引言部分的idea指引
- **16:48** 陈泽: 辛苦少坤
- **17:03** 陈泽: ![图片](../raw/images/img_v3_0211u_a3f7393f-3c8d-4da4-a607-d71ba668c79g.png)
- **17:04** 陈泽: ![图片](../raw/images/img_v3_0211u_862f3212-236f-4c59-a84e-ea2f336d4d5g.png)
- **17:05** 陈泽: ![图片](../raw/images/img_v3_0211u_9a6ab503-e3fd-4025-a2ba-8a62d5b267cg.png)
- **18:09** 汤少坤: ![图片](../raw/images/img_v3_0211u_21ecf441-0d70-47ac-b2b6-e5bf4f552f7g.png)
- **18:13** 陈泽: 效果还行，价格死贵
- **18:36** 汤少坤: [新月脸]
