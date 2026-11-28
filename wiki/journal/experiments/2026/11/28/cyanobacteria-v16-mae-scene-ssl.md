---
type: Experiment Record
title: 六类 MAE：三个场景专家与混合基线的半监督训练
description: v1.6 Fold 0 的三个场景专家和混合基线各训800步；09:50从共同初值重开，每40步验证
status: draft
tags: [cyanobacteria, segmentation, mae, semi-supervised]
sources:
  - resource: conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24
    author: human:tang-shaokun
    title: 确认三位专家、混合基线与半监督，沿用场景训法、不加载二值权重
  - resource: git://cyanobacteria_mae/966a6b3/scripts/run_six_class_scene_ssl.py
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/queue.json
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/dark_shadow/comparison.json
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/stopped-by-user.json
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-20261128/view-audit.json
---

# 六类 MAE：三位场景专家与一个混合基线

11月28日09:50，R740 的 RTX 3090（GPU 1，24 GiB）按每组 **800次成功更新** 重新开训，顺序是暗光、低对比、反光浪纹、混合基线。四组从同一份训练前初值出发；独立短测和旧队列的权重不进入正式实验。GPU 0留给已有服务；本次没有训练路由。

## 数据与训练

沿用[二值 MAE 的三场景、弱中强三档与专家分工](../../../../../projects/cyanobacteria/experiments/segmentation-experts-v1.md)。训练仍用v1.6的217张人标，43张人标验证；940张未标排除验证日期的21张，保留919张。每个场景仅改变RGB外观，共生成10,611张训练与验证视图。人工掩膜始终从原快照读：水面0–4、背景5、255忽略。12张低对比参考从217张训练原图选取。已逐条核对文件、来源、场景、强度、参考归属和完整覆盖。

| 组 | 有标训练视图 | 可用未标视图 | 本组验证视图 | 有标图遍历一次的批数 |
| --- | ---: | ---: | ---: | ---: |
| 每位单场景专家 | 651 | 2,757 | 129 | 41 |
| 混合基线（三场景全用，不参与路由） | 1,953 | 8,271 | 387 | 122 |

四组都从同一份 `common_initialization.pth` 起步：官方 DINOv2 ViT-B/14 reg4 骨干＋种子42新建的双头（水面识别、五级判别），共87,567,878个可训练参数。没有加载旧二值模型或最近六类微调后的权重。整图1024×768、全量微调，沿用[六类监督损失与教师半监督方法](../27/cyanobacteria-dual-head-config-code.md#2-loss到底怎么算)：人标图上用水面BCE、五级SORD和0.5倍Dice；未标图上，教师看弱增强，学生看强增强，固定水面内取低熵55%的像素做软分布一致性训练。

常规批次配对16张有标、16张未标，累积1；每次打乱后完整遍历有标视图，尾批专家为11对，基线为17对。未标流独立打乱、连续取样。每40次成功更新验证一次，验证后从上次读到的位置继续。混合精度溢出跳过的更新不计入800步，也不推进学习率和半监督进度。

四组学习率都预热60步，再余弦衰减到第800步；AdamW骨干／头峰值学习率1e-5／5e-4，半精度16-mixed；教师权重滑动平均上限0.99。前200步只用有标损失，第201至400步把未标损失系数升到0.20，此后保持。每组固定跑满800步，无早停；20次验证中保留最佳教师。

## 验证与结果入口

- 09:52，正式暗光组在第40步写入首份验证结果和教师权重：训练累计640张次有标曝光，此时未标损失系数为0。验证覆盖129张图，教师的6×6混淆矩阵合计101,449,728个像素，等于129×1024×768。首个验证点只用于确认流程。
- CPU 回归：291项通过、2项跳过、6项GPU测试未纳入。覆盖四组800步配置、真实视图数量下跨40步窗口的取样连续性、末尾不足整段时的验证和权重重载。独立测试模拟一次跳步，801次尝试产生800次成功更新，验证仍准时落在40、80直到800步。
- 独立真机短测：RTX 3090 GPU 1，两次成功更新，跳步0，32张次有标＋32张次未标；短测专门从首步把未标系数设为0.2。未标损失0.01763，选中水面像素55.00%，峰值分配11.21 GiB。短测权重留在 `smoke-dark_shadow/`。
- 正式选模：教师对本组增强验证集原图单次推理，用整幅6×6混淆矩阵中水面0–4的平均IoU选模，并记录含背景的六类mIoU。
- 每组完成后重载最佳教师，对相同43张原图、387张三场景变体分别评分，保留单次与四向翻转两种推理结果。公共比较表按各集合的累计像素混淆矩阵计算；各专家自己的129张选模分数分别查。该折重复用于开发，不作独立测试集。

R740 正式目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/`。根目录有四份 `*-resolved.yaml`、`four-group-preflight.json`、`cpu-tests.log` 和 `smoke.log`。后台队列独立于SSH，PID见 `queue.pid`。各组会写入 `<组>/metrics.csv`、`<组>/validation.jsonl`；评分结束后写入 `<组>/comparison.json`（含逐图矩阵）并更新 `comparison.md`。本机可查实时进度：

```bash
ssh hhu-lab-3090-tsk 'cat /data1/tsk/cyanobacteria_mae/segmentation-v16-mae-scenes-ssl-800-20261128/queue.json'
```

训练代码已合入R740本地 `main@966a6b3`。运行期间保留任务工作树 `/home/tsk/projects/worktrees/cyanobacteria_mae/six-class-mae-ssl`。

## 暗光专家的结果

11:09，暗光专家完成训练和公共集评测，低对比专家接着开训。暗光组800次成功更新、0次跳步，做了20次验证；含评测共用时79分24秒。按129张暗光验证图选出的最佳教师在第280步，严格五级mIoU为58.05%；末步为47.26%，比峰值低10.79个百分点。下表重载第280步权重，对同一组验证原图及其场景变体做单次推理。三个场景合计行按387张图的总像素混淆矩阵计算。

| 暗光专家的验证输入 | 张数 | 严格水面五级mIoU | 含背景六类mIoU |
| --- | ---: | ---: | ---: |
| 原始验证图 | 43 | 58.03% | 63.98% |
| 暗光 | 129 | 58.05% | 64.00% |
| 低对比 | 129 | 44.04% | 52.30% |
| 反光浪纹 | 129 | 54.91% | 61.34% |
| 三个场景合计 | 387 | 52.17% | 59.08% |

对43张原图改用四向翻转平均，严格五级为57.24%，六类为63.32%。暗光专家在低对比图上得分最低，待低对比专家和混合基线评完，再比较它们在相同输入上的分数。

## 已停的60轮队列

09:28启动的上一版把二值实验的60轮和早停也带进了六类训练：单专家最多2,460次更新，基线最多7,320次。汤少坤确认按800步比较后，09:40正常中断了唯一已启动的暗光组。其最后一次完整验证在第205步，最佳教师保存在205步，最佳学生和可续训检查点停在164步。旧记录、权重、场景视图审计保留在同级目录 `segmentation-v16-mae-scenes-ssl-20261128/`，停训回执为 `stopped-by-user.json`。新队列只复用视图和训练前的共同初值。
