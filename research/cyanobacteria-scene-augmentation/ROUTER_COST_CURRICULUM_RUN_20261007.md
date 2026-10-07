# 官方 SigLIP 初始化的课程与代价对照

2026-10-07，用户“改善修改一下”授权执行此前的[课程与损失方案](ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md)。目标是在固定三专家条件下减少路由错选造成的分割损失。

## 两组共同设置

- 官方 SigLIP2 Base/16-384 视觉塔，随机 768→128→3 路由头，不进行场景分类预训练。
- V1 纯增强数据，train 7,389 张、validation 1,674 张、test 1,737 张；沿用日期隔离，不混原图。
- 候选只有 dark_shadow、low_contrast、glare_wave。固定专家权重，pooled 只作比较。
- 阶段一冻结编码器，使用三个专家前景 IoU 最大值减最小值≥0.05的3,378张训练图，最多15轮。暗光1,551张、弱分离921张、反光906张；包含旧课程遗漏的313张top2差<1点但最差落后≥5点的图。
- 阶段二使用全部7,389张，解冻最后两个 block、输出归一化和 attention pooling，最多35轮。路由头与编码器由同一个损失反传。
- seed42；AdamW、weight decay1e-4、有效batch64、microbatch8。阶段一头lr1e-3；阶段二头lr1e-4、编码器lr1e-5；cosine。validation全局前景IoU选模，CE仅同分时比较，patience8，第二阶段保留epoch0候选。

| 组别 | 唯一不同的设置 | 90/89/80 的权重 |
| --- | --- | --- |
| pairwise | 三对专家差距加权排序损失 | 三对绝对差1、10、9 |
| cost_ce | `-sum((q-min(q))*log_softmax(logits))` | 三个专家正向权重10、9、0 |

归一化均使用当前阶段训练子集的平均权重和，保留样本之间的代价尺度；不按每图独立归一化，不叠加两种损失。完全并列的图不产生监督梯度。新课程在split入口默认启用，旧六折消费者保持原top2默认，避免顺带改变历史实验。

## 数据复用与评测

复用 `experiments/router-split-20261007/{train,validation,test}-matrix/performance_matrix.jsonl`，不重新跑专家。训练脚本只读取train和validation；每组保存选定权重后，队列自动进行完整RGB validation/test评测与一次RGB→单专家→掩膜烟测。

上一轮标准split流水线已经显示 `SPLIT_ROUTER_COMPLETE`，其test已经评测，不能再称未打开。本轮协议未读取test成绩或据其修改参数。此次仍是同一固定test上的后续方法比较。

主报告保留整体及三场景的实际路由、pooled和全局前景IoU oracle，均报告前景IoU、背景IoU、mIoU。oracle的场景分项和背景／mIoU使用同一次全局前景最优选择，不声称分别达到独立上限。单专家等辅助对照保留在summary.json，不做选择方差和置乱分析。

## 运行与恢复

服务器：`hhu-lab-3090-tsk`，项目 `/home/tsk/projects/cyanobacteria_mae`。

- 代码：`experiments/router-cost-curriculum-code-20261007/`。
- 产物：`experiments/router-cost-curriculum-20261007/{pairwise,cost_ce}/`。
- 每组流水线日志：`pipeline.log`；训练实时日志与状态：`router/train.log`、`router/protocol.json`。
- 完成标志：`COST_CURRICULUM_COMPLETE`；失败标志：`COST_CURRICULUM_FAILED`。
- 选定权重：`router/router.pt`；验证和测试结果：`{validation,test}/{summary.json,report.md,predictions.csv}`。

固定前缀逐批写入磁盘映射缓存，按批上GPU；两组各占一张GPU。保留上一轮产物。

18:40:51（北京时间）正式启动两组，pairwise在GPU0、cost_ce在GPU1。初始监督PID分别2936904、2936905，仅供定位，恢复时实时核对进程、日志和protocol。训练选模后各自自动执行validation/test与部署烟测，无需手动补跑。

工程检查已通过：90/89/80梯度方向、完全并列零损失／零梯度、跨图片10倍代价尺度、阶段训练子集归一化、非整除microbatch梯度、旧课程默认兼容、新课程top1并列和阈值边界。CPU小网络实际调用fit验证两阶段使用相同cost CE且不混pairwise。

真实GPU烟测每组使用train9图＋validation9图，各执行1+1轮；pairwise选择1+1、cost CE选择1+0，验证微调退化时保留epoch0。两组SigLIP末端梯度均非零且有限，保存后完整RGB推理的逐图选择和聚合指标均与缓存推理一致。烟测不作为正式成绩，产物 `experiments/router-cost-smoke-t_0vy6r3/`。

## 19:35 进度快照（非最终成绩）

两组protocol均为training，均已完成阶段二第6轮，尚无本轮validation/test最终summary。pairwise阶段一实际13轮，cost CE阶段一15轮；以下是日志中按验证前景IoU选出的当前最好轮次，不是第6轮当前权重。

| 方法 | 当前最好微调轮次 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: | ---: |
| pairwise | 4 | 77.60270% | 86.54504% | 82.07387% |
| cost CE | 1 | 77.21291% | 86.39857% | 81.80574% |
| pooled固定基线 | — | 77.91345% | 86.76996% | 82.34171% |
| 三专家全局fg oracle | — | 80.77492% | 88.62461% | 84.69976% |

pairwise前景距pooled低0.31点、距oracle低3.17点；cost CE分别低0.70、3.56点。训练继续沿预设早停，不据中途结果改参。最近完整轮耗时pairwise约6分钟、cost CE约7.5分钟；若不再刷新最好成绩，分别还需6轮、3轮触发patience8，之后自动评测。
