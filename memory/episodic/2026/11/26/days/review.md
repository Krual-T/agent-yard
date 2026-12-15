---
type: Note
title: 2026-11-26 复盘准备：实验比较、区域判级与协作边界
description: 接续分割退步核查、800步完成证据及v1.5区域判级线索，记录侧聊身份与星曜原生连接的修复范围，保存待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: '2026-11-26T23:41:46+08:00'
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a2187a-a8a3-70f0-bbd9-f2682df9984f
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/25/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: segmentation-state
    resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    author: agent:jarvis
  - id: annotation-v14
    resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md
    author: agent:jarvis
  - id: annotation-v15
    resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
    author: agent:jarvis
  - id: supervised-and-ssl
    resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md
    author: agent:jarvis
  - id: fast800-and-audit
    resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
    author: agent:jarvis
  - id: regional-v15
    resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md
    author: agent:jarvis
  - id: class3-paired400
    resource: /episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md
    author: agent:jarvis
  - id: experiment-navigation
    resource: /semantic/entities/projects/cyanobacteria/experiments/catalog.md
    author: agent:jarvis
  - id: annotation-version-state
    resource: /semantic/entities/projects/cyanobacteria/annotation/version-visibility.md
    author: agent:jarvis
  - id: sidechat-identity
    resource: /semantic/entities/projects/codex-yard/sidebar-thread-tree.md
    author: agent:jarvis
  - id: xingyao-native-connection
    resource: /semantic/entities/infrastructure/dcf-xingyao-yard.md
    author: agent:jarvis
  - id: notes-location-snapshot
    resource: git://lifekernel/870b1965a13f5dee7bcd082f9ec9900e343f5e4e/wiki/
    author: project:lifekernel
---

# 2026-11-26 复盘准备

回看窗口为北京时间 **2026-11-25 23:30至2026-11-26 23:30，含开始、不含结束**，由`daily_review.py plan`确定。窗口闭合后准备，实际阅读范围为 **selected**。本页保存事实、Jarvis初步分析及接续位置，尚无本轮复盘的本人补充或收尾。下文“你”指汤少坤；模型训练、核查、实现及部署按来源归给执行助手，你明确提出的目标、质疑和配置选择单独说明。

**Jarvis的初步判断：今天你把模型提点的讨论推进到了更具体的判断依据——训练条件是否可比、预算是否真正完成、人工等级到底表达什么。** 昨天已经要求交付说明实际参数与机制，今天几次追问进一步改变了实验和结论。不过，准确率对照遗漏、360步临时停止及标签来源漏筛，都在你指出后才补齐；交付者主动完成这些工作的效果仍需继续看。[昨日接续](/episodic/2026/11/25/days/review.md)

## 分割退步：容量、训练行为与完成预算开始分开核对

本日先将人标汇总为v1.4的216张，建立新的日期隔离划分；Fold0为173张训练、43张验证，未标池984张排除验证日期后为963张。3090 GPU1串行完成纯监督与在线半监督各40轮，06:02结束，验证mIoU分别为Student **41.03%**与Teacher **51.15%**。两组实际成功更新为239与2,439次，训练曝光不同；半监督Student在未标损失权重为0的第6轮已达52.81%。你明确优先最快提高mIoU，暂停等更新预算的归因对照。[原实验及本人选择](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md)

