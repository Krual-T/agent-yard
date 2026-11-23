---
type: Project
title: 蓝藻五级严重程度分类训练
description: 11月22日核查：v1.1.2 NIMA于01:13结束，25轮正常早停，双best独立复验通过；F1最佳19轮88.68%，Macro-MAE最佳13轮0.1025
status: stable
tags: [cyanobacteria, classification, severity, training, e0, ordinal-classification]
generated:
  by: agent:jarvis
  at: '2026-11-22T10:11:35+08:00'
sources:
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-22-1009-v112-nima-completion
    title: 核查25轮正常早停、队列成功结束、last早停12/12；第19轮与第13轮best独立EMA验证710张，成绩和训练记录一致，未测试
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-22-0120-nima-expert-progress
    title: 本人查询专家进度；反光完成2轮、第3轮TensorBoard记录step1579，最佳仍为首轮；数据加载进程持续读取，pooled与路由排队
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-22-0043-v112-nima-progress
    title: 实时核查22轮CSV、进程及完整last，global_step3916、早停wait_count9/12，第23轮进行中；双best仍为第19与第13轮
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-22-0043-nima-expert-progress
    title: 本人再次查询专家进度；反光完成首轮验证，F1为81.0515%、Macro-MAE为0.164286，第2轮已落盘step699，控制器与训练存活
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-2352-nima-expert-progress
    title: 本人查询专家进度；低对比15轮正常早停、双best独立验证完成，反光浪纹23:39接续首轮，pooled与路由尚未启动
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-v112-v111-same-epoch-monitor
    title: 本人要求持续汇报至20轮并对照上一版；23:43完成20轮，双best为19轮F1与13轮Macro-MAE，last完整20轮，统一新标签下旧最佳90.69%、新最佳88.68%
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-1842-v112-nima-progress
    title: 前10轮进度查询时已完成4轮，CSV与三份checkpoint核对一致，Macro-MAE和Macro-F1双best均为第4轮，进程正常
    author: agent:jarvis
  - resource: conversation://codex/01a1fd48-a2eb-7f23-87bb-fc4a87828b6d
    title: 本人确认v1.1.2已标注完成，要求用NIMA再训练该版本模型，并移除分割SAM3
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-classification-v112-nima-training
    title: v1.1.2一致快照、固定划分逐图核验、177项CPU回归、GPU两轮短测和严格重载，18:22启动NIMA正式训练
    author: agent:jarvis
  - resource: conversation://codex/01a1f863-b0f6-7e23-b4ee-fa77dd2e663a
    title: 本人要求冻结1.1.1并重训E0，随后要求监督前10轮指标变化及对照上一版同期进度
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-20-classification-v111-e0
    title: 在线快照、100项CPU回归及E0训练；核对28轮早停、完整检查点及双best独立验证报告，保留同期对比
    author: agent:jarvis
  - resource: command://ssh/2026-11-21-classification-v111-loss-sweep
    title: 本人确认八项损失；157项CPU回归、八项真实GPU短测与两机队列；10:41更新各方法同期曲线
    author: agent:jarvis
  - resource: command://ssh/2026-11-21-0907-classification-loss-progress-and-coral-fix
    title: 四项完成双best独立验证；发现CORAL的argmax适配缺陷，160项回归及真实GPU重载通过，原生解码新任务启动
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-coral-threshold-diagnosis
    title: 本人指出原生CORAL仍偏低；checkpoint及公式梯度核查、训练集输出头拟合、三档学习率控制与独立诊断图
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-coral-threshold-lr-control
    title: 本人回复试试；164项CPU回归及真实GPU验证通过，11:14启动阈值学习率对照；11:32核查前四轮并与其他损失同期比较
    author: agent:jarvis
  - resource: conversation://codex/01a1f863-b0f6-7e23-b4ee-fa77dd2e663a/nima-experts-router
    title: 本人澄清暂停CORAL，随后明确只选NIMA；安排v1.1.1三场景专家、同损失pooled及EMD代价路由
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-nima-experts-router
    title: CORAL追加对照完整轮暂停；v1.1.1场景清单换标、NIMA共同初始化、172项CPU回归及独立GPU短测，12:32启动正式队列
    author: agent:jarvis
  - resource: command://ssh/2026-11-21-1411-classification-training-status
    title: 本人要求指标表并确认路由loss；两机CSV、TensorBoard、独立验证与完整checkpoint核查，暗光完成3轮，KL及SLACE完成，CE＋MSE开训
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-1623-nima-expert-progress
    title: 本人要求专家训练汇报；核查8轮CSV、16:22优化器更新与last及双best完整checkpoint，连续4轮主指标未改善，后续专家仍排队
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-21-stop-dark-continue-experts
    title: 本人要求停止暗光并训练其他专家；16:38停止自有进程，保留8个完整轮次、双best及last备份，重载验证后16:44正式启动低对比
    author: agent:jarvis
  - resource: conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188
    title: 本人要求重训蓝藻1.1 E0、研究有序分类，并在三个专家后继续MAE及调整真值矩阵
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-19-classification-v11-e0
    title: 主标注库只读核查、清单冻结、CPU回归、匹配文本原型及GPU1正式训练
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-19-classification-v11-ordinal
    title: A100实时资源、v1.1副本、三方法显存与串行短测、固定源码和正式队列
    author: agent:jarvis
  - resource: command://ssh/2026-11-19-classification-v11-622-dual-best
    title: 本人确认6∶2∶2与双best；冻结清单、89项CPU回归及两机正式重启
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-19-e0-test-and-scene-experts
    title: 本人要求E0测试成绩并授权专家训练；双best原图测试、场景参考隔离与专家接续
    author: agent:jarvis
  - resource: command://ssh/2026-11-19-e0-cloc-test-comparison
    title: 本人要求同测试集比较；CLOC固定双best测试、四模型逐图核对与指标独立重算
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-0046-ordinal-and-expert-progress
    title: 两机队列、进程、GPU及逐轮CSV核查；ConOrd完成19轮、暗光专家完成9轮
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-0846-ordinal-and-expert-progress
    title: 两机进程与逐轮CSV核查；ConOrd最终双best独立验证，暗光和低对比完成，SOL与反光训练中
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-experts-and-conord-original-test
    title: 本人要求测试并纠正专家应测各自场景；双best及同场景E0对照、分档结果独立重算与剩余队列
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-1100-ordinal-and-expert-progress
    title: 两机实时核查；SOL第50轮完成及双best测试，反光第13轮完成并自动开始对应场景测试
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-1145-ordinal-router-preparation
    title: 本人确认复用专家训练来源；有序代价矩阵与双best路由实现、98项CPU回归、A100真实图片短流程及正式矩阵启动
    author: agent:jarvis
  - resource: command://ssh/2026-11-20-1245-router-complete-and-pooled-baseline
    title: 路由17轮完成与逐图指标独立重算；本人提出全部场景联合训练baseline，同E0初始化、真实GPU短测及A100正式启动
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-20-1448-pooled-baseline-progress
    title: 实时进程、CSV与三份checkpoint核查；pooled完成3轮验证，第4轮训练接近结束，双best分别为第2与第1轮
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-20-1531-pooled-router-comparison
    title: 本人指出baseline已超过路由；核查5轮验证与冻结路由报告，同按Macro-MAE选模时单份pooled权重五项指标均略优
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-21-0009-pooled-completion
    title: 策略讨论前只读核查；旧v1.1 pooled已完成14轮与双best独立验证，未测试
    author: agent:jarvis
  - resource: classification-review.md
    title: 五级分类标签、标注版本与主标注库
  - resource: classification-mae-plan.md
    title: 11月12日的SigLIP2正则化配方与旧形态分类实验
  - resource: ../../research/cyanobacteria-ordinal-classification/调研报告.md
    title: 有序分类文献、损失交互与后续对照建议
---

# 蓝藻五级严重程度分类训练

## v1.1.2：NIMA原图重训（2026-11-22，25轮早停完成）

本人确认v1.1.2标注完成并要求重新训练NIMA；消息中的“NIAM”按本轮已选NIMA理解。18:17:46从独立v1.1.2在线库取得一致SQLite快照：754张上一版人工与NIMA预测有分歧的图片全部复核，其中400张改类；其余3407张沿用冻结的v1.1.1人工基线。4161张有效标签取`coalesce(label, original_label)`，0—4级总数为`[724,754,1883,686,114]`。在线后续修改继续单独保存。

本轮继承v1.1.1清单的图片来源、顺序和日期组，614张缺少可靠日期的图片继续排除。各行标签、版本和来源与冻结库逐张核对；训练、验证、测试分别有178、67、77张标签变化。划分如下：

| 集合 | 图片数 | 日期数 | 0无水华 | 1无明显水华 | 2轻度 | 3中度 | 4重度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| expert_train | 2128 | 37 | 393 | 343 | 927 | 406 | 59 |
| val | 710 | 25 | 122 | 138 | 313 | 117 | 20 |
| test | 709 | 22 | 126 | 106 | 331 | 128 | 18 |

