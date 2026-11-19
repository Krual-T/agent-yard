---
type: Project
title: 蓝藻五级严重程度分类训练
description: v1.1训练与详细检查；采样重复已修复，按日期3:2训练验证和6:2:2三分候选待选择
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
  - resource: classification-review.md
    title: 五级分类标签、标注版本与主标注库
  - resource: classification-mae-plan.md
    title: 11月12日的SigLIP2正则化配方与旧形态分类实验
  - resource: ../../research/cyanobacteria-ordinal-classification/调研报告.md
    title: 有序分类文献、损失交互与后续对照建议
---

# 蓝藻五级严重程度分类训练

2026-11-19，本人确认分类v1.1重标完成，要求沿用此前代码重训E0，再继续有序分类调研。随后本人同意CLOC、ConOrd、SOL逐个尝试，并指定使用A100和分类v1.1。E0继续在R740运行；三项有序方法在A100串行训练，场景专家及路由尚未启动。

## 11月19日详细检查与划分候选

本人要求详细检查，并提出扩大评估集、按3∶2划分。经追问后明确：用后40%每轮评估和选择`best.ckpt`，并不要求取消评估。实施对应训练／验证两分，继续沿用验证Macro-F1选best。随后本人询问更好的划分和常见方法；当前建议按日期整组、尽量平衡类别的6∶2∶2，保留独立最终测试。尚未确认采用哪份候选，旧实验继续运行，新划分未启动。前面准备的固定最终轮方案已撤回，无正式训练。

以下候选使用有可信日期的3,547张、84个日期；614张缺日期继续排除。两份候选均通过来源唯一、完整覆盖、集合间日期隔离和五类覆盖检查，不使用模型成绩决定划分。

| 候选 | 训练 | 验证、逐轮选best | 独立最终测试 | 重度支持量 |
| --- | ---: | ---: | ---: | --- |
| 3∶2两分 | 2128 | 1419 | 无 | 训练115，验证76 |
| 6∶2∶2三分，建议 | 2128 | 710 | 709 | 训练115，验证38，测试38 |

6∶2∶2候选的五级数量分别为：训练`[412,379,756,466,115]`，验证`[138,126,253,155,38]`，测试`[138,126,252,155,38]`；拍摄日期分别为37、25、22个。验证重度来自6个日期，其中28张集中于一个日期；测试重度来自9个日期，单日最多13张。图像数增加仍需结合日期相关性解释，不能将所有图像当作独立采集事件。

三分候选保留原541张封存测试来源，旧验证来源不会进入最终测试；新增最终测试有139张来自旧训练、29张来自预留路由。两分候选把旧测试用于验证选模。各候选都有原训练来源转入评估侧，后续统一从外部图像预训练重新开始，不沿用旧分类checkpoint或优化器；历史方法选择经历仍按探索背景披露。

候选与原始检查结果保存在R740原E0目录的`audit-20261119/`：`data-integrity.json`、`undated-metadata.json`、`near-duplicate-candidates.json`、`split-60-40-train-val-preview/`、`split-60-20-20-preview/`。三分清单采用按类数量偏差优化的可行解，求解20秒后停止，五级数量已接近目标；没有声称得到唯一或全局最优划分。

本轮检查确认与修正：

- **数据一致性通过。** 主标注库与冻结库的4,161项标签、修订和日期一致；清单与raw catalog映射一致，图片全部存在，无来源或日期跨集合。检查5,015对同字节数文件，未发现字节完全相同的图片。614张均无EXIF日期。
- **近重复筛查有边界。** 24×24 RGB低差异候选13对，均位于已排除的614张中；其中2对标签不同。512像素对齐比较的RGB RMSE为9.28—13.04/255，尚未判为重复或错标。筛查未覆盖任意裁剪、调色等变换，不将其写成视觉近重复已全部排除。
- **批内重复来源已修复。** 原补充样本对可再次抽到本批已有来源；首轮213批中4批发生，重复来源增强种子相同。新采样器排除已用来源，并处理奇数补齐的批内重复；保持每轮来源覆盖、独立同级伙伴及至少两个等级。采样契约改为v2，需要新run。
- **准备了普通CE对照。** 有序方法的采样曝光、MixUp、平滑、EMA及辅助损失同时不同于E0。新增`classification_severity_ce_control`，采用相同有序采样和配方，仅用普通加权CE；已做合成训练检查，尚未启动正式对照。
- **推理和状态检查通过。** 方法参数进入优化器及checkpoint；CLOC间隔和阶段状态保存，ConOrd参考库及SOL中心仅使用训练来源；已有三方法完整轮恢复与独立best加载检查通过。ConOrd公式与作者代码的距离及归一化差异继续明确记录，当前迁移版本固定其设定。

修复与对照配置在R740分支`user/tangshaokun/classification-v11-audit`提交`005fef6`，已快进集成本地`main`；最终CPU回归85项通过、4项可选GPU测试未选中。当前正式进程继续使用原固定源码，尚未部署新采样器或候选划分。

划分方法参考：[Google训练／验证／测试指南](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)、[scikit-learn分组与分层分组说明](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data)。比例属于任务选择；本项目优先保持拍摄组隔离及少数类覆盖。

