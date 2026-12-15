---
type: Experiment
title: 异构三强Hard路由的v1.6全量日期五折交叉验证
description: 五折Hard运行至Fold2末个内折；Fold1五级42.26%、较DINO高0.78点，暗光零选YOLO，22／48新模型完成
tags: [cyanobacteria, segmentation, oof, cross-validation, hard-routing]
status: draft
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/splits.json
    title: 固定Fold0的五折日期划分及各外折三折内OOF
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/preflight.json
    title: 48份配置、训练侧选模与纯Hard约束
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/pipeline.json
    title: 当前阶段、进程及已完成外折
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/code-validation.json
    title: 371项完整CPU回归及15项最终定向检查通过
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/startup-check.json
    title: 首模型前60次更新、物理batch16与零未标暴露实跑核验
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/Fold1/complete-results.json
    title: Fold1冻结486张退化图的系统成绩及选人分布
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/Fold1/cleanup-inner.json
    title: Fold1九份内折权重已清理、释放1.89GiB
  - resource: /episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# 异构三强Hard路由的v1.6全量日期五折交叉验证

2026年12月2日，汤少坤要求对DINOv2-B、修复Mask2Former、YOLO26m-sem组成的纯Top-1质量路由做全量日期五折。Fold0直接复用12月1日已验收的退化OOF版，混合六类／严格五级56.35%／49.40%；其余Fold1→2→3→4后台串行补跑。12月2日补正常原图的四域均衡版保留为独立失败实验，本轮路由监督仅含三场景退化图。

北京时间12月2日01:14启动后台任务，10:38检查时仍正常运行：Fold0复用验收、Fold1完整验收已完成，新增模型22／48个均为400次成功更新、跳步0。当前训练Fold2第三内折的Mask2Former，日志到130／400步、loss有限；随后还需该内折YOLO、OOF核验／清理、路由和最终评测，再执行Fold3–4。物理batch16、累积1、FP16混合精度、在线半监督关闭；GPU0总占用约17.39GiB，含原有服务，/data1可用273.94GiB。

按已完成模型均值DINO20.41分钟、M2F39.70分钟、YOLO6.08分钟，以及每折矩阵／路由开销估算，10:38起约剩10–11小时，预计12月2日晚21–22点完成，实际受共享负载影响。全量新成绩尚未产生。

## 12月2日10:38阶段结果

下表为混合退化图严格五级mIoU%，每一行均由该外折全局像素矩阵计算。

| 外折 | 验证退化图 | DINO | 静态0.5／0.25／0.25 | Hard | Hard减DINO | Hard减静态 |
|---|---:|---:|---:|---:|---:|---:|
| Fold0（复用） | 387 | 47.24 | 48.71 | 49.40 | +2.16 | +0.69 |
| Fold1 | 486 | 41.48 | 41.54 | 42.26 | +0.78 | +0.72 |

Fold1的Hard六类／五级为50.19%／42.26%，优势集中在暗光：暗光五级37.45%对DINO31.76%，高5.69点；低对比41.51%对43.51%，低2.00点；反光47.37%对49.08%，低1.70点。暗光选DINO／M2F／YOLO为105／57／0，与Fold0的96／33／0一致保持零选YOLO。Fold1混合Macro-MAE由DINO0.4054升为Hard0.4118，QWK由0.8436降为0.8370，两项均退步，阶段mIoU优势没有同时转为有序指标优势。

Fold1全部486张Top-1矩阵与28组全局系统成绩通过CPU核验。九份内折权重已删除、释放1.89GiB；三份全量best、路由权重和探针权重保留，全任务目前没有`.ckpt`。Fold2尚未生成最终Hard分数，不把训练侧监控成绩作为验证成绩汇报。

## 冻结数据和日期划分

数据来自`data_hub/annotations/sixclass/v1.6`指向的260张、22日冻结快照，物理目录保持不变。旧清单只有Fold0；其余19日先按日期张数贪心分组，再仅用标签像素统计进行日期移动／交换，先保证五级覆盖，再平衡张数及类别像素占比。划分在任何新模型成绩产生前写入`splits.json`，每次接续必须与原划分及快照修订一致。

| 外折 | 训练原图 | 验证原图／日期数 | 验证日期 | 退化验证图 | 三个内折留出原图 |
|---|---:|---:|---|---:|---|
| Fold0 | 217 | 43／3 | 20250416、20250420、20250824 | 387 | 复用旧产物 |
| Fold1 | 206 | 54／4 | 20250514、20250826、20250911、20250928 | 486 | 69／69／68 |
| Fold2 | 205 | 55／4 | 20250417、20250811、20250827、20250927 | 495 | 68／69／68 |
| Fold3 | 206 | 54／6 | 20250408、20250423、20250428、20250617、20250828、20250904 | 486 | 69／68／69 |
| Fold4 | 206 | 54／5 | 20250425、20250507、20250619、20250905、20250915 | 486 | 69／68／69 |

外折验证日期两两隔离，260个来源各在一个外折验证一次；每张验证图生成三场景×三强度共9图，最终2,340张、每场景780张。每个外折的训练与验证、三个内折的训练与留出均通过0–4全部等级支持断言。