模型采用SigLIP2 Base五视图与NIMA式EMD，沿用既有全场景原图配方，从同一外部图像预训练重新初始化分类头、优化器及EMA。骨干／头学习率为5e-6／1e-4，最低5e-7；冻结骨干5轮、预热3轮，batch2×累积6、16-mixed、种子42，保留RandAugment、MixUp、EMA和辅助任务。类别权重从本轮训练标签重新计算。最多60轮，验证Macro-MAE早停patience12，分别保存Macro-MAE最小、Macro-F1最大的best；完成后队列自动严格重载并独立验证双best。

177项项目CPU回归、20项工作台测试和Ruff通过。GPU短测在独立`preflight/`输出中跑两轮，每轮2个训练batch和1个验证batch，解冻骨干检查完整训练路径；两份best和last均严格重载成功，短测结果排除正式方法比较。依赖保留torch2.5.1+cu121、torchvision0.20.1+cu121、Lightning2.5.6、Hydra1.3.2、timm1.0.28。

18:22:10启动正式控制器163006，训练进程163489于18:22:23进入运行，R740 GPU1显存上限45%，各阶段启动前至少12288 MiB空闲。源码工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v112-nima-training`，分支`user/tangshaokun/classification-v112-nima-training`，提交`dbe370a79481b61b81d47dd4a7ef4174ad2fe156`已快进合入本地main；训练期间保留该工作树。v1.1.1专家队列继续使用原冻结来源运行。

正式产物根为`/data1/tsk/cyanobacteria_mae/classification-severity-v112-nima-20261121/`：`data/protocol.json`与`data/source/review.sqlite3`保存冻结数据；`preparation.json`保存划分与标签核验；`recipe-verification.json`保存配方、依赖和短测重载结果；`launch.json`、`sequence.json`记录启动与队列状态；逐轮指标在`runs/nima_emd/csv/`，训练日志在`logs/nima_emd.log`，最终独立验证在`reports/nima_emd/{macro_mae,macro_f1}/`。

本次人工复核查看了此前全量NIMA预测，其中包含固定测试来源，相关背景已写入`annotation_review_exposure`。本轮正式训练不执行测试推理，测试结果不参与选模。

### 训练完成与双best独立验证（2026-11-22 01:13）

11月22日10:09只读核查确认：训练于01:10:20完成25轮，01:12:57完成两份best独立验证，队列状态为`success/complete`，控制器与训练进程均已退出。Macro-MAE自第13轮后连续12轮未改善，按原patience12正常早停。CPU读取last为完整第25轮、global_step4450，早停wait_count12、stopped_epoch24。00:43的中间查询曾记录完成22轮、早停9/12。

| 选模指标 | 最佳轮次 | 复验Macro-F1 ↑ | 复验Macro-MAE ↓ | 复验准确率 ↑ | 跨至少两级错误 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Macro-F1 | 19 | 88.6787% | 0.110276 | 88.3099% | 6/710 |
| Macro-MAE | 13 | 87.1306% | 0.102491 | 87.6056% | 3/710 |

两份报告均使用各自所选checkpoint的EMA网络，在710张原图验证集独立复验；Macro-F1与Macro-MAE和各自训练CSV均相差小于1e-6，`test_opened=false`。报告位于正式运行根的`reports/nima_emd/{macro_f1,macro_mae}/validation_report.json`，未新增测试推理。第19轮的重度类正确19/20张，F1为92.6829%；最低F1类别为无明显水华80.1527%。

以下补齐第21—25轮同期记录，各版按各自冻结标签计分，验证标签修订背景及统一新标签旧模型参照沿用下方说明：

| 轮次 | v1.1.1 Macro-F1 ↑ | v1.1.2 Macro-F1 ↑ | v1.1.1 Macro-MAE ↓ | v1.1.2 Macro-MAE ↓ | v1.1.2准确率 ↑ |
| --- | ---: | ---: | ---: | ---: | ---: |
| 21 | 77.7104% | 87.7865% | 0.247737 | 0.133813 | 87.4648% |
| 22 | 76.2154% | 88.2609% | 0.267847 | 0.128394 | 87.8873% |
| 23 | 75.4005% | 87.9502% | 0.274062 | 0.131382 | 87.4648% |
| 24 | 73.7636% | 86.7166% | 0.291040 | 0.131533 | 86.4789% |
| 25 | 74.7460% | 83.0935% | 0.280377 | 0.192108 | 86.3380% |

第23—25轮均未刷新best；最后一轮F1回落到83.0935%、Macro-MAE升到0.192108，重度类F1从第19轮92.6829%降到70.9677%。训练期间配置未变，后续复核保留已选的第19轮与第13轮权重。统一按v1.1.2验证标签比较，旧版第13轮F1为90.6912%，新版最终最佳为88.6787%，相差2.0126个百分点。

### 前20轮结果与v1.1.1同期对照（2026-11-21 23:43）

本人先要求前10轮进度，18:42首次查询时实际完成4轮；随后要求持续汇报至第20轮，再追加与上一版同期效果比较。本次按v1.1.1 NIMA原图任务逐轮对齐，23:43已完成第20轮并结束本次持续汇报；训练继续遵循原来的最多60轮及Macro-MAE早停规则。

两版验证图片均为相同710张、相同顺序与25个日期，v1.1.2有67张验证标签修订。下表各版按各自冻结标签计分，差值为新版减旧版；F1差值单位为百分点。两次运行的模型、训练参数、batch2×累积6、冻结5轮及种子42已逐项核对一致，类别权重和presence权重随训练标签重新计算。v1.1.1在A100运行，本轮在R740 GPU1运行，耗时分别保留。

| 轮次 | v1.1.1 Macro-F1 ↑ | v1.1.2 Macro-F1 ↑ | F1差值 | v1.1.1 Macro-MAE ↓ | v1.1.2 Macro-MAE ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 21.4056% | 27.3172% | 5.9115 | 0.803595 | 0.706036 |
| 2 | 39.8382% | 33.6607% | -6.1775 | 0.623227 | 0.601467 |
| 3 | 50.9788% | 48.0533% | -2.9255 | 0.466339 | 0.513890 |
| 4 | 45.3386% | 56.5356% | 11.1971 | 0.453291 | 0.366007 |
| 5 | 49.4713% | 55.6543% | 6.1830 | 0.424353 | 0.363819 |
| 6 | 53.2583% | 60.8945% | 7.6362 | 0.376106 | 0.304988 |
| 7 | 63.5794% | 68.5514% | 4.9721 | 0.287524 | 0.232602 |
| 8 | 71.4178% | 76.7954% | 5.3777 | 0.218491 | 0.164668 |
| 9 | 75.8354% | 81.9555% | 6.1201 | 0.186137 | 0.135239 |
| 10 | 79.5226% | 85.6583% | 6.1357 | 0.168031 | 0.109283 |
| 11 | 78.7754% | 84.0573% | 5.2819 | 0.171046 | 0.123141 |
| 12 | 82.3148% | 86.7854% | 4.4706 | 0.158954 | 0.111169 |
| 13 | 82.6054% | 87.1306% | 4.5252 | 0.158479 | 0.102491 |
| 14 | 82.4349% | 86.9877% | 4.5528 | 0.161070 | 0.119803 |
| 15 | 82.4851% | 86.4029% | 3.9178 | 0.181468 | 0.135263 |
| 16 | 78.3294% | 85.4097% | 7.0803 | 0.246097 | 0.136070 |
| 17 | 81.7728% | 86.8201% | 5.0473 | 0.176011 | 0.116973 |
| 18 | 81.3722% | 86.9481% | 5.5759 | 0.184046 | 0.122270 |
| 19 | 81.4897% | 88.6787% | 7.1890 | 0.185208 | 0.110276 |
| 20 | 79.6920% | 87.8774% | 8.1854 | 0.228398 | 0.121519 |

23:43核查时已完成20轮，第21轮已启动，控制器163006、训练163489仍存活，无错误或资源等待。第20轮F1为87.8774%、Macro-MAE0.121519、准确率87.3239%，跨至少两级错误6/710张；各用自身标签时，F1比旧版同期79.6920%高8.1854个百分点。

前20轮双best已分开：Macro-F1最佳为第19轮88.6787%，同轮Macro-MAE0.110276、准确率88.3099%、MAE0.125352、QWK0.934812，跨至少两级错误6/710张；Macro-MAE最佳仍为第13轮0.102491，同轮F1 87.1306%、准确率87.6056%、MAE0.128169、QWK0.938536，跨至少两级错误3/710张。第14—16轮回落，第17—18轮回升，第19轮刷新F1，第20轮略有回落。

统一使用v1.1.2标签，旧版第13轮F1为90.6912%、Macro-MAE0.065839；新版前20轮最佳F1为88.6787%，相差2.0126个百分点，最佳Macro-MAE为0.102491。同标签对照与各版原标签的同期曲线一并保留。

CPU核验三份checkpoint完整：`best_macro_mae.ckpt`为第13轮、global_step2314；`best_macro_f1.ckpt`为第19轮、global_step3382；`last.ckpt`为第20轮、global_step3560。各自监控分数与CSV一致，last中的早停wait_count为7、patience为12。核验元数据保存在对照目录的`snapshot.json`与`summary.json`。本次采用训练期EMA验证指标；整队列结束后自动严格重载双best并独立验证。

第6—8轮记录耗时约8.5—9.0分钟，第9轮为21.5分钟。第9轮末尾观察到数据处理等待、一个验证加载进程50个线程、主进程等待且GPU瞬时负载为0；同一数据进程近两分钟仍新增读取约167MB，之后本轮正常完成。线程争用为排查方向，未确认根因；未修改运行源码或配方。第10—20轮记录耗时分别为29.4、25.4、22.6、18.2、21.9、19.3、27.1、29.3、30.3、15.0、5.4分钟，后两轮速度明显回升。

#### 旧版第13轮按v1.1.2标签重计分

复用冻结库中保存的v1.1.1 NIMA第13轮EMA逐图预测，按annotation_id与source_id逐张匹配上述710张验证图。旧标签上的独立重算F1 82.605409%、Macro-MAE0.158479173与原验证报告均相差小于1e-6；同一份预测按v1.1.2标签重计分为：

| 指标 | v1.1.1标签 | v1.1.2修正标签 |
| --- | ---: | ---: |
| Accuracy ↑ | 81.2676%（577/710） | 89.4366%（635/710） |
| Macro-F1 ↑ | 82.6054% | 90.6912% |
| Macro-MAE ↓ | 0.158479 | 0.065839 |
| MAE ↓ | 0.200000 | 0.107042 |
| QWK ↑ | 0.903446 | 0.951410 |
| 跨至少两级错误 ↓ | 9张 | 1张 |

67张修订中有58张改为旧模型预测类别，因此旧权重按新标签计分也会提高。这个值作为后续同一套v1.1.2标签上的旧模型参照；同期曲线继续保留各版原始训练记录。本次仅复用已保存的验证预测，没有新增推理或读取测试图片。

对照产物位于正式运行根的`comparisons/v111-v112-first20/`：`baseline.json`保留旧版25轮CSV，`recipes.json`保存两版配置，`snapshot.json`保存本轮查询，`same_epoch_metrics.csv`与`same-epoch-curves.{png,svg}`同步实际完成轮次，`old-model-rescored-v112.json`保存统一标签重计分；曲线紫色虚线及`summary.json`保留同新标签的旧最佳参考。旧版来源为A100的`/home/zhoujunyu/tsk-classification-severity-v111-losses-20261121/runs/nima_emd/`；本机交付目录为`tmp/cyanobacteria/v112-nima-first20/`。最初18:42四轮查询保留在正式根`progress-20261121-first10.json`。

## v1.1.1 NIMA场景专家与路由（2026-11-21）

11月22日补测的同场景基线、专家原图能力、重度类退化及标签版本影响，见[NIMA场景专家效果诊断](../../research/cyanobacteria-ordinal-classification/expert-generalization-20261122/调研报告.md)。

本人要求准备专家及后续路由，并明确“就选一种就行，就用这个NIMA的”。本轮只新增NIMA式EMD的暗光、低对比、反光浪纹三个专家和同损失的全场景pooled baseline，完成后训练一套EMD代价路由。pooled独立比较，路由只在三个专家之间选择。已完成的原图筛选中，NIMA第13轮EMA在710张验证图上Macro-F1为82.6054%、Macro-MAE为0.158479，为此次选择的依据；场景微调成绩待正式训练取得。

三个专家和pooled共同从上述NIMA第13轮EMA网络初始化，重新建立优化器与EMA。骨干／头部学习率为1e-6／2e-5，最低1e-7；不冻结骨干，预热3轮，在线仅几何增强。保留原SigLIP2 Base五视图、MixUp、EMA及presence／text辅助任务，batch2×累积6、16-mixed、种子42；最多60轮，Macro-MAE早停patience12，保存Macro-MAE／Macro-F1双best并分别严格重载验证。

场景图片复用已有三场景×三强度缓存，标签逐源替换为冻结的v1.1.1，242个已入划分来源的标签发生更新。训练／验证／测试来源仍为2128／710／709张，对应37／25／22个日期组，来源与顺序逐项匹配原清单。单专家训练6384、验证2130张；pooled训练19152、验证6390张。低对比参考图的四个来源均属外层训练集。测试集只保留清单，训练和路由开发不加载测试图片。

路由冻结三个专家，以各专家Macro-MAE所选EMA生成逐图概率矩阵。对真值等级y，沿五级顺序计算NIMA距离 `D=||CDF(p)-CDF(one_hot(y))||₂/√5`，以`1-D`为专家效用，拟合类别加权MSE；专家编号本身不作有序标签。warmup包含EMD代价不同的样本，保留全错样本，TCP辅助项权重为0。先训路由头5轮，再解冻SigLIP2最后两个block训12轮，top-one推理只调用所选专家。沿用此前允许的训练来源复用策略，路由训练限于外层训练日期，验证／测试日期隔离。

运行根：`/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121`。`data/`用于分类器，`router-data/`用于路由，后者的expert_train清单仅供训练量统计；`preparation.json`保存换标、来源与日期检查。共同初始化在`initialization/nima_emd_epoch13_ema.pt`，保留原选模轮次与EMA前缀。版本化入口为`scripts/run_nima_experts.py`，依次训练三个专家与pooled、独立验证双best、训练路由、严格重载并做单图推理。

验证：172项CPU回归通过，6项可选GPU未选，修改文件Ruff与diff检查通过。独立`smoke/`仅用20个训练来源、10个验证来源做两轮工程短测，三个专家和pooled全部完成，双best独立EMA验证与训练所选成绩相符；随后完成路由1＋1轮训练、双best导出及新进程严格重载的top-one推理，实际只执行一个分类专家。独立NumPy重算90张矩阵图片×三个专家的EMD，270项最大差为6.33e-8，双best的EMD oracle及路由regret均吻合，测试集未打开。证据在`smoke-verification.json`及`verify_smoke.py`，短测不参与方法排名。另修正队列续训时初始化与完整checkpoint参数的互斥，专门回归及上述完整CPU回归通过。

正式队列于北京时间12:32:12在R740 GPU0启动，来源工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-nima-experts-router`，分支`user/tangshaokun/classification-v111-nima-experts-router`，提交`652a8bbf622db13d26850f4407456fe8f06a34cd`；已合入本地main，标注模块的其他改动保留。启动时工作树干净，控制器3138928与暗光训练3139275均存活，状态`train_dark_shadow`，无错误或资源等待，首轮进行中。GPU显存上限30%，每阶段启动前至少8192MB空闲；运行期间保留源码工作树。后续顺序为低对比、反光浪纹、pooled，再自动训练路由。配置与启动证据在`recipe-verification.json`、`launch.json`，进度在`sequence.json`、`runs/<scene>/csv/`和`logs/`。

