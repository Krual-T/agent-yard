---
type: Note
title: 2026-11-25 复盘准备：五折结果、交付理解与内存故障
description: 接续分割五折及重度增强的取舍、开发说明的本人反馈与DATGS恢复，记录旧订阅回收和远程Worker的实际边界，保存待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: '2026-11-25T23:36:22+08:00'
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a21354-77a5-7f31-b5f2-c003107c2184
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/24/days/review.md
    author: agent:jarvis
  - id: catch-up
    resource: /episodic/2026/11/24/days/daily-weekly-catch-up.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: fivefold
    resource: /episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md
    author: agent:jarvis
  - id: copy-paste
    resource: /episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md
    author: agent:jarvis
  - id: fixed-prediction-rescoring
    resource: /episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md
    author: agent:jarvis
  - id: annotation-version-state
    resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
    author: agent:jarvis
  - id: communication-feedback
    resource: /semantic/entities/you.md
    author: agent:jarvis
  - id: development-handoffs
    resource: /semantic/concepts/agents/human-collaboration/development-handoffs.md
    author: agent:jarvis
  - id: construction-priority
    resource: /semantic/entities/projects/datgs/knowledge-base-v2.md
    author: agent:jarvis
  - id: construction-chain
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
    author: agent:jarvis
  - id: wiki-recovery
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md
    author: agent:jarvis
  - id: parsing-delivery
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md
    author: agent:jarvis
  - id: host-memory-and-subscriptions
    resource: /semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md
    author: agent:jarvis
  - id: remote-agent-local-execution
    resource: /semantic/concepts/ideas/remote-agent-local-execution.md
    author: agent:jarvis
  - id: file-browser-feedback
    resource: /semantic/entities/projects/codex-yard/ui-parity-items.md
    author: agent:jarvis
  - id: diagnosis-principle
    resource: /archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md
    author: agent:jarvis
  - id: experiment-navigation
    resource: /semantic/entities/projects/cyanobacteria/experiments/catalog.md
    author: agent:jarvis
  - id: notes-location-snapshot
    resource: git://lifekernel/0e58c8a5754c99428174ca60ab1e4bff8501f6c0/wiki/
    author: project:lifekernel
---

# 2026-11-25 复盘准备

回看窗口为北京时间 **2026-11-24 23:30至2026-11-25 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。材料在窗口闭合后准备，实际阅读范围为 **selected**。本页保存初步分析与接续位置，尚无本轮复盘补充或收尾。下文“你”指汤少坤；实验、实现和部署按来源归给执行助手，判断与建议归于Jarvis。

今天最值得接着理解的变化有三项：分割有了更完整的跨日期比较，重度增强也测出了具体代价；你把“读懂交付”的要求细化到了用词、数据示例和运行参数；反复断连则追到了资源保留与服务共用的具体机制。**Jarvis的初步判断：你在更明确地要求助手交出作判断所需的依据。接下来要观察，这些依据能否在交付时主动出现，让你少一次追问和纠正。** 今天仍有本人继续追问后才修正的诊断与验收，记录会保留这些经过。

## 分割：看清跨日期表现，也看清重度增强的代价

[24日草稿](/episodic/2026/11/24/days/review.md)停在185张人标的129／56日期留出，SORD验证mIoU为38.79%。本窗口内，助手完成同一冻结快照的整日期五折：16个日期按组划分，每折另留内部验证选模，185张各做一次外层测试。三组共15次训练，均用DeepLabV3+／MiT-B3、batch32、seed42、各40轮；正式运行约2小时23分钟，25日02:19汇总。MAP解码下，CE／SORD／EMD²的mIoU折均值为 **29.66%／30.06%／28.39%**；SORD训练集整图均值为67.77%，外层测试为30.06%，差37.71个百分点。[五折条件、完整指标与拟合诊断](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md)