## 当前训练

北京时间 **2026-11-19 13:24:42** 在R740 GPU1正式启动。15:39核查时控制器仍为running，已完成第20/60轮，历史最佳验证Macro-F1为74.18%。前5轮冻结骨干，最终结果按验证选出的best报告。训练独立于对话持续运行。

- 主机：`hhu-lab-3090-tsk` / R740。
- 主仓库：`/home/tsk/projects/cyanobacteria_mae`，本地交付分支`main`已快进到本轮提交。
- 实际训练工作树：`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v11-e0-20261119`。
- 来源分支：`user/tangshaokun/classification-v11-e0`；提交`0ac9b84e5d95c94f115e9d8af761984695a9e616`，启动时工作树干净。
- 解释器：主仓库已有`.venv/bin/python`，通过`PYTHONPATH`指向训练工作树；未重装环境。
- 控制器PID `1412904`，训练PID `1412907`。PID与运行状态须实时核对。
- GPU1已有其他任务，本次保留其运行并将本进程CUDA分配器上限设为显存45%。标注服务及GPU0模型未重启。

产物根目录为R740的 `/data1/tsk/cyanobacteria_mae/classification-severity-v11-e0-20261119/`：

| 入口 | 用途 |
| --- | --- |
| `experiment.json`、`controller.log`、`run_e0.py` | 控制状态、来源、命令与独立控制器 |
| `data/protocol.json`、`data/source/review.sqlite3` | 冻结协议与SQLite online backup |
| `data/splits/*_original.jsonl`、`excluded.jsonl` | 新标签、原划分、复核状态及排除来源 |
| `data/source/siglip2-class-text.{pt,json}` | 匹配严重程度语义的新文本原型及描述 |
| `data/logs/E0.log` | 逐轮训练日志 |
| `data/runs/seed42/E0/` | 已解析配置、manifest、CSV/TensorBoard及`checkpoints/{best,last}.ckpt` |
| `reports/validation_report.json`、`validation_predictions.jsonl` | 训练成功后自动生成的最佳EMA验证报告与逐图概率；13:28尚未产生 |

训练进程仍占用工作树，完成前保留。旧实验、线上标签和主仓库已有的`tools/luna_annotation`修改全部保留。

## A100有序方法串行比较

北京时间 **2026-11-19 14:46:54** 启动独立控制器，顺序为 **CLOC → ConOrd → SOL（不自动改标签）**。启动前GPU1计算利用率为0%、其他进程占约4698MiB；资源是共享的，后续占用须实时核查。当前任务的CUDA分配器上限为显存10%，即8192MiB。未结束其他用户的任务。

- A100主机：`hhu-lab-a100-zhoujunyu` / `amax`，实际卡号1。
- 根目录：`/home/zhoujunyu/tsk-classification-severity-v11-ordinal-20261119/`。
- 固定源码：根目录`code/`，提交`8d29fd46d957f095219e113915d3ecf72a24052b`，启动时Git干净；同提交已快进合入R740本地`main`。
- 开发分支：`user/tangshaokun/classification-v11-ordinal`；开发工作树与正式运行副本分离。
- 解释器：`/home/zhoujunyu/tsk-classification-mae-20261110/environment/bin/python`，复用已验证环境，不重新安装。
- 控制器PID `1416951`，首项CLOC训练PID `1417025`。PID只对应启动时记录。
- `sequence.json`记录顺序、来源、运行阶段及子进程；`controller.log`保存控制器日志；`launch.json`保存启动与检查依据。
- 每项产物为`runs/<cloc|conord|sol>/`、`logs/<method>.log`和`reports/<method>/validation_report.json`。训练完成后独立加载best验证，再启动下一项；任一步失败即停止队列。

15:39核查时，CLOC已完成第11轮正式训练与验证，历史最佳验证Macro-F1为66.34%，best/last均已保存。这是进行中的旧划分进度，ConOrd、SOL尚未开始正式训练。

三项都使用同一v1.1冻结快照和下方日期划分，未加入预留路由集，测试继续封存。A100复用已有4161张原图副本，仅改清单中的本机图片路径；原始E0协议另存`data/source/parent_protocol.json`，标签库快照沿用`data/source/review.sqlite3`。

共同配置为SigLIP2原图预训练、既有五视图骨干、seed42、真实batch12且不累积，最多60轮、验证Macro-F1选模及patience12。为保证批内配对，每轮覆盖全部2118个训练来源，再补430次采样，共2548次图像曝光、213个batch。首轮各类采样数为`[504,488,824,528,204]`。这比E0每轮曝光更多，比较时同时记录样本曝光、优化步和耗时。

有序实验统一关闭MixUp、均匀标签平滑、文本／存在性辅助项和EMA。它们是共同骨干下的方法迁移比较，与E0还存在这些配方差异；后续判断具体机制收益时需要对应消融。

