---
type: Experiment Record
title: 六类 MAE：三个场景专家与混合基线的半监督训练
description: v1.6 Fold 0 保留217训练、43验证及919未标原图；四组从同一干净初值出发，11月28日09:28启动正式队列
status: draft
tags: [cyanobacteria, segmentation, mae, semi-supervised]
sources:
  - resource: conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24
    author: human:tang-shaokun
    title: 确认三位专家、混合基线与半监督，沿用场景训法、不加载二值权重
  - resource: git://cyanobacteria_mae/f21085b/scripts/run_six_class_scene_ssl.py
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/queue.json
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/view-audit.json
---

# 六类 MAE：三位场景专家与一个混合基线

11月28日09:28，R740 的 RTX 3090（GPU 1，24 GiB）开始串行训练：暗光 → 低对比 → 反光浪纹 → 混合基线。暗光组第1轮已完整走过651张有标视图，成功更新41次，已保存首份最佳教师权重。此时还在监督预热，129张暗光验证视图上教师六类mIoU为17.65%。GPU 0留给已有服务；未改标注工作台，也未训练路由。完成状态与实际轮数以服务器的 `queue.json`、各组 `run_manifest.json` 为准。本记录中的短测不计入正式成绩。

## 数据与训练

沿用[二值 MAE 的三场景、弱中强三档与完整轮次](../../../../../projects/cyanobacteria/experiments/segmentation-experts-v1.md)。训练仍用v1.6的217张人标，43张人标验证；940张未标排除验证日期的21张，保留919张。每个场景仅改变RGB外观，共生成10,611张训练与验证视图。人工掩膜始终从原快照读：水面0–4、背景5、255忽略。12张低对比参考重新从217张训练原图选取。逐条核对了文件、来源、场景、强度、参考归属和完整覆盖。

| 组 | 每轮有标视图 | 可用未标视图 | 本组验证视图 | 每轮更新机会 |
| --- | ---: | ---: | ---: | ---: |
| 每位单场景专家 | 651 | 2,757 | 129 | 41 |
| 混合基线（三场景全用，不参与路由） | 1,953 | 8,271 | 387 | 122 |

四组都从同一份 `common_initialization.pth` 起步：官方 DINOv2 ViT-B/14 reg4 骨干＋种子42新建的双头（水面识别、五级判别），共87,567,878个可训练参数。没有加载旧二值模型或最近六类微调后的权重。整图1024×768、全量微调，沿用[六类监督损失与教师半监督方法](../27/cyanobacteria-dual-head-config-code.md#2-loss到底怎么算)：人标图上用水面BCE、五级SORD和0.5倍Dice；未标图上，教师看弱增强，学生看强增强，固定水面内取低熵55%的像素做软分布一致性训练。

每次配对16张有标＋16张未标，累积1，每张有标视图每轮正好使用一次；尾批专家为11对，混合基线为17对。每轮消费同数量的未标视图，连续跨轮打乱遍历未标池。混合基线每轮有标曝光是单专家的3倍。训练最多60轮，每轮验证，教师验证分数连续12轮不改善则早停。AdamW骨干／头峰值学习率1e-5／5e-4，1轮预热、余弦衰减，半精度16-mixed；教师权重滑动平均上限0.99。四组前200次成功更新只用有标损失，第201至400次将未标损失系数升到0.20，此后保持。由于每轮更新数不同，四组均按成功更新数启动半监督。

## 验证与结果入口

- CPU 回归：285项通过、2项跳过、6项GPU测试未纳入。合成数据验证了完整轮次、提前停止和最佳教师权重重载。
- 独立真机短测：RTX 3090 GPU 1，两次成功更新，跳步0，32张次有标＋32张次未标；短测专门从首步把未标系数设为0.2。未标损失0.01763，选中水面像素55.00%，峰值分配11.21 GiB。短测权重留在 `smoke-dark_shadow/`。
- 正式选模：教师对本组增强验证集原图单次推理，用整幅6×6混淆矩阵中水面0–4的平均IoU选模，并记录含背景的六类mIoU。
- 每组完成后重载最佳教师，对相同43张原图、387张三场景变体分别评分，保留单次与四向翻转两种推理结果。公共比较表按各集合的累计像素混淆矩阵计算；各专家自己的129张选模分数分别查。该折重复用于开发，不作独立测试集。

R740 运行目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/`。训练开始时已生成 `four-group-preflight.json`、`view-audit.json`、四份 `*-resolved.yaml`；自主运行的 tmux 会话名为 `cyano-v16-mae-ssl`。各组完成后写入 `<组>/comparison.json`（含逐图矩阵），更新根目录 `comparison.md`。本机可按下面的命令查看实时进度：

```bash
ssh hhu-lab-3090-tsk 'cat /data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/queue.json'
```

源码已合入R740本地 `main@f21085b`。运行期间保留任务工作树 `/home/tsk/projects/worktrees/cyanobacteria_mae/six-class-mae-ssl`。
