---
type: Research Record
title: "步数实验已停止"
description: "固定步数采样实验已停止。训练器 manifest 中的 running 是停止前的状态。"
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T19:46:10+08:00"
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MATCHED_RUN_STOPPED.md"
    author: project:lifekernel
---

# 步数实验已停止

2026-10-03，用户明确要求按完整数据集的轮次训练，不采用固定步数采样。向核验过的进程组 2459877 发送 SIGTERM 后，已确认所有相关进程都已退出，两张 GPU 均已释放。

旧运行根：`/home/tsk/projects/cyanobacteria_mae/experiments/v1-matched-scenes-20261003/`。

已有日志、protocol 和 checkpoint 均保留。发送 SIGTERM 后，训练器 manifest 没有更新。其中的 `running` 是停止前的状态，不能据此判断实验仍在运行。最后一段未完成的训练不保留。本轮不计入已完成的结果，这轮实验的队列不再继续。

后继实验使用 `v1-epoch-scenes-20261003`，所有训练都从相同的 E0 权重开始，使用新优化器，按完整 epoch 训练、验证和早停。
