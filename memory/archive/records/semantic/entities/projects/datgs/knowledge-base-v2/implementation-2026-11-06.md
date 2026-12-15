---
type: Note
title: DATGS 知识库 v2：11月6日交付与后续部署故障
description: 保存主体交付与部署故障；11月9日三项P2已修复合入，11月10日随main部署5000/5006
tags: [datgs, knowledge-base, wiki-curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-10T15:24:00+08:00
sources:
  - id: backend-parity-fixes-20261109
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1017
    author: project:datgs-backend
    title: 五字段Wiki检索、生成引用容量与配置更新修复，核验已普通合并develop
  - id: frontend-wiki-links-20261109
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1393
    author: project:datgs-frontend
    title: 未加载分页中的Wiki链接定位，核验已普通合并develop
  - id: parity-fixes-validation-20261109
    resource: command://ssh/fayu-dev-tsk/2026-11-09/datgs-knowledge-parity-fixes
    author: agent:jarvis
    title: 独立工作树实现与回归、只读审阅、两项PR批准合入及日志归档
  - id: development-restart-20261109
    resource: command://ssh/fayu-dev-tsk/2026-11-09/datgs-5006-restart
    author: agent:jarvis
    title: 本人要求更新重启5006，核验合入来源、数据库版本、运行进程与API和Celery响应
  - id: deployment-pipeline-recovery-20261108
    resource: command://yx/2026-11-08/pipeline/5168335/runs/241-242
    author: agent:jarvis
    title: 只读核对后续流水线及242主机部署作业成功，触发者陈泽
  - id: merge-and-deployment-20261107
    resource: conversation://codex/01a1b649-1004-7520-8f38-c0961c63fe9b
    author: agent:jarvis
    title: 本人授权合入PR998与1001，核验流水线239和240及共享数据库迁移缺失
  - id: env-diagnosis-20261107
    resource: command://ssh/fayu-dev-tsk/2026-11-07-datgs-env-deployment-diagnosis
    author: agent:jarvis
    title: 云效部署日志、PR998状态、远端develop与测试机真实配置加载核验
  - id: pan-env-report-20261107
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_026bd1bb129658d27e4eb811b12132a8&position=4962
    author: human:pan-xiaoquan
    title: 潘孝权私聊反馈ENV部署失败并怀疑分支未合
  - id: chen-env-report-20261107
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12124
    author: human:chen-ze
    title: 陈泽在箴研与知识库开发小组反馈ES认证配置与部署失败
  - id: cloud-deployment-review-20261107
    resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
    author: human:tang-shaokun
    title: 本人说明原本就应使用云端ES，先前双方沟通未清楚
  - id: original-knowledge-v2-record
    resource: git://lifekernel/aaf5d82758f4107231015e9a6c40104963a0b322/wiki/projects/datgs/knowledge-base-v2.md
    author: project:lifekernel
---

# DATGS 知识库 v2：11月6日交付与后续部署故障

本页保存2026年11月6日交付、ES切换与故障恢复、11月7日ENV部署失败排查、11月8日后续流水线成功的核验，以及11月9日开发机更新和三项P2修复。实施、本人授权和反馈、团队后续操作分别归因。现行状态从[知识库 v2 入口](/semantic/entities/projects/datgs/knowledge-base-v2.md)恢复。

## 11月9日三项P2修复与合入

本人在了解三项问题后明确要求“全部修复一下，然后提个PR自己合并”。本次范围为[能力审阅确认的三项P2](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md#原审阅确认的代码问题已修复)，在开发机`fayu-dev-tsk`前后端独立任务工作树实施。两项PR经检查、审阅批准，以普通merge进入`develop`；前端于北京时间22:25:19合入，后端于22:46:38合入。合入后抓取并确认来源提交属于各自`origin/develop`的祖先。

| 交付 | 合入前目标提交 | 来源提交 | 合入develop的提交 |
| --- | --- | --- | --- |
| [后端PR1017](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1017) | `5ba26d8156d42d963fbcb97fa2c1df86c1fc2635` | `724a8109d7e7431ef2ee897f08609b9255a53c40` | `66e7259c68b757c5b0216e218b451122611c467e` |
| [前端PR1393](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1393) | `e078949f141c6e09748b07ee6d627d0e9e2292cd` | `0bf01f47d3bc6eac869434cf462673099265059d` | `50862a5575e1037ecbe3430179cd8a2f170ab034` |

- Wiki搜索覆盖标题、别名、slug、摘要及正文，使用与DARPA对应的匹配等级排序，并使游标续页保持相同顺序。Agent浏览与HTTP搜索排除归档页，HTTP管理浏览和精确slug定位继续支持归档页；空间权限与游标归属校验保留。
- 自动生成结果改用内部保存模型，完整保存超过10,000条的分块引用，手工建页及编辑请求保留原上限。首轮真实数据库测试暴露逐条查库超时，改为批量加载分块后逐条校验空间、资料归属、启用状态、版本与引文。另以`flush/refresh`修复配置PATCH返回`updated_at`时的`MissingGreenlet`，使合法配置请求可进入容量回归流程。
- 前端点击未加载分页中的Wiki链接时，复用现有精确slug接口定位并打开；连续点击、切换目录、新建页面、切换视图或卸载时取消旧请求，迟到响应不覆盖当前选择。请求失败或页面不存在时显示原因，允许再次点击重试。

后端共71个独立用例通过；实际执行的生成及容量组合17项、Wiki／资料／管道组合63项、最终搜索及证据组合15项存在重叠，未相加计数。覆盖10,000及10,001分块的生成保存、正文编辑、历史恢复、五字段排序和分页、归档语义、跨空间与失效证据拒绝。测试使用真实PostgreSQL，模型与ES使用项目现有HTTP替身，未新增真实付费模型调用。Ruff、diff检查和pre-commit静态门禁通过；独立只读审阅确认无阻塞问题。前端跨页链接先复现失败，再修复至25项定向回归及AI4SS类型检查全部通过。

后端日志及验证用依赖锁归档于开发机`/home/tsk/projects/datgs/.dev/knowledge-parity-fixes-20261109/`；前端复现、回归与类型检查日志为同级`knowledge-wiki-links-before-20261109.log`、`knowledge-wiki-links-after-20261109.log`、`knowledge-wiki-links-typecheck-20261109.log`。已核对两仓交付、未提交内容、进程与容器挂载占用，前后端任务工作树均正常回收。主题分支分别为`user/tangshaokun/knowledge-parity-fixes`和`user/tangshaokun/knowledge-wiki-links`，原提交均可恢复。

11月9日本轮完成代码合入，未立即更新共享服务。11月10日本人要求合并收藏与连接验活PR并重新部署后，三项P2的前后端来源提交已随各自`main`进入5000/5006；实际版本和部署检查统一见[11月10日本机部署](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月10日合入与本机部署)。测试机实际运行版本未在本轮复验。URL、OCR/VLM、更多格式、取消和检索配置等通用能力差异继续见能力审阅，未纳入本次三项修复。

## 11月9日开发机5006更新

本人确认PR1001合入情况并要求重启5006。核实其来源`c8077f7abc087dfcf84806fcca54f42d8d3af39b`已于11月7日通过合并提交`1b52a9c1d1b1214d6d76fb7040b4981bc8e42b60`进入develop，且属于本次目标提交的祖先。

开发机`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`从`108260f7c9a35c08ae88c5df8ec02b43e97cb24b`更新至当次抓取的`origin/develop@5ba26d8156d42d963fbcb97fa2c1df86c1fc2635`，继续使用detached HEAD。操作前主目录干净，无同目录测试、构建或发布占用，服务空闲检查为true，开发机10个worker的active、reserved及scheduled均为0。持有既有`.dev/ai4ss-integration.lock`串行操作，依赖离线同步通过；数据库与目标代码迁移头同为`20261108_0001`，版本守卫通过，无需执行迁移。

通过`./scripts/dev.sh restart backend --backend-port 5006`重启完整后端。北京时间21:00:33启动新App进程`129949`，Gunicorn主进程`130186`及四个API worker监听5006；10个本机Celery worker全部响应，Beat进程`130531`、Flower进程`130510`运行。`/internal/deployment`返回200及true，`/openapi.json`返回200并包含26个knowledge路由；经5000前端代理的`/api/internal/deployment`也返回200及true，5000页面返回200，原前端进程保持运行。新目录的`wiki_generation.py`已包含`source_segments`与`generate_pages`分层实现；与本次审阅的`02cdac4b`相比，知识库模块无差异。

依赖准备和重启日志保存在开发机`/home/tsk/projects/datgs/.dev/knowledge-pr1001-deps-20261109.log`、`knowledge-pr1001-restart-20261109.log`。本次完成进程与接口检查，未重新调用模型生成Wiki，未复验测试机。当时待处理的三项P2已在随后修复合入，详见上一节。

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

**复盘补充（2026-11-07）：** 在[11月6日复盘会话](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)中，Jarvis询问换用已有云端实例的主要考虑。本人纠正：“本来就应该用云端的 是我们之前没说清楚”。据此，本次切换按补齐原本应采用的云端部署安排理解，先前双方沟通未清楚；本人的原有预期与当日技术恢复结果分别保留。

### ENV 部署失败排查（2026-11-07）

潘孝权11月6日23:25私聊贴出新增环境变量，11月7日00:06反馈“线上多了env部署不上去”，并问是否分支未合。陈泽11月7日17:03—17:08在“箴研 & 知识库 开发小组”反馈测试环境部署失败，询问 ES 应使用 `KNOWLEDGE_ELASTICSEARCH_PASSWORD` 还是 `KNOWLEDGE_ELASTICSEARCH_API_KEY`，并附流水线失败截图。

合入前的只读排查确认以下因果链：

1. 昨晚22:48已将 ES 用户名密码配置同步到测试机；截至本次核验，`.env` 中 URL、用户名、密码非空，API Key 为空。开发机主目录仍为鉴权来源提交 `108260f7`，测试机 `/root/datgs-backend` 已由后续流水线切回 `develop@bf0d603a24a3e08aedc0c46d56a0e58b46826caa`。
2. 远端最新 `develop` 不包含 `108260f7`，`EnvironmentInput` 没有声明 `knowledge_elasticsearch_username`、`knowledge_elasticsearch_password`。对应 [PR 998](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998)仍为 `UNDER_REVIEW`，目标为 `develop`，来源为 `user/tangshaokun/ai4ss-elasticsearch-basic-auth`。
3. 配置模型使用 `extra="forbid"`。测试机直接调用 `load_settings()`，仅这两个字段报 `extra_forbidden`。在开发机使用无真实凭据的相同键集分别加载最新 `develop` 与 `108260f7` 源码，前者复现这两个错误，后者通过；潘孝权同时列出的4个 Redis/SSE 配置均可被两版接受。移除这两个 Basic 字段且不配置 API Key 时，配置加载也可通过，API Key 默认空值。
4. 云效流水线 `Datgs-backend-test`（ID `5168335`）的运行 `#236`（11月6日23:20）与 `#238`（11月7日15:50）均在 `auto_deploy.sh` 的“数据库迁移版本检查”失败。`#238`日志明确显示部署前检查通过，随后输出 `数据库迁移版本检查失败：ValidationError` 并终止。`scripts/check_database_revision.py` 在建立数据库连接前调用 `load_settings()`；该阶段尚未进入停止服务与迁移步骤。`#238`部署单为 `72665760`，测试机日志路径为 `/tmp/rdc_deploy_command_72665760_1794037828196.log`。

最早的失败运行 `#233`（11月6日23:17）另有 Git 分叉问题，日志为 `fatal: Need to specify how to reconcile divergent branches.`；到 `#236` 已进入上述 ENV 校验故障。截图中的早期失败需分别按实际日志理解。

当前云端实例使用成对的 `KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD`，`KNOWLEDGE_ELASTICSEARCH_API_KEY` 保持空值；API Key 与 Basic Auth 是客户端的两种独立认证方式。[Pydantic 配置文档](https://docs.pydantic.dev/latest/concepts/pydantic_settings/#dotenv-env-support)与本次复现均确认，未声明的 dotenv 字段会在 `extra="forbid"` 下触发校验失败。

随后本人明确授权判断后合入两个PR，并监督自动流水线及服务重新部署。按先998、后1001分别完成普通合并：

| PR | 实际来源 | 合入 develop 的提交 | 自动流水线 |
| --- | --- | --- | --- |
| [998：ES用户名密码认证](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/998) | `108260f7c9a35c08ae88c5df8ec02b43e97cb24b` | `9fdb4d716d6258cef845b1bffbe60423686e5ff2` | 239，FAIL |
| [1001：DARPA分层Wiki生成器](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1001) | `c8077f7abc087dfcf84806fcca54f42d8d3af39b` | `1b52a9c1d1b1214d6d76fb7040b4981bc8e42b60` | 240，FAIL |

998对最新目标的隔离合并候选通过14项配置与HTTP认证回归。1001通过普通merge同步已含998的 `develop@9fdb4d71`，文档同时保留认证和分层生成说明；审验测试保留已包含原异常身份断言的develop版本。同步后的实际来源通过103项组合回归，含分层生成、出处、资料/Wiki API、两个真实prefork/Redis/PostgreSQL worker用例、ES认证与审验异常/取消/关闭分支，实际pre-commit通过。

两轮自动部署均成功拉取代码、通过活跃任务检查和ENV加载，随后报：`数据库版本与代码迁移图不兼容：database=20261107_0001, code=20261106_0003`，在停止服务之前退出。239部署单为 `72677541`；240部署单为 `72677787`，测试机日志为 `/tmp/rdc_deploy_command_72677787_1794064144799.log`。测试目录HEAD已更新至 `1b52a9c1`，原API主进程 `2702398` 仍在运行，6007的 `/internal/deployment` 返回200及true；尚未完成重新部署。测试机真实 `load_settings()` 已成功，Basic Auth启用、API Key为空；直连云端ES根请求返回200，11月6日的白名单阻塞已消失。

共享 `datgs_test` 的 `public.alembic_version` 为 `20261107_0001`，相对当前ORM确实多出以下8列：

| 表 | 新列 |
| --- | --- |
| `review_batch` | `category_snapshot jsonb NULL` |
| `review_user_preferences` | `category_snapshot jsonb NULL`、`revision integer NOT NULL DEFAULT 1`、`commands jsonb NOT NULL DEFAULT '{}'` |
| `review_preference_template` | `description text NOT NULL DEFAULT ''`、`revision integer NOT NULL DEFAULT 1`、`commands jsonb NOT NULL DEFAULT '{}'`、`is_deleted boolean NOT NULL DEFAULT false` |

16个批次中2个已有分类快照，唯一偏好模板也使用了新字段。已核对开发机与测试机现有refs、reflog、相关工作树、近期PR及最新远端分支，尚未找到原迁移；PR998、1001不包含迁移文件，PR1000也明确未新增迁移。随后对既有开发群11月6—7日的迁移号、偏好和迁移关键词、两机DATGS部署档案、迁移目录执行缓存进行补查，仍未找到来源；本人表示不知道实施者。恢复入口是取得原 `20261107_0001` 文件、真实 `down_revision`、配套源码和执行记录，审查并验证后恢复受管迁移链。当前保留部署守卫和新增数据，未执行stamp、降级或业务数据库修改。

原PR1001回放、回归日志及依赖锁文件已保存到开发机 `/home/tsk/projects/datgs/.dev/pr1001-deployment-review-20261107/`，其中 `merge-deployment-summary.json` 记录两项PR的来源、合入提交、回归与自动部署结果；原始回放内容只保存在该私有目录，未进入Git。核对来源已交付、无进程或容器挂载占用后，998合并候选及1001工作树已正常回收，分支与提交保留。

### 11月8日部署流水线恢复

11月8日下午准备公司周报时，经本机`yx run list --workflow 5168335`只读查询，最新两次运行均成功：241于北京时间00:49:52开始、00:52:40结束；242于02:00:27开始、02:03:24结束。两次`creatorAccountId`均为陈泽的云效身份。进一步读取`yx run view 5168335 242`，部署阶段及作业`550754604`“测试环境：DATGS后端主机部署”均为SUCCESS；该作业更新develop并调用`auto_deploy.sh`，失败会返回非零退出码。故最新可见状态更新为部署流水线已恢复成功，11月7日晚的239、240失败继续保留为历史证据。

本轮没有触发流水线、改动服务或业务数据库，也未登录测试机核对进程、实际迁移图和原缺失迁移的恢复方式。日志接口返回空正文，未据此补写迁移修复过程；正式业务流程与运行版本仍待按具体问题核验。流水线成功及触发者归属为可核验事实，后续部署不计入本人的独立实施工作。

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

### 11月6日生成边界（历史快照）

本节描述11月6日部署的`108260f7`。11月7日已将DARPA分层生成器随PR1001合入，当晚测试部署受缺失迁移阻断；11月8日复核后续部署流水线已恢复成功，详见上节。迁入后的行为与剩余边界见[生成器迁入修正](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#darpa生成器迁入修正2026-11-07)，实际运行版本按具体部署核验判断。

当前生成按单份资料处理：一次输入该资料的全部片段、说明与数据字典，强制生成摘要，可选实体与概念。同一 slug 的多份来源贡献按资料身份顺序汇集正文与摘要。跨资料消歧、矛盾对照和研究综合尚待完善；现有索引、综合、对比页类型可由人工或 Agent 维护。

自动生成提示词尚未要求稳定输出页面双链，网络覆盖度需要完善；长文尚无分层生成与独立的上下文预算。已在两个人工样例核对原文保留与引用一致，真实研究语料的准确率和覆盖度评测待开展。

主动删除 Wiki 页的政策继续待定，当前没有删页接口。后续部署到其他环境时，按后端 `docs/guides/AI4SS_KNOWLEDGE_V2.md` 核验数据库、ES/模型、Celery Beat及含R的Sandbox镜像；本轮已完成共享5000/5006的配置和更新，旧DATGS客户端兼容性按上文范围验收。DATGS 开发者 Wiki 的专用维护代码和 Skill 另已[退役](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#datgs-开发者-wiki-维护退役)。以下保留此前设计讨论与复用依据。
