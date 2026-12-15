---
type: Experiment Record
title: 六类 MAE 路由：逐图真值矩阵与分场景验证
description: 六类MAE路由改用1024×768整图训练后，暗光、低对比和反光浪纹的六类mIoU分别为54.57%、59.46%、64.71%。路由仍偏向反光专家，低对比场景129张中有86张被送给它。
tags:
- cyanobacteria
- segmentation
- mae
- router
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md
  title: 六类 MAE 路由：逐图真值矩阵与分场景验证（重写前全文）
- resource: "conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24"
  title: "建立真值矩阵，训练MAE路由；逐场景与基线比较"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/cyanobacteria_mae/experiments/router-ties-20261007/router/protocol.json"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "git://cyanobacteria_mae/317ceca/src/cyanobacteria_mae/data/scene_router_matrix.py"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "git://cyanobacteria_mae/68231a1/src/cyanobacteria_mae/models/scene_router.py"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/mae-router-matrix-and-evaluation.tar.gz?versionId=17986d66-0da8-4f60-a84f-4140463545fe"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-router-20261128/router/protocol.json"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-router-input-probe-rf2cldls/result.json"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "git://cyanobacteria_mae/0763d13/src/cyanobacteria_mae/models/scene_router.py"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/mae-router-native1024-evaluation.tar.gz?versionId=b17045ee-3734-48c6-87f3-f7d352dd3906"
  title: "六类 MAE 路由：逐图真值矩阵与分场景验证"
---

# 六类 MAE 路由：逐图真值矩阵与分场景验证

少坤要求先建立逐图真值矩阵，再训练一个只看RGB、每张图只调用一位专家的路由。暗光、低对比、反光浪纹分别冻结第280、240、360步的最佳Teacher。每张变体用同一人工掩膜给三位专家的整图单次预测评分，保存6×6混淆矩阵。混合基线单独比较，未标图不进入矩阵。

217张训练原图来自19天，每张生成九个变体，共1,953行。验证43张来自另外三天，共387行。路由用官方SigLIP2 B/16和新建三选一头，按单图含背景六类mIoU给三对专家排序，分差绝对值越大，损失权重越高。先冻结编码器，在最好与最差相差至少5点的1,618张上训头5轮，再用全部训练图开放末两块等参数训12轮。按三个场景六类mIoU的等权平均选同一份权重。

首轮沿用了二值版中心裁剪，路由实际只看见约768×768，两侧各约128像素参与专家评分却没进入路由。冻结旧路由、插值位置编码后直接送入原尺寸图，低对比从57.45%降到53.78%，单图前向从7.17增至18.44毫秒。少坤随后指定训练和验证都用1024×768整图。我从官方初值重训，位置网格调为48×64，全程不裁剪、缩放或补边，选中第二阶段第12轮。

|每场景129张|中心裁剪|整图重训|对应专家|混合基线|
|---|---:|---:|---:|---:|
|暗光|56.29%|54.57%|64.00%|64.31%|
|低对比|57.45%|59.46%|61.23%|63.27%|
|反光浪纹|64.55%|64.71%|64.75%|64.38%|

低对比专家逐图赢80张，整图路由只选它37次。反光专家在专家见过的训练来源上赢1,015/1,953张，在验证集赢122/387张，整图路由却选了262次。换成严格五级优先只改变10张验证图的赢家。更值得查的是专家在训练来源与新日期上的相对表现差异。

重载后387次选择全部复现。43张未增强原图上路由为67.32%，基线64.22%，其中33张来自同一天。两版路由均未部署。

[对话《建立真值矩阵，训练MAE路由；逐场景与基线比较》](conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24)

延伸阅读　[六类 MAE：三个场景专家与混合基线的半监督训练](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md) · [前景IoU并列时使用背景IoU的最小对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) · [V1 成像机制增强与专家训练](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md) · [蓝藻 MAE：样本构造、监督与课程演变](/semantic/entities/projects/cyanobacteria/mae-method.md)

[《六类 MAE 路由：逐图真值矩阵与分场景验证》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)
