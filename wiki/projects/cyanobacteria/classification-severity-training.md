---
type: Project
title: 蓝藻五级严重程度分类训练
description: v1.1日期6:2:2双best；E0已21轮早停并完成验证，21:22 CLOC已26轮，ConOrd和SOL待运行
status: stable
tags: [cyanobacteria, classification, severity, training, e0, ordinal-classification]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188
    title: 本人确认蓝藻1.1分类重新标注完成，要求按以前代码训练E0并继续有序分类研究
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
  - resource: classification-review.md
    title: 五级分类标签、标注版本与主标注库
  - resource: classification-mae-plan.md
    title: 11月12日的SigLIP2正则化配方与旧形态分类实验
  - resource: ../../research/cyanobacteria-ordinal-classification/调研报告.md
    title: 有序分类文献、损失交互与后续对照建议
---

# 蓝藻五级严重程度分类训练

2026-11-19，本人确认分类v1.1重新标注完成，要求沿用此前代码重训E0，并在A100逐个尝试CLOC、ConOrd、SOL。详细检查后，本人确定采用**按拍摄日期整组隔离、尽量平衡五级分布的6∶2∶2**，并明确**Macro-MAE和Macro-F1双保存best**。现已切换到新划分，全部从同一外部图像预训练权重重新开始；场景专家和路由尚未启动。

## 11月19日详细检查与划分候选

正式协议为`classification-severity-v11-date-grouped-622-20261119`，使用有可信日期的3,547张、84个日期；614张缺日期继续排除。每个来源只属于一个集合，同一拍摄日期不会跨集合，三个集合都覆盖五级。

| 集合 | 总数 | 日期数 | 0无水华 | 1无明显水华 | 2轻度 | 3中度 | 4重度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 训练 expert_train | 2128 | 37 | 412 | 379 | 756 | 466 | 115 |
| 验证 val | 710 | 25 | 138 | 126 | 253 | 155 | 38 |
| 最终测试 test | 709 | 22 | 138 | 126 | 252 | 155 | 38 |

预留路由分区为空，原有路由来源已按日期重新分配。划分只使用来源、日期和类别数量；按类偏差求解20秒后得到接近目标比例的可行解，未声称全局最优。验证重度来自6个日期，其中28张集中在一个日期；测试重度来自9个日期，单日最多13张。解释评估波动时同时考虑日期相关性。

原541张封存测试来源全部保留，旧验证来源不进入新测试。新增最终测试有139张来自旧训练、29张来自旧预留路由，因此所有方法重新初始化，不沿用旧分类checkpoint或优化器；历史探索与方法选择经历仍需披露。3∶2训练／验证两分、固定最终轮和内部交叉验证均未采用。

本轮检查确认：

- 主标注库与冻结库的4,161项标签、修订和日期一致；清单与raw catalog对应，图片全部存在。冻结6∶2∶2时再次确认在线v1.1与既有快照相同。
- 检查5,015对同字节数文件，未发现字节完全相同的图片。614张缺日期图片均无EXIF日期。
- 24×24 RGB低差异候选13对，均在被排除的614张中，其中2对标签不同；512像素对齐比较RMSE为9.28—13.04/255。尚未判为重复或错标；筛查未覆盖任意裁剪、调色等变换。
- 原有序采样器首轮213批中4批重复抽到同一来源，且增强种子相同。v2排除批内已用来源并处理奇数补齐，保留全来源覆盖、独立同级伙伴和至少两个等级。新训练已采用该修复。
- 方法参数进入优化器和checkpoint；CLOC阶段与间隔可恢复，ConOrd参考库、SOL中心只使用训练来源。完整轮中断恢复与独立加载已验证。

原始检查与候选保存在R740旧E0目录的`audit-20261119/`，包括`data-integrity.json`、`undated-metadata.json`、`near-duplicate-candidates.json`及划分候选；采用的划分元数据另复制到新目录`data/source/split-selection.json`。采样修复与CE对照提交为`005fef6`。

划分依据：[Google训练／验证／测试指南](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)、[scikit-learn分组说明](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data)。

## 当前训练

**北京时间2026-11-19 17:10:50，E0与A100对照队列已按双best协议正式重启。** E0在R740 GPU1；A100 GPU1启动时被助手安排先跑额外普通CE对照，18:59已暂停该额外实验并切换CLOC→ConOrd→SOL。启动状态和产物均由独立控制器维护，训练不依赖对话保持开启。

| 项目 | R740 E0 | A100对照队列 |
| --- | --- | --- |
| SSH | hhu-lab-3090-tsk | hhu-lab-a100-zhoujunyu |
| 根目录 | `/data1/tsk/cyanobacteria_mae/classification-severity-v11-622-20261119` | `/home/zhoujunyu/tsk-classification-severity-v11-622-20261119` |
| 控制器／当前训练PID | 已成功退出；原2366425／2366628 | 1860391／1860569（CLOC） |
| 源码位置 | `/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v11-622-20261119` | 根目录`code/` |
| 解释器 | 主仓库`.venv/bin/python` | `/home/zhoujunyu/tsk-classification-mae-20261110/environment/bin/python` |
| CUDA分配器上限 | 45% | 10%，8192MiB |
| batch | 2×累积6 | 真实12×累积1 |