**Jarvis的判断：当前研究优先要解释跨日期差距，并确定中重度错误的实际代价。** SORD比CE的mIoU折均值高0.40个百分点，这个幅度应连同日期间波动理解。前次38.79%用于单次划分的验证选模，本次训练规模和日期组合改变，外层测试承担另一个评价用途。后续训练配方与标签判级的影响仍需分别检验。

你随后要求统计重度日期，把重度区域复制到其他图训练，并追加随机丢弃、柔化边缘、大角度旋转与预览。冻结快照中11个日期、50张图含重度，两个日期贡献87.52%的重度像素。助手保持原五折和SORD配方，供体限定为当前折其他训练日期；在单张A100 80GB上，以物理batch32、梯度累积1、16-mixed精度完成五次40轮，正式用时37分03秒。[Copy-Paste规则、真实预览与运行条件](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md)

| 同一五折的MAP结果 | 原SORD | 加重度Copy-Paste |
| --- | ---: | ---: |
| 重度Recall折均值，即真实重度被找回的比例 | 40.03% | 51.26% |
| 五级mIoU折均值，即各级区域重叠质量的平均 | 30.06% | 28.92% |
| 185张合并后的重度Precision，即预测重度中判对的比例 | 61.52% | 63.67% |

重度的召回与精度都改善，整体代价主要落在0级和2级，合并IoU分别下降5.47、2.58个百分点；跨日期拟合差距仍在。Jarvis当前建议保留原SORD为基线，增强模型作为候选，尚无本人采纳这一建议的记录。增加重度曝光已经有实测结果，真实采集日期仍是原来的11个；旋转、丢弃、羽化等组件的各自作用尚未拆开。同一组外层日期已用于后续增强比较，继续迭代时需保留这段使用历史；新的独立泛化结论还需要未参与选择的日期。

分类也补了一次有用的核对：你指定忽略五张图后，助手查清五张都不在710张验证来源中，排除对验证分数影响为0；本轮固定已有权重与预测。按当天v1.1.3标签，原图NIMA的Macro-F1为92.2613%；同一组退化场景、同组三位专家中，直连与G3改选分别为82.9320%、82.9422%。两条路由差0.0103个百分点，原图单模型和场景变体各自解释。[重评分及分开比较的原因](/episodic/2026/11/25/experiments/cyanobacteria-classification-ignore-five.md)

晚间你决定把最新人标接续为v1.1.4，旧版保留入口并标记弃用、说明用途和来源。22:03已上线，继承383张本轮人工保存；本次接续沿用v1.1.2训练的NIMA第19轮预测。**这项选择保留了继续修订与回查旧实验的条件。** 新标签、重评分和新训练各自保存发生时的版本，后续成绩仍需说明权重和计分标签。[版本来源与发布记录](/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md)

## 接手开发：你把理解障碍说得更具体了

