---
type: Experiment
title: MBAUNet 的 V1 RGB 迁移实验
description: 已完成论文查证与RGB适配，在R740训练V1二值分割，结束后自动与E0同口径评测
status: stable
tags: [cyanobacteria, segmentation, mbaunet, v1]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720
    author: human:tang-shaokun
    title: 查找MBAUNet并在我们的v1数据集上运行查看效果
  - resource: https://doi.org/10.1109/JSTARS.2025.3571766
    title: A Deep Learning Approach for Extracting Cyanobacterial Blooms in Eutrophic Lakes From Satellite Imagery
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-mbaunet-v1
    author: agent:jarvis
    title: 论文与代码检索、实现及回归、真实GPU预检和完整训练启动
---

# MBAUNet 的 V1 RGB 迁移实验

2026-11-13，汤少坤要求查找 MBAUNet，并在我们的 V1 上运行查看效果。本轮使用原 V1 背景／蓝藻二值标签，保留日期隔离和原有评测入口。

## 论文与适配范围

对应论文为 Wang、Tan、Yang、Ma、Duan 的 *A Deep Learning Approach for Extracting Cyanobacterial Blooms in Eutrophic Lakes From Satellite Imagery*，IEEE JSTARS 18:13719–13732，2025，DOI [10.1109/JSTARS.2025.3571766](https://doi.org/10.1109/JSTARS.2025.3571766)。已读取[论文全文](https://www.researchgate.net/publication/391927322)。论文使用 MobileNetV3 编码器、U-Net 跳连、空间／通道注意力及 CE＋signed-distance 边界损失，输入为 Sentinel-2 的12波段＋FAI，共13通道，256×256。

本轮论文正文、公开网页及 GitHub 仓库检索均未找到作者代码。实现按正文复现并记录为 RGB 迁移版：MobileNetV3-Large ImageNet1K V2 初始化，去除分类扩展与头；解码通道256／128／64／32／16，采用上采样、跳连、普通和空洞卷积；瓶颈与输出前各放空间／通道注意力。具体编码器版本、解码器宽度及注意力内部接线是本次补定的实现细节，论文图表图像未成功取得可读取版本。

训练损失为 `(1−α) CE＋α mean(P_fg×signed_distance)`，α从0.01逐轮加0.01，最高0.99；距离图在几何增强后计算。论文前后对α初值分别写0.01和0.1，本次按公式说明取0.01。采用原像素距离，全空／全满裁剪的内部边界项为0。优化与输入适配沿用项目机制，详见R740源码中的 `docs/mbaunet-v1.md`。

## 固定实验协议

- 数据：原V1的1,200对，`splits/v1-date-group-s42` 的821／186／193张、17／6／6日期，使用`masks`二值标签。
- 输入与增强：RGB、896，训练gamma轻量增强，ImageNet归一化；验证和测试沿用resize＋896中心ROI、argmax。
- 优化：AdamW，head LR 1e-3、encoder有效LR 2e-4，weight decay0.01，warmup＋cosine，AMP，batch2×累积4，每轮覆盖全部821张。
- 选模：验证集前景IoU最高的best，patience15，最多80轮。训练完成后固定best，再分别评测完整validation/test。
- 对照：既有E0 gamma checkpoint `checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt`，在相同数据、ROI、指标口径下重新评测两套划分；整体及逐日期指标都由累积像素混淆矩阵计算。
- 这些V1测试数据已有历史使用，后续比较沿用这一历史边界。

## 实现与验证

实际开发在R740（SSH `hhu-lab-3090-tsk`）的`/home/tsk/projects/cyanobacteria_mae`。任务工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/mbaunet-v1-20261113`，分支`user/tangshaokun/mbaunet-v1`。提交`47316ead869e62d25e2ba77a560bdc076f63df82`已快进集成该机本地`main`，正式启动时工作树干净。

新增模型／配置、可选边界损失及距离图，并让原评测脚本按Lightning checkpoint记录的网络配置实例化。69项CPU回归通过，4项原有GPU测试按默认规则排除；真实V1以896、batch2、AMP、确定性模式完成4个训练batch＋2个验证batch短跑。预检发现torch2.5.1 CUDA mean CE归约与确定性模式不兼容，已改为数学等价的逐像素归约后通过。模型约469万参数。

复用已验证环境，显式`PYTHONPATH`指向工作树，未重装共享依赖；版本为torch2.5.1+cu121、torchvision0.20.1、Lightning2.5.6、Hydra1.3.2、timm1.0.28。

## 运行与结果入口

22:52先在GPU1启动；第一轮验证前景IoU为45.60%、mIoU为60.40%，属于训练早期观察。因GPU1另有person-reid训练，本实验于22:58停止自己的训练进程，从相同初始化在算力空闲的GPU0重新启动；既有服务和其他训练保持运行。

当前完整运行根为 `/data1/tsk/cyanobacteria_mae/mbaunet-v1-20261113-gpu0`，控制器启动PID3140513。旧GPU1运行与首轮权重保留在 `/data1/tsk/cyanobacteria_mae/mbaunet-v1-20261113`，该目录亦保存预训练资产，由GPU0运行通过软链接复用。PID、轮数及是否结束均须从实时产物重新核对。

完整流程入口为源码的 `scripts/run_mbaunet_v1.py --output-root <运行根> --gpu 0`，按训练、MBAUNet验证／测试、E0验证／测试的顺序执行。

| 入口 | 内容 |
| --- | --- |
| `experiment.json`、`driver.log` | 控制器状态、源码版本、命令、阶段、退出码与错误 |
| `train/run_manifest.json`、`train/.hydra/config.yaml` | 训练状态、组成配置、环境、冻结划分与最终选模 |
| `train/csv/version_0/metrics.csv` | 完整训练／验证曲线 |
| `train/checkpoints/{best,last}.ckpt` | 最佳权重和完整恢复状态 |
| `evaluation/{mbaunet,e0}/{validation,test}/` | 总体、逐图、逐日期评测 |
| `comparison.json` | 完整训练结束后生成的两模型对照与差值 |

启动时尚无完整训练结果；最终效果以GPU0运行的固定best及上述评测为准。