本人在16:23进度汇报后明确要求“停了吧，训练其他的”。16:38:15向精确核对命令的暗光训练3139275和控制器3138928发送SIGINT，16:38:19原训练退出，整个自有进程组随后确认已退出。暗光保留8个完整轮次，第9轮的未完成训练不计成绩；低对比、反光浪纹、pooled和路由继续按原顺序接续。以下为2130张暗光验证图（三档强度合计）的训练期EMA指标：

| 轮次 | 训练Macro-F1 ↑ | 验证Macro-F1 ↑ | 验证Macro-MAE ↓ | 验证QWK ↑ | 跨至少两级错误率 ↓ | 每轮耗时 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 77.6042% | 79.6318% | 0.196777 | 0.881157 | 2.0657% | 14.94分 |
| 2 | 79.0851% | 80.5227% | 0.194376 | 0.889248 | 1.7371% | 13.84分 |
| 3 | 81.3546% | 79.5194% | 0.193182 | 0.888788 | 1.6432% | 63.98分 |
| 4 | 82.3853% | 79.5420% | 0.191868 | 0.891811 | 1.5023% | 35.86分 |
| 5 | 83.2978% | 77.6866% | 0.206722 | 0.888759 | 1.4554% | 20.38分 |
| 6 | 83.8715% | 78.2772% | 0.222584 | 0.890019 | 1.4085% | 25.93分 |
| 7 | 84.5392% | 78.2521% | 0.226176 | 0.892045 | 1.3615% | 24.08分 |
| 8 | 84.9673% | 77.6851% | 0.237682 | 0.886788 | 1.5962% | 20.92分 |

最佳Macro-F1来自第2轮80.5227%，最佳Macro-MAE来自第4轮0.191868，分别保存。最近四轮训练loss从0.130314降至0.120584，验证loss从0.137651升至0.149904，训练指标改善而验证回落，已有过拟合迹象。重度类验证F1从第2轮88.6792%降至第8轮76.5957%，是退步最明显的类别。停止前早停计数为4/12；本次根据本人指令提前结束。

