---
type: Note
title: Fayu 周报草稿：2026-10-19 至 10-23
description: 沿用既有公司周报格式，按事项附PR，整理35项工作、2项周末补充、56条PR核对清单及下周计划
tags: [fayu, weekly-report, darpa, datgs, ai4ss]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a17d2e-a9c8-7742-ab72-1d1daab53a54
    author: human:tang-shaokun
    title: 2026-10-27 要求 PR 放在对应事项后并核对上周完整清单
  - resource: command://yx/2026-10-27/fayu-authored-pr-audit-20261019-20261025
    title: 当前账号可见公司仓库中本人作者 PR 的全状态分页查询及内容对应核对
  - resource: ../identity/tang-shaokun.md
    title: 公司周报的分组、事项、计划与 PR 链接写法
  - resource: https://lawftech.feishu.cn/wiki/LvhDwuJlFiifIxkfFUZcxY4lndb
    title: 上一期公司周报《1012 ➕ 1016》汤少坤一行
  - resource: https://lawftech.feishu.cn/wiki/DNP5ww57NiPPbekzmwGcMYThnod
    title: 本期公司周报《1019 ➕ 1023》
  - resource: ../logs/days/2026/10/2026-10-19/facts.md
  - resource: ../logs/days/2026/10/2026-10-20/facts.md
  - resource: s3://lifekernel/data/daily_log/2026/10/21/review/brief.md
  - resource: s3://lifekernel/data/daily_log/2026/10/22/review/brief.md
  - resource: s3://lifekernel/data/daily_log/2026/10/23/review/brief.md
  - resource: datgs/ai4ss-development-plan.md
    title: 10月26日至27日已明确的后续开发范围
---

# Fayu 周报草稿：2026-10-19 至 10-23

填写位置：[《1019 ➕ 1023》“汤少坤”一行](https://lawftech.feishu.cn/wiki/DNP5ww57NiPPbekzmwGcMYThnod#doxcnMmmbW5dEWq9xqwyKYDplVb)。以下两部分分别对应“本周工作内容”和“下周工作计划”。2026-10-27 整理，尚未写入飞书。

## 本周工作内容

**DARPA**

1. **统一网页与知识库的证据引用。** 将网页、通用知识库和 DARPA 知识资料接入同一套引用编号，主助手与子智能体共用来源记录，同一知识文档复用编号。同步适配聊天、Markdown 文件预览及 DOCX、PDF 脚注，支持从回答回查对应来源。 PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43)；PR：[【Refactor】整合工具对象、资料工作区与评测入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21)。

2. **将引用检查接入文稿写入和修改。** 在 Markdown 写入、编辑时自动检查并补全引用，模型只需提供来源编号与说明；错误反馈包含行列和原片段，供原作者修正。检查失败仍保存正文，并保留命令行校验入口；补充审阅时回查原文数字、条件和适用范围的要求。 PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43)。

3. **将评测题集、答卷与评审迁入 Langfuse。** 统一使用现有 DARPA 项目，通过 eval 环境区分正式评测与日常开发观测，保留真实应用执行、多轮主持和人工裁决规则。整理后保留两套正式题集共 24 题、5 次历史评测、54 条逐题记录及 172 条评分，并逐字段核对迁移前后数据。 PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43)。

4. **整理评测阅读入口与逐题复核。** 接入原生实验比较和人工标注，将完整评审理由、问题原句、证据位置和纠正事实放入可读说明。移除额外的自动裁判及测试残留，保留独立 Codex 与人工复核；概览按历史批次展示，便于定位任务完成、事实与引用方面的问题。 PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43)；PR：[【Refactor】整合工具对象、资料工作区与评测入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21)。