暗光和反光复用既有`mechanism-transforms-v1`缓存，只读取本次v1.6人标来源；低对比按相同seed42、原变换配方及JPEG质量95重建，12张参考图严格来自当前模型训练日期。外折验证参考池来自外折训练，内折留出参考池来自对应内折训练。标签不作变换，整图1024×768。

## 分割、路由和选模协议

每个新增外折训练3个全量专家和3×3个内折专家，新增外折合计48个模型。全部从11月30日各架构同一份未训练双头初值开始，400次成功更新、物理及有效batch16、40步warmup后余弦到0、AdamW骨干／头LR1e-5／5e-4、EMA上限0.97、全量微调。损失沿用Water BCE＋SORD(T=1.0、当前训练子集温和权重)＋0.5 Batch Dice，训练仅整图翻转及50%真值水面过曝。FP16混合精度，DINO可训练参数硬断言87,567,878，全部架构冻结参数为0；跳步数独立记录，不计入400次成功预算。

Fold1–4的全量及内折专家，每20步在当前训练来源固定挑选的24张未增强原图上做四向翻转TTA监控，覆盖训练日期和五个等级；DINO保存Teacher最佳、M2F及YOLO保存Student最佳。外折验证与内折留出都不参与选模。Mask2Former采用class-query投影，运行源码与修复分支中的对应文件一致，保留FP16掩码点积溢出重算保护。

Fold0存在历史口径差异：其最终三专家来自先前以43张验证原图选出的best。用户明确要求复用，本轮原样保存其结果并在终态报告注明；补跑四折使用上述训练侧24张监控，不将Fold0的历史选模描述成盲外折选模。

每个内折最佳专家只预测自己留出日期的三场景变体，整图四向TTA，保存逐图6×6矩阵。质量分为指标A，只平均真值实际出现的水面0–4级IoU。Fold1／3／4各1,854条OOF，Fold2为1,845条，均不混正常原图；课程阈值max−min≥0.05，先冻结SigLIP2 B/16训头5轮，再解冻末端两块及norm／pool训12轮。整图1024×768、微批8、有效batch64，种子42／43，头LR1e-3／1e-4、编码器1e-6，固定末轮，不看外折成绩挑epoch。

对照场景探针按相同OOF图的生成场景标签，冻结初始编码器特征、交叉熵训头5轮。场景→架构映射仅按OOF各场景的全局严格五级成绩决定。没有动态软路由和温度搜索；静态0.5D＋0.25M＋0.25Y仅作三专家算力参考，在全量专家推理时在线融合，不保存大概率图。

## 核验、清理与断点边界

每折保存三个单模型、静态融合、场景探针、Hard、指标A Oracle共七系统的逐图6×6矩阵，四组范围为混合及三场景。Hard按路由argmax选一个专家的缓存矩阵；Oracle按单图A择优后合并像素矩阵，两者均以全局矩阵计算六类／严格五级mIoU及有序指标。Macro-MAE、QWK只计真值水面，漏判为背景时分别记误差4与二次代价16。

九个内折模型全部完成并汇成`oof.jsonl`后，纯CPU逐项核对来源、日期、训练侧监控、场景×强度全覆盖、三专家矩阵及指标A。核验通过才删除本轮对应九份best `.pth`，保留OOF、日志及清理清单，删除可重复接续且限定在本任务的`Foldk/inner[1-3]/架构/`目录。旧Fold0目录及其原权重不改动。

所有新训练save_last=false，禁止生成`.ckpt`。新增每折最终保留3份全量专家best和`quality/router.pt`、`quality/scene-probe.pt`，模型／OOF／路由阶段完成标记支持跳过，整折以根目录`fold_k_done.json`为完成依据。中途被打断的单个模型因没有优化器状态，不支持从best继续冒充同一次训练；保留现场并报错，已完成折仍可跳过。

最终自动生成全局合并2,340图成绩、逐折成绩及五折等权均值±样本标准差（ddof=1）。每折全局28项成绩、逐图Top-1／探针／Oracle选择均重算，末尾再次检查旧Fold0输入及冻结数据清单保持不变。

## 启动与产物

- R740根目录：`/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/`；进度为`pipeline.json`，日志在`logs/`。
- 全部完成后入口：`complete-results.json`、`cpu-verification.json`、`report.md`；单折结果在`Foldk/complete-results.json`。
- 独立tmux socket与session均为`hard-fivefold-20261202`，仅GPU0；GPU1及标注服务未操作。`session.json`保存启动与接续命令。
- 源码入口为`scripts/run_heterogeneous_hard_cv.py`，已提交并集成本地main，既有19项未提交内容保持不变。任务分支`user/tangshaokun/hard-fivefold-20261202`，工作树`/home/tsk/projects/cyanobacteria_mae/worktrees/hard-fivefold-20261202`因后台任务活跃保留。
- 完整CPU回归371项通过、2项跳过、6项GPU用例未选；最后增强覆盖断言后，15项定向检查与Ruff通过，全部使用独立合成数据。测试没有读取或改写标注数据库。