随后800步快速配方同时增加外观增强、CutMix，并把物理batch从2改为8、累积从8改为2，保持有效人标batch16。33分04秒完成后，Student最高四向翻转平均（TTA）为45.51%。你质疑退步，助手才补相邻对照：同360步，关闭新增增强、保留翻转时，batch8为44.13%；只恢复物理2／累积8后为 **52.86%**。后者用时20分27秒，batch8约节省5分06秒，对应本次同360步TTA相差8.73个百分点。[配置、时间与准确率对照](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md#退步核查)

具体机制已经追到实现：Dice损失先跨物理batch汇总像素，BatchNorm也按物理batch计算统计量，改变分组会改变实际训练行为。容量短测解决了能否训练的问题，准确率还需要同条件比较；后续在这套MiT配方中保留物理2／累积8作为基线。增强三个组件、Dice和BatchNorm各自的贡献继续留待分拆。这里的经验有明确适用条件，后续DINOv2采用LayerNorm／GroupNorm和另一配方，batch选择另有自己的实测记录。

你又指出只跑360步未完成原定800步，并要求分析欠拟合。助手14:21从完整状态续跑，14:46完成累计800次成功更新，累计训练45分07秒；优化器、EMA、混合精度状态和原学习率轨迹均恢复。最佳仍在360步。固定权重、同一评估条件下，训练mIoU **77.44%→84.88%**，验证 **49.18%→39.90%**，验证损失0.570→0.700；后半程呈现过拟合和跨日期泛化差距，0／4级退步突出。[补足预算与拟合诊断](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md#修正配方续跑至800步与拟合诊断)

**Jarvis的理解：你要求的“跑完”使判断多了一项实证。** 360步时训练仍可继续优化，补足后可以观察到训练改善、验证退步，下一步继续延长相同训练的优先级随之降低。助手临时诊断结束后遗漏正式预算，增加了你追问和恢复任务的工作；以后相同交付应把临时停止点、原定预算、实际成功更新和best权重一起交代。这个要求由本日纠正直接支持，尚未新增一项本人承诺。

## 按范围判级：你的操作经验变成了可检验的研究输入

你随后说明，标注会把“一个范围视为某个等级”，不会细致按颜色逐像素描出，并提出DINOv2与区域分布损失的方向。你选择独立运行后处理，把DINOv2与区域KL合并训练，重心放在提点，争取80%mIoU，之后再做消融。这把一个来自实际标注的观察带进了模型设计；何种最小区域必须单独判级，还需要具体样例界定。[本人说明与方案记录](/semantic/entities/projects/cyanobacteria/segmentation.md#11月26日按范围赋等级与预测连贯性)

数据来源也得到修正。v1.5于16:21发布260张人标、940张待复核，较初始v1.4增加44张。其中41张来自后续保存，另3张实际由qirz保存、因任务仍挂杜名下而被旧筛选漏掉。你要求仔细核查自己是否标过杜的任务，最终确认你重新标注的25张全部保留，补回漏掉的#19、#22、#25并转至你名下。以后汇总采用最新可信实际保存者，任务归属另记。[跨账号核查与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)

**Jarvis的判断：来源筛选开始对准实际产生标签的人，这会直接影响后续实验采用哪些监督。** 任务归属适合说明分工，实际保存历史用于判断标签来源；这次修正有3张补回和25张保留的具体核验。v1.5还修订了验证图#274，因此旧模型同一预测在旧标签下为52.8560%，按v1.5为53.5070%。后续提点按相同标签比较。

当天关键结果如下，均为单个Fold0验证选模；v1.5训练217张、验证43张，整日期隔离、1024×768整图、seed42。详细条件由实验页维护，本轮没有重新训练或评分。

| 实验与条件 | 结果及含义 |
| --- | --- |
| 固定旧权重，独立后处理 | 旧43张标签下，TTA52.8560%，5×5均值52.8970%，SLIC300／600为52.6410%／52.6786%。这些设置下收益有限。[对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md#两项实验) |
| v1.5 DINOv2 reg4＋区域KL，800步 | 本人将batch32改为16，从40步完整状态续到800步；19:53结束，实际曝光13,456次。240步Student TTA最佳58.85%，相对同一v1.5标签下旧模型53.51%提高5.34个百分点；组件贡献保留合并配方的归因。[完整训练](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) |
| A／B各400步，共同初值 | 全程batch16、预热40、EMA上限0.97；B仅把SORD类别权重改成全1，区域KL仍0.2。各耗时29.89／30.18分钟，Student TTA为55.67%／55.27%。[配对条件与结果](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) |
| 目前最高可用权重 | A的220步Student原图为 **59.46%**，同一权重TTA为55.33%；重载后复评保持两位小数一致。主要改善4级IoU，3级仍弱。原图与TTA分别保存best，按实测选择。 |

低显存也按你的疑问完成核查：DINOv2骨干确实更新，输入保持整图、补边后还原，FlashAttention与梯度检查点降低了中间激活占用。合成整图容量测量中，batch16／32约9.26／9.22张每秒；同800步预算下，batch32会增加总曝光及计算量。实际配置、容量短测和正式训练各自留有记录，后续仍分别评价速度、准确率与完成范围。

最值得接着聊的是3级误报所指的等级边界。第240步DINOv2诊断中，预测3级的像素有33.97%来自真2级、33.36%来自真4级；3级假阳性的 **99.06%集中在2025年8月24日**。该日占验证集33／43张，并集中主要2—4级真值，日期构成也影响了误报总量。误报Top-5的真值均只有2级与4级；实验页目视核对记录指出，其中三张有细碎2／4级交错，模型在较大连续区域预测3级。[矩阵、日期拆分与五图入口](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md#6-产物路径)

**Jarvis目前倾向先把这些过渡区域的判级依据说清楚。** 你的范围判级方式与五图中的2／4级交错提供了具体复核对象，可能涉及局部判级尺度、日期外观变化及模型对相邻等级的混淆。本人尚未给出这五张的复核结论，各种解释继续保留。如果同样范围在不同图中有一致清楚的人工依据，后续优先沿模型学习和跨日泛化处理；如果依据本身随范围改变，先把适用尺度补进既有判级参照。现有偏置探针60.10%会降低3级Recall、增大Macro-MAE，暂按诊断用途保存。Fold1—4新配方、独立泛化及逐图修订用时仍待验证，80%继续作为目标。

## 协作工具：追到模型真正收到的身份与连接

你反馈侧聊似乎不知道自己是侧聊。排查恢复了两层机制：React创建入口遗漏官方身份说明；真实CLI的fork覆盖指令又没有进入模型请求，界面保存了附属关系，模型仍看到父历史。修复沿用原生关系存储，在首条消息前注入侧聊身份及父历史边界；按你的要求，首条消息先作标题，之后模型可以自主改名。10:41已部署正式8765。[问题、实现与上线范围](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md#侧聊身份排查2026-11-26)

这接续了昨天“追到机制并看实际结果”的要求。两版CLI、首发及恢复场景实际请求中均核对了身份内容；正式HTTPS又检查首发、标题保存、改名工具作用范围和刷新恢复。模型回复来自本机脚本服务，正式界面验收拦截模型发送，真实模型是否持续遵循这些边界还需要实际使用反馈。**Jarvis的判断：这次把验收推进到了指令实际到达的位置，后续体验继续沿真实模型行为回看。** 实现和部署归于执行助手，问题识别和命名要求来自本人。[修复与验证](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md#原生身份修复与首条消息命名2026-11-26)

星曜连接也在本窗口内调整：App改用官方原生SSH接入共享后台，旧自维护18766入口停用，原生附件上传与同线程接续得到实际验证；你批准mirrored→NAT后，01:03恢复App原生MCP的同号端口反向转发。App、Yard、CLI共用daemon；关闭App后，Yard及固定会话工具继续工作。这与昨天ThinkPad内存和空闲订阅故障属于不同设备、不同机制，各自保留证据，连接稳定性继续按后续使用观察。[原生SSH及NAT验收](/semantic/entities/infrastructure/dcf-xingyao-yard.md#11-月-26-日-0103切换-nat恢复-app-原生-mcp)

## 既有改进的后续与本轮建议

| 此前已认可的方向 | 本窗口的后续证据与接续验证 |
| --- | --- |
| 交付者先讲通完整任务，让本人理解参数与过程 | 本日显存、训练起点、解码和完整步数都经本人追问后进一步补齐。下一次交付仍由Jarvis主动说明从配置到结果的连接，观察相同事实是否还需本人补问。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[25日具体反馈](/episodic/2026/11/25/days/review.md#接手开发你把理解障碍说得更具体了) |
| 追到具体机制，并在原触发条件下验证 | batch相邻对照、完整800步拟合复测和侧聊真实请求都增加了机制证据；本日仍有本人纠正后才补查的经过。后续由执行者在交付前主动完成，按原条件核对结果。[昨日判断与依据](/episodic/2026/11/25/days/review.md#既有改进的后续与待聊位置) |
| 以操作、等待及返工的逐图总用时评价标注改进 | 本日主要获得模型分数、标签来源和误报样例，尚无可比的逐图修订时间。下一次自然使用时继续回看，不据mIoU推算省时。[4日约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |

Jarvis本轮建议聚焦两项，尚未记录为本人已采纳的新增改进：

1. 下一次分割方案选择前，沿已有Top-5核对原图、冻结标签及范围判级依据，再决定投入标注尺度统一还是模型泛化。由Jarvis提供现有样例与差异，你给出实际判级；验证标准是同类过渡区域能否获得一致、可解释的处理依据。实验是否继续及采用哪种配置沿当时授权决定。
2. 下一次由助手交付训练或协作工具修复时，同时给出配置变化、约定预算的完成证据、实际模型请求或权重重载结果，并分清可用范围与体验缺口。由相应执行者在交付时完成；在下次相关复盘检查是否减少了你对既有事实和漏做工作的追问。

**从这里接着聊：** 优先沿3级误报的实际图像，连接你按范围判级的经验与模型错误；再聊今天多轮追问后，交付是否更容易读懂，以及尚需你承担哪些核对工作。本轮还缺这两方面的本人体验。24日日周合看的ReID协作话题和25日待聊内容仍保留在各原页，本次准备不替它们收尾。选读材料未恢复新的生活、精力或感受陈述，后续按本人实际补充接续。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`；定位时HEAD为`870b1965a13f5dee7bcd082f9ec9900e343f5e4e`。通过本窗口的Wiki更新路径发现候选，以正文事件日期判断归属；11月25日人标保存等此前事实作为来源背景，00:36／16:21发布、训练和核查按本窗口事件解释。

- 完整阅读25日准备草稿，读取4日的已认可改进与后续反馈段，保留旧分析的助手身份；24日日周合看的未结话题沿25日接续记录定位，本轮未重读其全文。
- 完整阅读分割入口、实验总表、版本状态、v1.4／v1.5两份来源调查及本日四份实验记录，包括退步核查、完整800步复测和23:16补入的Top-5目视核对。模型结果与远程产物按已有记录解释，本轮未重新读取R740权重或图片。
- 阅读Yard侧聊正文中的26日排查、实现、部署及验收段；读取星曜26日SSH／NAT正文、21日遗留问题段和20日网络、工具、依赖及版本快照。其他历史部署仅以标题和页面导航定位。

浏览全库 **1,106篇Markdown** 的目录分布、篇幅和当日更新线索。协议参考、历史调查和判断记录按独立回看用途保留；本日整理集中在实际复用的两个入口：

- [分割入口](/semantic/entities/projects/cyanobacteria/segmentation.md)前置v1.5数据、59.46%原图候选及Fold0评价范围，把重复训练流水压缩为阶段表，详细配置与过程继续留在原实验页；补入Top-5与范围判级的复核线索，保留助手建议身份。
- [星曜部署页](/semantic/entities/infrastructure/dcf-xingyao-yard.md)标明旧网络、工具、安装依赖和版本段属于11月20／21日快照，接上26日原生SSH与NAT恢复；修正仍写mirrored或仍待处理已解决连接问题的时态，保留历史证据与入口。两处均沿用原路径及已有锚点。

本轮未回查原始Codex线程、飞书工作活动、DATGS开发机记录或PR差异，也未实时查询训练机、标注工作台及Yard服务。DATGS部署后的构建质量、ThinkPad长期连接与资源收益未在本轮选读中取得新证据，继续按25日留下的缺口解释；它们未被视为空来源。其他任务已暂存的DATGS写作记录、旧周判断及Jarvis指令改动保持原样。

实际覆盖为selected，S3保存本页指针、待聊状态与每日通知回执。后续仍在同一页接续，等本人明确收尾后再完成复盘记录。
