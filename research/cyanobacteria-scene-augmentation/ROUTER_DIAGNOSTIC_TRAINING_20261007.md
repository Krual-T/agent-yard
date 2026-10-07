# SigLIP路由解冻对照

2026-10-07 21:36（Asia/Shanghai）启动，监督进程PID `3608257`，恢复时核对实时进程。目的是区分解冻方式、更新幅度与训练／验证差距；此次只使用V1增强train与validation。

## 数据与共同起点

- 训练和每轮训练集评估均为全部7,389张增强图；验证为全部1,674张增强图。不混原图，不恢复六折。
- 先前拟用821张增强图作为监控子集，已取消。821也是底层训练来源数，但当前输入与逐轮监控单位均为增强图。
- 三组共用官方SigLIP和此前pairwise阶段一所选第5轮的性能路由头。阶段一range课程纳入3,378张，公共起点已重放并核对三项IoU和CE。
- 公共起点validation前景／背景／mIoU为77.34130／86.42635／81.88383%，CE为1.3317753。正式分支还会保存各自epoch0。

## 三组对照

| 分支 | SigLIP末端 | 末端初始学习率 | 队列 |
| --- | --- | --- | --- |
| frozen | 冻结 | 无 | GPU0先运行 |
| original_lr | 解冻最后两block及pool/norm | 1e-5 | GPU0随后运行 |
| low_lr | 同样解冻 | 1e-6 | GPU1运行 |

共同使用pairwise错选代价损失、head学习率1e-4、AdamW weight decay 1e-4、有效batch64、microbatch8、seed43。每组固定12轮，不提前早停；保留原35轮cosine函数以隔离学习率与解冻变量。按validation全局前景IoU选模，CE仅破同分，可保留epoch0。

每轮在eval模式记录完整train与validation的同目标loss、逐图平均错选损失、超过5点错选数、前景／背景／mIoU、日期／场景分项、空前景误报和逐图logits／选择；loss统一使用全train归一化。保存epoch0、最佳和末轮权重，以及实际学习率与编码器更新幅度。完成后自动用增强RGB完整复评validation、核对逐图选择并绘制对比曲线。test不参与此次诊断选方案。

## 实现和运行入口

- 本地入口：`train_router_diagnostic.py`、`run_router_diagnostic.sh`、`plot_router_diagnostic.py`；共享训练器为`train_adapted_router.py`。
- 远端项目：`/home/tsk/projects/cyanobacteria_mae`，主机`hhu-lab-3090-tsk`。
- 代码快照：`experiments/router-diagnostic-code-20261007/`。
- 本次输出：`experiments/router-diagnostic-full-20261007/`。公共起点位于`common/common.pt`；分支为`frozen/`、`original_lr/`、`low_lr/`。
- 总日志`pipeline.log`，GPU日志`gpu0.log`和`gpu1.log`；成功标记`ROUTER_DIAGNOSTIC_COMPLETE`，失败标记`ROUTER_DIAGNOSTIC_FAILED`。
- 复用`experiments/router-cost-curriculum-20261007/pairwise/router/cache/`的固定前10block特征，共享mmap，不重提特征、不复制缓存。
- `experiments/router-diagnostic-20261007/`是已弃用的监控抽样准备目录，未启动正式三组，勿与本次full目录混用。

启动命令：`bash experiments/router-diagnostic-code-20261007/run_router_diagnostic.sh /home/tsk/projects/cyanobacteria_mae /home/tsk/projects/cyanobacteria_mae/experiments/router-diagnostic-full-20261007`。这是首次启动命令，不支持对非空分支直接重跑；恢复先查日志、protocol和进程。

## 已完成的工程验证

公共起点复现；原代价／课程检查通过；三组真实GPU两轮小试通过，冻结更新为0，两档解冻更新非零。仅小试启用确定性math attention，确认有无监控回调的两轮末权重逐值一致；正式训练保留原融合attention。语法、shell与diff检查通过。工程小试不计为正式成绩。