| 方法 | 保留的机制与本次设置 | 预测规则 |
| --- | --- | --- |
| CLOC | 加权硬标签CE＋多间隔N-pair；相邻间隔softplus且累积；训练准确率达95%或20轮后冻结间隔，继续第二阶段；第一阶段暂不早停 | 训练分类头argmax |
| ConOrd | 论文平方等级差权重、负平方L2、温度0.07、含邻居数归一化；加可学习等级参考点中心损失 | 每轮用2118张训练原图重建特征库，固定k=10近邻平均等级后四舍五入 |
| SOL，不改标签 | sigma=1、T=1、margin0.25、tau=0；随机判别与序关系损失；训练前及每轮末更新软加权等级中心；全批样本对 | 最小期望平方距离 |

ConOrd按论文公式实现；作者当前代码的L2相似度未平方，且省略邻居数归一化。SOL按概率关系互斥完备的定义处理有限等级端点，并采用论文包含端点的序关系边界。CLOC使用按锚点平均的正负三元组归一化。迁移选择与作者提交号保存在源码`docs/classification-v11-ordinal.md`；这些差异不隐含原论文分数已复现。

检查结果：完整CPU回归81项通过，4项GPU测试未选中；CUDA／预测修正后8项有序回归再次通过。A100三个方法均完成真实batch12、完整五视图、骨干全部解冻的前反向及AdamW更新；随后在正式8GiB上限和严格确定性设置下三项再次通过，峰值分配不超过4951MiB、缓存不超过6052MiB，结果保存在根目录`strict-unfrozen-smoke.json`。独立小数据队列用20张训练图、10张验证图、每项2轮，三个训练→checkpoint→独立best验证流程全部成功；短测成绩不作为正式结果。

R740开发工作树在成果合入本地main、复制固定源码并核验正式训练后已回收；分支和提交保留。A100的运行源码和E0仍占用的旧工作树继续保留。

## 数据与评价

标签版本、完整复核数量和五级总分布由[标注工作台](classification-review.md#当前分类标签)维护。本轮读取主标注库生成一致快照，通过`raw/catalog.jsonl`定位数字ID图片；新标签覆盖训练、路由、验证和测试清单，来源归属及顺序沿用11月冻结协议。

| 集合 | 来源数 | 0无水华 | 1无明显 | 2轻度 | 3中度 | 4重度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E0训练 `expert_train` | 2118 | 405 | 393 | 738 | 471 | 111 |
| 预留 `router_train` | 526 | 101 | 88 | 150 | 140 | 47 |
| 验证 `val` | 362 | 66 | 65 | 153 | 66 | 12 |
| 封存 `test` | 541 | 116 | 85 | 220 | 99 | 21 |

614张缺少可信日期的来源继续排除于正式划分，保留在`excluded.jsonl`；本次没有重新随机划分，也没有将路由集加入E0。测试清单只做成员、文件存在性和日期隔离检查，未运行测试推理。原图E0可直接使用已冻结清单，无需先生成三场景图片。

选模保持原图验证Macro-F1和patience12。训练成功后控制器加载best中的EMA权重，自动输出Accuracy、逐类Precision/Recall/F1、混淆矩阵、普通及宏平均等级绝对误差、相差至少两级错误、QWK、重度低估数量及逐图预测。序位距离采用0—4单位间隔的评价约定。验证重度只有12张，报告同时保留支持量及错误数。

## 沿用的配方与必要适配

`classification_severity_e0`继承最近一次`classification_siglip_regularized`：SigLIP2 Base图像骨干，1024画布与五个512视图，注意力及max融合，五分类／存在性头；温和photometric RandAugment、原几何增强、MixUp α0.2且概率0.5、EMA 0.999；batch2×累积6，16-mixed及梯度检查点。AdamW、weight decay0.05，骨干／头学习率5e-6／1e-4，最低5e-7，冻结5轮、预热3轮、余弦调度，最多60个完整epoch。

损失保持原类别加权CE、均匀平滑0.1、0.05存在性BCE与0.1固定文本辅助项；类别权重仅用新训练标签统计，约为`[1.0459,1.0779,0.5740,0.8994,3.8162]`。存在性沿用标注导出的`label>0`约定，第1级的业务含义继续按已有需求记录理解。

新任务必须同步类别名称、输出顺序、存在性及文本原型：已将旧形态描述替换为五级严重程度名称，未添加覆盖率、藻浓度等未经确认的物理阈值。原始图像预训练仍为同一SigLIP2官方权重，162个图像塔张量与配套文本模型逐项一致；分类头、优化器及训练状态重新初始化。

新文本原型的余弦相似度为0.9721—0.9961；轻／中／重三者为0.9942—0.9961，区分度是后续文本消融需要检验的具体问题。原损失对平滑目标逐维乘类别权重的交互也保留在本次复现基线中，后续修正单独对照，详见[有序分类研究](../../research/cyanobacteria-ordinal-classification/调研报告.md#2026-11-19重标完成后的改进路线)。

代码适配完成73项CPU回归，4项GPU测试按项目默认规则未选中。新增检查覆盖来源及顺序保留、raw catalog映射、复核未完成拒绝、类别顺序契约，以及无需外部文本缓存的权重恢复。正式训练已实际完成首轮训练与验证，best/last继续由原Lightning回调保存。
