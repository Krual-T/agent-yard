---
type: Research Report
title: 蓝藻第二模块：20个任务的Benchmark、数据与已有解法
description: 现成蓝藻评测中，Tick Tick Bloom适合实测丰度等级，S2-CyAN适合遥感产品像素分级。SQuID可借鉴量化问答协议，垂向重建、布点和多数决策任务仍需自行建立评测环境。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/cyanobacteria/research-directions/%E4%BB%BB%E5%8A%A1%E4%B8%8EBenchmark.md
  title: 蓝藻第二模块：20个任务的Benchmark、数据与已有解法（重写前全文）
---

# 蓝藻第二模块：20个任务的Benchmark、数据与已有解法

## 哪些数据能直接支撑方法比较

我把任务、数据或环境、划分、指标和对照方法都明确的方案视为完整基准。按这个口径，第二模块有几条准备成本差异明显的路线。

- **Tick Tick Bloom**用采样地点、日期和卫星等信息预测实测蓝藻密度1—5级。原竞赛17,060条训练、6,510条隐藏测试，地点隔离，取四区域RMSE平均。有LightGBM基线、前三名代码和后续系统CyFi。CAML观测已归档，影像还要按时空配对。
- **S2-CyAN**从64×64的Sentinel-2图块预测低中高三档。公开原始包按地理隔离，训练338,459对、测试65,991对，论文增强后为938,607对。作者使用DeepLabv3与ResNet-18。20米插值网格承载约300米产品信息，标签来自遥感算法。
- **ABCD**含太湖、巢湖5,038对影像，评测不变、出现、消退三类mIoU，已有HBI-Net和ChangeFormer等对照。完整集需申请。
- **SQuID**有587幅图、2,000道评测题及75,687条独立训练问答。QASR生成程序调用分割和几何算子。蓝藻多期跨表问题还需生成参考答案，按湖或图像隔离，并核验数值容差、程序执行和证据。

跨湖风险研究包已下载并读过代码和湖年表。表有17,298行、113列，排除17湖后覆盖1,905湖，提供随机、留湖、向未来和空间分块验证。目标来自CyAN，论文分数尚未复现。

## 自建评测的关键条件

Greifen湖藻蓝蛋白有效段为2020年7月至2023年6月，深1—17米、间隔0.1米，通常每3小时、冬季每6小时一剖面。可遮挡深度并留年评价峰深误差。固定布点应在训练期选点，测试季只揭示选中点，用其他有效像元评价热点与重建。主动补测可比较风险AUPRC与检测数，自然缺失值无法随动作揭示。采样、排查、航线、报警和上传还需规定预算及动作，航线可借CAtNIPP。真实成本、能耗和未观测结果仍缺数据。

延伸阅读　[蓝藻第二模块：20个跨领域迁移选题](/semantic/entities/projects/cyanobacteria/research-directions/20%E4%B8%AA%E8%BF%81%E7%A7%BB%E9%80%89%E9%A2%98.md) · [河海硕士学业与蓝藻项目规划](/semantic/entities/projects/hhu-masters-research-planning.md)

[《蓝藻第二模块：20个任务的Benchmark、数据与已有解法》的完整记录和引用](/archive/records/semantic/entities/projects/cyanobacteria/research-directions/%E4%BB%BB%E5%8A%A1%E4%B8%8EBenchmark.md)
