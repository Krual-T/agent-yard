---
type: Design Draft
title: DATGS 知识库 v2
description: 开发机algorag-22m已恢复33分块及10个Wiki；测试机.env已同步，出口IP待加云端白名单
tags: [work, datgs, knowledge-base, wiki, ontology]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: owner-select-algorag-22m-20261106
    resource: conversation://codex/01a1b11d-e8ca-7462-9d9d-3e926ab3c31e
    author: human:tang-shaokun
    title: 要求将AI4SS知识库ES切换为algorag-22m，并确认同步测试机.env
  - id: algorag-22m-development-switch-20261106
    resource: command://ssh/fayu-dev-tsk/2026-11-06-ai4ss-algorag-22m-switch
    author: agent:jarvis
    title: 开发机切换ES、核对私有环境配置、重启服务，恢复33分块索引与10个Wiki页面
  - id: elasticsearch-basic-auth-20261106
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998
    author: agent:jarvis
    title: AI4SS Elasticsearch独立用户名密码认证，95项回归及真实云端索引检索通过
  - id: stage-knowledge-worker-configuration-20261106
    resource: command://ssh/datgs-backend-test/2026-11-06-ai4ss-algorag-22m-switch
    author: agent:jarvis
    title: 按本人授权同步测试机鉴权及知识处理配置，服务重启正常，实际ES访问受出口IP白名单阻断
  - id: owner-stop-shared-knowledge-es-20261106
    resource: conversation://codex/01a1b11d-e8ca-7462-9d9d-3e926ab3c31e
    author: human:tang-shaokun
    title: 追问新建ES为何无法写入，并明确要求关闭该ES
  - id: shared-knowledge-es-stopped-20261106
    resource: command://ssh/fayu-dev-tsk/2026-11-06-stop-shared-knowledge-es
    author: agent:jarvis
    title: 按本人要求停止共享知识库新增ES，确认容器退出、29406端口关闭、数据卷保留
  - id: cyanobacteria-upload-index-failure-20261106
    resource: command://ssh/fayu-dev-tsk/2026-11-06-cyanobacteria-upload-index-failure
    author: agent:jarvis
    title: 只读核对蓝藻分割空间文档、持久任务、OSS原件与ES分片分配，确认磁盘高水位阻断索引
  - id: shared-release-20261106
    resource: command://ssh/fayu-dev-tsk/2026-11-06-knowledge-v2-shared-release
    author: agent:jarvis
    title: 按本人授权合并前后端PR，更新5000/5006、关闭独立示例并回收工作树
  - id: owner-legacy-client-compatibility-scope-20261106
    resource: conversation://codex/01a1ae78-ae3c-7533-a44e-59d5502598a9
    author: human:tang-shaokun
    title: 明确AI4SS当前没有使用者，兼容性应关注旧DATGS客户端，停止将AI4SS历史数据兼容作为发布重点
  - id: owner-interface-feedback-20261106
    resource: conversation://codex/01a1ae78-ae3c-7533-a44e-59d5502598a9
    author: human:tang-shaokun
    title: 指出新增资料与Wiki管理页面不协调、样式变丑，并询问正式部署与旧客户端兼容性
  - id: live-demo-20261106
    resource: command://ssh/fayu-dev-tsk/2026-11-06-knowledge-v2-live-demo
    author: agent:jarvis
    title: 隔离部署、真实模型生成、原件分析、成果收藏及Wiki来源与历史验收
  - id: implementation-backend-20261106
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/992
    author: agent:jarvis
    title: 空间知识库v2后端实现、验证与部署条件
  - id: implementation-frontend-20261106
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1366
    author: agent:jarvis
    title: 空间资料、知识素材与Wiki工作台实现及浏览器验证
  - id: owner-file-processing-priority-review-20261105
    resource: conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a
    author: human:tang-shaokun
    title: 回述11月4日原文件分析选择的依据与专项解析优先级
  - id: owner-intent-20261102
    resource: conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec
    author: human:tang-shaokun
    title: 准备开发区别于现有知识库的 v2，计划引入 DARPA 代码并讨论库类型及 Wiki 本体论设计
  - id: source-inspection-20261102
    resource: command://ssh/fayu-dev-tsk/2026-11-02-knowledge-base-v2-source-inspection
    author: agent:jarvis
    title: 只读核对 DATGS develop@eb309254 和 DARPA backend main@2c2317f8 的知识库接口及 Wiki 模型
  - resource: https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html
    title: Ontology Development 101
  - resource: https://www.w3.org/TR/skos-primer/
    title: SKOS Simple Knowledge Organization System Primer
  - resource: https://www.wikidata.org/wiki/Help:Statements
    title: Wikidata Statements：属性、限定条件与来源
  - id: discussion-continuation-20261102
    resource: conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58
    author: agent:jarvis
    title: 库用途模板、Wiki 对象和带条件的研究结论建议，待本人讨论
  - id: owner-foundation-direction-20261103
    resource: conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58
    author: human:tang-shaokun
    title: 原则上认可空间知识组织方向，优先准备数据库基础，明确使用 Celery
  - id: celery-foundation-inspection-20261103
    resource: command://ssh/fayu-dev-tsk/2026-11-03-kb-v2-celery-inspection
    author: agent:jarvis
    title: 只读核查 DARPA 当前模型与保留的 Celery 实现，以及 DATGS 数据库、空间与任务接点
  - id: foundation-design-20261103
    resource: https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f
    author: agent:jarvis
    title: DATGS 知识库 v2：数据与 Celery 基础设计，文档与 Wiki 基础已审阅，整体替换范围已修订
  - id: owner-replacement-scope-20261103
    resource: conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58
    author: human:tang-shaokun
    title: 明确弃用现有知识库和量化库，要求解释库类型及 Wiki CRUD、入口和生成机制
  - id: owner-source-and-form-20261103
    resource: conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58
    author: human:tang-shaokun
    title: 知识来源为用户上传文件和对话产生知识，两者都产生 Wiki；内容类型分文本、数据和 Wiki
  - id: owner-material-granularity-and-favorites-20261104
    resource: conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0
    author: human:tang-shaokun
    title: 知识素材同时包含完整成果与提炼条目，后续计划将 Sandbox 产出收藏到知识素材
  - id: owner-workflows-and-data-model-question-20261104
    resource: conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0
    author: human:tang-shaokun
    title: 明确上传、收藏、Agent维护Wiki及知识网络四条流程，并讨论将数据文件统一作为资料管理
  - id: owner-complete-schema-comparison-20261104
    resource: conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0
    author: human:tang-shaokun
    title: 要求完整列出DARPA与WeKnora对应数据库表，解释每个字段及使用流程，并给出判断；明确不要MVP裁剪
  - id: owner-original-file-design-update-20261104
    resource: conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0
    author: human:tang-shaokun
    title: 讨论取消Parquet与专用数据表、由Agent读取文件分析，并要求同步更新总设计与差异对照
  - resource: https://github.com/Tencent/WeKnora/blob/main/frontend/src/views/knowledge/KnowledgeBaseEditorModal.vue
    title: WeKnora 创建入口源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledgebase.go
    title: WeKnora 知识库类型与能力判定源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/internal/types/indexing_strategy.go
    title: WeKnora 索引能力配置源码，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md
    title: WeKnora Wiki 官方文档，2026-11-02 读取 main
  - resource: https://github.com/Tencent/WeKnora/blob/main/internal/agent/tools/data_analysis.go
    title: WeKnora 按资料 ID 执行 DuckDB 分析，2026-11-03 读取 main
---

# DATGS 知识库 v2

## 当前实施状态（2026-11-06）

本轮按既有数据库与实现设计完成主体开发，在 `fayu-dev-tsk` 的前后端独立任务工作树验证、提交并推送主题分支 `user/tangshaokun/ai4ss-knowledge-v2`。11月6日按本人要求启动独立体验实例，完成原件分析、成果收藏和 Wiki 回流；补齐自动 Wiki 的对话与计算出处、来源查询、向量请求分批及可配置的 R 镜像，修复真实模型的结构化请求失败，并限制旧普通项目的学术任务入口，避免创建请求返回422。同步最新后端 `develop` 后修正迁移版本冲突。随后按本人明确授权，两个 PR 通过正常评审流程以普通合并方式进入 `develop`，共享5000/5006已更新，独立5010/5016示例已关闭，前后端任务工作树已正常回收；未执行业务旧资料迁入。

| 交付 | 来源提交 | 合入 develop 的提交 |
| --- | --- | --- |
| [后端 PR 992](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/992) | `6d9cb084328f1b317973445a10e53a795913b98f` | `c481288155b7a5ab62410fe60eaeb51b5d1d0ec6` |
| [前端 PR 1366](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1366) | `f0a6c63fb82a0f76c6fe97ceb17dc419bdce223a` | `d37e817401e6b3e46c82a35bf5caec3bac8766d9` |

共享服务从固定主工作区运行，数据库核验为唯一头 `20261106_0003`，结构检查无漂移。5006已启动API、Celery worker与Beat，知识处理任务在默认队列消费者中注册，使用真实embedding与摘要模型，以及包含R的Sandbox镜像。发布时新建的本机ES29406已于22:04按本人要求停止；22:38开发机切换到本人选定的云端 `algorag-22m`，22:48按本人授权同步了共用任务队列和数据库的测试机配置。两机连接目标及索引前缀 `ai4ss-knowledge-v2`相同，账号密码分别保存在各自后端私有 `.env`；测试机实际访问仍被云端IP白名单阻断，后续任务存在被该机领取后失败的风险。后端当前运行已验证的 `108260f7c9a35c08ae88c5df8ec02b43e97cb24b`，两个固定部署目录均为detached HEAD；[PR 998](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998)尚未合并，`develop`仍为上表提交。蓝藻文档已恢复完成，详情见下方故障与切换记录。