5. **整理 Persona 应用与人物资料交付。** 将人物设定和参考资料归入 Persona 应用，支持检索、分页读取与共享引用。补齐资源打包和隔离安装验证，使安装包中的人物资料、角色 Prompt 与源码保持一致，避免部署后缺少资料。 PR：[【Feat】补全二十四位 DARPA 局长画像并迁入 Persona 应用](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/54)；PR：[【Chore】补充二十四位局长人格研究与验收记录](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/32)。

6. **完成八位组织图人物及历史入口。** 按局长 Stephen Winchell、副局长 Michael McQuade 和六位办公室主任组织入口，完成七位新增人物资料研究与 Winchell 复核。将其他历任人物资料归档，保留旧会话阅读入口，并限制归档人物继续交互。 PR：[feat(persona): 注册八位组织图人物并保留历任会话](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/57)；PR：[feat(persona): 展示八位组织图人物并保留归档历史入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/34)。

7. **开展人物咨询回归并定位内容问题。** 八位人物共 65 轮真实咨询均执行完成，独立内容审阅通过 41 轮；集中发现用户条件保持、指标口径、资料归属、引用和篇幅问题。修订相关咨询与资料归属规则，并保留逐轮失败案例供后续改进。 PR：[feat(persona): 注册八位组织图人物并保留历任会话](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/57)；PR：[feat(persona): 展示八位组织图人物并保留归档历史入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/34)。

8. **恢复停止后的原轮次继续能力。** 对话停止后从原有执行状态继续，保留附件、编辑和重试输入，衔接同次停止的子任务。处理重复继续请求和取消收尾，使页面历史与实际执行保持对应。 PR：[【BugFix】整合原轮次恢复与工具失败反馈](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/45)；PR：[【BugFix】恢复对话停止后的继续入口与原轮次展示](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/22)。

9. **让工具失败能够被助手理解和处理。** 将普通工具异常转成可读的失败结果，交给模型判断后续动作，修复单次工具报错直接中断整个 Agent 的问题。权限拒绝、用户停止和任务取消继续按原有控制语义处理。 PR：[【BugFix】工具失败反馈模型并保持 Agent 继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/44)；PR：[【BugFix】统一工具失败提示与文件阅读链接颜色](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/24)。

10. **修复大图片检查点恢复与失败状态展示。** 处理大图片导致的检查点反序列化限制，区分图执行上限和模型调用预算。向页面展示实际失败原因，并为失败或取消的会话提供原轮次继续入口。 PR：[【BugFix】修复大图片检查点恢复并明确执行上限与失败状态](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/47)；PR：[【BugFix】展示会话失败原因并支持继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/27)。

11. **实现长对话上下文连续整理。** 保留近期用户原文、完整工具调用配对和连续摘要，整理失败时保留原状态；支持中英文摘要提示，并隐藏内部摘要消息。减少长会话反复整理时丢失用户条件和破坏工具调用关系的问题。 PR：[【Feat】上下文连续整理与双语隐藏摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50)。

12. **明确模型上下文与输出预算。** 分别配置上下文窗口和最大输出量，将系统提示、工具定义及实际输入纳入计算，动态限制每次可用输出额度。统一 k 的计量规则，并调整整理阈值与预留空间，降低输入、输出合计超过模型窗口的风险。 PR：[【Feat】明确模型 token 配置并动态计算输出上限](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/56)。

13. **统一工具结果与资料对象展示。** 梳理 37 个工具的公开返回，统一名称、分类、身份和内容入口，保留项目、公告等业务信息。补齐资料正文入口、分页与预览，修正资料数量和 Skill 分类的展示，便于用户继续阅读完整内容。 PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43)；PR：[【Refactor】整合工具对象、资料工作区与评测入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21)；PR：[【BugFix】补齐资料正文入口并统一工作区文件定位](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46)。

14. **支持在工作区阅读资料原件。** 从引用和检索结果打开右侧独立文件标签页，支持 PDF 连续阅读、缩放，以及 Office 文件转换预览。展示中英文摘要和项目、公告归属，并按实际资料去重计数。 PR：[【Feat】整合资料预览、双语摘要与执行恢复](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41)；PR：[【Feat】整合原件阅读、双语摘要与前置会话功能](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18)。