21:22实时核查：**E0已成功完成，CLOC已完成26/60轮、仍在训练，ConOrd与SOL等待。** E0于19:52:42在第21轮触发早停，连续12轮未刷新Macro-MAE；两套best的独立验证于19:57:23全部完成，每份报告覆盖710张验证图。E0控制器与训练进程已正常退出，无错误。CLOC第二阶段的间隔已冻结，完整第26轮checkpoint已保存；近期每轮约320—357秒。额外CE继续暂停，最终测试未推理。

以下为训练时验证选模记录；两种标准分别保留，CLOC成绩仍为阶段性结果。

| 方法与选模 | 轮次 | Macro-MAE | MAE | QWK | 跨至少两级错误率 | Macro-F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E0，Macro-MAE best | 9 | 0.3156 | 0.3465 | 0.8511 | 3.24% | 67.90% |
| E0，Macro-F1 best | 14 | 0.3230 | 0.3197 | 0.8613 | 2.82% | 68.61% |
| CLOC，Macro-MAE best | 10 | 0.3201 | 0.3493 | 0.8608 | 2.39% | 65.34% |
| CLOC，Macro-F1 best | 12 | 0.3500 | 0.2944 | 0.8697 | 1.83% | 68.29% |

E0独立加载报告保存在`reports/e0/{macro_mae,macro_f1}/validation_report.json`。Macro-F1选中模型的独立报告与训练记录一致；Macro-MAE选中模型的独立报告为Macro-MAE0.316917、MAE0.347887、QWK0.850524、跨两级错误率3.2394%、Macro-F167.7763%，与选模时记录略有差异，尚未定位来源，两种来源分开保留。两套模型分别有9／12张重度低估，均有1张重度跨至少两级低估，重度支持量38。报告同时保留Accuracy、逐类Precision／Recall／F1与混淆矩阵。

双best和last均已实际产出；E0最后checkpoint确认早停wait_count=12，CLOC最后checkpoint确认第二阶段状态与两套历史best完整。首轮检查凭据仍为各根目录`first-dual-checkpoints.json`。

18:59范围纠正：本人询问“CE是什么，我好像没让训练这个”。普通CE对照由助手为比较相同训练条件下的序位收益额外加入，没有本人明确点名；将其排在已指定三方法之前延后了原任务。助手暂停CE，保留已完成16轮的日志、双best和last，不把该提问写成本人明确取消实验。A100已改为原指定的CLOC→ConOrd→SOL，18:59:22独立控制器启动，CLOC控制与训练PID为1860391／1860569，状态均为running。E0继续运行，源码、数据、双best规则和共享GPU上限不变。

CE原队列状态、命令与日志归档在A100根目录`history/20261119-185922-extra-ce-paused/`，训练产物仍在`runs/ce_control/`，暂停说明为`pause_reason.json`；新`sequence.json`只列三项有序方法。CE对照仍有配方消融价值，后续是否继续尚未由本人决定。

两机固定源码均为`927e68cc081073070cb7e4fc74ad0915e467adf2`，分支`user/tangshaokun/classification-v11-622`，启动时Git干净；已集成R740本地main，未推送。原始图片分别复用各主机已有副本，A100只重定位本机文件路径，来源、顺序、标签和日期分组一致。

各根目录的`sequence.json`、`controller.log`、`launch.json`记录状态、来源和命令；模型产物为`runs/<e0|ce_control|cloc|conord|sol>/`，日志为`logs/<method>.log`。每项训练成功后独立验证两套best，报告放在`reports/<method>/<macro_mae|macro_f1>/validation_report.json`，并保存逐图预测；验证失败会停止后续队列。

完整CPU回归89项通过，4项可选GPU测试未选中。定向16项覆盖双保存独立选中不同轮次、last保存两套最新状态、完整轮恢复、独立加载、EMA推理及队列续跑。相同架构／损失的完整解冻GPU前反向在提交`212987e`通过：E0 batch2峰值分配2249MiB；CE batch12峰值分配4948MiB、缓存5286MiB。随后仅调整指标、选模和报告，正式启动使用上述最终提交。

## A100有序方法串行比较

已暂停的普通CE对照与三项有序方法使用相同v1.1日期划分、SigLIP2五视图骨干、采样器v2、增强与优化超参；均关闭MixUp、均匀平滑、文本／存在性辅助项及EMA。CE对照用于估计相同训练条件下序位目标的收益。E0继续保留旧正则化配方，两者差异明确报告。

每轮覆盖全部2,128个训练来源，首轮共2,556次曝光、213批、重复曝光428次，各类抽样数`[504,474,820,528,230]`；无批内重复来源。曝光、优化步数和耗时与E0一起记录。

