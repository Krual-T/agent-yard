---
type: Research Record
title: "步数实验已停止"
description: "研究记录：步数实验已停止；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MATCHED_RUN_STOPPED.md"
    author: project:lifekernel
---

# 步数实验已停止

2026-10-03 用户明确要求按完整数据集轮次训练，不采用固定步数采样。已对核验过的进程组 2459877 发送 SIGTERM；确认所有相关进程退出，两张 GPU 释放。

旧运行根：`/home/tsk/projects/cyanobacteria_mae/experiments/v1-matched-scenes-20261003/`。

已有日志、protocol 和 checkpoint 均保留。SIGTERM 没有回写训练器 manifest，其中的 `running` 是停止前状态，不能据此判断实验仍在运行；最后未完成训练段不保留。此轮不是已完成结果，不再继续其队列。

后继实验使用 `v1-epoch-scenes-20261003`，全部从同一 E0 权重与新优化器开始；按完整 epoch 训练、验证和早停。
