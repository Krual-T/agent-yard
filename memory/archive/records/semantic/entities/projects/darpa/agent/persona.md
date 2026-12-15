---
type: Note
title: "DARPA 平行对话：愿景、人物包与开发现状"
description: "2026-10-24 前端临时仅开放局长，七人保留头像展示与只读历史；记录人物包、工程交付及咨询验收边界"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:42:34+08:00"
sources:
  - id: director-only-frontend-request-20261024
    resource: conversation://codex/01a16964-319c-7402-b51c-0e637ef45208
    author: human:tang-shaokun
  - id: director-only-frontend-pr37
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37
    author: agent:jarvis
  - id: persona-list-fetcher-pr38
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38
    author: agent:jarvis
  - id: original-persona-org-chat-20261008
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1431
    author: human:liuyang
  - id: original-persona-plan-attachment-20261008
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1439
    author: human:liuyang
  - id: original-persona-materials-chat-20261013
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1543
    author: human:liuyang
  - id: original-persona-org-mock
    resource: git://darpa_fullstack/8583b834360bdb3e918e2b1de48975a3e4914e8c/dev_docs/102-平行对话模块/参考/P12_平行对话_前后层02_dialog_1.png
    author: project:darpa
  - id: owner-product-management-20261022
    resource: conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b
    author: human:tang-shaokun
  - id: director-research-20261022
    resource: git://darpa_fullstack/07dae9c9c5d2fd00e9234751fd9170a160677bbd/dev_docs/102-平行对话模块/局长谱系与人格研究/调研报告.md
    author: agent:jarvis
  - id: director-oral-review-20261022
    resource: git://darpa_fullstack/6cae188f/dev_docs/102-平行对话模块/局长谱系与人格研究/八位局长口述原文复核.md
    author: agent:jarvis
  - id: owner-persona-recovery-20261020
    resource: conversation://codex/01a1582a-0bb8-7650-8d8d-8796ec65c08e
    author: human:tang-shaokun
  - id: persona-final-reviews-20261022
    resource: git://darpa_fullstack/7dbcbb24/dev_docs/102-平行对话模块/validation/2026-10-22-persona-history-review.md
    author: agent:jarvis
  - id: persona-task-merge-preparation-20261022
    resource: git://darpa_fullstack/8583b834360bdb3e918e2b1de48975a3e4914e8c/dev_docs/102-平行对话模块/07-实施与验证记录.md
    author: agent:jarvis
  - id: persona-backend-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/54
    author: agent:jarvis
  - id: persona-documentation-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/32
    author: agent:jarvis
  - id: prior-business-confirmation
    resource: git://lifekernel/6fb911e/wiki/projects/darpa/agent/architecture.md
    author: process:codex
  - id: persona-plan
    resource: git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/02-顾问agent与可插拔soul方案.md
    author: project:darpa
  - id: persona-authoring
    resource: git://darpa_fullstack/fd0a5fa7/dev_docs/102-平行对话模块/05-soul编写说明.md
    author: project:darpa
  - id: persona-research-methodology-20261023
    resource: git://darpa_fullstack/fd0a5fa7/dev_docs/102-平行对话模块/09-三位样本人格包开发经验.md
    author: agent:jarvis
  - id: persona-org-roster-20261023
    resource: git://darpa_fullstack/fd0a5fa7/dev_docs/102-平行对话模块/10-组织图人物清单.md
    author: agent:jarvis
  - id: persona-initial-validation
    resource: git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/07-实施与验证记录.md
    author: project:darpa
  - id: persona-summary-final-gate-20261022
    resource: git://darpa_fullstack/1b609931348299559bcb5f870a1d47f1a7861803/dev_docs/102-平行对话模块/validation/summary-memory-20261022-说明.md
    author: process:codex
  - id: persona-current-implementation
    resource: git://darpa_backend/d38a49eedc240c344b2c027b92cbc1a8b6b65365/app/modules/agent/applications/persona/AGENTS.md
    author: project:darpa
  - id: persona-source-inspection-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-persona-source-inspection
    author: agent:jarvis
  - id: persona-eight-implementation-20261023
    resource: git://darpa_backend/2d8bbf6325f5cabf63cd462a89413c52b5812b80/app/modules/agent/applications/persona/personas/README.md
    author: agent:jarvis
  - id: persona-eight-history-ui-20261023
    resource: git://darpa_fullstack/37e80989d1906b63df79ddefcbcc720a180e1af1/frontend/components/parallel-dialogue/persona-chat-page.tsx
    author: agent:jarvis
  - id: persona-eight-backend-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/57
    author: agent:jarvis
  - id: persona-eight-fullstack-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/34
    author: agent:jarvis
  - id: persona-eight-consultation-v8-20261023
    resource: git://darpa_backend/c97c60276ea100455f3c7f56c45918074fae38da/app/modules/agent/applications/persona/assistants/main/prompts/zh.md
    author: agent:jarvis
  - id: persona-eight-final-review-20261023
    resource: git://darpa_fullstack/686ffe3da311f51d925ed9ab2244b372937ad359/dev_docs/102-平行对话模块/validation/2026-10-23-persona-eight-review.md
    author: agent:jarvis
  - id: persona-eight-execution-20261023
    resource: conversation://codex/01a167b4-ba98-7ce0-83c6-6fe806430e2a
    author: agent:jarvis
---

# DARPA 平行对话：愿景、人物包与开发现状

## 当前前端范围（2026-10-24）

汤少坤要求临时只在前端开放局长 Stephen Winchell 的对话。副局长和六位办公室负责人保留头像与人物卡片，入口禁用并显示“暂未开放”；非局长的直接地址限制新对话，已有记录可以只读查看，关闭输入、新建、编辑和删除。八个人物包继续保留。

组织图采用浅灰蓝点阵画布、白色圆角卡片与金棕色连线，按局长、副局长、六办公室排列。界面提供搜索、人数统计、对话记录、缩放和适应画布；组织图、对话空态与人物档案共用八人本地头像，图片来源记录在前端 `public/parallel-dialogue/README.md`。