第3轮曾耗时63.98分，第4轮35.86分，最近四轮已恢复到20—26分／轮。16:23已CPU重载last和两份best，三者完整轮标记均为true：last对应完成第8轮（epoch字段7、global_step4256），Macro-MAE best对应第4轮，Macro-F1 best对应第2轮；last保存的早停best_score为0.1918675303。速度波动继续保留观察，线程争用仍未确认为根因。

停止及接续记录在运行根的`user-stop-dark.json`和`continuation-after-dark.json`；`control/stop-dark-20261121T083815Z/`保留停止前sequence、停止前及中断后的manifest、完整第8轮last副本和一次性收尾脚本。三份checkpoint再次CPU核对完整，最佳轮次及成绩与CSV一致。暗光以`completion_reason=user_requested_stop`、`training_stopped_by_user=true`登记手动结束，供下游验证及路由使用；原始interrupted状态保留在上述快照中。

16:41:34以相同源码`652a8bbf622db13d26850f4407456fe8f06a34cd`和同配方加`--resume`恢复队列，控制器3981665。暗光两份best已严格重载EMA并完成2130张场景验证，测试集未打开。Macro-F1 best复验F1为80.5227%、Macro-MAE为0.194376。第4轮Macro-MAE best的默认离线结果为Macro-MAE0.190801、F1 79.5919%，与该轮训练CSV的0.191868／79.5420%存在小幅差异；16:51确认对齐训练确定性参数后的独立复验已完成，Macro-MAE为0.191867533、F1为79.542004%，两项均与训练CSV相差小于1e-6。复验输出与启动记录保存在`reports/dark_shadow/macro_mae_deterministic/`和`revalidate_dark_mae_deterministic.json`，原默认输出也保留；本次未修改正在运行队列的冻结源码。

16:44:06队列已进入`train_low_contrast`，训练3990735于16:44:14开始。实际manifest核对`model.method=nima_emd`、场景low_contrast、训练6384张／验证2130张、从共同NIMA第13轮EMA网络初始化、源码工作树干净。首轮已记录至少100次优化器更新，预热期骨干／头部学习率分别为3.3333e-7／6.6667e-6，状态running，无错误或资源等待。反光浪纹、pooled和路由继续自动接续。

本次本人再次确认专家和路由是否都加入NIMA。已明确说明当前公式：专家和pooled直接优化NIMA-EMD；路由以`1−EMD`为监督目标，优化类别加权MSE。当前路由采用NIMA代价监督，尚未正式开训。

### 23:52进度：低对比15轮早停，反光浪纹首轮训练

11月21日23:52只读核查R740队列、逐轮CSV、低对比三份checkpoint及双best独立验证报告。低对比23:36训练成功结束，23:39完成双best验证并自动接续反光浪纹；控制器3981665与反光训练1228169均存活，当前阶段为`train_glare_wave`，未见错误或资源等待。三名专家仍使用冻结的v1.1.1标签。

| 任务 | 当前进度 | 训练期最佳Macro-F1 ↑ | 训练期最佳Macro-MAE ↓ |
| --- | --- | ---: | ---: |
| 暗光 | 按本人要求停于8个完整轮次，双best已验证 | 第2轮80.5227% | 第4轮0.191868 |
| 低对比 | 15轮正常早停，双best已验证 | 第5轮78.8377% | 第3轮0.197774 |
| 反光浪纹 | 23:39启动，第1轮训练中，尚无完整验证结果 | — | — |
| pooled | 排队，等待反光浪纹结束 | — | — |
| 路由 | 排队，等待专家与pooled队列结束 | — | — |

上述最佳值分别来自各自2130张场景验证图的训练期EMA指标，两个指标独立选模。低对比第3轮之后连续12轮Macro-MAE未改善，按patience12正常早停；第15轮F1为76.3004%、Macro-MAE为0.254719。CPU重载核对last为第15轮、global_step7980，早停wait_count12、stopped_epoch14；Macro-MAE best为第3轮、global_step1596，Macro-F1 best为第5轮、global_step2660，与CSV和manifest一致。

低对比两份best均已严格重载并独立验证2130张图：Macro-MAE best复验F1为78.5122%、Macro-MAE为0.197773701，与训练记录相符；Macro-F1 best默认复验F1为78.7947%、Macro-MAE为0.209535，比训练记录的78.8377%低0.0430个百分点，保留两套原始结果。两份报告均为`test_opened=false`。

反光浪纹最新已落盘优化器记录为step299，即至少300次更新；单轮计划532次更新，尚未产生验证成绩。GPU0即时利用率67%，训练进程存活。低对比前10轮约13.8—21.3分钟／轮，后5轮约37.1—64.5分钟／轮，速度波动仍在；未修改运行配方。后续继续按原队列自动执行pooled与NIMA代价路由。

### 11月22日01:20进度：反光浪纹完成2轮，第3轮进行中

01:20再次只读核查队列、CSV、TensorBoard、进程与数据加载活动。反光浪纹已完成2轮，每轮验证2130张场景图；两项最佳仍为第1轮。本次未新增独立验证推理。

| 轮次 | 验证Macro-F1 ↑ | 验证Macro-MAE ↓ | 验证准确率 ↑ | 验证QWK ↑ | 跨至少两级错误 | 记录耗时 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 81.0515% | 0.164286 | 78.9671% | 0.900080 | 18张 | 50.3分钟 |
| 2 | 79.4812% | 0.198191 | 79.3897% | 0.898576 | 23张 | 30.2分钟 |

第2轮相对首轮F1下降1.5703个百分点、Macro-MAE增加0.033905。队列仍为`train_glare_wave`，控制器3981665与训练1228169存活。CSV最新step1499；TensorBoard在01:17:42已记录step1579，按每轮532次更新计算，第3轮至少完成516次更新，约97.0%，该轮验证成绩尚未落盘。

速度仍有波动。GPU0两次短采样均为0%，数据加载进程在随后3秒内仍新增读取约1.6MB并消耗CPU，数据处理仍在推进；日志未出现错误，本次未改配方或重启。暗光仍为本人手动停止的8轮，低对比仍为15轮正常早停；pooled运行目录尚未创建，路由尚未启动，继续等待专家队列自动接续。

## v1.1.1八项有序损失对照（2026-11-21）