5000显式以`NEXT_PUBLIC_CUSTOM=ai4ss`生产构建，耗时201.46秒，实际提供的构建ID为`uDq-YI4R1LejVsZuvczPr`；登录页、AI4SS页面及代理到5006的空闲检查均返回200，实际脚本选择AI4SS主题。本机原5000转发访问到同一构建。既有前端环境文件保持原内容，初次部署记录位于开发机`.dev/knowledge-v2-release-20261106/`。

本人指出新增资料／Wiki管理页面与现有AI4SS不协调，截图显示大面积遮罩弹窗、原生表单和卡片列表。修复已进入前端PR：管理页改在现有主内容区打开，保留左侧导航和原对话实例，沿用现有颜色、字体、图标及操作样式；资料和Wiki默认打开首项，上传和编辑说明按需展开。AI4SS类型检查及161项相关检查通过，工作区33项回归通过；页面组合检查覆盖关闭后保留对话、草稿、目录与焦点。本轮真实浏览器连接仍受插件内部异常阻塞，尚未完成修复后截图与真实点击验收。

本人进一步指出旧页面样式变化并提供原界面截图后，核对实际服务脚本查明体验构建漏设`NEXT_PUBLIC_CUSTOM=ai4ss`，编译进了默认`datgs`客户配置；原5000实际脚本使用`ai4ss`。`_app`按该配置设置`html[data-custom]`，气泡、输入框、按钮等AI4SS主题规则以`html[data-custom="ai4ss"]`为前提，因此CSS仍存在时也会失效。两个服务的公共CSS字节一致，其余既有样式规则逐条对比未改变；此前仅检查源码差异、将问题归到新增管理页的定位不完整。独立运行配置已显式指定AI4SS，并在构建入口检查该值，避免后续静默回落到DATGS默认主题。重新部署后实际脚本确认选择`ai4ss`，构建ID为`or7J6ZMhmSBkNcj47Yk78`；携带原AI4SS的`aiforss`平台请求头，经前端代理的登录、用户信息与Wiki请求均返回200。验证记录保存在运行目录的`frontend-health.json`。

现在可沿一条路径理解实现：用户在空间上传 Excel，服务保留完整原件并登记资料，Celery 解析、建立检索索引并处理 Wiki；项目 Agent 根据当前空间和会话授权准备原件，在 Sandbox 中用 Python 或 R 分析。实际输入、脚本与结果随执行及历史 attempts 保存，用户可以从文件预览、已发布成果或对话选段收藏知识素材，也可以直接写条目。Wiki 编辑器提供目录、版本冲突、历史恢复、历史来源下载、问题处理和页面链接网络。

后端新增 `20261106_0003` 迁移，依赖最新开发分支的 `20261106_0002`，包含计划中的 14 张表。此前知识库使用的 `0002` 与新合入的批量审阅迁移撞号，已在主题分支同步目标后修正。旧 ALGORAG/QT 资料通过持久计划迁入，固定接受用户及请求身份，支持检查点失败后的恢复；每份资料接受前复查当前来源授权。Sandbox 完整准备候选集合后发布，创建失败或 Redis 回包丢失会复核实际代次；用户取消时等待发布和资源绑定收尾，再传播取消。

验证结果：

- 后端组合回归 146 项通过；后续新增取消及 Redis 回包故障专项 3 项通过，提交门禁通过。测试使用真实 PostgreSQL、Redis、Celery prefork worker、Docker Sandbox 和 Elasticsearch 8.15.3 容器；Python/R 实际读取 CSV 并保存结果。旧执行结果被收藏后仍读取封存字节，沙箱同路径后续覆盖不改变收藏内容。
- 前端 AI4SS 类型检查、51 项组件测试和 29 项工作区测试通过；真实浏览器的 14 项合同验证通过，包含 390px 收藏表单，页面错误为空。浏览器使用 HTTP 契约替身，未连接部署后端。
- 前端全量与原始 `e20d2379` 对照，两版均为 2799 项通过、77 项失败；76 个失败相同，另一个为时序波动，两边单跑通过。上述自动测试中的模型与 embeddings 使用 HTTP 服务替身。
- 部署补修分别通过来源回归12项、Wiki API 9项、配置与 Sandbox 回归78项、向量协议与真实 ES 回归7项。迁移回归7项通过，覆盖空库及从最新开发版本带数据升级；体验库完整升级至 `20261106_0003`，`alembic check` 无 schema drift。
- 独立实例已用真实 `dashscope/deepseek-v4-pro-0813` 生成两份人工 CSV/Markdown 样例的摘要页，真实 `text-embedding-v4` 建立向量并完成混合检索。11条向量输入从分批前的 HTTP 400 修至返回11个1024维向量。两份当前原件和两份历史来源下载与原文件字节一致；手工导航页编辑、旧版本409冲突和恢复至v3通过，双链已建立。此前隔离样例中，模型服务两次返回语法编译超时，持久任务自动重试后完成。
- 实际研究通过 Agent 读取原始 CSV 和方法说明，用 Python 生成六行结果：A 站逐日 12%、16%、21%，B 站 5%、7%、9%，逐行复算一致。结果收藏到知识素材后自动生成“人工水华样例：真实计算结果”，Wiki 保留真实执行身份，输入、脚本、结果下载均与实际文件逐字节一致。
- 收尾新增来源 API 与跨执行回归21项通过，生成及来源管道回归12项通过；前端新增项目类型回归6项，相关检查119项及最新目标引入的19项回归通过。生成请求改为 JSON object 模式，字段契约随消息发送并保持完整本地校验；同一人工 CSV 的5次真实调用全部通过，耗时4.55—6.46秒。
- 本轮连接部署后端的浏览器点击验收受插件内部 `timeoutMs` 异常阻塞；生产页面、脚本和带真实登录身份的前端 API 代理已用 HTTP 验证。此前14项浏览器测试使用契约替身。新版真实出处接口返回200，原execution及输入、脚本、结果资源投影匹配。真实研究的一次 `publish_artifact` 因模型省略文件扩展名失败，工作区结果可下载并成功收藏；正式 Artifact 发布本次未通过。

### 蓝藻文档故障与ES切换（2026-11-06）

本人报告“蓝藻分割方向”空间刚上传文档后显示知识库解析失败。21:56在共享后端 `develop@c4812881` 只读核对数据库、Celery日志、OSS原件与Elasticsearch分片分配，确认以下状态：

- 共享知识库v2连接Fayu开发机上本次部署新建的单节点ES：容器`datgs-knowledge-v2-shared-es`，官方镜像`docker.elastic.co/elasticsearch/elasticsearch:8.15.3`，宿主机`127.0.0.1:29406`映射容器9200。持久卷`datgs-knowledge-v2-shared-es-data`位于系统盘的`/var/lib/docker/volumes/datgs-knowledge-v2-shared-es-data/_data`，容器内挂载至`/usr/share/elasticsearch/data`；实际服务返回版本8.15.3。
- 文档为《太湖蓝藻智能感知与预报预警-总体服务方案.docx》，于北京时间21:44:57上传；资料ID为`fc32328c-acdf-4b5a-9224-113ab0ee96e9`，知识库ID为`70bb710e-6b7b-4088-b997-a287871de298`。正文提取已生成33个分块；OSS原件读回为1,667,472字节，与登记大小一致。
- 失败发生在`search_index.write_chunks`的ES批量索引写入。`http://127.0.0.1:29406`可连接，但集群为red，目标索引的主分片未分配。`_cluster/allocation/explain`明确返回`disk_threshold: NO`：节点使用率90.3%，超过默认high水位90%；可用38.1GiB，低于要求的39.3GiB。容器使用宿主机系统盘，宿主机磁盘余量触发了此限制。
- 写入先后出现`httpx.ReadTimeout`、`knowledge.index_unavailable`与`knowledge.index_write_failed`。后处理任务2（`knowledge.wiki`）累计失败5次，于21:54:00进入失败队列，最终错误为`knowledge.index_unavailable`；资料状态为`failed`，Wiki页面数为0，摘要模型调用尚未开始。处理代码将后处理错误写到资料的`parse_status`，因此界面呈现“解析失败”。

