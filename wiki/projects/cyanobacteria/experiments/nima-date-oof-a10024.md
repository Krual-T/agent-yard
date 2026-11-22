---
type: Note
title: 蓝藻单次日期折外路由对照：A100 与 batch 24
description: 11月22日本人指定本轮六位临时教师均用batch 24、停用3090；A100新队列从公共权重重训，保留旧轮检查点
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-22T22:14:00+08:00'
sources:
  - resource: conversation://codex/01a2020e-6380-79f3-af83-96b01b965ac3
    author: human:tang-shaokun
    title: 本人确定本轮都用24，不在3090跑
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-22-nima-a10024
    author: agent:jarvis
    title: 运行根、设备门槛、冻结清单、旧轮归档与新暗光教师优化器更新实测
---

# 蓝藻单次日期折外路由对照：A100 与 batch 24

2026 年 11 月 22 日，汤少坤指定本轮 NIMA v1.1.1 路由先导实验统一用物理 batch 24，不再用 3090。暗光、低对比、反光各有样本内与严格折外两位临时教师。六位均从同一公共 SigLIP2 起点重新训练 20 轮，累积 1、关闭激活重算；每轮 3,492 张训练图、146 次更新。原 37 天中的 8 天仍作共同监督目标，4,140 张目标变体、6,390 张开发验证图和原来的三个路由种子不变；真实测试集不参与。

运行主机为 `hhu-lab-a100-zhoujunyu`，根目录 `/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC`。`status.json` 给出当前阶段、卡号和队列；`live.md` 是六位教师折内监测；`final_report.md` 在矩阵和路由头全部完成后生成。训练调度器只选择空闲显存至少 52 GiB 的 A100。1 号卡首先启动严格折外暗光，0 号卡当时余约 9 GiB。随后的显存和进度以实时记录为准。

此前混用两张 3090 和一张 A100 的队列、回传服务和延后测 batch 32 的任务已停止。R740 与 A100 的旧运行根都保存了 `a10024-cutover.json`，核对了五份可恢复的末轮检查点；它们不作为新轮的监督。复用的代码在 R740 的 `cyanobacteria_mae` 本地 `main`，提交 `8bcb993`。这条硬件约定只针对本轮实验。
