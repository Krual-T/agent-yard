---
type: ExperimentReport
title: "蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由"
description: "保留专家训练配方与进度；正式最终评分、场景直连及折外对照分别链接"
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-23T12:39:46+08:00
sources:
  - resource: git://lifekernel/b0ee6b84/wiki/projects/cyanobacteria/classification-severity-training.md
    title: 整理前的完整记录与原始来源
---

# v1.1.1 NIMA场景专家与路由（2026-11-21）

截至11月23日，正式三位专家、pooled及路由训练已经结束。下文按原观察时间保留启动和进度；最终逐图评分见[正式导出审计](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)，后续对照见[场景直连](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md)和[日期折外实验](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)。


11月23日只读核对运行根：sequence.json为success／complete；暗光、低对比、反光、pooled分别完成8／15／13／14轮。暗光为本人手停后保留的8轮，其余按原协议结束。最终路由已于11月22日15:26完成，具体成绩由下方导出审计维护。

## 11月21—22日训练与进度记录


11月22日补测的同场景基线、专家原图能力、重度类退化及标签版本影响，见[NIMA场景专家效果诊断](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md)。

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
