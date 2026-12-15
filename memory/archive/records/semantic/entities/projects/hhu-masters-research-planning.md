---
type: Note
title: "河海硕士学业与蓝藻项目规划"
description: "11月23日修订Word的独立评审入口；已整理零上下文实验资料，明确数据快照、权重、训练与评分条件及未完成事项"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:35:48+08:00"
sources:
  - id: thesis-title-confirmation-20261210
    resource: conversation://lifekernel/2026-12-10-cyanobacteria-thesis-title-confirmation
    author: human:tang-shaokun
    title: 本人说明已与导师敲定无人机图像分割方向的毕设题目
  - id: proposal-title-confirmation-20261206
    resource: conversation://codex/01a24a51-7379-7033-bf34-f2efebd60124
    author: human:tang-shaokun
    title: 本人于12月6日确认开题题目，并明确开场从实际监测需求引出分割和分类
  - id: advisor-recording-ingested-20261203
    resource: /semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md
    title: 12月2日本人与导师的开题及项目交付沟通，含问题方法验证的汇报建议和签字安排，日期由本人确认
  - id: proposal-title-direction-20261202
    resource: conversation://lifekernel/2026-12-02-cyanobacteria-thesis-title
    author: human:tang-shaokun
    title: 本人确认原开题题名，要求按面向xxx的图像识别方法研究重拟，并回查导则对严重程度与局部覆盖程度的用词
  - id: proposal-revised-word-experiment-review-20261123
    resource: conversation://codex/01a20759-9721-7101-84a4-83603108b6cd
    author: human:tang-shaokun
    title: 本人提交修改后的开题Word，要求结合已经完成的内容独立判断实验设计是否过于简洁，避免迎合
  - resource: ../../projects/agents-workbench/.local/uploads/pick-dwf8cT/专业学位研究生论文计划及开题报告书-reviewing.docx
    title: 本轮本人提供的修订版开题报告Word；仅作为评审来源，原件未修改
  - id: proposal-route-stage-and-terms-feedback-20261123
    resource: conversation://codex/01a203cb-3d64-7260-aeed-970a9ecc52a4
    author: human:tang-shaokun
    title: 本人要求图4-1左侧区分训练与推理阶段，图4-2改用水域局部覆盖程度与等级边界不确定性；随后明确只需展示图片，不插入Word
  - id: proposal-chapter-language-optimization-20261122
    resource: conversation://codex/01a203cb-3d64-7260-aeed-970a9ecc52a4
    author: human:tang-shaokun
    title: 本人逐节提出19项文字修改，并要求改后通读全文检查防御性表述、AI味与过度行业黑话，使水利环境遥感背景的评委易于理解
  - id: proposal-progress-schedule-table-request-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求最后撰写第5章预计工作量及进度安排，参考所给2026.10至2028.06六个时间段，以时间安排和主要工作内容两列表格呈现
  - id: proposal-chapters-three-four-scope-and-font-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求图中文字使用微软雅黑，并指出第3与第4章过于强调细节、纳入过多近期讨论内容
  - id: proposal-chapter-four-request-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求第4章下设工作计划技术路线实验方案预期结果，技术路线按两个工作点设三级标题，各配黑白图，图内无标题及角注小字
  - id: proposal-chapter-three-five-point-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求第3章分列创新、结合有序专家与风险选模、覆盖常规及复合退化、明确折外监督并深化跨日期泛化及稀缺重度样本难点
  - id: proposal-research-concept-and-key-problems-request-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求续写第3章研究设想拟创新之处及拟解决的重点问题，下设3.1研究设想和3.2重点问题
  - id: proposal-two-work-items-and-plain-language-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求2.2按两个研究工作点分列，并指出第2章表述晦涩、黑话过多
  - id: proposal-significance-and-level-four-point-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求第2章分列理论方法与应用价值、应用范围保持湖库、预期水平用核心指标和实用原型定位并移除实验计划写法
  - id: proposal-significance-and-expected-level-request-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求开始第2章课题的意义价值及可能达到的水平，下设2.1实际应用或理论意义价值与2.2可能达到的水平
  - id: proposal-chapter-one-outline-reorganization-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求合并为第1章选题目的与依据及国内外研究动态，下设1.1与1.2，最多三级标题并去掉末尾现有研究评述
  - id: proposal-single-file-and-chapter-two-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人要求全文在同一文件维护，并提出补复原路线、扩充文献、接顺过渡、陈述研究缺口及提炼评述五点修改
  - id: chapter-two-user-revision-and-style-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人提供其他Agent修改的第一章，要求比较叙事方向、保留此前Jarvis文风，并开始第二章国内外研究现状
  - id: chapter-one-applied-closing-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人建议删除第一章末尾对题目用词的解释，参考实际需求、拟研究工作及业务支撑的方式收束
  - id: chapter-one-selection-rationale-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人认为第一章不应引用论文，原稿过于像研究现状，要求调整章节分工
  - id: chapter-one-label-noise-feedback-20261122
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人明确第一章不用写Kappa，只需表达程度标注容易有误，F1评价也可能受参考标签偏差影响
  - id: chapter-one-introduction-narrative-20261121
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人对整体叙事不满意，要求实际下载蓝藻论文精读Introduction，先写清第一章的任务、现状、两类挑战与研究内容
  - id: proposal-background-and-citation-style-20261121
    resource: conversation://codex/01a1fde2-fe59-7e93-addf-7ba3a37452b7
    author: human:tang-shaokun
    title: 本人要求背景简要提及水利监测需求且该处无需引用，全文引用格式符合GB/T 7714—2025
  - id: proposal-visual-perception-two-work-items-20261121
    resource: conversation://codex/01a1fde2-fe59-7e93-addf-7ba3a37452b7
    author: human:tang-shaokun
    title: 本人要求题目覆盖分类与分割，按MAE和响应监测需求的水华分级两项工作沿原要求重写Markdown开题
  - id: proposal-title-uav-remote-sensing-20261121
    resource: conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce
    author: human:tang-shaokun
    title: 本人倾向使用无人机遥感影像表述数据来源，并询问总题目如何拟定
  - id: proposal-rewrite-and-ordinal-classification-20261120
    resource: conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce
    author: human:tang-shaokun
    title: 本人要求开始重写开题，并询问第二点能否加入有序分类，要求调查无人机RGB先例
  - id: ordinal-second-contribution-discussion-20261120
    resource: conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce
    author: human:tang-shaokun
    title: 本人提出程度标注回应水利部新行标，第二点应讨论有序分割的蓝藻应用，并要求核查分类和分割先例
  - id: proposal-markdown-request-20261120
    resource: conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce
    author: human:tang-shaokun
    title: 本人要求参考师兄主体大纲，撰写七部分开题报告与参考文献，先以Markdown交付
  - id: classification-mae-writing-scope-20261120
    resource: conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce
    author: human:tang-shaokun
    title: 本人认为MAE在分类任务上的表现不佳，打算本次写作不写这一部分，并要求梳理此前两项工作
  - id: thesis-scope-and-report-target-20261114
    resource: conversation://codex/01a1d764-a9dc-73f1-85a1-e06f015b41a5
    author: human:tang-shaokun
    title: 本人明确开题时间、两条研究主线与写作边界，并反馈题目过于具体、直白且限制较大
  - id: second-module-one-page-goal-20261108
    resource: conversation://codex/01a1b3bc-5197-7d40-b55a-a86b6156ae30
    author: human:tang-shaokun
  - id: architecture-preference-weekly-review-20261107
    resource: conversation://codex/01a1b3bc-5197-7d40-b55a-a86b6156ae30
    author: human:tang-shaokun
  - id: problem-driven-selection-review-20261106
    resource: conversation://codex/01a1affd-09c3-7821-a921-0fe96cb1109c
    author: human:tang-shaokun
  - id: segmentation-problem-first-20261105
    resource: conversation://lifekernel/2026-11-05-cyanobacteria-segmentation-problem-first
    author: human:tang-shaokun
  - id: second-module-ideas-and-proposal-month-20261103
    resource: conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11
    author: human:tang-shaokun
  - id: second-contribution-exploration-start-20261018
    resource: conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab
    author: human:tang-shaokun
  - id: advisor-mae-and-second-contribution-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: graduation-innovation-next-step-20261013
    resource: conversation://codex/01a132e6-d3c8-7170-9300-6e42ae85624d
    author: human:tang-shaokun
  - id: proposal-deadline-and-short-term-research-plan
    resource: conversation://lifekernel/2026-08-27-proposal-planning
    author: human:tang-shaokun
  - id: later-thesis-milestones
    resource: conversation://lifekernel/2026-08-27-thesis-milestones
    author: human:tang-shaokun
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
---