| 方法 | 本次保留的机制 | 预测规则 |
| --- | --- | --- |
| 普通CE | 同采样与关闭辅助项的加权CE | 分类头argmax |
| CLOC | 加权CE＋累积非负相邻间隔MMNP；训练准确率95%或20轮后冻结间隔；第一阶段保留早停保护 | 分类头argmax |
| ConOrd | 平方等级差权重、负平方L2、温度0.07、邻居数归一化；平均L2参考点中心项 | 每轮用2,128张训练原图重建特征库，固定k=10近邻平均等级，上取.5并列 |
| SOL，不改标签 | sigma1、T1、margin0.25、tau0；随机判别与序关系；训练前及逐轮刷新软加权中心，全批样本对 | 最小期望平方距离 |

迁移版本、作者提交和公式差异写在源码`docs/classification-v11-ordinal.md`。CLOC采用按锚点平均的正负三元组；ConOrd对比项采用论文平方距离及邻居数归一化，中心项采用作者代码的平均缩放；SOL处理有限等级端点及互斥完备关系。此前三方法均通过真实batch12完整解冻、严格确定性AMP/AdamW检查及20训练／10验证、每项2轮的小数据全流程，结果属于工程检查，未作为正式方法成绩。

## 数据与评价

本轮主指标固定为**Macro-MAE、MAE、QWK、跨两级及以上错误率、Macro-F1**。同时保留Accuracy、逐类Precision／Recall／F1、混淆矩阵、重度支持量、重度低估数及跨至少两级的重度低估数。Macro-MAE先算每个真实等级的MAE，再对五级等权平均；等级距离采用0—4单位间隔的评价约定。

- `best_macro_mae.ckpt`：验证`val/macro_rank_mae`最低。
- `best_macro_f1.ckpt`：验证`val/macro_f1`最高。
- `last.ckpt`：完整轮恢复，保存两套已更新的选模状态；同分保留较早轮。

每轮CSV／TensorBoard和训练进度记录五项主指标。manifest的`best_checkpoints`分别保存选中路径、轮次、分数和方向；兼容字段`best_checkpoint`指向Macro-MAE主模型。两套模型分别输出完整验证报告。实施以Macro-MAE作为早停主指标，patience12、上限60完整轮，CLOC第一阶段保护保留。不做交叉验证；测试在训练和方法选择期间封存，后续最终比较使用验证选出的模型。

标注版本、全部复核数量和五级总分布由[标注工作台](classification-review.md#当前分类标签)维护。新根目录的`data/protocol.json`、`data/source/review.sqlite3`、`data/splits/`及`excluded.jsonl`保存冻结身份；未自动修改人工标签。

## 沿用的配方与必要适配

E0继承`classification_siglip_regularized`：SigLIP2 Base图像骨干，1024画布与五个512视图（全图＋四个局部640裁剪），注意力及max融合；温和photometric RandAugment、几何增强、MixUp α0.2且概率0.5、EMA0.999；batch2×累积6，16-mixed及梯度检查点。AdamW、weight decay0.05，骨干／头学习率5e-6／1e-4，最低5e-7，冻结5轮、预热3轮与余弦调度。

损失保留类别加权CE、均匀平滑0.1、0.05存在性BCE与0.1固定文本辅助项。新训练权重仅统计2,128张来源，约为`[1.0330,1.1230,0.5630,0.9133,3.7009]`。存在性仍为`label>0`的既有辅助约定；第1级业务含义按标注需求解释。

类别名称和输出顺序对应新的五级语义，文本原型未加入未经确认的面积、浓度或毒性阈值；图像预训练仍为同一SigLIP2官方权重。文本余弦相似度0.9721—0.9961，轻／中／重之间0.9942—0.9961；均匀平滑与逐维类别权重的交互也保留在E0。它们是后续诊断／消融内容，见[有序分类研究](../../research/cyanobacteria-ordinal-classification/调研报告.md#2026-11-19重标完成后的改进路线)。

## 已替代的运行与产物

旧划分为训练2,118／预留路由526／验证362／测试541。R740旧E0于13:24启动，源码`0ac9b84`；A100旧CLOC→ConOrd→SOL队列于14:46启动，源码`8d29fd4`。两者于17:00左右因切换新协议停止，只中断本任务训练进程，保留best／last及日志；旧有序队列的ConOrd和SOL尚未开始。旧E0工作树已回收，原分支与提交可恢复。

旧根目录分别为R740的`classification-severity-v11-e0-20261119`和A100的`tsk-classification-severity-v11-ordinal-20261119`。A100新划分17:01的一次单指标启动因本人随后要求双best而停止，归档在新根目录`history/20261119-170134-f1-only/`；17:10的双best运行重新初始化。较早的无验证固定最终轮草案标记为`superseded_draft_not_launched`，未用于正式训练。