本人要求把此前提到的未试候选都安排训练，与E0对照，随后明确选择“先完成八项损失对照”。本轮范围为SORD、CE＋CDF/RPS、NIMA式EMD、CORAL、CORN、SugarViT式三项KL、SLACE、CE＋期望分数MSE；完整DeQA-Score、Q-Scorer、ArtiMuse另留后续。原“先讨论、不训练”的限制据本轮授权结束；范围确认见[事前判断与回答](../lifekernel-pre-question-judgments.md#2026-11-21--未试分类候选的实验范围)。

**北京时间14:11核查：六项完成双best独立验证，两项训练中。** CE＋RPS、CORN、SORD、NIMA式EMD、Sugar KL、SLACE已完成；KL共40轮，SLACE共24轮，两者均已严格重载双best，独立验证与CSV所选成绩一致。CE＋期望分数MSE已自动接续，尚未完成首轮验证。原生CORAL完成37轮，当前Macro-F1 37.5032%、Macro-MAE0.492258；阈值学习率追加对照仍按本人要求暂停于第5轮，单独报告。本轮为固定超参、种子42的首轮筛选，全部在相同710张v1.1.1验证图片上计分，测试集保持封存。

以下两列分别取各自选模指标的best，CORN、SORD及E0的两列对应不同checkpoint；均已重新加载EMA权重独立验证：

| 方法 | 完整训练轮数 | 最佳Macro-MAE ↓（轮次） | 最佳Macro-F1 ↑（轮次） |
| --- | ---: | ---: | ---: |
| E0参考 | 28 | 0.175158（16） | 80.6302%（17） |
| CE＋RPS | 28 | 0.169200（16） | 81.5415%（16） |
| CORN | 26 | 0.157393（14） | 81.8059%（16） |
| SORD | 25 | 0.165398（13） | 81.5251%（22） |
| NIMA式EMD | 25 | 0.158479（13） | 82.6054%（13） |
| SugarViT三项KL | 40 | 0.193625（28） | 74.7199%（40） |
| SLACE | 24 | 0.168053（12） | 80.1027%（17） |

当前CORN的最佳Macro-MAE最低，相对E0降低约10.1%；NIMA的最佳Macro-F1最高，比E0提高1.9752个百分点。SLACE的最佳Macro-MAE优于E0，最佳F1略低；KL两项最佳均落后于E0。本人已明确后续专家／pooled及路由只选NIMA，见上节。

按主指标Macro-MAE选中的同一份模型比较其他指标：

| 方法／轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | QWK ↑ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| E0／16 | 0.175158 | 80.3065% | 0.205634 | 0.902408 | 1.2676% |
| CE＋RPS／16 | 0.169200 | 81.5415% | 0.198592 | 0.906183 | 1.1268% |
| CORN／14 | 0.157393 | 81.5890% | 0.208451 | 0.903755 | 0.8451% |
| SORD／13 | 0.165398 | 80.7658% | 0.214085 | 0.901706 | 0.8451% |
| NIMA式EMD／13 | 0.158479 | 82.6054% | 0.200000 | 0.903446 | 1.2676% |
| SugarViT三项KL／28 | 0.193625 | 72.8225% | 0.245070 | 0.894400 | 1.4085% |
| SLACE／12 | 0.168053 | 78.9904% | 0.236620 | 0.892968 | 0.9859% |

### 各方法同期曲线（10:41快照）

本人要求按轮次比较各方法并画折线图。从两机正式CSV采集E0及八项损失的完整轮验证指标，以从1开始的训练轮次对齐。当前7个方法有有效曲线；CORAL采用修正后的原生阈值计数，旧15轮错误解码结果排除。SLACE、CE＋期望分数MSE尚待启动。曲线保留原始波动，止于各方法实际完成轮次。

四面板图上排为前10轮、下排为完整记录，左列Macro-MAE、右列Macro-F1；E0为黑色虚线，阴影为前5轮骨干冻结阶段。第10轮的直接同期比较如下：

| 方法 | 第10轮Macro-MAE ↓ | 第10轮Macro-F1 ↑ |
| --- | ---: | ---: |
| E0 | 0.190448 | 75.5249% |
| CE＋RPS | 0.189659 | 75.6593% |
| CORN | 0.195821 | 74.2547% |
| SORD | 0.171023 | 77.7920% |
| NIMA式EMD | 0.168031 | 79.5226% |
| SugarViT三项KL | 0.316481 | 57.9245% |
| CORAL原生解码 | 0.562673 | 32.3695% |

第10轮NIMA的两项指标领先，F1比E0高3.9977个百分点；SORD的F1高2.2671个百分点。KL到第24轮F1为70.1297%，E0同期77.0198%，差6.8901个百分点；对应Macro-MAE分别为0.210566／0.220409。CORAL第17轮F1为33.9395%，E0同期80.6302%，仍明显偏低。完整曲线显示NIMA、CORN在第13—16轮达到各自主指标best后回落，SORD的后期曲线较平稳。图固定为10:41快照，训练继续。

交付图为[PNG](../../../tmp/cyanobacteria/v111-loss-comparison-20261121-1041/loss-curves.png)、[SVG](../../../tmp/cyanobacteria/v111-loss-comparison-20261121-1041/loss-curves.svg)，逐轮对照为[CSV](../../../tmp/cyanobacteria/v111-loss-comparison-20261121-1041/same_epoch_metrics.csv)。持久副本在R740原损失运行根的`comparisons/20261121-1041/`，同时保留`curves.json`、`summary.json`和绘图脚本`plot_curves.py`；本机交付目录为`tmp/cyanobacteria/v111-loss-comparison-20261121-1041/`。09:33和10:18旧快照保留。

### SugarViT三项KL进度（10:41）

A100的`sugar_kl`已完成24轮，控制器2726607、训练3223496均存活，没有显存等待或错误。第24轮同时刷新当前双best：Macro-MAE0.210566、Macro-F1 70.1297%，MAE0.264789、QWK0.888641、跨至少两级错误率1.5493%。此处为训练期验证记录，最终双best独立重载验证尚待训练结束。

| 轮次 | KL Macro-MAE ↓ | E0同期 Macro-MAE ↓ | KL Macro-F1 ↑ | E0同期 Macro-F1 ↑ |
| --- | ---: | ---: | ---: | ---: |
| 9 | 0.315689 | 0.191342 | 57.4194% | 73.8966% |
| 12 | 0.284856 | 0.186369 | 61.0279% | 77.1524% |
| 20 | 0.229395 | 0.211254 | 67.3639% | 78.7122% |
| 24 | 0.210566 | 0.220409 | 70.1297% | 77.0198% |

KL的F1同期差距从第12轮16.1245个百分点缩小到第24轮6.8901个百分点；第24轮Macro-MAE较E0同轮低0.009843。保留原配置继续完成本次筛选，原有Macro-MAE早停patience12与双best规则不变，测试集未打开。原始曲线及同期差值位于A100运行根的`comparison.json`与`runs/sugar_kl/csv/`；后续队列仍为SLACE、CE＋期望分数MSE。

### CORAL解码修正与独立重跑

最初统一argmax的适配存在缺陷：CORAL共享分数的四个偏置在第15轮为`[1.12485,0.84454,0.39593,0.11108]`，将阈值概率转为五类概率再argmax，在该偏置范围下仅能选中0、4级；正式验证中间三级F1均为0。此次异常归因于Jarvis引入的解码适配错误，旧成绩退出方法排名。原训练损失与梯度不变，但选模、早停受错误预测影响，因此完整重启该项。

旧任务已停止，保留15轮CSV、best、last及`coral-decoder-correction.json`。修正后采用作者原生的四个原始阈值logit大于0的计数，覆盖0—4级；训练指标、双best选模、独立EMA验证与断点恢复统一使用该规则。源码提交`a216b2c1fd341ddd40e88a9ee817304c6e670587`已集成R740本地main，其他七项继续使用原源码，训练配方与数据不变。新增回归覆盖全部五级可达、偏置交叉、训练与离线验证一致、完整轮恢复；160项CPU测试通过、6项可选GPU未选，Ruff通过，真实图片GPU短训及严格checkpoint重载通过。09:03:16在独立运行根启动新的CORAL队列，未沿用旧任务权重或优化器。

09:07确认新任务已完成第1个完整轮，优化器global_step178；验证Macro-MAE0.753118、Macro-F1 20.8990%，五级F1均非零，中间三级已可输出。训练、控制器和逐轮比较记录器均存活，未处于显存等待。

### CORAL原生重跑仍偏低：阈值与输出头诊断

本人指出CORAL修正后仍异常偏低。只读加载第12轮best的EMA，在相同710张验证图片上重算，Macro-F1 33.0605%、Macro-MAE0.549268均复现；125张1级图有94张被判为0，130张3级图有110张被判为4。五级共享分数的均值依次为`[-5.198,-1.703,-0.666,0.377,4.245]`，已呈有序排列。

该checkpoint的四个EMA偏置为`[1.093289,0.819791,0.421272,0.145910]`，总跨度0.947379，初始跨度0.75；四条分界线挤在共享分数的`[-1.093,-0.146]`之间。固定这组偏置、对单个硬标签最小化CORAL BCE时，分数的最优解满足`sum(sigmoid(score+bias))=y`：1级最优分数−1.75156，原生计数预测0；3级最优分数0.51142，原生计数预测4。这个条件分析与实际错分方向一致，阈值尚未充分拉开是当前明确的优化瓶颈。

输出层结构及初始化与[作者CoralLayer](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/layers.py)核对一致；[四阈值损失](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/losses.py)及[原生计数](https://github.com/Raschka-research-group/coral-pytorch/blob/main/coral_pytorch/dataset.py)也逐项核查。第14轮raw／EMA偏置均有更新，学习率和优化器步数正常，参数有限；偏置沿用了共同的head LR1e-4。

为量化输出头瓶颈，独立提取第12轮EMA的训练／验证融合特征；仅使用2128张训练图片，分别重新拟合偏置、共享分数尺度＋偏置、完整线性头＋偏置，验证集只用于计分。该诊断保持骨干和融合特征固定，使用原类别加权四阈值BCE，与正式八项训练隔离；测试集不读取。运行脚本、特征、逐图汇总和拟合结果保存于新CORAL运行根的`diagnostics/20261121-thresholds/`，启动脚本为`diagnose_thresholds.py`。原CORAL正式配置继续运行。

诊断约9分28秒完成。L-BFGS最多200次迭代，均仅拟合训练集；原模型训练集计分同样使用无增强输入。结果如下：

| 第12轮固定特征的输出头 | 训练Macro-F1 | 验证Macro-F1 | 验证Macro-MAE |
| --- | ---: | ---: | ---: |
| 原EMA输出头 | 37.4414% | 33.0605% | 0.549268 |
| 仅重新拟合四个偏置 | 79.6109% | 74.9583% | 0.275927 |
| 重新拟合分数尺度＋四个偏置 | 84.9895% | 77.6777% | 0.191589 |
| 重新拟合完整线性头＋四个偏置 | 95.0187% | 71.2681% | 0.284141 |

仅调四个偏置就提高验证F1约41.90个百分点；加入一个分数缩放参数后提高约44.62个百分点，表明当前特征已具备较好的等级区分能力，输出阈值的优化是主要瓶颈。完整线性头在此无正则拟合中出现较大的训练／验证差距。独立公式检查包含随机软标签和原类别权重，与作者log-sigmoid公式的损失差为0、最大梯度差1.49e-8。

另做CPU控制：从相同第12轮偏置开始，固定共享分数，仅在训练集上用AdamW（weight decay0.05、无EMA）继续2000步。唯一变量为偏置学习率：

| 偏置学习率 | 训练BCE | 验证Macro-F1 | 验证Macro-MAE |
| --- | ---: | ---: | ---: |
| 1e-4 | 1.163885 | 45.6383% | 0.414373 |
| 1e-3 | 0.792067 | 72.6383% | 0.257421 |
| 1e-2 | 0.709802 | 74.4419% | 0.276188 |

诊断后建议追加CORAL阈值偏置单独使用1e-3学习率的端到端对照，其他配方保持原值；该档在此控制中Macro-MAE最低。本人随后回复“试试”，已按下节启动独立正式训练。上述拟合与学习率控制属于输出头诊断，单独保存，不计入八项正式方法的排名。

[诊断图PNG](../../../tmp/cyanobacteria/coral-threshold-diagnosis-20261121/coral-threshold-diagnosis.png)及[SVG](../../../tmp/cyanobacteria/coral-threshold-diagnosis-20261121/coral-threshold-diagnosis.svg)已生成并视觉核对；JSON、两张图、绘图脚本及学习率控制脚本均保存在上述远程诊断目录，本地交付在`tmp/cyanobacteria/coral-threshold-diagnosis-20261121/`。

### CORAL阈值学习率1e-3追加对照（11:14启动，11:43暂停）

本人澄清要暂停CORAL任务后，11:43:48向本项控制器、训练和比较记录器发送SIGINT；三个精确匹配的自有进程均已退出，队列记为interrupted，文件全部保留。最后完成5轮，Macro-F1为33.0049%、Macro-MAE为0.602742。last及Macro-MAE／Macro-F1 best三个完整checkpoint均已CPU重载，标记完整轮，epoch为5、global_step为890，包含三个优化器参数组。暂停及恢复证据保存在本运行根的`user-pause.json`；以后可用同源码、同配方加`--resume`恢复。本次只暂停阈值提速追加对照，原生CORAL独立任务及A100剩余损失队列继续运行。以下为此前启动及11:32的四轮历史快照。

本人授权后，11:14:14在R740的GPU0启动独立正式训练。四个`classifier.bias`从公共head参数组移入单独组，基础学习率设为1e-3；共享分数与其余头仍为1e-4，骨干仍为5e-6。三组均保留weight decay0.05，阈值组沿用头部的3轮预热及余弦衰减，绝对最低学习率5e-7。原生阈值计数解码与CORAL损失不变。

与原生CORAL固定配方逐项比对模型、数据、训练器、回调、监控指标及初始化配置，仅新增`model.threshold_lr=0.001`；独立工作树、运行目录和数据软链接路径已归一后核对。仍用同一份v1.1.1冻结清单（2128／710／709张，37／25／22个日期组）、同一SigLIP2外部预训练、种子42、冻结5轮、batch2×累积6、16-mixed、增强、MixUp、EMA和辅助任务；从新头、新优化器和新EMA开始。最多60轮，以验证Macro-MAE早停patience12，训练后独立验证Macro-MAE／Macro-F1双best。测试集保持封存。

- 源码：`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-coral-threshold-lr`，分支`user/tangshaokun/classification-v111-coral-threshold-lr`，提交`e8b595943e0dd31da915c51d8a73af0b76142131`；已快进集成R740本地main，原标注工作区的其他改动保留。正式启动时来源工作树干净，后台进程占用期间保留。
- 正式运行根：`/data1/tsk/cyanobacteria_mae/classification-severity-v111-coral-threshold-lr-20261121`。`data`软链接到原v1.1.1 E0冻结数据；原始CORAL运行根继续保留并训练，用于同期比较。
- GPU0显存上限30%、启动前至少8192MB空闲；实际检查有9167MB空闲，显卡同为RTX 3090。11:14:59确认控制器2827390、训练2827734、比较记录器2827391均存活，状态running，无资源等待或错误。
- 启动参数为`scripts/run_ordinal_sequence.py --methods coral --coral-threshold-lr .001`，其余见`launch.json`。该参数进入队列身份及完整轮恢复契约；默认未指定时保留原两组优化器。新增三组预热、余弦、无预热解冻重置及恢复回归。

验证：164项CPU回归通过，6项可选GPU未选，Ruff通过。使用真实图片、真实预训练、骨干不冻结完成3轮×4训练batch＋1验证batch的隔离GPU短测；last为global_step12、EMA更新9次，偏置确有更新，检查点保存三个参数组，基础学习率为`[5e-6,1e-4,1e-3]`，阈值组恰含四个偏置组成的一个Parameter。严格重载EMA后，在同一短测验证batch的原生预测和两项监控指标均与训练记录一致。

11:17:07正式CSV记录的预热期骨干／其余头／阈值组实际学习率为`1.6667e-6／3.3333e-5／3.3333e-4`；11:29确认阈值组已达到基础学习率1e-3，其余头为1e-4。

**11:32:38核查前四个完整轮次：新CORAL完成4轮，控制器、训练和比较记录器均存活，无错误或资源等待。** 新CORAL四轮Macro-MAE依次为0.736932、0.808562、0.733557、0.655659，第2轮回落后连续两轮改善。下表统一取第1—4轮的训练期验证记录，各轮F1均为Macro-F1；末列为第4轮Macro-MAE，按该列升序排列。

| 方法 | 第1轮F1 | 第2轮F1 | 第3轮F1 | 第4轮F1 | 第4轮Macro-MAE ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| SORD | 44.53% | 57.13% | 59.83% | 64.33% | 0.3070 |
| CORN | 34.18% | 48.05% | 49.38% | 61.03% | 0.3393 |
| CE＋RPS | 37.53% | 40.92% | 47.94% | 52.67% | 0.4156 |
| E0 | 36.13% | 40.14% | 46.16% | 51.59% | 0.4259 |
| NIMA式EMD | 21.41% | 39.84% | 50.98% | 45.34% | 0.4533 |
| SugarViT式KL | 41.72% | 33.96% | 43.76% | 44.62% | 0.4709 |
| CORAL，阈值LR1e-3 | 22.03% | 19.64% | 22.79% | 28.37% | 0.6557 |
| CORAL，原阈值LR1e-4 | 20.90% | 18.49% | 20.65% | 22.82% | 0.7377 |

第4轮新CORAL相较原版F1提高5.5456个百分点、Macro-MAE降低0.082014；同期E0的F1高出新CORAL23.2206个百分点。SORD和CORN在这个早期窗口领先；新CORAL的阈值提速已带来改善，仍与其余候选存在较大差距。前5轮骨干冻结；该项随后按本人要求暂停于第5轮，未进入第6轮解冻阶段。

该快照中原版CORAL完成23轮、继续运行；Sugar KL完成33轮，第33轮F1为73.0187%、Macro-MAE0.199694，当前最佳Macro-MAE为第28轮0.193625。SLACE、CE＋MSE仍待Sugar KL结束后接续。CE＋RPS、CORN、SORD、NIMA均已完成训练，表中统一使用其历史第1—4轮记录。

四轮[曲线PNG](../../../tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/first-four-curves.png)、[SVG](../../../tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/first-four-curves.svg)和[逐轮CSV](../../../tmp/cyanobacteria/coral-threshold-lr-first-four-20261121-1132/same_epoch_metrics.csv)已生成；同目录保留`curves.json`和`plot_curves.py`，原始证据仍在两机各运行根的逐轮CSV。测试集保持封存。

准备记录见`preparation.json`，唯一配方差异与依赖版本见`recipe-verification.json`，短测及重载证据见`smoke-verification.json`和`smoke/`。正式运行仍由`sequence.json`、`runs/coral/`、`logs/coral.log`与`reports/coral/{macro_mae,macro_f1}/`追踪；`comparison.json`和`comparison.md`每分钟保存相对E0的同期指标，原始CORAL另从其独立运行根对齐。此次追加对照单独报告。

### 固定方法参数与状态

| 方法 | 固定目标或参数 | 10:41状态与队列 |
| --- | --- | --- |
| CE＋CDF/RPS，`ce_rps` | 原E0 CE＋1.0倍Squared-CDF；四个有效边界取均值 | R740完成28轮及双best验证 |
| CORAL，`coral` | 共享线性分数＋四个独立偏置，四阈值BCE求和；原生阈值计数解码 | R740修正后完成17轮，训练中 |
| CORN，`corn` | 四条件logit，按有效样本／阈值对数归一化 | A100完成26轮及双best验证 |
| SORD，`sord` | `q(i|y)∝exp(-abs(i-y))`，α1 | A100完成25轮及双best验证 |
| NIMA式EMD，`nima_emd` | r=2的CDF均方根距离；单人标签用点分布 | A100完成25轮及双best验证 |
| SugarViT式三项KL，`sugar_kl` | 标签分布KL＋高斯期望KL＋相邻移位对称KL；σ0.6，三项系数均1 | A100完成24轮，训练中 |
| SLACE，`slace` | 作者SLACE_max的频次邻近目标与累计概率CE，α1 | A100后续第1项 |
| CE＋期望分数MSE，`ce_mse` | 原E0 CE＋0.1倍0—4级期望分数MSE | A100后续第2项 |

历史启动：02:33:22，R740启动CE＋RPS；02:34:19，A100启动CORN。02:40时两项分别完成1／2轮，正式双best与last均为完整轮。首轮E0／CE＋RPS／CORN的Macro-MAE为0.793610／0.668529／0.702444，Macro-F1为36.1332%／37.5342%／34.1825%；CORN第2轮Macro-MAE0.466307、Macro-F1 48.0525%。逐轮同期差值继续由运行根的比较文件保存。

### 共同条件与必要差异

直接复用21:04冻结的v1.1.1清单、标签、日期组和来源顺序，训练／验证／测试为2128／710／709，614张缺少可信日期继续排除。R740的`data`链接到原E0冻结数据；A100仅重定位逐图`image`路径，其他行值保留，逐项核对三个集合的数量与五级分布，记录于`preparation.json`。在线复核的后续改动不进入本轮。

沿用SigLIP2 Base五视图及同一官方图像预训练、文本原型、增强、MixUp、EMA和辅助任务；每项重新初始化分类头、优化器与EMA，未从已训练E0 checkpoint初始化。batch2×累积6、16-mixed、确定性训练、梯度检查点；骨干／头学习率5e-6／1e-4，最低5e-7，weight decay0.05，冻结5轮、预热3轮、最多60轮。保存验证Macro-MAE／Macro-F1双best，Macro-MAE早停patience12，完成后自动独立验证两份best。`recipe-verification.json`核对候选公共配置与E0一致。

CE两项保留E0原有逐维类别加权与均匀平滑0.1。替换目标按原始类别的训练频次加权；SORD、高斯标签替换均匀平滑，其余有序目标用硬标签。MixUp按硬标签损失的加权期望扩展；CORN保留按当前microbatch有效风险对数归一化的公式。SLACE将精确的训练类别计数保存进checkpoint，不用验证频次或批内估计。存在性辅助项仍沿用`label>0`的历史约定。

**E0与七项候选采用五类概率argmax；修正后的CORAL采用原始阈值logit大于0的计数。** CORAL的训练损失使用原始阈值logit；其诊断概率对累计概率取前缀最小值后转为五类概率，不参与原生阈值计数。CORN以条件概率连乘得到累计概率，再取五类argmax。独立验证另存期望等级、四舍五入预测、阈值计数预测及对应指标，作为解码诊断。Sugar KL使用作者的相邻截断向量归一化，不作首尾环绕。完整公式、配置差异与文献来源在代码仓库`docs/classification-v111-loss-sweep.md`。

两机依赖均为torch2.5.1+cu121、Lightning2.5.6、Hydra1.3.2、timm1.0.28。本人随后允许升级依赖；本轮已用等价三角矩阵乘法解决CUDA浮点累加在严格确定性模式下的兼容问题，保留原环境。两台GPU吞吐与浮点结果可能不同，成绩记录保留实际主机。训练源码提交`8f957f4ce1bca5670a16009b9f579ab6cdf5979e`，已快进集成R740本地main；主标注工作区的其他改动保留，本次训练未操作标注服务。

### 运行与后续查询入口

| 主机／10:41状态 | 正式运行根 | 控制器／训练／比较记录器PID |
| --- | --- | --- |
| R740旧队列：CE＋RPS成功，CORAL修正前已中断 | `/data1/tsk/cyanobacteria_mae/classification-severity-v111-losses-20261121` | 原1071289／1785969／1071290，均已退出 |
| R740新CORAL，GPU1，显存分配上限45% | `/data1/tsk/cyanobacteria_mae/classification-severity-v111-coral-native-20261121` | 2371370／2371679／2371371，均存活 |
| A100 Sugar KL，GPU1，显存分配上限15% | `/home/zhoujunyu/tsk-classification-severity-v111-losses-20261121` | 2726607／3223496／2726608，均存活 |

R740开发工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-loss-sweep-20261121`，分支`user/tangshaokun/classification-v111-loss-sweep`；A100的`code/`由同一提交的Git bundle克隆，两个队列启动时源码均干净。工作树在后台训练期间保留。运行源码、命令、PID与启动时间在`launch.json`；状态在`sequence.json`，每项训练在`runs/<method>/`，日志在`logs/`，独立验证输出在`reports/<method>/{macro_mae,macro_f1}/`。

新CORAL使用独立工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-coral-decoder`，分支`user/tangshaokun/classification-v111-coral-decoder`；正式启动时提交`a216b2c`、源码干净。新运行根保留`smoke-status.json`、`smoke/`，正式训练位于`runs/coral/`；原运行根保留CE＋RPS有效结果和CORAL旧产物，未覆盖。两个原工作树均为后续结果复现保留，新工作树由训练进程占用。

`scripts/compare_loss_curves.py`每分钟更新运行根的`comparison.json`与`comparison.md`，合并恢复前后的CSV，保存前10轮及后续各轮的五项验证指标、两种best和相对E0同期差值。R740读取原E0的28轮CSV，A100读取同一CSV副本`baseline/`。本轮测试集保持封存；E0参考为下一节已完成的v1.1.1验证结果。

验证完成：157项完整CPU回归通过，6项可选GPU测试未选；末次定向回归42项通过，Ruff通过。八项均完成真实预训练、未冻结骨干、2轮×每轮2个训练batch＋1个验证batch的独立GPU短测；A100另完成CORN同样短测。短测保留在`smoke-v2/`、`smoke-v3/`和A100的`smoke-corn/`，与正式输出隔离。首次短测暴露CUDA确定性限制，后续发现中文运行记录的编码问题；已修正等价运算并显式设置UTF-8，正式启动前全部通过。队列在每项训练及独立验证前检查空闲显存，遇子进程错误停止并保留状态，支持同源码、配置与完整轮checkpoint恢复。

## v1.1.1：分歧复核后的E0重训（2026-11-20）

本人要求将重新标注后的版本记为 **v1.1.1**，并用该版本重新训练一次E0。北京时间21:04:08从在线库取得一致SQLite快照：4161张中，本轮人工复核380张，271张相较本轮冻结的v1.1基线改类；3781张尚未在本轮复核，沿用`original_label`中的v1.1人工决定。有效标签统一取`coalesce(label, original_label)`，各清单逐张保留本轮复核状态及标签来源；原始快照保留在线库的v1.1元数据，发布清单和训练协议记录为v1.1.1。0—4级总数为`[825,765,1667,788,116]`。相较11月19日E0实际训练快照，共281张有效标签变化，包含两次冻结间的后续人工修改。

本轮继承上一轮6∶2∶2清单的来源、顺序和日期分组；614张缺少可信日期继续排除。标签更新后，集合分布如下：

| 集合 | 总数 | 日期数 | 0无水华 | 1无明显水华 | 2轻度 | 3中度 | 4重度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| expert_train | 2128 | 37 | 414 | 378 | 813 | 464 | 59 |
| val | 710 | 25 | 139 | 125 | 298 | 130 | 18 |
| test | 709 | 22 | 139 | 122 | 278 | 150 | 20 |

**21:08:17正式启动，23:47完成28轮并早停；23:49完成双best独立验证，整个队列状态success。** 骨干为SigLIP2 Base `vit_base_patch16_siglip_384.v2_webli`，使用同一外部图像预训练权重重新初始化，分类头及优化器重新开始。模型、损失、增强、训练器和回调配置与上一轮E0核对一致；类别权重按本轮训练标签重新计算。种子42、batch2×累积6、GPU1显存上限45%、最多60轮；以验证Macro-MAE早停，patience12，同时分别保存Macro-MAE最小和Macro-F1最大的两份best。训练成功后控制器自动独立验证两份best。

- 主机／源码：`hhu-lab-3090-tsk`，`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-e0`；分支`user/tangshaokun/classification-v111-e0`，提交`bf08e4fc59a7c60c3961cc08f74c2cd3dbcb188b`，启动时Git干净，已快进集成R740本地main。
- 数据与运行根：`/data1/tsk/cyanobacteria_mae/classification-severity-v111-622-20261120`；`data/protocol.json`、`data/source/review.sqlite3`和`data/splits/`为独立冻结产物，`release-verification.json`保存版本及逐项核对结果。
- 控制器和训练进程均已成功退出，原PID为4095467／4095609；`launch.json`记录启动来源和命令，`sequence.json`记录实时状态，日志为`logs/e0.log`。训练产物为`runs/e0/`，最终独立验证报告写入`reports/e0/{macro_mae,macro_f1}/`。
- 验证：100项CPU测试通过，6项可选GPU测试未选中；使用真实新清单和预训练权重完成2个训练batch、1个验证batch的隔离GPU短测，成功保存双best及last。正式进程随后确认在GPU1计算；短测结果不作为模型成绩。依赖仍为torch2.5.1+cu121、torchvision0.20.1+cu121、Lightning2.5.6、Hydra1.3.2、timm1.0.28，记录于`recipe-verification.json`。

本轮训练和默认验证阶段不执行测试集推理。本次标签修订参考了旧E0对全量4161张的预测，包含既有验证与测试来源；后续报告需注明此轮模型辅助复核过程及标签版本。v1.1的旧成绩继续对应旧标签。在线标注库和7860服务持续运行，后续新增人工修改不会自动进入已冻结的v1.1.1训练。训练及验证进程均已退出。原任务工作树暂保留：回收前的容器挂载检查受限于当前账号无法访问Docker daemon，尚未完成；训练产物独立保存在运行根。

### 最终结果：第28轮早停，双best独立验证完成

11月20日23:47:19训练成功结束，23:49:27控制器完成两份best的独立验证后成功退出。正式CSV共28轮；last为第28轮、global_step4984，早停wait_count12、patience12、stopped_epoch27（从0计数），最佳参考Macro-MAE0.175158。自第16轮后连续12轮未改善，按原规则正常早停。第28轮F1为77.6076%、Macro-MAE0.227042；正式交付保留验证集选中的第16／17轮。

两份best均重新加载EMA权重，在710张验证图片上独立推理，与对应训练记录一致：

| 选模／轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | QWK ↑ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Macro-MAE best，第16轮 | 0.175158 | 80.3065% | 0.205634 | 0.902408 | 1.2676%（9／710） |
| Macro-F1 best，第17轮 | 0.177848 | 80.6302% | 0.207042 | 0.900484 | 1.4085%（10／710） |

三份checkpoint均确认为完整轮，可恢复。两套验证模型对18张重度图片均有1张低估一级，没有重度跨至少两级低估；F1 best逐类F1为87.14%、63.60%、83.60%、83.80%、85.00%。第17→28轮训练损失由1.0094降至0.9045，验证损失由1.0348升至1.1610，验证成绩从高点回落；早停保留两份最佳模型。

最终报告与逐图预测位于`reports/e0/{macro_mae,macro_f1}/validation_report.json`及`validation_predictions.jsonl`；`sequence.json`、`run_manifest.json`均为success，原控制器和训练进程已不存在。两份报告均记录`test_opened=false`，本轮尚未执行测试集推理；上述成绩全部为验证集结果。

### 23:19进度：完成22轮，最佳保留在第16／17轮

控制器4095467及训练进程4095609正常运行。CSV已记录22轮完整指标，优化器日志step3999超过第22轮结束的3916，确认正在第23轮。最佳Macro-MAE在第16轮，最佳Macro-F1在第17轮；两份best与last均核对为完整轮检查点，last为第22轮。

| 模型／轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | QWK ↑ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Macro-MAE best，第16轮 | 0.175158 | 80.3065% | 0.205634 | 0.902408 | 1.2676% |
| Macro-F1 best，第17轮 | 0.177848 | 80.6302% | 0.207042 | 0.900484 | 1.4085% |
| 最新完整轮，第22轮 | 0.211727 | 78.7693% | 0.218310 | 0.889812 | 1.6901% |

第17→22轮，训练损失从1.0094降至0.9335，验证损失从1.0348升至1.1091，验证表现从高点回落。last中的早停wait_count为6、patience为12，最佳参考值0.175158，尚未触发早停。保留原配置继续；若之后Macro-MAE始终未改善，将在第28轮结束时满足早停条件。训练结束后由现有控制器自动独立验证两份best，本轮仍未执行测试集推理。

### 22:24进度：第12轮刷新双best

控制器4095467、训练进程4095609均存活，正式CSV已完成12轮，学习率日志已记录优化器step2199，超过第12轮结束的2136，确认正在第13轮。第11轮F1回落，第12轮恢复并刷新两项best：

| 轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | QWK ↑ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10 | 0.190448 | 75.5249% | 0.267606 | 0.871915 | 2.2535% |
| 11 | 0.191593 | 73.6631% | 0.261972 | 0.880209 | 1.9718% |
| 12 | 0.186369 | 77.1524% | 0.236620 | 0.890600 | 1.4085% |

第12轮训练／验证损失为1.1208／1.0367。相较第10轮，验证F1提高1.6275个百分点，Macro-MAE下降0.004079。两份best和last均只读核对为第12轮、global_step2136、完整轮可恢复。旧版v1.1同第12轮F1为68.5405%、Macro-MAE0.319225；新版分别高8.6119个百分点、低0.132856，两次仍各按自己的标签版本计分。原配置继续训练，尚未早停，也未执行本轮测试集推理。

### 前10轮监督与v1.1同期对比

本人要求跟踪前10轮，并追加对照上一版同期进度。22:08完成第10轮，逐轮记录器正常结束；正式训练继续，控制器和训练进程仍为4095467／4095609。以下按相同轮次对齐11月19日v1.1 E0，单元格均为**旧版／新版**。核心E0入口、数据模块、网络及训练模块与旧提交`927e68c`逐文件核对无变化，模型配方相同；训练集类别权重随新标签重新计算。

| 轮次 | Macro-MAE ↓ | Macro-F1 ↑ | MAE ↓ | 跨至少两级错误率 ↓ |
| --- | ---: | ---: | ---: | ---: |
| 1 | 0.7168／0.7936 | 41.95%／36.13% | 0.6690／0.7732 | 14.23%／20.14% |
| 2 | 0.6994／0.6607 | 35.27%／40.14% | 0.9113／0.9085 | 26.20%／29.58% |
| 3 | 0.5146／0.5085 | 48.48%／46.16% | 0.5986／0.6507 | 10.99%／15.07% |
| 4 | 0.4728／0.4259 | 53.09%／51.59% | 0.5634／0.5437 | 10.42%／10.14% |
| 5 | 0.4470／0.4463 | 56.04%／46.97% | 0.5352／0.5986 | 9.72%／12.39% |
| 6 | 0.3946／0.3765 | 59.13%／53.49% | 0.4620／0.4915 | 6.62%／7.89% |
| 7 | 0.3623／0.2891 | 62.50%／61.18% | 0.4141／0.3831 | 4.51%／3.38% |
| 8 | 0.3391／0.2289 | 65.98%／69.25% | 0.3873／0.3268 | 4.65%／3.10% |
| 9 | 0.3156／0.1913 | 67.90%／73.90% | 0.3465／0.2761 | 3.24%／2.11% |
| 10 | 0.3423／0.1904 | 65.89%／75.52% | 0.3606／0.2676 | 3.52%／2.25% |

新版前几轮F1多数低于旧版，第5轮回落，解冻后恢复；从第8轮起，Macro-MAE和Macro-F1两项均优于旧版同期。新版前10轮双best均选中第10轮，旧版前10轮双best均在第9轮：新版最佳Macro-MAE为0.190448，旧版0.315627；新版最佳Macro-F1为75.5249%，旧版67.9005%，相差7.6244个百分点。按第10轮直接对齐，Macro-F1相差9.6382个百分点，Macro-MAE相差−0.151829。第10轮QWK旧版0.843180、新版0.871915。

新版训练损失从1.8203降至1.1690，验证损失从1.6186降至1.0554，前10轮未出现两者持续背离。第9→10轮，QWK从0.8729变为0.8719，跨两级错误率从2.11%变为2.25%；两项主选模指标继续改善。三份checkpoint均实际核对为第10轮、global_step1780、完整轮可恢复，记录于`first10-checkpoints.json`。

第10轮逐类验证F1：

| 类别 | v1.1 | v1.1.1 |
| --- | ---: | ---: |
| 无水华 | 83.10% | 84.62% |
| 无明显水华 | 62.54% | 63.67% |
| 轻度水华 | 70.28% | 75.70% |
| 中度水华 | 57.84% | 78.64% |
| 重度水华 | 55.67% | 75.00% |

两版使用相同710张验证图片，其中65张人工标签修订；验证等级分布从`[138,126,253,155,38]`变为`[139,125,298,130,18]`。训练集129张、测试集48张标签也有变化，缺日期的排除来源变化39张。曲线分别按各自标签版本计分，用于回看本轮重标后的训练进展，标签版本与模型辅助复核过程随结果一并保留。

运行根下的`first10-epochs.json/csv`保存新版完整逐轮指标，`previous-v11-first10.json`保存旧版同期原始数值，`first10-comparison.json/csv`保存配对与差值，`first10-comparison.png/svg`为六指标曲线。全部产物留在R740运行根，本机查看副本位于`tmp/cyanobacteria/v111-e0-first10/`。后续训练状态以`sequence.json`和正式CSV为准，前10轮报告保持冻结。

## v1.1实验历史

11月19—21日的v1.1日期划分、E0／CLOC／ConOrd／SOL测试、场景专家、首轮有序路由和pooled对照，集中保存在[v1.1实验记录](experiments/classification-severity-v11.md)。该页按原观察时间保留完整结果、测试查看范围、运行恢复入口及已替代配方；本页继续维护v1.1.1与v1.1.2。