15. **增加长对话问题导航。** 为通用助手、对标镜鉴和人物对话统一用户问题导航，支持查看问题内容、定位位置及键盘操作。跳转历史内容时暂停自动跟随，加载历史分页后保持阅读位置。 PR：[【Refactor】整合工具对象、资料工作区与评测入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21)。

16. **完善子智能体进度与工作区交互。** 子任务引用支持查看任务和状态并跳转到实际记录，区分等待结束、任务完成、失败及部分完成。同步优化引用上标、资料展示、标签页拖动关闭、图片放大和图表题注，便于在对话与成果之间切换。 PR：[【Opt】整合对标界面与前置会话、资料阅读能力](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19)；PR：[【Feat】整合图表链接与会话、资料阅读界面](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20)；PR：[【Opt】完善智能体资料展示与工作区交互](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23)。

17. **补齐工作区文档下载。** 支持 Markdown、DOCX、PDF 及附带引用资源的打包下载，处理图片嵌入、图表题注和引用选择。Markdown 导出清理内部系统标签并复用已有图片地址，减少导出后正文与图片脱节的问题。 PR：[【Feat】整合图表导出、资料接口与执行恢复](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42)；PR：[【Feat】工作区文档下载、图表检查与 Agent 恢复及上下文整理](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48)；PR：[【Feat】支持文档导出、图片复用与图表题注（事后审阅）](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/53)；PR：[【Feat】支持工作区多格式下载与引用选择（事后审阅）](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/31)。

18. **优化资料加载与文件读取。** 后端批量读取资料展示信息，修复分页边界并按需要读取文本窗口；前端复用文件请求、条件请求及 Office、draw.io 转换缓存。减少重复查询、重复下载与重复转换，并补充断网后的重试处理。 PR：[【Opt】优化资料批量加载与工作区文件读取](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/52)；PR：[【Opt】优化资料卡片加载与工作区文件预览](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/30)。

19. **优化大 PDF 的首页读取。** 接入按需 Range 读取、文件版本保护和按源版本复用的选择性线性化预览，保留原件下载。三份真实 PDF 的 72 轮对照中，254 页预算书在受限网络下首页耗时由 3.29 秒降至 2.33 秒，读取量由 851 KB 降至 477 KB；同时修复文件更新后取消任务超时的问题。 PR：[【Opt】按源版本复用 PDF 线性化预览，减少首页读取量](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/55)；PR：[【Opt】读取线性化 PDF 预览并修复文件更新后的任务取消](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/33)。

20. **调整不同角色的模型与看图能力。** 按研究、写作、绘图和标题生成的任务需要配置模型及思考强度，为研究、人物、综合和审验角色接入看图工具，并适配图片内容传递。 PR：[【Opt】调整 Agent 模型、思考强度与看图工具](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/37)。

21. **优化 SSE 事件传输。** 复用事件校验器并启用 httptools，减少持续输出过程中的重复校验和协议解析开销。完成组件对照验证并将采用项合入代码。 PR：[【Opt】复用 SSE 事件校验器并启用 httptools，提高事件传输吞吐](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/38)。

22. **修复首次文件搜索的目录初始化。** 在文件工具返回沙箱路径前初始化标准工作区，解决新会话首次搜索时因目录尚未创建而报错的问题。 PR：[【BugFix】初始化文件工具的标准工作区](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/36)。

23. **交付调试台历史筛选与主助手命名调整。** 将开发分支已有的跨应用历史筛选、会话归属展示和助手选择保存交付到 main，统一通用与对标主助手的中文显示名称，并保留各自的助手标识。 PR：[【Opt】统一主助手显示名称并整理模块待办](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/33)；PR：[【Feat】完善 Agent 调试台历史筛选与会话归属](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/12)。