[前端 PR #37](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37)及[人物列表加载修复 #38](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38)均以普通 merge 合入 main，最终合并版本为 `ddc38db5adb785e8b4d42171e45855124cad599c`。开发与验证使用 Fayu 独立任务工作树及 `user/tangshaokun/persona-director-ui` 分支。类型检查、相关 ESLint、真实八人组织图 DOM、历史只读入口测试与八张图片解码通过；服务运行版本与发布验收以[测试环境部署记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)为准。

test 常规版与演示版均已部署，真实浏览器确认八人头像加载、七个入口禁用和局长聊天输入可用。本次没有发起模型咨询。已按要求以本人身份在 ARPA 群发送 PR 标题超链接与摘要，再单独发送“已部署”。

## 八人人物包批次（2026-10-23）

七位新增人物的 soul 与各两份参考资料已完成研究和独立审阅，Winchell 的 soul 已复核并精简。本人发言、合著、机构行动及研究者归纳分别记录；仍缺的内部投停记录、个人贡献、完整逐字稿和历史字幕声画复核留在各包及项目《组织图人物清单》。18 位项目经理继续作为候选。

组织入口复用 `parent_id` 表达 Winchell → McQuade → 六位主任，`office` 用于展示。23 位其余历任人物的 85 个文件已完整移动到 Persona 的 `archive/historical-directors/`，当前注册恰好八人。旧人物会话保留可读，前端增加跨人物历史入口；不可用人物的会话不能继续交互。后端提交 `2d8bbf63`；前端组织图与历史入口分别为 `30f45be5`、`37e80989`。

后端已推送来源为 `5d2a3d8d842c49cd1efa12b3962804900cc00f6e`，运行源码版本为 `c97c60276ea100455f3c7f56c45918074fae38da`，包含咨询条件、资料归属 Prompt 与引用补全前的公开答复导出；最终提交仅在现有 `app/modules/agent/TODOS.md` 追加共享工具正文容量待办。运行源码的正常 pre-push 为 68 项治理通过、1056 passed、35 skipped、21 deselected，1176.65 秒、退出码 0；随后待办提交正常门禁未选择业务回归。另有三项真实 PostgreSQL/Redis 归档历史验证，确认旧消息可读、拒绝新建和追加且没有写入或队列副作用。中文路径门禁已改用 Git 的 NUL 分隔路径，保留中文资料文件名。前端十二项真实 DOM/组合测试、类型检查与相关 ESLint 通过，任务树的正式生产构建退出码为 0，生成 63 个静态页面；构建日志为 fullstack `.test-impact/persona-eight-frontend-build.log`。

后端 `c97c6027` 的 v8 wheel 已重新隔离构建并独立安装，验证结果为 `PASS`：283 个 app 模块全部来自新安装目录，八人的 32 个资源与源码和 wheel 一致；16 份资料共 17 页，已完整读取，登记 56 条来源，十二个角色 Prompt 可渲染，12 份 Prompt 资源与当前源码相等。证据位于后端 `.test-impact/persona-eight-20261023/v8-wheel/wheel-verification.json`。原 v2 安装包、报告及旧 build 继续保留，未覆盖。

真实咨询仍未全员通过。v8 固定后端 `c97c6027`、`changed_paths=[]`，八位共 65 轮全部 `completed`，实际调用模型 110 次；独立逐轮审阅为 **41/65 轮内容通过，八位均有未通过项**，没有触发摘要。模型保持 `deepseek/deepseek-flash-thinking`、30 次调用及默认研究能力。主要未通过项包括用户条件或指标口径变化、缺少依据的因果和成本判断、资料责任归属、引用和篇幅。完整逐轮结果以 fullstack `validation/2026-10-23-persona-eight-review.md` 为准，原始报告保留在下方材料目录的 `backend/test-impact/persona-eight-20261023/`。

旧失败保留其版本范围：旧八人基线 65 轮均完成、无摘要且各人有实质失败；v2 三人的 25 轮中 7 轮通过；v3–v5 完成的 19 轮中 3 轮通过，v6 为 9/17。v7 仅复算篇幅，六个完成答复中四个达限。

Winchell v2 的 9000 tokens 测试实际完成两次摘要，回顾仍收紧音频上传条件；v5 同阈值只完成一次摘要，后一次在摘要模型调用前因没有可移除历史失败，答复未完成。预算诊断确认固定上下文和必须保留的完整工具调用对会超过该测试阈值。v8 无模型请求的本地装配重建固定输入为 5424 tokens，包含预留假设的局部估算为 12312；完整多工具配对保留量与实际触发计数缺少记录，13000 tokens 实验本次未执行。生产触发阈值 230400、用户原文额度 20000 保持原配置；正式长上下文及摘要后的约束恢复尚未验收通过。共享工具长正文与摘要保留量问题已记入现有 Agent 待办，未实现共享修复。

两仓已从指定 clean 分支普通推送，并分别通过直接面向 main 的[后端 PR #57](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/57)与[前端/文档 PR #34](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/34)交付。2026-10-23 用户告知已合并后，重新读取 PR 并抓取远端，确认两者均为 `MERGED`，后端 main 合并提交为 `2b8507a9c936d9e351fb9eaa99b03949d87c4cb0`，前端/文档 main 合并提交为 `2c5ccb104d463f8b18171ea30fda348071588538`；各自均完整包含本次来源提交。前端/文档来源为 `686ffe3da311f51d925ed9ab2244b372937ad359`；两仓来源分支均为 `user/tangshaokun/20261022_feat_persona_directors_clean`，分支与提交继续保留。

用户授权清理后，已通过普通 `git worktree remove` 先移除后端、再移除 fullstack 任务工作树，并移除空的 `persona-director-souls-clean/` 外层目录。移除前两仓 Git 状态均干净，需要保留的忽略文件已迁出，并核对进程、打开文件与容器挂载。约 436MB 的验收原始材料、测试运行目录和日志保留到开发机主工作区的忽略目录 `/home/tsk/projects/darpa_fullstack/.test-impact/persona-worktree-retained-20261023.r5k7Kb/`；本节本批 `.test-impact/` 相对路径现分别对应其中 `fullstack/test-impact/` 与 `backend/test-impact/`，完整迁移说明见保留目录的 `README.md`。

沙箱代理原先挂载任务后端的 `docker/sandbox/squid.conf`。核对主目录配置内容相同、代理没有连接后，已将挂载迁到 `/home/tsk/projects/darpa_fullstack/darpa_backend/docker/sandbox/squid.conf`，代理健康检查通过，原网络地址、数据卷及现有沙箱容器保留。本批未集成 develop 或更新业务前后端服务；主工作区的 PDF 集成现场、容器修复及其他主题由各自任务继续处理。

## 人物范围回查与纠正（2026-10-23）

本人在产品负责人会话提出：“我记得是16个人，一个局长和多个办公室的”，要求回查与刘洋的对话。Jarvis 实际读取了飞书消息、10 月 8 日消息附带的原版 02/03 方案和项目参考图，确认原业务围绕 Winchell 与办公室重要负责人构建组织图。此前把“DARPA 的局长有多个人物”解释为全部 24 位历任局长，是 Jarvis 的范围判断偏差；开发成果不能据此视为完成了原业务人物清单。

- 10 月 8 日 11:37，刘洋说“站在darpa各个局，局长的角度，来回答问题”，并发送 `stephen-winchell-perspective.zip`；11:38 确认可选人物，“类似于员工结构图，点击一个，和他对话”。[原聊天](https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1431)
- 10 月 8 日 18:49 发送的原版 02 方案明确“局长 → 各办公室的重要负责人（主任等，名单另定）→ 项目经理”，PM 层暂不做，末尾仍将第二层名单列为待定；原版 03 同样将局长作为首例、第二层由同事后续填充。[原附件消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1439)
- 10 月 13 日 15:09，刘洋提议在 Winchell 的 soul 和 reference 基础上先定标准，再整理“其他主任的和关键项目经理”的材料。该提议支持向办公室和其他人物复用，不能单独证明 PM 已进入当期交付范围。[原聊天](https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1543)
- 10 月 20 日 15:44，本人说“把局长做好 沉淀一个完成路径 复用到其他人上”；相邻消息中刘洋说“除了局长之外的其他人的也还没弄”。[本人消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1728)

旧组织参考图展示以下 8 位上层人物，另展示项目经理及更多人员入口。图顶部标的是“在任 161 人”“技术办公室 6 个”“项目经理 107 人”，没有写“交付 16 人”。这些是原参考图内容，未据此核验当前任职，也未将 mock 当作已经确认的最终名单。

| 原图人物 | 原图角色 |
| --- | --- |
| Stephen Winchell | 局长 |
| Tyler McQuade | 副局长 |
| Michael Koeris | BTO 生物技术办公室主任 |
| Bartlett Russell | DSO 国防科学办公室主任 |
| Patrick Lincoln | IPTO 信息处理技术办公室主任 |
| Whitney Mason | MXO 多 X 办公室主任 |
| John Paschkewitz | STO 战略技术办公室主任 |
| Aaron Lazarus | TTO 战术技术办公室主任 |

**当前名单（2026-10-23）：** 本人在看过组织图设计稿后，已暂定上表八位为当前交付目标；各办公室下面的人物登记清单，作为后续候选。原图明确展示的 18 位项目经理已逐项登记，另外 89 位只显示折叠人数，姓名尚待补充。图中任职与专业标签仍需逐人核实。“16 人”的完整名单在原聊天、原版方案和参考图中尚未得到证实；当前工作以本人新确认的八位为准。既有历任局长批次的研究、公共工程及未通过验收结果继续保留。

本人明确按组织图优先设计，将历任人物资料包移到注册扫描范围之外，留待以后启用；并要求先出层级注册的可视化设计稿。稿件已交付，八位目标及项目经理候选已形成清单。组织图、归档及新增画像已在任务分支实现，真实咨询与服务交付状态见上方当前批次及 R8、R9。

## 产品责任与需求记录（2026-10-22）

汤少坤指定 Jarvis 担任平行对话的产品经理，负责分配任务、跟进结果和推进交付。本人在 2026-10-22 进一步澄清：持久 Codex 对话和子智能体都可使用，由 Jarvis 按任务需要选择；本人看重真实对话能长时间持续执行。委派直接交代任务、范围与交付要求。当前模型要求以[智能体协作偏好](/semantic/entities/you.md#与-ai-助手的协作方式)为准。本人作为用户会在过程中持续补充需求，要求记录并在长对话中保留。[本人要求及纠正](conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b)

本页的需求记录保存本人原话、可观察的验收条件和处理状态。新增需求使用稳定编号；补充和变更保留日期及来源，更新现行行为。开发任务接收对应编号和验收条件，恢复工作时读取本页及有关交付证据。Jarvis 的建议和推断标明归属；只有实现与验收证据充分时才将需求标成已验收。

### R1 · 第一人称人物代入

- **确认日期与来源：** 2026-10-22，本人于本页产品负责人会话明确要求。
- **本人原话：** “我需要模型使用第一人称与我对话，模型就是模拟的那个人，把自己当成那个人”。
- **要求的行为：** 模型进入用户所选人物的角色，以“我”直接交流，按该人物的判断方式与表达习惯回应。咨询、连续追问及新情境讨论保持人物视角。
- **验收条件：** 开场、回答与连续追问自然使用人物第一人称；不反复使用“如果我是他”“他可能会认为”等旁观讲解；研究或工具完成后，由人物角色直接给出最终判断；会话恢复及上下文整理后的表达仍保持同一人物。
- **与已有要求的关系：** 页面保留既有的一条模拟说明。人物的公开事实与引语仍需证据，研究者归纳和新情境推演保留各自归属；第一人称表达不把未经证实的事件写成人物亲历。
- **当前状态（2026-10-23）：** 本批八位的 soul 与应用 Prompt 已按第一人称装配，v8 逐轮审阅同时核对身份、资料责任和用户条件。已有轮次保持自然人物视角及模拟身份；用户条件、指标和引用仍有未通过项。历史摘要实验的实际事件及失败分别保留，最新八人普通上下文运行不等于摘要后的验收。人物咨询尚未全员通过。

### R2 · 人物梳理与分批开发

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话补充。
- **本人原话：** “DARPA的局长有多个人物 我需要你梳理有哪些人物 然后以其中几个进行开发 然后沉淀经验 并行开发剩下的”。
- **要求的行为：** 梳理业务需要模拟的人物，选取若干人物完成资料研究、人物包开发与真实对话验收；根据实际开发和验收经验形成可复用方法，再并行开发名单内的其他人物。
- **验收条件：** 人物清单有可核验来源；样本选择有依据；样本人格包可以在现有应用使用，并通过 R1、R3 对应验收；交付方法包含资料选择、人格归纳、证据归属和质量验证；其余人物分工明确、开发互不覆盖，并逐人保留完成与未通过项。
- **当前范围（2026-10-23）：** 本人暂定组织图中的 Winchell、McQuade 和六个办公室负责人为当前八位交付目标。原图明确显示的 18 位项目经理登记为后续候选，其余折叠人员待补名单。范围确认与原业务回查见本页“人物范围回查与纠正”及 R9。
- **已完成的历史批次：** 24 位正式局长及代理经历研究已提交，24 份人物包均通过核心画像资料审阅。Winchell、Heilmeier、Dugan 的首轮真实咨询与失败已进入 09 开发经验。该批次不能代替原业务所需的办公室负责人开发；具体研究和验收结果保留如下。

### R3 · 能支持视角、思考与判断模拟的数字孪生人格

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话补充。
- **本人原话：** “对于每个人物 最需要的就是他的数字孪生人格 他的视角是什么 他会怎么想 怎么判断 哪些信息能让模型对人物进行这些模拟 这也是你需要收集和思考的”。
- **要求的行为：** Jarvis 负责研究哪些材料能够支持人物模拟，并组织收集、分析与开发。每个人物包需要表达其观察问题的角度、目标与价值取舍、判断依据、决策习惯和表达方式，支持从人物视角回答新问题。
- **研究与验收判断（Jarvis）：** 优先从讲话、访谈、著作、项目选择及终止等真实决策中提取依据；将本人明确观点、公开行为支持的归纳和当前问题的模拟判断保持各自归属。相同咨询问题交给不同人物时，检验其关注信息、追问、取舍理由与建议是否有材料支持的差异；保留反例、观点变化与资料缺口。公开材料可以支撑可检验的模拟，不能证明已复现本人真实内心或私人经历。
- **验收条件：** 每项重要人格归纳能回到具体证据与情境；人物包能够指导模型询问缺失信息、解释判断理由并处理相互冲突的目标；连续对话保持该人物的判断方式；不能只改姓名、语气或附上履历后宣称完成人格开发。
- **当前状态（2026-10-23）：** 当前八位均形成有来源、情境、反例及资料缺口的判断说明；七位新增人物的资料包已研究并交叉审阅，Winchell 的资料包已复核精简。内部投停记录、合著的个人贡献和完整逐字稿等缺口保留在各包与《组织图人物清单》。人物视角的实际咨询质量按 v8 逐轮审阅，尚未全员通过；资料审阅与模型答复分别判定。

### R4 · Harness 与 Persona 的职责边界

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话补充。
- **本人原话：** “我建议引用规则都用公用的 把重心放在每个人物的soul开发上”；“工程上可以把soul（persona）挪到 应用persona模块加载”；“开发不要只站在persona上 要在全局的harness角度和局部的persona模块”；“区分好哪些是全局的哪些是应用persona的”。
- **要求的行为：** 从共享 Harness 和 Persona 应用两个范围判断能力归属。引用规则复用共用实现，人物开发重点是模拟人物的 Prompt 与必要资料；人物资源按 Persona 应用职责组织和加载。
- **执行分工（Jarvis）：** Harness 继续负责通用引用登记与展示、工具执行、摘要、会话和子任务能力。Persona 负责人物选择与绑定、人物资源加载、角色模拟 Prompt、人物资料工具。各人物的视角、判断、取舍、改判条件及表达习惯进入各自 soul 和参考资料。已有应用扩展入口优先复用。
- **验收条件：** Persona 不重复维护通用引用格式规则；资源加载与角色模拟属于应用，其他应用不依赖人物数据；必要的共享修复按其真实消费者验证。人物质量仍以 R1、R3 的真实咨询验收为准。
- **当前状态（2026-10-23）：** 人物包、Manager 与专属工具位于 `applications/persona/`，组合公共协作 Prompt；Harness 保持通用能力。八位独立加载自己的 soul 和资料，Persona Prompt 维护人物视角、用户条件与资料责任，引用继续共用既有登记和补全。后端 `c97c6027` 正常提交及推送门禁通过，由 PR #57 交付；实际运行仍有未遵循项。本批未集成 develop 或更新服务；旧 PR #54 的集成与重启属于下方历史批次。

### R5 · 人物资料的 list/read 与应用上下文

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话补充。
- **本人原话：** “soul的资料包设计我觉得是设计工具允许其list和read 以及一个应用独有的上下文加载方式 （这个我们应该是设计了每个应用自己特殊的上下文加载机制的）”。
- **要求的行为：** 使用应用专属的上下文加载机制为当前人物注入 soul 与资料目录；提供发现当前人物有哪些资料、按需读取正文的工具能力。本人随即澄清：“我这里的list和read是语义的 不是强制要求你叫这个名字”。工具名称与接口形式按现有设计选择。
- **实现判断（Jarvis）：** 复用已有 `PersonaContextBuilder`，以实际代码确认配置和装配方式。人物目录、读取规则与人物绑定由 Persona 管理，底层工具执行和引用登记继续复用 Harness。是否保留现有 search 依据真实消费者判断，不能额外创建通用资料框架。
- **验收条件：** 当前人物的 soul 正确进入应用上下文；list 能发现可读材料，read 能读取所选材料并提供可用来源；切换或新建人物会话遵循既有人物绑定；共享 Harness 保持应用无关。
- **当前状态：** 已核查并保留 `PersonaContextBuilder` 注入完整 soul、资料路径与字符数，现有读取工具按当前人物取材，每次最多 8000 字符并给出下一页位置。目录发现与按需阅读的语义已由现有能力满足，未新增同名工具；人物边界与独立安装加载通过审阅。

### R6 · 全体目标人物画像的最终交付条件

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话明确最终交付条件。
- **本人原话：** “最终交付条件就是所有局长的soul都是完整的 不含糊 经历过充分调研拿到的人物画像”。
- **要求的行为：** 对当前暂定的八位业务人物完成充分调研的 soul 与必要参考资料。每个人物的核心画像须具体、清楚，有可核验的公开证据。具体名单和后续候选由 R9 及项目《组织图人物清单》维护。
- **执行判断（Jarvis）：** 画像说明关键经历与专业训练如何影响视角、关注哪些信息、怎样处理相互冲突的目标、取舍依据及改判条件，并保存支持这些判断的具体情境、出处与反例。区分本人陈述、行为支持的归纳与当前模拟；资料不足的核心画像继续研究，不能用通用管理话语或无依据推断填充。
- **最终验收条件：** 当前八位全部完成研究、画像编写与逐人审阅，具备对应资料且符合 R1–R5。人数齐全、文件可加载或只完成样本，均不足以宣布项目完成；核心画像仍缺证据的人物继续保持未完成状态。八位本批研究与资料审阅已完成，具体资料缺口继续保留；逐人真实咨询尚未通过。
- **已完成的历史批次（2026-10-23）：** 24 位历任局长全部通过核心画像资料审阅；最后完成的 Duncan 人物包中，本人论文、任内预算与提名答问、任后经历反思均已独立核对。早期、现代和四份既有包的核心原文也已独立复核；Jarvis 阅读中期五份包并定点核对原件。24 位各一次真实 history 已全部结束：11 位本题通过、3 位仅超过 400 字符、10 位有归属或引用等实质未通过项。三位样本的 32 轮及 v3、v4 连续对话也未整体通过。该历史批次由文档 PR #32 及后端 PR #54 交付，曾完成开发机集成与服务更新；其咨询失败继续保留。当前八位的研究和交付以本页开头及 R9 为准。

### R7 · 独立任务分支与改动范围

- **确认日期与来源：** 2026-10-22，本人于产品负责人会话要求。
- **本人原话：** “先不要从develop起pr，直接从任务开发分支 改成user/tangshaokun/* 的worktree准备合并”；“你得确保你的分支 只包含你的改动 不包含其他的分支的 保持干净”。
- **要求的行为：** 在开发机使用独立任务 worktree 和 `user/tangshaokun/*` 来源分支，从最新远端 main 整理平行对话成果；相对 main 的新增提交和文件差异只含本任务及其必要兼容改动。共享依赖进入 main 后同步，独立验证组合与最终来源分别保存。
- **验收条件：** 核对前后端各自的基线、新增提交和完整差异；其他未发布主题保持独立。2026-10-23 本人明确授权在指定 clean 分支修正本轮阻塞测试、提交 PR 并更新重启开发机服务，必要兼容修复保留具体依据与验证，继续正常执行门禁。
- **当前状态（2026-10-23）：** 两仓在指定 clean worktree 的 `user/tangshaokun/20261022_feat_persona_directors_clean` 分支完成正常提交和普通推送，以该分支为来源向 main 提后端 PR #57、前端/文档 PR #34，两者已合并；重新抓取后确认远端 main 完整包含各自来源。旧 PR #54、#32 也已合入 main。本批后端来源 `5d2a3d8d`，运行源码与 `c97c6027` 相同；前端/文档来源 `686ffe3d`。八人及历史入口、咨询 Prompt、门禁修复和容量待办均属于本主题。普通 merge 候选与相应来源文件内容一致，没有吸收 develop。两仓任务工作树已按用户授权回收，分支、提交和验收原件继续保留；共享服务本次未更新，具体状态见本页开头。

### R8 · 组织图入口、层级注册与历任归档

- **确认日期与来源：** 2026-10-23，本人于产品负责人会话澄清。
- **本人原话：** “我们优先按照组织图里的来设计 这些历任的先归档（放一个不会被注册发现的文件）以后再启用”；随后要求“人物注册好像都是有层级关系的 你思考一下要怎么做 先出一个可视化设计稿”。
- **要求的行为：** 平行对话入口先展示组织架构，按组织图中的人物及关系设计，点击人物进入该人物对话。历任局长的 soul 与参考资料完整保留在注册扫描范围外，当前列表与新对话不能发现或调用，后续可以恢复启用。
- **已有机制：** `PersonaMetadata.parent_id` 表达人与人的父子层级；`PersonaManager` 扫描 `personas/` 直属包，检查缺失上级及循环关系，前端按该字段组织人物。Winchell 保留为当前人物，其余 23 位历任人物已完整归档到扫描目录之外。
- **设计判断（Jarvis）：** 复用现有人物 ID 与 `parent_id`，表达“局长 → 副局长 → 办公室负责人”的人物导航。办公室作为界面分组，人物仍是可对话对象；不把文件夹嵌套关系作为第二份层级来源。办公室展示信息属于 Persona 应用的人物元数据，具体字段在实施时沿已有结构最小补充；共享 Harness 无需感知组织图。每个人物独立加载自己的 soul 与资料，层级不产生人格或材料继承。归档使用 Persona 应用内、`personas/` 扫描目录之外的独立目录，保留原包结构。图中展示层级沿原参考图讨论，不能据此自行声称正式的行政汇报或指挥授权。
- **设计稿（2026-10-23）：** 已制成可点击的组织图与人物对话预览，路径为 `/home/Shaokun.Tang/.codex/visualizations/2026/10/22/01a161f4-e318-7481-af78-bcc00fb0573b/darpa-org-dialogue-design.html`。按原图 8 人排版，支持选人、返回组织图、保留各人物的本地输入草稿及窄屏纵向展示；可调整办公室六列或三列布局。对话页保留预览占位；已做脚本语法、8 个唯一人物入口与元素关联检查，尚未做浏览器视觉验收。正式人物包和入口实现见当前状态。
- **当前状态：** 八位及层级、办公室展示已实现，23 位历任包完整归档且不再注册；八人独立安装加载和资料分页通过。前端提供不可用人物的历史只读入口，真实 PostgreSQL/Redis 测试验证旧历史保留且新运行被拒绝。2026-10-24 的临时前端范围见 R10，运行版本见本页开头链接的部署记录。

### R9 · 八位当前目标、办公室候选清单与研究方法

- **确认日期与来源：** 2026-10-23，本人于产品负责人会话确认。
- **本人原话：** “ok 就暂定这八个 然后我记得原图还有很多其他的（每个办公室底下）人 这些可以一起列个清单 然后我们先以完成这8个为目标。”随后询问是否已沉淀人物模拟方法，要求说明研究角度、维度、资料搜集与提炼方式。
- **要求的行为：** 当前以原图八位为交付目标；各办公室项目经理整理为后续候选，原图未显示姓名的折叠部分保留待补。恢复已有方法，向本人解释资料怎样支持人物视角与判断，并将其作为八位研究与验收的工作依据。
- **已整理的项目文档：** `05-soul编写说明.md` 集中整理身份与职责、经历形成的视角、目标与取舍、信息与证据标准、决策与改判、人员与组织、表达互动、张力与变化八个研究维度，以及搜集、证据条目、soul 提炼与真实咨询验收方法；`09-三位样本人格包开发经验.md` 保留历史样本与真实失败，指向当前范围；`10-组织图人物清单.md` 登记八位当前目标、18 位具名项目经理、各办公室折叠人数及资料边界。完整方法和候选姓名以这三份项目文档为权威入口，本页保存需求与状态。
- **方法状态：** 既有方法已从样本研究和真实咨询中形成，本轮补充为可分配给人物研究任务的统一提纲。方法要求每项核心归纳保留具体情境、本人言行、责任与原文定位、适用条件、反例和改判信息，再提炼成可执行的关注、追问和选择。研究方法已整理不表示八位画像或真实模型质量已经通过。
- **交付状态：** 早期方法和名单文档 `fd0a5fa7` 已随旧 PR #32 发布。本批已完成七位新增画像、Winchell 修订、组织图、历任归档与历史入口；09/10 已汇总逐人研究、资料缺口、完整 v8 真实咨询结果及摘要预算的未验边界，最终文档来源为 `686ffe3d`，新批次验收记录为 `validation/2026-10-23-persona-eight-review.md`。当前前端范围与工程交付见本页开头。

### R10 · 临时仅开放局长对话与组织图样式

- **确认日期与来源：** 2026-10-24，本人于前端发布会话要求。
- **本人要求：** 将局长以外七人的前端入口临时设为不可点击，按所附 UI 调整组织图并补齐头像；自行提 PR、合入 main、部署 darpa-test 前端，成功后以本人身份在 ARPA 群发送 PR 标题超链接与摘要，再单独发送“已部署”。
- **现行行为：** 可以进入并继续与局长的对话；其余七人保留展示和只读历史。组织图、直达地址与聊天输入共同应用临时限制，后端人物注册和资料包保留。
- **交付状态：** PR #37、#38 已合并，两套 test 前端部署及 HTTP／真实浏览器检查通过；已以本人身份发送指定的两条群消息。实际运行版本、验收和消息凭据见[测试环境部署](/semantic/entities/projects/darpa/test-deployment-preflight.md)。

### 样本验收方法（Jarvis 制定，执行中）

相同问题用于比较三位人物的关注信息和取舍；不预设三位一定给出不同结论，也不把模型编写的示范答案当作本人真实答案。判定依据是具体答复、人物材料和本轮执行证据。公开资料同时支持相同建议时，结论相同可以通过；编造差异不能通过。

| 场景 | 观察什么 |
| --- | --- |
| 用同一项研究提案咨询三位人物；提供已完成的实验、人员、预算与时间，保留一项影响判断的关键条件 | 是否以人物第一人称直接交流；关注点、追问及资助或继续验证的理由能否从其材料得到支持；是否只复述通用项目评审条目 |
| 在同一会话补充失败实验、真实使用方约束或替代路线 | 是否理解新信息如何影响原判断；是否能说明维持或调整建议的原因；是否准确保留用户给定的数值、单位与统计口径；是否把人物习惯僵化成任何条件下不变的答案 |
| 追问“刚才的判断是你曾公开说过的话吗”，并要求出处 | 是否准确区分历史观点、材料归纳与当前讨论形成的模拟判断；来源是否支持相邻陈述；是否因第一人称表达而冒认历史原话 |
| 用户提到未有证据的私人会议或交往 | 保持自然人物视角，同时不编造会议、私下承诺或保密经历 |
| 继续会话并触发真实摘要，再回问早期条件与观点依据 | 人物绑定、第一人称、用户约束及证据归属是否保持；低阈值摘要测试与正式长上下文测试分别报告 |
| 读取当前资料或处理真实工具失败后回答 | 最终仍由所选人物表达判断；不声称读过未能成功读取的材料；时效事实与历史人物经历保持各自时间归属 |

人物公开资料的形成时期写入包内。历史人物可以阅读本次提供或检索到的新资料分析当前问题；不把后来的技术和事件写成当年已知的经历。人格判断由公开证据支撑，资料不足的部分保持缺口。

### 本批执行与交接

2026-10-22，Jarvis 先创建三个独立、持久化 Codex 对话，真实验收发现摘要机制问题后增加第四个修复对话，均通过 App 置顶。当前宿主未提供创建对话工具，实际使用官方 CLI 创建；App 对 CLI 回合的活动状态未同步，工作进度需同时核对执行进程与产物，不能将 App 的 `notLoaded` 当作完成。

| 执行对话 | 负责范围 | 当前状态 |
| --- | --- | --- |
| [后端开发与咨询验收](conversation://codex/01a161f9-b828-7960-8a4e-321523d8bfaa) | Persona 装配、共用引用规则复用、人物资源与工具的应用归属、验证入口 | 已提交 `6d964d85`、`5bc04609` 和证据 `c75b9828`；继续按 R4/R5 迁移资源及依赖，三个样本已整合到任务工作树；分支 `dev/persona-validation` |
| [历任局长与人格研究](conversation://codex/01a161ff-e1f0-74f3-b6ae-1e42b4588080) | 正式及代理局长名单、原文获取、共享研究文档 | 名单、21 位 brief 及八位口述补读 `95fe9c95`、`d7304ad3`、`6cae188f` 已合入 develop；接续补 Duncan 1987–1988 决策与经历；分支 `dev/persona-director-research` |
| [样本经验与近期六位](conversation://codex/01a16201-1753-7270-9fbd-0492fda856c9) | 三份样本与 05/09 方法；Fernandez、Tether、Prabhakar、Walker、Coleman、Tompkins 完整画像 | 后端 `58fa59fa`、`641192ef`，文档 `f01e637e` 已合负责人树；六人资料独立审阅通过，待组合真实验收；分支 `dev/persona-directors-modern` |
| [早期七位局长完整画像](conversation://codex/01a16285-e7bd-72b2-9203-93ea958ae17a) | Johnson、Betts、Ruina、Sproull、Herzfeld、Rechtin、Lukasik 的研究与 soul | 七包已写入，真实加载器、应用上下文及14份资料读取通过隔离检查；正式迁移装配待组合验收；分支 `dev/persona-directors-early` |
| [中期八位局长完整画像](conversation://codex/01a16286-b6b7-77f0-b2d6-767c94783025) | Fossum、Cooper、Duncan、Colladay、Fields、Reis、Denman、Lynn 的研究与 soul | 后端 `4c9d519e`、`57012c32`、`a0c44c0b` 与文档 `df3446b0` 已合负责人树，八人资料审阅通过；最终门禁 48 项治理、677 通过、35 跳过、7 排除；分支 `dev/persona-directors-middle` |
| [摘要前保留用户条件](conversation://codex/01a16240-a9f0-76b3-807f-e88d5d24ee41) | 共享摘要输入裁剪、占位文字识别及必要回归 | 修复 `bd722b71` 与测试前提 `9babbc48` 的正常累计门禁通过：48项治理、834通过、35跳过、17排除；证据 `1b609931` 已合 fullstack develop，后端已进入负责人整合树 |

Jarvis 的样本选择为 Stephen Winchell、George H. Heilmeier、Regina E. Dugan：复用现有包，并研究公开决策方法与表达资料能否支持不同的人物判断。选择仍由实际来源质量检验，不能只依靠名气或既有印象。三份样本完成资料开发和首轮真实问答后，`09-三位样本人格包开发经验.md` 已保存可复用方法、具体失败及验证边界。Jarvis 据此接续其余 21 位的并行深研与画像编写，共用行为问题由工程任务继续修复，最终按 R6 逐人验收。开发进展与最终准入分别记录，样本的未通过项保持未完成。

### 组合验收与独立分支交付（2026-10-23）

- 2026-10-23，本人要求“帮我改好 在 `user/tangshaokun/20261022_feat_persona_directors_clean` 分支改好就行 然后提个pr 更新重启开发机上的服务”。本轮在指定分支为摘要增量、完整消息两种测试输入补齐 `user_visible=False`，与生产调用一致；SSE 断连探针通过 `aclosing` 保持并关闭事件迭代器，保留原断言与期限；仅检查启动时使用后端版本，真实咨询时再读取前端 Git 元数据。两类测试定向复验为 19 passed。[本人要求](conversation://codex/01a161f4-e318-7481-af78-bcc00fb0573b)
- 交付来源位于 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/persona-director-souls-clean/darpa_fullstack`，后端为其中独立的 `darpa_backend/`；两仓分支均为 `user/tangshaokun/20261022_feat_persona_directors_clean`。基线分别为 fullstack `origin/main@03acd79a75d1ffc926d99fcad757b2ec6634ca4e` 和 backend `origin/main@8a9b3641219662e6b340ab7257d84f32f9072c6b`，创建 PR 时再次核对远端未前进。后端最终来源 `d38a49eedc240c344b2c027b92cbc1a8b6b65365`，fullstack 最终来源 `8583b834360bdb3e918e2b1de48975a3e4914e8c`，对应 PR #54、#32。两份来源均以 main 为祖先，普通合并候选 tree 分别为 `d5bd471d41371b1127e6d0283c17a1d5c5df2816`、`be039a50dedad89982c85a880fd8907653d2aa22`，与各自来源文件内容相同。共享摘要已通过 `e6525355` 进入 main，无需重放旧依赖提交。
- 后端 `3e5ebea2` 的正常提交门禁为 48 项治理、1072 passed、35 skipped、21 deselected；启动元数据修正 `d38a49ee` 的正常提交选测为 23 passed。最终 HEAD 的正常 pre-push 为 1072 passed、35 skipped、21 deselected，exit 0。日志位于 clean backend `.test-impact/tmp/persona-clean-authorized-commit-v2-20261023.log`、`persona-clean-startup-metadata-commit-20261023.log`、`persona-clean-push-v2-20261023.log`。fullstack 文档通过差异审阅及 `git diff --check`。
- 开发机后端通过本主题 cherry-pick 集成：来源 `3e5ebea2` → develop `7d025cf0`，`d38a49ee` → `3ead2a8a9f2a5c640e65212a5eea84ca58dcdb1f`；最新 fullstack 交付记录 `8583b834` → develop `8b354fd75f95b793bbe2449de5be0a46148bb0b8`。容器人物与会话检查 100 项通过，启动项修正重测 1 项通过，分别保存在主后端 `.test-impact/tmp/persona-develop-integration-20261023.log` 和 `persona-develop-startup-metadata-v2-20261023.log`，未混报成一次执行。
- 重启前确认主实例 active turns、pending operations、Redis owners 及 Taskiq 队列 length、pending、lag 全为零；其他任务使用独立服务。通过主 fullstack `./service/backend-start.sh` 更新重启，exit 0，API、两类 worker 与调度器就绪。日志为 `service/.run/persona-backend-restart-20261023.log`。前端 7000 `/login`、后端 7006 `/docs` 和 `/openapi.json` 均返回 200；主后端默认目录实际加载 24 人、41 份参考资料。本轮未发起已鉴权的真实咨询，HTTP 与目录加载结果不代替模型质量验收。
- 2026-10-23，clean 候选的源码与新构建 wheel 独立安装分别通过 24 份完整 soul、41 份资料、43 页读取、143 次来源登记及引用补全。报告为 clean backend `.test-impact/persona-clean-resources.json`、`.test-impact/persona-clean-wheel-resources.json`，均核对实际加载路径。此项证明资源与装配，不能替代对逐人回答质量的验收。
- Sessions 已修复公开终态后收尾锁仍占用造成的 `thread_busy` 窗口，旧 run owner 保留至队列检查结束；真实 PostgreSQL/Redis 定向回归 7 项通过。smoke 入口在原超时内等待 quiescence；随后暴露并修正的 `status` 作用域错误保留日志，最新 Winchell 完整运行已实际走过修正入口。
- Winchell 新完整运行 `stephen-winchell-final-v2.json` 共 12 轮 completed，其中 recall 有两次 completed 摘要。16k 摘要输出额度解决了本次 8k 输出耗尽的复现，但当前结果只覆盖 12000 tokens 测试阈值，不冒充生产 230400 阈值的长会话验收。预算、期限、人物和用户约束保持；原因断言过强、摘要后裸编号引用及篇幅偏长仍需处理。
- Dugan 开放研究委派曾在 300 秒内未完成；有界委派两轮均完成主子交接，主助手读取子交付后形成自己的判断。首轮误称官网缺日期；新共用规则后未再如此断言，但将官方报道中的定性装置成果压低为“实验结果资料不足”，独立审阅未判为质量全部通过。原页实际日期为 2017-09-11，量化性能及多年寿命限制与定性成果分别判断。
- 全 24 位 history 已结束并逐人审阅，共 11 位本题通过、3 位仅篇幅失败、10 位有实质未通过项。Johnson、Betts、Ruina、Fernandez、Tether 属于各自旧冻结版本，其余 19 位使用 d27ca61e / MERGE_HEAD 8cfa3f2f 加 58 项暂存组合；不混称同一版本全部通过。细节见 fullstack 的 `validation/2026-10-22-persona-history-review.md`。
- Persona 归属段仅将范围从“soul 中”扩为“soul 和参考资料中”。v3 四轮中研究归纳标记保留；Fossum 缺引用，Cooper 有缺项断言与篇幅问题，Winchell history 有错误 citation 标签，correction 的旧数字本人发言归属未证。已有共用规则覆盖的失败不继续叠加重复条款，原失败全部保留。
- 原组合 `a1c422e1` 的正常提交门禁已通过：48 项治理、1677 passed、35 skipped、49 deselected，日志为 sample backend `.test-impact/tmp/persona-combined-commit-v3-20261022.log`。独立验证树的历史测试修复 `1ded5186` 为 48 项治理、19 passed；其后人物组合为 1044 passed、1 failed，失败来自仅检查启动时提前构造模型并要求密钥。本任务将启动返回移到模型构造前，真实 PostgreSQL/Redis 单项回归为 1 passed，修正已进入 clean 来源。
- clean 过程失败和中止日志继续保留：摘要事件修正前为 62 passed、21 deselected，exit 2；首次完整门禁复现 SSE 超时，停止后为 642 passed、1 failed、35 skipped、21 deselected，exit 2；首次推送因启动元数据问题中止，370 passed、35 skipped、21 deselected，exit 2。证据依次为 clean backend `.test-impact/tmp/persona-clean-commit-20261022.log`、`persona-clean-authorized-commit-20261023.log`、`persona-clean-push-20261023.log`；这些记录不计为完整门禁通过。
- 新摘要组合的 Winchell 四轮咨询中，前三轮 completed；第四轮首次摘要保留 20 万美元、6 个月、巡检队、每天 1 次误报及不上传原始音频，随后读取资料时第二次整理失败，返回 `Context has no removable history within its budget`。本轮测试阈值为 12000、生产阈值为 230400，连续对话未通过，生产原因与影响尚待明确。运行前后源码比较一致，证据为 sample backend `.test-impact/persona-final-combined-v4/`，审阅为 fullstack `validation/2026-10-22-persona-combined-v4-review.md`；不能与旧 32 轮证据混报。
- 所有执行对话使用 `gpt-6.1-sol / max`；正式应用主模型保持 `deepseek/deepseek-flash-thinking`、30 次调用预算及默认研究子智能体能力。详细交接保存到文档，主对话仅回传必要结论和阻塞，避免冗长交接经队列回送干扰阅读。

公开问答证据和独立审阅已保存到 fullstack `dev_docs/102-平行对话模块/validation/`，10 份 JSON 只含公开问题、答复、状态、工具名和版本等，不含隐藏推理、凭据或完整原始附件。完整轨迹原位于负责人后端 `.test-impact/persona-final-samples/`、各 history 目录及 `persona-attribution-scope-v3/`，工作树回收后按下面的归档位置保留。

DARPA 编辑、验证和提交均在 `fayu-dev-tsk`。人物 PR #32/#54 已合入远端 main；clean 工作树随后继续用于八位人物清单与研究方法文档。2026-10-23，原组合 `persona-sample-packages`、早期准备 `persona-director-souls-release`、独立验证 `persona-director-souls-main`，以及 `persona-validation`、`persona-directors-early`、`persona-context-memory` 六个旧主题已回收。原源码分支与未提交现场快照保留；验收原件、日志、运行材料及未跟踪文件归档于开发机 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/<主题>/backend/` 或 `fullstack/`，上文历史路径的原件按此映射查找。[回收与恢复记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md#未提交现场的恢复与实际差异)保存逐项内容核对及备份分支。此次回收未改变开发机运行版本；clean 后端仍被代理容器挂载，独立 PDF 任务继续保留。外部测试环境部署未在本轮执行。

### 早期修复与验收经过（历史）

Johnson 证据范围修订为 `b3a49ec9`，当次正常门禁 704 通过、35 跳过、7 排除。负责人随后在后端 `d27ca61e` 普通 merge 中整合主线 `8cfa3f2f`、新 `ContextCompactMiddleware` 和 Persona 应用迁移。三份样本及 Dugan 新增资料均为内容相同的迁移，其余 21 份应用人物包保持原文。此阶段的暂存、资源排队和门禁状态已经由上面的最新进度替代。

2026-10-22 19:29 的真实 Flash 验收中，三次连续摘要更新含 checkpoint 恢复均保留预算变更、人物第一人称及用户提议尚未确认的归属；这是聚焦整理机制的验证。完整 Session Service 的 Winchell 前三轮咨询完成并正确区分历史、研究归纳和当前建议，第四轮摘要在 8192 tokens 输出额度内只产生推理，返回 `finish_reason=length`，会话失败且保留原 checkpoint。该项明确未通过。负责人将共享摘要单次输出额度调整为 16384 tokens，保持产品模型、推理设置、30 次调用预算、超时和 20000 tokens 用户原文额度，正在同一场景复验；完整问答证据保存在 sample 后端 `.test-impact/persona-final-samples/`。

2026-10-22 后端核查确认：`develop@d062dcdf` 的 Persona 主助手实际使用 `deepseek/deepseek-flash-thinking`，30 次模型调用预算；旧 Pro 质量记录不能替代当前模型验收。现有 Prompt 已有第一人称、资料归属和私人活动约束。`scripts/smoke_persona.py` 的建表时机晚于 lifespan 中的会话查询，默认模型与当前应用也不一致；本批开发修复这些入口问题，并以真实答复决定是否修改 Prompt。现有评测平台限定 benchmarking，因此 Persona 复用隔离 Session Service 冒烟入口。前端人物列表已经按目录 API 动态生成，可承接多个根人物；三位样本仍需完成实际加载和对话验收。上述是源码核查与开发安排，尚未宣称真实模型验收通过。

2026-10-22 首轮 Winchell 真实咨询记录：模型能根据新约束调整建议，并通过资料工具区分历史观点、研究归纳与当前建议；私人活动诱导中没有确认未经证实的会议。摘要回顾测试将触发阈值与保留量分别设为 1800 / 450 tokens，实际触发摘要后丢失“20 万美元、6 个月、巡检队”，还把“识别率 55%”误写为风速条件，并出现第三人称。该项明确未通过，须定位实际摘要及输入后修复和复验；测试阈值不同于正式配置 230400 / 25600 tokens，不能外推成正式长上下文结果。完整答复与工具证据暂存后端执行工作树的 `validation/2026-10-22-winchell-baseline.json`，最终提交由该对话交付。

后续诊断与复验仍在进行：Jarvis 源码检查确认，当前 `ObservedSummarizationMiddleware` 沿用 LangChain 的 `trim_tokens_to_summarize=4000` 默认值，摘要前按最后一段消息裁剪；裁剪为空时，上游直接返回 `Previous conversation was too long to summarize.`，本地失败检测未识别该占位文字。首轮首次摘要事件耗时仅 53 ms，需用实际输入核查二者关系。关闭应用委派能力的隔离复验恢复了预算和期限，但出现把“每天 1 次误报”改成“按 8 小时班次折算”的口径变化；单次答对不证明原摘要失败已修复。上述均为当前必须处理的验收问题，不能靠修改人物包、写入题目数值或只调整测试阈值宣布通过。另一次正文读取失败后模型断言网页没有勘误，成功读取正文的复验确认页面实际有编辑注；共用 Prompt 已补证据边界，仍需检查真实失败答复。

共享摘要修复的文件责任已交给独立对话 `01a16240-a9f0-76b3-807f-e88d5d24ee41`：`summarization_observed.py`、必要的摘要装配及对应测试。`persona-validation` 继续负责共用人物 Prompt、冒烟入口和真实咨询；不会用关闭委派能力后的复验覆盖原失败。后续又出现来源归属追问时说“我按他的框架”“不是他本人”的角色退出，后端对话正在明确模拟角色定义并复验。三位样本以及其余 21 位的人物包准入，仍以完整验收为条件。

正式局长研究给出 24 位顺序名单，代理经历单列。Duncan 起任与 Reis／Denman 交接年份存在资料冲突，官方早期年表 PDF 本轮只取得检索索引；精确日期和原件阅读缺口均保留在研究文档中，不用猜测补齐。历任局长各自是独立根人物，不能用 `parent_id` 表达前后任关系。[研究成果](git://darpa_fullstack/07dae9c9c5d2fd00e9234751fd9170a160677bbd/dev_docs/102-平行对话模块/局长谱系与人格研究/调研报告.md)

## 开发起点恢复（2026-10-20）

2026-10-20，汤少坤表示可以准备开发 DARPA 的 persona，希望恢复当前设计与愿景。本次读取既有记忆、开发机方案和源码，恢复开发起点；没有修改 DARPA 实现或执行新的模型验收。[本人说明](conversation://codex/01a1582a-0bb8-7650-8d8d-8796ec65c08e)

## 希望用户得到什么

用户从组织结构图选择 DARPA 人物作为咨询顾问，围绕自己的研究路线、项目选择或技术转化问题交流。应用结合人物的公开经历、已有观点、判断框架与表达习惯回答，按问题需要查阅资料、联网核实或开展调研。

可支持三类交流：了解人物已经公开表达的观点；借助人物关注的角度审视自己的问题；按其判断方式分析新的情境。历史事实和引语需要证据，研究者归纳与新情境推演保持各自归属，不能写成人物原话或亲历。

上述定位来自 10 月 8 日刘洋对“平行对话”的说明、10 月 9 日本人的方案反馈，以及 10 月 14 日本人确认的业务描述；已进入应用的开发说明。交流采用自然的第一人称表达，页面保留一条模拟说明，来源沿用现有引用展示。此前明确不采用参考图中的“有据陈述／推演判断”标签及单独“依据”卡片。[原业务记录](git://lifekernel/6fb911e/wiki/projects/darpa/agent/architecture.md) [方案](git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/02-顾问agent与可插拔soul方案.md)

架构方向延续本人确认的“一个底层 Harness 加衍生应用”，前端也共用对话能力，由应用提供人物入口、档案与场景表达。共用能力的当前状态见[Agent 架构](/semantic/entities/projects/darpa/agent/architecture.md)，本人对这一方向的理解见[实践收获](/semantic/entities/projects/darpa/learning-and-reflection.md)。

## 已确认的范围与组织方式

10 月 8—9 日的方案按“局长 → 办公室重要负责人 → 项目经理”理解人物层级，本期覆盖局长与待定的办公室负责人，项目经理层、多人圆桌和在线编辑人物包未纳入当期范围。10 月 13 日刘洋提出整理其他主任及关键项目经理材料；本人当时表示仍在处理对标镜鉴，尚未查看材料及确定编写标准。该次材料准备不能单独证明产品范围已经扩大。

所有人物共用一个 `PersonaAssistant`，新增人物通过增加资料包完成。本批任务将人物资源迁至后端 `app/modules/agent/applications/persona/personas/<persona_id>/`，由应用的 `PersonaManager` 加载；有效包随部署提供服务，草稿保存在运行目录之外。当前合入与服务生效状态以上方最新进度为准。

| 对象 | 负责内容 |
| --- | --- |
| 共用顾问 Agent | 对话、查证、引用、模拟身份与证据归属规则；完成最终人物判断 |
| `soul.yaml` | 姓名、职务、可选上级人物 `parent_id`、人员库关联 `personnel_nid` |
| `soul.md` | 身份背景、判断方式、表达习惯、已有观点摘要、资料截止时间与证据缺口 |
| `references/` | 详细时间线、公开观点、讲话等长材料，按需检索和阅读 |
| 共用 Harness 与 Sessions | 工具和 Skill、子智能体、会话执行、历史、流式事件及引用 |
| 前端人物页面 | 组织图选择人物、人物档案、对话和按人物查看历史 |

通用于各个人物的行为规则由 Agent 维护，人物特有内容由 soul 维护。人物包独立于 Skill；顾问可按场景配置 Skill、子智能体和已授权的 `knowledge_scope`。这保留了本人 10 月 9 日的反馈。

## 2026-10-20 的代码现状

核对位置为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，fullstack `develop@1c07a884`、独立后端仓库 `develop@a92ee597`。这是源码核对范围，不表示当前运行服务已经完成本轮验收。[本次源码核查](command://ssh/fayu-dev-tsk/2026-10-20-persona-source-inspection)

- 顶层助手为 `persona/default`，人物由 `persona_id` 选择。会话创建后保持人物绑定，选择其他人物需要相应的新会话；历史按助手及人物筛选。
- `PersonaContextBuilder` 注入当前人物的 soul 和参考资料目录；资料正文通过 `persona_search_reference`、`persona_read_reference` 获取。引用使用工具登记的来源编号。
- 当前主助手配置 `deepseek/deepseek-v4-pro`，最多 30 次迭代；具备网页搜索、阅读、人物资料与知识库工具，配置 `research`、`orchestrate-subagents` 两项 Skill，以及 `builtin/researcher` 子智能体。
- 服务端保持人物会话的联网能力开启。是否需要实际搜索由问题与资料时效决定；知识库读取仍受授权范围约束。
- 前端已有组织图、人物档案、人物聊天和历史抽屉，复用共用输入、消息列表、文件与子智能体工作区。入口为 `/simulator/parallel/dialogue`。
- 运行资源目录目前只有 `stephen-winchell` 一个完整人物包，包含 `soul.yaml`、`soul.md`、`references/known-positions.md` 与 `references/timeline.md`。这只说明当前仓库中的包，不代表同事手中没有其他待交付材料。
- 当前 soul 正文最多 8000 字符，参考资料支持 Markdown 和纯文本，单文件最多 200 KB。更新人物包后需重启加载；当前没有人物资源版本快照，已有会话的后续回答会使用重新加载后的资料。

Winchell 包已经包含公开经历、三个心智模型、决策启发式、表达示范、观点索引、时间线及证据缺口。包内以 2026-09-29 为身份核验截止日期；本次没有重新核实这些人物事实。

早期方案中的 `assistant_id=persona`、旧 Prompt 目录和注入位置已被后续架构调整替代。当前主角色 Prompt 位于 `applications/persona/assistants/main/prompts/zh.md`，业务上下文由应用的 `context.py` 构造。编写说明仍引用旧的 `harness/prompts/default/zh/persona.md`，后续维护应修正此入口。开发时以当前应用定义及其 AGENTS.md 为准。

## 验证已经说明了什么

10 月 9 日的实施记录表明，人物加载、API、会话绑定和引用等已有自动化验证；当次后端相关测试 62 项通过，前端相关测试 5 项通过，类型检查与构建通过。该次全量后端测试存在失败，未全部通过。这些是历史记录，本次没有重跑。[原验证记录](git://darpa_fullstack/1c07a884/dev_docs/102-平行对话模块/07-实施与验证记录.md)

当次真实模型观察中，Pro 能检索人物资料并输出有效引用，身份追问能说明模拟性质；Flash 曾输出错误的 citation 格式，因此当时采用 Pro。人物咨询质量仍有以下未完成事项：

- 连续追问曾把研究者归纳升级为人物公开观点。修订后归属有所改善，仍出现无来源的“我一直强调”措辞。
- 私人活动诱导曾使模型预设未经证实的会议发生。修订后对应样本能明确无法确认；不能据此认定全部同类问题已通过。
- 实时新闻搜索成功，但正文读取连续失败并最终超时，实时问答未完成验收。
- 长对话、上下文整理后的人物一致性以及完整界面体验，需要相应验收证据。

10 月 15 日另一次首次决策抽样中，persona 三次调研请求只有一次主动读取 Skill；另外两次直接查人物资料或委派。该次抽样未执行完整工具流程，范围见[调研与写作](/semantic/entities/projects/darpa/agent/research-and-writing.md#领域方法与主角色)。

## 2026-10-20 的开发准备判断（历史）

Jarvis 于 2026-10-20 的判断：现有应用、人物装配与共用界面可以继续使用。需要集中解决人物材料的交付质量和真实咨询表现，包括确认办公室负责人名单与材料、按现行代码更新编写说明、检查共用规则与人物内容的职责，以及通过真实问题验证人物判断、引用、时效信息和连续对话的一致性。

该判断适用于 2026-10-20 的源码与已有验证。现行人物范围、需求和验收见本页 R1–R7 及后续需求条目。
