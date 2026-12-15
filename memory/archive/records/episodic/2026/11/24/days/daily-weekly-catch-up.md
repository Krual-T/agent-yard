---
type: Note
title: 截至11月24日的日周合看：最近做了什么，哪几道坎反复出现
description: 区分32个未收尾日与8个近期未成稿周，沿日期回看工作、开题、共同生活与沟通，并用中外当事人经验对照三个卡点
status: draft
tags: [personal-reflection, weekly-review, daily-review]
sources:
  - id: owner-request
    resource: conversation://codex/01a20e3f-ad50-7572-95e3-beb7cb3db107
    author: human:tang-shaokun
    title: 合并未复盘的日期和周次，回看时间线、隐含卡点、经验帖与人际交流
  - id: weekly-anchor
    resource: /archive/records/semantic/entities/life/2026-10-18-weekly-review.md
  - id: last-closed-day
    resource: /episodic/2026/11/06/days/review.md
  - id: unresolved-discussion
    resource: /episodic/2026/10/21/days/reflection.md
  - id: w45
    resource: /episodic/weeks/2026/2026-W45/review.md
  - id: w46
    resource: /episodic/weeks/2026/2026-W46/review.md
  - id: latest-day
    resource: /episodic/2026/11/24/days/review.md
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
---

# 截至11月24日的日周合看

这次回看以北京时间 **2026年11月24日23:30** 为截止，跨午夜后仍用这个窗口。先数清哪些材料没备、哪些准备好了但没聊完，再把同一件事在日报和周报里的记录合起来。以下提到的选择和感受来自少坤本人；实验、实现、部署按相应记录归给执行者；三个卡点是 Jarvis 的判断，供讨论。

## 哪些还没复盘

**日。** 从10月2日开始有“本人参与、明确收尾”的日状态。逐日只读核对 RustFS 的 review manifest 和 Wiki 正文：54个已闭合日中，22天完成，24天待聊，8天没有准备状态。32个未收尾日分两段：10月21日到11月3日（14天），11月7日到24日（18天）。10月2日至20日、11月4日至6日已经完成；最近一次是11月7日跨午夜收尾的[11月6日复盘](/episodic/2026/11/06/days/review.md)。更早的7月26日至10月1日有连续的日事实和分析，属于此前的记录方式。

| 本轮开始前 | 日期标签 | 天数 |
| --- | --- | ---: |
| 有本人的续聊记录，没收尾 | 10/21；11/8、9、11。实际续聊分别在10/26–27、11/10、11/12 | 4 |
| 有准备材料，未找到该日单独续聊 | 10/22–29；11/7、10、12–17、21–24。10月的是封存提要，11月的是 Wiki 草稿 | 20 |
| 没有准备状态，也没有日复盘正文 | 10/30–11/3；11/18–20 | 8 |