24. **修复助手选择和工具展开交互。** 修正应用选择与工具折叠行为，展开工具详情后保持阅读位置；同步清理前后端 Skill 摘要和状态中的重复动作文案。 PR：[【BugFix】移除 Skill 摘要中的重复动作词](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/35)；PR：[【BugFix】修复 Skill 工具状态的重复动作文案](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13)；PR：[【BugFix】修复工具详情展开时阅读位置上移](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/14)；PR：[【BugFix】修复 Agent 应用选择与工具折叠交互](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/15)。

25. **补齐附件上传失败提示。** 接入全局错误提示展示，使上传失败时用户能够看到原因；通过真实文件上传核对正常流程。 PR：[修复附件上传失败时错误提示缺失](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/36)。

26. **收敛对标镜鉴主助手职责。** 清理主助手上的 Skill，保留研究者子智能体承担具体研究工作；主助手围绕已有成果和信息缺口继续分配研究任务，统一共享角色资源及装配关系。 PR：[精简 benchmarking：清空主助手 Skill，仅保留研究者](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/59)。


27. **明确独立会话的材料范围与项目澄清。** 对标助手根据当前会话可见材料列出候选项目，缺少信息时询问项目名称或技术方向。补充会话工作区隔离和历史可见范围，修复缺少上下文依据时仍提示“沿用此前项目”的问题。 PR：[【BugFix】明确独立会话边界与项目澄清范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34)。

28. **调整对标镜鉴入口和会话布局。** 调整蓝队入口顺序及全域问答的入口状态，增加返回蓝队操作，将导航、侧栏开关和新建会话收拢到单层顶栏；移除对标输入框中的联网开关，保留新建与历史会话各自的搜索配置。 PR：[【Opt】整合蓝队入口调整与对话停止继续](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17)；PR：[【Opt】移除 benchmarking 对话输入框的联网按钮](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/25)；PR：[【Opt】调整对标镜鉴单层顶栏并补充返回蓝队入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/26)。

**DATGS／南网**

1. **同步上下文连续整理能力。** 将共享整理机制接入 DATGS 开发线和南网，统一用户原文识别、工具调用保留和中英文摘要；南网沿用对应模型、供应商及连接配置，适配已有运行环境。 PR：[【Feat】共享上下文连续整理与双语摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/909)；PR：[【Feat】南网上下文连续整理与双语摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/908)。

2. **推进后端目录与 Agent 应用重构。** 围绕应用入口、基础设施和业务模块整理职责，推进 chat、review、write、AI4SS 的统一组织，梳理角色与 Prompt 的归属、工具定义引用及真实 Prompt 加载顺序。上周处于实施推进阶段，后续继续处理集成与回归问题。


**AI4SS**

1. **完成接手调研与现有能力梳理。** 阅读产品资料、页面参考、现有实现和相关 PR，整理研究领域、项目、任务与成果之间的关系，核对已有能力及遗留问题，为后续前后端开发确定起点。

**公共平台与开发环境**

1. **更新 DARPA 测试环境及依赖配置。** 完成当周测试环境发布，补齐知识资料持久目录，调整 Elasticsearch、PaddleOCR、Langfuse 的测试配置及 Redis、沙箱资源配置；核对登录、检索、文件下载、SSE 与后台任务等基础流程。

2. **调整 Langfuse 数据保留策略。** 对 development、test 的过期完整调用记录执行七天清理，保留 eval 的原始执行、收卷与评分，减少日常观测积累的存储占用，同时保留评测追溯材料。

3. **统一开发交付规则并整理开发机空间。** 按最终目标分支创建独立主题工作树，在同一主题内完成开发、测试与 PR 交付，明确冲突处理和服务更新范围。回收已合入的 DARPA、DATGS、RAG 工作树及可清理缓存，保留仍在开发的现场和必要验证材料。 PR：[【Chore】统一后端独立工作树与 PR 交付规则](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/58)；PR：[【Chore】统一独立工作树开发、测试与 PR 交付规则](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/35)。

