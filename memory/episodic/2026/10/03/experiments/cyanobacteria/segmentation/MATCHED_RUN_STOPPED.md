---
type: Research Record
title: 步数实验已停止
description: 少坤改用完整轮次训练后，V1 固定步数队列已终止，两张 GPU 均已释放。旧 manifest 残留的 `running` 是停机前的状态。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/MATCHED_RUN_STOPPED.md
  title: 步数实验已停止（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MATCHED_RUN_STOPPED.md"
  title: "步数实验已停止 · original-research-record"
---

# 步数实验已停止

10月3日，少坤决定让每个模型每轮遍历自己的全部训练数据。我核对了 `v1-matched-scenes-20261003` 对应的进程组2459877，发送 `SIGTERM` 后确认相关进程全部退出，两张 GPU 都已释放。

训练器退出时没有刷新 manifest，所以旧目录里仍显示 `running`。已写入的日志、`protocol.json` 和 checkpoint 保留，最后未完成的训练段没有保存，队列到此结束。

后继实验 `v1-epoch-scenes-20261003` 让四个模型都从同一份 E0 权重起步，重新建立优化器，按完整轮次训练、验证和早停。

[《步数实验已停止》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/03/experiments/cyanobacteria/segmentation/MATCHED_RUN_STOPPED.md)
