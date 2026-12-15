---
type: Research Record
title: "SigLIP选模修复、完整代价与选择行为对照"
description: "研究记录：SigLIP选模修复、完整代价与选择行为对照；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_AND_SELECTION_20261006.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:03+08:00"
---

# SigLIP选模修复、完整代价与选择行为对照

2026-10-06，用户授权继续执行，并要求统计选择方差，判断路由是否学到有效选择。本轮保持V1纯增强、三个分割专家、六日期router开发划分和三专家Top-1部署；pooled仅为比较基线，不打开机制增强test。

## 干预与比较

1. **修复选模的CE**：与此前SigLIP协议一致，仅允许第二阶段保留epoch0。对应服务器`experiments/router-siglip2-selection-fixed-20261006`，代码为上一轮已通过回归的`experiments/router-selection-fix-code-20261006`。
2. **完整两两代价**：在同一选模修复基础上，将两阶段winner CE替换为三对专家的IoU差加权pairwise logistic。其它课程、骨干、学习率、六日期内外折、seed42保持一致。对应`experiments/router-siglip2-pairwise-20261006`，代码`experiments/router-cost-code-20261006`。
3. **V1 train场景表征预训练**：使用821源图的7389增强视图先学习三种场景，再重置路由头学习专家选择。场景预训练仅使用原V1 train的17日期，独立3日期内部选轮后全部17日期重拟合；不使用router六日期选场景预训练轮次。与同损失、未预训练的路由比较，单独检查扩大训练内容的收益。

两两损失：对于三个专家的三对`a<b`，`gap=q_a-q_b`，逐样本损失为`sum(abs(gap)*softplus(-sign(gap)*(logit_a-logit_b))) / D`。`D`取当前阶段训练子集每图三对绝对gap之和的均值；stage1为easy子集、stage2为全部当前训练子集，inner和refit分别计算。不再叠加旧top2权重，不按单图或minibatch归一化。精确并列pair贡献0；所有pair合起来包含第三名的代价。该损失优化逐图排序，仍按实际聚合前景IoU选模，CE仅破平局。

## 选择方差与随机对照

选择类别没有连续数值意义，不对0/1/2专家编号求方差。报告每专家被选比例、对应one-hot方差`p*(1-p)`、选择熵，以及输出softmax跨图方差；softmax仅为模型输出，不解释为校准后的正确概率。

主要对照：每个日期内，对源图整组九个`scene×level`槽位做随机排列，所有槽位共享同一排列，真实图像和专家性能矩阵不变。保留每日期、场景、强度的专家选择频次及同源九视图的关联，只破坏选择与具体源图的对应。重复1000次，重新聚合TN/FP/FN/TP，报告fg/bg/mIoU、winner准确率和平均regret的置乱均值、标准差、中央95%范围、实际与置乱均值差。

该范围是条件置乱参考分布，不是泛化性能置信区间，也不是多次训练seed的方差。同航次邻近源图可能相关，不将Monte Carlo尾概率当作独立抽样显著性保证。优于置乱支持在保留这些先验后，源图对应选择仍然有用；未优于置乱不等于证明模型纯随机。

同源跨场景／强度切换另外报告正、零、负收益。条件u,v的对称收益为`0.5*(q_u(a_u)-q_u(a_v)+q_v(a_v)-q_v(a_u))`。切换率本身被整块置乱保留，不能仅凭切换多就判定学会。

## 状态

修复CE与pairwise均已完成六折、最终全开发数据拟合、完整router.pt和RGB→单专家→掩膜推理。两者最终轮次分别9+4、8+0，GPU路由计算中位8.94／8.23ms（不含图像I/O和分割）。修复CE的六折微调轮次0/8/0/0/23/7；pairwise六折详情见原始summary。旧权重保留。

| 方法 | 前景IoU | 背景IoU | mIoU | winner准确率 | 平均逐图regret | >5点错选图数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 旧SigLIP | 75.78% | 85.17% | 80.48% | 44.74% | 4.11点 | 388 |
| 修复选模CE | 76.14% | 85.52% | 80.83% | 45.64% | 3.87点 | 376 |
| 修复选模＋pairwise | 76.25% | 85.67% | 80.96% | 47.19% | 3.74点 | 345 |
| pooled基线 | 77.91% | 86.77% | 82.34% | — | — | — |

| 场景 | 修复CE fg/bg/mIoU | pairwise fg/bg/mIoU |
| --- | --- | --- |
| 暗光 | 77.76/86.92/82.34% | 77.58/86.89/82.24% |
| 弱分离 | 74.90/84.36/79.63% | 74.75/84.39/79.57% |
| 反光 | 75.84/85.27/80.55% | 76.50/85.72/81.11% |

修复选模前景增加0.36点；进一步换pairwise增加0.11点，并减少31张高代价错选，但暗光、弱分离没有同步改善。此次loss改变不足以解决主要差距。详细[修复CE历史](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-selection-fixed-20261006/summary.json?versionId=8a4854a3-64a4-42bb-8292-680824b819b0)、[pairwise历史](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-pairwise-20261006/summary.json?versionId=b3e53598-84aa-4ba1-ac5a-31d39ae76fd4)。

## 选择方差与置乱结果

以下均使用六日期留出预测。原版／修复CE／pairwise分别完成1000次同日期源图块置乱。保持每日期、场景、强度的选择频次，因此这里的随机对照不是三个专家等概率乱选。