4. **修正整批合并的发布范围。** 撤销两仓 develop 整批进入 main 的误合并，恢复原定发布内容，保留已有提交历史与各主题分支；随后按上下文整理、资料加载、文档下载和人物资料等独立主题交付，便于分别审阅与合并。 PR：[【Opt】批量读取资料并复用文件预览，整合下载与上下文整理](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49)；PR：[【Opt】优化资料与文件读取，整合文档下载及人物研究资料](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/28)；PR：[【Chore】撤销 develop 整批合并并恢复 main 发布范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/51)；PR：[【Chore】撤销 develop 整批合并并恢复 main 发布范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/29)。

## 周末补充（10 月 24—25 日）

以下两项发生在 10 月 24 日凌晨，单独标注，供填写本期周报时选用。

1. **调整平行对话组织图并暂时仅开放局长对话。** 为八位人物补充统一头像与组织图展示，暂时开放 Stephen Winchell 的咨询入口，其余人物保留卡片并提示暂未开放；历史会话继续可读。 PR：[【Opt】调整平行对话组织图并暂时仅开放局长对话](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37)。

2. **修复平行对话人物列表加载。** 修正人物列表请求与数据读取，恢复组织图的人物展示。 PR：[【Fix】修复平行对话人物列表加载](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38)。

## 下周工作计划

以下为 10 月 26—30 日计划草稿，按 10 月 26—27 日已明确的开发范围整理，供本次周报审阅。

**AI4SS／DATGS**

1. **推进 AI4SS 新页面与已有接口接入。** 根据新页面梳理研究空间、项目、任务、对话与资源树的对应关系，复用现有研究和会话接口，开始前后端开发；先接通项目入口、任务对话、文件预览和历史恢复等基本流程。

2. **迁移无需 OSS 的文件交付流程。** 复用 DARPA 的文件身份与交付方式，调整 DATGS 的发布成功判定和交付记录，补齐交付卡片、文件预览、下载及刷新后的历史恢复。

3. **接入首批三个跨对话只读工具。** 实现 list_projects、list_threads、read_thread 的业务适配，明确项目范围、会话发现与权限检查，使助手能够读取同项目已有任务及成果上下文。

4. **推进 DARPA 异步子智能体能力迁移准备。** 对齐 DATGS 当前的运行额度、领域串行约束、取消传播和同步工具行为，明确消息存储、中间件及助手装配的接入位置，再推进相应实现。

## 编写依据与日期边界

本节供审稿使用，不放入公司周报正文。