# 河海硕士学业与蓝藻项目规划

## 当前阶段

**2026-12-10，本人确认与导师敲定毕设题目为《面向蓝藻水华表观严重程度监测的无人机图像分割方法研究》，并明确毕设不再做整图分类。** [本人确认](conversation://lifekernel/2026-12-10-cyanobacteria-thesis-title-confirmation) 当轮提供的最新 Word 仍沿用分类与分割并列的旧范围，本人要求先盘点正文、文献与路线图如何修改。

2026-12-06，本人此前确认的开题题目为《面向蓝藻水华表观严重程度监测的图像识别方法研究》。[本人确认](conversation://codex/01a24a51-7379-7033-bf34-f2efebd60124)

同日，本人明确开题答辩从[太湖蓝藻水华监测合作项目](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)的实际应用需求讲起，说明为什么需要监测水华表观严重程度，再参照水利行业技术导则征求意见稿，引出分级分割和整图分类两项任务。口播省去项目全称和术语出处的单独说明。稿件及相关条款见[公开行标核读](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#公开行标提供的任务依据)。

2026-12-02，本人说明原题为《基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究》，提出改用《面向xxx的图像识别方法研究》的形式，并回查《蓝藻水华图像智能识别监测技术导则（征求意见稿）》对严重程度和局部覆盖程度的用词。导则原文术语及归档版本见[公开行标核读](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#公开行标提供的任务依据)。

2026-12-03接收[12月2日本人与导师的录音纪要](/semantic/entities/projects/cyanobacteria/delivery/proposal-and-delivery-meeting.md)，补齐题目收窄、“问题—方法—验证”的PPT组织、分类与分割关系，以及校外导师签字和盖章等建议与安排。本人已确认会议发生于12月2日；报告中填写的11月25日13:00—17:00与正式开题通知分别保留，具体开题日期、楼名和评议小组仍待核实。完整行动项和原录音在纪要中维护。

**2026-11-23，本人提交修改后的[《专业学位研究生论文计划及开题报告书-reviewing.docx》](../../projects/agents-workbench/.local/uploads/pick-dwf8cT/专业学位研究生论文计划及开题报告书-reviewing.docx)，要求结合已经完成的实验，独立判断实验设计是否过于简洁，并明确要求避免迎合。** 本轮评审以该附件为准。附件保留两项研究及4.3的四部分实验方案，已包含按日期或航次划分、场景选模对照、有序方法对照、消融、四组组合验证和效率评价；此处登记评审来源，不表示具体方法及后续实验已获批准。[本人本轮要求](conversation://codex/01a20759-9721-7101-84a4-83603108b6cd)

本人随后要求整理一份无历史上下文也能理解的实验资料，交给另一位Agent独立评审，特别强调数据集版本、权重版本、实验条件清晰无歧义，避免自造术语。交接文档为[《实验上下文：2026年11月23日》](/semantic/entities/projects/cyanobacteria/thesis/%E5%AE%9E%E9%AA%8C%E4%B8%8A%E4%B8%8B%E6%96%87-20261123.md)，按日期快照保留研究目标、分类与分割版本、权重初始化与选模、已有对照及失败结果、统计单位、待核实项和修订Word相关原文。文档依据既有记录及两台实验主机的只读核对整理，待本人及独立评审者审阅；未启动新实验或联系第三方。

**2026-11-22，本人将当前大纲调整为“1 选题目的与依据及国内外研究动态”，下设“1.1 选题目的与依据”和“1.2 国内外研究动态”。** 标题最多三级，删除原“现有研究评述”整节，末尾无需另做汇总。1.2保留水华图像识别、复杂成像鲁棒感知与自适应计算、水华程度识别与有序学习三个三级标题，原更深层标题并入自然段。当前仍统一维护[《开题报告.md》](../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/开题报告.md)，1.1保留本人提供的五段选题依据，1.2研究动态约3700个汉字、33篇参考文献。[本人本轮要求](conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739)

同日随后，本人要求撰写“2 课题的意义、价值及可能达到的水平”，下设2.1意义价值与2.2可能达到的水平。此前要求将理论与方法意义、实际应用价值分列，应用范围保持湖库监测，并以核心指标和批量处理能力表达预期水平。后续反馈进一步明确：2.2按自适应视觉感知、有序分级两个研究工作点组织；第2章应直接说明研究的意义、能力和用途，减少晦涩表述与抽象术语堆叠。助手已将第2章改为约800字，批量处理能力并入第一项，整图与局部分级、覆盖度输出及配套数据并入第二项，保留必要指标，修订稿待本人审阅。

本人随后要求撰写第3章，并在最新五点反馈中将结构调整为“3.1 本人对此课题开展研究的设想”“3.2 拟创新之处”“3.3 拟解决的重点问题”。要求将有序分级用于场景专家训练，并以有序误差与严重误判代价构造选择监督，明确常规成像的模型覆盖及复合退化下的折外性能监督；创新点应落在具体目标设计，重点问题部分应深入讨论跨日期泛化、重度样本稀缺及非对称误判代价。此前仅设3.1与3.2的结构已被本轮要求替代。

本人随后要求续写“4 工作计划、技术路线、实验方案与预期结果”，下设4.1—4.4，4.2按两个工作点设三级标题，各配一张初步技术路线图。图形仅用黑白，图内不放标题及角落说明小字，图名放在题注中；后续明确要求图中文字使用微软雅黑。

**本人最新反馈指出，第3、4章过于强调细节，纳入过多近期讨论内容。** 助手据此将第3章收紧为约1000字，保留研究设想、两项创新和核心难点；第4章约1700字，说明阶段安排、两条总体路线及主要对照、消融与综合评价。两项研究仍以有序专家训练及按实际识别表现选择模型相衔接，删去对损失公式、专家重训排序变化、细分代价项和运行测量流程等的详细说明。两张路线图同步简化，使用黑白线条及微软雅黑。上述为开题候选稿，待本人审阅；后续写作保持研究问题与总体方法的层次，具体实验执行细节留到实施时展开。

本人最后要求以两列表格撰写“5 预计工作量及进度安排”。助手沿用示例的2026.10—2028.06六个时间段，将工作内容替换为本课题的数据与基线准备、有序分级、自适应视觉感知、联合验证与论文答辩，研究顺序与4.1阶段计划一致。上述为报告拟议进度，具体培养节点的确认状态仍见下方专节。

当前第1—5章及33条文献在同一文件维护。此前补齐第5章的版本已归档，归档入口见[文献与产物记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。两张黑白微软雅黑图的PNG/SVG及绘图源文件在报告的`figures/`目录维护。11月23日按本人反馈，图4-1左侧用大括号标出“训练阶段”和“推理阶段”；图4-2改用“水域局部覆盖程度”和“结合程度顺序与等级边界不确定性”。本人随后明确本轮只需直接展示两张图片，不插入Word；已撤回对Word的插图替换。[本轮图示反馈](conversation://codex/01a203cb-3d64-7260-aeed-970a9ecc52a4)

**同日随后，本人要求逐节优化全文语言，重点处理1.1的抽象名词、1.2.2的生僻直译词和4.2的算法术语堆叠。** 写作面向水利、环境或遥感背景的评委，采用第2、3章较平实的语感，用具体动作解释方法，并在图像块（token）、折外验证、标签分布和软标签等术语出现时补足含义。本人随后补充，修改后须通读全文，检查防御性表述、AI味及过度行业黑话。助手先落实19项修改，再通读并进行第二轮改写：精简重复的抽象总结，将笼统适用性声明改为具体条件与评价动作，把“选择监督”“空间结果”等改为训练目标、区域识别和边界定位等明确表述。保留有实际作用的方法限制；五章结构、两处图示引用、第5章时间表及33条文献与修改前一致。当前本地润色稿待本人审阅，前述归档对应润色前的版本。[本人逐节修改与通读要求](conversation://codex/01a203cb-3d64-7260-aeed-970a9ecc52a4)

同日此前，本人认可原第二章围绕业务痛点组织的方向，尤其是增强可能改变表观程度标签含义、空间有序惩罚可能损伤厚重水华与清水突变边界两点评述；要求补充图像复原与去反光路线、扩充直接相关及近年文献、接顺过渡、以陈述句界定研究缺口。此前据此形成约4200字、33篇文献的版本，本轮按最新大纲合并并删除末尾评述。文风继续采用Jarvis较平实的表达；题目仍建议“基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究”，尚未确认。方法机制与适用范围由[核验记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#11月22日研究动态的组织与核验)维护。11月22日旧分章稿及11月21日完整稿均按历史版本理解。

本轮第一章的叙事依据为本人提供的其他Agent修订稿：监测需求与整图、像素任务之后，依次说明复杂成像下的识别能力与计算资源约束，以及程度分级中的跨级误判和邻级边界模糊，再引出两项研究。本人认为其叙事方向较合适，同时更偏好此前Jarvis的文风；以上作为写作要求保存，具体文献事实另行核查。

同日此前，本人明确第一章不应引用论文，逐篇文献和方法比较归入第二章；Kappa只是顺带提及，正文无需写入；结尾参考实际需求、拟研究工作和业务支撑收束。此前[约1700字、9段的助手第一章候选](../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/20261121/第一章-选题依据-重写稿.md)作为历史版本保留。11月21日晚下载的五篇蓝藻全文及Introduction阅读依据继续保存于[精读记录](/semantic/entities/projects/cyanobacteria/thesis/introduction-reading.md)。

**2026-11-21，本人要求按最新两个工作点重写完整开题，继续交付Markdown。** 第一项按MAE用于分类和分割组织研究，题目需要以视觉方向概括，保留分类MAE后续采用与否的空间；第二项回应前一日讨论的水利方面监测要求，研究水华程度分级。本人说明分类MAE未来是否采用仍有不确定性，最终收益和写作比重由后续研究确定。[本轮要求](conversation://codex/01a1fde2-fe59-7e93-addf-7ba3a37452b7)

此前完整稿为[11月21日开题报告](../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/20261121/开题报告.md)，保留七部分正文、技术路线、实验方案、进度安排及35条参考文献。助手建议题目为“基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究”，尚待本人和导师审阅；MAE分类与分割分别设专家和路由，有序分级分别定义整图与像素标签。题名、具体方法、12个月及42人周均为拟议内容。[要求恢复与改写说明](../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/20261121/写作说明.md)保存本次写作边界；[文献记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)保存依据。

**11月21日写作反馈：** 本人要求选题依据对水利方面的监测需求简要提及即可，该段无需引用，也无需展开征求意见时间、附录及条款；全文引用格式按GB/T 7714—2025处理。当前稿已据此精简该段，并统一正文编号与文后著录。[本人反馈](conversation://codex/01a1fde2-fe59-7e93-addf-7ba3a37452b7)

**2026-11-14，本人预计11月21日前需要写开题报告，论文题目尚未确定。** 本轮希望围绕拟解决的问题想题目，开题讨论无需展开具体已经做过什么。这是报告准备目标，开题答辩的具体日期仍未提供；此前12月开题的月份记录见下方培养节点。

**11月14日本人明确的两条研究主线为MAE，以及二值数据集再层次化。** 当时MAE的研究范围同时包含分类与分割，具体总题目尚未选定；11月20日对分类MAE写作范围及第二点定位的调整见下文。关于三级标注口径与五级划分的本人实践观察，统一保存于[标注工作台的分级依据](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)。

**2026-11-20，本人认为MAE在分类任务上的表现不佳，曾计划该版写作不纳入分类MAE，并要求重新梳理此前讨论的两个工作点。** 这是11月20日的写作取舍，已由上方11月21日恢复分类与分割研究空间的要求更新；既有分类实验与指标继续由[五级分类训练记录](/semantic/entities/projects/cyanobacteria/classification/overview.md)维护。[本人当时说明](conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce)

**同日，本人要求正式撰写开题报告，先交付Markdown。** 附件为师兄《基于无人机影像的太湖蓝藻水华智能分割与面积量化方法研究》开题报告，仅参考主体内容与大纲，忽略表格。本人明确结构为选题依据、国内外研究现状、实际应用意义与价值、可能达到的水平、研究设想与创新及重点问题、计划与路线及实验和预期结果、工作量与进度，以及参考文献。[本轮要求](conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce)

11月20日交付的[开题报告重写稿](../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/20261120/开题报告-重写稿.md)包含七部分与32篇参考文献，围绕自适应分割和水华程度有序识别展开。其拟题“复杂场景下蓝藻水华图像智能分割与分级方法研究”含有“分割”，本人于11月21日指出这会限制后续分类研究，要求改用能够覆盖两类视觉任务的题目。该稿作为历史版本保留。

此前围绕二值数据集层次化的完整初稿，以及仅调整第二点的有序分割段落候选，保留在同一材料目录作为历史版本。当前重写稿将标注工具放入数据准备，具体算法与效果均按拟研究内容表述。

**11月20日晚，本人提出第二项工作的叙事需要调整。** 本人说明进行程度标注主要为响应水利部新行标，认为其他领域已有有序分割，贡献不宜放在标注手段本身，提出考虑将有序分割引入蓝藻应用，并要求调查分类与分割两方面的先例。本人随后提供了水利部公开征求意见公告，要求开始重写开题，又询问是否可在第二点加入有序分类，并要求专门调查无人机RGB影像的先例。上述记录11月20日的探索过程，当时的后续写作范围以本节所述11月21日要求为准，具体方法仍待研究。公开稿、先行工作与助手建议统一保存于[文献核查的第二点调整](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#第二项工作的定位调整)，标注工具与数据准备的实际进展继续由[自动标注试点](/semantic/entities/projects/cyanobacteria/annotation/auto-annotation-pilot.md)维护。[本人说明](conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce)

**本轮题目反馈：** 本人认为将“层次化标注”和“自适应模型选择”直接并列写入总题目的候选过于具体、直白，表达缺少概括性，并提出这样限制较大。后续继续调整总题目，研究内容沿用上方两条主线；尚未选定新题名。

**2026-11-21题目用词补充：** 本人倾向使用“无人机遥感影像”表述数据来源，并要求据此重新拟定总题目。该用词偏好用于后续拟题，完整题名尚未选定。[本人说明](conversation://codex/01a1f7f2-2f2d-72d3-b177-5ec2ebd20fce)

**开题与毕业论文的写作边界：** 开题围绕研究问题、拟研究内容及技术路线组织。本人明确要求，将上述分级实践与方案演变留到毕业论文展开，开题无需写入这段实践过程。[本轮说明](conversation://codex/01a1d764-a9dc-73f1-85a1-e06f015b41a5)

## 方向形成过程

下文按当时状态保留探索经过，当前研究主线与写作范围以上方“当前阶段”为准。

**2026-11-08 已采纳的下一周目标：形成一页能与导师讨论的第二点候选。** 对Jarvis提出的这一目标，本人回答“可以”。这一页写清研究问题、可用数据和独立贡献，按本人的倾向优先探索模型结构优化。分工沿用Jarvis组织候选材料、本人决定研究方向；下一次选题讨论先围绕这一页组织材料，下次相关周复盘检查是否形成，以及内容是否足以支持与导师讨论。具体候选、结构方案与实验安排仍待确定。[本人采纳](conversation://codex/01a1b3bc-5197-7d40-b55a-a86b6156ae30)

**2026-11-07 周复盘补充：第二点倾向从模型结构优化、提升最终效果入手。** 被问到近期是否已有值得继续追的具体蓝藻问题时，本人先说明“最近还没空想，还没想细想”，随后补充“但是感觉应该从优化模型的结构上，就是优化最终的效果去做第二个，不然的话，其他的好像没什么好做的”。继续被问及倾向的依据时，本人解释：“没有为什么，就是感觉其他的方向都比较难做，然后结构创新这个方向就是比较传统的一种选择。”据此保留本人对其他方向难度的当前感受及对结构创新的路线倾向；不另加本人未表达的深层动机。具体研究问题、结构方案与实验安排尚未确定。此前从实际问题出发的原则与第二点独立贡献要求继续保留，其他路线的研究价值与可行性仍按具体候选判断。[本人补充](conversation://codex/01a1b3bc-5197-7d40-b55a-a86b6156ae30)

**2026-11-05，第二工作点的探索起点调整为蓝藻分割的问题发现。** 本人认为此前寻找第二工作点的出发位置需要调整，要求用第一性原理分析蓝藻分割方向存在的未解决问题，并先明确第一轮应该搜索哪些论文。后续调研从任务需求、现有研究与真实困难入手，第二模块的具体研究问题和方案仍待形成；下文候选保留为历史探索材料。[本人要求](conversation://lifekernel/2026-11-05-cyanobacteria-segmentation-problem-first)

**2026-11-06 复盘补充：找题过程形成了从实际问题出发的选题认识。** 在回看5日调整探索起点的原因时，本人说明：“我觉得盲目的为了找创新点去找创新点不可取 应该为了解决实际的问题出发”，随后明确这是“找题之后形成的新认识”。这一说明确认了近期找题带来的科研认识变化；后续选题按这一原则组织探索，第二模块需要独立研究问题与贡献的约束继续保留。本人在6日回顾并确认这项变化，未细分认识形成的具体时刻，当前第二模块仍未确定。[本人补充](conversation://codex/01a1affd-09c3-7821-a921-0fe96cb1109c)

**2026-11-03，第二模块仍未确定，当前需要研究灵感。** 本人表示即将开题、第二模块尚未确定，并将开题时间说明为“下个月”，即2026年12月，具体日期未提供。在助手建议少标注分割、分类与分割联合学习并准备转向验证时，本人纠正：“我缺的不是验证，而是灵感”，并认为这些建议属于第一模块的补充，不能算独立工作。当前选题讨论应先提供有独立研究任务与贡献的候选；上述建议未获本人采纳，也未授权启动实验。[本人说明与纠正](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11)

同日，本人对短时演化预测、主动巡检决策和动态水面空间重建三个候选反馈“感觉都挺难的，我不知道数据集从哪来”，并明确转述导师**要求两个模块都围绕蓝藻**。后续推荐须给出可获取的数据入口及实际准备负担；本人尚未采纳上述候选。[本人反馈与导师要求](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11)

随后，本人对基于公开数据开展蓝藻浓度估计的候选表示“可以trytry”，同时要求继续探索其他方向，尚未确定第二模块。面对显微蓝藻细胞研究的建议，本人进一步明确**选题还要偏水利，蓝藻细胞方向偏离需求**。当前探索聚焦湖库水环境与水利管理，候选及公开数据核查见[第二模块探索报告](/semantic/entities/projects/cyanobacteria/research-directions/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。[本人最新反馈](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11)

本人继续放宽灵感来源：**可以借鉴其他领域已经有效的方法，再迁移到蓝藻任务上；希望有对应的现成数据集，无需重新人工标注，也愿意探索CV和Agent相关方向。** 该说明补充研究方法的来源范围，水利应用背景与第二模块独立性的要求继续保留；不应把搜索范围限定为已有蓝藻论文，或因提及Agent而直接认定具体Agent方案已获采纳。[本人补充](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11)

同日，本人授权子智能体并发探索，要求不要向子智能体引入偏见，随后明确希望扩展到**20个idea**。本轮候选及各自的数据条件保存于[20个迁移选题](/semantic/entities/projects/cyanobacteria/research-directions/20%E4%B8%AA%E8%BF%81%E7%A7%BB%E9%80%89%E9%A2%98.md)；这是扩充候选池，尚未选定第二模块。[本人要求](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11)

**2026-10-18 回述 10 月 13 日导师沟通：MAE 已获导师认可，可作为第一创新点，当前重点是寻找第二点。** 本人说明，13 日老师找自己交流，自己提到与 MAE 思路相近的裂缝分割论文，老师要求发给他看看，因此当天找回论文路径。本人转述老师判断“我的 MAE 已经够第一个创新点了”，并明确现在主要找第二个。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

**第二点的边界与当前卡点：** 本人转述导师要求，第二点不能只是解决第一创新点存在的问题，否则像把同一项工作硬拆成两部分。当前按这项要求寻找有独立研究问题与贡献的第二点。18 日本人进一步补充“还没有，我们都没什么想法”：导师尚未给出具体方向，本人与导师都还没有明确想法，当前处于寻找候选方向的阶段。以上保存的是本人对导师沟通的回述，不写成论文已完成、学校已验收或导师已审阅本 Wiki。[本人说明](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

**2026-10-18 对探索起步的倾向：** 在本周复盘讨论毕业与实习安排时，本人倾向先用一个 Codex 对话探索第二创新点应从哪里开始、怎样搜集相关信息，然后再考虑后续事情。当前形成的是起步方式，尚未确定具体方向、后续实验、时间分配或完成日期，也没有在本次复盘中要求创建新对话或立即开展科研任务。[本人计划](conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab)

本人基于已有蓝藻工作积累继续推进 CV 毕业研究。当前第一点已有上述导师反馈，完整论文题目及第二点尚未冻结。10 月 10—11 日已明确毕业优先于法雨实习，实际投入与作息调整不能仅凭计划判定完成。[方向与优先级变化](/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md)

## 培养约束与待确认日期

三年制专业硕士和已确认毕业约束见[身份页](/semantic/entities/you.md)：毕业论文需要两个大模块或主要创新点，另需一项发明专利获得受理。

**开题答辩月份最近一次明确说明为2026年12月，具体日期待确认；11月14日新增的报告准备目标见上方当前阶段。** 12月来自本人于11月3日回答“下个月”。此前8月27日的计划为11月开题、10月31日前确定两个模块，保留为历史安排。[月份说明](conversation://codex/01a19f18-530e-7432-9f82-b4b7ae45cb11) [此前计划](conversation://lifekernel/2026-08-27-proposal-planning)

开题之后还存在中期答辩和最终盲审等培养节点；截至 2026 年 8 月 27 日，具体时间尚未确认。[少坤谈毕业论文的时间安排](conversation://lifekernel/2026-08-27-thesis-milestones)

“两项大模块或主要创新点”与发明专利受理的权威身份记录见上方身份页。具体开题日期、专利校内最晚受理时间、导师认可的验收成果仍待确认；10 月 31 日是既有内部准备目标，不冒充学校已发布的正式截止日。

## 两条行动线

- **毕业论文：** 按上方当前研究主线与写作范围确定总题目、组织报告。导师此前认可MAE作为第一点、要求两点各有独立问题与贡献的约束继续保留。本人历次MAE、MoE和Agent候选说明见[方向历史](/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md)。
- **蓝藻项目：** 按已确认职责继续交付，最新结果、实验范围和报告要求由[项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)维护；导师汇报及原计划见[交付与汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md)。项目交付与论文选题相关，但不预设同题。

## 按需回看

此前在 10 月 13 日续聊 12 日复盘时，本人尚不确定第一点是否足够，认可先评估现有成果与证据缺口、再收窄第二点的顺序。该记录当时没有包含上方这次导师交流，作为阶段历史保留；后续行动按最新反馈推进。[此前判断与认可](conversation://codex/01a132e6-d3c8-7170-9300-6e42ae85624d)

| 主题 | 记忆入口 |
| --- | --- |
| 本人方向变化、压力与作息选择 | [选题与优先级历史](/archive/records/semantic/entities/projects/hhu/thesis-direction-history.md) |
| 导师汇报、项目计划和职责 | [交付与汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md) |
| 水华严重程度与领域标注边界 | [严重程度研究问题](/semantic/entities/projects/cyanobacteria/severity-research.md) |
| 早期数据、RecepNet、E0 与 MAE 审查 | [基础实验](/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md) |
| 三场景增强、专家互补与完整轮次训练 | [场景专家实验](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) |
| 路由目标、泛化失败与对照结果 | [路由实验结论](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md) |
| 文献实体与研究判断 | [蓝藻论文库](/semantic/concepts/computer-vision/bloom-vision-literature.md) |
| 实验算力与登录身份 | [设备与访问](/semantic/entities/infrastructure/devices-and-access.md) |

实验页保存其标明日期的结果与结论；历史进程号、旧队列和未完成提示不作为当前执行指令。需要恢复训练或判断资源是否可用时，读取项目当前记录并核实服务器。