新建容器的数据卷仍落在宿主机系统盘；ES按整块文件系统的可用空间判断水位，因此空的新索引也会触发该限制。[Elastic官方排障说明](https://www.elastic.co/docs/troubleshoot/elasticsearch/red-yellow-cluster-status)建议优先释放或增加磁盘空间，调高水位属于临时处理。共享发布核验应加入真实索引写入，以覆盖服务可连接、主分片不可用的状态。

本人随后明确要求关闭该ES。北京时间22:04:53执行`docker stop --time 20 datgs-knowledge-v2-shared-es`，核验容器为`exited`、`running=false`，宿主机29406端口不再监听，持久卷`datgs-knowledge-v2-shared-es-data`保留；该容器在切换后保持停止。

本人指定改用此前使用的云端 `algorag-22m`。本轮先确认该实例返回Elasticsearch 8.17.0，实际创建临时索引、写入并执行向量查询通过，随后删除探针索引。后端原来只支持API Key，本轮新增独立 `KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD` 并使用HTTPX Basic Auth；配置、HTTP鉴权、settings、audit与embeddings定向回归95项通过，静态提交门禁通过。使用新代码及真实embedding连接该云端ES，写入、关键词和向量查询通过，临时索引清理完成。

22:38在开发机固定后端目录部署PR 998来源提交，保留`develop`分支原提交；通过共享集成锁、业务空闲和本机10个worker占用检查后停止后端，更新私有`.env`并按既有入口启动API、worker与Beat。凭据文件权限为`0600`，其他配置逐项核对保持原值。索引使用独立前缀`ai4ss-knowledge-v2`，未修改旧ALGORAG索引。22:39通过维护CLI重试失败队列1，生成新任务3；22:40:58资料变为`completed`，错误清空，33个分块索引为`ready`，云端实际记录数33，自动生成10个Wiki页面。对该资料分别执行关键词和向量检索，两种模式均命中12个候选分块；无需重新上传原件。

切换时发现测试机`datgs-backend-test`也消费相同默认队列、连接同一`datgs_test`数据库，其ES配置为空。该机`/root/datgs-backend/AGENTS.md`原要求STAGE只读排查；说明此边界后，本人明确要求同步`.env`。22:48将同一鉴权提交部署至测试机固定目录`/root/datgs-backend`，同步ES配置，保留其他环境值及既有未跟踪文件。随后发现该机也缺少embedding配置，一并补齐开发机现有的10项`KNOWLEDGE_*`环境值；22:53重启后6007健康入口返回200，摘要模型可正常构造，真实embedding请求返回1024维向量，知识处理worker已注册。PR 998仍待合并。本次授权用于该次同步，未修改STAGE规则文件。

测试机直连云端ES返回403及`ip_not_in_whitelist`，环境代理开启或关闭的结果一致。通过ECS元数据确认该机出口IP为`60.205.162.239`，待在`algorag-22m`的`PUBLIC_ES`白名单中追加`60.205.162.239/32`，保留现有条目；回滚时只移除此新增项。[阿里云白名单配置说明](https://help.aliyun.com/zh/es/user-guide/configure-a-public-or-private-network-access-whitelist)确认客户端公网IP需要加入应用访问白名单。本轮未修改云端白名单：本机与开发机均没有云CLI管理账号配置，浏览器控制工具也报错，已请本人在控制台补充该项后继续验证。

开发机私有配置备份、部署脚本及健康记录位于`/home/tsk/projects/datgs/.dev/ai4ss-algorag-22m-20261106/`；测试机对应记录位于`/root/.local/state/datgs/ai4ss-algorag-22m-20261106/`。凭据不进入Git或Wiki。鉴权任务工作树在核对源码已推送、无业务数据或配置需要保留、无进程及容器挂载占用后已正常回收；主题分支和PR保留。

### 旧客户端兼容性核查（2026-11-06）

独立5010/5016体验服务此前使用正式仓库的PR来源和生产构建；修正客户配置后的生产构建耗时169.09秒，页面、脚本与知识管理样式返回200，经前端代理的真实登录、用户信息和Wiki页面请求均返回200。收尾时已将共享5000/5006更新到上表合并提交，并关闭独立体验服务。新知识管理前端需要配套新后端，不能单独连接旧后端使用新增功能。

2026-11-06本人明确：AI4SS当前没有使用者，本轮兼容性目标是旧DATGS客户端。以旧客户端连接新后端后仍能正常登录、操作旧知识库与量化库、写作、审验及使用既有会话和工具为发布约束；共享Sandbox与运行时改动按这些真实消费者核查。AI4SS可直接采用知识库v2，其历史资料和旧绑定迁移不列为发布前提，不为此继续增加兼容机制。

已核对普通DATGS的旧ALGORAG/QT、登录、写作和审验接口保留，其他应用默认不启用空间知识库；量化资料挂载仍走原QT分支。前端PR没有改动旧客户端的公共对话组件、登录、客户配置、主题、全局样式和应用入口。AI4SS资料读取改用v2属于其新功能实现范围。此前反复强调旧AI4SS空间先迁移再发布的结论已按本人说明修正。

定向检查62项通过，覆盖旧路由合同、工具投影、文件读取、bash命令、沙箱获取与运行时装配。运行时装配另有5项失败，在后端目标`develop@b244ecab`的隔离工作树复现相同5项，涉及现有事件处理或取消流程；该基线工作树已回收。失败详情保存在开发机`/tmp/datgs-legacy-compat.log`及`/tmp/datgs-legacy-compat-baseline.log`，不作为已通过的兼容性证据。

### 共享入口与使用流程

当前共享前端入口为 [AI4SS](http://localhost:5000/login?redirect=%2Fai4ss)，服务运行在开发机，通过原有5000转发访问，沿用共享实例原账号。进入空间后，左侧空间资料和知识素材入口可管理原件、处理进度及Wiki。独立示例的演示账号和样例保存在已停止的示例实例中，没有复制到共享数据库；演示凭据位于开发机运行目录的 `demo-account.json`，不进入 Git。

体验账号的初始化已按现有网页协议修正：网页先对密码做 Base64，再做 RSA 加密；验收客户端 `demo_client.py` 使用同一协议。初次部署将原始密码直接初始化，造成接口登录成功、网页登录提示密码错误；已通过当前用户修改接口修正同一演示账号，用户可见密码保持不变。修复后经前端 `/api` 代理的登录、用户信息和四个 Wiki 页面均返回200，错误密码仍返回400；证据保存在运行目录的 `login-encoding-before.json` 与 `login-encoding-after.json`。

共享源码位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend` 和 `datgs-backend`；后端使用原共享数据库、Redis及持久目录。独立示例运行目录 `.dev/knowledge-v2-demo`、PostgreSQL25446（`knowledge_demo_v2`）、Redis26446与ES29446的数据卷仍保留，三个容器及API、worker、Beat、前端和本机5010/5016转发均已停止。回收前将任务环境文件和迁移辅助脚本保存在示例运行目录的 `worktree-archive/`，核对源码已交付、无未提交改动、无进程及容器挂载占用后正常移除两个任务工作树；主题分支和提交保留。

1. 用户上传原格式文件并补说明；系统保存原件、资料身份及来源。
2. Celery 解析并分块，建立关键词和向量索引，再调用模型生成 Wiki 摘要及可选的概念、实体页。失败任务按持久状态重试，资料详情显示处理情况。
3. 用户在 Wiki 阅读正文、下载来源，或在研究对话中请 Agent 检索资料、读取原件。分析在 Sandbox 中使用 Python/R，保存实际输入、脚本和结果。
4. 用户将有价值的文件、成果或对话选段收藏为知识素材；后台处理该素材并更新 Wiki，同时保留对话及计算出处。普通研究对话通过显式收藏或委托 Agent 维护沉淀到共享 Wiki。
5. 人工或受托 Agent 编辑页面时进行版本检查，并保留历史。后台更新保护人工正文，相关来源变化通过待核对问题提示。

独立体验验收使用过“水华观测_演示数据.csv”“观测方法_演示说明.md”，项目“人工水华样例：原格式分析与执行溯源验收”下的“真实原件分析验收”对话，以及知识素材和Wiki中的“人工水华样例：真实计算结果”。这些样例保存在已停止的示例实例中。“体验导航”及其双链由人工创建，另外三篇摘要由模型生成。研究项目和对话当前通过页面内选择进入，没有独立深链接。

### 当前生成边界

当前生成按单份资料处理：一次输入该资料的全部片段、说明与数据字典，强制生成摘要，可选实体与概念。同一 slug 的多份来源贡献按资料身份顺序汇集正文与摘要。跨资料消歧、矛盾对照和研究综合尚待完善；现有索引、综合、对比页类型可由人工或 Agent 维护。

自动生成提示词尚未要求稳定输出页面双链，网络覆盖度需要完善；长文尚无分层生成与独立的上下文预算。已在两个人工样例核对原文保留与引用一致，真实研究语料的准确率和覆盖度评测待开展。

主动删除 Wiki 页的政策继续待定，当前没有删页接口。后续部署到其他环境时，按后端 `docs/guides/AI4SS_KNOWLEDGE_V2.md` 核验数据库、ES/模型、Celery Beat及含R的Sandbox镜像；本轮已完成共享5000/5006的配置和更新，旧DATGS客户端兼容性按上文范围验收。DATGS 开发者 Wiki 的专用维护代码和 Skill 另已[退役](../lifekernel/wiki-retrieval-runtime.md#datgs-开发者-wiki-维护退役)。以下保留此前设计讨论与复用依据。

## 本人已明确的意向

2026-11-02，汤少坤准备开发 DATGS 的知识库模块，与现有知识库区分，暂称 v2。计划引入 DARPA 那边的代码，并加入独特设计；本轮提出的讨论点包括“知识库有哪些类型的库”和“怎么应用本体论在 Wiki 中”。具体产品范围、库类型和本体模型尚未确认。[本人说明](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

同日 21:02 本轮收到补充：知识库服务整个空间，也就是一个研究方向的“空间资料”；方向下有多个项目，每个项目都可以共享这些资料。本人目前不知道用户会上传什么内容。空间归属与跨项目共享已确认，上传内容和具体本体仍待实际材料与产品设计确定。[本人补充](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

同日继续讨论时，本人表示尚未想清楚 AI4SS 空间资料与加工后知识素材各自的构成，需要先形成清晰规划。[本轮说明](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

2026-11-03，本人对上一轮知识库、Wiki、本体与 metadata 的分工，以及一个空间默认一个共享知识库的建议表示“感觉没问题”；同时明确业务关系尚未完全理清，希望优先准备数据库基础，询问能否直接复用 DARPA 的代码。本人记得 DARPA 有 Celery 实现，明确要求采用 Celery，与 DATGS 现有队列保持一致。该回应表示原则上认可组织方向，具体业务类型、字段和操作流程仍需确定；源码取用范围由本轮调查核实。[本人反馈](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

同日，本人要求将设计写成飞书文档，逻辑清晰，并在写完后检查人类可读性，明确读者理解方案所需的信息。[本人要求](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

随后本人指出设计尚未讲清 Wiki 由谁 CRUD、有哪些操作入口、怎样生成，以及一个空间的知识库是否包含 Wiki、文档和量化数据；并明确“打算弃用现有的知识库和量化库”。因此 v2 的目标覆盖现有 ALGORAG 知识库与 QT 量化库两者的职责，不能将继续依赖 QT 作为默认方案。本人记得 DARPA 参考 WeKnora，要求进一步核对库类型。[本人纠正](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

同日继续明确知识组织模型：从来源看，知识来自用户上传的文件与对话产生的知识，两条路径都产生 Wiki 页面；从本人所称的“物理类型”看，分文本、数据与 Wiki。本文将后一维度称为“内容形态”，以区分文件存储格式和内容使用方式。[本人定义](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

## 当前知识组织模型（2026-11-04）

一空间一个共享库的方向继续沿用。11月4日本人进一步明确下表中的四条流程，并询问底层应将文档、数据、Wiki并列建模，还是参考WeKnora将数据文件统一作为文档资料。管理模型尚在讨论，本文区分本人已明确的流程与Jarvis的建议。[本人说明](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

| 用户行为 | 归属或入口 | Wiki与知识网络 |
| --- | --- | --- |
| 上传文件 | 空间资料 | 根据上传内容更新Wiki |
| 收藏Sandbox产出 | 知识素材 | 本人尚未明确收藏是否自动更新Wiki |
| 与Agent对话 | 项目会话 | 由Agent维护Wiki |
| 浏览知识网络 | 知识网络 | 展示Wiki |

11月3日飞书[知识按来源和内容形态组织](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn5pGotEKCaohkRUhWCNHSUd)曾按上传／对话来源和文本／数据／Wiki形态重写，并通过当时的独立产品语义审阅；本轮的新流程和以下管理模型建议尚未同步该文档。量化与对话来源的存储、接口支持仍待详细设计。

**知识素材范围与收藏设想（2026-11-04，本人说明）：** 本人对“完整成果、提炼条目、两者都有”的问题选择“两者都有”，确认知识素材同时包含整篇综述、研究方案、分析表格等完整阶段成果，以及可独立选用的观点、证据、方法条目；并提出后续增加收藏功能，将某个Sandbox中选定的产出收藏到知识素材。收藏当前属于后续功能设想，本轮未要求实施。收藏后的项目／空间使用范围、与原文件的版本关系及条目提炼时机仍待讨论。完整成果与提炼条目表达复用粒度。[本人反馈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

**当前管理模型方向：** 统一管理资料记录，PDF、Word、Markdown、CSV、Excel等文件共用身份、空间归属、来源和生命周期；Wiki使用独立页面与链接模型。空间资料和知识素材提供按上传、收藏行为组织的产品入口。数据保留原格式，说明和预览进入检索；Agent 在 Sandbox 中读取原件，选择工作表并执行清洗、计算及绘图。取消上传时强制转换 Parquet，不建立独立数据表模型。具体字段、访问和来源契约见下方当前技术设计；各内部实现选择仍属于设计建议。

**Wiki与知识网络建议（Jarvis，待本人确认）：** 上传解析后更新Wiki；收藏内容复用同一资料处理与Wiki更新流程；对话Agent根据研究进展维护概念、方法与结论页。知识网络以Wiki页面为节点、页面链接为边，点击节点可读正文及来源。收藏后自动更新Wiki、具体维护触发时机及关系类型尚属建议。

**引用与保存建议：** 每项内容保留空间归属、形态、创建方式和来源引用。页面可同时引用多份文件、多段对话及分析产物；各视图引用同一内容身份，原件继续保留。对话来源需定位项目、会话、消息与产物，全文对话仍作为上下文维护。当前采用显式保存或委托 Agent 保存的入口；“对话会产生 Wiki”尚未约定全自动提取的时机。Wiki 手工创建无文件或对话依据时记录为人工编写，保留作者，不伪造引用。上述属于设计建议，相关持久化与权限接口尚待细化。

### 续谈断点与会议场景（2026-11-04）

11月3日最后一轮，本人希望用苏格拉底式提问继续澄清目标；面对具体痛点的问题，回答“我也不知道社科有哪些痛点”，随后提醒“之前几场会议应该有讨论过几个场景”。上轮已取得会议逐字稿，但尚未整理完便中断。本轮恢复对话并复读相关片段，继续每轮只讨论一个会改变设计的问题。[上轮会话](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)、[本轮续谈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

| 产品会议中的场景 | 已讨论的使用动作 | 可用于澄清的问题 |
| --- | --- | --- |
| [9月9日文献综述](https://lawftech.feishu.cn/minutes/obcnxek55yf278zqabe1w198)，00:00:04—00:01:34、00:06:53—00:07:15 | 查文献及观点，调整所选文献，再生成和选择综述版本 | 怎样让整理后的认识保持与原文、采用版本的联系 |
| [9月30日研究报告](https://lawftech.feishu.cn/minutes/obcncsq3yjpxq7eui5694165)，00:48:45—00:53:25 | 用多段对话协作写一万字报告，将前序对话成果汇入撰写 | 后续工作需要整份成果、可独立引用的条目，还是两者 |
| [10月26日空间共享](https://lawftech.feishu.cn/docx/RBGpdgBPeob8KVxrdd0c9YMKnBe)，00:42:43—00:43:13 | 空间组织共享资料，项目对话中的知识回馈空间 | 哪些研究产物进入空间，以什么动作保存及供其他项目使用 |

这些是会议中的产品场景与方向，具体回流规则、条目粒度与自动生成时机仍待讨论。10月26日的核查依据及边界统一见[产品逻辑核查](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#会议带来的关键解释)。本轮先用跨对话写报告的场景讨论知识素材的复用粒度；[提问前判断](../lifekernel-pre-question-judgments.md#2026-11-04--ai4ss-知识素材的复用粒度)保存当前建议及改判条件。

## 当前数据库设计与对照（2026-11-04）

本人本轮要求完整比较 DARPA 与 WeKnora 的对应数据库表，逐字段解释用途、逐表解释读写过程，并明确“不需要 MVP”。本轮交付见[数据库设计与完整字段手册](../../research/ai4ss/2026-11-04-knowledge-schema/调研报告.md)，原始结构分别保存在 [DARPA 字段手册](../../research/ai4ss/2026-11-04-knowledge-schema/darpa字段手册.md)和 [WeKnora 字段手册](../../research/ai4ss/2026-11-04-knowledge-schema/weknora字段手册.md)。

本轮源码基线为 DARPA `2c2317f8`、WeKnora `e3fb2335`、DATGS `72e42226`。总设计已按后续讨论改为适配 DARPA 的 14 张基础表，移除新增 `knowledge_data_tables` 及强制 Parquet 转换。数据原件、说明和分析产物沿用资料与资源身份；Agent 经空间授权取得文件，在 Sandbox 中分析，执行记录保存输入、代码和结果。旧 QT 的原件、已有派生文件、字段解释与转换说明按真实来源迁入。收藏保存项目、会话或 Sandbox 来源，Wiki 修订补齐来源历史。具体字段、约束与业务流程以该设计文档为权威，不在此重复。

14 表版本替代首版“14 张基础表加 1 张数据表”的建议。原始两份字段手册继续表达上游源码事实；总设计同时调整表清单、执行来源、文件接入、业务流程、关系图、迁移与验收要求。用户提出按普通文本存储的简化方向，当前技术定义采用保留原文件格式：CSV 保存 CSV，Excel 保存完整工作簿，文本说明服务检索；模型通过运行程序完成统计。计算中可选的格式转换由具体分析任务决定。

**专项解析的优先级与依据（2026-11-05，本人复盘补充）：** 本人想起 Parquet 来自此前的量化库，认为针对 CSV、XLSX 等数据文件的专门解析流程可以等以后有需求再开发。本人此前多次修复用户的 XLSX，回顾自己接触的这类文件时表示大多有缺陷或问题；这是本人处理过的文件经验。本人认为可由 Agent 自动修复，早前也曾计划这样做，但该方案尚未上线。综合现有经验、Agent 可承担的处理工作和开发优先级，专项流程当前优先级不高，无需一开始全部开发完成。[本人补充](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

**可复用的判断方法（Jarvis，待后续检验）：** 先核对某项机制对应的当前需求及其历史来源，再结合已有替代能力决定专门开发的时机。设计中讲清能力、边界和来源，实施顺序按需求与替代方案安排；后续真实任务暴露出反复出现、值得固化的处理需求时，再评估专项流程。此方法由本次选择提炼，尚未作为本人已采纳的通用规则。

收藏保存副本、同空间可检索以及收藏自动更新 Wiki 属于本次建议，尚未由本人逐项确认。当前工作是设计与源码核查，未实施应用迁移、修改业务数据库或部署。11月3日飞书文档保留为此前基础设计，本轮完整数据库建议尚未同步到飞书。

同日按本人要求补充[用例分析](../../research/ai4ss/2026-11-04-knowledge-schema/用例分析.md)及[HTML 用例图](../../research/ai4ss/2026-11-04-knowledge-schema/用例图.html)：六组29个目标用例，包括24个产品用例和5个运维支撑用例，每例均有独立图、主流程、异常、表的作用与验收对应，可导出 PlantUML。分析延续总设计的政策状态；主动删除 Wiki 页面后的历史恢复、链接及自动重建规则标为待补设计，未作为本人已定产品行为。

2026-11-05，本人要求逐例关联具体API、Service、Repository，并核对write-technical-design Skill的覆盖范围。补充[实现设计](../../research/ai4ss/2026-11-04-knowledge-schema/实现设计.md)，29个用例在HTML中关联20组共享操作契约，包含模块归属、输入输出、原子数据操作与失败恢复；完成独立审阅和修订后局部复审，结论限本次设计及关联。DATGS基线仍为72e42226，应用未实施。UC22删页政策与收藏建议的状态保持独立，不因补充实现归属而视为已确定。[本人要求](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

同日，本人指出直接铺开实现说明文字过多，要求悬停用例功能查看接口、点击进入详细设计；随后要求从人类工程师阅读接口的需要出发，减少重复并保留有价值的信息。本人进一步选择在图中用数量与颜色区分单接口、多接口，保留悬停详情，并要求扩大必填与选填参数行的色差。独立用例默认展示功能图与结果，图内按节点去重标注关联数量，主目标汇总整例入口；接口详情按具体操作展示参数、成功保证、失败处理及执行事务，共同规则链接引用，未定字段明确标记。此要求适用于本次知识库设计材料。[本人反馈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

随后本人要求让未参与设计的人快速看懂知识库整体，不必深入每个用例。HTML 首页改为[设计总览](../../research/ai4ss/2026-11-04-knowledge-schema/用例图.html#design)：首屏展示空间知识库、统一资料模型、Wiki 网络及项目 Agent/Sandbox 的读写关系，按需展开技术结构；原用例与接口在下一层，收藏副本、共享及自动更新 Wiki 等建议仍保留待确认状态。本人准备单独复制 HTML，要求删除无法随单文件打开的原文链接和多余说明，强调简洁；进一步选择把首页入口放在现有左侧目录，去掉重复的顶部切换。首页与用例页统一保留左侧导航，移除底部依据、文档及语法链接；设计内容与用例交互仍内嵌在 HTML。此要求限本次知识库设计材料。[本人要求](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

**交付理解的复盘反馈（2026-11-06）：** 在11月4日复盘的跨日续谈中，本人明确知识库这次交付最容易卡住的是“整个流程怎么串起来”；此前11月5日已说明与 Agent 协作时读懂交付最难。本次反馈定位到各部分如何共同完成任务的理解困难。[本人反馈](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

**交付方法（2026-11-06 本人认可方向，效果待验证）：** 先选一个实际研究任务，沿输入、处理、结果讲完一条路径，标明每一步由谁执行、产生什么、怎样进入下一步；再将字段、接口和关键设计依据关联到对应环节。以“上传 Excel 后请 Agent 分析”为例，可先串起原件保存、空间资料登记、Agent 按问题取用、Sandbox 计算、返回可追溯结果，再展开知识回流等关联流程。本人在复盘中对将接手后的工作纳入交付判断、设计交付先讲通流程的建议回应“没问题”，认可本次改进方向。下一次相关设计交付由 Jarvis 主动讲清该路径，观察本人是否仍需反复追问流程如何连接，并在后续相关复盘回看效果。[本人认可](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

### 此前的基础设计（2026-11-03）

完整设计见飞书：[DATGS 知识库 v2：数据与 Celery 基础设计](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f)。文档从资料场景说明空间归属、知识库／Wiki／metadata／本体分工，再给出数据、处理流程、接口、失败恢复、代码迁入与验收要求。

首轮独立技术与阅读审阅通过，覆盖文档、Wiki 与 Celery 基础。本人随后明确同时替代量化库，并指出 Wiki 业务流程仍不清楚，首轮结论不再表述为整体替换方案完备。文档已按新范围修订，新增[统一知识库与 Wiki 维护章节](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn6w4usNH3ZKLUSBHIXkws4v)，经独立技术局部复核通过；量化详细设计与旧资料迁移仍待完成。尚未实施应用代码、迁移或部署，也未执行运行及故障测试。具体设计取舍尚未由本人逐项审定。

- 一个空间最多一个有效库，首次使用时按需初始化。建议统一管理文档、量化数据集与 Wiki，空间内项目共享。前端、Agent、量化处理和旧资料搬迁属于完整替换所需工作，首次建空库只完成基础服务初始化。
- 从 DARPA 当前通用代码及保留的 Celery 实现迁入 13 张实际使用的表，排除 `wiki_page_issues`；在 DATGS 编写自己的 Alembic revision。资料元信息、Wiki 与待办由 PostgreSQL 管理，文件由 OSS 保存，检索使用可重建的 Elasticsearch 索引。
- 适配包括空间唯一归属、字符串用户身份全链路、提交结果核对、正文可用性、Wiki 来源快照与人工内容保护，以及外部清理的可重试任务。自动 Wiki 开关只控制生成，人工页面与已有内容保持可读；重新分块后的失效引用明确提示，并保留有效原件入口。

11月3日设计记录了当时明确的知识来源与三种内容形态；11月4日本人重新讨论资料与数据的管理模型，当前建议见上文。主题分类、人工资料目录、自定义字段界面、具体保存动作和领域本体继续由产品确定。表格结构与计算资源、查询接口、分析结果引用、对话出处与入库契约及切换验收需要继续细化；v2新契约不以`qt_id`／`qt_file_id`作为领域身份。

### Wiki 维护与库类型的修订（2026-11-03）

本轮建议用户通过空间 Wiki 编辑器直接维护，或在项目对话中明确委托 Agent 整理、更新页面；开启自动 Wiki 后，Celery 根据资料处理事件生成导读与条目。三条入口共用空间权限、版本检查和修订服务。普通研究对话不自动写成共享 Wiki；人工或受托 Agent 维护的正文受后台更新保护。这是拟采用的产品流程。

保护复用 `last_edit_source`：仅 `pipeline` 页面接受自动更新，`user`、`agent`、`revert` 页面保留正文和原编辑来源，来源删除时撤销失效引用。DARPA Agent 新建页面当前经人工创建入口标为 `user`，v2 迁入需明确写为 `agent`，并对已有页面写入强制版本检查。旧 QT 中独立的表格规范化、Parquet 转换与 DuckDB 执行代码仅列为后续迁用候选，适配 v2 资料身份、权限和生命周期后再取用。

DARPA `main@2c2317f8` 的实际类型与能力：

| 维度 | 已核实行为 |
| --- | --- |
| 库类型 | `document` 为普通资料，`darpa` 为带项目和公告关联的专用交付包，`faq` 为标准问答；数据库枚举没有量化类型 |
| Wiki | 由库配置开关控制；专用 DARPA 交付导入当前要求关闭 Wiki |
| 量化数据 | CSV／Excel 转 Markdown 后进入分块与检索；在知识模块、Agent 工具与依赖检查范围内，未提供 typed 数据表、DuckDB 分析或 SQL 查询工具。`extract_config` 指向 tags／nodes／relations，启用时被校验拒绝 |
| 操作入口 | Wiki REST 服务当前要求超级管理员；工具已注册但既有 Assistant 白名单未开放；前端尚无 Wiki 页面阅读与 CRUD 界面。迁入须改接空间权限、Agent 工具与编辑器 |
| 自动生成 | 当前文档有效文本分块 → 提取实体／概念 → 生成导读和条目 → 按同库完全相同 slug 聚合各来源贡献。已有 Wiki 不进入生成 Prompt；ingest 与 finalize 使用同一生成器和同类文本输入，finalize 不消费后生成的摘要分块 |

依据为 DARPA 的 `core/domain.py`、`management/schemas.py`、`ingestion/repository.py`、`documents/parsing/providers/spreadsheet_reader.py`、`wiki/wiki_router.py`、`wiki/generation/` 和 Agent 工具定义。跨资料的比较、矛盾分析与量化解释需通过显式研究任务查阅资料、实际计算并保存综合页面。以上为源码读取结果，未执行模型或导入任务。

## 源码复用依据

以下为 2026-11-02 的只读源码快照。本轮未移植代码或验证迁移兼容性。

- DATGS 后端：`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，当前检出 `develop@eb309254`。`app/modules/knowledge/kb_api.py` 的创建接口通过 `sync_kb_to_algorag` 调用 ALGORAG；`rag/rag_sdk.py` 通过现有 RAG client 执行知识库业务操作。
- DARPA 后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，当前检出 `main@2c2317f8`。`app/modules/knowledge/management/schemas.py` 的 `KnowledgeBaseCreate` 与 `KnowledgeBaseView` 接受 `document / darpa / faq`，配置包含 `wiki_enabled`。
- DARPA `wiki/wiki_models.py` 已有归属于知识库的 Wiki 目录和页面；页面包含类型、别名、原始文档与分段引用、入链与出链、metadata。`wiki/wiki_schemas.py` 已有页面创建与更新、版本检查和修订查看的数据结构。
- 这些代码可作为材料管理和 Wiki 编辑的复用候选；DATGS 迁入时的接口、鉴权、队列、存储与领域模型适配仍需专项检查。现有通用 metadata 与链接字段本身没有确定 v2 的领域语义。

### 数据库与 Celery 复用核查（2026-11-03）

本轮通过两个独立的只读源码调查分别核查两端。DARPA 工作区为 `main@2c2317f8`，与本地缓存的 `origin/main` 一致；DATGS 工作区为 `develop@eb3092542e4d`，缓存的 `origin/develop@328dbcaf7b19` 多 15 次提交，知识库、数据库、迁移、Celery、存储与 AI4SS 接点在这两个 DATGS 提交之间无变化。两端工作区均干净。本轮未抓取远端、迁入应用代码、连接业务数据库或运行测试。

**取用建议：** 从当前 DARPA 提交复用通用模型、仓储、知识处理服务和保留的 Celery 实现，接入 DATGS 已有基础设施。DARPA 当前 `app/core/celery/dispatch.py` 的 `CeleryTaskDispatcher` 实现现行任务接口；`app/modules/knowledge/tasks/celery_tasks.py` 仍注册文档、Wiki、FAQ、索引和维护任务，调用参数与当前服务吻合。默认 API 组装和导入流程已选择 Taskiq，迁入时显式使用 DATGS 的 Celery 入口。历史 `084c2b93` 是 Taskiq 生产接管提交 `95e992c9` 的直接父提交，可参考其完整 Celery 组装；`49b6f270` 是独立 Celery 文档执行功能的明确提交。

| 结构 | DARPA 当前表与源码 |
| --- | --- |
| 知识库、文档、分块与处理记录 | `knowledge_bases`、`knowledges`、`chunks`、`chunk_revisions`、`knowledge_processing_spans`，见 `app/modules/knowledge/persistence/models.py` |
| 资源、绑定、审计与任务恢复 | `resources`、`audit_logs`、`resource_bindings`、`task_pending_ops`、`task_dead_letters`，见 `persistence/models.py` 和 `persistence/platform_models.py` |
| Wiki 内容与修订 | `wiki_folders`、`wiki_pages`、`wiki_page_revisions`、`wiki_page_issues`，见 `wiki/wiki_models.py` 和 `wiki/issues/wiki_issue_models.py` |

上述 14 个表名在 DATGS 当前源码模型中均无同名表。上述四份 ORM 文件与 `49b6f270` 相比没有变化；当前服务包含后续的续跑去重、转换进程清理、取消状态保留，以及文档执行超时和 FAQ 重放改进。来源信息保存在文档的 `source/channel/metadata`、资源绑定及 Wiki 的 `source_refs/chunk_refs`。文档队列仓储通过 PostgreSQL 事务锁、领取令牌、心跳和重新领取管理任务状态。

DATGS 接入需要处理以下已核实边界：

- **数据库与身份：** 复用 DATGS `app/core/db/base.py` 的 `Base`、`DatabaseResources` 及 `with_async_session`，按写入语义选用现有无重试入口；新模型通过 `app/models.py` 注册。研究空间 `research_domain.id` 是 PostgreSQL UUID，空间外键需保持同一类型。DARPA 库模型尚无空间字段，库名当前全局有效唯一，`creator_user_id` 指向 DARPA 的 `user_account.id`；DATGS 的用户表为 `user`，主键类型为 `String(36)`，迁入时将用户外键及引用列改接这份定义，并增加空间归属与相应唯一范围。
- **Celery 与存储：** DATGS 已有 `celery_app.async_task`、每进程 asyncio Runner、数据库与 OSS 生命周期。知识任务接入其注册与调度入口，原件访问适配现有 `ObjectStorage`。DARPA 的完整 Celery 初始化还会组装其 Agent、附件和 Sandbox，需要选取知识库实际依赖的资源。
- **已有知识库：** DATGS 的旧 KB/Doc 操作主要经 `/algorag` 转发，本地 `chunk` 表与 DARPA 的 `chunks` 名称不同。`research_project_wiki` 保存每项目的 `algorag_kb_id`；现有 `permissions.kb_ids`、`resource_scope` 与任务 `config.kb_list` 也承担旧资源权限。v2 的本地 ID 需要明确接入空间权限与检索，保留已有 ID 的含义。
- **迁移历史：** 依据当前模型在 DATGS 的迁移链新增 revision；本轮核查的源码末端为 `20261031_0002`。DARPA `0046` 包含旧结构的重命名、复制与删除，`0047` 读取 DARPA 模型配置，`0049` 转换 DARPA 类型及任务配置；这些历史升级脚本按其原数据库前置状态编写。
- **领域关系：** `persistence/material_relations.py` 查询 `sam_opportunity`、`darpa_program_sam_mapping` 和 `darpa_program`。DATGS 的空间归属使用现有 `research_domain`；DARPA 的项目、公告专属关系按实际复用范围取舍。

因此，资料与 Wiki 的存储、版本、来源和任务恢复可以基于已有实现推进；知识素材分类及具体领域本体继续由业务确定。实施验证可复用 DATGS 的空库迁移与结构漂移测试，以及 Celery prefork 数据库往返测试，并覆盖资料处理、重复投递、失败恢复和空间权限。上述仅为已定位的验证入口，本轮尚未执行。

## 早期提案与补充参考

### 早期提案：空间资料、知识素材与项目成果

以下保留 [2026-11-02 本会话](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)按内容用途与加工阶段划分的早期提案，供复用内容示例和研究流程。2026-11-03 本人已给出上文“来源 × 内容形态”的当前模型；本节及下方“组成草案”的术语定义不再作为当前分类依据。

| 角色 | 内容 | 用户的主要动作 |
| --- | --- | --- |
| 来源资料 | 收集或明确加入空间的论文、报告、政策、网页、数据集、调研记录及已有研究成果 | 添加、阅读、检索、选择用于哪个项目 |
| 知识素材 | 可再次引用的证据、跨资料整理的主题知识、研究中可复用的方法与经验 | 查看依据、编辑、保存到空间、引用到项目 |
| 项目成果 | 为当前研究目标产生的文稿、图表、处理后数据、代码与分析报告 | 在项目内使用、交付，按需要加入空间或提炼为素材 |

“资料”表示作为研究来源使用的角色，一份先前项目报告也可以成为新研究的资料。文件格式、主题标签与上述角色分别表达。建议项目右侧的知识素材区域展示本项目选用、产生的内容；保存到空间的素材可被同空间其他项目选用。项目内的候选素材保留草稿状态和项目归属。这个共享与保存流程尚未获本人确认。

加工结果按用途保存：解析文本、转写、分块及单篇摘要附属于来源资料；需要独立复用的内容再保存为知识素材。可先讨论以下三种内容形态，作为标签或编辑模板，具体持久化模型在技术设计时决定。

| 素材形态 | 保存什么 | 必要上下文 |
| --- | --- | --- |
| 证据 | 原文摘录、数据观察、作者观点、某次研究结论 | 原文位置或数据与计算出处、研究对象、样本和时间等适用条件 |
| 主题知识 | 概念定义、对象介绍、方法说明、案例与跨资料综合认识 | 所用资料和证据、相关对象、不同来源的说法 |
| 研究经验 | 方法选择依据、编码规则、操作流程、修正或失败经验 | 来自哪个项目或对话、适用条件、提出者与确认情况 |

Wiki 用于组织和阅读这些知识；其中主题页可以综合多份资料并引用证据。卡片可作为项目中查看与引用知识的摘要呈现，具体界面尚待设计。本体定义概念、方法、机构等领域类型以及“使用、研究、支持”等关系；知识网络展示这些关联。领域类型随研究空间的材料与问题确定。

例如在假设的“老龄化与养老服务”空间中，一篇论文和一份访谈记录作为资料进入；单篇摘要附在来源下面；有出处的研究发现可保存为证据；“社区养老”主题页汇集相关资料；项目分析过程中形成的方法选择经验可以保存为素材；最终报告保留在项目，选定后也可加入空间供后续研究引用。示例不陈述具体研究结论。

首期建议先连通“添加资料 → 阅读与提炼 → 保存带来源的素材 → 另一个项目引用”，再根据真实使用扩展页面类型与本体。自动提取内容保留草稿与确认状态；来源有实质变化时，关联素材提示复核，人工编写内容保留修订历史。空间共享继续沿用来源的访问范围。

上述建议参考了[已有产品资料对知识卡片与星标文件的区分](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#星标收藏研究资产与知识素材10月30日补查)、[Zotero 的条目与笔记关联](https://www.zotero.org/support/notes)以及 [W3C PROV 对来源与派生关系的表达](https://www.w3.org/TR/prov-o/)。下面保留早期用途模板候选供按需选用。

### 知识库、Wiki、本体与目录的分工建议（本会话）

本人继续询问三者的角色、是否一个空间一个知识库，以及能否用 metadata 组织原始文件目录。以下组织方向于 2026-11-03 获本人原则上认可；具体字段与业务流程继续讨论。

建议一个研究空间默认对应一个逻辑知识库，空间内各项目按需要引用库中的内容。早期建议随空间创建实体库；当前技术设计采用首次使用时按需初始化，共享范围仍归属于空间。知识库负责内容归属、访问范围、版本、来源与检索，包含来源资料和整理后的知识。产品入口可以沿用“空间资料”，其中提供“资料”和“Wiki”视图。

| 概念 | 主要职责 | 示例 |
| --- | --- | --- |
| 知识库 | 管理一组可共享、可追溯、可检索的资料与知识 | 养老服务空间的全部共享内容 |
| Wiki | 将知识素材组织成可阅读、可编辑、相互引用的页面 | 概念介绍、方法说明、专题综述、研究经验；页面保留来源与修订 |
| 本体 | 约定领域对象类型、属性、关系及其含义 | 政策具有适用地区，政策由机构发布；为抽取、编辑和关系查询提供共同约定 |
| metadata | 记录每份资料或页面的具体属性与关联 | 资料类型、作者、年份、主题、来源；按需要关联对应政策或机构对象 |

本体定义的“政策—发布机构→机构”是关系规则；某项政策由某个具体机构发布是实例信息。文件作为证据可以关联该政策对象，Wiki 页面用文字解释政策内容并引用文件。页面与领域对象按需要关联：一篇专题综述可以涉及多个对象，一个对象也可以被多个页面引用。本体先复用必要的类型、名称和关系约定，按真实研究问题补充。[Ontology Development 101](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html)提供了从用途与能力问题确定本体范围的依据。

metadata 适合生成按类型、主题、地区、年份等维度浏览的动态目录，也可保存筛选条件。人工专题集合用于用户主动选定的一组资料；同一资料可以进入多个集合和视图，引用同一份内容。原始文件保留稳定身份与存储位置，重新分类只更新描述或归类关系。删除集合与删除原件分别表达。[Zotero 的集合、标签与保存搜索](https://www.zotero.org/support/collections_and_tags)是这一组织方式的参考。

首期按类型选择适合的解析流程；项目选用资料保留引用与来源版本，项目工作文件和成果保持项目归属。后续出现必须独立授权或独立管理生命周期的资料范围时，再评估拆出独立库；普通专题、文件格式和项目选用范围先用集合、字段与引用表达。

本轮本人进一步提出目录由用户自定义，并可能出现批量更新。以下为对应的产品与实现取舍建议，尚未实施或确认为最终契约。

- **空间与库的分配：** 首期按一个空间一个逻辑知识库实施产品规划，空间建立时创建共享内容入口；项目引用其中选定的资料和知识，不复制出整套空间库。Wiki 与生效的领域类型、关系约定随该共享范围组织。逻辑库可以使用多种处理能力，实际存储和索引由实现决定。只有确有独立授权、独立管理或独立生命周期要求时才拆出另一个库；跨空间共享按后续真实需求设计。
- **动态目录：** metadata 保存类型、地区、年份、主题等属性，用户选择筛选条件与分组顺序，系统生成相应视图。一份资料可同时出现在多个视图；“地区=浙江且类型=政策”可保存为一个常用入口，后续匹配资料自动出现。
- **人工目录：** 用户手工创建和拖拽整理的目录可用集合表达，每个集合有稳定 ID、名称及父级，资料通过成员关系加入集合。目录更名只修改集合名称；视图路径按当前层级呈现。原文件保留稳定身份与存储位置。移出集合与删除原件使用不同动作；一个资料可加入多个集合。
- **自定义字段：** 空间统一管理字段定义，包括稳定字段 ID、显示名、数据类型及可选值；每份资料保存对应取值。首期可支持文本、数字、日期、单选和多选。字段改名保留 ID，修改字段类型时先检查历史值是否可转换。文件属性与领域实体属性分别解释；例如“文件被标为政策材料”与“这份文件描述某项政策”是两个具体关系。
- **批量更新：** 明确目标是勾选资料还是当前筛选结果的全部资料；执行前固定本次目标并预览数量与变更。单值字段提供设置、清空，多值字段分别提供追加、移除、替换；未选择的字段保持原值。每份资料校验权限、字段值和版本后原子写入，结果列出成功、失败或版本冲突的条目，冲突由用户核对后重试。异步批量处理显示实际进度与可重试项，避免执行过程中重新筛选导致目标漂移。
- **更新影响：** 分类、集合归属和纯筛选属性的变化只更新相应记录与查询索引；原文解析和向量保持可复用。若某字段参与 Wiki 内容生成或检索文本构造，再刷新对应产物。metadata 可使用数据库 JSON 字段，配合必要索引和应用校验；PostgreSQL 的 JSONB 支持索引，但更新仍锁定所在行，需保留上述并发写入约定。[PostgreSQL JSON 类型说明](https://www.postgresql.org/docs/current/datatype-json.html)

### 空间资料与知识素材的组成草案（2026-11-02）

本人继续提出：尚未想清 AI4SS 空间资料由什么构成，以及后续加工得到的知识素材由什么构成。以下是 Jarvis 为澄清产品模型提出的讨论稿，尚未获本人确认。

建议将“空间资料”作为共享内容的总入口，包含**来源资料**和**知识素材**。项目可直接引用二者开展研究；项目报告、分析结果、整理后的数据等成果，经明确选择后进入空间，供后续项目使用。来源资料与知识素材描述内容在研究过程中的作用；它们都可以包含人工整理或机器生成的内容，确认状态另行表达。

| 部分 | 组成示例 | 需要保留的信息 |
| --- | --- | --- |
| 来源资料：外部文献与背景材料 | 论文、书籍章节、政策、报告、网页 | 原件或保存的正文、作者或发布机构、日期、来源、版本 |
| 来源资料：研究数据与记录 | 统计表、调查数据、访谈记录、观察笔记、图片或录音 | 数据及记录本身、获取方式、时间与对象范围、指标口径 |
| 来源资料：团队积累 | 历史研究成果、方法手册、研究方案、代码和分析文件 | 作者、所属项目、适用条件、版本及引用依据 |

以上是内容示例，允许同一资料具有多个标签；具体文件格式支持范围另随开发确认。外部材料中已有的推测和结论继续归于其作者，进入资料区不改变其证据地位。

加工后先按三种用途组织知识素材，可在同一 Wiki 中表达：

| 知识素材 | 回答的问题 | 示例 |
| --- | --- | --- |
| 资料导读 | 这份资料讲了什么，哪些部分值得阅读？ | 单篇论文的摘要、方法、主要发现和限制；数据表的字段、单位与范围说明 |
| 知识条目 | 关于这个概念、对象或方法，我们已有何种认识？ | 概念定义、机构或政策介绍、方法说明、案例；汇集多份资料中的说法和证据 |
| 专题综合 | 围绕一个问题，现有材料能支持什么比较与判断？ | 文献综述、政策对比表、事件时间线、观点分歧、带生成依据的汇总图表 |

证据及来源贯穿上述素材：陈述能定位原文段落、页码、表格或数据记录，说明适用对象、时间、指标口径和确认状态。不同资料中的冲突说法并列保留。摘要适合选读，引用和研究判断仍可回到来源。该取舍借鉴 [Zotero 对资料条目、附件和笔记的组织](https://www.zotero.org/support/notes)，以及 [W3C PROV 对引用、派生和修订来源的表达](https://www.w3.org/TR/prov-primer/)，不代表当前采用其完整技术模型。

以“养老服务”研究空间为假设示例：若干论文、各地政策和统计表进入来源资料；资料导读解释每份材料；“社区居家养老”“服务可及性”等知识条目关联有关资料；专题综合整理政策比较与指标差异。项目甲研究政策效果，项目乙研究服务可及性，分别选择相关来源和素材开展研究。项目分析产生的结论先保留为该项目成果；选择沉淀到空间后，仍保留研究条件与确认状态。

本体用于约定知识条目的类型、属性和关系，例如“政策由机构发布”“指标衡量某个概念”；Wiki 提供这些内容的阅读和维护入口。首期产品可展示“资料”和“Wiki”两个入口，导读可先放在资料详情，条目与专题综合放入 Wiki。解析文本、分块、向量和检索索引作为系统处理结果维护。具体来源类型、本体清单、自动加工策略和成果沉淀动作继续讨论。

### 历史候选：按管理用途提供模板

一个知识库管理一组有共同用途的资料、整理知识和使用权限。按用途提供领域研究、项目专题、案例、方法与规范等创建模板；模板决定默认页面和属性，底层复用同一套知识管理能力。

| 维度 | 建议表达 |
| --- | --- |
| 用途模板 | 领域研究、项目专题、案例、方法与规范；可按真实场景调整 |
| 内容与视图 | 原始资料、问答条目、整理后的 Wiki；同库按需要组合 |
| 归属与权限 | 个人、团队、组织；分别定义拥有者与可访问成员 |

论文、报告、网页等属于资料类型；向量检索、关系查询属于使用能力。它们分别服务于资料处理与检索，不与管理用途合并为一个互斥分类。

创建界面可先讨论以下用途模板。它们是候选起点，同一库可以组合资料、Wiki 与问答内容；个人、团队和组织的归属与权限单独设置。

| 候选模板 | 主要内容 | 用户要完成的任务 |
| --- | --- | --- |
| 通用资料库 | 文档、网页、报告、常见问答 | 查找资料、追溯出处、维护常用答案 |
| 专题研究库 | 文献、概念、研究问题、数据集、研究结论 | 围绕一个课题比较证据、寻找研究线索、撰写综述 |
| 案例库 | 背景、对象、措施、过程、结果及来源 | 按条件筛选和比较案例 |
| 方法与规范库 | 方法定义、适用条件、操作步骤、规范及示例 | 选择方法并按要求执行 |

早期曾建议先用通用资料与专题研究两个模板验证共同模型。当前建议按上文的空间资料、知识素材与项目成果先明确用途和引用流程，模板按实际需要提供。

### 本体在 Wiki 中的职责

本体明确领域对象的含义、属性、允许的关系和必要约束。Wiki 页面承载可阅读的说明，并引用对应对象；目录提供浏览入口。一个对象使用稳定身份，名称与别名用于查找，关系允许它出现在不同主题查询中。

建议围绕研究问题、概念、方法、论文、数据集和研究结论等真实内容定义页面与对象类型。具体类型由目标任务确定。文章类综述可以同时描述多个对象，页面与对象的对应方式需要在设计中说明。

以下为社会科学研究的建模示例，不代表本人已确认的 DATGS 业务事实：

- 某篇论文研究某个问题，使用某种方法，分析某个数据集。
- 某项结论由某篇论文的具体段落支持；另一篇论文可能提出相反结果。
- 方法页面声明方法的用途和适用条件，关联使用它的论文与案例。
- 效果大小、指标、样本和实验条件属于具体研究或实验；存在条件的结论保留这些上下文。

用户由此可以查询“哪些论文用这个方法研究这个问题”“该结论的证据来自哪里”“相互冲突的结果分别适用于什么条件”。本体的必要性由这些可回答的问题检验。

例如在一个假设的政策效果研究库中，某篇论文记录的研究使用“双重差分法”、分析“数据集 A”，并报告“结论 C”。方法页可以汇集使用该方法的研究；结论 C 保存原文表述、研究对象、样本与时间范围、原文证据位置和确认状态。若另一项研究结果不同，分别保留结论及研究条件，再判断是否构成实质冲突。[Wikidata 的 Statement 模型](https://www.wikidata.org/wiki/Help:Statements)提供了给陈述附加限定条件和来源的参考。

Wiki 编辑器据对象类型展示属性和可用关系；普通综述页可引用多个对象。方法与论文之间的“使用”关系支持反向汇总，名称与别名用于定位对象，同名对象仍按其含义区分。目录继续服务浏览，本体关系支持跨目录查询。

### 维护和查询

新增资料后，系统可提出实体匹配、关系和 Wiki 内容的候选更新，展示证据位置及修改差异，再按库的编辑权限发布。自动提取内容保留其来源和确认状态；冲突证据分别展示。

原始资料、Wiki 陈述和关系查询使用一致的权限范围。资料发生实质更新时，定位依赖它的页面和关系，提示重新核查。回答同时利用语义关联与原文引用；推导出的结论标明推导依据。

术语和概念组织可参考 W3C SKOS 的首选名称、别名、上下位和相关概念；具体业务中的“使用”“支持”“反驳”等关系按领域定义。本轮尚未确定存储方案、推理语言或新增数据库。

## WeKnora 设计参考（2026-11-02）

本轮按本人提问核对 Tencent/WeKnora 官方 `main` 的源码与文档，读取时的提交为 `d9c1cf65f0d8ad56e11a1c6340b635e4fede107c`；以下是该次读取的状态，未运行该版本或核对某个部署实例。

- **创建入口提供两类：** `KnowledgeBaseEditorModal.vue` 的类型单选项为 `document` 与 `faq`。文档库管理文件、网页和手写内容；FAQ 库管理标准问、相似问、反例问及答案，支持专门的命中与回答策略。
- **后端定义三类：** `knowledgebase.go` 同时定义 `document / faq / wiki`。Wiki 实际启用由 `IndexingStrategy.WikiEnabled` 判定，因此界面可以给文档库开启 Wiki。[创建入口源码](https://github.com/Tencent/WeKnora/blob/main/frontend/src/views/knowledge/KnowledgeBaseEditorModal.vue)、[后端类型与能力判定](https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledgebase.go)
- **索引能力独立组合：** 向量、关键词、Wiki 和知识图谱分别配置；默认向量与关键词开启，Wiki 与图谱关闭。知识库同时管理资料、分块和模型等处理配置；同一资料可进入多条已启用的处理路径。[索引策略源码](https://github.com/Tencent/WeKnora/blob/main/internal/types/indexing_strategy.go)
- **Wiki 页面有六类：** `summary / entity / concept / index / synthesis / comparison`，分别表达源文档摘要、实体、概念、索引、综合分析和对比。页面保存来源、分块引用、别名和入出链，支持编辑、修订与回滚；页面链接图用于浏览关联。[Wiki 文档](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md)
- **实体关系图谱单独配置：** 图谱抽取使用关系类型、示例及领域指令，并通过 Neo4j 支持关联检索。它与 Wiki 页面链接图分别维护。[知识图谱文档](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/09-knowledge-graph.md)

2026-11-03补查官方`main`：创建入口与后端类型仍符合上述说明。量化能力以资料为入口，`data_schema`按`knowledge_id`读取CSV／Excel结构，`data_analysis`以DuckDB执行只读SQL；没有另设量化库类型。2026-11-04重新读取这两个工具的官方源码，确认统一资料ID和按格式计算的设计仍然存在；本轮未运行工具。11月3日的DARPA源码核查尚未发现这条执行路径，替代DATGS旧量化库需要补齐相应能力。[数据结构工具](https://github.com/Tencent/WeKnora/blob/main/internal/agent/tools/data_schema.go)、[数据分析工具](https://github.com/Tencent/WeKnora/blob/main/internal/agent/tools/data_analysis.go)

对 DATGS 的参考判断：可以复用其“内容管理类型与处理能力分别配置”的设计；空间归属与跨项目共享继续以本人已确认模型为准。WeKnora 的上述能力是参考事实，尚未决定迁入它的代码或照搬类型。

### WeKnora 的单条知识模型（2026-11-03 补查）

文档资料以 `Knowledge` 为管理条目，每条保存自己的 `id`、`knowledge_base_id`、`type`、`file_type`、`source`、`channel` 与 metadata。当前创建路径使用 `file`、`url`、`file_url`、`passage`、`manual`，FAQ 另有 `faq` 容器。常规接口由创建入口决定类型；普通更新请求提供标题、描述及 custom_metadata，没有任意改写类型的字段。同一个文档库可容纳不同导入类型，FAQ 库仍执行自己的导入约束。[Knowledge 模型](https://github.com/Tencent/WeKnora/blob/main/internal/types/knowledge.go)、[创建路径](https://github.com/Tencent/WeKnora/blob/main/internal/application/service/knowledge_create.go)、[更新请求](https://github.com/Tencent/WeKnora/blob/main/internal/handler/knowledge.go)

PDF 与 Excel 上传均创建 `type=file` 的条目，分别用 `file_type` 表达格式。Wiki 页面有独立的 `WikiPage`／`wiki_pages` 模型，通过 `source_refs` 引用 Knowledge，另以 `page_type` 区分摘要、实体、概念、综合等；FAQ 的单条问答保存在 FAQ 类型的 Chunk 中，由 FAQ Knowledge 容器管理。[Wiki 模型](https://github.com/Tencent/WeKnora/blob/main/internal/types/wiki_page.go)、[FAQ 实现](https://github.com/Tencent/WeKnora/blob/main/internal/application/service/knowledge_faq.go)

2026-11-04重新读取官方`main`的`knowledge.go`、`knowledge_create.go`、`wiki_page.go`及Wiki文档：文件创建路径使用`Type: "file"`和具体`FileType`，Wiki页面仍使用独立身份、正文、修订和来源引用。Wiki文档说明其页面链接图与另行抽取实体关系的知识图谱分别维护。本轮仅核查源码与文档，未执行导入、计算或生成。[创建路径](https://github.com/Tencent/WeKnora/blob/main/internal/application/service/knowledge_create.go)、[Wiki模型](https://github.com/Tencent/WeKnora/blob/main/internal/types/wiki_page.go)、[Wiki文档](https://github.com/Tencent/WeKnora/blob/main/website-docs/03-features/14-wiki.md)

对v2的当前建议：采用统一资料与独立Wiki页面模型，来源行为、文件格式与可用能力分别表达，数据读取和计算按实际场景接入。具体管理建议与本人已明确的流程统一见[当前知识组织模型](#当前知识组织模型2026-11-04)，尚未形成新的实施授权。

## 待明确的关键范围

空间归属与多个项目共享资料已经明确；11月4日又明确上传为空间资料、收藏为知识素材、上传和对话Agent维护Wiki、知识网络展示Wiki。本人此前要求优先复用DARPA数据库基础并沿用Celery。统一资料与数据计算的管理方案仍是Jarvis的建议，收藏后的共享范围、版本关系、Wiki维护时机及项目侧引用方式继续讨论；本轮没有实施应用代码或同步外部设计文档。

初次讨论与本轮提问前判断及后续回应统一记录在[提问前判断记录](../lifekernel-pre-question-judgments.md)。