11月4日复盘已认可由Jarvis先讲通一个实际任务的完整流程，24日接手DATGS知识构建时，你仍需追问内部过程。今天你明确说，自己能理解大部分概念，术语名称不容易记住；又指出自造词和连续指代造成严重理解困扰，最终回复常漏掉实际操作细节，并举了训练batch未主动汇报、A100上batch4过于保守的例子。这里记录的是你的反馈及其所指历史案例，不把它们写成本日新运行参数。[本人陈述与原会话](/semantic/entities/you.md#技术学习与协作画像)、[工作输出反馈](/semantic/entities/you.md#工作输出偏好)

你认可了实验说明示例，开发说明继续讨论；随后要求分别保存两种场景案例，并补充具体教学假数据、流程图、每项改动的问题与处理，以及实质方案偏离时的请示边界。助手已将案例接入表达风格Skill，团队交接研究保留在[调研页](/semantic/concepts/agents/human-collaboration/development-handoffs.md)。这些要求已经明确，下一次真实交付能否减少重复追问，继续看自然反馈。

**Jarvis的理解：要传递的是你作判断需要的因果关系和实际条件。** 以今天DATGS为例，开题PDF已完成解析，失败发生在Wiki第3批：连续三次输出未通过校验；字段错误的位置已被程序保存，却因重试反馈只读取另一属性，没有传回模型。批次耗尽后进入“部分完成”，自动领取又不接续这个状态。你手动重试时复用了其余成功批次和共享摘要，沿同一解析版本恢复，没有重做OCR。[故障时间线与反馈遗漏机制](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md)

助手当晚接入严格JSON Schema，也就是约束输出字段及类型的结构要求；保留本地校验和证据支持检查，补齐具体字段反馈，增加最多三轮恢复，第1、2轮分别最早30秒、120秒后再领取。真实故障批次的隔离回放及诊断回读已完成，后端PR1127、前端PR1463已按你授权合入develop；**截至本日21:19记录，开发服务尚未更新到合入版。** 业务自动恢复效果继续等部署后的原条件验证。[修复与验证](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md#修复与验证)、[合入和运行状态](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#当前-pr-与-rebase2026-11-25)

这条恢复补强了接手构建的可靠性。你与陈泽24日确定的社科skill、抽取质量、摘要职责和格式核查继续保留原分工；当前材料尚未给出真实社科长文的质量验收，也未给出profile后段截取的修正结果。下一次构建交付仍适合围绕一篇真实资料，检查尾章的带条件论断、多重定义和冲突能否进入可追溯产物。[分工](/semantic/entities/projects/datgs/knowledge-base-v2.md#当前分工与优先级2026-11-24)、[长文输入边界](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)

## 反复断连：诊断在实际回收复查后得到修正

你反馈小新反复连不上ThinkPad的Yard和SSH。系统记录给出的链条是：约7.4 GiB物理内存与2 GiB swap承受常驻工具及构建高峰，发生内存耗尽；业务进程与SSH共用资源组，组内OOM又触发SSH停止和重启。页面空闲订阅缺少释放路径，抬高了常驻占用。助手按原版策略加入最多10个普通空闲候选、3小时超时和活跃任务保护，并在20:43部署。[故障传播与修复条件](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md)

你继续追问后，21:11复查仍有42个加载会话，其中38个为空闲子智能体。进一步发现8766旧验证实例虽然没有页面用户，仍通过现存连接订阅正式后端，阻止这些会话回收。你明确要求关闭旧实例后，21:32加载总数 **42→4**，空闲子会话 **38→0**，共享后端和磁盘历史保留。最初把主要驻留归到页面切换，遗漏了这个订阅者；实际连接与释放后的数量使诊断得到修正。[旧连接取证与回收结果](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md#2129-关闭旧验证实例38-个空闲子会话已回收)

**Jarvis的判断：这次验证说明，后续验收要同时看触发条件和实际结果。** 页面修复上线后，再查真实会话是否释放，才能发现旧验证连接仍在起作用。文件浏览器当天也经历相似修正：首轮宽桌面与手机检查遗漏了399px桌面文件面板，你提供截图后，才补齐原版图标、路径、选中颜色与窄面板布局。两件事都提醒交付者先覆盖本人实际遇到的条件。[Item45补查](/semantic/entities/projects/codex-yard/ui-parity-items.md#item-45文件树正文布局与视觉细节)

本日构建还产生一次实际代价：20:33即使单项构建设了1800M上限，上层systemd-oomd仍结束用户会话，桌面退出。用户服务与RustFS随后恢复，21:40记录中桌面仍需本人重新登录；本轮未取得后续登录状态。完整重构建放到已验证外部环境、业务与SSH资源隔离、swap及STUN调整仍按原页的建议和授权边界处理，长期连接稳定性待观察。[事故与恢复](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md#部署构建触发的用户会话退出)

你也提出把Agent进程移到小新，命令、项目与历史留在ThinkPad。隔离小试已验证跨机命令、两轮历史恢复及ThinkPad原生读取；项目区入口和自动调度尚未接入，正式会话配置未切换。**远程Worker会移走Agent进程，本机仍承接构建、浏览器和RustFS，内存收益需要在相同任务负载下测量。** 这与当天释放空闲订阅分别处理不同占用来源。[本人边界与试验记录](/semantic/concepts/ideas/remote-agent-local-execution.md)

## 既有改进的后续与待聊位置

| 此前已认可的方向 | 本日证据与接续验证 |
| --- | --- |
| 交付者先讲通完整任务，减少本人自行拼接 | 今天的明确反馈将要求细化为已有名称、具体数据、流程与实际参数，实验案例已认可。Jarvis下一次开发交付按新案例说明原问题、实现、取舍和运行状态，观察相同连接关系是否仍需重复解释。[4日约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |
| 追到具体机制，并在原条件下验证处理 | DATGS追到字段反馈与任务领取；Yard继续追到实际持有订阅的旧连接，取到释放结果。两条都有本人追问触发，主动完成诊断的效果继续待验证。[22日批准的原则](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则) |
| 用操作、等待和返工合计用时评价标注改进 | 本日有预标实验、分类复核和版本入口改进，仍缺可比的逐图总用时。Jarvis在下一次自然使用反馈中接续，不据模型指标代写省时效果。 |

本轮建议聚焦两项，尚未记录为本人新承诺：下一次模型选择先明确重度漏检与总体修订代价的优先级，再沿冻结条件比较；下一次知识构建交付用真实资料核对内容质量，并明确合入版与运行版。责任仍由相应任务执行者承担，具体实验或部署沿当时授权推进。

**接续位置：** 优先聊今天的交付示例是否让你更容易判断“改了哪里、为何这样改、接下来能用什么”，再连接分割中需要优先减少的错误。尚缺的是具体交付后的理解效果、人工修订成本和本人的体验。凌晨那次日周合看的ReID协作话题仍在[原页](/episodic/2026/11/24/days/daily-weekly-catch-up.md#从这里接着聊)等待，不因今天准备材料而收尾；本窗口未取得新的生活、精力与感受陈述。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`。Wiki候选通过目标窗口内的页面更新路径定位，采用正文中的事件日期；定位时HEAD为 `0e58c8a5754c99428174ca60ab1e4bff8501f6c0`，不把后来写下的历史事件归为今天。

- 完整阅读24日草稿与日周合看，读取4日已认可改进及Jarvis诊断原则相关段落，沿用原判断的助手归因；凌晨合看本身在本窗口，所回顾的经历仍按原日期解释。
- 完整阅读分割、分类入口，185张五折、重度Copy-Paste、五图排除重评分、版本状态和实验总表。指标取自已有实验记录，本轮未重训或重新评分。
- 阅读DATGS知识库v2入口、11月24日构建链与长文边界、25日故障恢复全文、解析交付中的本日合入及运行状态；解析设计其他章节未重新通读。
- 完整阅读ThinkPad连接故障、远程Agent灵感、个人画像及开发交接研究；Yard对齐表读取当前总表与Item45，其他项目正文仅作为目录线索。

本轮浏览全库 **1,096篇Markdown** 的目录分布、篇幅及相关页面状态。大型协议参考、历史调查和判断记录按独立回看用途保留；其他任务已暂存的DATGS写作记录、旧周判断记录及Jarvis指令修改保持原样。

**本日整理：** [实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)补上日期五折、重度Copy-Paste及五图排除重评分三个缺失入口，保留原图／场景、标签／权重和折均值／合并统计的条件，并连接v1.1.4版本接续；[分割入口](/semantic/entities/projects/cyanobacteria/segmentation.md#五级水面分割)将156张实验中已过时的“下一步留出验证”改为已完成实验的接续。详细数据仍各由原实验页维护。

本轮未回查原始Codex线程、飞书工作活动或PR差异，未实时查询实验机、标注网站、DATGS或Yard业务。外部结果按本日Wiki记录的时间解释；社科构建质量、profile后段覆盖、实际省时、远程Worker资源收益及长期连接稳定性均保留具体缺口。阅读范围为selected，不声明完成全来源采集。S3保存本页指针、待聊状态与幂等通知回执，后续在同页继续。