- 格式沿用[本人既有周报偏好](../identity/tang-shaokun.md#工作输出偏好)和[上一份公司周报](https://lawftech.feishu.cn/wiki/LvhDwuJlFiifIxkfFUZcxY4lndb)：按项目分组，组内编号；每项先加粗说明动作，再写具体变化、结果或所解决的问题；PR 使用带链接的真实标题，并紧跟对应工作条目；一个 PR 涵盖多个事项时，在相关事项后分别引用。
- 正文按文档标题取 10 月 19—23 日；10 月 24 日两项变更列入“周末补充”。PR 清点覆盖北京时间 10 月 19 日 00:00 至 10 月 26 日 00:00，完整结果见下表。
- DATGS 重构在 10 月 26 日确认合入，因此本期只写推进情况，具体完成状态见[后端重构记录](datgs/backend-layout-refactor.md)。
- 评测数量为迁移、清理后保留的历史数据，没有写成上周新跑出的模型成绩。细节见[评测记录](darpa/agent/evaluation.md)。人物 65 轮咨询及 41 轮内容通过为 10 月 23 日固定版本回归，见[人物资料与咨询记录](darpa/agent/persona.md)。
- 引用、执行恢复及上下文依据分别见[引用记录](darpa/agent/citation-sources.md)、[异步消息记录](darpa/agent/async-messaging.md)、[执行失败修复](darpa/2026-10-22-benchmarking-execution-failure.md)、[上下文整理](darpa/agent/context-memory.md)。
- 资料和界面能力依据见[Agent 架构](darpa/agent/architecture.md)。PDF 数字限定于报告中的真实样本与受限网络，见[加载调研](../research/darpa/2026-10-22-file-loading-performance/调研报告.md)及[对照实验](../research/darpa/2026-10-22-file-loading-performance/PDF加载对照实验.md)。
- 环境发布依据见[测试部署记录](darpa/test-deployment-preflight.md)，AI4SS 上周工作依据见[10 月 22 日接手调研](../research/ai4ss/2026-10-22-handover/调研报告.md)。
- 下周计划依据[AI4SS 开发同步计划](datgs/ai4ss-development-plan.md)拟写。具体顺序和本周承诺范围尚待本人审阅；10 月 23 日已明确本期不开展模型评测，因此未续写旧周报的评测计划。

## 上周 PR 完整核对清单

2026-10-27 通过云效实时查询。范围为当前工作账号可见的公司组织，作者固定为本人账号 `686dcfacf9007d7e3360b41b`，查询全部状态；当前可见 10 个非归档仓库，归档仓库查询返回 0 个。作者查询按更新时间倒序返回 100 条，末条更新时间为 2026-08-25，已覆盖本次窗口；本窗口命中三个仓库。

| 仓库 | 10 月 19—23 日新建 | 10 月 24—25 日新建 | 整周合计 | 已合入 | 已关闭 |
| --- | ---: | ---: | ---: | ---: | ---: |
| DARPA 后端 | 27 | 0 | 27 | 25 | 2 |
| DARPA 前端 | 25 | 2 | 27 | 26 | 1 |
| DATGS 后端 | 2 | 0 | 2 | 2 | 0 |
| 合计 | 54 | 2 | 56 | 53 | 3 |

这 56 条均在整周窗口内创建，最后更新时间也在窗口内；本次未发现更早创建、在该窗口内更新的本人 PR。10 月 26 日新建的 DATGS 前后端 PR 归入本周。清单按 PR 条数统计；同一成果的重提、累计集成和撤销操作在下表说明，工作内容按实际事项归并。

关闭后重提的对应关系：工具失败反馈由PR：[【BugFix】工具失败反馈模型并保持 Agent 继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/44)交付，后端原轮次恢复由PR：[【BugFix】整合原轮次恢复与工具失败反馈](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/45)交付，前端继续入口由PR：[【BugFix】恢复对话停止后的继续入口与原轮次展示](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/22)交付。关闭条目保留在清单中，正文引用实际交付的 PR。

**DARPA 后端**

| 创建日期 | 状态 | PR | 对应周报事项与说明 |
| --- | --- | --- | --- |
| 10-19 | 已合入 | PR：[【Opt】统一主助手显示名称并整理模块待办](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/33) | DARPA第 23 项 |
| 10-20 | 已合入 | PR：[【BugFix】明确独立会话边界与项目澄清范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34) | DARPA第 27 项 |
| 10-20 | 已合入 | PR：[【BugFix】移除 Skill 摘要中的重复动作词](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/35) | DARPA第 24 项 |
| 10-20 | 已合入 | PR：[【BugFix】初始化文件工具的标准工作区](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/36) | DARPA第 22 项 |
| 10-20 | 已合入 | PR：[【Opt】调整 Agent 模型、思考强度与看图工具](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/37) | DARPA第 20 项 |
| 10-20 | 已合入 | PR：[【Opt】复用 SSE 事件校验器并启用 httptools，提高事件传输吞吐](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/38) | DARPA第 21 项 |
| 10-21 | 已关闭 | PR：[【BugFix】工具失败反馈模型并保持 Agent 继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39) | DARPA第 9 项；关闭后以新 PR 交付 |
| 10-21 | 已关闭 | PR：[【BugFix】从原轮次恢复 Agent 与同次停止的子任务](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40) | DARPA第 8 项；关闭后以新 PR 交付 |
| 10-21 | 已合入 | PR：[【Feat】整合资料预览、双语摘要与执行恢复](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41) | DARPA第 14 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Feat】整合图表导出、资料接口与执行恢复](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42) | DARPA第 17 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Refactor】整合工具对象、引用处理与评测接口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43) | DARPA第 1 项、DARPA第 2 项、DARPA第 3 项、DARPA第 4 项、DARPA第 13 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【BugFix】工具失败反馈模型并保持 Agent 继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/44) | DARPA第 9 项 |
| 10-21 | 已合入 | PR：[【BugFix】整合原轮次恢复与工具失败反馈](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/45) | DARPA第 8 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【BugFix】补齐资料正文入口并统一工作区文件定位](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/46) | DARPA第 13 项 |
| 10-22 | 已合入 | PR：[【BugFix】修复大图片检查点恢复并明确执行上限与失败状态](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/47) | DARPA第 10 项 |
| 10-22 | 已合入 | PR：[【Feat】工作区文档下载、图表检查与 Agent 恢复及上下文整理](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48) | DARPA第 17 项；含前置成果的累计集成 |
| 10-22 | 已合入 | PR：[【Opt】批量读取资料并复用文件预览，整合下载与上下文整理](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49) | 公共平台与开发环境第 4 项；整批合入后已撤销 |
| 10-22 | 已合入 | PR：[【Feat】上下文连续整理与双语隐藏摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/50) | DARPA第 11 项 |
| 10-22 | 已合入 | PR：[【Chore】撤销 develop 整批合并并恢复 main 发布范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/51) | 公共平台与开发环境第 4 项；撤销整批合并 |
| 10-22 | 已合入 | PR：[【Opt】优化资料批量加载与工作区文件读取](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/52) | DARPA第 18 项 |
| 10-22 | 已合入 | PR：[【Feat】支持文档导出、图片复用与图表题注（事后审阅）](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/53) | DARPA第 17 项 |
| 10-23 | 已合入 | PR：[【Feat】补全二十四位 DARPA 局长画像并迁入 Persona 应用](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/54) | DARPA第 5 项；历任人物阶段资料，最终可用名单为八人 |
| 10-23 | 已合入 | PR：[【Opt】按源版本复用 PDF 线性化预览，减少首页读取量](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/55) | DARPA第 19 项 |
| 10-23 | 已合入 | PR：[【Feat】明确模型 token 配置并动态计算输出上限](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/56) | DARPA第 12 项 |
| 10-23 | 已合入 | PR：[feat(persona): 注册八位组织图人物并保留历任会话](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/57) | DARPA第 6 项、DARPA第 7 项 |
| 10-23 | 已合入 | PR：[【Chore】统一后端独立工作树与 PR 交付规则](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/58) | 公共平台与开发环境第 3 项 |
| 10-23 | 已合入 | PR：[精简 benchmarking：清空主助手 Skill，仅保留研究者](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/59) | DARPA第 26 项 |