| 路由 | 选择次数：暗光/弱分离/反光 | one-hot方差：同顺序 | 概率跨图方差：同顺序 |
| --- | --- | --- | --- |
| 原版 | 864/484/326 | 0.2497/0.2055/0.1568 | 0.1413/0.0854/0.0698 |
| 修复CE | 713/596/365 | 0.2445/0.2293/0.1705 | 0.1316/0.0848/0.0697 |
| pairwise | 625/717/332 | 0.2340/0.2449/0.1590 | 0.1003/0.0433/0.0480 |

pairwise有18/186源图在九视图中始终选同一专家，95源图选过两个，73源图选过三个。因此没有恒选一个专家的整体退化，但分散度本身不证明选对。

| 路由 | 实际fg/bg/mIoU | 置乱均值fg/bg/mIoU | 置乱fg标准差 | 置乱fg中央95%范围 | 实际fg减置乱均值 |
| --- | --- | --- | ---: | --- | ---: |
| 原版 | 75.78/85.17/80.48% | 76.11/85.49/80.80% | 0.348点 | 75.41–76.80% | −0.33点 |
| 修复CE | 76.14/85.52/80.83% | 76.31/85.66/80.98% | 0.345点 | 75.61–76.99% | −0.17点 |
| pairwise | 76.25/85.67/80.96% | 76.56/85.85/81.21% | 0.292点 | 75.98–77.11% | −0.31点 |

三组实际fg均没有超过置乱均值，也都处于中央95%范围内。对应上尾Monte Carlo概率分别0.826/0.688/0.855。结论是**未检出保留日期／场景／强度选择结构后，具体源图对应关系带来的收益**，不能据此说模型完全随机。pairwise的47.19% winner准确率也没有超过条件置乱的47.52%均值。

同强度跨场景，pairwise有957/1674配对发生选择切换，其中717正收益、211负收益、29零收益，实际切换的对称G均值7.08点；但同样的切换结构置乱后均值7.77点。因此“约75%的切换有正收益”也不足以确认学会了精细优势路由。

选择统计代码[analyze_router_selection.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/analyze_router_selection.py?versionId=869deaff-3878-4fc8-b983-ff051c47da3b)输出整体、场景、日期及日期×场景×强度内的方差。原版完整[统计与自检](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/original/selection_analysis.md?versionId=ed7144db-7cb2-4e5a-b64b-0bad8bca9602)已本地保存；修复CE与pairwise完整JSON／MD在远端`experiments/router-selection-analysis-20261006/{selection-fixed,pairwise}/`，上表为本轮实读结果，服务器连接恢复后补齐本地归档。

## 验证与剩余工作

2026-10-07恢复查询：服务器可连接，旧进程已消失、缓存未生成，日志最后7368/7389。系统10月6日23:38:21 OOM杀死tsk账号python PID3014779，anon-rss约31.45GiB；未保存旧启动PID，不能严格确认该PID身份。已在新目录`experiments/router-scene-pretrain-20261007`用逐batch finite修复版恢复原协议。新代码`experiments/router-scene-recovery-code-20261007`；[后续流水线](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/run_scene_router_followup.sh?versionId=b16ffa24-a7c3-4553-b3f6-e697f1283506)等待本次预训练进程退出并确认成功，自动运行场景初始化pairwise六折、选择置乱、scene head直接路由及RGB烟测，日志`experiments/router-scene-followup-20261007.log`。第三组结果尚待完成。昨日修复CE／pairwise完整选择统计已取回[修复CE](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/selection-fixed/selection_analysis.md?versionId=76b056b2-124b-445e-82e7-60f3a8688824)和[pairwise](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/pairwise/selection_analysis.md?versionId=f7e8f9a8-5c6b-41b4-8e79-8250328f3dfb)。

[check_router_cost.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/check_router_cost.py?versionId=4904015f-1774-44f5-9ff6-48b50f4ab504)已在服务器通过：并列零梯度、好选择损失低于坏选择、logit平移和专家重排等价、IoU统一缩放后归一化loss不变、不整除microbatch累加与整batch梯度一致。置乱自检通过源图块／频次保持、混淆计数独立重算、三个恒选策略置乱结果严格不变和切换收益方向检查。旧版分层统计在本地复跑1000次通过。

场景预训练于22:35左右启动，根`experiments/router-scene-pretrain-20261006`，代码`experiments/router-scene-pretrain-code-20261006`，日志为输出根加`.log`。最后可见提取进度6408/7389。22:39后SSH开始无响应；22:43普通账号、root只读诊断与代理重试均在banner阶段超时，但ping仍正常。**第三组是否继续推进尚未确认，没有重启服务器、没有重复启动预训练或下游路由。** 启动前机器92Gi RAM、可用29Gi、swap已满；大缓存可能带来内存压力，但没有取得运行时证据，不认定为根因。

提取器已从分块列表再cat改为预分配，避免约13GB缓存双份驻留；本地后续又将finite检查改为逐batch，避免整缓存临时张量。当前远端预训练进程使用预分配＋整缓存finite的启动版本。恢复后先查进程、日志、protocol、缓存完整性；仍在推进则继续等待，已失败才用修复版和新输出目录恢复。只有场景预训练成功后才运行同pairwise的encoder-init六折对照，以及保留scene head直接选同名专家的诊断控制。