当时工作里讲过的事、周复盘里的发言，都可以用来还原经历；不因此把相应日报记成聊过。10月末旧 App 调度的最后一次运行停在10月29日。11月那次则查到了不同原因：项目迁移后，调度器仍用旧路径找项目，18、19、20日的日准备和21日的周准备都在创建会话前失败；21日修好，此前四次没有补跑。[10月停跑与11月切换](/archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md)；[11月四次漏跑](/semantic/entities/projects/codex-yard/independent-scheduling.md#新前端后的入口与执行故障2026-11-21)

**周。** 最近一份固定窗口的正式周稿是[W39](/archive/records/episodic/weeks/2026/2026-W39/analysis.md)。随后到期的W40–W47共8期都没有完成的固定周稿。W40–W44、W47共6期无该周正文；[W45](/episodic/weeks/2026/2026-W45/review.md)聊过选题、心力与放松，尚未收尾；[W46](/episodic/weeks/2026/2026-W46/review.md)有准备稿，未见本人续聊。**10月18日另有一次已经收尾的手动周复盘**，看的是10月12–17日和18日的补充，横跨W42/W43，沿用本人已说的内容。[那次手动周复盘](/archive/records/semantic/entities/life/2026-10-18-weekly-review.md)。W48到11月27日23:30才闭合，这里只回看已过的21–24日。

向前核对到固定周档最早的W22，另有W27、W28未见迁入正文，W33明确因迁移窗口不完整而跳过。前两周的现实回顾情况未核实，三周都不混入近期8期。旧流程曾因要求下级证据齐全而从W40受阻；本人已暂停补旧日报证据，这次直接用已有材料合看。[历史口径与暂停决定](/semantic/entities/projects/lifekernel/periodic-review/implementation-history.md)

**公司周报单算。** [10/19](/archive/records/semantic/entities/projects/fayu/weekly-2026-10-19.md)、[10/26](/archive/records/semantic/entities/projects/fayu/weekly-2026-10-26.md)、[11/2](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-02.md)、[11/9](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-09.md)、[11/16](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md)起的五期都有写入和回读记录，最近一次在11月23日。它们记录向公司的工作交付；本页回看这些经历对你有什么意义。日和周覆盖相同日期，也不相加成四十次谈话。

## 一条时间线

| 日期 | 这段时间发生了什么 |
| --- | --- |
| **9/26–10/2，W40** | 你把 DATGS、DARPA、知识检索和解析服务画到同一张业务架构底图上，开始区分代码里有、配置启用、环境里实际能用。10月2日，九月月报引出了复盘价值的讨论，流程开始保留你自己想说的东西，允许跨日再聊。[架构底图](/archive/records/episodic/2026/09/26/days/analysis.md)；[复盘起点](/episodic/2026/10/02/days/reflection.md) |
| **10/3–9，W41** | 帮忙查文档解析路径，准备蓝藻增强与阶段汇报；亲自用过 DARPA 演示后，你说自己更看清系统，也看出还有东西要改。工业 Agent 让你感兴趣，但当时没有具体抓手，你选择先当灵感放着。[解析和蓝藻](/archive/records/episodic/2026/10/04/days/analysis.md)；[你对这几件事的说法](/episodic/2026/10/09/days/reflection.md) |
| **10/10–16，W42；17–18日补充** | 你开始并行带4–6个对话，用完成提醒决定何时介入。你说自己收获多、也累；据你转述，13日导师认可 MAE 可以做论文第一点，第二点要回答独立问题，那一阵压力轻了一些。你和蛋炒饭吃饭看《繁花》，17日一起逛景枫、金鹰。技术进展、累、共同生活在那一周同时存在。[本人收尾记录](/archive/records/semantic/entities/life/2026-10-18-weekly-review.md) |
| **10/17–23，W43** | DARPA 做真实交付，你遇到需求不清、请评测却缺具体反馈的问题，后来收缩过部分功能。21日陈泽重提大纲，你指出实现简单不等于用户少一次决定；当次先不改。你后来说明当时没拿到具体用户反馈。也是21日，你先说并行开发顺手，随后说过载；回看时把困难说得很具体：切回去想不起这个任务在干什么。22日提出工作台构想，23日和陈泽梳理公共底座与业务应用时，你又觉得很有价值。[交付范围](/episodic/2026/10/20/days/reflection.md)；[大纲与任务切换](/episodic/2026/10/21/days/reflection.md)；[当日提要](s3://lifekernel/data/daily_log/2026/10/23/review/brief.md?versionId=362ae568-a95e-489d-acb0-108dce10f9ee) |
| **10/24–30，W44** | 你把 AI4SS 从架构讨论推进到实际怎么用：亲自指出会先点首页底部输入框，找同事核对界面，首版研究任务呈现先用对话。你也把测试要求收回到真实业务用例，推动 Yard 在手机、平板上可用。25日你已经在外面玩，陈泽临时约做比赛 demo，你说了自己的安排，还给了另一个人选；28日你说感冒说不出话，没参加临时会。这是两次具体的取舍。[25日提要](s3://lifekernel/data/daily_log/2026/10/25/review/brief.md?versionId=4e6dd2d1-384e-4522-ba1e-143432f82820)；[27日使用路径](s3://lifekernel/data/daily_log/2026/10/27/review/brief.md?versionId=ffb87c61-002b-4eb4-84ca-ddd5e6243e0a)；[28日提要](s3://lifekernel/data/daily_log/2026/10/28/review/brief.md?versionId=2b36359c-c35b-493f-95ae-82c80327988f) |
| **10/31–11/6，W45** | AI4SS 从创建研究、运行和导出，走到知识库复用与部署。你反复追问一份资料怎么变成成果，明确蓝藻工具要按“每张图少花多少时间”评价。开题第二点起初列了20个候选，5日你改为先读综述里的实际难题。7–8日回看这周，你说 AI4SS 最占心力，成就感和疲惫都有；每天也有和蛋炒饭放松的时间，最近一起看《魅影神捕》。[W45](/episodic/weeks/2026/2026-W45/review.md)；[生活原话](/semantic/entities/life/daily-moments.md) |
| **11/7–13，W46** | 助手核查发现，已要求复用的知识库生成流程在首版被简化了。你又明确动手前要能听懂打算改什么。蓝藻方向从追模型表现，走到看三位专家共同做错的图；13日你定下整图严重程度的五档分类，推动重标。另一条线是帮蛋炒饭启动她的行人重识别（ReID）项目：你提出蒸馏路线、要求对齐官方基线，助手跑实验；你明确说会继续跟整个过程。[W46](/episodic/weeks/2026/2026-W46/review.md)；[她的项目和你的参与](/semantic/entities/projects/person-reid.md#项目归属与协助目标) |
| **11/14–17，W47前半** | 看见淡色水面被标、深绿色区域却漏标，你推动按程度细分原二值掩膜、隔离标注版本，追问局部和整图如何定级。14日开题收成两条线：MAE 与水华程度分级。工作上你要求拿同样的资料变更对照两套 Wiki，走过生成、修改和撤回；17日知识库相关前后端改动合入开发分支。[14日](/episodic/2026/11/14/days/review.md)；[17日](/episodic/2026/11/17/days/review.md)；[公司周报](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md) |
| **11/18–20，W47后半** | 虽然没有日稿，项目记录很明确：18日继续改进分割选区、保存和背景标注；19日推进多人筛选和聚类响应，与陈泽讨论跨资料知识、项目记忆和存储；20日冻结分类标签、推出分歧复核界面，开始重写开题，把第二点和监测里的程度问题联系起来。[标注沿革](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md)；[19日工作依据](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md)；[开题方向](/semantic/entities/projects/hhu-masters-research-planning.md) |
| **11/21–23，W48已过部分** | 你要逐图分清“我标错还是模型认错”，明确每轮保留旧标签和预测。754张分歧图完成复核，400张改类；22日又发现只筛分歧会漏掉双方一起判错的图。23日让算法挑专家的小试与按场景直接选专家几乎打平，未达到扩大实验的条件；你要求以后固定同一组专家比较。你交出自己改过的开题 Word，要求独立判断实验是否写得太简；评审资料已备，近期导师对修订稿的反馈未见记录。Yard 的原型也继续按你真正在平板上找任务、切对话的需要调整。[21日](/episodic/2026/11/21/days/review.md)；[22日](/episodic/2026/11/22/days/review.md)；[23日](/episodic/2026/11/23/days/review.md) |
| **11/24** | 与陈泽明确分工：你优先做社科知识构建、抽取和摘要质量，他做检索、推理和索引进度。交接后你追查长文后段是否读到、旧 OCR 是否迁入；助手查实解析迁移有遗漏。当天两份真实文件入库故障的直接原因则是缺少检索所需数据库结构，沿原解析结果重试后恢复。蓝藻五级分割拿185份人标做整日期留出，平均分割质量最好的模型与重度召回率更高的模型不同。你的私人 Wiki 也完成了来源、通用知识和实验过程的分流。[24日原稿](/episodic/2026/11/24/days/review.md)；[分工原文](/semantic/entities/projects/datgs/knowledge-base-v2.md)；[原文件恢复](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md) |

## 三个反复出现的卡点

### 1. 回来时找得到任务，却还得从头想该做什么

你已经会分派工作，也知道收到完成提醒后该按重要性接手。10月21日那句“我看不出来每个任务进行到哪里”点出了另一笔成本：执行可以并行，回到任务后辨认背景、决定下一步，还得由你来。工作台补了入口、导航和提醒，这些投入有明确用途。到11月，复盘也遇到了类似情况：有些材料早已准备好，把它们重新拼成一段经历又需要人投入一次注意力。11月初你也直接反馈过逐项概括没带来新理解。以上是两件事在机制上的相似之处；11月18–20日漏稿有单独的调度故障原因。[切换困难的原话](/episodic/2026/10/21/days/reflection.md)；[对复盘价值的反馈](/archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md)

在 [Hacker News 的任务切换讨论](https://news.ycombinator.com/item?id=16453227)里，一位开发者在自己的项目笔记中用一个符号标出“正在做这一步”，回来先找那行。Joeri 的办法更短：每次放下项目时留一个回来就能做的动作。你已在解决“怎么找到那条对话”；他们处理的是“点进去后的第一分钟”。**下次由交付者留一句就够：已经查清什么，下一次需要你决定什么。** 例如“原 PDF 已经解析成功；现在要决定：尾章这条没有被抽出来的论断，是否算构建不合格。”可以在自然的一次切换中看：不翻聊天，你能不能直接作决定。若仍得翻，缺的是哪条证据就补哪条。实验在跑且无需决定时，写明“现在不用你看”也很有用。

### 2. 同一批图既帮你发现错误，又给改法打分

你发现模型和人工不同意时，愿意亲自回到原图，也保留旧标签和预测。这一步值得留。更隐蔽的问题出在取样：专挑分歧图，人工和模型一起认错的图便不进队列。11月22日就有三张：数据库和模型都按重度，你看原图认为属于偏重的中度。只在离线复算里换这三张的标签，两轮模型的 F1 名次就倒过来了。[三张一致图的回放](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)

另一个实证是固定旧模型：同一批710张验证图，旧模型预测一项没变，按旧标签算 Macro-F1 为82.61%，按新标签是90.69%；67张修订了标签的验证图里有58张改到了旧模型预测的类别。新版重训最终最佳为88.68%（同一套新标签）。这说明修订参考答案本身足以改变成绩，至于哪张改得对，要看图和判据。[旧预测重评分](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md)

[周远哲在 CSDN 的竞赛复盘](https://adg.csdn.net/69523db45b9f5f31781b40d3.html)里做过一个对照：拿掉最后134天训练数据再跑，某个公开方案的分数从0.556掉到0.113；他回查到它在验证结果上反复挑选。另一位 [fast.ai 论坛作者](https://forums.fast.ai/t/how-to-split-data-at-patient-level-instead-of-image-level/80650)看到99%的验证准确率，才发现同一人的不同影像被拆在训练和验证两边。前一个案例提醒你看评价信息是否回流；后一个提醒你独立性要按实际场景定义。它们和你的实验任务不同，数值不作横向比较。

**下次沿用分歧队列纠错，同时留一小份按日期隔离、先不显示模型答案的图，吸收一些双方原本同意的临界例子。** 同一天不同图往往共享场景；标注有歧义就记录判级理由。旧模型和候选都在同一冻结口径上打分，用来选模型的日期留出注明是验证；对外谈泛化再用未参与过复核和选模的新日期。从23日固定专家、小试没达门槛就不扩大，到24日按日期拆分，你已经在做这件事的一半。另一半是先决定哪种错最贵：185张人标的这次留出中，SORD 的平均分割质量更好（mIoU 38.79%），但重度召回35.73%，低于 EMD² 的55.48%。先由使用者选“尽量别漏重度”还是“总体少返工”，才知道该选谁。逐图操作、等待和返工合计是否真的省时，目前还缺可比记录。[固定专家的小试](/episodic/2026/11/23/days/review.md)；[185张日期留出](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md)

### 3. 同一句话达成了同意，两个人脑子里可能是两个场景

10月21日重提大纲时，你当场区分了开发成本和用户决策成本，也指出了返工代价。陈泽最后说先不改。后来你说明的是“没有给我”具体用户反馈；对方手里究竟有没有、用户当时卡在哪一步，保留未知。11月24日的交接提供了另一个切面：这次双方把构建和检索分得很清楚，但要你真正接手，仍缺一份真实材料从进入系统到生成知识的共同参照。助手此前漏迁 OCR，是交付方遗漏既定要求；你无需把提醒助手这件事再认领成自己的义务。[大纲经历](/episodic/2026/10/21/days/reflection.md)；[11月24日交接](/episodic/2026/11/24/days/review.md)

[知乎刊载的孙宽访谈](https://zhuanlan.zhihu.com/p/2081480455786860890)里，对方说外骨骼体验差。孙宽约了第二次见面才听到完整经历：原来是买给朋友，用起来不顺，求助客服得到的帮助也有限。随后他拿原型让对方自己试。知乎直开受限，这段已按[极客公园原访谈的最后一节](https://www.geekpark.net/news/370150)核对；两处是同一份访谈。还有一个更日常的[工程师交接自述](https://workplace.stackexchange.com/questions/151154/about-knowledge-transfer-issue/151164)：virolino 先和负责人约定交什么、给谁，整理材料后把接手同事叫到一起查遗漏。两人的共同做法是给对方机会讲出实际遇到的问题。

**下次有人说“用户更喜欢这个”，先约一个具体例子。** 你可以直接说：“这版先按原决定走。能把最近一次用户卡住的那一步给我看一下吗？我们拿同一条任务比一遍，再决定要不要重开。”如果当下是交接，可以换成：“你挑一篇最有代表性的社科长文，我们对着尾章一条带条件的结论，看两边各自应该交出什么。”能指出同一处遗漏和下一位负责人，就够了；无需每次开会都写两套方案。

放到生活里，值得借的是先听清对方这次想要什么。你10月25日已经自然地做到过：说明自己在外面玩，给出人选，就把谈话停在了合适的位置。你对蛋炒饭的 ReID 也讲得清楚：项目是她的，你愿意一直帮。[Interpersonal Skills 上一位答主](https://interpersonal.stackexchange.com/questions/637/how-to-tell-when-a-friend-wants-advice-regarding-their-complaint/640)写她和母亲有个习惯，先说明此刻只想说一说，还是想一起拿主意。你们的研究协作可以用更贴切的一句话：“这一步要我跑、我们一起想，还是你想自己试？”这是一个可借的说法；现有记录没有显示你和她因此闹过不愉快。一起看剧、逛街本身就值得留下，也不需要变成改进项。

## 从这里接着聊

这次已有依据的进步，是你会用具体的图、实际操作和简单对照来改判断，也能说清一件工作属于谁。尚待验证的是：这些办法放到动手前，能不能少一次没有必要的返工、少一次接手时需要你重新解释的情况。上面三项是可试的建议，本轮没有记录为你的新承诺。

续聊从共同研究里一次具体的帮忙接起，已有的项目归属和参与意向不用重讲。[提问前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-25--帮蛋炒饭推进-reid-时怎样分工)

已检查的范围是日状态、日周稿和本人补充；定点回读10月封存提要、公司周报的已写入版本记录、11月缺稿日的相应项目页、标签与实验结果，以及上文链接的公开当事人材料。生活和交流按本人陈述的日期保留；后半月没有新的放松频率或双方分工陈述。没有逐条重读所有聊天、重发通知、补造逐日文件，或改变任何旧日、周的完成状态。