**DARPA 前端**

| 创建日期 | 状态 | PR | 对应周报事项与说明 |
| --- | --- | --- | --- |
| 10-19 | 已合入 | PR：[【Feat】完善 Agent 调试台历史筛选与会话归属](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/12) | DARPA第 23 项 |
| 10-20 | 已合入 | PR：[【BugFix】修复 Skill 工具状态的重复动作文案](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13) | DARPA第 24 项 |
| 10-20 | 已合入 | PR：[【BugFix】修复工具详情展开时阅读位置上移](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/14) | DARPA第 24 项 |
| 10-20 | 已合入 | PR：[【BugFix】修复 Agent 应用选择与工具折叠交互](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/15) | DARPA第 24 项 |
| 10-21 | 已关闭 | PR：[【BugFix】恢复对话停止后的继续入口与原轮次展示](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16) | DARPA第 8 项；关闭后以新 PR 交付 |
| 10-21 | 已合入 | PR：[【Opt】整合蓝队入口调整与对话停止继续](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17) | DARPA第 28 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Feat】整合原件阅读、双语摘要与前置会话功能](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18) | DARPA第 14 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Opt】整合对标界面与前置会话、资料阅读能力](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19) | DARPA第 16 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Feat】整合图表链接与会话、资料阅读界面](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20) | DARPA第 16 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【Refactor】整合工具对象、资料工作区与评测入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21) | DARPA第 1 项、DARPA第 4 项、DARPA第 13 项、DARPA第 15 项；含前置成果的累计集成 |
| 10-21 | 已合入 | PR：[【BugFix】恢复对话停止后的继续入口与原轮次展示](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/22) | DARPA第 8 项 |
| 10-21 | 已合入 | PR：[【Opt】完善智能体资料展示与工作区交互](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/23) | DARPA第 16 项 |
| 10-22 | 已合入 | PR：[【BugFix】统一工具失败提示与文件阅读链接颜色](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/24) | DARPA第 9 项 |
| 10-22 | 已合入 | PR：[【Opt】移除 benchmarking 对话输入框的联网按钮](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/25) | DARPA第 28 项 |
| 10-22 | 已合入 | PR：[【Opt】调整对标镜鉴单层顶栏并补充返回蓝队入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/26) | DARPA第 28 项 |
| 10-22 | 已合入 | PR：[【BugFix】展示会话失败原因并支持继续执行](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/27) | DARPA第 10 项 |
| 10-22 | 已合入 | PR：[【Opt】优化资料与文件读取，整合文档下载及人物研究资料](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/28) | 公共平台与开发环境第 4 项；整批合入后已撤销 |
| 10-22 | 已合入 | PR：[【Chore】撤销 develop 整批合并并恢复 main 发布范围](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/29) | 公共平台与开发环境第 4 项；撤销整批合并 |
| 10-22 | 已合入 | PR：[【Opt】优化资料卡片加载与工作区文件预览](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/30) | DARPA第 18 项 |
| 10-22 | 已合入 | PR：[【Feat】支持工作区多格式下载与引用选择（事后审阅）](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/31) | DARPA第 17 项 |
| 10-23 | 已合入 | PR：[【Chore】补充二十四位局长人格研究与验收记录](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/32) | DARPA第 5 项；历任人物阶段资料，最终可用名单为八人 |
| 10-23 | 已合入 | PR：[【Opt】读取线性化 PDF 预览并修复文件更新后的任务取消](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/33) | DARPA第 19 项 |
| 10-23 | 已合入 | PR：[feat(persona): 展示八位组织图人物并保留归档历史入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/34) | DARPA第 6 项、DARPA第 7 项 |
| 10-23 | 已合入 | PR：[【Chore】统一独立工作树开发、测试与 PR 交付规则](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/35) | 公共平台与开发环境第 3 项 |
| 10-23 | 已合入 | PR：[修复附件上传失败时错误提示缺失](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/36) | DARPA第 25 项 |
| 10-24 | 已合入 | PR：[【Opt】调整平行对话组织图并暂时仅开放局长对话](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37) | 周末补充第 1 项 |
| 10-24 | 已合入 | PR：[【Fix】修复平行对话人物列表加载](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38) | 周末补充第 2 项 |

**DATGS 后端**

| 创建日期 | 状态 | PR | 对应周报事项与说明 |
| --- | --- | --- | --- |
| 10-22 | 已合入 | PR：[【Feat】南网上下文连续整理与双语摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/908) | DATGS／南网第 1 项 |
| 10-22 | 已合入 | PR：[【Feat】共享上下文连续整理与双语摘要](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/909) | DATGS／南网第 1 项 |
